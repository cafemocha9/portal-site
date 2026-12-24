import { useSyncExternalStore } from 'react'

// おきにいり：ゲームの id を、付けた順に localStorage へ保存する（その端末・そのブラウザだけ）
const KEY = 'asobiba-favorites'
const listeners = new Set()
const notify = () => listeners.forEach((fn) => fn())

const read = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

let favorites = read()

export const toggleFavorite = (id) => {
  // 別のタブで変わっていることがあるので、読み直してから書く
  const list = read()
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // 保存できない設定のブラウザでも、開いているあいだは使える
  }
  favorites = next
  notify()
}

const onStorage = (e) => {
  if (e.key !== KEY && e.key !== null) return
  favorites = read()
  notify()
}

const subscribe = (fn) => {
  if (listeners.size === 0) window.addEventListener('storage', onStorage)
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
    if (listeners.size === 0) window.removeEventListener('storage', onStorage)
  }
}

export const useFavorites = () => useSyncExternalStore(subscribe, () => favorites)
