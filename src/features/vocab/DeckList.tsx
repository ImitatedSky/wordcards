import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import type { Deck } from '@/types/deck'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ImportDeck } from './ImportDeck'
import { useDecks } from './hooks'

export function DeckList() {
  const { decks, loading, createDeck, deleteDeck, refresh } = useDecks()
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Deck | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleDelete() {
    if (!pendingDelete) return
    setBusy(true)
    try {
      await deleteDeck(pendingDelete.id)
      setPendingDelete(null)
    } finally {
      setBusy(false)
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    await createDeck({ name: name.trim() })
    setName('')
    setShowForm(false)
  }

  if (loading) {
    return <div className="h-28 animate-pulse rounded-xl bg-secondary" aria-label="載入中" />
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">單字牌組</h1>
        <div className="flex gap-2">
          <ImportDeck decks={decks} onImported={refresh} />
          <Button type="button" className="h-11" onClick={() => setShowForm(true)}>
            <Plus data-icon="inline-start" aria-hidden="true" />
            新增牌組
          </Button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="flex gap-2">
          <Input
            aria-label="牌組名稱"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="牌組名稱"
            autoFocus
          />
          <Button type="submit" className="h-11">
            建立
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            onClick={() => {
              setShowForm(false)
              setName('')
            }}
          >
            取消
          </Button>
        </form>
      )}

      {decks.length === 0 ? (
        <p className="text-muted-foreground">尚無牌組</p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
          {decks.map((d) => {
            const lastReviewed = d.cards.reduce<number | null>((acc, c) => {
              if (c.stats.lastReviewedAt == null) return acc
              return acc == null || c.stats.lastReviewedAt > acc ? c.stats.lastReviewedAt : acc
            }, null)
            return (
              <li key={d.id} className="flex items-center">
                <Link
                  to={`/vocab/${d.id}`}
                  className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-3 py-2 pl-4 pr-2 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{d.name}</div>
                    {lastReviewed && (
                      <div className="text-sm text-muted-foreground">
                        最近練習 {new Date(lastReviewed).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{d.cards.length}</span>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={`刪除牌組 ${d.name}`}
                  onClick={() => setPendingDelete(d)}
                  className="mr-1 size-11 shrink-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            )
          })}
        </ul>
      )}

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setPendingDelete(null)}
        >
          <div
            role="dialog"
            aria-label="刪除牌組確認"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl bg-popover p-5 text-popover-foreground"
          >
            <h2 className="font-bold">刪除牌組「{pendingDelete.name}」？</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              將刪除 {pendingDelete.cards.length} 張單字卡與其練習統計，無法復原。
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                className="h-11"
                disabled={busy}
                onClick={() => setPendingDelete(null)}
              >
                取消
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="h-11"
                disabled={busy}
                onClick={() => void handleDelete()}
              >
                <Trash2 data-icon="inline-start" aria-hidden="true" />
                刪除
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
