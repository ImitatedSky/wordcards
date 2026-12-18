import { it, expect, beforeAll, afterAll, vi } from 'vitest'
import { lookupAll, ownNotes } from './fill'

const entry = (zh: string) => ['', zh, '', '', 1]

beforeAll(() => {
  const dict = { album: entry('n. 相簿'), unhappy: entry('a. 不快樂的'), happy: entry('a. 快樂的'), transport: entry('n. 運輸'), absent: entry('a. 缺席的'), recent: entry('a. 最近的') }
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

it('字源查得到、但字根只是拼法碰巧對上的不拆', async () => {
  expect(await parts('absent')).toBe('absent:link') // ab + esse，不是 sent 感覺
  expect(await parts('recent')).toBe('recent:link') // recens，不是 cent 百
})

it('卡片筆記只留使用者自己寫的，查字典帶入的行拿掉', () => {
  expect(ownNotes('字根：un（不）+ happy\n【同義詞】\nsad (adj.) 難過的\n變化：比較級 unhappier')).toBe('【同義詞】\nsad (adj.) 難過的')
  expect(ownNotes(undefined)).toBe('')
})

it('衍生字表沒有繞回自己的鏈，不然查字會卡死', async () => {
  const { default: table } = await import('./derived.json')
  const d = table as Record<string, string[]>
  for (const word of Object.keys(d)) {
    const seen = new Set([word])
    for (let x = d[word][0]; d[x]; x = d[x][0]) {
      expect(seen.has(x), `${word} 繞回 ${x}`).toBe(false)
      seen.add(x)
    }
  }
})
