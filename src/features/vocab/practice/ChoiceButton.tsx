import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  /** 作答後的樣子：正解、選錯的那個、其餘淡掉 */
  state?: 'correct' | 'wrong' | 'dim'
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}

/** 選項色塊，單字練習和文法測驗共用。 */
export function ChoiceButton({ state, disabled, onClick, children }: Props) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex min-h-14 w-full items-center justify-between gap-2 rounded-xl bg-secondary px-4 py-3 text-left font-medium transition-colors',
        'outline-none focus-visible:ring-2 focus-visible:ring-ring',
        !disabled && 'hover:bg-accent',
        state === 'correct' && 'bg-success text-success-foreground',
        state === 'wrong' && 'animate-shake bg-destructive text-destructive-foreground',
        state === 'dim' && 'opacity-50',
      )}
    >
      <span className="flex-1">{children}</span>
      {state === 'correct' && <Check className="size-5 shrink-0" aria-label="正確答案" />}
      {state === 'wrong' && <X className="size-5 shrink-0" aria-label="答錯" />}
    </button>
  )
}
