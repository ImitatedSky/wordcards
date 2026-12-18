import { describe, it, expect, afterEach } from 'vitest'
import { newCard, newDeck } from '@/features/vocab/factories'
import { buildDeckSnapshot, loadRules } from './bridge'

afterEach(() => {
  delete window.RoutinaNotify
})

describe('loadRules', () => {
  it('treats a missing or unknown content as random', () => {
    const rules = [{ id: 'a' }, { id: 'b', content: 'today' }, { id: 'c', content: 'weak' }, { id: 'd', content: 'nope' }]
    window.RoutinaNotify = { getRules: () => JSON.stringify(rules) } as unknown as Window['RoutinaNotify']
    expect(loadRules().map((r) => r.content)).toEqual(['random', 'today', 'weak', 'random'])
  })
})

describe('buildDeckSnapshot', () => {
  it('flags cards that were wrong more often than right', () => {
    const deck = newDeck({ name: 'D' })
    const weak = newCard({ front: 'a', back: '甲' })
    weak.stats = { ...weak.stats, correctCount: 1, incorrectCount: 2 }
    const even = newCard({ front: 'b', back: '乙' })
    even.stats = { ...even.stats, correctCount: 1, incorrectCount: 1 }
    deck.cards = [weak, even]
    expect(buildDeckSnapshot([deck])[deck.id].cards).toEqual([
      ['a', '甲', 1],
      ['b', '乙', 0],
    ])
  })
})
