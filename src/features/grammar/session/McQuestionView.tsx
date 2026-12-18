import { ArrowRight } from 'lucide-react'
import type { MultipleChoiceQuestion } from '@/types/quiz'
import { Button } from '@/components/ui/button'
import { ChoiceButton } from '@/features/vocab/practice/ChoiceButton'

type Props = {
  question: MultipleChoiceQuestion
  phase: 'prompting' | 'revealed'
  selectedIndex: number | null
  onSubmit: (optionIndex: number) => void
  onNext: () => void
}

export function McQuestionView({ question, phase, selectedIndex, onSubmit, onNext }: Props) {
  const revealed = phase === 'revealed'
  return (
    <div className="space-y-6">
      <p className="py-4 text-xl font-medium whitespace-pre-line">{question.prompt}</p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {question.options.map((opt, i) => (
          <li key={i}>
            <ChoiceButton
              disabled={revealed}
              onClick={() => onSubmit(i)}
              state={
                !revealed
                  ? undefined
                  : i === question.correctIndex
                    ? 'correct'
                    : i === selectedIndex
                      ? 'wrong'
                      : 'dim'
              }
            >
              {opt}
            </ChoiceButton>
          </li>
        ))}
      </ul>
      {revealed && (
        <div className="space-y-4">
          {question.explanation && (
            <p className="whitespace-pre-line rounded-xl bg-secondary px-4 py-3">解說：{question.explanation}</p>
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
