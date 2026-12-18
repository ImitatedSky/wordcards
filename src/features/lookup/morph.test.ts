import { describe, expect, it } from 'vitest'
import affixes from './affixes.json'
import roots from './roots.json'
import { buildIndex, split } from './morph'
import { candidates, shortMeaning } from './dict'

const index = buildIndex({ prefixes: affixes.prefixes, suffixes: affixes.suffixes, roots })
const parts = (w: string) => split(w, index).map((p) => `${p.part}:${p.type}`).join(' ')

describe('split', () => {
  it.each([
    ['benevolent', 'bene:prefix vol:root ent:suffix'],
    ['philanthropy', 'phil:root anthrop:root y:suffix'],
    ['transportation', 'trans:prefix port:root ation:suffix'],
    ['incredible', 'in:prefix cred:root ible:suffix'],
    ['introspection', 'intro:prefix spec:root tion:suffix'],
  ])('%s', (w, want) => expect(parts(w)).toBe(want))

  it('keeps every letter', () => {
    for (const w of ['ostracize', 'xyz', 'a']) expect(split(w, index).map((p) => p.part).join('')).toBe(w)
  })
})

describe('dict helpers', () => {
  it('tries base forms', () => {
    expect(candidates('studies')).toContain('study')
    expect(candidates('making')).toContain('make')
  })
  it('shortens the meaning for a card', () => {
    expect(shortMeaning('a. 善意的, 慈善的\nn. 某某')).toBe('善意的, 慈善的；某某')
    expect(shortMeaning('n. 運輸\n[經] 運轉')).toBe('運輸')
  })
})
