# 要件定義スーパーフォーマット

BIダッシュボードの要件定義を、3段階×3ステップ（9マス）で進めるウェブアプリ。

- 画面: `index.html`（1ファイル。Firebase の設定値を埋め込んだビルド）
- ログイン: Firebase Authentication（Google）
- 保存先: Cloud Firestore（プロジェクト `req-superformat`）
- AI: 各自の Gemini API キー（本人だけが読める Firestore の `users/{uid}` に保存）
- スマホ: PWA（`manifest.webmanifest`・`sw.js`・アイコン）。ホーム画面に追加すると全画面のアプリとして開く

Firebase の Web 設定値は公開して問題ない値です。データはセキュリティルールで本人（と共有相手）に限定しています。
使える人は Firestore ルールの `MEMBERS()` で管理します（空にすると Google ログインした人は誰でも使えます）。
