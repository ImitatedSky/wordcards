import type { Question } from '@/types/quiz'
import { FavoriteStarButtons } from '@/components/common/FavoriteStarButtons'
import { Button } from '@/components/ui/button'

type Props = {
  questions: Question[]
  onEdit: (questionId: string) => void
  onDelete: (questionId: string) => void
  onToggleBuiltIn: (questionId: string, builtinId: string) => void
}

function summarize(q: Question): string {
  if (q.type === 'multiple_choice') {
    const correct = q.options[q.correctIndex] ?? '(無正解)'
    return `選擇題 · 正解：${correct}`
  }
  return `填空 · 答案：${q.answers.join(' / ')}`
}

export function QuestionTable({ questions, onEdit, onDelete, onToggleBuiltIn }: Props) {
  if (questions.length === 0) {
    return <p className="text-muted-foreground">這個測驗還沒有題目。</p>
  }
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
      {questions.map((q) => (
        <li key={q.id} className="px-4 pt-3 pb-1">
          <p className="font-medium whitespace-pre-line">{q.prompt}</p>
          <p className="mt-1 text-sm text-muted-foreground">{summarize(q)}</p>
          <div className="-mx-2 mt-1 flex items-center justify-between">
            <FavoriteStarButtons tags={q.tags} onToggle={(builtinId) => onToggleBuiltIn(q.id, builtinId)} />
            <div className="flex">
              <Button type="button" variant="ghost" onClick={() => onEdit(q.id)} className="h-11">
                編輯
              </Button>
              <Button type="button" variant="ghost" onClick={() => onDelete(q.id)} className="h-11 text-destructive">
                刪除
              </Button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
