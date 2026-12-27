# あそびば 作業のルール

サイトの説明とゲームの追加方法は README.md を参照。

## pushとデプロイ

mainへpushするたびに、サイト全体（約50MB）のデプロイが1つ作られる。

- 変更は手元で確認する（`npm run build` と `npx vite preview` での表示・操作の確認）。確認のためにpushしない。
- 複数の変更は手元のコミットにためて、まとめて1回でmainにpushする。
- pushの前に `git fetch origin main` で最新のmainを取り込み、もう一度ビルドして確認する。
- main以外のブランチは `vercel.json` の `git.deploymentEnabled` でデプロイを止めてある。途中の変更の保管にはブランチへpushしてよい（その設定が入った最新のmainを先に取り込むこと）。
