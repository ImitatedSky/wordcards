import { ArrowRight } from 'lucide-react'
import type { Card } from '@/types/deck'
import { Button } from '@/components/ui/button'
import { PartOfSpeech } from '@/components/common/PartOfSpeech'
import { headwordOf } from '@/utils/headword'
import { ChoiceButton } from './ChoiceButton'

type Props = {
  card: Card
  choices: string[]
  correctIndex: number
  selectedIndex: number | null
  phase: 'prompting' | 'revealed'
  onSubmit: (optionIndex: number) => void
  onNext: () => void
}

export function MultipleChoiceMode({
  card,
  choices,
  correctIndex,
  selectedIndex,
  phase,
  onSubmit,
  onNext,
}: Props) {
  const revealed = phase === 'revealed'
  return (
    <div className="space-y-6">
      <div className="flex min-h-32 flex-col items-center justify-center gap-2 text-center">
        <span className="text-sm text-muted-foreground">這個單字的意思是？</span>
        <span className="text-3xl font-bold">{headwordOf(card)}</span>
        <PartOfSpeech card={card} />
      </div>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {choices.map((opt, i) => (
          <li key={i}>
            <ChoiceButton
              disabled={revealed}
              onClick={() => onSubmit(i)}
              state={
                !revealed ? undefined : i === correctIndex ? 'correct' : i === selectedIndex ? 'wrong' : 'dim'
              }
            >
              {opt}
            </ChoiceButton>
          </li>
        ))}
      </ul>
      {revealed && (
        <Button type="button" size="lg" onClick={onNext} className="w-full">
          下一題
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}
