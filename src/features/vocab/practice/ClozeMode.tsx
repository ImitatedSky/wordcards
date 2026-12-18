import { ArrowRight, Volume2 } from 'lucide-react'
import type { Card } from '@/types/deck'
import { Button } from '@/components/ui/button'
import { headwordOf } from '@/utils/headword'
import { canSpeak, speakWord } from '@/utils/speech'
import { ChoiceButton } from './ChoiceButton'
import { blankExample, CLOZE_BLANK } from './clozeSampling'

type Props = {
  card: Card
  /** Example sentence with the headword replaced by CLOZE_BLANK. */
  sentence: string
  choices: string[]
  /** 中文 meaning per option — revealed alongside the answer so distractors teach too. */
  meanings?: string[]
  correctIndex: number
  selectedIndex: number | null
  phase: 'prompting' | 'revealed'
  onSubmit: (optionIndex: number) => void
  onNext: () => void
}

/** 例句填空：例句挖空，四選一選出正確單字。 */
export function ClozeMode({
  card,
  sentence,
  choices,
  meanings,
  correctIndex,
  selectedIndex,
  phase,
  onSubmit,
  onNext,
}: Props) {
  const revealed = phase === 'revealed'
  // Recover the exact removed form (may be inflected) to highlight it on reveal.
  const answerForm =
    (card.example ? blankExample(card.example, headwordOf(card))?.answer : undefined) ??
    headwordOf(card)
  const [before, after] = sentence.split(CLOZE_BLANK, 2)

  return (
    <div className="space-y-6">
      <div className="flex min-h-32 flex-col items-center justify-center gap-3 text-center">
        <p lang="en" className="text-balance text-xl font-medium leading-relaxed">
          {before}
          {revealed ? (
            <mark className="rounded-md bg-success px-1.5 font-bold text-success-foreground">{answerForm}</mark>
          ) : (
            <span aria-label="空格" className="mx-0.5 inline-block min-w-16 border-b-2 border-foreground">
              {' '}
            </span>
          )}
          {after}
        </p>
        {revealed && (
          <div className="flex items-center gap-1">
            <span className="text-muted-foreground">{card.back}</span>
            {canSpeak() && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="朗讀例句"
                onClick={() => speakWord(card.example ?? headwordOf(card))}
              >
                <Volume2 aria-hidden="true" />
              </Button>
            )}
          </div>
        )}
      </div>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {choices.map((opt, i) => {
          const state = !revealed ? undefined : i === correctIndex ? 'correct' : i === selectedIndex ? 'wrong' : 'dim'
          const meaning = revealed ? meanings?.[i] : undefined
          return (
            <li key={i}>
              <ChoiceButton disabled={revealed} onClick={() => onSubmit(i)} state={state}>
                <span lang="en" className="block">
                  {opt}
                </span>
                {/* 作答後每個選項都附上中文，干擾選項也能順便複習 */}
                {meaning && <span className="block text-sm">{meaning}</span>}
              </ChoiceButton>
            </li>
          )
        })}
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
