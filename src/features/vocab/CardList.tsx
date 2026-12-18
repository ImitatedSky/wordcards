import type { Card } from '@/types/deck'
import { PartOfSpeech } from '@/components/common/PartOfSpeech'
import { headwordOf } from '@/utils/headword'
import { FavoriteStarButtons } from '@/components/common/FavoriteStarButtons'

type Props = {
  cards: Card[]
  onOpen: (cardId: string) => void
  onToggleBuiltIn: (cardId: string, builtinId: string) => void
}

export function CardList({ cards, onOpen, onToggleBuiltIn }: Props) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
      {cards.map((c) => (
        <li key={c.id} className="flex items-center">
          <button
            type="button"
            onClick={() => onOpen(c.id)}
            className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
              {/* 位子不夠時只縮詞性；單字自己比整列寬才截 */}
              <span className="max-w-full shrink-0 truncate font-medium">{headwordOf(c)}</span>
              <PartOfSpeech card={c} className="min-w-0 truncate" />
            </span>
            <span className="max-w-[40%] truncate text-sm text-muted-foreground">{c.back}</span>
          </button>
          <div className="shrink-0 pr-2">
            <FavoriteStarButtons tags={c.tags} onToggle={(builtinId) => onToggleBuiltIn(c.id, builtinId)} />
          </div>
        </li>
      ))}
    </ul>
  )
}
