import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Play, Trash2, Volume2, X } from 'lucide-react'
import type { Card } from '@/types/deck'
import { Button, buttonVariants } from '@/components/ui/button'
import { PartOfSpeech } from './PartOfSpeech'
import { headwordOf } from '@/utils/headword'
import { canSpeak, speakWord } from '@/utils/speech'
import {
  CARD_FONT_CLASS,
  CARD_SIZE_CLASS,
  getCardDisplayPrefs,
} from '@/utils/cardDisplayPrefs'
import { cn } from '@/lib/utils'

type Props = {
  card: Card
  /** Shown in the footer when provided. */
  deckName?: string
  /** When provided, renders a 練習這副牌組 shortcut to this route. */
  practiceTo?: string
  /** 有給才顯示「編輯」「刪除」；結果頁不給。 */
  onEdit?: () => void
  /** 使用者在確認框按下刪除後才會呼叫。 */
  onDelete?: () => void
  onClose: () => void
}

/** Full flashcard detail dialog — shared by deck views and the session
    results word list. Size and font scale follow the display preferences
    set on the settings page. */
export function WordCardDialog({ card, deckName, practiceTo, onEdit, onDelete, onClose }: Props) {
  // Read once per open — the settings page can't be open at the same time.
  const [prefs] = useState(getCardDisplayPrefs)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const font = CARD_FONT_CLASS[prefs.fontSize]

  if (confirmingDelete) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        onClick={() => setConfirmingDelete(false)}
      >
        <div
          role="dialog"
          aria-label="刪除單字確認"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-xl bg-popover p-5 text-popover-foreground"
        >
          <h2 className="font-bold">刪除「{card.front}」？</h2>
          <p className="mt-2 text-sm text-muted-foreground">這張單字卡與練習統計會一起刪除，無法復原。</p>
          <div className="mt-5 flex justify-end gap-2">
            <Button type="button" variant="ghost" className="h-11" onClick={() => setConfirmingDelete(false)}>
              取消
            </Button>
            <Button type="button" variant="destructive" className="h-11" onClick={onDelete}>
              <Trash2 data-icon="inline-start" aria-hidden="true" />
              刪除
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={`單字卡：${headwordOf(card)}`}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'max-h-[85dvh] w-full overflow-y-auto rounded-xl bg-popover p-5 text-popover-foreground',
          CARD_SIZE_CLASS[prefs.size],
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5">
              <h2 className={cn('font-bold', font.front)}>{headwordOf(card)}</h2>
              <PartOfSpeech card={card} />
              {canSpeak() && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="唸出單字"
                  onClick={() => speakWord(headwordOf(card))}
                  className="shrink-0"
                >
                  <Volume2 aria-hidden="true" />
                </Button>
              )}
            </div>
            {card.pronunciation && (
              <p className={cn('mt-0.5 text-muted-foreground', font.example)}>{card.pronunciation}</p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="關閉單字卡"
            onClick={onClose}
            className="-mr-2 -mt-2 shrink-0"
          >
            <X aria-hidden="true" />
          </Button>
        </div>

        <p className={cn('mt-3 font-medium', font.back)}>{card.back}</p>
        {card.example && <p className={cn('mt-2 text-muted-foreground', font.example)}>{card.example}</p>}
        {card.notes && (
          <p
            className={cn(
              'mt-3 max-h-72 overflow-y-auto whitespace-pre-line rounded-lg bg-secondary p-3 leading-relaxed text-muted-foreground',
              font.notes,
            )}
          >
            {card.notes}
          </p>
        )}

        {(deckName || practiceTo) && (
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="truncate text-sm text-muted-foreground">{deckName}</span>
            {practiceTo && (
              <Link to={practiceTo} className={buttonVariants({ variant: 'default' })} onClick={onClose}>
                <Play data-icon="inline-start" aria-hidden="true" />
                練習這副牌組
              </Link>
            )}
          </div>
        )}

        {(onEdit || onDelete) && (
          <div className="mt-4 flex justify-end gap-2">
            {onDelete && (
              <Button type="button" variant="destructive" className="h-11" onClick={() => setConfirmingDelete(true)}>
                <Trash2 data-icon="inline-start" aria-hidden="true" />
                刪除
              </Button>
            )}
            {onEdit && (
              <Button type="button" variant="outline" className="h-11" onClick={onEdit}>
                <Pencil data-icon="inline-start" aria-hidden="true" />
                編輯
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
