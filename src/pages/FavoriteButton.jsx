import { Heart } from 'lucide-react'
import { toggleFavorite, useFavorites } from '../lib/favorites.js'

export default function FavoriteButton({ game, className = '', offClass = 'text-slate-500' }) {
  const on = useFavorites().includes(game.id)
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(game.id)}
      aria-pressed={on}
      aria-label={`${game.title}を おきにいりに する`}
      className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 ${className}`}
    >
      <Heart size={24} strokeWidth={2.5} className={on ? 'fill-rose-500 text-rose-500' : offClass} />
    </button>
  )
}
