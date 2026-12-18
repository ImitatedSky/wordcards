import { it, expect, beforeAll, afterAll, vi } from 'vitest'
import { lookupAll } from './fill'

const entry = (zh: string) => ['', zh, '', '', 1]

beforeAll(() => {
  const dict = { album: entry('n. 相簿'), unhappy: entry('a. 不快樂的'), happy: entry('a. 快樂的'), transport: entry('n. 運輸') }
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify(dict)))
})
afterAll(() => vi.unstubAllGlobals())

const parts = async (w: string) => (await lookupAll(w)).pieces.map((p) => `${p.part}:${p.type}`).join(' ')

it('只切出字首字尾、剩下的不是單字時不拆', async () => {
  expect(await parts('album')).toBe('album:link')
})

it('字首加一個單字照拆', async () => {
  expect(await parts('unhappy')).toBe('un:prefix happy:link')
})

it('有字根的不受影響', async () => {
  expect(await parts('transport')).toBe('trans:prefix port:root')
})
