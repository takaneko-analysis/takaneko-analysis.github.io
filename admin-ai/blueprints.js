/* 設計図（構成図・フロー図・ER図）
 * Mermaid の記法で書き、開いたときに描画する。公開リポジトリなので、IDやURLの鍵など個人を特定できる値は書かない。
 * 新しいツールを作ったら、ここに追加する（標準: automation-tool-standard）。 */
(function () {
  'use strict';
  const D = [
    {
      id: 'all', name: '全体', note: 'スマホ・GitHub・Googleアカウント・Claude・外部サービスのつながり',
      diagrams: [
        { kind: '構成図', code: `flowchart LR
  subgraph PH["📱 スマホ（PWA）"]
    A1["推し活アプリ"]
    A2["管理者AIアプリ"]
    A3["たかねこ管理（入れ物）"]
  end
  subgraph GH["GitHub"]
    R1[("automation<br>GASのソース")]
    R2[("github.io<br>管理者AI・入れ物")]
    R3[("oshi-katsu<br>推し活アプリ")]
    ACT{{"Actions<br>clasp push"}}
    PG{{"GitHub Pages"}}
  end
  subgraph GW["Googleアカウント"]
    G1["推し活API"]
    G2["管理者AI API"]
    G3["Gmail整理"]
    G4["たかねこ分析"]
    S1[("推し活データ")]
    S2[("たかねこ分析データ")]
    S3[("Gmail整理データ")]
    GM["Gmail"]
    DR["Drive"]
  end
  subgraph CL["Claude"]
    C1["定期タスク<br>週次・見張り・Walica・投稿案"]
    C2["Claude Code<br>開発・PR作成"]
  end
  subgraph EX["外部"]
    E1["takanekofan.app"]
    E2["公式サイト"]
    E3["Anthropic API"]
    E4["Googleマップ"]
    E5["Walica"]
  end
  C2 -->|PR| R1 & R3 & R2
  R1 --> ACT --> G1 & G2 & G3 & G4
  R2 & R3 --> PG --> A1 & A2 & A3
  A1 <-->|JSON| G1
  A2 <-->|JSON| G2
  A3 -.->|画面| G4
  G1 <--> S1
  G4 <--> S2
  G3 <--> S3
  G3 <--> GM
  G1 --> E1 & E2 & E3 & E4
  G4 --> E1
  G2 --> GM & DR & S1 & S2
  C1 --> GM & DR
  C1 -->|内蔵ブラウザ| E5
  C1 --> G1` },
        { kind: 'フロー図', code: `flowchart TD
  A["Claude Code が作業"] --> B["ブランチを切ってPR"]
  B --> C{"本人が確認"}
  C -->|マージ| D["GitHub Actions"]
  C -->|差し戻し| A
  D -->|GAS| E["clasp push・デプロイ更新<br>URLは変わらない"]
  D -->|アプリ| F["GitHub Pages に公開"]
  E --> G["新しい権限があれば<br>エディタで1回実行して承認"]
  H["毎朝5:00 GAS側の直接編集を検出"] -->|差分あり| B` },
      ],
    },
    {
      id: 'oshikatsu', name: '推し活', note: '3人で共有する推し活の台帳。イベントが主、支出はイベントにひも付く',
      diagrams: [
        { kind: '構成図', code: `flowchart LR
  subgraph PH["スマホ（3人）"]
    APP["推し活アプリ<br>index.html＋Service Worker"]
    LS[("端末の保存<br>db・snapshot・会話")]
  end
  subgraph GAS["推し活API（Apps Script）"]
    API["doPost / doGet"]
    TR["トリガー<br>5時 予定取り込み<br>8時 締切リマインド<br>月曜7時 週次レポート"]
  end
  SH[("スプレッドシート<br>db・cfg・実行ログ")]
  PROP[("スクリプトプロパティ<br>APIキー・使用回数")]
  APP <--> LS
  APP <-->|"sync（差分）・chat・news"| API
  API <-->|"ロックして読み書き"| SH
  API --- PROP
  TR --> API
  API -->|予定| TF["takanekofan.app"]
  API -->|お知らせ| OF["公式サイト wp-json"]
  API -->|AI| AN["Claude Haiku"]
  API -->|距離| MP["Googleマップ"]
  API -->|"メール"| ML["Gmail（締切・エラー・週次）"]
  CAL["Googleカレンダー"] -->|"購読 ?action=ics"| API
  CT["Claude 定期タスク（毎晩）"] -->|"Walicaを読む"| WL["Walica"]
  CT -->|sync| API` },
        { kind: 'フロー図', code: `sequenceDiagram
  autonumber
  actor U as 利用者
  participant A as アプリ
  participant G as 推し活API
  participant S as シート
  participant H as Claude Haiku
  U->>A: 支出を入力
  A->>A: 端末に保存（すぐ表示）
  A->>G: sync（変わった項目だけ）
  G->>S: ロックして反映・版を上げる
  G-->>A: 最新のdbと版
  U->>A: AIに「高速代6600円を割り勘で」
  A->>G: chat（質問＋集計済みデータ）
  G->>H: messages＋tools
  H-->>G: 回答＋登録の提案
  G-->>A: 提案カード
  U->>A: 「追加する」
  A->>G: sync` },
        { kind: 'ER図', code: `erDiagram
  MEMBER ||--o{ EXPENSE : "払う(payer)"
  MEMBER }o--o{ EXPENSE : "割る(targets)"
  MEMBER }o--o{ EVENT : "参加(attend)"
  EVENT ||--o{ EXPENSE : "eventId"
  EVENT ||--o{ DEADLINE : "deadlines"
  EVENT ||--o| TICKET : "ticket"
  REQUEST }o--o| EVENT : "取り込み先"
  MEMBER {
    string id PK "m0〜m2"
    string name
    string color
    string oshi "推しメン"
  }
  EVENT {
    string id PK "tk-日付-ハッシュ / ev-"
    date date
    string name
    string type
    string venue
    number km "往復"
    bool settled "精算済み"
    map attend "人ごと"
    map travel "人ごとの手段"
  }
  EXPENSE {
    string id PK "wk- 割り勘 / pv- 個人"
    string eventId FK
    number amount
    string payer FK
    list targets
    bool personal
    string cat "交通・チケット等"
    string item "CD・スペメの品目"
    number qty
    string date "または period / year（目安）"
  }
  DEADLINE {
    string id PK
    string label "申込・入金"
    date date
    list members
    bool done
  }
  TICKET {
    list tiers "席種と価格"
    number parts "部数"
  }
  REQUEST {
    string id PK
    string url "Walica"
    string status "pending/done/error"
  }` },
      ],
    },
    {
      id: 'admin', name: '管理者AI', note: '全ツールの稼働を毎週判定し、判断が要るものを承認待ちに出す',
      diagrams: [
        { kind: '構成図', code: `flowchart LR
  APP["管理者AIアプリ"] <-->|"鍵付きJSON"| API["管理者AI API（GAS）"]
  API -->|"エラー・週次レポート"| GM["Gmail"]
  API -->|"実行ログ"| SH[("各ツールのシート")]
  API -->|"最新の判定"| ST[("Drive: status.json")]
  API -->|"承認結果"| DC[("Drive: decisions.json")]
  WK["Claude 週次タスク（月曜）"] -->|読む| GM & DC
  WK -->|書く| ST
  WK -->|読む・更新| REG[("台帳 admin-registry")]
  WT["Claude 見張り（毎朝）"] -->|"新しいエラー"| GM
  WT -->|通知| PUSH["スマホ通知"]` },
        { kind: 'フロー図', code: `flowchart TD
  A["月曜 週次タスク"] --> B["台帳と承認結果を読む"]
  B --> C["承認済みの件を実行"]
  C --> D["メール・ログ・定期タスクを調べる"]
  D --> E{"判定"}
  E --> F["稼働中 / 要確認 / 停止の疑い / 未確認"]
  F --> G["判断が要る件を承認待ちに"]
  G --> H["status.json を書く"]
  H --> I["アプリに表示・スマホに要約"]
  I --> J{"本人が承認・却下"}
  J --> K["decisions.json に記録"]
  K -->|翌週| B` },
      ],
    },
    {
      id: 'gmail', name: 'Gmail整理', note: '不要メール整理・カード利用の取り込み・ストレージ記録・週次レポート',
      diagrams: [
        { kind: 'フロー図', code: `flowchart LR
  T4["4時 削除候補の更新"] --> D1[("削除候補")]
  T5["5時 ストレージ記録"] --> D2[("ストレージ履歴")]
  T6a["6時 メール整理"] --> GM["Gmail<br>ルールに合うものをゴミ箱へ"]
  T6b["6時 支出取り込み"] -->|"カード利用通知を読む"| D3[("支出")]
  R[("カテゴリルール")] --> T6b
  T9["9時 死活確認"] -->|"止まっていれば"| ER["[自動化エラー] メール"]
  W["月曜7時 週次レポート"] --> D1 & D2 & D3
  W --> MAIL["[Gmail整理] 週次レポート<br>冒頭に稼働状況"]` },
        { kind: 'ER図', code: `erDiagram
  CATEGORY_RULE ||--o{ SPENDING : "店名で分類"
  SPENDING {
    date date
    string method "支払い方法"
    string shop
    number amount
    string category
    string type
    string source "元メールのID（重複防止）"
    string memo
  }
  CATEGORY_RULE {
    string keyword
    string category
  }
  CANDIDATE {
    string id PK "DriveのファイルID"
    string name
    number size
    date used "最終使用"
    string reason
    string kind
    string status "候補・削除済みなど"
    date added
  }
  STORAGE_HISTORY {
    date date
    number total_gb
    number drive_gb
    number trash_gb
  }` },
      ],
    },
    {
      id: 'takaneko', name: 'たかねこ分析', note: 'セトリを毎日取得して年別・楽曲別に集計し、分析サイトに出す',
      diagrams: [
        { kind: 'フロー図', code: `flowchart LR
  T["毎日3時 自動実行"] --> F["takanekofan.app から<br>新しいセトリを取得"]
  F -->|"2部制・複数ステージは別行"| L[("イベントログ")]
  L --> Y[("年別シート")]
  L --> S[("楽曲分解シート")]
  Y & S --> P["サイト用に整形"]
  P --> W["分析サイト"]
  T --> RL[("実行ログ")]
  RL --> AD["管理者AI APIが読む"]
  M["月曜 週次ステータス"] --> MAIL["[自動化レポート] たかねこ分析"]` },
        { kind: 'ER図', code: `erDiagram
  EVENT_LOG ||--o{ SONG_ROW : "セトリを分解"
  EVENT_LOG {
    string url "＋イベント名で一意"
    date date
    string weekday
    string event_name "【第二部】など付き"
    string setlist
    string encore
    number songs
    number encore_songs
    string venue
    datetime fetched_at
  }
  SONG_ROW {
    string song
    date date
    string event_name
    bool encore
  }
  RUN_LOG {
    datetime at
    string job
    string result
    string detail
    number seconds
  }` },
      ],
    },
  ];

  let loaded = null, current = 'all', kind = null, n = 0;
  function loadMermaid() {
    if (loaded) return loaded;
    loaded = new Promise((ok, ng) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
      s.onload = () => {
        const dark = matchMedia('(prefers-color-scheme: dark)').matches;
        window.mermaid.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'default', securityLevel: 'strict', fontFamily: 'Hiragino Sans, Noto Sans JP, sans-serif', flowchart: { htmlLabels: true, curve: 'basis' } });
        ok(window.mermaid);
      };
      s.onerror = () => { loaded = null; ng(new Error('図の描画ライブラリを読み込めませんでした（通信を確認）')); };
      document.head.append(s);
    });
    return loaded;
  }
  function chip(label, on, fn) { const b = document.createElement('button'); b.className = 'chip'; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.textContent = label; b.addEventListener('click', fn); return b; }
  let mode = 'diagram';
  async function render() {
    const root = document.getElementById('design');
    const seg = document.createElement('div'); seg.className = 'seg';
    [['diagram', '設計図'], ['tools', '道具の役割'], ['steps', '次の手順']].forEach(([k, l]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.setAttribute('aria-pressed', k === mode ? 'true' : 'false');
      b.addEventListener('click', () => { mode = k; render(); window.scrollTo(0, 0); }); seg.append(b);
    });
    if (mode !== 'diagram' && window.LEARN) {
      const box = document.createElement('div'); box.className = 'learn';
      box.innerHTML = mode === 'tools'
        ? '<p class="note">今使っている道具を、役割ごとに並べています。タップで詳しく。</p>' + window.LEARN.toolsHtml()
        : '<p class="note">新しい推し活（oshikatsu-next）を進める手順です。上から順に。</p>' + window.LEARN.stepsHtml();
      root.replaceChildren(seg, box); window.LEARN.bindCopy(box); return;
    }
    const p = D.find((x) => x.id === current);
    if (!kind || !p.diagrams.some((d) => d.kind === kind)) kind = p.diagrams[0].kind;
    const tabs = document.createElement('div'); tabs.className = 'chips';
    D.forEach((x) => tabs.append(chip(x.name, x.id === current, () => { current = x.id; render(); })));
    const kinds = document.createElement('div'); kinds.className = 'chips';
    p.diagrams.forEach((d) => kinds.append(chip(d.kind, d.kind === kind, () => { kind = d.kind; render(); })));
    const note = document.createElement('p'); note.className = 'note'; note.textContent = p.note;
    const box = document.createElement('div'); box.className = 'diagram'; box.textContent = '描画中…';
    const src = document.createElement('details'); src.innerHTML = '<summary>図の元（Mermaid）</summary>';
    const pre = document.createElement('pre'); pre.textContent = p.diagrams.find((d) => d.kind === kind).code; src.append(pre);
    root.replaceChildren(seg, tabs, kinds, note, box, src);
    try {
      const m = await loadMermaid();
      const { svg } = await m.render('bp' + (++n), p.diagrams.find((d) => d.kind === kind).code);
      box.innerHTML = svg;
    } catch (e) { box.textContent = '図を描けませんでした: ' + e.message; }
  }
  window.renderBlueprints = render;
  window.BLUEPRINTS = D;
})();
