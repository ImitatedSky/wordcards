import { useState } from 'react'
import { useStorage } from '@/storage/useStorage'
import { gradeAnswer, type AnswerInput } from '../grading'
import { PROGRESS_KEY, type Progress, type SessionItem } from './course'

type State = {
  queue: SessionItem[]
  index: number
  phase: 'prompting' | 'revealed' | 'finished'
  /** 每題這一輪第一次作答的結果 */
  first: Progress
  lastGrade?: 'correct' | 'incorrect'
}

/** 課程的一輪：答錯的題排回尾巴，答對才離開；只有第一次作答寫進進度 */
export function useCourseSession(items: SessionItem[]) {
  const storage = useStorage()
  const [state, setState] = useState<State>({
    queue: items,
    index: 0,
    phase: items.length === 0 ? 'finished' : 'prompting',
    first: {},
  })
  const current: SessionItem | undefined = state.queue[state.index]

  async function submit(answer: AnswerInput) {
    if (!current || state.phase !== 'prompting') return
    const { find } = current
    // 找錯題點的是第幾個字，點到錯的那段任何一個字都算對
    const grade = find
      ? answer.kind === 'mc' && answer.optionIndex >= find.from && answer.optionIndex < find.to
        ? 'correct'
        : 'incorrect'
      : gradeAnswer(current.question, answer)
    const isFirst = !(current.key in state.first)
    setState((s) => ({
      ...s,
      phase: 'revealed',
      lastGrade: grade,
      first: isFirst ? { ...s.first, [current.key]: grade } : s.first,
    }))
    if (isFirst) {
      const saved = (await storage.getMeta<Progress>(PROGRESS_KEY)) ?? {}
      await storage.setMeta(PROGRESS_KEY, { ...saved, [current.key]: grade })
    }
  }

  function next() {
    setState((s) => {
      if (s.phase !== 'revealed') return s
      const queue = s.lastGrade === 'incorrect' ? [...s.queue, s.queue[s.index]] : s.queue
      const index = s.index + 1
      return { ...s, queue, index, phase: index >= queue.length ? 'finished' : 'prompting', lastGrade: undefined }
    })
  }

  return { state, current, submit, next }
}
