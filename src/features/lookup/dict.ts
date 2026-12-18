/**
 * Offline English→Chinese dictionary (ECDICT subset, built by tools/build-dict.mjs).
 * One JSON file per first letter under public/dict/, fetched on first use.
 */
import dictVersion from './dict-version.json'

export type DictEntry = {
  word: string
  phonetic: string
  translation: string
  /** Inflected forms, e.g. ["過去式 booked", "複數 books"]. */
  forms: string[]
  /** Exam lists the word belongs to, e.g. ["高中", "雅思"]. */
  tags: string[]
}

type Raw = Record<string, [string, string, string, string, number]>

const FORM_LABEL: Record<string, string> = {
  p: '過去式', d: '過去分詞', i: '現在分詞', '3': '第三人稱單數', r: '比較級', t: '最高級', s: '複數',
}
const TAG_LABEL: Record<string, string> = {
  zk: '國中', gk: '高中', cet4: '四級', cet6: '六級', ky: '考研', toefl: '托福', ielts: '雅思', gre: 'GRE',
}

const shards = new Map<string, Promise<Raw>>()

async function fetchShard(letter: string): Promise<Raw> {
  const url = `${import.meta.env.BASE_URL}dict/${dictVersion.version}/${letter}.json`
  // The Android app answers 404 for a file it has not downloaded yet and fetches
  // it in the background, so a few short retries cover the first lookup.
  for (let i = 0; ; i++) {
    const res = await fetch(url).catch(() => null)
    if (res?.ok) return res.json()
    if (i === 3) throw new Error('dict unavailable')
    await new Promise((r) => setTimeout(r, 1500))
  }
}

function shard(letter: string) {
  let p = shards.get(letter)
  if (!p) {
    p = fetchShard(letter)
    p.catch(() => shards.delete(letter)) // let a later lookup retry
    shards.set(letter, p)
  }
  return p
}

/** Base forms to try when the word itself is not an entry: books → book, tried → try. */
export function candidates(word: string): string[] {
  const w = word.toLowerCase().trim()
  const c = [w]
  if (w.endsWith('ies')) c.push(w.slice(0, -3) + 'y')
  if (w.endsWith('es')) c.push(w.slice(0, -2))
  if (w.endsWith('s')) c.push(w.slice(0, -1))
  if (w.endsWith('ied')) c.push(w.slice(0, -3) + 'y')
  if (w.endsWith('ed')) c.push(w.slice(0, -2), w.slice(0, -1))
  if (w.endsWith('ing')) c.push(w.slice(0, -3), w.slice(0, -3) + 'e')
  return c.filter((x) => x.length > 1)
}

/** Up to n dictionary words starting with prefix, most common first. */
export async function suggest(prefix: string, n = 8): Promise<{ word: string; meaning: string }[]> {
  const p = prefix.toLowerCase().trim()
  if (!/^[a-z][a-z'-]*$/.test(p)) return []
  const data = await shard(p[0])
  const rank = (w: string) => (w === p ? -1 : data[w][4] || 1e9)
  return Object.keys(data)
    .filter((w) => w.startsWith(p))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .slice(0, n)
    .map((w) => ({ word: w, meaning: shortMeaning(data[w][1]).split('；')[0] }))
}

function toEntry(word: string, [phonetic, translation, exchange, tag]: Raw[string]): DictEntry {
  return {
    word,
    phonetic,
    translation,
    forms: exchange
      .split('/')
      .map((x) => x.split(':'))
      .filter(([k, v]) => v && FORM_LABEL[k])
      .map(([k, v]) => `${FORM_LABEL[k]} ${v}`),
    tags: tag.split(' ').map((t) => TAG_LABEL[t]).filter(Boolean),
  }
}

/** Throws when the dictionary file cannot be loaded; null when the word is not in it. */
export async function lookupWord(word: string): Promise<DictEntry | null> {
  for (const w of candidates(word)) {
    if (!/^[a-z]/.test(w)) continue
    const data = await shard(w[0])
    if (data[w]) return toEntry(w, data[w])
  }
  return null
}

/** First two senses for a card's back side, skipping field-specific ones like "[經] 運轉". */
export function shortMeaning(translation: string): string {
  return translation
    .split('\n')
    .filter((l) => !l.startsWith('['))
    .map((l) => l.replace(/^[a-z]+\.\s*/, ''))
    .slice(0, 2)
    .join('；')
}
