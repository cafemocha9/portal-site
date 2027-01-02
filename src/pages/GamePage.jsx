import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { House, Tablet, TriangleAlert } from 'lucide-react'
import { canPlayHere, findGame } from '../games.js'
import FavoriteButton from './FavoriteButton.jsx'

export default function GamePage() {
  const { id } = useParams()
  const game = findGame(id)
  const location = useLocation()
  const navigate = useNavigate()
  // 「こわい」のゲームは、上のバーとまわり（スマホの上下のすき間）を黒にする
  const dark = game?.genre === 'kowai' || game?.adult
  // パソコン・タブレット向けのゲームをスマホで開いたときは、読み込む前に案内を出す
  const [forceOpen, setForceOpen] = useState(false)
  // 子供向けではないゲーム（adult）は、開くたびに確認し、「はい」を押すまで読み込まない
  const [adultOk, setAdultOk] = useState(false)

  useEffect(() => {
    if (!dark) return
    const meta = document.querySelector('meta[name="theme-color"]')
    const prevMeta = meta?.getAttribute('content')
    const prevBg = document.body.style.background
    meta?.setAttribute('content', '#000000')
    document.body.style.background = '#000'
    return () => {
      if (meta && prevMeta) meta.setAttribute('content', prevMeta)
      document.body.style.background = prevBg
    }
  }, [dark])

  // 端末のかたむきを使うゲーム（standalone）は、枠の中だと信号が届かない端末があるため、ゲームのページへ直接移る
  // 履歴は置きかえるので、ブラウザの「戻る」で元の一覧に戻れる（b=1：ゲーム内の「あそびば」も履歴を戻る）
  const standalone = game?.standalone ? `/games/${game.id}/index.html${location.key !== 'default' ? '?b=1' : ''}` : null
  useEffect(() => {
    if (standalone) window.location.replace(standalone)
  }, [standalone])

  if (!game) return <Navigate to="/" replace />
  if (standalone) return null

  // トップから開いたときは履歴を戻る（選んでいたジャンルとスクロール位置のまま戻れる）
  const back = (e) => {
    if (location.key !== 'default') {
      e.preventDefault()
      navigate(-1)
    }
  }

  // HTMLもReactも、iframeの中で動かす（ゲームの画面サイズやスタイルが外に影響しない）
  // type: 'url' は、別に公開しているサイトをそのまま枠の中に表示する
  const src = {
    html: `/games/${game.id}/index.html`,
    react: `/play.html?id=${game.id}`,
    url: game.url,
  }[game.type]

  return (
    <div className="flex h-full w-full flex-col">
      {/* 上部の細いバー：ゲーム画面に重ならないよう、ゲームの外に置く */}
      <header className={`flex h-12 shrink-0 items-center gap-3 px-2 shadow-sm ${dark ? 'bg-black' : 'bg-white'}`}>
        <Link
          to="/"
          onClick={back}
          aria-label="もどる"
          className={`flex h-10 shrink-0 items-center gap-1 rounded-full px-4 font-bold active:scale-95 ${dark ? 'bg-neutral-800 text-white' : 'bg-amber-100 text-amber-700'}`}
        >
          <House size={22} strokeWidth={2.5} />
          もどる
        </Link>
        <game.icon size={22} className={`shrink-0 ${dark ? 'text-white' : (game.iconColor ?? 'text-slate-600')}`} />
        <span className={`truncate font-bold ${dark ? 'text-white' : 'text-slate-700'}`}>{game.title}</span>
        <FavoriteButton game={game} className="ml-auto shrink-0" offClass={dark ? 'text-neutral-300' : 'text-slate-500'} />
      </header>

      {game.adult && !adultOk ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 bg-black px-6 text-center text-white">
          <TriangleAlert size={56} strokeWidth={2} className="text-red-500" />
          <p className="text-xl font-bold leading-relaxed">
            これは子供向けではありませんが
            <br />
            プレイしますか？
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => setAdultOk(true)}
              className="flex h-12 min-w-32 items-center justify-center rounded-full bg-red-800 px-6 font-bold text-white active:scale-95"
            >
              はい
            </button>
            <Link
              to="/"
              onClick={back}
              className="flex h-12 min-w-32 items-center justify-center rounded-full bg-neutral-800 px-6 font-bold text-white active:scale-95"
            >
              いいえ
            </Link>
          </div>
        </div>
      ) : !canPlayHere(game) && !forceOpen ? (
        <div className={`flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-6 text-center ${dark ? 'bg-black text-white' : 'text-slate-700'}`}>
          <Tablet size={56} strokeWidth={2} />
          <p className="text-xl font-bold leading-relaxed">
            このゲームは パソコンと
            <br />
            タブレット用です。
            <br />
            スマホの 画面では 小さすぎます。
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              onClick={back}
              className="flex h-12 items-center rounded-full bg-amber-500 px-6 font-bold text-white active:scale-95"
            >
              ほかのゲームを えらぶ
            </Link>
            <button
              onClick={() => setForceOpen(true)}
              className={`flex h-12 items-center rounded-full px-6 font-bold active:scale-95 ${dark ? 'bg-neutral-800 text-white' : 'bg-white text-slate-600 shadow-sm'}`}
            >
              それでも ひらく
            </button>
          </div>
        </div>
      ) : (
      <iframe
        key={game.id}
        src={src}
        title={game.title}
        allow="autoplay; fullscreen; gamepad"
        className="min-h-0 w-full flex-1 border-0"
      />
      )}
    </div>
  )
}
