import { useState } from 'react'
import { Check, CircleHelp, RotateCcw, Target, X } from 'lucide-react'
import type { Card } from '@/types/deck'
import { Button } from '@/components/ui/button'
import { PartOfSpeech } from '@/components/common/PartOfSpeech'
import { WordCardDialog } from '@/components/common/WordCardDialog'
import { headwordOf } from '@/utils/headword'
import { cn } from '@/lib/utils'
import type { FlipResult } from './usePracticeSession'

export type SessionWordResult = {
  card: Card
  result: FlipResult
}

type Props = {
  correct: number
  total: number
  /** Cards self-assessed as 不確定 (counted as not-yet-known). */
  uncertain?: number
  hasIncorrect: boolean
  /** Per-word results, in practice order — rendered as the session word list. */
  details?: SessionWordResult[]
  onRestart: () => void
  onReviewIncorrect: () => void
  onFinish: () => void
}

const VERDICT_META: Record<FlipResult, { label: string; icon: typeof Check; className: string }> = {
  correct: { label: '會', icon: Check, className: 'text-success' },
  uncertain: { label: '不確定', icon: CircleHelp, className: 'text-muted-foreground' },
  incorrect: { label: '不會', icon: X, className: 'text-destructive' },
}

export function ResultsSummary({
  correct,
  total,
  uncertain = 0,
  hasIncorrect,
  details,
  onRestart,
  onReviewIncorrect,
  onFinish,
}: Props) {
  const wrong = total - correct - uncertain
  const [openCard, setOpenCard] = useState<Card | null>(null)

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold">本次結果</h2>
        <p className="text-3xl font-bold tabular-nums">
          {correct} / {total}
        </p>
        {uncertain > 0 && (
          <p className="text-sm text-muted-foreground tabular-nums">
            會 {correct} · 不確定 {uncertain} · 不會 {wrong}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Button type="button" size="lg" disabled={!hasIncorrect} onClick={onReviewIncorrect} className="w-full">
          <Target data-icon="inline-start" aria-hidden="true" />
          複習不熟的
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="secondary" onClick={onRestart} className="h-11">
            <RotateCcw data-icon="inline-start" aria-hidden="true" />
            再練一次
          </Button>
          <Button type="button" variant="secondary" onClick={onFinish} className="h-11">
            完成
          </Button>
        </div>
      </div>

      {details && details.length > 0 && (
        <section aria-label="本次練習單字">
          <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
            {details.map((d) => {
              const meta = VERDICT_META[d.result]
              const Icon = meta.icon
              return (
                <li key={d.card.id}>
                  <button
                    type="button"
                    onClick={() => setOpenCard(d.card)}
                    className="flex min-h-14 w-full items-center gap-3 px-4 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <Icon className={cn('size-5 shrink-0', meta.className)} aria-label={meta.label} />
                    <span className="shrink-0 font-medium">{headwordOf(d.card)}</span>
                    <PartOfSpeech card={d.card} className="shrink-0" />
                    <span className="ml-auto truncate pl-2 text-muted-foreground">{d.card.back}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {openCard && <WordCardDialog card={openCard} onClose={() => setOpenCard(null)} />}
    </div>
  )
}
