// 驗證 data/grammar-course/lessons/*.json，合併成 src/features/grammar/course/course.json
// 用法：node tools/build-grammar-course.mjs            全部驗證並輸出
//       node tools/build-grammar-course.mjs --check 09  只驗證指定的課，不輸出
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = join(root, 'data/grammar-course/lessons')
const outFile = join(root, 'src/features/grammar/course/course.json')

export const UNITS = [
  { id: 'A', title: '基礎 句子骨架' },
  { id: 'B', title: '基礎 詞性' },
  { id: 'C', title: '基礎 動詞' },
  { id: 'D', title: '基礎 連接' },
  { id: 'E', title: '基礎 子句' },
  { id: 'F', title: '基礎 其他常考' },
  { id: 'G', title: '多益必考' },
  { id: 'H', title: '高中句型' },
]

const POOLS = ['learn', 'review']
const PER_POOL = 8
const FIB_PER_POOL = 2

// 一課的所有問題，回傳錯誤訊息陣列
export function validateLesson(lesson) {
  const errors = []
  const err = (msg) => errors.push(`${lesson.id ?? '?'} ${msg}`)
  const text = (v, max) => typeof v === 'string' && v.trim() !== '' && v.length <= max

  if (!/^\d\d$/.test(lesson.id ?? '')) err('id 要是兩位數字')
  if (!UNITS.some((u) => u.id === lesson.unit)) err('unit 不在 A–H')
  if (!text(lesson.title, 40)) err('title 空白或超過 40 字')
  if (!text(lesson.rule, 30)) err('rule 空白或超過 30 字')
  if (!Array.isArray(lesson.steps) || lesson.steps.length < 1 || lesson.steps.length > 3) {
    err('steps 要 1–3 步')
  } else if (!lesson.steps.every((s) => text(s, 28))) err('steps 每步最多 28 字')
  if (!text(lesson.good, 80) || !text(lesson.bad, 80)) err('good / bad 要各一句')

  // 快速解題：看到什麼 → 選什麼，每個 cue 附例句，答案用 [ ] 標出
  const quick = Array.isArray(lesson.quick) ? lesson.quick : []
  if (quick.length < 3) err(`quick 至少 3 個，現在 ${quick.length}`)
  const exSeen = new Set()
  quick.forEach((c, i) => {
    const at = `quick[${i}]`
    if (!text(c.see, 24) || !text(c.pick, 24)) err(`${at} see / pick 空白或超過 24 字`)
    const ex = Array.isArray(c.ex) ? c.ex : []
    if (ex.length < 4) err(`${at} 例句至少 4 句，現在 ${ex.length}`)
    for (const e of ex) {
      if (typeof e !== 'string' || !/^[^[\]]*\[[^[\]]+\][^[\]]*$/.test(e)) err(`${at} 例句要恰好一組 [ ]：${e}`)
      else if (e.split(/\s+/).length > 16) err(`${at} 例句超過 16 個字：${e}`)
      if (exSeen.has(e)) err(`${at} 例句重複：${e}`)
      exSeen.add(e)
    }
  })

  const questions = Array.isArray(lesson.questions) ? lesson.questions : []
  const ids = new Set()
  const prompts = new Set()
  for (const pool of POOLS) {
    const inPool = questions.filter((q) => q.pool === pool)
    if (inPool.length !== PER_POOL) err(`${pool} 要 ${PER_POOL} 題，現在 ${inPool.length}`)
    const fib = inPool.filter((q) => q.type === 'fill_in_blank').length
    if (fib !== FIB_PER_POOL) err(`${pool} 要 ${FIB_PER_POOL} 題填空，現在 ${fib}`)
    // 正解位置四格都要出現，不然背位置就能過
    const used = new Set(inPool.filter((q) => q.type === 'multiple_choice').map((q) => q.correctIndex))
    if (used.size < 4) err(`${pool} 的正解位置沒有 A–D 都出現`)
  }
  for (const q of questions) {
    const at = `${q.id ?? '?'}`
    if (!/^[lr][1-8]$/.test(q.id ?? '') || ids.has(q.id)) err(`${at} id 要是 l1–l8 / r1–r8 且不重複`)
    ids.add(q.id)
    if ((q.id?.[0] === 'l') !== (q.pool === 'learn')) err(`${at} id 和 pool 對不上`)
    if (typeof q.prompt !== 'string' || q.prompt.split('___').length !== 2) err(`${at} 題幹要恰好一個 ___`)
    if (prompts.has(q.prompt)) err(`${at} 題幹重複`)
    prompts.add(q.prompt)
    if (!text(q.explanation, 120)) err(`${at} explanation 空白或超過 120 字`)
    if (q.type === 'multiple_choice') {
      const o = q.options
      if (!Array.isArray(o) || o.length !== 4 || new Set(o).size !== 4) err(`${at} 要 4 個不重複選項`)
      else if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) err(`${at} correctIndex 要 0–3`)
    } else if (q.type === 'fill_in_blank') {
      if (!Array.isArray(q.answers) || q.answers.length < 1 || !q.answers.every((a) => text(a, 40))) err(`${at} answers 至少一個`)
      if (!/\(.+\)\s*$/.test(q.prompt ?? '')) err(`${at} 填空題句尾要有 (提示字)`)
    } else err(`${at} type 不對`)
  }
  return errors
}

// 題幹和選項裡不在國高中常用字範圍的字，只提醒不擋
function hardWords(lessons) {
  const version = JSON.parse(readFileSync(join(root, 'src/features/lookup/dict-version.json'), 'utf8')).version
  const easy = new Set()
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    const shard = JSON.parse(readFileSync(join(root, 'public/dict', version, `${letter}.json`), 'utf8'))
    for (const [word, [, , exchange, tag]] of Object.entries(shard)) {
      if (!/\b(zk|gk|cet4)\b/.test(tag ?? '')) continue
      easy.add(word)
      for (const part of (exchange ?? '').split('/')) easy.add(part.split(':')[1])
    }
  }
  // 內建單字庫（含多益 1000）的字也算常用，多益的課才寫得出 client、invoice 這種辦公室句子
  const libDir = join(root, 'public/default-library')
  for (const f of readdirSync(libDir).filter((f) => f !== 'manifest.json')) {
    for (const c of JSON.parse(readFileSync(join(libDir, f), 'utf8')).data.cards) {
      easy.add(c.front.replace(/\s*[（(].*$/, '').toLowerCase())
    }
  }
  const out = []
  for (const lesson of lessons) {
    const words = new Set()
    const texts = [
      ...lesson.questions.map((q) => [q.prompt, ...(q.options ?? []), ...(q.answers ?? [])].join(' ')),
      ...(lesson.quick ?? []).flatMap((c) => c.ex ?? []),
    ]
    for (const all of texts) {
      // 縮寫（don't、isn't）整個跳過，不然會被拆成 don、isn 兩個生字
      for (const w of all.replace(/\w+['’]\w+/g, '').match(/[A-Za-z]+/g) ?? []) {
        if (w.length > 2 && !easy.has(w.toLowerCase()) && !/^[A-Z]/.test(w)) words.add(w)
      }
    }
    if (words.size) out.push(`${lesson.id} 偏難的字：${[...words].join(', ')}`)
  }
  return out
}

function main() {
  const checkAt = process.argv.indexOf('--check')
  const only = checkAt > -1 ? process.argv.slice(checkAt + 1) : null
  const files = readdirSync(srcDir).filter((f) => f.endsWith('.json')).sort()
  const lessons = files
    .map((f) => JSON.parse(readFileSync(join(srcDir, f), 'utf8')))
    .filter((l) => !only || only.includes(l.id))

  const errors = lessons.flatMap(validateLesson)
  const seen = new Set()
  for (const l of lessons) {
    if (seen.has(l.id)) errors.push(`${l.id} 課號重複`)
    seen.add(l.id)
  }
  for (const line of hardWords(lessons)) console.log('提醒', line)
  for (const line of errors) console.log('錯誤', line)
  console.log(`${lessons.length} 課，${errors.length} 個錯誤`)
  if (errors.length) process.exit(1)
  if (only) return

  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, JSON.stringify({ units: UNITS, lessons }) + '\n')
  console.log(`已寫入 ${outFile}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
