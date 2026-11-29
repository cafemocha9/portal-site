import { useEffect } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { House } from 'lucide-react'
import { findGame } from '../games.js'

export default function GamePage() {
  const { id } = useParams()
  const game = findGame(id)
  const location = useLocation()
  const navigate = useNavigate()
  // 「こわい」のゲームは、上のバーとまわり（スマホの上下のすき間）を黒にする
  const dark = game?.genre === 'kowai'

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

  if (!game) return <Navigate to="/" replace />

  // トップから開いたときは履歴を戻る（選んでいたジャンルとスクロール位置のまま戻れる）
  const back = (e) => {
    if (location.key !== 'default') {
      e.preventDefault()
      navigate(-1)
    }
  }

  // HTMLもReactも、iframeの中で動かす（ゲームの画面サイズやスタイルが外に影響しない）
  const src = game.type === 'html' ? `/games/${game.id}/index.html` : `/play.html?id=${game.id}`

  return (
    <div className="flex h-full w-full flex-col">
      {/* 上部の細いバー：ゲーム画面に重ならないよう、ゲームの外に置く */}
      <header className={`flex h-12 shrink-0 items-center gap-3 px-2 shadow-sm ${dark ? 'bg-black' : 'bg-white'}`}>
        <Link
          to="/"
          onClick={back}
          aria-label="もどる"
          className={`flex h-10 items-center gap-1 rounded-full px-4 font-bold active:scale-95 ${dark ? 'bg-neutral-800 text-white' : 'bg-amber-100 text-amber-700'}`}
        >
          <House size={22} strokeWidth={2.5} />
          もどる
        </Link>
        <game.icon size={22} className={dark ? 'text-white' : (game.iconColor ?? 'text-slate-600')} />
        <span className={`truncate font-bold ${dark ? 'text-white' : 'text-slate-700'}`}>{game.title}</span>
      </header>

      <iframe
        key={game.id}
        src={src}
        title={game.title}
        allow="autoplay; fullscreen; gamepad"
        className="min-h-0 w-full flex-1 border-0"
      />
    </div>
  )
}
