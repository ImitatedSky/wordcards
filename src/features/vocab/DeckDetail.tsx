import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutGrid, List, Play, Plus, Search } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { BackLink } from '@/components/common/BackLink'
import { WordCardDialog } from '@/components/common/WordCardDialog'
import { cn } from '@/lib/utils'
import { useDeck } from './hooks'
import { CardList } from './CardList'
import { CardGrid } from './CardGrid'
import { CardEditor, type CardEditorValues } from './CardEditor'

type Props = {
  deckId: string
}

// 一次只畫這麼多筆，牌組上千張時才不會卡
const PAGE_SIZE = 60

type EditorState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; cardId: string }

export function DeckDetail({ deckId }: Props) {
  const { deck, loading, addCard, updateCard, deleteCard, toggleBuiltInTag } = useDeck(deckId)
  const [editor, setEditor] = useState<EditorState>({ mode: 'closed' })
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [openCardId, setOpenCardId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE_SIZE)

  if (loading) return <p>載入中…</p>
  if (!deck) return <p>找不到牌組。</p>

  const practiceDisabled = deck.cards.length === 0
  const editingCard = editor.mode === 'edit' ? deck.cards.find((c) => c.id === editor.cardId) : undefined
  const openCard = deck.cards.find((c) => c.id === openCardId)

  const q = query.trim().toLowerCase()
  const matched = q
    ? deck.cards.filter((c) => c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q))
    : deck.cards
  const shown = matched.slice(0, limit)
  const CardView = view === 'grid' ? CardGrid : CardList

  async function handleSave(values: CardEditorValues) {
    if (editor.mode === 'create') {
      await addCard({
        front: values.front,
        back: values.back,
        example: values.example || undefined,
        pronunciation: values.pronunciation || undefined,
        notes: values.notes || undefined,
      })
    } else if (editor.mode === 'edit') {
      await updateCard(editor.cardId, {
        front: values.front,
        back: values.back,
        example: values.example || undefined,
        pronunciation: values.pronunciation || undefined,
        notes: values.notes || undefined,
      })
    }
    setEditor({ mode: 'closed' })
  }

  return (
    <div className="space-y-4">
      <div>
        <BackLink to="/vocab">單字</BackLink>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold">{deck.name}</h1>
            <p className="text-sm text-muted-foreground tabular-nums">{deck.cards.length} 張單字卡</p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => setEditor({ mode: 'create' })}
            >
              <Plus data-icon="inline-start" aria-hidden="true" />
              新增單字
            </Button>
            <Link
              to={`/vocab/${deck.id}/practice`}
              aria-disabled={practiceDisabled}
              onClick={(e) => {
                if (practiceDisabled) e.preventDefault()
              }}
              className={cn(
                buttonVariants({ variant: 'default' }),
                'h-11',
                practiceDisabled && 'pointer-events-auto cursor-not-allowed opacity-50',
              )}
            >
              <Play data-icon="inline-start" aria-hidden="true" />
              開始練習
            </Link>
          </div>
        </div>
      </div>

      {deck.cards.length === 0 ? (
        <p className="text-muted-foreground">這個牌組還沒有單字。</p>
      ) : (
        <>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                aria-label="搜尋單字"
                placeholder="搜尋單字"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setLimit(PAGE_SIZE)
                }}
                className="pl-9"
              />
            </div>
            <div className="flex shrink-0 rounded-lg bg-secondary" role="group" aria-label="檢視模式">
              {(
                [
                  ['list', '列表檢視', List],
                  ['grid', '卡片檢視', LayoutGrid],
                ] as const
              ).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  aria-label={label}
                  aria-pressed={view === value}
                  onClick={() => setView(value)}
                  className={cn(
                    'flex size-11 items-center justify-center rounded-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    view === value ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          {matched.length === 0 ? (
            <p className="text-muted-foreground">找不到「{query.trim()}」</p>
          ) : (
            <CardView
              cards={shown}
              onOpen={setOpenCardId}
              onToggleBuiltIn={(cardId, builtinId) => void toggleBuiltInTag(cardId, builtinId)}
            />
          )}

          {matched.length > limit && (
            <Button
              type="button"
              variant="secondary"
              className="h-11 w-full"
              onClick={() => setLimit(limit + PAGE_SIZE)}
            >
              顯示更多
            </Button>
          )}
        </>
      )}

      {openCard && (
        <WordCardDialog
          card={openCard}
          deckName={deck.name}
          onClose={() => setOpenCardId(null)}
          onEdit={() => {
            setOpenCardId(null)
            setEditor({ mode: 'edit', cardId: openCard.id })
          }}
          onDelete={() => {
            setOpenCardId(null)
            void deleteCard(openCard.id)
          }}
        />
      )}

      {editor.mode !== 'closed' && (
        <Sheet open onOpenChange={(open) => !open && setEditor({ mode: 'closed' })}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            aria-label={editor.mode === 'create' ? '新增單字' : '編輯單字'}
            className="mx-auto max-h-[90dvh] max-w-2xl overflow-y-auto rounded-t-xl border-0 p-4 text-base"
          >
            <CardEditor
              mode={editor.mode}
              initial={
                editingCard
                  ? {
                      front: editingCard.front,
                      back: editingCard.back,
                      example: editingCard.example ?? '',
                      pronunciation: editingCard.pronunciation ?? '',
                      notes: editingCard.notes ?? '',
                    }
                  : undefined
              }
              onSave={handleSave}
              onCancel={() => setEditor({ mode: 'closed' })}
            />
          </SheetContent>
        </Sheet>
      )}
    </div>
  )
}
