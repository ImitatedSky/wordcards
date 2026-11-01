import type { Deck } from '@/types/deck'
import type { IStorage } from '@/storage/IStorage'
import type { NotifyRule } from './rules'

/**
 * Android App 注入的 window.RoutinaNotify（android/.../NotifyBridge.kt）。
 * 網頁版沒有這個物件：瀏覽器分頁關掉就發不了通知，所以這個功能只在 App 裡出現。
 */
type RawBridge = {
  getRules(): string
  setRules(json: string): string
  syncDecks(json: string): string
  permission(): string
  requestPermission(): void
  sendTest(ruleId: string): string
}

declare global {
  interface Window {
    RoutinaNotify?: RawBridge
  }
}

export type TestResult = 'posted' | 'no_words' | 'blocked' | 'missing'

/** App 在權限狀態可能改變時（詢問結束、從系統設定回來）發這個事件 */
export const PERMISSION_EVENT = 'routina-notify-permission'

export function notifyAvailable(): boolean {
  return typeof window !== 'undefined' && window.RoutinaNotify != null
}

export function loadRules(): NotifyRule[] {
  try {
    const parsed: unknown = JSON.parse(window.RoutinaNotify?.getRules() ?? '[]')
    return Array.isArray(parsed) ? (parsed as NotifyRule[]) : []
  } catch {
    return []
  }
}

export function saveRules(rules: NotifyRule[]): boolean {
  return window.RoutinaNotify?.setRules(JSON.stringify(rules)) === 'ok'
}

export function notifyPermission(): 'granted' | 'denied' {
  return window.RoutinaNotify?.permission() === 'granted' ? 'granted' : 'denied'
}

export function requestNotifyPermission() {
  window.RoutinaNotify?.requestPermission()
}

export function sendTest(ruleId: string): TestResult {
  return (window.RoutinaNotify?.sendTest(ruleId) ?? 'missing') as TestResult
}

/** 只帶通知會用到的欄位：{ deckId: { name, cards: [[front, back], ...] } } */
export function buildDeckSnapshot(decks: Deck[]) {
  return Object.fromEntries(
    decks.map((d) => [d.id, { name: d.name, cards: d.cards.map((c) => [c.front, c.back]) }]),
  )
}

/**
 * 把規則用到的牌組複製一份給 App。鬧鐘響的時候讀不到 IndexedDB，抽的是這份副本，
 * 所以打開 App、切回 App，以及改完規則時都同步一次，牌組改過也會跟上。
 */
export async function syncNotifyDecks(storage: IStorage) {
  const bridge = window.RoutinaNotify
  if (!bridge) return
  const ids = [...new Set(loadRules().flatMap((r) => r.deckIds))]
  const decks = (await Promise.all(ids.map((id) => storage.getDeck(id)))).filter(
    (d): d is Deck => d != null,
  )
  bridge.syncDecks(JSON.stringify(buildDeckSnapshot(decks)))
}
