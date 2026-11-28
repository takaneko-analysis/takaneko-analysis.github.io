# 管理者AI（スマホ用アプリ）

自作の自動化ツール（GAS・定期タスクなど）が動いているか、止まっていないか、判断が要るものは何かを、スマホ1画面で確認するためのアプリです。

- 公開URL: https://takaneko-analysis.github.io/admin-ai/
- ホーム画面に追加して使う（PWA）

## しくみ

```
スマホ（このアプリ） ──鍵付き──▶ 管理者AI API（Google Apps Script・本人のGoogleアカウント）
                                   ├─ Gmail: 「[自動化エラー]」メール、各ツールの週次レポート
                                   ├─ スプレッドシート: 各ツールの実行ログ
                                   └─ Drive: admin-ai-status.json（Claudeの週次点検の結果）
承認ボタン ──▶ API が admin-ai-decisions.json に記録 ──▶ Claudeが次回の点検で読んで対応
```

- **このリポジトリには個人データを置きません。** 状態データはすべてAPIから読み込み、鍵は端末のlocalStorageだけに保存します。
- アプリの修正は、Claudeがプルリクエストで提案し、本人がマージ（承認）して反映します。

## ファイル

| ファイル | 役割 |
|---|---|
| `index.html` / `style.css` / `app.js` | アプリ本体 |
| `manifest.webmanifest` / `sw.js` / `icons/` | ホーム画面追加・オフライン表示用 |
| `gas/Code.gs` | 管理者AI APIのソース（Apps Script側に貼って使う控え） |

## APIの設置（初回だけ）

1. Apps Scriptで新しいプロジェクトを作り、`gas/Code.gs` を貼る
2. `setup` を実行 → ログに出た鍵を控える
3. デプロイ → 新しいデプロイ → ウェブアプリ（実行ユーザー: 自分 / アクセス: 全員）
4. アプリを `https://takaneko-analysis.github.io/admin-ai/#setup&api=<ウェブアプリURL>&token=<鍵>` で一度開く

## 新しいツールを管理対象にするには

ツール側で、失敗時に件名「`[自動化エラー] ツール名: 内容`」のメールを自分宛に送るようにする。管理者AIが自動で見つけ、「承認待ち」に台帳への追加を出します。
