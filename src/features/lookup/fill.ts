import { lookupWord, shortMeaning, type DictEntry } from './dict'
import { loadIndex, split, type Piece } from './morph'

export type LookupResult = { entry: DictEntry | null; pieces: Piece[] }

export async function lookupAll(word: string): Promise<LookupResult> {
  const [entry, index] = await Promise.all([lookupWord(word), loadIndex()])
  return { entry, pieces: split(entry?.word ?? word, index) }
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
