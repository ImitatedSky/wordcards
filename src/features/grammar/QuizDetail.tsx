import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Play, Plus } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { BackLink } from '@/components/common/BackLink'
import { cn } from '@/lib/utils'
import type { Question } from '@/types/quiz'
import { useQuiz } from './hooks'
import { QuestionTable } from './QuestionTable'
import { QuestionEditor, type QuestionEditorInitial, type QuestionEditorOutput } from './QuestionEditor'
import { newMcQuestion, newFibQuestion } from './factories'

type Props = {
  quizId: string
}

type EditorState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; questionId: string }

function toInitial(q: Question): QuestionEditorInitial {
  if (q.type === 'multiple_choice') {
    return {
      type: 'multiple_choice',
      prompt: q.prompt,
      options: [...q.options],
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      notes: q.notes,
    }
  }
  return {
    type: 'fill_in_blank',
    prompt: q.prompt,
    answers: [...q.answers],
    caseSensitive: q.caseSensitive,
    explanation: q.explanation,
    notes: q.notes,
  }
}

export function QuizDetail({ quizId }: Props) {
  const { quiz, loading, addQuestion, updateQuestion, deleteQuestion, toggleBuiltInTag } = useQuiz(quizId)
  const [editor, setEditor] = useState<EditorState>({ mode: 'closed' })

  if (loading) return <p className="text-muted-foreground">載入中…</p>
  if (!quiz) return <p className="text-muted-foreground">找不到測驗。</p>

  const quizDisabled = quiz.questions.length === 0
  const editingQuestion =
    editor.mode === 'edit' ? quiz.questions.find((q) => q.id === editor.questionId) : undefined

  async function handleSave(values: QuestionEditorOutput) {
    if (editor.mode === 'create') {
      if (values.type === 'multiple_choice') {
        await addQuestion(
          newMcQuestion({
            prompt: values.prompt,
            options: values.options,
            correctIndex: values.correctIndex,
            explanation: values.explanation || undefined,
            notes: values.notes || undefined,
          }),
        )
      } else {
        await addQuestion(
          newFibQuestion({
            prompt: values.prompt,
            answers: values.answers,
            caseSensitive: values.caseSensitive || undefined,
            explanation: values.explanation || undefined,
            notes: values.notes || undefined,
          }),
        )
      }
    } else if (editor.mode === 'edit') {
      if (values.type === 'multiple_choice') {
        await updateQuestion(editor.questionId, {
          prompt: values.prompt,
          options: values.options,
          correctIndex: values.correctIndex,
          explanation: values.explanation || undefined,
          notes: values.notes || undefined,
        })
      } else {
        await updateQuestion(editor.questionId, {
          prompt: values.prompt,
          answers: values.answers,
          caseSensitive: values.caseSensitive,
          explanation: values.explanation || undefined,
          notes: values.notes || undefined,
        })
      }
    }
    setEditor({ mode: 'closed' })
  }

  return (
    <div className="space-y-4">
      <div>
        <BackLink to="/grammar?tab=quizzes">文法</BackLink>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">{quiz.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">{quiz.questions.length} 題</p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => setEditor({ mode: 'create' })}
            >
              <Plus data-icon="inline-start" aria-hidden="true" />
              新增題目
            </Button>
            <Link
              to={`/grammar/${quiz.id}/quiz`}
              aria-disabled={quizDisabled}
              onClick={(e) => {
                if (quizDisabled) e.preventDefault()
              }}
              className={cn(
                buttonVariants({ variant: 'default' }),
                'h-11',
                quizDisabled && 'pointer-events-auto cursor-not-allowed opacity-50',
              )}
            >
              <Play data-icon="inline-start" aria-hidden="true" />
              開始測驗
            </Link>
          </div>
        </div>
      </div>

      {(quiz.questions.length > 0 || editor.mode === 'closed') && (
        <QuestionTable
          questions={quiz.questions}
          onEdit={(questionId) => setEditor({ mode: 'edit', questionId })}
          onDelete={(questionId) => void deleteQuestion(questionId)}
          onToggleBuiltIn={(questionId, builtinId) => void toggleBuiltInTag(questionId, builtinId)}
        />
      )}

      {editor.mode !== 'closed' && (
        <Sheet open onOpenChange={(open) => !open && setEditor({ mode: 'closed' })}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            aria-label={editor.mode === 'create' ? '新增題目' : '編輯題目'}
            className="mx-auto max-h-[90dvh] max-w-2xl overflow-y-auto rounded-t-xl border-0 p-4 text-base"
          >
            <QuestionEditor
              key={editor.mode === 'edit' ? editor.questionId : 'create'}
              mode={editor.mode}
              initial={editingQuestion ? toInitial(editingQuestion) : undefined}
              onSave={handleSave}
              onCancel={() => setEditor({ mode: 'closed' })}
            />
          </SheetContent>
        </Sheet>
      )}
    </div>
  )
}
