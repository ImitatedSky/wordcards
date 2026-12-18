import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useStorage } from '@/storage/useStorage'
import { useDecks } from '@/features/vocab/hooks'
import {
  loadRules,
  notifyPermission,
  PERMISSION_EVENT,
  requestNotifyPermission,
  saveRules,
  sendTest,
  syncNotifyDecks,
  type TestResult,
} from './bridge'
import {
  ALL_DAYS,
  DAY_LABELS,
  describeContent,
  describeTiming,
  INTERVAL_OPTIONS,
  MAX_WORDS,
  newRule,
  ruleProblem,
  type NotifyContent,
  type NotifyRule,
} from './rules'

const TEST_MESSAGES: Record<TestResult, string> = {
  posted: '已發出',
  no_words: '沒有單字可以發',
  blocked: '通知被關掉了，先開啟通知權限',
  missing: '找不到這條規則，請重新儲存',
}

const CONTENT_OPTIONS: Array<{ value: NotifyContent; label: string }> = [
  { value: 'random', label: '隨機' },
  { value: 'today', label: '每日單字' },
  { value: 'weak', label: '常錯' },
]

const LEGEND_CLASS = 'mb-2 text-sm font-medium text-muted-foreground'
const FIELD_CLASS =
  'h-11 rounded-lg border border-input bg-card px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring'

const HOURS = Array.from({ length: 24 }, (_, h) => h)

function pad(n: number) {
  return String(n).padStart(2, '0')
}

/** 單字通知設定：每條規則決定什麼時候、從哪些牌組、發幾個字。只在 Android App 裡顯示 */
export function NotifySettings() {
  const storage = useStorage()
  const { decks, loading } = useDecks()
  const [rules, setRules] = useState<NotifyRule[]>(loadRules)
  const [permission, setPermission] = useState(notifyPermission)
  const [editing, setEditing] = useState<NotifyRule | null>(null)
  const [testMessage, setTestMessage] = useState<{ id: string; text: string } | null>(null)

  useEffect(() => {
    const refresh = () => setPermission(notifyPermission())
    window.addEventListener(PERMISSION_EVENT, refresh)
    return () => window.removeEventListener(PERMISSION_EVENT, refresh)
  }, [])

  const deckName = (id: string) => decks.find((d) => d.id === id)?.name ?? '（已刪除的牌組）'

  function commit(next: NotifyRule[]) {
    if (!saveRules(next)) return
    setRules(next)
    // 規則用到的牌組可能變了，馬上把單字副本更新給 App
    void syncNotifyDecks(storage)
    if (notifyPermission() === 'denied' && next.some((r) => r.enabled)) requestNotifyPermission()
  }

  function handleSave(edited: NotifyRule) {
    const rule = edited
    const exists = rules.some((r) => r.id === rule.id)
    commit(exists ? rules.map((r) => (r.id === rule.id ? rule : r)) : [...rules, rule])
    setEditing(null)
  }

  if (editing) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">{rules.some((r) => r.id === editing.id) ? '編輯通知' : '新增通知'}</h1>
        <RuleEditor
          rule={editing}
          decks={decks.map((d) => ({ id: d.id, name: d.name, count: d.cards.length }))}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">單字通知</h1>
      {permission === 'denied' && rules.some((r) => r.enabled) && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-secondary p-4">
          <span className="font-medium text-destructive">通知權限沒開，規則到時間也不會發通知。</span>
          <Button type="button" onClick={requestNotifyPermission} className="h-11 shrink-0">
            開啟
          </Button>
        </div>
      )}

      {rules.length === 0 && (
        <p className="text-muted-foreground">還沒有通知</p>
      )}

      <ul className="space-y-2">
        {rules.map((rule) => (
          <li key={rule.id} className="rounded-xl bg-secondary px-4 pt-3 pb-2">
            <div className="flex items-start gap-3">
              <div className={cn('flex-1 space-y-0.5', !rule.enabled && 'opacity-50')}>
                <p className="font-bold">{describeTiming(rule)}</p>
                <p className="text-sm text-muted-foreground">
                  {rule.content === 'today'
                    ? describeContent(rule)
                    : `${rule.deckIds.map(deckName).join('、')} · ${describeContent(rule)}`}
                </p>
              </div>
              <label className="-mt-2 -mr-3 flex size-11 shrink-0 cursor-pointer items-center justify-center">
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  aria-label={`啟用 ${describeTiming(rule)}`}
                  onChange={(e) =>
                    commit(rules.map((r) => (r.id === rule.id ? { ...r, enabled: e.target.checked } : r)))
                  }
                  className="size-5 accent-[var(--primary)]"
                />
              </label>
            </div>
            <div className="-mx-3 mt-1 flex">
              <Button type="button" variant="ghost" onClick={() => setEditing(rule)} className="h-11 px-3">
                編輯
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setTestMessage({ id: rule.id, text: TEST_MESSAGES[sendTest(rule.id)] })}
                className="h-11 px-3"
              >
                試發一則
              </Button>
              <Button
                type="button"
                variant="ghost"
                aria-label={`刪除 ${describeTiming(rule)}`}
                onClick={() => commit(rules.filter((r) => r.id !== rule.id))}
                className="ml-auto h-11 px-3 text-destructive"
              >
                刪除
              </Button>
            </div>
            {testMessage?.id === rule.id && (
              <p role="status" className="pb-1 text-sm text-muted-foreground">
                {testMessage.text}
              </p>
            )}
          </li>
        ))}
      </ul>

      <Button
        type="button"
        disabled={loading}
        onClick={() =>
          // 沒有牌組時只有每日單字發得出來，直接預選它
          setEditing(decks[0] ? newRule([decks[0].id]) : { ...newRule([]), content: 'today' })
        }
        className="h-11 w-full"
      >
        <Plus data-icon="inline-start" aria-hidden="true" />
        新增通知
      </Button>
    </div>
  )
}

function Chip({
  active,
  label,
  onClick,
  role = 'checkbox',
}: {
  active: boolean
  label: string
  onClick: () => void
  role?: 'checkbox' | 'radio'
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'h-11 min-w-11 rounded-xl px-3 font-medium transition-colors',
        'outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-accent',
      )}
    >
      {label}
    </button>
  )
}

function RuleEditor({
  rule: initial,
  decks,
  onSave,
  onCancel,
}: {
  rule: NotifyRule
  decks: Array<{ id: string; name: string; count: number }>
  onSave: (rule: NotifyRule) => void
  onCancel: () => void
}) {
  const [rule, setRule] = useState(initial)
  const update = (patch: Partial<NotifyRule>) => setRule((r) => ({ ...r, ...patch }))
  const problem = ruleProblem(rule)
  const t = rule.timing

  function toggle<T>(list: T[], value: T): T[] {
    return list.includes(value) ? list.filter((x) => x !== value) : [...list, value]
  }

  return (
    <div className="space-y-6">
      <div role="radiogroup" aria-label="通知內容" className="grid grid-cols-3 gap-2">
        {CONTENT_OPTIONS.map((o) => (
          <Chip
            key={o.value}
            role="radio"
            active={(rule.content ?? 'random') === o.value}
            label={o.label}
            onClick={() => update({ content: o.value })}
          />
        ))}
      </div>

      <fieldset className="space-y-2">
        <legend className={LEGEND_CLASS}>什麼時候</legend>
        <div role="radiogroup" aria-label="時間類型" className="grid grid-cols-2 gap-2">
          <Chip
            role="radio"
            active={t.kind === 'daily'}
            label="每天固定時間"
            onClick={() => update({ timing: { kind: 'daily', time: '08:00' } })}
          />
          <Chip
            role="radio"
            active={t.kind === 'interval'}
            label="每隔幾小時"
            onClick={() => update({ timing: { kind: 'interval', everyHours: 1, fromHour: 8, toHour: 22 } })}
          />
        </div>

        {t.kind === 'daily' ? (
          <label className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-secondary px-4">
            <span className="font-medium">時間</span>
            <input
              type="time"
              step={60}
              value={t.time.slice(0, 5)}
              onChange={(e) => e.target.value && update({ timing: { ...t, time: e.target.value.slice(0, 5) } })}
              className={FIELD_CLASS}
            />
          </label>
        ) : (
          <div className="divide-y divide-border rounded-xl bg-secondary px-4 font-medium">
            <div className="flex min-h-14 items-center gap-2">
              <span className="mr-auto">間隔</span>
              <select
                aria-label="間隔小時"
                value={t.everyHours}
                onChange={(e) => update({ timing: { ...t, everyHours: Number(e.target.value) } })}
                className={FIELD_CLASS}
              >
                {INTERVAL_OPTIONS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <span>小時</span>
            </div>
            <div className="flex min-h-14 items-center gap-2">
              <span className="mr-auto">時段</span>
              <select
                aria-label="開始"
                value={t.fromHour}
                onChange={(e) => update({ timing: { ...t, fromHour: Number(e.target.value) } })}
                className={FIELD_CLASS}
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {pad(h)}:00
                  </option>
                ))}
              </select>
              <span>到</span>
              <select
                aria-label="結束"
                value={t.toHour}
                onChange={(e) => update({ timing: { ...t, toHour: Number(e.target.value) } })}
                className={FIELD_CLASS}
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {pad(h)}:00
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend className={LEGEND_CLASS}>星期</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {ALL_DAYS.map((d) => (
            <Chip
              key={d}
              active={rule.days.includes(d)}
              label={DAY_LABELS[d]}
              onClick={() => update({ days: toggle(rule.days, d) })}
            />
          ))}
        </div>
      </fieldset>

      {rule.content !== 'today' && (
        <fieldset>
          <legend className={LEGEND_CLASS}>牌組</legend>
          <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
            {decks.map((d) => (
              <li key={d.id}>
                <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 hover:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-inset has-focus-visible:ring-ring">
                  <input
                    type="checkbox"
                    checked={rule.deckIds.includes(d.id)}
                    onChange={() => update({ deckIds: toggle(rule.deckIds, d.id) })}
                    aria-label={`牌組 ${d.name}`}
                    className="size-5 accent-[var(--primary)] outline-none"
                  />
                  <span className="flex-1 truncate font-medium">{d.name}</span>
                  <span className="text-sm text-muted-foreground tabular-nums">{d.count}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <fieldset className="flex min-h-14 items-center justify-between rounded-xl bg-secondary py-1.5 pr-1.5 pl-4">
        <legend className="sr-only">一次幾個字</legend>
        <span className="font-medium">一次幾個字</span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label="少一個"
            disabled={rule.count <= 1}
            onClick={() => update({ count: rule.count - 1 })}
          >
            <Minus aria-hidden="true" />
          </Button>
          <span className="w-6 text-center font-bold tabular-nums" aria-live="polite">
            {rule.count}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label="多一個"
            disabled={rule.count >= MAX_WORDS}
            onClick={() => update({ count: rule.count + 1 })}
          >
            <Plus aria-hidden="true" />
          </Button>
        </div>
      </fieldset>

      <p className="text-sm text-muted-foreground">
        {describeTiming(rule)} · {describeContent(rule)}
      </p>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="h-11 flex-1">
          取消
        </Button>
        <Button type="button" disabled={problem != null} onClick={() => onSave(rule)} className="h-11 flex-1">
          儲存
        </Button>
      </div>
    </div>
  )
}
