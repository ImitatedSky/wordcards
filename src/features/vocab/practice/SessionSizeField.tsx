import { cn } from '@/lib/utils'
import {
  resolveSessionLimit,
  SESSION_SIZE_PCTS,
  type SessionSize,
} from './sessionLimit'

type Props = {
  /** Size of the current question pool (drives the % → count conversion). */
  total: number
  value: SessionSize
  onChange: (size: SessionSize) => void
}

/** 題目數量 field with 25/50/75/100% quick picks (default 25%) and manual
    input. Shared by vocab practice and grammar quiz setup. */
export function SessionSizeField({ total, value, onChange }: Props) {
  const display =
    value.kind === 'manual'
      ? value.value
      : total > 0
        ? String(resolveSessionLimit(value, total) ?? total)
        : ''

  return (
    <div className="space-y-2 rounded-xl bg-secondary p-4">
      <label className="flex items-center justify-between gap-3">
        <span className="font-medium">題目數量</span>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={total || undefined}
          value={display}
          onChange={(e) => onChange({ kind: 'manual', value: e.target.value })}
          placeholder={`全部 ${total}`}
          aria-label="題目數量"
          className="h-11 w-28 rounded-lg border border-input bg-card px-3 text-right text-base tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>
      <div role="group" aria-label="題目數量快捷選擇" className="grid grid-cols-4 rounded-lg bg-background">
        {SESSION_SIZE_PCTS.map((pct) => {
          const active = value.kind === 'pct' && value.pct === pct
          return (
            <button
              key={pct}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ kind: 'pct', pct })}
              className={cn(
                'h-11 rounded-lg text-sm font-medium tabular-nums transition-colors',
                'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {pct}%
            </button>
          )
        })}
      </div>
    </div>
  )
}
