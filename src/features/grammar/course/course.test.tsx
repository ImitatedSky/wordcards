import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, renderHook, screen, act } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { StorageProvider } from '@/storage/StorageProvider'
import { IndexedDBStorage } from '@/storage/indexedDBStorage'
import { GrammarPage } from '@/pages/GrammarPage'
import { CourseLessonPage } from '@/pages/CourseLessonPage'
import { CoursePart5Page } from '@/pages/CoursePart5Page'
import { buildPractice, buildReview, isLessonDone, PROGRESS_KEY, toCourse, type Progress } from './course'
import { useCourseSession } from './useCourseSession'

// 一課 16 題：l1–l8、r1–r8，每組前 6 題選擇、後 2 題填空
function rawLesson(id: string, unit: string) {
  const questions = (['learn', 'review'] as const).flatMap((pool) =>
    Array.from({ length: 8 }, (_, i) => {
      const base = { id: `${pool[0]}${i + 1}`, pool, prompt: `${id} ${pool} ${i + 1} ___`, explanation: '解說' }
      return i < 6
        ? { ...base, type: 'multiple_choice' as const, options: ['a', 'b', 'c', 'd'], correctIndex: i % 4 }
        : { ...base, type: 'fill_in_blank' as const, answers: ['likes'] }
    }),
  )
  return { id, unit, title: `課名${id}`, rule: '口訣', steps: ['步驟'], good: 'Good.', bad: 'Bad.', questions }
}

const { raw } = vi.hoisted(() => ({ raw: { units: [] as { id: string; title: string }[], lessons: [] as unknown[] } }))
vi.mock('./course.json', () => ({ default: raw }))

const UNITS = [
  { id: 'A', title: '句子骨架' },
  { id: 'B', title: '詞性' },
]
const course = toCourse({ units: UNITS, lessons: [rawLesson('01', 'A'), rawLesson('02', 'A'), rawLesson('03', 'B')] })

const learnDone = (lessonId: string): Progress =>
  Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`${lessonId}:l${i + 1}`, 'correct' as const]))

describe('course rules', () => {
  it('fills in tags and stats so questions fit the Question type', () => {
    const q = course.lessons[0].questions[0]
    expect(q.tags).toEqual([])
    expect(q.stats.correctCount).toBe(0)
  })

  it('a lesson is done only when all 8 learn questions have a record', () => {
    const [lesson] = course.lessons
    const seven = learnDone('01')
    delete seven['01:l8']
    expect(isLessonDone(lesson, seven)).toBe(false)
    expect(isLessonDone(lesson, { ...seven, '01:l8': 'incorrect' })).toBe(true)
    expect(isLessonDone(lesson, { '01:r1': 'correct' })).toBe(false)
  })

  it('practice is the 8 learn questions in random order; a done lesson draws 8 of all 16', () => {
    const lesson = course.lessons[0]
    const keys = buildPractice(lesson).map((i) => i.key)
    expect([...keys].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `01:l${n}`))
    const again = buildPractice(lesson, learnDone('01')).map((i) => i.key)
    expect(new Set(again).size).toBe(8)
    expect(again.every((k) => k.startsWith('01:'))).toBe(true)
  })

  it('multiple choice comes as 4 options, right-or-wrong, or find-the-error, always with a matching answer', () => {
    // l2：選項 a–d、答案 b、題目 '01 learn 2 ___'
    const rand = vi.spyOn(Math, 'random')
    try {
      rand.mockReturnValue(0.1)
      const mc = buildPractice(course.lessons[0]).find((i) => i.key === '01:l2')!.question
      expect(mc.type === 'multiple_choice' && mc.options[mc.correctIndex]).toBe('b')

      rand.mockReturnValue(0.6) // 判斷對錯，0.6 ≥ 0.5 填錯的選項
      const judge = buildPractice(course.lessons[0]).find((i) => i.key === '01:l2')!.question
      expect(judge.type === 'multiple_choice' && judge.options).toEqual(['對', '錯'])
      expect(judge.type === 'multiple_choice' && judge.correctIndex).toBe(1)
      expect(judge.prompt).toMatch(/^這句對嗎？\n01 learn 2 [acd]$/)
      expect(judge.explanation).toContain('正確：01 learn 2 b')

      rand.mockReturnValue(0.9)
      const find = buildPractice(course.lessons[0]).find((i) => i.key === '01:l2')!.find!
      expect(find.words.slice(0, 3)).toEqual(['01', 'learn', '2'])
      expect([find.from, find.to]).toEqual([3, 4])
      expect(['a', 'c', 'd']).toContain(find.words[3])
    } finally {
      rand.mockRestore()
    }
  })

  it('review is empty with no progress', () => {
    expect(buildReview(course, {})).toEqual([])
  })

  it('review takes incorrect first, then unseen review questions, then the rest, 10 at most', () => {
    // 01 完成且錯 2 題；02 沒完成但有 1 題錯；03 沒碰
    const progress: Progress = { ...learnDone('01'), '01:l2': 'incorrect', '01:r1': 'incorrect', '02:l1': 'incorrect' }
    const keys = buildReview(course, progress).map((i) => i.key)
    expect(keys).toHaveLength(10)
    expect([...keys.slice(0, 3)].sort()).toEqual(['01:l2', '01:r1', '02:l1'])
    // 接著是 01 還沒做過的 7 題 review
    expect([...keys.slice(3)].sort()).toEqual([2, 3, 4, 5, 6, 7, 8].map((n) => `01:r${n}`))
  })

  it('review falls back to any question of completed lessons', () => {
    const progress: Progress = { ...learnDone('01'), ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((n) => [`01:r${n}`, 'correct'])) }
    const keys = buildReview(course, progress).map((i) => i.key)
    expect(keys).toHaveLength(10)
    expect(keys.every((k) => k.startsWith('01:'))).toBe(true)
  })
})

async function freshStorage(): Promise<IndexedDBStorage> {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase('english-app')
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(new Error('deleteDatabase blocked'))
  })
  const s = new IndexedDBStorage()
  await s.ready()
  return s
}

describe('with storage', () => {
  let storage: IndexedDBStorage
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter>
      <StorageProvider storage={storage}>{children}</StorageProvider>
    </MemoryRouter>
  )

  beforeEach(async () => {
    storage = await freshStorage()
  })
  afterEach(async () => {
    await storage.close()
  })

  it('re-queues a wrong answer and keeps the first-attempt result', async () => {
    // 兩題填空，答案都是 likes
    const items = buildPractice(course.lessons[0])
      .filter((i) => i.question.type === 'fill_in_blank')
      .sort((a, b) => a.key.localeCompare(b.key))
    await storage.setMeta(PROGRESS_KEY, { '09:l1': 'correct' })
    const { result } = renderHook(() => useCourseSession(items), { wrapper })

    await act(() => result.current.submit({ kind: 'fib', text: 'like' }))
    expect(result.current.state.lastGrade).toBe('incorrect')
    act(() => result.current.next())
    expect(result.current.state.queue.map((i) => i.key)).toEqual(['01:l7', '01:l8', '01:l7'])

    await act(() => result.current.submit({ kind: 'fib', text: 'Likes' }))
    act(() => result.current.next())
    expect(result.current.state.phase).toBe('prompting')

    // 排回來的那題這次答對，紀錄仍是第一次的 incorrect
    await act(() => result.current.submit({ kind: 'fib', text: 'likes' }))
    act(() => result.current.next())
    expect(result.current.state.phase).toBe('finished')
    expect(result.current.state.first).toEqual({ '01:l7': 'incorrect', '01:l8': 'correct' })
    expect(await storage.getMeta(PROGRESS_KEY)).toEqual({ '09:l1': 'correct', '01:l7': 'incorrect', '01:l8': 'correct' })
  })

  it('find-the-error counts any word of the wrong part as correct', async () => {
    const base = course.lessons[0].questions[0]
    const item = { key: '01:l1', question: base, find: { words: ['She', 'have', 'been', 'here.'], from: 1, to: 3 } }
    const { result } = renderHook(() => useCourseSession([item, { ...item, key: '01:l2' }]), { wrapper })
    await act(() => result.current.submit({ kind: 'mc', optionIndex: 2 }))
    expect(result.current.state.lastGrade).toBe('correct')
    act(() => result.current.next())
    await act(() => result.current.submit({ kind: 'mc', optionIndex: 3 }))
    expect(result.current.state.lastGrade).toBe('incorrect')
  })

  it('course page shows the next unfinished lesson, the review block and ticks', async () => {
    raw.units = UNITS
    raw.lessons = [rawLesson('01', 'A'), rawLesson('02', 'A'), rawLesson('03', 'B')]
    await storage.setMeta(PROGRESS_KEY, { ...learnDone('01'), '01:l2': 'incorrect' })
    render(<GrammarPage />, { wrapper })

    expect(await screen.findByRole('link', { name: /第 02 課.*課名02/ })).toHaveAttribute('href', '/grammar/course/02')
    expect(screen.getByRole('link', { name: /複習.*10 題/ })).toHaveAttribute('href', '/grammar/course/review')
    expect(screen.getByRole('heading', { name: '詞性' })).toBeInTheDocument()
    expect(screen.getAllByLabelText('已完成')).toHaveLength(1)
    expect(screen.getByRole('radio', { name: '課程' })).toBeChecked()
  })

  it('course page offers a jump to the advanced units while still on the basics', async () => {
    raw.units = [...UNITS, { id: 'G', title: '多益必考' }]
    raw.lessons = [rawLesson('01', 'A'), rawLesson('29', 'G'), rawLesson('30', 'G')]
    await storage.setMeta(PROGRESS_KEY, learnDone('29'))
    render(<GrammarPage />, { wrapper })

    expect(await screen.findByRole('link', { name: '直接從多益、高中開始' })).toHaveAttribute('href', '/grammar/course/30')
    expect(screen.getByRole('link', { name: '多益 Part 5 速解' })).toHaveAttribute('href', '/grammar/course/part5')
  })

  it('lesson page shows quick cues with the answer bold and no brackets', async () => {
    raw.units = UNITS
    raw.lessons = [
      {
        ...rawLesson('01', 'A'),
        quick: [{ see: '看到 If + had p.p.', pick: '主句用 would have p.p.', ex: ['If you [had told] me, I would have helped.'] }],
      },
    ]
    render(
      <MemoryRouter initialEntries={['/grammar/course/01']}>
        <StorageProvider storage={storage}>
          <Routes>
            <Route path="/grammar/course/:lessonId" element={<CourseLessonPage />} />
          </Routes>
        </StorageProvider>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: '快速解題' })).toBeInTheDocument()
    expect(screen.getByText('看到 If + had p.p.')).toBeInTheDocument()
    const answer = screen.getByText('had told')
    expect(answer.tagName).toBe('STRONG')
    expect(answer.parentElement).toHaveTextContent('If you had told me, I would have helped.')
    expect(screen.queryByText(/\[/)).toBeNull()
    expect(screen.getByRole('link', { name: '練習' })).toBeInTheDocument()
  })

  it('lesson page renders without quick data', async () => {
    raw.units = UNITS
    raw.lessons = [rawLesson('01', 'A')]
    render(
      <MemoryRouter initialEntries={['/grammar/course/01']}>
        <StorageProvider storage={storage}>
          <Routes>
            <Route path="/grammar/course/:lessonId" element={<CourseLessonPage />} />
          </Routes>
        </StorageProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('link', { name: '練習' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '快速解題' })).toBeNull()
  })

  it('part 5 page links only to lessons that exist', async () => {
    raw.units = UNITS
    raw.lessons = [rawLesson('04', 'B')]
    render(<CoursePart5Page />, { wrapper })

    expect(await screen.findByRole('link', { name: '第 04 課 課名04' })).toHaveAttribute('href', '/grammar/course/04')
    expect(screen.getByText('05').tagName).toBe('SPAN')
    expect(screen.queryByRole('link', { name: /第 05 課/ })).toBeNull()
    expect(screen.getByRole('link', { name: '單字' })).toHaveAttribute('href', '/vocab')
  })

  it('course page renders with zero lessons', async () => {
    raw.units = UNITS
    raw.lessons = []
    render(<GrammarPage />, { wrapper })
    expect(await screen.findByRole('radio', { name: '我的題庫' })).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
  })
})
