import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Tab = 'roots' | 'prefixes' | 'suffixes'
type Row = {
  forms: string[]
  zh: string
  en: string
  origin: string
  image: string
  explain: string
  /** [單字, 中文]；中文在產生資料時就寫進去了（tools/bake-root-examples.mjs），不用等字典下載 */
  examples: [string, string][]
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'roots', label: '字根' },
  { key: 'prefixes', label: '字首' },
  { key: 'suffixes', label: '字尾' },
]
const PAGE = 60

type Common = {
  meaning_zh: string
  meaning_en?: string
  origin?: string
  image_zh?: string
  explain_zh?: string
  examples?: string[]
  examples_zh?: string[]
}
type Affix = Common & { form: string; variants?: string[] }
type Root = Common & { forms: string[] }

function toRow(forms: string[], x: Common): Row {
  return {
    forms,
    zh: x.meaning_zh,
    en: x.meaning_en ?? '',
    origin: x.origin ?? '',
    image: x.image_zh ?? '',
    explain: x.explain_zh ?? '',
    examples: (x.examples ?? []).map((w, i) => [w, x.examples_zh?.[i] ?? '']),
  }
}

const affixRow = (a: Affix) => toRow([a.form, ...(a.variants ?? [])], a)

// 資料約 190 KB，進到圖鑑才載入
async function loadRows(): Promise<Record<Tab, Row[]>> {
  const [a, r] = await Promise.all([import('./affixes.json'), import('./roots.json')])
  return {
    roots: (r.default as Root[]).map((x) => toRow(x.forms, x)),
    prefixes: (a.default.prefixes as Affix[]).map(affixRow),
    suffixes: (a.default.suffixes as Affix[]).map(affixRow),
  }
}

/** 字根、字首、字尾的圖鑑。分頁和篩選字放在網址（tab、f），從單字的色塊可以直接連到某一筆。 */
export function RootsCatalog() {
  const [params, setParams] = useSearchParams()
  const tab = (TABS.find((t) => t.key === params.get('tab')) ?? TABS[0]).key
  const filter = params.get('f') ?? ''
  const [rows, setRows] = useState<Record<Tab, Row[]> | null>(null)
  const [shown, setShown] = useState(PAGE)
  // null＝還沒點過；''＝全部收起
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    void loadRows().then((r) => live && setRows(r))
    return () => {
      live = false
    }
  }, [])

  // 保留網址上其他參數；replace 才不會每打一個字就多一筆上一頁
  const update = (next: { tab?: Tab; f?: string }) => {
    const p = new URLSearchParams(params)
    p.set('tab', next.tab ?? tab)
    const f = next.f ?? filter
    if (f) p.set('f', f)
    else p.delete('f')
    setParams(p, { replace: true })
    setShown(PAGE)
  }

  const f = filter.trim().toLowerCase()
  const all = rows?.[tab] ?? []
  // 拼法完全相同的排最前面，從色塊連進來時第一筆就是它
  const list = f
    ? all
        .filter((r) => r.forms.some((x) => x.toLowerCase().includes(f)) || r.zh.includes(f) || r.en.toLowerCase().includes(f))
        .sort((a, b) => Number(b.forms.includes(f)) - Number(a.forms.includes(f)))
    : all

  return (
    <section aria-label="字根字首字尾" className="space-y-3">
      <div role="radiogroup" aria-label="類別" className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="radio"
            aria-checked={t.key === tab}
            onClick={() => update({ tab: t.key })}
            className={cn(
              'h-11 rounded-lg text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
              t.key === tab ? 'bg-primary font-bold text-primary-foreground' : 'hover:bg-accent',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          aria-label="篩選字根"
          value={filter}
          onChange={(e) => update({ f: e.target.value })}
          placeholder="拼法或中文"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="h-11 w-full rounded-lg border border-input bg-card pl-12 pr-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {rows && list.length === 0 && <p className="text-muted-foreground">找不到</p>}

      <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
        {list.slice(0, shown).map((r) => {
          const id = `${tab}-${r.forms.join('-')}-${r.zh}`
          // 從單字色塊連進來時，拼法完全相同的那一筆直接展開
          const open = openId === id || (openId === null && f !== '' && r.forms.includes(f))
          return (
            <li key={id}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenId(open ? '' : id)}
                className="flex min-h-14 w-full flex-wrap items-baseline gap-x-3 px-4 py-3 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className="text-lg font-bold">{r.forms.join(' / ')}</span>
                <span>{r.zh}</span>
              </button>
              {open && <RowDetail row={r} />}
            </li>
          )
        })}
      </ul>

      {list.length > shown && (
        <Button type="button" variant="outline" className="h-11 w-full" onClick={() => setShown(shown + PAGE)}>
          顯示更多
        </Button>
      )}
    </section>
  )
}

/** 展開後的說明：怎麼組出意思、英文原意、來源、聯想畫面，以及每個例字的中文意思。 */
function RowDetail({ row }: { row: Row }) {
  return (
    <dl className="space-y-2 px-4 pb-4 text-sm">
      {row.explain && <Field label="組字">{row.explain}</Field>}
      {row.en && <Field label="原意">{row.en}</Field>}
      {row.origin && <Field label="來源">{row.origin}</Field>}
      {row.image && <Field label="聯想">{row.image}</Field>}
      {row.examples.length > 0 && (
        <Field label="例字">
          <ul className="overflow-hidden rounded-lg bg-background">
            {row.examples.map(([w, zh]) => (
              <li key={w}>
                <Link
                  to={`/lookup?q=${encodeURIComponent(w)}`}
                  className="flex min-h-11 items-baseline gap-3 px-3 py-2 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <span className="font-medium">{w}</span>
                  <span className="truncate text-muted-foreground">{zh}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Field>
      )}
    </dl>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[3rem_minmax(0,1fr)] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
