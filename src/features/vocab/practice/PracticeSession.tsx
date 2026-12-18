import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BackLink } from '@/components/common/BackLink'
import { cn } from '@/lib/utils'
import { useTags } from '@/features/tags/hooks'
import { useDecks } from '../hooks'
import { DEFAULT_SESSION_SIZE, resolveSessionLimit, type SessionSize } from './sessionLimit'
import { SessionSizeField } from './SessionSizeField'
import { splitCounts, usePracticeSession, type PracticeMode } from './usePracticeSession'
import { FlipMode } from './FlipMode'
import { MultipleChoiceMode } from './MultipleChoiceMode'
import { ClozeMode } from './ClozeMode'
import { MatchMode } from './MatchMode'
import { SpellMode } from './SpellMode'
import { matchChunkBounds } from './matchChunk'
import { ResultsSummary } from './ResultsSummary'

type Props = {
  deckId: string
}

type Phase =
  | { kind: 'pre' }
  | {
      kind: 'running'
      deckIds: string[]
      modes: PracticeMode[]
      modeRatio: number
      shuffle: boolean
      limit?: number
      tagIds: string[]
    }

// Adding a future mode = one more entry here; the ratio UI covers two modes,
// three or more split into equal consecutive segments.
const MODE_META = [
  { value: 'flip', label: '翻牌' },
  { value: 'multiple_choice', label: '選擇題' },
  { value: 'cloze', label: '例句填空' },
  { value: 'match', label: '配對' },
  { value: 'spell', label: '拼字選義' },
] as const

const RATIO_OPTIONS = [25, 50, 75] as const

export function PracticeSession({ deckId }: Props) {
  const navigate = useNavigate()
  const { decks, loading } = useDecks()
  const { tags } = useTags()
  const [phase, setPhase] = useState<Phase>({ kind: 'pre' })
  // Selection order matters: the first-selected mode runs first and owns the ratio.
  const [selectedModes, setSelectedModes] = useState<PracticeMode[]>(['flip'])
  const [ratioPct, setRatioPct] = useState<number>(50)
  const [shuffle, setShuffle] = useState(true)
  const [size, setSize] = useState<SessionSize>(DEFAULT_SESSION_SIZE)
  // The deck the user came from starts selected; more can be added.
  const [selectedIds, setSelectedIds] = useState<string[]>([deckId])
  // Tag filter: empty = practice everything.
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])

  if (phase.kind === 'pre') {
    const selectedDecks = decks.filter((d) => selectedIds.includes(d.id))
    const pooledCards = selectedDecks.flatMap((d) => d.cards)
    // Cards carrying at least one selected tag (mirrors usePracticeSession's filter).
    const totalCards =
      selectedTagIds.length === 0
        ? pooledCards.length
        : pooledCards.filter((c) => c.tags.some((t) => selectedTagIds.includes(t))).length
    const effectiveTotal = resolveSessionLimit(size, totalCards) ?? totalCards
    const [firstCount, secondCount] = splitCounts(effectiveTotal, ratioPct / 100)
    const modeLabel = (m: PracticeMode) => MODE_META.find((x) => x.value === m)!.label

    function toggleDeck(id: string) {
      setSelectedIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
    }

    function toggleMode(m: PracticeMode) {
      setSelectedModes((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]))
    }

    function toggleTag(id: string) {
      setSelectedTagIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
    }

    const legendClass = 'mb-2 text-sm font-medium text-muted-foreground'
    // 色塊按鈕：沒選是色塊，選中是實心主色
    const tileClass = (checked: boolean) =>
      cn(
        'font-medium transition-colors',
        checked ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-accent',
      )

    return (
      <div className="space-y-6">
        <div>
          <BackLink to={`/vocab/${deckId}`}>{decks.find((d) => d.id === deckId)?.name ?? '牌組'}</BackLink>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold">練習設定</h1>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                已選 {selectedDecks.length} 副牌組 · 共 {totalCards} 張單字卡
              </p>
            </div>
            <Button
              type="button"
              disabled={totalCards === 0 || selectedModes.length === 0}
              onClick={() =>
                setPhase({
                  kind: 'running',
                  deckIds: selectedIds,
                  modes: selectedModes,
                  modeRatio: ratioPct / 100,
                  shuffle,
                  limit: resolveSessionLimit(size, totalCards),
                  tagIds: selectedTagIds,
                })
              }
              className="h-11 shrink-0"
            >
              <Play data-icon="inline-start" aria-hidden="true" />
              開始
            </Button>
          </div>
        </div>

        <fieldset>
          <legend className={legendClass}>模式</legend>
          <div className="grid grid-cols-2 gap-2">
            {MODE_META.map(({ value, label }) => {
              const order = selectedModes.indexOf(value)
              const checked = order >= 0
              return (
                <label
                  key={value}
                  className={cn(
                    'flex min-h-14 cursor-pointer items-center justify-between gap-2 rounded-xl px-4',
                    'has-focus-visible:ring-2 has-focus-visible:ring-ring',
                    tileClass(checked),
                  )}
                >
                  <input
                    type="checkbox"
                    aria-label={label}
                    checked={checked}
                    onChange={() => toggleMode(value)}
                    className="sr-only"
                  />
                  {label}
                  {checked && selectedModes.length > 1 && (
                    <span
                      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-foreground text-xs font-bold text-primary"
                      aria-label={`第 ${order + 1} 順位`}
                    >
                      {order + 1}
                    </span>
                  )}
                </label>
              )
            })}
          </div>
        </fieldset>

        {selectedModes.length === 2 && (
          <fieldset>
            <legend className={legendClass}>比例</legend>
            <div className="space-y-2 rounded-xl bg-secondary p-4">
              <div
                role="radiogroup"
                aria-label="模式比例"
                className="grid grid-cols-3 rounded-lg bg-background"
              >
                {RATIO_OPTIONS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    role="radio"
                    aria-checked={ratioPct === pct}
                    onClick={() => setRatioPct(pct)}
                    className={cn(
                      'h-11 rounded-lg text-sm font-medium tabular-nums transition-colors',
                      'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      ratioPct === pct
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <p className="text-sm text-muted-foreground tabular-nums">
                {effectiveTotal > 0
                  ? `${modeLabel(selectedModes[0])} 前 ${firstCount} 題 → ${modeLabel(selectedModes[1])} 後 ${secondCount} 題`
                  : '選擇牌組後顯示題數分配'}
              </p>
            </div>
          </fieldset>
        )}

        <div className="space-y-2">
          <SessionSizeField total={totalCards} value={size} onChange={setSize} />
          <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl bg-secondary px-4 has-focus-visible:ring-2 has-focus-visible:ring-ring">
            <span className="font-medium">隨機出題</span>
            <input
              type="checkbox"
              checked={shuffle}
              onChange={(e) => setShuffle(e.target.checked)}
              className="size-5 accent-[var(--primary)] outline-none"
            />
          </label>
        </div>

        <fieldset>
          <legend className={legendClass}>牌組</legend>
          {loading ? (
            <div className="h-14 animate-pulse rounded-xl bg-secondary" aria-hidden="true" />
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
              {decks.map((d) => (
                <li key={d.id}>
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 hover:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-inset has-focus-visible:ring-ring">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(d.id)}
                      onChange={() => toggleDeck(d.id)}
                      aria-label={`牌組 ${d.name}`}
                      className="size-5 accent-[var(--primary)] outline-none"
                    />
                    <span className="flex-1 truncate font-medium">{d.name}</span>
                    <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                      {d.cards.length}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </fieldset>

        {tags.length > 0 && (
          <fieldset>
            <legend className={legendClass}>標籤</legend>
            <div className="flex flex-wrap gap-2">
              {tags.map((t) => {
                const checked = selectedTagIds.includes(t.id)
                const count = pooledCards.filter((c) => c.tags.includes(t.id)).length
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={`標籤 ${t.name}`}
                    disabled={count === 0 && !checked}
                    onClick={() => toggleTag(t.id)}
                    className={cn(
                      'inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm',
                      'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      'disabled:cursor-not-allowed disabled:opacity-50',
                      tileClass(checked),
                    )}
                  >
                    {t.icon && <span aria-hidden="true">{t.icon}</span>}
                    <span>{t.name}</span>
                    <span className="tabular-nums">{count}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}
      </div>
    )
  }

  return (
    <RunningSession
      deckIds={phase.deckIds}
      modes={phase.modes}
      modeRatio={phase.modeRatio}
      shuffle={phase.shuffle}
      limit={phase.limit}
      tagIds={phase.tagIds}
      onExit={() => navigate(`/vocab/${deckId}`)}
    />
  )
}

function RunningSession({
  deckIds,
  modes,
  modeRatio,
  shuffle,
  limit,
  tagIds,
  onExit,
}: {
  deckIds: string[]
  modes: PracticeMode[]
  modeRatio: number
  shuffle: boolean
  limit?: number
  tagIds: string[]
  onExit: () => void
}) {
  const { state, cards, submit, next, restart, reviewIncorrect } = usePracticeSession(deckIds, {
    modes,
    modeRatio,
    shuffle,
    limit,
    tagIds,
  })

  if (state.phase === 'loading') {
    return (
      <div className="space-y-4" aria-label="載入中">
        <div className="h-2 animate-pulse rounded-full bg-secondary" />
        <div className="h-64 animate-pulse rounded-xl bg-secondary" />
      </div>
    )
  }

  if (state.phase === 'finished') {
    const results = Object.values(state.answers)
    const total = results.length
    const correct = results.filter((r) => r === 'correct').length
    const uncertain = results.filter((r) => r === 'uncertain').length
    const hasIncorrect = total - correct > 0
    // Per-word list in practice order, so the user sees exactly what was drilled
    const details = state.queue.flatMap((cardId) => {
      const c = cards.find((card) => card.id === cardId)
      const result = state.answers[cardId]
      return c && result ? [{ card: c, result }] : []
    })
    return (
      <ResultsSummary
        correct={correct}
        total={total}
        uncertain={uncertain}
        hasIncorrect={hasIncorrect}
        details={details}
        onRestart={restart}
        onReviewIncorrect={reviewIncorrect}
        onFinish={onExit}
      />
    )
  }

  const card = cards.find((c) => c.id === state.queue[state.index])
  if (!card) {
    return <p className="text-center text-muted-foreground">找不到單字。</p>
  }

  const position = state.index + 1
  const total = state.queue.length

  return (
    <div className="space-y-4">
      {/* Session progress */}
      <div className="flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="練習進度"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={position}
          aria-valuetext={`${position} / ${total}`}
          className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
            style={{ width: `${(position / total) * 100}%` }}
          />
        </div>
        <span className="text-sm font-medium tabular-nums text-muted-foreground">
          {position} / {total}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="結束練習"
          onClick={onExit}
          className="size-11"
        >
          <X aria-hidden="true" />
        </Button>
      </div>

      {state.queueModes[state.index] === 'flip' ? (
        <FlipMode
          card={card}
          phase={state.phase}
          onSubmit={(r) => void submit({ kind: 'flip', result: r })}
          onNext={next}
        />
      ) : state.queueModes[state.index] === 'spell' ? (
        <SpellMode
          key={card.id}
          card={card}
          choices={state.mcChoices!}
          correctIndex={state.mcCorrectIndex!}
          phase={state.phase}
          onSubmit={(r) => void submit({ kind: 'spell', result: r })}
          onNext={next}
        />
      ) : state.queueModes[state.index] === 'match' ? (
        <MatchSessionView
          key={card.id}
          queue={state.queue}
          queueModes={state.queueModes}
          index={state.index}
          cards={cards}
          onComplete={(results) => void submit({ kind: 'match', results })}
          onNext={next}
        />
      ) : (
        <McSessionView
          key={card.id}
          card={card}
          choices={state.mcChoices!}
          correctIndex={state.mcCorrectIndex!}
          clozeSentence={state.clozeSentence}
          clozeMeanings={state.clozeMeanings}
          phase={state.phase}
          onSubmit={(i) => void submit({ kind: 'mc', optionIndex: i })}
          onNext={next}
        />
      )}
    </div>
  )
}

function MatchSessionView(props: {
  queue: string[]
  queueModes: PracticeMode[]
  index: number
  cards: import('@/types/deck').Card[]
  onComplete: (results: Record<string, import('./usePracticeSession').FlipResult>) => void
  onNext: () => void
}) {
  const { start, end } = matchChunkBounds(props.queueModes, props.index)
  const chunkCards = props.queue.slice(start, end + 1).flatMap((id) => props.cards.filter((c) => c.id === id))
  return (
    <MatchMode
      cards={chunkCards}
      isLast={end >= props.queue.length - 1}
      onComplete={props.onComplete}
      onNext={props.onNext}
    />
  )
}

function McSessionView(props: {
  card: import('@/types/deck').Card
  choices: string[]
  correctIndex: number
  /** Present when this position is a cloze question (例句填空). */
  clozeSentence?: string
  /** 中文 meaning per option, shown after answering. */
  clozeMeanings?: string[]
  phase: 'prompting' | 'revealed' | 'loading' | 'finished'
  onSubmit: (i: number) => void
  onNext: () => void
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  function handleSubmit(i: number) {
    setSelectedIndex(i)
    props.onSubmit(i)
  }
  function handleNext() {
    setSelectedIndex(null)
    props.onNext()
  }
  if (props.phase !== 'prompting' && props.phase !== 'revealed') return null
  if (props.clozeSentence) {
    return (
      <ClozeMode
        card={props.card}
        sentence={props.clozeSentence}
        choices={props.choices}
        meanings={props.clozeMeanings}
        correctIndex={props.correctIndex}
        selectedIndex={selectedIndex}
        phase={props.phase}
        onSubmit={handleSubmit}
        onNext={handleNext}
      />
    )
  }
  return (
    <MultipleChoiceMode
      card={props.card}
      choices={props.choices}
      correctIndex={props.correctIndex}
      selectedIndex={selectedIndex}
      phase={props.phase}
      onSubmit={handleSubmit}
      onNext={handleNext}
    />
  )
}
