import { describe, expect, it } from 'vitest'
import type { Card } from '@/types/deck'
import { headwordOf, partOfSpeechOf } from './headword'

const card = (front: string) => ({ front }) as Card

describe('partOfSpeechOf', () => {
  it('returns the text inside the trailing brackets', () => {
    expect(partOfSpeechOf(card('own (adj./pron./v.)'))).toBe('adj./pron./v.')
    expect(partOfSpeechOf(card('書（n.）'))).toBe('n.')
  })

  it('returns an empty string when there is none', () => {
    expect(partOfSpeechOf(card('own'))).toBe('')
  })

  it('pairs with headwordOf', () => {
    expect(headwordOf(card('own (adj./pron./v.)'))).toBe('own')
  })
})
