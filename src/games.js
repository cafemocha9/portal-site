import { lazy } from 'react'
import {
  Atom,
  Sunrise,
  Apple,
  Hourglass,
  Lightbulb,
  Flame,
  UsersRound,
  TrainFront,
  House,
  Calculator,
  Baby,
  Lighthouse,
  Library,
  Fish,
  Hammer,
  Hand,
  Turtle,
  Pointer,
  Salad,
  Clover,
  Balloon,
  Bird,
  Blocks,
  Brain,
  BrickWall,
  CarFront,
  Gauge,
  Castle,
  ChessKnight,
  CircleDashed,
  Coffee,
  CircleDot,
  CloudSun,
  Compass,
  Crosshair,
  Crown,
  Diamond,
  Dices,
  Drum,
  Earth,
  Disc3,
  DoorClosed,
  Flag,
  FlaskConical,
  Filter,
  Footprints,
  Gem,
  Ghost,
  GraduationCap,
  Grid3x3,
  MapPinned,
  MountainSnow,
  Music,
  Orbit,
  Paintbrush,
  Palette,
  PawPrint,
  Piano,
  Pencil,
  Pickaxe,
  Pin,
  Rat,
  Spade,
  Sparkles,
  Rocket,
  Rotate3d,
  Scissors,
  Scroll,
  Shield,
  Siren,
  Sprout,
  Store,
  Swords,
  Trophy,
  TreePalm,
  Volleyball,
  Zap,
  Timer,
  School,
  KeyRound,
  Layers,
  TimerReset,
  MousePointerClick,
  SwatchBook,
  Factory,
  Sun,
} from 'lucide-react'

/**
 * ジャンル一覧（トップページの切り替えボタンと見出しの順番）
 */
export const genres = [
  { id: 'uranai', label: 'うらない', icon: Sparkles },
  { id: 'race', label: 'レース', icon: Trophy },
  { id: 'action', label: 'とぶ・はしる', icon: Footprints },
  { id: 'dodge', label: 'よける・たたかう', icon: Swords },
  { id: 'tap', label: 'タップ', icon: Pointer },
  { id: 'adventure', label: 'ぼうけん・つくる', icon: Compass },
  { id: 'strategy', label: 'さくせん', icon: Shield },
  { id: 'manage', label: 'けいえい', icon: Store },
  { id: 'puzzle', label: 'パズル', icon: Brain },
  { id: 'board', label: 'ボードゲーム', icon: ChessKnight },
  { id: 'learn', label: 'がくしゅう', icon: GraduationCap },
  { id: 'relax', label: 'のんびり・みんなで', icon: Sprout },
  { id: 'music', label: 'おと', icon: Music },
  { id: 'kowai', label: 'こわい', icon: Ghost },
  { id: 'trial', label: 'おためし', icon: FlaskConical },
]

/**
 * ゲーム一覧（ここに1件足すとトップページに並びます）
 *
 * genre: 上の genres の id
 * type:  'react' … src/games/<id>/ に置いたReactコンポーネント（component に lazy(import) を書く）
 *        'html'  … public/games/<id>/index.html に置いたHTMLファイル
 * icon:  Lucideのアイコン（https://lucide.dev/icons/ で探して上で import する）
 * color: カードの背景色、iconColor: アイコンの色（Tailwindのクラス）
 */
export const games = [
  { id: 'omikuji-orange', genre: 'uranai', title: 'あさの おみくじ（オレンジ）', icon: Sun, color: 'bg-orange-100', iconColor: 'text-orange-600', type: 'html' },
  { id: 'omikuji-lavender', genre: 'uranai', title: 'あさの おみくじ（むらさき）', icon: Sun, color: 'bg-violet-100', iconColor: 'text-violet-600', type: 'html' },
  // --- レース ---
  { id: 'mame-kart', genre: 'race', title: 'まめカートGP', icon: CarFront, color: 'bg-orange-300', iconColor: 'text-orange-800', type: 'html' },
  { id: 'rush-kart', genre: 'race', title: 'ラッシュカート', icon: Flag, color: 'bg-red-300', iconColor: 'text-red-800', type: 'html' },
  { id: 'minicart', genre: 'race', title: 'ミニカート', icon: Gauge, color: 'bg-sky-300', iconColor: 'text-sky-800', type: 'html' },
  { id: 'kart-circuit', genre: 'race', title: 'カートサーキット', icon: Trophy, color: 'bg-emerald-300', iconColor: 'text-emerald-800', type: 'html' },

  // --- とぶ・はしる / よける・たたかう / タップ ---
  { id: 'teppen-pickel', genre: 'action', title: 'てっぺんピッケル', icon: MountainSnow, color: 'bg-cyan-100', iconColor: 'text-cyan-900', type: 'html' },
  { id: 'sumimaru', genre: 'action', title: 'すみまる絵巻', icon: Scroll, color: 'bg-stone-200', iconColor: 'text-stone-900', type: 'html' },
  { id: 'nigekiri-city', genre: 'action', title: 'にげきれシティ', icon: Siren, color: 'bg-violet-200', iconColor: 'text-violet-900', type: 'html' },
  { id: 'run-off', genre: 'action', title: 'RUN OFF', icon: Timer, color: 'bg-orange-300', iconColor: 'text-orange-900', type: 'html' },
  { id: 'neon-hop', genre: 'action', title: 'NEON HOP', icon: Music, color: 'bg-pink-300', iconColor: 'text-pink-900', type: 'html' },
  { id: 'neon-survivor', genre: 'dodge', title: 'NEON SURVIVOR', icon: Zap, color: 'bg-lime-200', iconColor: 'text-lime-900', type: 'html' },
  { id: 'danmaku', genre: 'dodge', title: '幻想弾幕', icon: Crosshair, color: 'bg-purple-300', iconColor: 'text-purple-900', type: 'html' },
  { id: 'reverse-breakout', genre: 'dodge', title: '逆ブロック崩し', icon: BrickWall, color: 'bg-fuchsia-300', iconColor: 'text-fuchsia-900', type: 'html' },
  { id: 'kido', genre: 'action', title: '軌道 -KIDO-', icon: Rocket, color: 'bg-cyan-300', iconColor: 'text-cyan-900', type: 'html' },
  { id: 'zanzo', genre: 'dodge', title: '残像 -ZANZO-', icon: Ghost, color: 'bg-slate-300', iconColor: 'text-slate-800', type: 'html' },
  { id: 'singularity', genre: 'dodge', title: '特異点', icon: Atom, color: 'bg-blue-300', iconColor: 'text-blue-900', type: 'html' },
  { id: 'houkago-dodge', genre: 'dodge', title: '放課後ドッジ', icon: Volleyball, color: 'bg-orange-300', iconColor: 'text-orange-900', type: 'html' },
  { id: 'soranobori', genre: 'action', title: 'そらのぼり', icon: CloudSun, color: 'bg-sky-200', iconColor: 'text-sky-800', type: 'html' },
  { id: 'pinch-pin', genre: 'tap', title: 'ピンチ！ピンくん', icon: Pin, color: 'bg-red-100', iconColor: 'text-red-800', type: 'html' },
  { id: 'lucky-mamori', genre: 'tap', title: 'ラッキーまもりがみ', icon: Clover, color: 'bg-emerald-100', iconColor: 'text-emerald-800', type: 'html' },
  { id: 'korokoro', genre: 'action', title: 'コロコロ大玉', icon: CircleDashed, color: 'bg-lime-300', iconColor: 'text-lime-900', type: 'html' },
  { id: 'fruit-catch', genre: 'action', title: 'フルーツキャッチ', icon: Apple, color: 'bg-red-100', iconColor: 'text-red-700', type: 'html' },
  { id: 'animal-tennis', genre: 'action', title: 'どうぶつテニス', icon: Volleyball, color: 'bg-lime-200', iconColor: 'text-lime-900', type: 'html' },
  { id: 'balloon', genre: 'tap', title: 'ふうせん わり', icon: Balloon, color: 'bg-rose-200', iconColor: 'text-rose-700', type: 'react', component: lazy(() => import('./games/balloon/Balloon.jsx')) },
  { id: 'gekimuzu-balloon', genre: 'tap', title: 'げきむず ふうせんわり', icon: Flame, color: 'bg-rose-300', iconColor: 'text-rose-900', type: 'html' },
  { id: 'tap-10byo', genre: 'tap', title: '10びょう タップ', icon: Hourglass, color: 'bg-cyan-100', iconColor: 'text-cyan-800', type: 'html' },
  { id: 'kami-sumo', genre: 'tap', title: 'トントン紙ずもう', icon: Hand, color: 'bg-amber-100', iconColor: 'text-amber-800', type: 'html' },
  { id: 'megaton-breaker', genre: 'tap', title: 'メガトン・ブレイカー', icon: Hammer, color: 'bg-violet-100', iconColor: 'text-violet-800', type: 'html' },
  { id: 'akachan-osewa', genre: 'tap', title: 'あかちゃんおせわ', icon: Baby, color: 'bg-pink-100', iconColor: 'text-pink-800', type: 'html' },
  { id: 'stack-tower', genre: 'tap', title: 'つみあげタワー', icon: Layers, color: 'bg-indigo-200', iconColor: 'text-indigo-900', type: 'html' },
  { id: 'pittari-stop', genre: 'tap', title: 'ぴったり ストップ', icon: TimerReset, color: 'bg-teal-200', iconColor: 'text-teal-900', type: 'html' },
  { id: 'hannou-test', genre: 'tap', title: 'はんのう テスト', icon: MousePointerClick, color: 'bg-green-200', iconColor: 'text-green-900', type: 'html' },
  { id: 'iro-chigai', genre: 'tap', title: 'いろ ちがい さがし', icon: SwatchBook, color: 'bg-orange-100', iconColor: 'text-orange-800', type: 'html' },

  // --- ぼうけん・つくる ---
  { id: 'craftbox', genre: 'adventure', title: 'CraftBox', icon: Pickaxe, color: 'bg-green-300', iconColor: 'text-green-900', type: 'html' },
  { id: 'mystery-dungeon', genre: 'adventure', title: '不思議の迷宮', icon: Dices, color: 'bg-lime-300', iconColor: 'text-lime-900', type: 'react', component: lazy(() => import('./games/mystery-dungeon/Game.jsx')) },

  { id: 'hikari-meikyu', genre: 'adventure', title: 'ひかりの迷宮', icon: Sparkles, color: 'bg-amber-100', iconColor: 'text-amber-700', type: 'html' },
  { id: 'hikari-shinso', genre: 'adventure', title: 'ひかりの迷宮 深層', icon: Gem, color: 'bg-indigo-200', iconColor: 'text-indigo-900', type: 'html' },

  // --- さくせん ---
  { id: 'animal-defense', genre: 'strategy', title: 'どうぶつディフェンス', icon: PawPrint, color: 'bg-orange-200', iconColor: 'text-orange-900', type: 'html' },
  { id: 'rojo-3d', genre: 'strategy', title: '籠城戦 3D', icon: Castle, color: 'bg-amber-300', iconColor: 'text-amber-900', type: 'html' },
  { id: 'orbit-defense', genre: 'strategy', title: '軌道防衛線', icon: Orbit, color: 'bg-violet-300', iconColor: 'text-violet-900', type: 'html' },
  { id: 'breach', genre: 'strategy', title: 'BREACH', icon: Swords, color: 'bg-rose-300', iconColor: 'text-rose-900', type: 'react', component: lazy(() => import('./games/breach/Game.jsx')) },

  // --- けいえい ---
  { id: 'supermarket', genre: 'manage', title: 'スーパーマーケット経営記', icon: Store, color: 'bg-orange-100', iconColor: 'text-orange-800', type: 'html' },
  { id: 'pet-shop', genre: 'manage', title: 'わくわくペットショップ', icon: PawPrint, color: 'bg-orange-100', iconColor: 'text-orange-800', type: 'html' },
  { id: 'sushi-shokunin', genre: 'manage', title: 'にぎって！すし職人', icon: Fish, color: 'bg-red-100', iconColor: 'text-red-800', type: 'html' },
  { id: 'belt-factory', genre: 'manage', title: 'ベルトコンベヤー こうじょう', icon: Factory, color: 'bg-yellow-200', iconColor: 'text-yellow-900', type: 'html' },

  // --- パズル ---
  { id: 'white-room', genre: 'puzzle', title: '白い部屋からの脱出', icon: DoorClosed, color: 'bg-slate-100', iconColor: 'text-slate-700', type: 'html' },
  { id: 'mouse-rocket', genre: 'puzzle', title: 'Mouse Rocket', icon: Rat, color: 'bg-amber-200', iconColor: 'text-amber-900', type: 'html' },
  { id: 'futatsu-no-kage', genre: 'puzzle', title: 'ふたつの影', icon: Rotate3d, color: 'bg-indigo-300', iconColor: 'text-indigo-900', type: 'html' },
  { id: 'rensa-dojo', genre: 'learn', title: '連鎖道場', icon: Blocks, color: 'bg-red-200', iconColor: 'text-red-900', type: 'html' },
  { id: 'color-match', genre: 'puzzle', title: 'いろ あて', icon: Palette, color: 'bg-sky-300', iconColor: 'text-sky-800', type: 'html' },

  // --- ボードゲーム ---
  { id: 'todofuken', genre: 'learn', title: '都道府県クイズ', icon: MapPinned, color: 'bg-teal-200', iconColor: 'text-teal-900', type: 'html' },
  { id: 'flag-quiz', genre: 'learn', title: '国旗クイズ', icon: Earth, color: 'bg-blue-200', iconColor: 'text-blue-900', type: 'html' },
  { id: 'chess-dojo', genre: 'learn', title: 'チェス作戦道場', icon: ChessKnight, color: 'bg-stone-300', iconColor: 'text-stone-800', type: 'html' },
  { id: 'kyushoku-balance', genre: 'learn', title: '給食バランス大作戦', icon: Salad, color: 'bg-green-100', iconColor: 'text-green-800', type: 'html' },
  { id: 'python-kame', genre: 'learn', title: 'Pythonカメ教室', icon: Turtle, color: 'bg-teal-100', iconColor: 'text-teal-800', type: 'html' },
  { id: 'tashihiki-quest', genre: 'learn', title: '足し引きクエスト', icon: Calculator, color: 'bg-sky-100', iconColor: 'text-sky-800', type: 'html' },
  { id: 'zatsugaku-quiz', genre: 'learn', title: 'なるほど 雑学クイズ', icon: Lightbulb, color: 'bg-yellow-100', iconColor: 'text-yellow-800', type: 'html' },
  { id: 'chess', genre: 'board', title: 'チェス', icon: Crown, color: 'bg-yellow-200', iconColor: 'text-yellow-900', type: 'react', component: lazy(() => import('./games/chess/Game.jsx')) },
  { id: 'chess2', genre: 'board', title: 'チェス2', icon: Crown, color: 'bg-amber-200', iconColor: 'text-amber-900', type: 'react', component: lazy(() => import('./games/chess2/Game.jsx')) },
  { id: 'shinkei', genre: 'board', title: '神経衰弱', icon: Spade, color: 'bg-green-200', iconColor: 'text-green-900', type: 'html' },
  { id: 'reversi', genre: 'board', title: 'リバーシ', icon: CircleDot, color: 'bg-emerald-200', iconColor: 'text-emerald-900', type: 'html' },
  { id: 'reversi-4p', genre: 'board', title: '4人対戦リバーシ', icon: UsersRound, color: 'bg-lime-100', iconColor: 'text-lime-800', type: 'html' },
  { id: 'diamond-game', genre: 'board', title: 'ダイヤモンドゲーム', icon: Diamond, color: 'bg-cyan-200', iconColor: 'text-cyan-900', type: 'html' },
  { id: 'line-protocol', genre: 'board', title: '五目並べ', icon: Grid3x3, color: 'bg-teal-300', iconColor: 'text-teal-900', type: 'react', component: lazy(() => import('./games/line-protocol/Game.jsx')) },

  // --- のんびり・みんなで ---
  { id: 'oekaki', genre: 'relax', title: 'ゆめいろ おえかき', icon: Paintbrush, color: 'bg-pink-200', iconColor: 'text-pink-800', type: 'html' },
  { id: 'chokichoki', genre: 'relax', title: 'チョキチョキびようしつ', icon: Scissors, color: 'bg-rose-100', iconColor: 'text-rose-800', type: 'html' },
  { id: 'illust-shiritori', genre: 'relax', title: 'イラストしりとり', icon: Pencil, color: 'bg-yellow-300', iconColor: 'text-yellow-900', type: 'html' },
  { id: 'kotori-niwa', genre: 'relax', title: 'ことりの庭', icon: Bird, color: 'bg-sky-200', iconColor: 'text-sky-900', type: 'html' },
  { id: 'yoru-hondana', genre: 'relax', title: 'よるの本棚', icon: Library, color: 'bg-emerald-100', iconColor: 'text-emerald-900', type: 'html' },
  { id: 'todaimori', genre: 'relax', title: '灯台守さま', icon: Lighthouse, color: 'bg-indigo-100', iconColor: 'text-indigo-800', type: 'html' },
  { id: 'densha-untenshi', genre: 'relax', title: 'でんしゃ うんてんし', icon: TrainFront, color: 'bg-blue-100', iconColor: 'text-blue-800', type: 'html' },

  // --- おと ---
  { id: 'hazumu-rhythm', genre: 'music', title: 'はずむリズム', icon: Drum, color: 'bg-pink-200', iconColor: 'text-pink-900', type: 'html' },
  { id: 'hibiki-piano', genre: 'music', title: 'ひびきピアノ', icon: Piano, color: 'bg-indigo-100', iconColor: 'text-indigo-900', type: 'html' },
  { id: 'tech-house-loop', genre: 'music', title: 'Tech House Loop', icon: Disc3, color: 'bg-zinc-300', iconColor: 'text-zinc-800', type: 'html' },

  // --- こわい ---
  { id: 'escape3d', genre: 'kowai', title: '冤罪脱獄', icon: KeyRound, color: 'bg-orange-200', iconColor: 'text-orange-900', type: 'html' },
  { id: 'hollow', genre: 'kowai', title: 'HOLLOW', icon: School, color: 'bg-stone-300', iconColor: 'text-stone-900', type: 'html' },
  { id: 'derarenai-ie', genre: 'kowai', title: '出られない家', icon: House, color: 'bg-stone-200', iconColor: 'text-stone-800', type: 'html' },
  { id: 'eighth-passage', genre: 'kowai', title: '第八通路', icon: Footprints, color: 'bg-yellow-200', iconColor: 'text-yellow-900', type: 'html' },
  { id: 'yoake-kaesanai', genre: 'kowai', title: '夜明けまで、帰さない', icon: Sunrise, color: 'bg-slate-200', iconColor: 'text-slate-800', type: 'html' },

  // --- おためし ---
  { id: 'pokapoka-island', genre: 'trial', title: 'ぽかぽか島ぐらし', icon: TreePalm, color: 'bg-emerald-300', iconColor: 'text-emerald-900', type: 'html' },
  { id: 'roastery', genre: 'trial', title: '焙煎所経営シミュレーター', icon: Coffee, color: 'bg-amber-200', iconColor: 'text-amber-900', type: 'html' },
  { id: 'dripper-sim', genre: 'trial', title: 'ドリッパー抽出シミュレーター', icon: Filter, color: 'bg-amber-100', iconColor: 'text-amber-900', type: 'html' },
]

export const findGame = (id) => games.find((g) => g.id === id)
