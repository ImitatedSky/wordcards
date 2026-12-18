import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Plus, Volume2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useStorage } from '@/storage/useStorage'
import { useDecks } from '@/features/vocab/hooks'
import { newCard } from '@/features/vocab/factories'
import { headwordOf } from '@/utils/headword'
import { canSpeak, speakWord } from '@/utils/speech'
import { cardFields, lookupAll, type LookupResult } from './fill'
import type { Piece } from './morph'
import { WordSearch } from './WordSearch'
import { RootsCatalog } from './RootsCatalog'

const PIECE_STYLE = {
  prefix: 'bg-chart-1 text-chart-foreground',
  root: 'bg-chart-2 text-chart-foreground',
  suffix: 'bg-chart-3 text-chart-foreground',
  link: 'bg-secondary text-muted-foreground',
} as const

const LAST_DECK_KEY = 'lookup.lastDeck'

export function LookupPanel() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const go = (w: string) => {
    const word = w.trim().toLowerCase()
    if (word) setParams({ q: word })
  }

  return (
    <div className="space-y-5">
      <WordSearch key={`search-${q}`} initial={q} autoFocus={!q} onGo={go} />
      {q ? <WordView key={`word-${q}`} q={q} onGo={go} /> : (
        // 兩個搜尋框疊在一起會分不清，用標題把圖鑑隔開
        <div className="space-y-3 pt-2">
          <h2 className="text-xl font-bold">字根字首字尾</h2>
          <RootsCatalog />
        </div>
      )}
    </div>
  )
}

const PIECE_TAB = { prefix: 'prefixes', root: 'roots', suffix: 'suffixes' } as const

/** 字首、字根、字尾的色塊點了開圖鑑裡的那一筆；連接字母沒有東西可看，只是色塊。 */
function PieceBlock({ piece: p }: { piece: Piece }) {
  const className = cn('flex min-h-11 flex-col rounded-xl px-3 py-2', PIECE_STYLE[p.type])
  const body = (
    <>
      <span className="text-2xl font-bold leading-tight">{p.part}</span>
      <span className="text-sm">{p.meaning || ' '}</span>
    </>
  )
  if (p.type === 'link') return <div className={className}>{body}</div>
  return (
    <Link
      to={`/lookup/roots?tab=${PIECE_TAB[p.type]}&f=${p.part}`}
      className={cn(className, 'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background')}
    >
      {body}
    </Link>
  )
}

/** Keyed by the word, so each lookup starts with fresh state. */
function WordView({ q, onGo: go }: { q: string; onGo: (w: string) => void }) {
  const storage = useStorage()
  const { decks, refresh } = useDecks()
  const [result, setResult] = useState<LookupResult | null>(null)
  const [error, setError] = useState('')
  const [deckId, setDeckId] = useState(() => {
    try {
      return localStorage.getItem(LAST_DECK_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [added, setAdded] = useState('')

  useEffect(() => {
    let live = true
    lookupAll(q)
      .then((r) => live && setResult(r))
      .catch(() => live && setError('字典還沒下載好，連上網路後再查一次。'))
    return () => {
      live = false
    }
  }, [q])

  const word = result?.entry?.word ?? q
  const inDecks = decks.filter((d) => d.cards.some((c) => headwordOf(c).toLowerCase() === word))
  const example = decks.flatMap((d) => d.cards).find((c) => headwordOf(c).toLowerCase() === word && c.example)?.example
  const family = [...new Set(result?.pieces.filter((p) => p.type === 'root').flatMap((p) => p.examples) ?? [])]
    .filter((w) => w !== word)
    .slice(0, 10)
  // 沒選過就先用自己建的牌組，內建字庫（id 開頭 default-）排後面
  const target = decks.find((d) => d.id === deckId) ?? decks.find((d) => !d.id.startsWith('default-')) ?? decks[0]

  async function add() {
    if (!result || !target) return
    const deck = await storage.getDeck(target.id)
    if (!deck) return
    const card = newCard({ front: word, ...cardFields(result), example })
    await storage.saveDeck({ ...deck, cards: [...deck.cards, card], updatedAt: Date.now() })
    try {
      localStorage.setItem(LAST_DECK_KEY, deck.id)
    } catch {
      /* private mode: just forget the choice */
    }
    setAdded(deck.name)
    await refresh()
  }

  return (
    <>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {!result && !error && <p className="text-sm text-muted-foreground">查詢中…</p>}

      {result && (
        <article className="space-y-5">
          <header className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-3xl font-bold">{word}</h1>
              {result.entry?.phonetic && <span className="text-muted-foreground">/{result.entry.phonetic}/</span>}
              {canSpeak() && (
                <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="發音" onClick={() => speakWord(word)}>
                  <Volume2 className="size-5" aria-hidden="true" />
                </Button>
              )}
            </div>
            {result.entry?.tags.length ? (
              <div className="flex flex-wrap gap-1.5">
                {result.entry.tags.map((t) => (
                  <span key={t} className="rounded-md bg-secondary px-2 py-0.5 text-sm">
                    {t}
                  </span>
                ))}
              </div>
            ) : null}
          </header>

          {result.entry ? (
            <p className="whitespace-pre-line text-lg">{result.entry.translation}</p>
          ) : (
            <p className="text-muted-foreground">字典裡沒有這個字，下面是字根拆解。</p>
          )}

          <section aria-label="字根拆解" className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {result.pieces.map((p, i) => (
                <PieceBlock key={i} piece={p} />
              ))}
            </div>
          </section>

          {result.entry?.forms.length ? (
            <p className="text-sm text-muted-foreground">{result.entry.forms.join('　')}</p>
          ) : null}
          {example && <p>{example}</p>}

          {family.length > 0 && (
            <section aria-label="同根字" className="space-y-2">
              <h2 className="text-sm font-medium text-muted-foreground">同根字</h2>
              <div className="flex flex-wrap gap-2">
                {family.map((w) => (
                  <Button key={w} type="button" variant="secondary" className="h-11 text-base" onClick={() => go(w)}>
                    {w}
                  </Button>
                ))}
              </div>
            </section>
          )}

          <section aria-label="加入牌組" className="space-y-2">
            {inDecks.length > 0 && (
              <p className="text-sm text-muted-foreground">已在：{inDecks.map((d) => d.name).join('、')}</p>
            )}
            {decks.length === 0 ? (
              <p className="text-sm text-muted-foreground">先到單字頁建立一副牌組，就能把查到的字加進去。</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="加入哪副牌組"
                  value={target?.id}
                  onChange={(e) => setDeckId(e.target.value)}
                  className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <Button type="button" className="h-11" onClick={add} disabled={!!added}>
                  {added ? <Check className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                  {added ? `已加入 ${added}` : '加入'}
                </Button>
              </div>
            )}
          </section>
        </article>
      )}
    </>
  )
}
