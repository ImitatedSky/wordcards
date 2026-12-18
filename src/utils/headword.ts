import type { Card } from '@/types/deck'

/** "Circumscribe (v.)" → "Circumscribe" */
export function headwordOf(card: Card): string {
  return card.front.replace(/\s*[（(].*[)）]\s*$/, '')
}

/** "own (adj./pron./v.)" → "adj./pron./v."，沒有括號回傳空字串 */
export function partOfSpeechOf(card: Card): string {
  return card.front.match(/[（(](.*)[)）]\s*$/)?.[1].trim() ?? ''
}
