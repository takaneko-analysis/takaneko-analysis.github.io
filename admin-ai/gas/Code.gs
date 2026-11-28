/**
 * 管理者AI API v1
 * ============================================================
 * スマホの管理者アプリ（GitHub Pages）が読むデータを返す、鍵付きのAPI。
 *
 *  GET  ?token=…&action=status   → 全ツールの状態・トピック・エラー・承認待ち
 *  POST {token, action:'decide', id, choice:'approve'|'reject', note}
 *                                 → 承認/却下を記録（Claudeが次回読んで実行）
 *
 * データの出どころ
 *  1. ライブ判定（この場でGmailとスプレッドシートを読む）
 *     - 件名「[自動化エラー]」のメール（直近7日）
 *     - 「[Gmail整理] 週次レポート」冒頭の稼働状況
 *     - たかねこ分析スプレッドシートの「実行ログ」シート
 *  2. Claudeの分析（毎週の定期タスクがDriveに書く admin-ai-status.json）
 *
 * 初回セットアップ: setup() を1回実行 → ログに出た鍵をアプリに設定
 * ============================================================
 */
const STATUS_FILE = 'admin-ai-status.json';     // Claudeが書く分析結果
const DECISIONS_FILE = 'admin-ai-decisions.json'; // このAPIが書く承認結果（Claudeが読む）
const TAKANEKO_SHEET_ID = '10QKtPdhdtaLFxxkRhdzTRVePeh3DUmib0WpEJA49Erw';
const CACHE_SECONDS = 300;
const TZ = 'Asia/Tokyo';

// ライブ判定と台帳IDの対応
const GMAIL_JOBS = { 'メール整理': 'gmail-cleanup', '支出取り込み': 'spending', 'ストレージ記録': 'storage' };

/** 初回だけ実行：アクセス用の鍵を作る */
function setup() {
  const props = PropertiesService.getScriptProperties();
  let token = props.getProperty('TOKEN');
  if (!token) {
    token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
    props.setProperty('TOKEN', token);
  }
  Logger.log('アクセス用の鍵: ' + token);
  Logger.log('この鍵とウェブアプリのURLを管理者アプリに設定してください。');
}

/** 鍵を作り直す（漏れたかもしれないとき） */
function rotateToken() {
  PropertiesService.getScriptProperties().deleteProperty('TOKEN');
  setup();
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!authorized_(p.token)) return json_({ ok: false, error: 'unauthorized' });
  try {
    if (p.action === 'status' || !p.action) return json_({ ok: true, data: buildStatus_(p.fresh === '1') });
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  if (!authorized_(body.token)) return json_({ ok: false, error: 'unauthorized' });
  try {
    if (body.action === 'decide') return json_({ ok: true, data: decide_(body) });
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function authorized_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('TOKEN');
  return !!expected && typeof token === 'string' && token.length === expected.length && token === expected;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ===================== 状態の組み立て ===================== */

function buildStatus_(fresh) {
  const cache = CacheService.getScriptCache();
  if (!fresh) {
    const hit = cache.get('status');
    if (hit) return JSON.parse(hit);
  }

  const analysis = readJsonFile_(STATUS_FILE) || { tools: [], topics: [], decisions: [] };
  const decisions = loadDecisions_();
  const alerts = liveAlerts_();
  const gmailJobs = liveGmailJobs_();
  const takaneko = liveTakaneko_();

  const tools = (analysis.tools || []).map(function (t) {
    const tool = Object.assign({}, t);
    const live = [];
    Object.keys(GMAIL_JOBS).forEach(function (job) {
      if (GMAIL_JOBS[job] === t.id && gmailJobs[job]) live.push(gmailJobs[job]);
    });
    if (t.id === 'takaneko-analyzer' && takaneko) live.push(takaneko);
    const toolAlerts = alerts.filter(function (a) { return matchesTool_(a, t); });
    if (toolAlerts.length) live.push({ status: '要確認', text: '直近7日にエラー通知 ' + toolAlerts.length + '件（最新: ' + toolAlerts[0].summary + '）', at: toolAlerts[0].at });
    tool.live = live;
    tool.status = mergeStatus_(t.status, live);
    return tool;
  });

  const counts = { '停止の疑い': 0, '要確認': 0, '稼働中': 0, '未確認': 0 };
  tools.forEach(function (t) { counts[t.status] = (counts[t.status] || 0) + 1; });

  const result = {
    generatedAt: new Date().toISOString(),
    analysisAt: analysis.generatedAt || null,
    counts: counts,
    tools: tools,
    topics: analysis.topics || [],
    alerts: alerts,
    decisions: (analysis.decisions || []).map(function (d) {
      const done = decisions[d.id];
      return Object.assign({}, d, done ? { decided: done } : {});
    }),
  };
  cache.put('status', JSON.stringify(result), CACHE_SECONDS);
  return result;
}

const RANK = { '停止の疑い': 3, '要確認': 2, '未確認': 1, '稼働中': 0 };
function mergeStatus_(base, live) {
  let status = base || '未確認';
  live.forEach(function (l) {
    if (l.status === '稼働中' && (status === '未確認')) status = '稼働中';
    if (RANK[l.status] > RANK[status]) status = l.status;
  });
  return status;
}

function matchesTool_(alert, tool) {
  const name = alert.tool || '';
  if (tool.alertKey) return name.indexOf(tool.alertKey) >= 0;
  if (tool.id === 'takaneko-analyzer') return name.indexOf('たかねこ分析') >= 0;
  const job = Object.keys(GMAIL_JOBS).filter(function (k) { return GMAIL_JOBS[k] === tool.id; })[0];
  return !!job && alert.subject.indexOf('Gmail整理: ' + job) >= 0;
}

/** 件名「[自動化エラー] ツール名: 内容」のメール（直近7日） */
function liveAlerts_() {
  return GmailApp.search('subject:"自動化エラー" newer_than:7d', 0, 30).map(function (thread) {
    const subject = thread.getFirstMessageSubject();
    const m = subject.match(/\[自動化エラー\]\s*([^:：]+)[:：]?\s*(.*)$/);
    return {
      tool: m ? m[1].trim() : subject,
      summary: m && m[2] ? m[2].trim().slice(0, 80) : subject.slice(0, 80),
      subject: subject,
      at: thread.getLastMessageDate().toISOString(),
    };
  }).filter(function (a) { return a.subject.indexOf('[自動化エラー]') >= 0; });
}

/** 最新の「[Gmail整理] 週次レポート」冒頭の稼働状況行を読む */
function liveGmailJobs_() {
  const threads = GmailApp.search('subject:"[Gmail整理] 週次レポート" newer_than:14d', 0, 1);
  if (!threads.length) return {};
  const msgs = threads[0].getMessages();
  const body = msgs[msgs.length - 1].getPlainBody();
  const at = msgs[msgs.length - 1].getDate().toISOString();
  const out = {};
  body.split('\n').forEach(function (line) {
    const m = line.match(/^稼働状況\s+(\S+):\s*(稼働中|要確認)\s*\/\s*最終成功\s*(\S+)(.*)$/);
    if (!m) return;
    out[m[1]] = { status: m[2], text: '週次レポート: ' + m[1] + ' ' + m[2] + '（最終成功 ' + formatIso_(m[3]) + '）' + (m[4] || '').replace(/^\s*\/\s*/, ' '), at: at };
  });
  return out;
}

/** たかねこ分析の「実行ログ」シート（最新の自動更新） */
function liveTakaneko_() {
  try {
    const sheet = SpreadsheetApp.openById(TAKANEKO_SHEET_ID).getSheetByName('実行ログ');
    if (!sheet || sheet.getLastRow() < 1) return null;
    const n = Math.min(10, sheet.getLastRow());
    const rows = sheet.getRange(sheet.getLastRow() - n + 1, 1, n, 5).getValues().reverse()
      .filter(function (r) { return r[0] instanceof Date; });
    if (!rows.length) return null;
    const last = rows[0];
    const hours = (Date.now() - last[0].getTime()) / 3600000;
    let status = last[2] === '成功' ? '稼働中' : '要確認';
    if (hours > 30) status = '要確認';
    if (hours > 72) status = '停止の疑い';
    return {
      status: status,
      text: '実行ログ: ' + Utilities.formatDate(last[0], TZ, 'M/d HH:mm') + ' ' + last[2] + '（' + String(last[3]).slice(0, 60) + '）' + (hours > 30 ? ' / ' + Math.round(hours) + '時間更新なし' : ''),
      at: last[0].toISOString(),
    };
  } catch (err) {
    return { status: '未確認', text: '実行ログを読めませんでした: ' + err.message, at: new Date().toISOString() };
  }
}

/* ===================== 承認 ===================== */

function decide_(body) {
  if (!body.id || ['approve', 'reject'].indexOf(body.choice) < 0) throw new Error('id と choice(approve/reject) が必要です');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const decisions = loadDecisions_();
    decisions[body.id] = {
      choice: body.choice,
      note: String(body.note || '').slice(0, 500),
      at: new Date().toISOString(),
    };
    PropertiesService.getScriptProperties().setProperty('DECISIONS', JSON.stringify(decisions));
    writeJsonFile_(DECISIONS_FILE, { updatedAt: new Date().toISOString(), decisions: decisions });
    CacheService.getScriptCache().remove('status');
    return decisions[body.id];
  } finally {
    lock.releaseLock();
  }
}

function loadDecisions_() {
  const raw = PropertiesService.getScriptProperties().getProperty('DECISIONS');
  return raw ? JSON.parse(raw) : {};
}

/* ===================== Driveのファイル ===================== */

function readJsonFile_(name) {
  const file = latestFile_(name);
  if (!file) return null;
  try { return JSON.parse(file.getBlob().getDataAsString('UTF-8')); } catch (err) { return null; }
}

function writeJsonFile_(name, obj) {
  const text = JSON.stringify(obj, null, 1);
  const file = latestFile_(name);
  if (file) file.setContent(text);
  else DriveApp.createFile(name, text, MimeType.PLAIN_TEXT);
}

function latestFile_(name) {
  const it = DriveApp.getFilesByName(name);
  let latest = null;
  while (it.hasNext()) {
    const f = it.next();
    if (f.isTrashed()) continue;
    if (!latest || f.getLastUpdated() > latest.getLastUpdated()) latest = f;
  }
  return latest;
}

function formatIso_(s) {
  const d = new Date(s);
  return isNaN(d.getTime()) ? s : Utilities.formatDate(d, TZ, 'M/d HH:mm');
}

/** 動作確認用：状態JSONをログに出す */
function testStatus() {
  Logger.log(JSON.stringify(buildStatus_(true), null, 1).slice(0, 8000));
}
