import { ArrowRight, Check, X } from 'lucide-react'
import type { Question } from '@/types/quiz'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { SessionItem } from './course'

type Props = {
  question: Question
  find: NonNullable<SessionItem['find']>
  phase: 'prompting' | 'revealed'
  selected: number | null
  onSubmit: (wordIndex: number) => void
  onNext: () => void
}

/** 找錯題：句子一個字一塊，點錯的那個；作答後錯的那段標紅、點錯的字抖一下 */
export function FindErrorView({ question, find, phase, selected, onSubmit, onNext }: Props) {
  const revealed = phase === 'revealed'
  const right = selected !== null && selected >= find.from && selected < find.to
  return (
    <div className="space-y-6">
      <p className="py-4 text-xl font-medium">{question.prompt}</p>
      <div className="flex flex-wrap gap-2">
        {find.words.map((w, i) => {
          const wrongPart = i >= find.from && i < find.to
          return (
            <button
              key={i}
              type="button"
              disabled={revealed}
              onClick={() => onSubmit(i)}
              className={cn(
                'min-h-11 rounded-lg bg-secondary px-3 text-lg font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                !revealed && 'hover:bg-accent',
                revealed && wrongPart && 'bg-destructive text-destructive-foreground',
                revealed && !wrongPart && i === selected && 'animate-shake ring-2 ring-destructive',
              )}
            >
              {w}
            </button>
          )
        })}
      </div>
      {revealed && (
        <div className="space-y-4">
          <p className={cn('flex items-center gap-1.5 font-medium', right ? 'text-success' : 'text-destructive')}>
            {right ? <Check className="size-5" aria-hidden="true" /> : <X className="size-5" aria-hidden="true" />}
            {right ? '答對' : '答錯'}
          </p>
          {question.explanation && (
            <p className="whitespace-pre-line rounded-xl bg-secondary px-4 py-3">{question.explanation}</p>
          )}
          <Button type="button" size="lg" onClick={onNext} className="w-full">
            下一題
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      )}
    </div>
  )
}
