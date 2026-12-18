/**
 * 單字通知的規則。存在 Android 端（android/.../NotifyStore.kt 是同一份格式），
 * 因為鬧鐘響的時候網頁不一定開著。
 */
export type NotifyTiming =
  /** 每天固定時間，"HH:MM" */
  | { kind: 'daily'; time: string }
  /** 每 everyHours 小時一次，整點發，只在 fromHour～toHour（含）之間 */
  | { kind: 'interval'; everyHours: number; fromHour: number; toHour: number }

/** 通知裡放什麼：牌組隨機抽、App 的每日單字、牌組裡答錯比答對多的字 */
export type NotifyContent = 'random' | 'today' | 'weak'

export type NotifyRule = {
  id: string
  enabled: boolean
  /** 沒有這個欄位（舊規則）當作 'random' */
  content?: NotifyContent
  /** 'today' 不看牌組，存空陣列 */
  deckIds: string[]
  /** 一次發幾個字，1～MAX_WORDS */
  count: number
  /** 星期幾，1＝週一 … 7＝週日（與 java.time.DayOfWeek 相同） */
  days: number[]
  timing: NotifyTiming
}

export const MAX_WORDS = 10
export const INTERVAL_OPTIONS = [1, 2, 3, 4, 6, 12] as const
export const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7]
export const DAY_LABELS: Record<number, string> = { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '日' }

export function newRule(deckIds: string[]): NotifyRule {
  return {
    id: crypto.randomUUID(),
    enabled: true,
    content: 'random',
    deckIds,
    count: 2,
    days: [...ALL_DAYS],
    timing: { kind: 'daily', time: '08:00' },
  }
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function describeDays(days: number[]): string {
  const sorted = [...days].sort((a, b) => a - b).join(',')
  if (sorted === '1,2,3,4,5,6,7') return '每天'
  if (sorted === '1,2,3,4,5') return '平日'
  if (sorted === '6,7') return '週末'
  return '週' + [...days].sort((a, b) => a - b).map((d) => DAY_LABELS[d]).join('、')
}

/** 例：「每天 03:00」、「平日 每 2 小時 · 08:00–20:00」 */
export function describeTiming(rule: Pick<NotifyRule, 'days' | 'timing'>): string {
  const days = describeDays(rule.days)
  const t = rule.timing
  if (t.kind === 'daily') return `${days} ${t.time}`
  const every = t.everyHours === 1 ? '每小時' : `每 ${t.everyHours} 小時`
  const window = t.fromHour === 0 && t.toHour === 23 ? '' : ` · ${pad(t.fromHour)}:00–${pad(t.toHour)}:00`
  return `${days} ${every}${window}`
}

/** 例：「隨機 2 個字」、「每日單字 2 個」、「常錯 2 個字」 */
export function describeContent(rule: Pick<NotifyRule, 'content' | 'count'>): string {
  if (rule.content === 'today') return `每日單字 ${rule.count} 個`
  if (rule.content === 'weak') return `常錯 ${rule.count} 個字`
  return `隨機 ${rule.count} 個字`
}

/** 規則不能儲存的原因；可以儲存時回 null */
export function ruleProblem(rule: NotifyRule): string | null {
  if (rule.content !== 'today' && rule.deckIds.length === 0) return '至少選一個牌組'
  if (rule.days.length === 0) return '至少選一天'
  if (rule.timing.kind === 'interval' && rule.timing.fromHour > rule.timing.toHour) {
    return '開始時間要早於結束時間'
  }
  return null
}
