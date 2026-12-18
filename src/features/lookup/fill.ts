import { lookupWord, shortMeaning, type DictEntry } from './dict'
import { loadIndex, split, type Piece } from './morph'

export type LookupResult = { entry: DictEntry | null; pieces: Piece[] }

export async function lookupAll(word: string): Promise<LookupResult> {
  const [entry, index] = await Promise.all([lookupWord(word), loadIndex()])
  const whole = entry?.word ?? word
  return { entry, pieces: await pieces(whole, index) }
}

type Index = Awaited<ReturnType<typeof loadIndex>>

// 字根表常碰巧對上（teacher 變 te + ac + her、disagree 變 dis + agr + ee），所以照可信度依序試：
// 字根表拆得乾淨而且這個字就列在字根的例字裡 → 衍生字表（teach + er）→ 字根表拆得乾淨。
// 都不行就整個字不拆，不顯示碰巧同拼法的零件。
async function pieces(word: string, index: Index): Promise<Piece[]> {
  const byRoots = split(word, index)
  const last = byRoots.length - 1
  // 零件之間夾一個 i / o（therm-o-meter）或字尾的 e（produc-e）是正常的，其他對不上的字母就不算拆乾淨
  const clean =
    byRoots.some((p) => p.type === 'root') &&
    byRoots.every((p, i) => p.type !== 'link' || (i > 0 && (i < last ? /^[io]$/.test(p.part) : p.part === 'e' && word.length > 5)))
  if (clean && byRoots.some((p) => p.type === 'root' && p.examples.includes(word))) return byRoots
  return (await derived(word, index)) ?? (clean ? byRoots : [wordPiece(word, '')])
}

const wordPiece = (part: string, meaning: string): Piece => ({ part, type: 'link', meaning, examples: [] })

let table: Promise<Record<string, string[]>> | null = null

// un + happy、teach + er、happi（happy）+ ness；原本的字還能再拆就繼續拆
async function derived(word: string, index: Index): Promise<Piece[] | null> {
  table ??= import('./derived.json').then((m) => m.default)
  const row = (await table)[word]
  if (!row) return null
  const [baseWord, form, kind] = row
  const type = kind === 'p' ? 'prefix' : 'suffix'
  const e = index.find((x) => x.form === form && x.type === type)
  if (!e) return null
  const affix: Piece = { part: form, type, meaning: e.meaning, examples: e.examples }
  const rest = kind === 'p' ? word.slice(form.length) : word.slice(0, -form.length)
  const inner = await pieces(baseWord, index)
  // 原本的字拆得開、拼法也沒變才接上去；不然顯示成一塊加中文意思
  const wasSplit = rest === baseWord && (inner.length > 1 || inner[0].type !== 'link')
  const base = wasSplit ? inner : [wordPiece(rest, shortMeaning((await lookupWord(baseWord))?.translation ?? '').split('；')[0])]
  return kind === 'p' ? [affix, ...base] : [...base, affix]
}

/** "bene（好）+ vol（意願）+ ent（…的）"; empty when nothing but link letters matched. */
export function piecesText(pieces: Piece[]): string {
  if (!pieces.some((p) => p.type !== 'link')) return ''
  return pieces.map((p) => (p.meaning ? `${p.part}（${p.meaning}）` : p.part)).join(' + ')
}

/** Card fields filled from a lookup, as the card editor and 查單字 save them. */
export function cardFields({ entry, pieces }: LookupResult) {
  const roots = piecesText(pieces)
  return {
    back: entry ? shortMeaning(entry.translation) : '',
    pronunciation: entry?.phonetic ? `/${entry.phonetic}/` : '',
    notes: [roots && `字根：${roots}`, entry?.forms.length ? `變化：${entry.forms.join('、')}` : ''].filter(Boolean).join('\n'),
  }
}
