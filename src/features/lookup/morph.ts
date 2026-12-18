/**
 * Split an English word into prefix / root / suffix pieces using the bundled
 * affix and root tables. Dynamic programming over letter positions: pick the
 * split that covers the most letters with known pieces, in the order
 * prefix* → root* → suffix*. Letters no piece matches become "link" pieces.
 */

export type PieceType = 'prefix' | 'root' | 'suffix' | 'link'

export type Piece = {
  part: string
  type: PieceType
  meaning: string
  /** Example words that share this piece (roots and affixes from the tables). */
  examples: string[]
}

export type Affix = { form: string; variants?: string[]; meaning_zh: string; examples?: string[] }
export type Root = { forms: string[]; meaning_zh: string; examples?: string[] }
export type MorphTables = { prefixes: Affix[]; suffixes: Affix[]; roots: Root[] }

type Entry = { form: string; type: Exclude<PieceType, 'link'>; meaning: string; examples: string[]; weak?: boolean }

const clean = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

export function buildIndex(t: MorphTables): Entry[] {
  const list: Entry[] = []
  const add = (form: string, type: Entry['type'], a: { meaning_zh: string; examples?: string[] }) => {
    const f = clean(form)
    if (f) list.push({ form: f, type, meaning: a.meaning_zh, examples: a.examples ?? [] })
  }
  for (const p of t.prefixes) for (const f of [p.form, ...(p.variants ?? [])]) add(f, 'prefix', p)
  for (const s of t.suffixes) for (const f of [s.form, ...(s.variants ?? [])]) add(f, 'suffix', s)
  // The root table also lists some affixes (trans, tion). As roots they score
  // lower, so the prefix/suffix reading wins a tie.
  const affix = new Set(list.map((e) => e.form))
  for (const r of t.roots) for (const f of r.forms) {
    add(f, 'root', r)
    if (affix.has(clean(f))) list[list.length - 1].weak = true
  }
  return list
}

const ZONE = { prefix: 0, root: 1, suffix: 2 } as const

export function split(word: string, index: Entry[]): Piece[] {
  const w = clean(word)
  const n = w.length
  if (!n) return []
  type Best = { score: number; segs: Piece[] }
  // best[i][zone]: best split of w[0..i) ending in prefix(0) / root(1) / suffix(2) zone
  const best: (Best | null)[][] = Array.from({ length: n + 1 }, () => [null, null, null])
  best[0][0] = { score: 0, segs: [] }
  for (let i = 0; i < n; i++) {
    for (let zone = 0; zone < 3; zone++) {
      const b = best[i][zone]
      if (!b) continue
      const go = (j: number, z: number, seg: Piece, gain: number) => {
        const s = b.score + gain
        const o = best[j][z]
        if (!o || s > o.score) best[j][z] = { score: s, segs: [...b.segs, seg] }
      }
      for (const e of index) {
        if (!w.startsWith(e.form, i)) continue
        const z = ZONE[e.type]
        if (z < zone) continue
        const L = e.form.length
        if (e.type === 'prefix' && i + L >= n) continue
        if (e.type === 'suffix' && i === 0) continue
        // Short roots match by accident ("a", "it"), so they earn little.
        const rootBonus = e.type === 'root' ? (e.weak ? -0.5 : L >= 3 ? 3 : -1) : 0
        // 例字是查證過的：這個字列在哪個零件底下，就用那個零件（也分得開 sol 單獨／太陽）
        const listed = e.examples.includes(w) ? 6 : 0
        const gain = L * 2 - 1.5 + rootBonus - (L === 1 && e.type !== 'suffix' ? 2 : 0) + listed
        go(i + L, z, { part: e.form, type: e.type, meaning: e.meaning, examples: e.examples }, gain)
      }
      const vowel = /[aeiouy]/.test(w[i])
      go(i + 1, zone, { part: w[i], type: 'link', meaning: '', examples: [] }, vowel ? -1 : -3)
    }
  }
  const end = best[n].filter((x): x is Best => !!x).sort((a, b) => b.score - a.score)[0]
  // merge neighbouring link letters into one piece
  const out: Piece[] = []
  for (const s of end.segs) {
    const last = out[out.length - 1]
    if (s.type === 'link' && last?.type === 'link') last.part += s.part
    else out.push({ ...s })
  }
  return out
}

let cached: Promise<Entry[]> | null = null

/** Load the tables on first use; they are ~190 KB and only 查單字 needs them. */
export function loadIndex(): Promise<Entry[]> {
  cached ??= Promise.all([import('./affixes.json'), import('./roots.json')]).then(([a, r]) =>
    buildIndex({ prefixes: a.default.prefixes, suffixes: a.default.suffixes, roots: r.default }),
  )
  return cached
}
