import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Check, X } from 'lucide-react'
import { BackLink } from '@/components/common/BackLink'
import { buttonVariants } from '@/components/ui/button'
import { useCourse } from '@/features/grammar/course/useCourse'
import { cn } from '@/lib/utils'

/** 例句裡 [ ] 標的是答案：拿掉括號、加粗 */
function Example({ text }: { text: string }) {
  return (
    <>
      {text.split(/\[(.*?)\]/).map((part, i) => (i % 2 ? <strong key={i} className="font-bold">{part}</strong> : part))}
    </>
  )
}

export function CourseLessonPage() {
  const { lessonId } = useParams()
  const data = useCourse()
  const lesson = data?.course.lessons.find((l) => l.id === lessonId)

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
      <BackLink to="/grammar">文法</BackLink>
      {data && !lesson && <p className="text-muted-foreground">找不到這一課</p>}
      {lesson && (
        <>
          <h1 className="text-xl font-bold">
            <span className="mr-2 tabular-nums text-muted-foreground">{lesson.id}</span>
            {lesson.title}
          </h1>
          <p className="rounded-xl bg-primary p-5 text-lg font-bold text-primary-foreground">{lesson.rule}</p>
          <ol className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
            {lesson.steps.map((step, i) => (
              <li key={step} className="flex min-h-14 items-center gap-3 px-4 py-2">
                <span className="font-bold tabular-nums text-muted-foreground">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
            <li className="flex min-h-14 items-center gap-3 px-4 py-2">
              <Check className="size-5 shrink-0 text-success" aria-label="正確" />
              <span lang="en">{lesson.good}</span>
            </li>
            <li className="flex min-h-14 items-center gap-3 px-4 py-2">
              <X className="size-5 shrink-0 text-destructive" aria-label="錯誤" />
              <span lang="en">{lesson.bad}</span>
            </li>
          </ul>
          {lesson.quick.length > 0 && (
            <section aria-labelledby="quick" className="space-y-2">
              <h2 id="quick" className="px-1 pt-2 text-lg font-bold">
                快速解題
              </h2>
              <ul className="space-y-3">
                {lesson.quick.map((cue, i) => (
                  <li key={i} className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
                    <div className="px-4 py-3">
                      <p className="text-muted-foreground">{cue.see}</p>
                      <p className="mt-1 flex gap-2 font-medium">
                        <ArrowRight className="mt-0.5 size-5 shrink-0" aria-label="就選" />
                        <span>{cue.pick}</span>
                      </p>
                    </div>
                    <ul className="divide-y divide-border">
                      {cue.ex.map((ex, j) => (
                        <li key={j} lang="en" className="px-4 py-3">
                          <Example text={ex} />
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Link to={`/grammar/course/${lesson.id}/practice`} className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
            練習
          </Link>
        </>
      )}
    </div>
  )
}
