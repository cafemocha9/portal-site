# 素材台帳

| 素材 | 版・配布元 | 同梱ライセンス | 使用ファイル・加工 |
| --- | --- | --- | --- |
| Kenney Car Kit | 3.1 ／ [公式配布元](https://kenney.nl/assets/car-kit) | CC0 ／ [原文](kenney-car-kit.txt) | Models/GLB format の kart-oobi、kart-oodi、kart-ooli、kart-oopi（各.glb）、Textures/colormap.png、および Previews の同名.png。車体とドライバーを一体で使用。全車を共通サイズに正規化し、前輪側を+Z、車軸をローカルXとして車輪を回転。キャラ名はゲーム独自。 |
| Kenney Racing Kit | 2.0 ／ [公式配布元](https://kenney.nl/assets/racing-kit) | CC0 ／ [原文](kenney-racing-kit.txt) | Models/GLTF format の roadStraight、barrierRed、barrierWhite、treeLarge、treeSmall、grandStandCovered、flagCheckers、bannerTowerRed（各.glb）。道路の走行面を中心線の幅・曲率・勾配に合わせて変形。場内設備はスケール調整し、静的メッシュを材質単位で結合。 |
| Three.js | 0.180.0 ／ [公式プロジェクト](https://threejs.org/) | MIT ／ [原文](three.txt) | WebGLRenderer、GLTFLoader、BufferGeometryUtils。ビルドに同梱。 |
| Lucide | 1.88.0 ／ [公式プロジェクト](https://lucide.dev/) | ISC ／ [原文](lucide.txt) | UIのアイコン（旗、ハンドル、矢印、トロフィー、アイテム8種など）。アイコンのパスデータをビルドに同梱し、インラインSVGとして描画。 |
| エンジン音、BGM、効果音 | 本作で作成 | 外部音源なし | Web Audio APIで発振器の音高、ゲイン、音列を制御。録音ファイルの配布なし。 |
| 文字、UI、背景 | 端末標準フォントと本作の図形 | 外部フォントファイルなし | OS内蔵フォントをCSSで参照。コース図、空、山、コンテナ、縁石、スタートラインはゲーム内生成。 |

Kenneyの原本はプロジェクトの assets/kenney_car-kit と assets/kenney_racing-kit に保持しています。

追加ドライバーにはCar Kit 3.1の kart-oozi.glb と同名のプレビューも使用しています。assets/variants 内のレン・ルナ・ノヴァは、それぞれ kart-oobi・kart-oodi・kart-ooli の色を変更し、ヘルメットに耳やリングの新規形状を加えたモデルです。対応するPNGは加工後のモデルから描画しました。
