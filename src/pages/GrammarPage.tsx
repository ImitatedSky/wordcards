import { useSearchParams } from 'react-router-dom'
import { QuizList } from '@/features/grammar/QuizList'
import { CourseHome } from '@/features/grammar/course/CourseHome'
import { cn } from '@/lib/utils'

const TABS = [
  { key: 'course', label: '課程' },
  { key: 'quizzes', label: '我的題庫' },
]

export function GrammarPage() {
  // 分頁放在網址，從題庫或課程按返回會回到同一頁
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'quizzes' ? 'quizzes' : 'course'

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
      <h1 className="sr-only">文法</h1>
      <div role="radiogroup" aria-label="文法分頁" className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="radio"
            aria-checked={t.key === tab}
            onClick={() => setParams({ tab: t.key }, { replace: true })}
            className={cn(
              'h-11 rounded-lg text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
              t.key === tab ? 'bg-primary font-bold text-primary-foreground' : 'hover:bg-accent',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'course' ? <CourseHome /> : <QuizList />}
    </div>
  )
}
