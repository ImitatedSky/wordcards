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
// 這個字列在字根的例字裡 → 衍生字表（teach + er）→ 字根表拆得乾淨。
// 都不行就整個字不拆，不顯示碰巧同拼法的零件。
async function pieces(word: string, index: Index): Promise<Piece[]> {
  const byRoots = split(word, index)
  const last = byRoots.length - 1
  // 零件之間夾一個 i / o（therm-o-meter）或字尾的 e（produc-e）是正常的，其他對不上的字母就不算拆乾淨
  const clean =
    byRoots.some((p) => p.type === 'root') &&
    byRoots.every((p, i) => p.type !== 'link' || (i > 0 && (i < last ? /^[io]$/.test(p.part) : p.part === 'e' && word.length > 5)))
  // 列在字根例字裡的字是查證過的，旁邊剩一兩個字母（fid-el-ity）也照用；
  // 但同一個字裡其他碰巧對上的字根（minimal 的 mal）要字源也確認，不然當普通字母
  if (byRoots.some((p) => p.type === 'root' && p.examples.includes(word))) {
    const confirmed = (await etymologyOf(word)) ?? []
    const listed = mergeLinks(
      byRoots.map((p) =>
        p.type !== 'root' || p.examples.includes(word) || confirmed.includes(p.part) ? p : wordPiece(p.part, ''),
      ),
    )
    // 剩一大塊沒解釋（ori + ginate）時，衍生字看得比較懂（origin + ate）
    if (listed.some((p) => p.type === 'link' && p.part.length > 3)) return (await derived(word, index)) ?? listed
    return listed
  }
  return (await derived(word, index)) ?? (clean && (await fromEtymology(word, byRoots)) ? byRoots : [wordPiece(word, '')])
}

let etymology: Promise<Map<string, string[]>> | null = null

// 拼法對上不代表字源對上（absent 是 ab + esse「存在」，不是 sent 感覺）：
// 字源查得到的字，每個字根都要在字源裡出現才拆；查不到字源的照舊相信字根表
async function fromEtymology(word: string, parts: Piece[]): Promise<boolean> {
  const confirmed = await etymologyOf(word)
  return !confirmed || parts.every((p) => p.type !== 'root' || confirmed.includes(p.part))
}

/** 字源裡確認得到的字根拼法；字源資料沒有這個字就是 undefined。 */
async function etymologyOf(word: string): Promise<string[] | undefined> {
  // 檔案是「字根拼法 → 單字們」，載入時翻成「單字 → 字根拼法」
  etymology ??= import('./etymology.json').then((m) => {
    const byWord = new Map<string, string[]>()
    for (const [forms, words] of Object.entries(m.default as Record<string, string>))
      for (const w of words.split(' ')) byWord.set(w, forms ? forms.split(' ') : [])
    return byWord
  })
  return (await etymology).get(word)
}

function mergeLinks(list: Piece[]): Piece[] {
  const out: Piece[] = []
  for (const p of list) {
    const last = out[out.length - 1]
    if (p.type === 'link' && last?.type === 'link') out[out.length - 1] = wordPiece(last.part + p.part, '')
    else out.push(p)
  }
  return out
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
  if (!sameStem(rest, baseWord)) return null
  const inner = await pieces(baseWord, index)
  // 原本的字拆得開、拼法也沒變才接上去；不然顯示成一塊加中文意思
  const wasSplit = rest === baseWord && (inner.length > 1 || inner[0].type !== 'link')
  const base = wasSplit ? inner : [wordPiece(rest, shortMeaning((await lookupWord(baseWord))?.translation ?? '').split('；')[0])]
  return kind === 'p' ? [affix, ...base] : [...base, affix]
}

// 加字尾時字幹只會照規則變：去 e（creat-ion）、y 變 i（happi-ness）、重複子音（runn-er）。
// 其他對不上的（absent → abs-ence）硬拆會冒出看不懂的零件，就不用這一條。
function sameStem(rest: string, base: string): boolean {
  return (
    rest === base ||
    rest + 'e' === base ||
    rest === base.replace(/y$/, 'i') ||
    (rest.length === base.length + 1 && rest.startsWith(base) && rest.at(-1) === base.at(-1))
  )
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

/** 卡片筆記裡「字根：」「變化：」是查字典帶入的，畫面上另外顯示，這裡拿掉只留使用者自己的。 */
export function ownNotes(notes: string | undefined): string {
  return (notes ?? '')
    .split('\n')
    .filter((l) => !/^(字根|變化)：/.test(l))
    .join('\n')
    .trim()
}
