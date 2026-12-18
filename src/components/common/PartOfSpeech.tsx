import type { Card } from '@/types/deck'
import { partOfSpeechOf } from '@/utils/headword'
import { cn } from '@/lib/utils'

/** 詞性小字，接在單字後面；卡片沒寫詞性就不畫 */
export function PartOfSpeech({ card, className }: { card: Card; className?: string }) {
  const pos = partOfSpeechOf(card)
  if (!pos) return null
  return <span className={cn('text-sm font-normal text-muted-foreground', className)}>{pos}</span>
}
