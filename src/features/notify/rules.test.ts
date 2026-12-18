import { describe, it, expect } from 'vitest'
import { describeDays, describeTiming, newRule, ruleProblem } from './rules'

describe('describeTiming', () => {
  it('daily rules read as days plus time', () => {
    expect(describeTiming({ days: [1, 2, 3, 4, 5, 6, 7], timing: { kind: 'daily', time: '03:00' } })).toBe(
      '每天 03:00',
    )
  })

  it('a full-day hourly rule hides the window', () => {
    expect(
      describeTiming({
        days: [1, 2, 3, 4, 5, 6, 7],
        timing: { kind: 'interval', everyHours: 1, fromHour: 0, toHour: 23 },
      }),
    ).toBe('每天 每小時')
  })

  it('a limited window is shown', () => {
    expect(
      describeTiming({ days: [1, 2, 3, 4, 5], timing: { kind: 'interval', everyHours: 2, fromHour: 8, toHour: 20 } }),
    ).toBe('平日 每 2 小時 · 08:00–20:00')
  })
})

describe('describeDays', () => {
  it('names common sets and lists the rest in order', () => {
    expect(describeDays([6, 7])).toBe('週末')
    expect(describeDays([5, 1, 3])).toBe('週一、三、五')
  })
})

describe('ruleProblem', () => {
  it('requires a deck, a day and a forward window', () => {
    expect(ruleProblem(newRule([]))).toBe('至少選一個牌組')
    expect(ruleProblem({ ...newRule(['d']), days: [] })).toBe('至少選一天')
    expect(
      ruleProblem({ ...newRule(['d']), timing: { kind: 'interval', everyHours: 1, fromHour: 20, toHour: 8 } }),
    ).toBe('開始時間要早於結束時間')
    expect(ruleProblem(newRule(['d']))).toBeNull()
  })

  it('daily words need no deck', () => {
    expect(ruleProblem({ ...newRule([]), content: 'today' })).toBeNull()
    expect(ruleProblem({ ...newRule([]), content: 'weak' })).toBe('至少選一個牌組')
    expect(ruleProblem({ ...newRule([]), content: 'today', days: [] })).toBe('至少選一天')
  })
})
