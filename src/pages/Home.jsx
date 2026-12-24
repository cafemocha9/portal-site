import { useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Dices, Gamepad2, Heart, LayoutGrid, Tablet } from 'lucide-react'
import { canPlayHere, favoritesTab, findGame, games, genres, kidsTab } from '../games.js'
import { useFavorites } from '../lib/favorites.js'
import FavoriteButton from './FavoriteButton.jsx'

function GameCard({ g }) {
  return (
    <li className="relative">
      <Link
        to={`/play/${g.id}`}
        className={`${g.color} relative flex aspect-square flex-col items-center justify-center gap-3 rounded-[2rem] px-2 text-center shadow-[0_6px_0_rgba(0,0,0,0.15)] transition active:translate-y-1 active:shadow-[0_2px_0_rgba(0,0,0,0.15)]`}
      >
        <g.icon className={`h-14 w-14 sm:h-16 sm:w-16 ${g.iconColor ?? 'text-slate-700'}`} strokeWidth={2} />
        <span className="text-lg font-bold leading-tight text-slate-800 sm:text-xl">{g.title}</span>
        {g.noPhone && (
          <span className="absolute bottom-2 flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-xs font-bold text-slate-700">
            <Tablet size={14} strokeWidth={2.5} />
            PC・タブレット
          </span>
        )}
      </Link>
      <FavoriteButton game={g} className="absolute top-1.5 right-1.5" />
    </li>
  )
}

function Grid({ list }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
      {list.map((g) => (
        <GameCard key={g.id} g={g} />
      ))}
    </ul>
  )
}

export default function Home() {
  // 選んだジャンルはURL（?g=race など）に残すので、ゲームから「もどる」と同じ表示に戻る
  const [params, setParams] = useSearchParams()
  const tabIds = [favoritesTab.id, kidsTab.id, ...genres.map((x) => x.id)]
  const current = tabIds.includes(params.get('g')) ? params.get('g') : 'all'
  const select = (id) => setParams(id === 'all' ? {} : { g: id }, { replace: true })

  // 選んでいるボタンが画面の外にあるときは、見える位置まで横にスクロールする
  const activeRef = useRef(null)
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [current])

  // ランダム：「おためし」以外のゲームから1つ選んで開く
  const navigate = useNavigate()
  const playRandom = () => {
    const pool = games.filter((g) => g.genre !== 'trial' && canPlayHere(g))
    const g = pool[Math.floor(Math.random() * pool.length)]
    navigate(`/play/${g.id}`)
  }

  const tabs = [{ id: 'all', label: 'すべて', icon: LayoutGrid }, favoritesTab, kidsTab, ...genres]
  // おきにいりは付けた順（一覧から消えたゲームは飛ばす）、こどもの作品は kid: true、ほかはそのジャンルのゲーム
  const favorites = useFavorites()
  const listFor = (id) => {
    if (id === favoritesTab.id) return favorites.map(findGame).filter(Boolean)
    return games.filter((g) => (id === kidsTab.id ? g.kid : g.genre === id))
  }
  const count = (id) => (id === 'all' ? games.length : listFor(id).length)

  return (
    <main className="min-h-full pb-12">
      <h1 className="flex items-center justify-center gap-3 px-5 pt-8 pb-5 text-4xl font-black tracking-wide text-amber-600 sm:text-5xl">
        <Gamepad2 className="h-11 w-11 sm:h-14 sm:w-14" strokeWidth={2.5} />
        あそびば
      </h1>

      <div className="flex justify-center px-5 pb-4">
        <button
          onClick={playRandom}
          className="flex h-14 items-center gap-2 rounded-full bg-sky-500 px-7 text-xl font-black text-white shadow-[0_5px_0_#0369a1] transition active:translate-y-1 active:shadow-[0_1px_0_#0369a1]"
        >
          <Dices size={28} strokeWidth={2.5} />
          ランダムで あそぶ
        </button>
      </div>

      {/* ジャンルの切り替え：横にスクロールできるボタン列。上に固定 */}
      <nav className="sticky top-0 z-10 bg-[#fff8ec]/95 py-3 backdrop-blur">
        <ul className="mx-auto flex max-w-5xl gap-2 overflow-x-auto scroll-px-5 px-5 [scrollbar-width:none]">
          {tabs.map((t) => {
            const on = current === t.id
            return (
              <li key={t.id} className="shrink-0" ref={on ? activeRef : null}>
                <button
                  onClick={() => select(t.id)}
                  className={`flex h-11 items-center gap-1.5 rounded-full px-4 font-bold transition active:scale-95 ${
                    on ? 'bg-amber-500 text-white shadow' : 'bg-white text-slate-600 shadow-sm'
                  }`}
                >
                  <t.icon size={20} strokeWidth={2.5} />
                  {t.label}
                  <span className={`text-sm ${on ? 'text-amber-100' : 'text-slate-400'}`}>{count(t.id)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="mx-auto max-w-5xl px-5">
        {current === 'all' ? (
          genres.map((gen) => {
            const list = games.filter((g) => g.genre === gen.id)
            if (list.length === 0) return null
            return (
              <section key={gen.id} className="mt-6">
                <h2 className="mb-3 flex items-center gap-2 text-2xl font-black text-slate-700">
                  <gen.icon size={26} strokeWidth={2.5} className="text-amber-500" />
                  {gen.label}
                </h2>
                <Grid list={list} />
              </section>
            )
          })
        ) : current === favoritesTab.id && count(current) === 0 ? (
          <div className="mt-16 flex flex-col items-center gap-4 text-center text-lg font-bold leading-relaxed text-slate-600">
            <Heart size={56} strokeWidth={2} className="text-rose-400" />
            <p>
              ハートを おすと、
              <br />
              ここに ゲームが ならぶよ。
            </p>
          </div>
        ) : (
          <div className="mt-6">
            <Grid list={listFor(current)} />
          </div>
        )}
      </div>
    </main>
  )
}
