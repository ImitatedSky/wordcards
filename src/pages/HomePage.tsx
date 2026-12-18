import { Link, useNavigate } from 'react-router-dom'
import { Play } from 'lucide-react'
import { useDecks } from '@/features/vocab/hooks'
import { WordSearch } from '@/features/lookup/WordSearch'

const FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function HomePage() {
  const { decks, loading } = useDecks()
  const navigate = useNavigate()

  // decks 依 updatedAt 新到舊排，第一副有卡片的就是「繼續練習」的對象
  const [continueDeck, ...otherDecks] = decks.filter((d) => d.cards.length > 0)

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
      <h1 className="sr-only">Words</h1>

      <WordSearch onGo={(w) => navigate(`/lookup?q=${encodeURIComponent(w.trim().toLowerCase())}`)} />

      {!loading && !continueDeck && (
        <p className="text-muted-foreground">
          還沒有牌組，到
          <Link to="/vocab" className={`mx-1 rounded font-medium text-primary underline underline-offset-4 ${FOCUS}`}>
            單字頁
          </Link>
          建立
        </p>
      )}

      {continueDeck && (
        <Link
          to={`/vocab/${continueDeck.id}/practice`}
          className={`flex items-center justify-between gap-4 rounded-xl bg-primary p-5 text-primary-foreground transition-colors hover:bg-primary/90 ${FOCUS} focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
        >
          <div className="min-w-0">
            <div className="text-xl font-bold">繼續練習</div>
            <div className="truncate text-primary-foreground/80">{continueDeck.name}</div>
          </div>
          <Play className="size-6 shrink-0" aria-hidden="true" />
        </Link>
      )}

      {otherDecks.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
          {otherDecks.map((deck) => (
            <li key={deck.id}>
              <Link
                to={`/vocab/${deck.id}/practice`}
                aria-label={`練習 ${deck.name}`}
                className={`flex min-h-14 items-center justify-between gap-3 px-4 transition-colors hover:bg-accent focus-visible:ring-inset ${FOCUS}`}
              >
                <span className="truncate font-medium">{deck.name}</span>
                <Play className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
