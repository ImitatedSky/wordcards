import { ArrowRight, Check, X } from 'lucide-react'
import type { FillInBlankQuestion } from '@/types/quiz'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type Props = {
  question: FillInBlankQuestion
  phase: 'prompting' | 'revealed'
  text: string
  onChangeText: (value: string) => void
  grade: 'correct' | 'incorrect' | undefined
  onSubmit: () => void
  onNext: () => void
}

export function FibQuestionView({
  question,
  phase,
  text,
  onChangeText,
  grade,
  onSubmit,
  onNext,
}: Props) {
  const revealed = phase === 'revealed'
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (!revealed) onSubmit()
      }}
    >
      <p className="py-4 text-xl font-medium whitespace-pre-line">{question.prompt}</p>
      <Input
        aria-label="填入答案"
        value={text}
        onChange={(e) => onChangeText(e.target.value)}
        disabled={revealed}
        className={cn(
          revealed && 'disabled:opacity-100',
          revealed && grade === 'correct' && 'border-success',
          revealed && grade === 'incorrect' && 'animate-shake border-destructive',
        )}
        autoFocus
      />
      {revealed ? (
        <div className="space-y-4">
          <p
            className={cn(
              'flex items-center gap-1.5 font-medium',
              grade === 'correct' ? 'text-success' : 'text-destructive',
            )}
          >
            {grade === 'correct' ? (
              <Check className="size-5" aria-hidden="true" />
            ) : (
              <X className="size-5" aria-hidden="true" />
            )}
            {grade === 'correct' ? '答對' : '答錯'}
          </p>
          <div className="space-y-1 rounded-xl bg-secondary px-4 py-3">
            <p>答案：{question.answers.join(' / ')}</p>
            {question.explanation && <p>解說：{question.explanation}</p>}
          </div>
          <Button type="button" size="lg" onClick={onNext} className="w-full">
            下一題
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <Button type="submit" size="lg" className="w-full">
          送出
        </Button>
      )}
    </form>
  )
}
