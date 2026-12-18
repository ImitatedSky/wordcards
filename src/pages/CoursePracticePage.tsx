import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { buildPractice } from '@/features/grammar/course/course'
import { CourseSession } from '@/features/grammar/course/CourseSession'
import { useCourse } from '@/features/grammar/course/useCourse'
import { cn } from '@/lib/utils'

export function CoursePracticePage() {
  const { lessonId } = useParams()
  const data = useCourse()
  const lessons = data?.course.lessons ?? []
  const at = lessons.findIndex((l) => l.id === lessonId)
  const lesson = lessons[at]
  const next = lessons[at + 1]
  const progress = data?.progress
  const items = useMemo(() => (lesson ? buildPractice(lesson, progress) : []), [lesson, progress])

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-6">
      {data && !lesson && <p className="text-muted-foreground">找不到這一課</p>}
      {lesson && (
        <CourseSession
          key={lesson.id}
          items={items}
          done={
            <Link
              to={next ? `/grammar/course/${next.id}` : '/grammar'}
              className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
            >
              {next ? '下一課' : '完成'}
            </Link>
          }
        />
      )}
    </div>
  )
}
