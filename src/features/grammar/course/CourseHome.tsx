import { Link } from 'react-router-dom'
import { Check, ChevronRight, Play, RotateCcw } from 'lucide-react'
import { buildReview, isLessonDone } from './course'
import { useCourse } from './useCourse'

const FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-ring'
const ROW = `flex min-h-14 items-center justify-between gap-3 rounded-xl bg-secondary px-4 font-medium transition-colors hover:bg-accent ${FOCUS}`
const ADVANCED = ['G', 'H']

export function CourseHome() {
  const data = useCourse()
  if (!data) return null
  const { course, progress } = data

  const nextLesson = course.lessons.find((l) => !isLessonDone(l, progress))
  const reviewCount = buildReview(course, progress).length
  // 還在基礎課時，給會的人一個跳過去的入口
  const nextAdvanced =
    nextLesson && !ADVANCED.includes(nextLesson.unit)
      ? course.lessons.find((l) => ADVANCED.includes(l.unit) && !isLessonDone(l, progress))
      : undefined

  return (
    <div className="space-y-4">
      {nextLesson && (
        <Link
          to={`/grammar/course/${nextLesson.id}`}
          className={`flex items-center justify-between gap-4 rounded-xl bg-primary p-5 text-primary-foreground transition-colors hover:bg-primary/90 ${FOCUS} focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
        >
          <div className="min-w-0">
            <div className="text-primary-foreground/80">第 {nextLesson.id} 課</div>
            <div className="text-xl font-bold">{nextLesson.title}</div>
          </div>
          <Play className="size-6 shrink-0" aria-hidden="true" />
        </Link>
      )}

      {nextAdvanced && (
        <Link to={`/grammar/course/${nextAdvanced.id}`} className={ROW}>
          直接從多益、高中開始
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      )}

      {course.lessons.length > 0 && (
        <Link to="/grammar/course/part5" className={ROW}>
          多益 Part 5 速解
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      )}

      {reviewCount > 0 && (
        <Link to="/grammar/course/review" className={ROW}>
          <span className="flex items-center gap-2">
            <RotateCcw className="size-4" aria-hidden="true" />
            複習
          </span>
          <span className="tabular-nums text-muted-foreground">{reviewCount} 題</span>
        </Link>
      )}

      {course.units.map((unit) => {
        const lessons = course.lessons.filter((l) => l.unit === unit.id)
        if (lessons.length === 0) return null
        return (
          <section key={unit.id} aria-labelledby={`unit-${unit.id}`} className="space-y-2">
            <h2 id={`unit-${unit.id}`} className="px-1 text-sm font-medium text-muted-foreground">
              {unit.title}
            </h2>
            <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
              {lessons.map((l) => (
                <li key={l.id}>
                  <Link
                    to={`/grammar/course/${l.id}`}
                    className={`flex min-h-14 items-center gap-3 px-4 py-2 transition-colors hover:bg-accent focus-visible:ring-inset ${FOCUS}`}
                  >
                    <span className="tabular-nums text-muted-foreground">{l.id}</span>
                    <span className="min-w-0 flex-1 font-medium">{l.title}</span>
                    {isLessonDone(l, progress) && <Check className="size-5 shrink-0 text-success" aria-label="已完成" />}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
