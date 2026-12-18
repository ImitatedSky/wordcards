import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { McQuestionView } from '../session/McQuestionView'
import { FibQuestionView } from '../session/FibQuestionView'
import type { SessionItem } from './course'
import { FindErrorView } from './FindErrorView'
import { useCourseSession } from './useCourseSession'

type Props = {
  items: SessionItem[]
  /** 結束畫面分數下面的按鈕 */
  done: ReactNode
}

export function CourseSession({ items, done }: Props) {
  const { state, current, submit, next } = useCourseSession(items)
  const [selected, setSelected] = useState<number | null>(null)
  const [text, setText] = useState('')

  if (state.phase === 'finished' || !current) {
    const results = Object.values(state.first)
    return (
      <div className="space-y-6">
        <p className="py-6 text-center text-3xl font-bold tabular-nums" aria-label="第一次答對的題數">
          {results.filter((r) => r === 'correct').length} / {results.length}
        </p>
        {done}
      </div>
    )
  }

  const position = state.index + 1
  const total = state.queue.length
  const goNext = () => {
    setSelected(null)
    setText('')
    next()
  }
  const { question } = current

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="練習進度"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={position}
          aria-valuetext={`${position} / ${total}`}
          className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
            style={{ width: `${(position / total) * 100}%` }}
          />
        </div>
        <span className="text-sm font-medium tabular-nums text-muted-foreground">
          {position} / {total}
        </span>
        <Link
          to="/grammar"
          aria-label="結束練習"
          className="flex size-11 items-center justify-center rounded-lg outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-5" aria-hidden="true" />
        </Link>
      </div>

      {/* key 帶位置：排回尾巴的同一題要重新掛載，輸入框才會重新聚焦 */}
      {current.find ? (
        <FindErrorView
          key={state.index}
          question={question}
          find={current.find}
          phase={state.phase}
          selected={selected}
          onSubmit={(i) => {
            setSelected(i)
            void submit({ kind: 'mc', optionIndex: i })
          }}
          onNext={goNext}
        />
      ) : question.type === 'multiple_choice' ? (
        <McQuestionView
          key={state.index}
          question={question}
          phase={state.phase}
          selectedIndex={selected}
          onSubmit={(i) => {
            setSelected(i)
            void submit({ kind: 'mc', optionIndex: i })
          }}
          onNext={goNext}
        />
      ) : (
        <FibQuestionView
          key={state.index}
          question={question}
          phase={state.phase}
          text={text}
          onChangeText={setText}
          grade={state.lastGrade}
          onSubmit={() => void submit({ kind: 'fib', text })}
          onNext={goNext}
        />
      )}
    </div>
  )
}
