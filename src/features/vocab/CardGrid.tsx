import type { Card } from '@/types/deck'
import { PartOfSpeech } from '@/components/common/PartOfSpeech'
import { headwordOf } from '@/utils/headword'
import { FavoriteStarButtons } from '@/components/common/FavoriteStarButtons'

type Props = {
  cards: Card[]
  onOpen: (cardId: string) => void
  onToggleBuiltIn: (cardId: string, builtinId: string) => void
}

export function CardGrid({ cards, onOpen, onToggleBuiltIn }: Props) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => (
        <li key={c.id} className="flex flex-col overflow-hidden rounded-xl bg-secondary">
          <button
            type="button"
            onClick={() => onOpen(c.id)}
            aria-label={`查看單字卡 ${c.front}`}
            className="flex-1 p-4 pb-1 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <div className="font-bold">
              {headwordOf(c)} <PartOfSpeech card={c} />
            </div>
            <div className="mt-1 text-sm text-muted-foreground">{c.back}</div>
            {c.example && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{c.example}</p>}
          </button>
          <div className="px-2 pb-1">
            <FavoriteStarButtons tags={c.tags} onToggle={(builtinId) => onToggleBuiltIn(c.id, builtinId)} />
          </div>
        </li>
      ))}
    </ul>
  )
}
