/* 管理者AI — スマホ用アプリ
 * データは利用者自身のGoogle Apps Script APIから読む（鍵はこの端末のlocalStorageだけに保存）。
 * このリポジトリには個人データを置かない。 */
(function () {
  'use strict';

  const STATUS = {
    '停止の疑い': { c: 'var(--bad)', b: 'var(--bad-bg)' },
    '要確認': { c: 'var(--warn)', b: 'var(--warn-bg)' },
    '稼働中': { c: 'var(--ok)', b: 'var(--ok-bg)' },
    '未確認': { c: 'var(--unk)', b: 'var(--unk-bg)' },
  };
  const ORDER = ['停止の疑い', '要確認', '稼働中', '未確認'];
  const KEY_API = 'adminai.api';
  const KEY_TOKEN = 'adminai.token';
  const KEY_CACHE = 'adminai.last';

  const $ = (id) => document.getElementById(id);
  const el = (tag, props, children) => {
    const n = document.createElement(tag);
    if (props) Object.keys(props).forEach((k) => {
      if (k === 'text') n.textContent = props[k];
      else if (k === 'style') Object.keys(props[k]).forEach((s) => n.style.setProperty(s, props[k][s])); // --c などのCSS変数も設定できるように
      else n.setAttribute(k, props[k]);
    });
    (children || []).forEach((c) => c && n.append(c));
    return n;
  };

  let state = null;
  let filter = 'すべて';

  /* ---------- 設定 ---------- */
  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* 保存できない環境 */ } }
  function load(key) { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } }

  function applySetupLink() {
    // 設定リンク: …/#setup&api=<URL>&token=<鍵>
    if (!location.hash.startsWith('#setup')) return;
    const params = new URLSearchParams(location.hash.slice(1).replace(/^setup&?/, ''));
    const api = params.get('api');
    const token = params.get('token');
    if (api && /^https:\/\/script\.google\.com\//.test(api)) store(KEY_API, api);
    if (token) store(KEY_TOKEN, token);
    history.replaceState(null, '', location.pathname); // 鍵をURLに残さない
  }

  function configured() { return !!(load(KEY_API) && load(KEY_TOKEN)); }

  /* ---------- 通信 ---------- */
  async function fetchStatus(fresh) {
    const url = new URL(load(KEY_API));
    url.searchParams.set('action', 'status');
    url.searchParams.set('token', load(KEY_TOKEN));
    if (fresh) url.searchParams.set('fresh', '1');
    const res = await fetch(url.toString(), { method: 'GET', redirect: 'follow', cache: 'no-store' });
    if (!res.ok) throw new Error('APIに接続できませんでした（' + res.status + '）');
    const body = await res.json();
    if (!body.ok) throw new Error(body.error === 'unauthorized' ? '鍵が違います。設定を確認してください' : body.error);
    return body.data;
  }

  async function postDecision(id, choice, note) {
    const res = await fetch(load(KEY_API), {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // プリフライトを避ける
      body: JSON.stringify({ token: load(KEY_TOKEN), action: 'decide', id, choice, note }),
    });
    const body = await res.json();
    if (!body.ok) throw new Error(body.error || '記録に失敗しました');
    return body.data;
  }

  async function refresh(fresh) {
    if (!configured()) { show('settings'); renderUpdated('未設定です。設定リンクを開いてください'); return; }
    $('refresh').classList.add('spin');
    hideError();
    try {
      state = await fetchStatus(fresh);
      store(KEY_CACHE, JSON.stringify(state));
      render();
    } catch (err) {
      showError(err.message + (state ? '（前回の内容を表示中）' : ''));
    } finally {
      $('refresh').classList.remove('spin');
    }
  }

  /* ---------- 表示 ---------- */
  function fmt(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function renderUpdated(text) { $('updated').textContent = text; }

  function render() {
    if (!state) return;
    renderUpdated('更新 ' + fmt(state.generatedAt) + (state.analysisAt ? '・Claudeの点検 ' + fmt(state.analysisAt) : ''));
    const c = state.counts || {};
    const bad = c['停止の疑い'] || 0, warn = c['要確認'] || 0;
    $('lead').textContent = bad + warn === 0
      ? '止まっているツールはありません。'
      : '停止の疑い ' + bad + '件・要確認 ' + warn + '件があります。';

    $('tiles').replaceChildren(...ORDER.map((s) => el('div', { class: 'tile', style: { '--c': STATUS[s].c } }, [
      el('b', { text: String(c[s] || 0) }), el('span', { text: s }),
    ])));

    renderDecisions();
    renderTopics();
    renderFilters();
    renderTools();
    renderAlerts();
  }

  function renderDecisions() {
    const list = (state.decisions || []);
    const pending = list.filter((d) => !d.decided);
    $('decisions-h').hidden = list.length === 0;
    $('decisions-h').textContent = pending.length ? '承認待ち（' + pending.length + '件）' : '承認済み・却下済み';
    $('decisions').replaceChildren(...list.map((d) => {
      const card = el('div', { class: 'card decision', style: { '--c': d.decided ? 'var(--line)' : 'var(--accent)' } }, [
        el('div', { class: 'card-title', text: d.title }),
        el('p', { class: 'signal', text: d.detail || '' }),
      ]);
      if (d.effect) card.append(el('p', { class: 'note', text: '承認すると: ' + d.effect }));
      if (d.decided) {
        card.append(el('div', { class: 'decided', text: (d.decided.choice === 'approve' ? '✅ 承認済み' : '✋ 却下') + '（' + fmt(d.decided.at) + '）' + (d.decided.note ? ' メモ: ' + d.decided.note : '') }));
      } else {
        const approve = el('button', { class: 'approve', type: 'button', text: '承認' });
        const reject = el('button', { type: 'button', text: '却下' });
        approve.addEventListener('click', () => decide(d, 'approve'));
        reject.addEventListener('click', () => decide(d, 'reject'));
        card.append(el('div', { class: 'actions' }, [reject, approve]));
      }
      return card;
    }));
  }

  function renderTopics() {
    const topics = (state.topics || []).slice().sort((a, b) => a.rank - b.rank);
    $('topics').replaceChildren(...(topics.length ? topics.map((t) => el('li', { class: 'card topic' }, [
      el('span', { class: 'rank', text: String(t.rank) }),
      el('div', null, [el('div', { class: 'card-title', text: t.title }), el('div', { class: 'topic-detail', text: t.detail || '' })]),
    ])) : [el('li', { class: 'empty', text: 'まだトピックはありません' })]));
  }

  function renderFilters() {
    const options = ['すべて'].concat(ORDER);
    $('filters').replaceChildren(...options.map((o) => {
      const n = (state.tools || []).filter((t) => o === 'すべて' || t.status === o).length;
      const b = el('button', { class: 'chip', role: 'tab', 'aria-selected': String(filter === o), type: 'button', text: o + ' ' + n });
      b.addEventListener('click', () => { filter = o; renderFilters(); renderTools(); });
      return b;
    }));
  }

  function renderTools() {
    const tools = (state.tools || [])
      .filter((t) => filter === 'すべて' || t.status === filter)
      .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
    $('tools').replaceChildren(...(tools.length ? tools.map(toolCard) : [el('div', { class: 'empty', text: '該当するツールはありません' })]));
  }

  function toolCard(t) {
    const s = STATUS[t.status] || STATUS['未確認'];
    const card = el('article', { class: 'card', style: { '--c': s.c, '--cb': s.b } }, [
      el('div', { class: 'card-head' }, [
        el('div', null, [el('div', { class: 'card-title', text: t.name }), el('div', { class: 'area', text: t.area || '' })]),
        el('span', { class: 'badge', text: t.status }),
      ]),
      el('p', { class: 'signal', text: t.signal || '' }),
    ]);
    if (t.live && t.live.length) {
      const dot = { '稼働中': '🟢 ', '未確認': '⚪ ', '要確認': '🟡 ', '停止の疑い': '🔴 ' };
      card.append(el('div', { class: 'live' }, t.live.map((l) => el('div', { text: (dot[l.status] || '⚪ ') + l.text }))));
    }
    const rows = [['わかったこと', t.finding], ['原因の見立て', t.cause], ['次の一手', t.action], ['改善アイデア', t.idea]]
      .filter((r) => r[1] && r[1] !== '-');
    if (rows.length) {
      const dl = el('dl');
      rows.forEach((r) => dl.append(el('dt', { text: r[0] }), el('dd', { text: r[1] })));
      card.append(el('details', null, [el('summary', { text: '詳しく' }), dl]));
    }
    return card;
  }

  function renderAlerts() {
    const alerts = state.alerts || [];
    const badge = $('alert-badge');
    badge.hidden = alerts.length === 0;
    badge.textContent = String(alerts.length);
    $('alerts').replaceChildren(...(alerts.length ? alerts.map((a) => el('div', { class: 'card', style: { '--c': 'var(--bad)' } }, [
      el('div', { class: 'card-title', text: a.tool }),
      el('p', { class: 'signal', text: a.summary }),
      el('div', { class: 'area', text: fmt(a.at) }),
    ])) : [el('div', { class: 'empty', text: '直近7日のエラー通知はありません 🎉' })]));
  }

  /* ---------- 承認 ---------- */
  function decide(d, choice) {
    const dlg = $('confirm');
    $('confirm-text').textContent = (choice === 'approve' ? '承認しますか？\n' : '却下しますか？\n') + d.title;
    $('confirm-note').value = '';
    $('confirm-ok').textContent = choice === 'approve' ? '承認する' : '却下する';
    dlg.onclose = async () => {
      if (dlg.returnValue !== 'ok') return;
      try {
        await postDecision(d.id, choice, $('confirm-note').value);
        await refresh(true);
      } catch (err) {
        showError(err.message);
      }
    };
    dlg.showModal();
  }

  /* ---------- 画面切り替え ---------- */
  function show(view) {
    ['home', 'tools', 'alerts', 'design', 'settings'].forEach((v) => { $('view-' + v).hidden = v !== view; });
    if (view === 'design' && window.renderBlueprints) window.renderBlueprints();
    document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    if (view === 'settings') { $('api').value = load(KEY_API); $('token').value = load(KEY_TOKEN); }
    window.scrollTo(0, 0);
  }

  function showError(msg) { const e = $('error'); e.textContent = msg; e.hidden = false; }
  function hideError() { $('error').hidden = true; }

  /* ---------- 起動 ---------- */
  document.querySelectorAll('.tabbar button').forEach((b) => b.addEventListener('click', () => show(b.dataset.view)));
  $('refresh').addEventListener('click', () => refresh(true));
  $('save').addEventListener('click', () => {
    const api = $('api').value.trim();
    if (!/^https:\/\/script\.google\.com\//.test(api)) { $('settings-msg').textContent = 'APIのURLは https://script.google.com/ で始まるものを入れてください'; return; }
    store(KEY_API, api);
    store(KEY_TOKEN, $('token').value.trim());
    $('settings-msg').textContent = '保存しました';
    show('home');
    refresh(true);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && configured()) refresh(false); });

  applySetupLink();
  try { const cached = JSON.parse(load(KEY_CACHE) || 'null'); if (cached) { state = cached; render(); } } catch (e) { /* なし */ }
  if (!state) $('tiles').replaceChildren(...[0, 1, 2, 3].map(() => el('div', { class: 'skeleton' })));
  refresh(false);

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
