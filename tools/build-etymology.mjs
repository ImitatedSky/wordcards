/**
 * 產生 src/features/lookup/etymology.json：字源上真的來自的字根拼法 → 這些單字，例如 "port": "export transport …"。
 * 鍵是空字串的那組是字源查得到、但沒有字根對得上的字。
 * 查單字拆字時用：字根表只是拼法對上（absent 的 sent、cover 的 ver）不算，字源裡要真的有那個拉丁／希臘字。
 *
 * 來源是 etymology-db（從 Wiktionary 的字源段落整理，資料以 CC BY-SA 授權）：
 *   https://github.com/droher/etymology-db  releases/2023-12/etymology.csv.gz
 * 重建字典或改字根表之後跑一次：
 *   node tools/build-etymology.mjs path/to/etymology.csv.gz
 */
import { createReadStream, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createGunzip } from 'node:zlib'
import { createInterface } from 'node:readline'
import { resolve, join } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const LOOKUP = join(ROOT, 'src/features/lookup')
const version = JSON.parse(readFileSync(join(LOOKUP, 'dict-version.json'), 'utf8')).version
const dictDir = join(ROOT, 'public/dict', version)
const dict = {}
for (const f of readdirSync(dictDir)) Object.assign(dict, JSON.parse(readFileSync(join(dictDir, f), 'utf8')))
const roots = JSON.parse(readFileSync(join(LOOKUP, 'roots.json'), 'utf8'))

// 希臘字母轉拉丁字母，去掉長音和重音；h、c/k 的寫法各家不同（arkhē、archē、hypnos/ὕπνος），一律拿掉 h、c 當 k
const GREEK = { α: 'a', β: 'b', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'e', θ: 't', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'p', χ: 'k', ψ: 'ps', ω: 'o' }
function canon(s) {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[α-ω]/g, (c) => GREEK[c] ?? c)
    .replace(/[^a-z]/g, '')
    .replace(/h/g, '')
    .replace(/c/g, 'k')
    .replace(/j/g, 'i')
}

// 字根表寫的是不定詞（ducere、sequi、graphein），Wiktionary 的詞條是第一人稱（dūcō、sequor、graphō）
function sourceKeys(origin) {
  const word = origin.split(' ').find((t) => /^\p{Ll}/u.test(t))
  if (!word) return []
  const s = canon(word)
  const keys = [s]
  const verb = s.match(/^(.+?)(are|ere|ire|ein)$/)
  if (verb) keys.push(...['o', 'eo', 'io'].map((e) => verb[1] + e))
  const deponent = s.match(/^(.+?)(ari|eri|iri|i)$/)
  if (deponent) keys.push(...['or', 'eor', 'ior'].map((e) => deponent[1] + e))
  return keys
}
// 字根拼法加上拉丁文常見詞尾（vis → visus、miss → missio）也算，分詞和名詞常是字源鏈裡出現的那一個；
// 不接受「字首 + 拼法」：拉丁字本身也會碰巧含同樣字母（absens 含 sens，其實是 ab + esse）
const ENDINGS = ['', 'o', 'us', 'um', 'a', 'ia', 'io', 'or', 'os', 'on', 'e', 'is', 'es', 'ens', 'iens', 'ans', 'ilis', 'ibilis', 'abilis', 'ura', 'ivus', 'are', 'ere', 'ire']

// has_prefix／has_suffix 指向字首字尾本身（al、ab），跟字根無關又會連到同拼法的字，不追
const KEEP = new Set([
  'inherited_from', 'derived_from', 'borrowed_from', 'learned_borrowing_from', 'semi_learned_borrowing_from',
  'orthographic_borrowing_from', 'unadapted_borrowing_from', 'has_prefix_with_root',
  'has_suffix_with_root', 'has_confix', 'has_affix', 'compound_of', 'back-formation_from', 'etymologically_related_to',
])

function parse(line) {
  const out = []
  let cur = ''
  let q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === '"' && line[i + 1] === '"') (cur += '"'), i++
      else if (c === '"') q = false
      else cur += c
    } else if (c === '"') q = true
    else if (c === ',') out.push(cur), (cur = '')
    else cur += c
  }
  out.push(cur)
  return out
}

// 用「語言|正規化拼法」當節點：同一個字的詞條和被引用時長音寫法不一定一樣（transporto / trānsportō）
// 資料有四百多萬列，節點換成編號、只留英文會經過的語言，不然記憶體不夠
const ids = new Map()
const names = []
const edges = []
function id(lang, term) {
  // 英文只把字尾詞條 -phobia 併進 phobia；中間的連字號和 h 要留，不然 mini-mal（mini + mall）會變成 minimal、horn 變成 orn
  const k = lang + '|' + (lang === 'English' ? term.toLowerCase().replace(/^-|-$/g, '') : canon(term))
  let i = ids.get(k)
  if (i === undefined) ids.set(k, (i = names.length)), names.push(k), edges.push(null)
  return i
}
function add(from, to) {
  if (from !== to) (edges[from] ??= []).push(to)
}
const ANCESTRY = /English|French|Norman|Latin|Greek|Italian|Spanish|Occitan|Provençal|Frankish/
const hasData = new Set()
const groupType = new Map()
const related = [] // etymologically_related_to 要看在哪種群組裡才知道是字源還是「參見」
const lines = createInterface({ input: createReadStream(process.argv[2]).pipe(createGunzip()) })
let pending = ''
for await (const raw of lines) {
  const line = pending + raw
  if ((line.match(/"/g)?.length ?? 0) % 2) {
    pending = line + '\n'
    continue
  }
  pending = ''
  const [, lang, term, rel, , rlang, rterm, , group, parent] = parse(line)
  if (group) groupType.set(group, rel)
  if (lang === 'English' && dict[term] && rel !== 'cognate_of') hasData.add(term)
  if (!KEEP.has(rel) || !rterm || !ANCESTRY.test(lang) || !ANCESTRY.test(rlang) || /^-|-$/.test(rterm)) continue
  // 同語言的「參見」（cover 參見 recover）不是字源
  if (rel === 'etymologically_related_to') {
    if (rlang !== 'English') related.push(id(lang, term), id(rlang, rterm), parent, lang === 'English')
    continue
  }
  add(id(lang, term), id(rlang, rterm))
}
// 「相關」不一定是字源：英文詞條上寫的照信（recent 來自 recentis）；拉丁文詞條上的常是拿來比較的字
// （minimus 比較 parvus、male），只有拼法看得出關係的才追（ēvidēns 和 videō 都有 vid）
const term = (i) => names[i].split('|')[1]
for (let i = 0; i < related.length; i += 4) {
  const [from, to, parent, english] = related.slice(i, i + 4)
  if (parent && groupType.get(parent) === 'group_related_root') continue
  if (english || term(from).includes(term(to).slice(0, 3))) add(from, to)
}

// 拉丁動詞常被用不定詞引用（incurrere），詞條卻是第一人稱（incurro）：沒有字源資料的不定詞接到詞條上
for (const [k, i] of ids) {
  const m = !edges[i] && k.match(/^(.*Latin\|.+?)(are|ere|ire)$/)
  if (!m) continue
  for (const e of ['o', 'eo', 'io']) {
    const to = ids.get(m[1] + e)
    if (to !== undefined) add(i, to)
  }
}
const classical = (i) => /Latin|Greek/.test(names[i])
const formsOf = (r) => r.forms.map((f) => f.toLowerCase().replace(/[^a-z]/g, '')).filter(Boolean)
function confirms(r, ancestors) {
  const own = new Set(sourceKeys(r.origin))
  for (const [term, lang] of ancestors) {
    if (own.has(term)) return true
    if (/Latin|Greek/.test(lang) && formsOf(r).some((f) => f.length >= 3 && ENDINGS.some((e) => term === canon(f + e)))) return true
  }
  return false
}

const out = {}
let withData = 0
for (const word of Object.keys(dict)) {
  if (!/^[a-z]+$/.test(word)) continue
  if (!hasData.has(word)) continue
  const start = id('English', word)
  withData++
  const hit = roots.filter((r) => formsOf(r).some((f) => word.includes(f)))
  if (!hit.length) continue
  // 往上追幾代：英文 → 中古英文 → 古法文 → 拉丁文 → 拉丁文的字首 + 字根。
  // 到了拉丁／希臘文只再往上兩步，再遠會走到不相干的字（sum 的變化形 fio、minimus 的 parvus → malus）
  const seen = new Set([start])
  let frontier = [[start, 0]]
  for (let depth = 0; depth < 7 && frontier.length; depth++) {
    const next = []
    for (const [k, hops] of frontier)
      for (const to of edges[k] ?? []) {
        const h = classical(k) && classical(to) ? hops + 1 : hops
        if (h <= 2 && !seen.has(to)) seen.add(to), next.push([to, h])
      }
    frontier = next
  }
  const ancestors = [...seen].map((i) => names[i].split('|').reverse())
  const ok = hit.filter((r) => confirms(r, ancestors)).flatMap((r) => formsOf(r).filter((f) => word.includes(f)))
  out[word] = [...new Set(ok)].join(' ')
}
// 同樣結果的字放一起（"port": "export transport …"），檔案小一半
const grouped = {}
for (const [word, forms] of Object.entries(out)) grouped[forms] = grouped[forms] ? grouped[forms] + ' ' + word : word
writeFileSync(join(LOOKUP, 'etymology.json'), JSON.stringify(grouped) + '\n')
console.log(`${withData} 個字有字源資料，${Object.keys(out).length} 個寫進 etymology.json`)
