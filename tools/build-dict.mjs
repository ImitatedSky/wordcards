/**
 * Build the offline English→Chinese dictionary used by 查單字 from ECDICT
 * (https://github.com/skywind3000/ECDICT, MIT). ECDICT is 66 MB and in
 * Simplified Chinese, so this keeps the common words only and converts to
 * Traditional (Taiwan) with opencc-js.
 *
 * Output: public/dict/<hash>/<a-z>.json, one object per first letter:
 *   { "<word>": [phonetic, translation, exchange, tag, rank] }
 * rank is the word's frequency rank (lower = more common, 0 = unranked), for
 * ordering search suggestions.
 * and src/features/lookup/dict-version.json naming <hash>, which the app imports.
 * Android leaves dict/ out of the APK and fetches each file from the site
 * (remote_assets.json), like the fonts. The app caches those files forever,
 * so a rebuild with different content must land in a new folder.
 *
 * The CSV is not in the repo. Download it, then run:
 *   node tools/build-dict.mjs path/to/ecdict.csv
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { createHash } from 'node:crypto'
import * as OpenCC from 'opencc-js'

// BNC/COCA frequency rank cut-off: about the 40k most common words
const MAX_RANK = 40000

const ROOT = resolve(import.meta.dirname, '..')
const OUT = join(ROOT, 'public/dict')
const src = process.argv[2]
if (!src) throw new Error('usage: node tools/build-dict.mjs path/to/ecdict.csv')

// ECDICT rows are one line each (newlines inside fields are written as \n)
function parseLine(line) {
  const out = []
  let cur = '', q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++ }
      else if (c === '"') q = false
      else cur += c
    } else if (c === '"') q = true
    else if (c === ',') { out.push(cur); cur = '' }
    else cur += c
  }
  out.push(cur)
  return out
}

const toTw = OpenCC.Converter({ from: 'cn', to: 'twp' })
const lines = readFileSync(src, 'utf8').split(/\r?\n/)
const head = parseLine(lines[0])
const col = Object.fromEntries(head.map((h, i) => [h, i]))

const shards = {}
let kept = 0
for (const line of lines.slice(1)) {
  if (!line) continue
  const r = parseLine(line)
  const word = r[col.word]
  if (!/^[a-z][a-z'-]*$/.test(word)) continue // lowercase single words only
  const bnc = Number(r[col.bnc]) || 0
  const frq = Number(r[col.frq]) || 0
  const tag = r[col.tag]
  const common = (bnc > 0 && bnc <= MAX_RANK) || (frq > 0 && frq <= MAX_RANK) || tag
  if (!common || !r[col.translation]) continue
  // drop the 「[網絡]」 web-sourced line; keep at most 4 senses
  const tr = r[col.translation].split('\\n').filter((s) => !s.startsWith('[网络]')).slice(0, 4).join('\n')
  if (!tr) continue
  const ranks = [bnc, frq].filter((n) => n > 0)
  const rank = ranks.length ? Math.min(...ranks) : 0
  ;(shards[word[0]] ??= {})[word] = [r[col.phonetic], toTw(tr), r[col.exchange], tag, rank]
  kept++
}

const files = Object.entries(shards).sort().map(([letter, words]) => [`${letter}.json`, JSON.stringify(words)])
const version = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 12)
rmSync(OUT, { recursive: true, force: true })
mkdirSync(join(OUT, version), { recursive: true })
for (const [name, text] of files) writeFileSync(join(OUT, version, name), text)
writeFileSync(join(ROOT, 'src/features/lookup/dict-version.json'), JSON.stringify({ version }) + '\n')
console.log(`dict ${version}: ${kept} words in ${files.length} files`)
