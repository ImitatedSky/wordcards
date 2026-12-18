import { useMemo, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import type { Card } from '@/types/deck'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { headwordOf } from '@/utils/headword'
import type { FlipResult } from './usePracticeSession'

type Props = {
  /** The 3~5 cards of this matching chunk. */
  cards: Card[]
  /** Fires once, when the last pair locks: per-card verdicts. */
  onComplete: (results: Record<string, FlipResult>) => void
  onNext: () => void
  /** Label for the advance button (最後一組顯示「看結果」). */
  isLast: boolean
}

function shuffled<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** 配對模式：左欄英文、右欄打亂的中文，點兩邊配對。
    配錯閃紅可重試；某一對曾配錯，該單字記「答錯」。 */
export function MatchMode({ cards, onComplete, onNext, isLast }: Props) {
  // Right column: the 中文 sides, shuffled once per chunk.
  const rightItems = useMemo(() => shuffled(cards.map((c) => ({ id: c.id, back: c.back }))), [cards])

  const [leftSel, setLeftSel] = useState<string | null>(null)
  const [rightSel, setRightSel] = useState<string | null>(null)
  const [lockedLeft, setLockedLeft] = useState<ReadonlySet<string>>(new Set())
  const [lockedRight, setLockedRight] = useState<ReadonlySet<string>>(new Set())
  // Wrong flash: the most recent mismatched pair (cleared on the next tap).
  const [wrong, setWrong] = useState<{ left: string; right: string } | null>(null)
  // Left cards that have been mismatched at least once → 記答錯.
  const [missed, setMissed] = useState<ReadonlySet<string>>(new Set())

  const done = lockedLeft.size === cards.length
  const correctCount = cards.filter((c) => !missed.has(c.id)).length

  function tryMatch(leftId: string | null, rightId: string | null) {
    if (leftId == null || rightId == null) return
    const leftCard = cards.find((c) => c.id === leftId)!
    const rightItem = rightItems.find((r) => r.id === rightId)!
    // Compare by meaning text, so duplicate 中文 across cards matches either way.
    if (leftCard.back === rightItem.back) {
      const nextLeft = new Set(lockedLeft).add(leftId)
      const nextRight = new Set(lockedRight).add(rightId)
      setLockedLeft(nextLeft)
      setLockedRight(nextRight)
      setLeftSel(null)
      setRightSel(null)
      if (nextLeft.size === cards.length) {
        const results: Record<string, FlipResult> = {}
        for (const c of cards) results[c.id] = missed.has(c.id) ? 'incorrect' : 'correct'
        onComplete(results)
      }
    } else {
      setMissed((prev) => new Set(prev).add(leftId))
      setWrong({ left: leftId, right: rightId })
      setLeftSel(null)
      setRightSel(null)
    }
  }

  function pickLeft(id: string) {
    setWrong(null)
    const next = leftSel === id ? null : id
    setLeftSel(next)
    tryMatch(next, rightSel)
  }

  function pickRight(id: string) {
    setWrong(null)
    const next = rightSel === id ? null : id
    setRightSel(next)
    tryMatch(leftSel, next)
  }

  const itemClass = (opts: { locked: boolean; selected: boolean; wrong: boolean }) =>
    cn(
      'flex min-h-14 w-full items-center justify-center rounded-xl px-3 py-2 text-center font-medium transition-colors',
      'outline-none focus-visible:ring-2 focus-visible:ring-ring',
      opts.locked
        ? 'cursor-default bg-success text-success-foreground'
        : opts.wrong
          ? 'animate-shake bg-destructive text-destructive-foreground'
          : opts.selected
            ? 'bg-primary text-primary-foreground'
            : 'bg-secondary hover:bg-accent',
    )

  return (
    <div className="space-y-6">
      <p className="text-center text-sm text-muted-foreground tabular-nums">
        {lockedLeft.size} / {cards.length} 對
      </p>

      <div className="grid grid-cols-2 gap-2">
        <ul className="space-y-2" aria-label="英文">
          {cards.map((c) => {
            const locked = lockedLeft.has(c.id)
            return (
              <li key={c.id}>
                <button
                  type="button"
                  lang="en"
                  disabled={locked}
                  aria-pressed={leftSel === c.id}
                  onClick={() => pickLeft(c.id)}
                  className={itemClass({
                    locked,
                    selected: leftSel === c.id,
                    wrong: wrong?.left === c.id,
                  })}
                >
                  {headwordOf(c)}
                  {locked && <Check className="ml-1.5 size-4 shrink-0" aria-hidden="true" />}
                </button>
              </li>
            )
          })}
        </ul>
        <ul className="space-y-2" aria-label="中文">
          {rightItems.map((r) => {
            const locked = lockedRight.has(r.id)
            return (
              <li key={r.id}>
                <button
                  type="button"
                  disabled={locked}
                  aria-pressed={rightSel === r.id}
                  onClick={() => pickRight(r.id)}
                  className={itemClass({
                    locked,
                    selected: rightSel === r.id,
                    wrong: wrong?.right === r.id,
                  })}
                >
                  {r.back}
                  {locked && <Check className="ml-1.5 size-4 shrink-0" aria-hidden="true" />}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {done && (
        <div className="space-y-3 text-center">
          <p className="font-medium tabular-nums">
            本組完成：一次配對 {correctCount} / {cards.length}
          </p>
          <Button type="button" size="lg" onClick={onNext} className="w-full">
            {isLast ? '看結果' : '下一組'}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      )}
    </div>
  )
}
