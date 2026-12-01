/* 学ぶ：道具の役割と、次に進む手順
 * 管理者アプリの「設計図」タブと、まとめページの両方がこのデータを使う。
 * 公開リポジトリなので、鍵やIDなど個人を特定できる値は書かない。 */
(function () {
  'use strict';

  /* ---------- 道具の辞典 ---------- */
  // layer: 1=使う(画面) 2=処理・保存 3=保管・公開 4=作る・見張る 0=PCの道具
  const TOOLS = [
    { name: 'Git', layer: 0, one: 'ファイルの変更履歴を記録する', role: 'いつ・誰が・何を変えたかを残し、いつでも前の状態に戻せる。「コミット」が1回分の記録。', where: 'あなたのPC', now: 'すべてのリポジトリ', cmd: 'git add . / git commit -m "…" / git push' },
    { name: 'GitHub', layer: 3, one: 'Gitの記録をネット上に置く場所', role: 'コードの保管庫（リポジトリ）。PR（プルリクエスト）で変更を見てからマージ（取り込み）する。', where: 'ネット（github.com）', now: 'automation・oshi-katsu・github.io・oshikatsu-next', cmd: '' },
    { name: 'GitHub CLI（gh）', layer: 0, one: 'GitHubを黒い画面から操作する', role: 'リポジトリ作成・PR作成・ログインをコマンドでできる。', where: 'あなたのPC', now: 'ログイン・リポジトリ作成', cmd: 'gh auth login / gh repo create / gh pr create' },
    { name: 'GitHub Pages', layer: 3, one: 'リポジトリのHTMLをそのまま公開する', role: '置いたファイルが https://…github.io/… で見られるようになる。サーバーの管理がいらない。', where: 'ネット', now: '推し活アプリ・管理者アプリの配信', cmd: '' },
    { name: 'GitHub Actions', layer: 3, one: 'GitHub上で自動で処理を動かす', role: 'マージやPRをきっかけに、テスト・ビルド・反映を自動で行う（CI/CD）。', where: 'ネット（GitHubのサーバー）', now: 'マージでApps Scriptへ自動反映', cmd: '.github/workflows/*.yml に書く' },
    { name: 'Node.js', layer: 0, one: 'JavaScriptをPCで動かす土台', role: 'ブラウザの外でJavaScriptを動かす。Vite・テスト・ビルドなど開発の道具はこの上で動く。', where: 'あなたのPC', now: '開発の道具を動かす', cmd: 'node -v' },
    { name: 'pnpm', layer: 0, one: 'ライブラリ（部品）を取ってくる道具', role: 'package.json に書いた部品をダウンロードして node_modules に置く。npmより速く容量も少ない。', where: 'あなたのPC', now: 'oshikatsu-next', cmd: 'pnpm install / pnpm add 名前 / pnpm dev' },
    { name: 'VS Code', layer: 0, one: 'コードを書くエディタ', role: 'ファイルの編集・ターミナル・Gitの操作を1つの画面で行う。', where: 'あなたのPC', now: 'oshikatsu-next の編集', cmd: 'code .' },
    { name: 'HTML・CSS・JavaScript', layer: 1, one: '画面を作る3つの言語', role: 'HTML＝何を置くか、CSS＝見た目、JavaScript＝動き。ブラウザが読めるのはこの3つだけ。', where: 'ブラウザ', now: '今の推し活・管理者アプリはこれを直接書いている', cmd: '' },
    { name: 'TypeScript', layer: 1, one: '型のついたJavaScript', role: '「この変数は数字」などを書いておくと、間違いを書いている途中で教えてくれる。最後はJavaScriptに変換される。', where: 'あなたのPC（変換）', now: 'oshikatsu-next', cmd: '.ts / .tsx ファイル' },
    { name: 'React', layer: 1, one: '画面を部品の組み合わせで作る', role: 'カード・一覧などの部品（コンポーネント）を作って組み合わせる。データが変わると部品が自動で描き直される。', where: 'ブラウザ', now: 'oshikatsu-next の画面', cmd: '.tsx ファイル・useState・useEffect' },
    { name: 'Vite', layer: 0, one: '開発用サーバーとビルドの道具', role: '保存するとすぐ画面に反映する（pnpm dev）。公開用に1つにまとめる（pnpm build）。', where: 'あなたのPC', now: 'oshikatsu-next', cmd: 'pnpm dev（localhost:5173）/ pnpm build' },
    { name: 'Vitest', layer: 0, one: '自動テストの道具', role: '「この計算はこの答えになるはず」を書いておき、何度でも自動で確かめる。', where: 'あなたのPC・GitHub Actions', now: 'これから（精算の計算）', cmd: 'pnpm test' },
    { name: 'Docker', layer: 0, one: 'PCの中に小さな別のパソコンを作る', role: 'データベースなどを、PCを汚さずに箱（コンテナ）の中で動かす。Supabaseのローカル版はこの中で動く。', where: 'あなたのPC', now: 'Supabaseのローカル環境', cmd: 'Docker Desktop を起動しておく' },
    { name: 'Supabase', layer: 2, one: 'データベース＋ログイン＋APIのセット', role: 'PostgreSQLのデータベースに、ログイン機能と、画面から直接読み書きできるAPIが最初から付いている。', where: 'ローカル（Docker）／本番（supabase.com）', now: 'oshikatsu-next', cmd: 'pnpm supabase start / db reset / gen types' },
    { name: 'PostgreSQL', layer: 2, one: '本物のデータベース', role: '表（テーブル）にデータを入れ、SQLで検索・集計する。表どうしのつながり（外部キー）を守ってくれる。', where: 'Supabaseの中', now: 'members・events など', cmd: 'select * from members;' },
    { name: 'マイグレーション', layer: 2, one: '表の作り方を書いたSQLファイル', role: '表の追加・変更を順番にファイルで残す。同じファイルで、PCにも本番にも同じ表が作れる。', where: 'supabase/migrations/', now: 'init・events', cmd: 'pnpm supabase migration new 名前' },
    { name: 'RLS（行レベルセキュリティ）', layer: 2, one: '誰がどの行を読めるかの決まり', role: '画面から直接データベースを触れるので、「ログインした3人だけ」などの決まりをデータベース側に書く。', where: 'PostgreSQL', now: 'これから', cmd: 'create policy …' },
    { name: 'supabase-js', layer: 1, one: '画面からSupabaseを呼ぶ部品', role: 'supabase.from("members").select() のように、画面のコードからデータを読み書きする。', where: 'ブラウザ', now: 'これから', cmd: 'pnpm add @supabase/supabase-js' },
    { name: 'Apps Script', layer: 2, one: 'Googleのサーバーで動くJavaScript', role: 'スプレッドシート・Gmail・Driveを操作できる。今の推し活APIや定時処理はこれ。', where: 'Googleのサーバー', now: '推し活API・管理者AI API・Gmail整理・たかねこ分析', cmd: '' },
    { name: 'スプレッドシート', layer: 2, one: '今のデータの置き場所', role: '今の推し活は、データ全体をJSONという文字にしてセルに保存している。手軽だが検索・集計・同時編集に弱い。', where: 'Googleドライブ', now: '推し活アプリデータ・たかねこ分析', cmd: '' },
    { name: 'Mermaid', layer: 4, one: '文字から図を描く道具', role: '「AからBへ矢印」と文字で書くと、構成図・フロー図・ER図にしてくれる。図をGitで管理できる。', where: 'ブラウザ', now: '管理者アプリの設計図', cmd: 'flowchart / sequenceDiagram / erDiagram' },
    { name: 'Claude Code', layer: 4, one: 'コードを書くAI', role: 'リポジトリを読んでコードを書き、PRを出す。これからはレビュー役にも使う。', where: 'クラウド／あなたのPC', now: 'すべてのPR', cmd: '' },
    { name: 'Claude Haiku', layer: 4, one: 'アプリの中で答える小さなAI', role: '推し活のAIタブ。Apps Script経由でAnthropic APIを呼ぶ。Consoleのクレジットを使う。', where: 'Anthropicのサーバー', now: '推し活のAIチャット', cmd: '' },
  ];

  const LAYERS = { 0: 'PCの道具', 1: '画面', 2: '処理・保存', 3: '保管・公開', 4: '作る・見張る' };

  /* ---------- 次の手順 ---------- */
  // phase 1：画面とデータベースをつなぐ（今ここ） / phase 2：本番に出す
  const STEPS = [
    { phase: 0, title: '先に確認すること（会社のルール）', why: '会社のPCは、会社の決まりが優先。後から問題にならないように、始める前に確かめる。', tools: ['Docker', 'GitHub'],
      body: [
        ['text', '① ソフトを自分で入れてよいか（管理者権限があるか）。'],
        ['text', '② 個人のGitHubアカウントを会社PCで使ってよいか。会社にGitHubのOrganizationがある場合は、どちらのアカウントで作業するか。'],
        ['text', '③ Docker Desktop は、従業員250人以上または売上1000万ドル以上の会社では有料プランが必要。使えない場合は、手順5の「B：クラウド」で進められる。'],
      ], check: '①〜③の答えが分かっている' },
    { phase: 0, title: '道具を入れる', why: '自宅PCと同じ道具をそろえる。PowerShellで1行ずつ実行する。', tools: ['Git', 'Node.js', 'VS Code', 'GitHub CLI（gh）'],
      body: [
        ['text', '管理者権限がある場合（PowerShellを「管理者として実行」）：'],
        ['code', 'winget install -e --id Git.Git --accept-package-agreements --accept-source-agreements\nwinget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements\nwinget install -e --id Microsoft.VisualStudioCode --accept-package-agreements --accept-source-agreements\nwinget install -e --id GitHub.cli --accept-package-agreements --accept-source-agreements'],
        ['text', '管理者権限がない場合は、自分のユーザーだけに入れる。通らないものは情報システム部門に依頼する。'],
        ['code', 'winget install -e --id Microsoft.VisualStudioCode --scope user\nwinget install -e --id Git.Git --scope user\nwinget install -e --id Schniz.fnm --scope user\nwinget install -e --id GitHub.cli --scope user'],
        ['text', 'fnm は Node.js を権限なしで入れる道具。入れたら PowerShell を開き直して次を実行する。'],
        ['code', 'fnm install --lts\nfnm default lts-latest\nSet-ExecutionPolicy -Scope CurrentUser RemoteSigned\nif (!(Test-Path $PROFILE)) { New-Item -ItemType File -Force $PROFILE | Out-Null }\nAdd-Content $PROFILE \'fnm env --use-on-cd | Out-String | Invoke-Expression\''],
        ['text', 'Set-ExecutionPolicy で確認が出たら Y。会社の設定で拒否される場合は、情報システム部門に Node.js のインストールを依頼する。'],
        ['text', 'PowerShell を開き直して確認し、pnpm も入れる。'],
        ['code', 'git --version\nnode -v\ngh --version\nnpm install -g pnpm\npnpm -v'],
      ], check: '5つともバージョンが表示される' },
    { phase: 0, title: '初期設定とGitHubへのログイン', why: 'コミットに残る名前を設定し、このPCからGitHubを使えるようにする。', tools: ['Git', 'GitHub CLI（gh）'],
      body: [
        ['code', 'git config --global user.name "haya10"\ngit config --global user.email "GitHubに登録しているメールアドレス"\ngit config --global init.defaultBranch main\ngh auth login --hostname github.com --git-protocol https --web'],
        ['text', 'ブラウザでは、oshikatsu-next を持っているアカウント（takaneko-analysis）でログインする。会社のアカウントにもログインしている場合は、次で切り替えられる。'],
        ['code', 'gh auth status\ngh auth switch'],
      ], check: 'gh auth status に takaneko-analysis が Active で表示される' },
    { phase: 0, title: 'コードを持ってくる（クローン）', why: 'クローン＝GitHubにあるリポジトリを、履歴ごとPCにコピーすること。', tools: ['GitHub CLI（gh）', 'pnpm', 'VS Code'],
      body: [
        ['code', 'mkdir $HOME\\dev -Force\ncd $HOME\\dev\ngh repo clone takaneko-analysis/oshikatsu-next\ncd oshikatsu-next\npnpm install\ncode .'],
        ['text', 'pnpm で supabase のエラーが出たら、pnpm approve-builds で supabase に印を付ける。'],
      ], check: 'VS Code に oshikatsu-next が開き、supabase フォルダが見える' },
    { phase: 0, title: 'データベースを用意する', why: 'Docker が使えるかどうかで2通り。どちらでも同じマイグレーションで同じ表ができる。', tools: ['Supabase', 'Docker', 'マイグレーション'],
      body: [
        ['text', 'A：Docker（または無料の Rancher Desktop）が使える場合。自宅と同じ。'],
        ['code', 'pnpm supabase start\npnpm supabase db reset'],
        ['text', 'B：使えない場合は、supabase.com に無料のプロジェクトを作り、そこに表を作る。プロジェクトIDは、ダッシュボードのURL（/project/○○○）の部分。'],
        ['code', 'pnpm supabase login\npnpm supabase link --project-ref プロジェクトID\npnpm supabase db push --include-seed'],
        ['text', 'B の場合、.env.local の URL と鍵は supabase.com の Project Settings → API Keys の値を使う。'],
      ], check: 'Studio（AはPC、Bは supabase.com）の Table Editor に members などが並ぶ' },
    { phase: 0, title: '2台で行き来するときの決まり', why: '自宅と会社で同じリポジトリを触るので、始める前に最新を取り、終わったら送る。忘れると変更がぶつかる。', tools: ['Git', 'GitHub'],
      body: [
        ['text', '始めるとき（GitHubの最新をPCへ＝プル）：'],
        ['code', 'git pull'],
        ['text', '終わるとき（PCの変更をGitHubへ＝プッシュ）：'],
        ['code', 'git add .\ngit commit -m "今日やったこと"\ngit push'],
        ['text', '.env.local は Git に入らないので、PCごとに作る。'],
      ], check: 'もう1台で git pull すると、今日の変更が入ってくる' },
    { phase: 1, title: '毎回の始め方と終わり方', why: '開発するときは、毎回データベースと画面の2つを起動する。', tools: ['Docker', 'Supabase', 'Vite'],
      body: [
        ['text', '① Docker Desktop を起動して、左下が緑の「Engine running」になるのを待つ。'],
        ['text', '② VS Code で oshikatsu-next を開き、下のターミナルで次を実行する。'],
        ['code', 'pnpm supabase start\npnpm dev'],
        ['text', '③ 終わるときは、pnpm dev を Ctrl＋C で止めてから、データベースも止める。'],
        ['code', 'pnpm supabase stop'],
      ], check: 'http://localhost:5173（画面）と http://127.0.0.1:54323（Studio）が開ける' },
    { phase: 1, title: '画面からデータベースを読む決まりを作る（RLS）', why: 'Supabaseは画面から直接データベースを読むので、「誰が読めるか」をデータベース側に書く必要がある。まずは開発中だけ「誰でも読める」にする。', tools: ['RLS（行レベルセキュリティ）', 'マイグレーション'],
      body: [
        ['code', 'pnpm supabase migration new read_policies'],
        ['text', 'できた supabase/migrations/…_read_policies.sql に次を書いて保存する。'],
        ['code', "-- 読み取りを許可する（ログイン機能を作るまでの、開発中だけの設定）\nalter table members          enable row level security;\nalter table events           enable row level security;\nalter table attendances      enable row level security;\nalter table expenses         enable row level security;\nalter table expense_shares   enable row level security;\nalter table deadlines        enable row level security;\nalter table deadline_members enable row level security;\n\ncreate policy \"開発中は誰でも読める\" on members          for select using (true);\ncreate policy \"開発中は誰でも読める\" on events           for select using (true);\ncreate policy \"開発中は誰でも読める\" on attendances      for select using (true);\ncreate policy \"開発中は誰でも読める\" on expenses         for select using (true);\ncreate policy \"開発中は誰でも読める\" on expense_shares   for select using (true);\ncreate policy \"開発中は誰でも読める\" on deadlines        for select using (true);\ncreate policy \"開発中は誰でも読める\" on deadline_members for select using (true);\n\ngrant select on all tables in schema public to anon, authenticated;"],
        ['code', 'pnpm supabase db reset'],
      ], check: 'Studio の Policies 画面（Authentication または Database の中）に「開発中は誰でも読める」が7つ並ぶ' },
    { phase: 1, title: '画面にSupabaseの部品を入れる', why: '画面のコードからデータベースを呼ぶための部品（supabase-js）を入れる。', tools: ['pnpm', 'supabase-js'],
      body: [
        ['code', 'pnpm add @supabase/supabase-js'],
      ], check: 'package.json の dependencies に @supabase/supabase-js が増える' },
    { phase: 1, title: '接続先を設定ファイルに書く（.env.local）', why: 'データベースの場所と鍵は、コードに直接書かず設定ファイルに分ける。.local の付くファイルはGitに入らない（.gitignore 済み）。', tools: ['Vite', 'Supabase'],
      body: [
        ['text', '次でローカルの接続先が表示される。「Project URL」と「Publishable」の値を使う。'],
        ['code', 'pnpm supabase status'],
        ['text', 'oshikatsu-next の一番上（package.json と同じ場所）に .env.local というファイルを作って書く。'],
        ['code', 'VITE_SUPABASE_URL=http://127.0.0.1:54321\nVITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…（statusに出た値）'],
        ['text', 'VITE_ で始まる名前だけが画面のコードから読める（Viteの決まり）。'],
      ], check: 'git status で .env.local が出てこない（Gitに入らない）' },
    { phase: 1, title: '表の形をTypeScriptの型にする', why: 'データベースの表から型を自動で作ると、列名の打ち間違いや型の違いを書いている途中で教えてくれる。', tools: ['Supabase', 'TypeScript'],
      body: [
        ['text', 'PowerShell の「>」は文字コードがUTF-16になるので、Out-File で UTF-8 を指定する。'],
        ['code', 'mkdir src/lib -Force\npnpm supabase gen types typescript --local | Out-File -Encoding utf8 src/lib/database.types.ts'],
        ['text', '表を変えたら、毎回このコマンドを実行し直す。'],
      ], check: 'src/lib/database.types.ts に members・events などが書かれている' },
    { phase: 1, title: 'Supabaseにつなぐ部品を作る', why: '接続は1か所にまとめ、ほかのファイルはここから使う。', tools: ['supabase-js', 'TypeScript'],
      body: [
        ['text', 'src/lib/supabase.ts を作って書く。'],
        ['code', "import { createClient } from '@supabase/supabase-js'\nimport type { Database } from './database.types'\n\nconst url = import.meta.env.VITE_SUPABASE_URL\nconst key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY\nif (!url || !key) {\n  throw new Error('.env.local に VITE_SUPABASE_URL と VITE_SUPABASE_PUBLISHABLE_KEY を書いてください')\n}\n\nexport const supabase = createClient<Database>(url, key)"],
      ], check: 'VS Code で赤い波線が出ていない' },
    { phase: 1, title: '画面に3人と合計を表示する', why: 'ここで初めて「画面 → supabase-js → PostgreSQL」がつながる。', tools: ['React', 'supabase-js'],
      body: [
        ['text', 'src/App.tsx の中身を全部消して、次に置き換える。'],
        ['code', "import { useEffect, useState } from 'react'\nimport { supabase } from './lib/supabase'\nimport type { Database } from './lib/database.types'\n\ntype Member = Database['public']['Tables']['members']['Row']\ntype Total = Database['public']['Views']['v_member_totals']['Row']\n\nexport default function App() {\n  const [members, setMembers] = useState<Member[]>([])\n  const [totals, setTotals] = useState<Total[]>([])\n  const [error, setError] = useState<string | null>(null)\n\n  // 画面が出たときに1回だけ読む\n  useEffect(() => {\n    async function load() {\n      const m = await supabase.from('members').select('*').order('id')\n      if (m.error) return setError(m.error.message)\n      setMembers(m.data)\n      const t = await supabase.from('v_member_totals').select('*')\n      if (t.error) return setError(t.error.message)\n      setTotals(t.data)\n    }\n    load()\n  }, [])\n\n  const totalOf = (id: string) =>\n    totals.filter((t) => t.member_id === id).reduce((s, t) => s + Number(t.total ?? 0), 0)\n\n  return (\n    <main style={{ fontFamily: 'sans-serif', padding: 24, maxWidth: 480, margin: '0 auto' }}>\n      <h1>推し活（新しい版）</h1>\n      {error && <p style={{ color: 'crimson' }}>読み込めませんでした: {error}</p>}\n      <ul style={{ listStyle: 'none', padding: 0 }}>\n        {members.map((m) => (\n          <li key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #eee' }}>\n            <span style={{ width: 36, height: 36, borderRadius: '50%', background: m.color, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700 }}>\n              {m.name.slice(0, 1)}\n            </span>\n            <span style={{ flex: 1 }}>{m.name}</span>\n            <b>¥{totalOf(m.id).toLocaleString()}</b>\n          </li>\n        ))}\n      </ul>\n    </main>\n  )\n}"],
      ], check: 'localhost:5173 に「角田 ¥2,200・福田 ¥2,200・太田 ¥58,800」が出る' },
    { phase: 1, title: '精算の計算をテストする', why: '計算は画面から切り離して関数にし、テストで正しさを守る。あとで直しても壊れていないかすぐ分かる。', tools: ['Vitest', 'TypeScript'],
      body: [
        ['text', 'src/lib/settle.ts を作る。'],
        ['code', "export type Transfer = { from: string; to: string; amount: number }\n\n// 各人の「払った額 − 負担額」から、誰が誰にいくら払えばよいかを出す\nexport function settle(balances: Record<string, number>): Transfer[] {\n  const pos = Object.entries(balances).filter(([, v]) => v > 0.5).map(([id, v]) => ({ id, v })).sort((a, b) => b.v - a.v)\n  const neg = Object.entries(balances).filter(([, v]) => v < -0.5).map(([id, v]) => ({ id, v: -v })).sort((a, b) => b.v - a.v)\n  const out: Transfer[] = []\n  let i = 0\n  let j = 0\n  while (i < pos.length && j < neg.length) {\n    const amt = Math.min(pos[i].v, neg[j].v)\n    out.push({ from: neg[j].id, to: pos[i].id, amount: Math.round(amt) })\n    pos[i].v -= amt\n    neg[j].v -= amt\n    if (pos[i].v < 0.5) i++\n    if (neg[j].v < 0.5) j++\n  }\n  return out\n}"],
        ['text', '同じ場所に src/lib/settle.test.ts を作る。'],
        ['code', "import { describe, it, expect } from 'vitest'\nimport { settle } from './settle'\n\ndescribe('settle', () => {\n  it('高速代6600円を角田が立て替えて3人で割る', () => {\n    // 角田は6600払って2200負担 → +4400。福田・太田は −2200\n    expect(settle({ m0: 4400, m1: -2200, m2: -2200 })).toEqual([\n      { from: 'm1', to: 'm0', amount: 2200 },\n      { from: 'm2', to: 'm0', amount: 2200 },\n    ])\n  })\n  it('貸し借りがなければ何もしない', () => {\n    expect(settle({ m0: 0, m1: 0 })).toEqual([])\n  })\n})"],
        ['code', 'pnpm pkg set scripts.test="vitest run"\npnpm test'],
      ], check: '「2 passed」と緑で出る' },
    { phase: 1, title: 'PRごとに自動でテストする（CI）', why: 'GitHubに上げるたびに、テストとビルドが通るかを自動で確かめる。壊れた変更をマージ前に止められる。', tools: ['GitHub Actions', 'Vitest'],
      body: [
        ['text', '.github/workflows/ci.yml を作る（フォルダも作る）。'],
        ['code', "name: CI\non:\n  push:\n    branches: [main]\n  pull_request:\njobs:\n  check:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: pnpm/action-setup@v4\n        with:\n          version: 12\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 24\n          cache: pnpm\n      - run: pnpm install --frozen-lockfile\n      - run: pnpm test\n      - run: pnpm build"],
        ['code', 'git add .\ngit commit -m "画面とデータベースをつなぎ、テストとCIを追加"\ngit push'],
      ], check: 'GitHub の oshikatsu-next → Actions タブで緑のチェックが付く' },
    { phase: 2, title: 'ログインを付ける（Supabase Auth）', why: '3人だけが使えるようにする。RLSを「ログインした人だけ読める・書ける」に変える。今の推し活の一番の弱点（リンクを知っていれば誰でも編集できる）がなくなる。', tools: ['Supabase', 'RLS（行レベルセキュリティ）'], body: [['text', 'Googleログインを有効にし、members に Supabase のユーザーIDを結びつける。ポリシーを auth.uid() で書き直す。']], check: 'ログインしていないと何も見えない' },
    { phase: 2, title: '書き込み画面を作る', why: '支出の追加・参加の印付けを、新しい版でもできるようにする。', tools: ['React', 'supabase-js'], body: [['text', 'insert / update を使うフォームを部品として作る。入力チェックを型とテストで守る。']], check: '画面から追加した支出が Studio に入る' },
    { phase: 2, title: '本番のSupabaseを作ってつなぐ', why: 'PCの中だけでなく、スマホからも使えるようにする。同じマイグレーションで本番にも同じ表を作る。', tools: ['Supabase', 'マイグレーション'], body: [['code', 'pnpm supabase login\npnpm supabase link --project-ref （本番プロジェクトのID）\npnpm supabase db push']], check: 'supabase.com の Table Editor に同じ表ができる' },
    { phase: 2, title: '画面を公開する', why: 'pnpm build で作ったファイルを公開する。GitHub Pages・Cloudflare Pages・Vercel のどれでもよい。', tools: ['Vite', 'GitHub Actions', 'GitHub Pages'], body: [['text', 'CI にデプロイの手順を足し、main にマージしたら自動で公開されるようにする。']], check: 'スマホで新しい版が開ける' },
    { phase: 2, title: '今のデータを移して切り替える', why: 'スプレッドシートのJSONを、新しい表の形に変換して入れる。正規化の練習の総まとめ。', tools: ['PostgreSQL', 'TypeScript'], body: [['text', '変換スクリプトを書き、件数と合計金額が今のアプリと一致するかをテストで確かめてから切り替える。']], check: '新旧で人ごとの合計が一致する' },
  ];

  /* ---------- 描画（管理者アプリ用） ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function toolsHtml() {
    return [0, 1, 2, 3, 4].map((l) => `<h3 class="lh">${esc(LAYERS[l])}</h3>` + TOOLS.filter((t) => t.layer === l).map((t) =>
      `<details class="tool"><summary><b>${esc(t.name)}</b><span>${esc(t.one)}</span></summary><p>${esc(t.role)}</p><dl><dt>動く場所</dt><dd>${esc(t.where)}</dd><dt>今どこで使っているか</dt><dd>${esc(t.now)}</dd>${t.cmd ? `<dt>よく使う</dt><dd><code>${esc(t.cmd)}</code></dd>` : ''}</dl></details>`).join('')).join('');
  }
  function stepsHtml() {
    let n = 0;
    const H = { 0: '準備：別のPC（会社PCなど）で同じ環境を作る', 1: 'フェーズ1：画面とデータベースをつなぐ（今ここ）', 2: 'フェーズ2：本番に出す' };
    return [1, 2, 0].map((ph) => `<h3 class="lh">${H[ph]}</h3>` + STEPS.filter((s) => s.phase === ph).map((s) => {
      n++;
      return `<details class="step"${n === 1 ? ' open' : ''}${s.phase === 0 && STEPS.filter((x) => x.phase === 0)[0] === s ? ' id="second-pc"' : ''}><summary><i>${n}</i><b>${esc(s.title)}</b></summary><p class="why">${esc(s.why)}</p><p class="tl">${s.tools.map((x) => `<span>${esc(x)}</span>`).join('')}</p>` +
        s.body.map(([k, v]) => k === 'code' ? `<div class="cb"><button type="button" class="cp">コピー</button><pre>${esc(v)}</pre></div>` : `<p>${esc(v)}</p>`).join('') +
        `<p class="ok">✅ 確認：${esc(s.check)}</p></details>`;
    }).join('')).join('');
  }
  function bindCopy(root) {
    root.querySelectorAll('.cp').forEach((b) => b.addEventListener('click', () => {
      const t = b.nextElementSibling.textContent;
      navigator.clipboard.writeText(t).then(() => { b.textContent = 'コピーしました'; setTimeout(() => { b.textContent = 'コピー'; }, 1500); }, () => { b.textContent = '長押しで選択してください'; });
    }));
  }
  window.LEARN = { TOOLS, LAYERS, STEPS, toolsHtml, stepsHtml, bindCopy };
})();
