/**
 * 把字根、字首、字尾每個例字的中文意思寫進資料（examples_zh，和 examples 同順序）。
 * 圖鑑展開時直接顯示，不用等字典檔下載；手機上字典是用到才從網站抓的。
 *
 * 改過 src/features/lookup/roots.json、affixes.json 的例字，或重建字典之後跑一次：
 *   node tools/bake-root-examples.mjs
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const LOOKUP = join(ROOT, 'src/features/lookup')
const version = JSON.parse(readFileSync(join(LOOKUP, 'dict-version.json'), 'utf8')).version
const dictDir = join(ROOT, 'public/dict', version)

const dict = {}
for (const f of readdirSync(dictDir)) Object.assign(dict, JSON.parse(readFileSync(join(dictDir, f), 'utf8')))

// 和 src/features/lookup/dict.ts 的 shortMeaning 同一個規則，只取第一個意思
// 字典裡的意思不對或太偏的字
const FIXED = {
  download: '下載', internet: '網際網路', higher: '較高的', greater: '較大的',
  highest: '最高的', lowest: '最低的', greatest: '最大的',
}

function meaning(word) {
  if (FIXED[word]) return FIXED[word]
  const entry = dict[word]
  if (!entry) return ''
  const lines = entry[1].split('\n')
  // 只有 [計] 這類領域義的字（encrypt、morph），拿掉標記照用
  const line = lines.find((l) => !l.startsWith('[')) ?? lines[0].replace(/^\[.+?\]\s*/, '')
  return line.replace(/^[a-z]+\.\s*/, '')
}

let missing = 0
function bake(rows) {
  for (const r of rows) {
    r.examples_zh = (r.examples ?? []).map((w) => {
      const zh = meaning(w)
      if (!zh) missing++
      return zh
    })
  }
}

const rootsPath = join(LOOKUP, 'roots.json')
const affixesPath = join(LOOKUP, 'affixes.json')
const roots = JSON.parse(readFileSync(rootsPath, 'utf8'))
const affixes = JSON.parse(readFileSync(affixesPath, 'utf8'))
bake(roots)
bake(affixes.prefixes)
bake(affixes.suffixes)
writeFileSync(rootsPath, JSON.stringify(roots, null, 1) + '\n')
writeFileSync(affixesPath, JSON.stringify(affixes, null, 1) + '\n')
console.log(`roots ${roots.length}, prefixes ${affixes.prefixes.length}, suffixes ${affixes.suffixes.length}; 例字查不到中文：${missing}`)
