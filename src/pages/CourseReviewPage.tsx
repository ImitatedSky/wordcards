import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { buildReview } from '@/features/grammar/course/course'
import { CourseSession } from '@/features/grammar/course/CourseSession'
import { useCourse } from '@/features/grammar/course/useCourse'
import { cn } from '@/lib/utils'

export function CourseReviewPage() {
  const data = useCourse()
  // 進度只在進頁面時讀一次，這一輪的題目不會中途變動
  const items = useMemo(() => (data ? buildReview(data.course, data.progress) : []), [data])

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-6">
      {data && (
        <CourseSession
          items={items}
          done={
            <Link to="/grammar" className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
              完成
            </Link>
          }
        />
      )}
    </div>
  )
}
