import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Dices, Gamepad2, Heart, LayoutGrid, Search, SearchX, Tablet, X } from 'lucide-react'
import { canPlayHere, favoritesTab, findGame, games, genres, kidsTab } from '../games.js'
import { useFavorites } from '../lib/favorites.js'
import FavoriteButton from './FavoriteButton.jsx'

// 検索用：ひらがなとカタカナ、全角と半角、大文字と小文字、空白の有無を区別しない
const searchKey = (text) =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/\s+/g, '')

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
  const select = (id) => {
    setQuery('')
    setParams(id === 'all' ? {} : { g: id }, { replace: true })
  }

  // 検索の言葉も URL（?q=）に残す。入力中の文字は、日本語の変換が途切れないように手元でも持つ
  const [query, setQuery] = useState(() => params.get('q') ?? '')
  const search = (text) => {
    setQuery(text)
    const next = new URLSearchParams(params)
    if (text) next.set('q', text)
    else next.delete('q')
    setParams(next, { replace: true })
  }
  // ゲームの名前かジャンル名に、言葉が含まれるものを全部の中から探す
  const key = searchKey(query)
  const found = key
    ? games.filter((g) =>
        [g.title, genres.find((x) => x.id === g.genre)?.label ?? ''].some((t) => searchKey(t).includes(key)),
      )
    : []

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

      <form role="search" onSubmit={(e) => (e.preventDefault(), document.activeElement.blur())} className="mx-auto max-w-md px-5 pb-2">
        <div className="relative">
          <Search size={22} strokeWidth={2.5} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="ゲームを さがす"
            aria-label="ゲームを さがす"
            enterKeyHint="search"
            className="h-12 w-full rounded-full bg-white pr-12 pl-12 text-lg font-bold text-slate-700 shadow-sm outline-none focus:ring-4 focus:ring-amber-300 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => search('')}
              aria-label="検索の言葉を けす"
              className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 active:scale-90"
            >
              <X size={22} strokeWidth={2.5} />
            </button>
          )}
        </div>
      </form>

      {/* ジャンルの切り替え：横にスクロールできるボタン列。上に固定 */}
      <nav className="sticky top-0 z-10 bg-[#fff8ec]/95 py-3 backdrop-blur">
        <ul className="mx-auto flex max-w-5xl gap-2 overflow-x-auto scroll-px-5 px-5 [scrollbar-width:none]">
          {tabs.map((t) => {
            const on = !key && current === t.id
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
        {key ? (
          found.length === 0 ? (
            <div className="mt-16 flex flex-col items-center gap-4 text-center text-lg font-bold text-slate-600">
              <SearchX size={56} strokeWidth={2} className="text-slate-400" />
              <p>みつからなかったよ。</p>
            </div>
          ) : (
            <div className="mt-6">
              <p className="mb-3 font-bold text-slate-600" aria-live="polite">
                {found.length}こ みつかったよ
              </p>
              <Grid list={found} />
            </div>
          )
        ) : current === 'all' ? (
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
