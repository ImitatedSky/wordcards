import { useEffect, useState } from 'react'
import { useStorage } from '@/storage/useStorage'
import { loadCourse, PROGRESS_KEY, type Course, type Progress } from './course'

/** 課程內容和進度一起載入；還沒好是 null */
export function useCourse(): { course: Course; progress: Progress } | null {
  const storage = useStorage()
  const [data, setData] = useState<{ course: Course; progress: Progress } | null>(null)

  useEffect(() => {
    let live = true
    void Promise.all([loadCourse(), storage.getMeta<Progress>(PROGRESS_KEY)]).then(([course, progress]) => {
      if (live) setData({ course, progress: progress ?? {} })
    })
    return () => {
      live = false
    }
  }, [storage])

  return data
}
