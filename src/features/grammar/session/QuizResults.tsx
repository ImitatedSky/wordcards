import { RotateCcw, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Props = {
  correct: number
  total: number
  hasIncorrect: boolean
  onRestart: () => void
  onReviewIncorrect: () => void
  onFinish: () => void
}

export function QuizResults({
  correct,
  total,
  hasIncorrect,
  onRestart,
  onReviewIncorrect,
  onFinish,
}: Props) {
  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        <h2 className="text-xl font-bold">本次結果</h2>
        <p className="text-3xl font-bold tabular-nums">
          {correct} / {total}
        </p>
      </div>
      <div className="space-y-2">
        <Button type="button" size="lg" disabled={!hasIncorrect} onClick={onReviewIncorrect} className="w-full">
          <Target data-icon="inline-start" aria-hidden="true" />
          只做錯的
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="secondary" onClick={onRestart} className="h-11">
            <RotateCcw data-icon="inline-start" aria-hidden="true" />
            再測一次
          </Button>
          <Button type="button" variant="secondary" onClick={onFinish} className="h-11">
            完成
          </Button>
        </div>
      </div>
    </div>
  )
}
