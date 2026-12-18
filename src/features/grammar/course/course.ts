import type { Question } from '@/types/quiz'

export type Pool = 'learn' | 'review'
export type CourseQuestion = Question & { pool: Pool }
export type Lesson = {
  id: string
  unit: string
  title: string
  rule: string
  steps: string[]
  good: string
  bad: string
  /** 看到什麼 → 選什麼；例句裡的答案用 [ ] 標出 */
  quick: { see: string; pick: string; ex: string[] }[]
  questions: CourseQuestion[]
}
export type Course = { units: { id: string; title: string }[]; lessons: Lesson[] }

/** 鍵是 `${lessonId}:${questionId}`，值是該題最近一輪第一次作答的結果 */
export type Progress = Record<string, 'correct' | 'incorrect'>
export const PROGRESS_KEY = 'grammarCourse.progress'

/** 一輪裡的一題；key 就是進度的鍵 */
export type SessionItem = { key: string; question: Question }

// course.json 的題目沒有 tags / stats，補上才符合 Question
type Raw<Q> = Q extends unknown ? Omit<Q, 'tags' | 'stats'> : never
type RawQuestion = Raw<CourseQuestion>
type RawLesson = Omit<Lesson, 'questions' | 'quick'> & { quick?: Lesson['quick']; questions: RawQuestion[] }
type RawCourse = { units: Course['units']; lessons: RawLesson[] }

export function toCourse(raw: RawCourse): Course {
  return {
    units: raw.units,
    lessons: raw.lessons.map((l) => ({
      ...l,
      quick: l.quick ?? [],
      questions: l.questions.map((q) => ({
        ...q,
        tags: [],
        stats: { correctCount: 0, incorrectCount: 0, lastReviewedAt: null },
      })),
    })),
  }
}

export async function loadCourse(): Promise<Course> {
  const file = await import('./course.json')
  return toCourse(file.default as unknown as RawCourse)
}

export function isLessonDone(lesson: Lesson, progress: Progress): boolean {
  const learn = lesson.questions.filter((q) => q.pool === 'learn')
  return learn.length > 0 && learn.every((q) => `${lesson.id}:${q.id}` in progress)
}

function shuffle<T>(list: T[]): T[] {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** 選擇題的選項洗牌，背位置沒有用 */
export function shuffleOptions(question: Question): Question {
  if (question.type !== 'multiple_choice') return question
  const order = shuffle(question.options.map((_, i) => i))
  return {
    ...question,
    options: order.map((i) => question.options[i]),
    correctIndex: order.indexOf(question.correctIndex),
  }
}

const toItem = (lesson: Lesson, q: CourseQuestion): SessionItem => ({
  key: `${lesson.id}:${q.id}`,
  question: shuffleOptions(q),
})

export function buildPractice(lesson: Lesson): SessionItem[] {
  return lesson.questions.filter((q) => q.pool === 'learn').map((q) => toItem(lesson, q))
}

export const REVIEW_SIZE = 10

/** 先錯題，再已完成課裡沒做過的 review 題，再已完成課的任意題；每一層內部洗牌讓各課混出 */
export function buildReview(course: Course, progress: Progress): SessionItem[] {
  const wrong: SessionItem[] = []
  const unseen: SessionItem[] = []
  const rest: SessionItem[] = []
  for (const lesson of course.lessons) {
    const done = isLessonDone(lesson, progress)
    for (const q of lesson.questions) {
      const result = progress[`${lesson.id}:${q.id}`]
      if (result === 'incorrect') wrong.push(toItem(lesson, q))
      else if (!done) continue
      else if (q.pool === 'review' && !result) unseen.push(toItem(lesson, q))
      else rest.push(toItem(lesson, q))
    }
  }
  return [...shuffle(wrong), ...shuffle(unseen), ...shuffle(rest)].slice(0, REVIEW_SIZE)
}
