import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ImportQuiz } from './ImportQuiz'
import { useQuizzes } from './hooks'

export function QuizList() {
  const { quizzes, loading, createQuiz, refresh } = useQuizzes()
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    await createQuiz({ name: name.trim() })
    setName('')
    setShowForm(false)
  }

  if (loading) {
    return <div className="h-14 animate-pulse rounded-xl bg-secondary" aria-label="載入中" />
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">文法測驗</h1>
        <div className="flex gap-2">
          <ImportQuiz quizzes={quizzes} onImported={refresh} />
          <Button type="button" className="h-11" onClick={() => setShowForm(true)}>
            <Plus data-icon="inline-start" aria-hidden="true" />
            新增測驗
          </Button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="space-y-3 rounded-xl bg-secondary p-4">
          <Input
            aria-label="測驗名稱"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="測驗名稱"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className="h-11"
              onClick={() => {
                setShowForm(false)
                setName('')
              }}
            >
              取消
            </Button>
            <Button type="submit" className="h-11">
              建立
            </Button>
          </div>
        </form>
      )}

      {quizzes.length === 0 ? (
        <p className="text-muted-foreground">尚無測驗</p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
          {quizzes.map((q) => {
            const lastReviewed = q.questions.reduce<number | null>((acc, item) => {
              if (item.stats.lastReviewedAt == null) return acc
              return acc == null || item.stats.lastReviewedAt > acc
                ? item.stats.lastReviewedAt
                : acc
            }, null)
            return (
              <li key={q.id}>
                <Link
                  to={`/grammar/${q.id}`}
                  className="flex min-h-14 items-center gap-3 px-4 py-2 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{q.name}</span>
                    {lastReviewed && (
                      <span className="block text-sm text-muted-foreground">
                        最近練習 {new Date(lastReviewed).toLocaleDateString()}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{q.questions.length}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
