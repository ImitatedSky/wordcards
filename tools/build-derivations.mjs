/**
 * 產生 src/features/lookup/derived.json：衍生字 → [原本的字, 字首或字尾, 'p' | 's']，
 * 例如 teacher → ["teach", "er", "s"]。查單字拆字時用，字根表拆不乾淨的字靠它。
 *
 * 來源是 MorphyNet 的英文衍生表（取自 Wiktionary，CC BY-SA 3.0）：
 *   https://github.com/kbatsuren/MorphyNet  eng/eng.derivational.v1.tsv
 * 只留兩個字都在內建字典、而且字首字尾在我們表裡的。重建字典或改字首字尾表之後跑一次：
 *   node tools/build-derivations.mjs path/to/eng.derivational.v1.tsv
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const LOOKUP = join(ROOT, 'src/features/lookup')
const version = JSON.parse(readFileSync(join(LOOKUP, 'dict-version.json'), 'utf8')).version
const dictDir = join(ROOT, 'public/dict', version)
const dict = {}
for (const f of readdirSync(dictDir)) Object.assign(dict, JSON.parse(readFileSync(join(dictDir, f), 'utf8')))

const affixes = JSON.parse(readFileSync(join(LOOKUP, 'affixes.json'), 'utf8'))
const forms = (list) => new Set(list.flatMap((a) => [a.form, ...(a.variants ?? [])]))
const known = { prefix: forms(affixes.prefixes), suffix: forms(affixes.suffixes) }

const out = {}
for (const line of readFileSync(process.argv[2], 'utf8').split('\n')) {
  const [base, word, , , affix, kind] = line.trim().split('\t')
  if (!known[kind]?.has(affix) || !dict[base] || !dict[word] || out[word]) continue
  // 拼法要看得到這個字首字尾，拆出來的色塊才對得上
  if (kind === 'prefix' ? !word.startsWith(affix) : !word.endsWith(affix)) continue
  if (word.length - affix.length < 2) continue
  // 原本的字比衍生字冷門很多的，是字源上的關係（happy 來自 hap），對猜意思沒幫助
  if (!dict[base][4] || dict[base][4] > (dict[word][4] || Infinity) * 10) continue
  out[word] = [base, affix, kind[0]]
}
// 互相指來指去的（variance ↔ variant）查字時會繞不出來，整組拿掉
for (const word of Object.keys(out)) {
  const seen = new Set([word])
  for (let x = out[word]?.[0]; out[x]; x = out[x][0]) {
    if (seen.has(x)) {
      for (const w of seen) delete out[w]
      break
    }
    seen.add(x)
  }
}
writeFileSync(join(LOOKUP, 'derived.json'), JSON.stringify(out) + '\n')
console.log(`${Object.keys(out).length} 個衍生字`)
