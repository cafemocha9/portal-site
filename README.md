# あそびば（子ども向けゲーム集）

Claudeで作ったHTML/Reactのゲームを1つのサイトにまとめるポータルです。
トップページのカードをタップするとゲームが開き、上部のバーの「もどる」ボタンでトップに戻ります。
アイコンはすべてLucide（https://lucide.dev/icons/）を使い、絵文字は使っていません。

## ローカルで動かす

```bash
npm install
npm run dev
```

## ゲームの追加方法

### A. Reactのアーティファクト（.jsx）

1. `src/games/<id>/` フォルダを作り、アーティファクトのコードを `Game.jsx` として保存
   （`export default function ...` の形であればそのまま動きます）
   Reactのゲームは `play.html?id=<id>` としてiframeの中で動くので、
   `100vh` などで画面いっぱいを前提にしたゲームも、上部バーの下にそのまま収まります。
2. `src/games.js` の先頭でアイコンを import し、一覧に1件追加（`genre` に `genres` の id を書くと、そのジャンルに並びます）

```js
import { Balloon, Palette, Shapes } from 'lucide-react'

{
  id: 'shapes',
  genre: 'puzzle',
  title: 'かたち パズル',
  icon: Shapes,
  iconColor: 'text-emerald-800',
  color: 'bg-emerald-300',
  type: 'react',
  component: lazy(() => import('./games/shapes/Game.jsx')),
},
```

3. 使っているライブラリが入っていなければ追加でインストール
   （例：`npm install recharts`）。Tailwindとlucide-reactは導入済みです。

### B. HTMLのアーティファクト（.html）

1. `public/games/<id>/index.html` として保存
2. `src/games.js` に `type: 'html'` で1行追加（`component` は不要）

```js
{ id: 'memory', genre: 'puzzle', title: 'しんけいすいじゃく', icon: Layers, color: 'bg-amber-300', iconColor: 'text-amber-800', type: 'html' },
```

### C. 別のURLで公開しているゲーム

別のリポジトリからVercelなどに公開したゲームは、ファイルを置かずに `type: 'url'` と `url` で追加します。

```js
{ id: 'my-game', genre: 'manage', title: 'ゲームの名前', icon: Bath, color: 'bg-teal-200', iconColor: 'text-teal-900', type: 'url', url: 'https://example.vercel.app' },
```

元のサイトを更新すると、こちらを触らなくても反映されます。元のサイトを消すと開けなくなります。
相手のサイトが `X-Frame-Options` やCSPの `frame-ancestors` で埋め込みを禁止していると表示できません。

### 湯けむり仮説（town-sim）を更新するとき

元のコードは `town-sim` リポジトリにあります。その `*.js`・`*.json`・`*.txt`・`*.webp`・`index.html` を `public/games/town-sim/` に上書きし、
`index.html` の importmap の three を `./vendor/three.module.min.js` に直します（three.jsは `vendor/` に同梱しています）。

### スマホでは遊べないゲーム（noPhone）

パソコンとタブレットで遊ぶゲームは、`src/games.js` の1行に `noPhone: true` を付けます。
カードに「PC・タブレット」の印が付き、スマホ（マウスやトラックパッドがなく、画面の短い辺が600px未満）では
ゲームを読み込む前に案内を出します（「それでも ひらく」で開くこともできます）。
スマホでは「ランダムで あそぶ」の候補からも外れます。

### 子供向けではないゲーム（adult）

`src/games.js` の1行に `adult: true` を付けると、開くたびに「これは子供向けではありませんがプレイしますか？」と確認し、
「はい」を押すまでゲームを読み込みません（「いいえ」でトップに戻ります）。
`genre: 'trial'`（おためし）に置くと「ランダムで あそぶ」の候補にも入りません。

### こどもの作品（kids-app）を追加するとき

`kids-app` リポジトリのゲームは、上のA・Bと同じ手順で追加し、一覧の1件に `kid: true` を付けます。
ジャンルの欄にはふつうどおり並び、トップの「こどもの作品」タブにも並びます。
子どもが自分で選んだ表現（絵文字など）は、頼まれないかぎりそのままにします。

### おきにいり

カードとゲーム画面の上のバーにあるハートで付け外しし、トップの「おきにいり」タブに付けた順で並びます。
ゲームの `id` を localStorage の `asobiba-favorites` に保存するので、`id` を変えるとおきにいりから外れます。
保存先はその端末・そのブラウザだけです。

### ゲームの中で絵文字を使わないために

Claudeにゲームを作ってもらうときは「絵文字は使わず、アイコンはlucide-reactを使って」と指示します。
HTMLのゲームは外部を読み込まずに動くように、LucideのSVGを直接埋め込みます
（例は `public/games/color-match/index.html`）。

## 保存機能（window.storage）について

Claudeのアーティファクト専用API `window.storage` は、`src/lib/storage-shim.js` が
localStorageで代替するため、コードを書き換えずに動きます。
保存先はその端末・そのブラウザだけです（端末間で共有はされません）。

## デプロイ（Vercel）

1. このフォルダをGitHubのリポジトリにpush
2. Vercelで「Add New → Project」からリポジトリを選択（設定は自動でViteと判定されます）
3. 以降は `git push` するたびに自動で再デプロイ

`vercel.json` で、`/play/xxx` を直接開いても404にならないよう設定済みです。

> Vercelの無料プラン（Hobby）は非商用利用に限られます。
> 収益化や宣伝に使う場合は、Cloudflare Pages（ビルドコマンド `npm run build`、出力先 `dist`）も同じ手順で使えます。
> Cloudflare Pagesでは `public/_redirects` に `/play/*  /index.html  200` を1行置いてください。
