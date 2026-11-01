import { useEffect, useState } from 'react'
import { BellRing, Minus, Pencil, Plus, Send, Trash2 } from 'lucide-react'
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
  describeTiming,
  INTERVAL_OPTIONS,
  MAX_WORDS,
  newRule,
  ruleProblem,
  type NotifyRule,
} from './rules'

const TEST_MESSAGES: Record<TestResult, string> = {
  posted: '已發出，拉下通知列看看',
  no_words: '選的牌組裡沒有單字',
  blocked: '通知被關掉了，先開啟通知權限',
  missing: '找不到這條規則，請重新儲存',
}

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

  function handleSave(rule: NotifyRule) {
    const exists = rules.some((r) => r.id === rule.id)
    commit(exists ? rules.map((r) => (r.id === rule.id ? rule : r)) : [...rules, rule])
    setEditing(null)
  }

  if (editing) {
    return (
      <RuleEditor
        rule={editing}
        decks={decks.map((d) => ({ id: d.id, name: d.name, count: d.cards.length }))}
        onSave={handleSave}
        onCancel={() => setEditing(null)}
      />
    )
  }

  return (
    <div className="space-y-4">
      {permission === 'denied' && rules.some((r) => r.enabled) && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <span>通知權限沒開，規則到時間也不會發通知。</span>
          <Button type="button" size="sm" onClick={requestNotifyPermission}>
            開啟
          </Button>
        </div>
      )}

      {rules.length === 0 && (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          還沒有通知。新增一條，例如「每天 08:00 從某個牌組發 2 個單字」。
        </p>
      )}

      <ul className="space-y-3">
        {rules.map((rule) => (
          <li key={rule.id} className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className={cn('flex-1 space-y-0.5', !rule.enabled && 'opacity-50')}>
                <p className="font-semibold">{describeTiming(rule)}</p>
                <p className="text-sm text-muted-foreground">
                  {rule.deckIds.map(deckName).join('、')} · 隨機 {rule.count} 個字
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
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
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(rule)}>
                <Pencil data-icon="inline-start" aria-hidden="true" />
                編輯
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTestMessage({ id: rule.id, text: TEST_MESSAGES[sendTest(rule.id)] })}
              >
                <Send data-icon="inline-start" aria-hidden="true" />
                試發一則
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`刪除 ${describeTiming(rule)}`}
                onClick={() => commit(rules.filter((r) => r.id !== rule.id))}
              >
                <Trash2 data-icon="inline-start" aria-hidden="true" />
                刪除
              </Button>
            </div>
            {testMessage?.id === rule.id && (
              <p role="status" className="mt-2 text-sm text-muted-foreground">
                {testMessage.text}
              </p>
            )}
          </li>
        ))}
      </ul>

      <Button
        type="button"
        disabled={loading || decks.length === 0}
        onClick={() => setEditing(newRule(decks[0] ? [decks[0].id] : []))}
        className="w-full"
      >
        <Plus data-icon="inline-start" aria-hidden="true" />
        新增通知
      </Button>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <BellRing className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        同一條規則只會留最新的一則通知，新的一發，舊的就自動換掉。
      </p>
    </div>
  )
}

function Chip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'min-h-10 min-w-10 rounded-lg border px-3 text-sm font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active
          ? 'border-primary bg-primary/10 text-primary'
          : 'border-border bg-card text-muted-foreground hover:border-primary/40',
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
    <div className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">什麼時候</legend>
        <div role="radiogroup" aria-label="時間類型" className="grid grid-cols-2 gap-2">
          <Chip
            active={t.kind === 'daily'}
            label="每天固定時間"
            onClick={() => update({ timing: { kind: 'daily', time: '08:00' } })}
          />
          <Chip
            active={t.kind === 'interval'}
            label="每隔幾小時"
            onClick={() => update({ timing: { kind: 'interval', everyHours: 1, fromHour: 8, toHour: 22 } })}
          />
        </div>

        {t.kind === 'daily' ? (
          <label className="flex items-center gap-3 text-sm">
            時間
            <input
              type="time"
              value={t.time}
              onChange={(e) => e.target.value && update({ timing: { ...t, time: e.target.value } })}
              className="rounded-lg border border-border bg-background px-3 py-2"
            />
          </label>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>每</span>
            <select
              aria-label="間隔小時"
              value={t.everyHours}
              onChange={(e) => update({ timing: { ...t, everyHours: Number(e.target.value) } })}
              className="rounded-lg border border-border bg-background px-2 py-2"
            >
              {INTERVAL_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
            <span>小時，從</span>
            <select
              aria-label="開始"
              value={t.fromHour}
              onChange={(e) => update({ timing: { ...t, fromHour: Number(e.target.value) } })}
              className="rounded-lg border border-border bg-background px-2 py-2"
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
              className="rounded-lg border border-border bg-background px-2 py-2"
            >
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {pad(h)}:00
                </option>
              ))}
            </select>
          </div>
        )}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">星期</legend>
        <div className="flex flex-wrap gap-2">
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

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">從哪些牌組抽（可複選）</legend>
        <ul className="max-h-56 space-y-2 overflow-y-auto">
          {decks.map((d) => (
            <li key={d.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-2.5">
                <input
                  type="checkbox"
                  checked={rule.deckIds.includes(d.id)}
                  onChange={() => update({ deckIds: toggle(rule.deckIds, d.id) })}
                  aria-label={`牌組 ${d.name}`}
                  className="size-4 accent-[var(--primary)]"
                />
                <span className="flex-1 truncate text-sm font-medium">{d.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{d.count} 張</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
        <legend className="sr-only">一次幾個字</legend>
        <span className="text-sm font-medium">一次隨機幾個字</span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="少一個"
            disabled={rule.count <= 1}
            onClick={() => update({ count: rule.count - 1 })}
          >
            <Minus aria-hidden="true" />
          </Button>
          <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">
            {rule.count}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="多一個"
            disabled={rule.count >= MAX_WORDS}
            onClick={() => update({ count: rule.count + 1 })}
          >
            <Plus aria-hidden="true" />
          </Button>
        </div>
      </fieldset>

      <p className="text-sm text-muted-foreground">
        預覽：{describeTiming(rule)} · 隨機 {rule.count} 個字
      </p>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          取消
        </Button>
        <Button type="button" disabled={problem != null} onClick={() => onSave(rule)} className="flex-1">
          儲存
        </Button>
      </div>
    </div>
  )
}
