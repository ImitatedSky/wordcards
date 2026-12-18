import { useState } from 'react'
import { useTheme } from 'next-themes'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { notifyAvailable } from '@/features/notify/bridge'
import { TagManager } from '@/features/tags/TagManager'
import {
  getCardDisplayPrefs,
  setCardDisplayPrefs,
  type CardDisplayLevel,
  type CardDisplayPrefs,
} from '@/utils/cardDisplayPrefs'
import { cn } from '@/lib/utils'

type Option<T> = { value: T; label: string }

const THEME_OPTIONS: Option<string>[] = [
  { value: 'light', label: '淺色' },
  { value: 'dark', label: '深色' },
  { value: 'system', label: '跟隨系統' },
]

const LEVEL_OPTIONS: Option<CardDisplayLevel>[] = [
  { value: 'sm', label: '小' },
  { value: 'md', label: '中' },
  { value: 'lg', label: '大' },
]

/** 清單裡的一列：左邊名稱，右邊分段選擇。 */
function SegmentRow<T extends string>({
  label,
  groupLabel = label,
  optionLabel = (l) => l,
  options,
  value,
  onChange,
}: {
  label: string
  /** radiogroup 的 aria-label，和畫面上的名稱不同時才傳 */
  groupLabel?: string
  optionLabel?: (label: string) => string
  options: Option<T>[]
  value: T | undefined
  onChange: (value: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={groupLabel} className="flex min-h-14 items-center justify-between gap-3 px-4 py-1.5">
      <span className="font-medium">{label}</span>
      <div className="flex rounded-lg bg-background">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            aria-label={optionLabel(o.label)}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-11 min-w-11 rounded-lg px-3 text-sm font-medium transition-colors',
              'outline-none focus-visible:ring-2 focus-visible:ring-ring',
              value === o.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function SettingsPage() {
  // 純前端 SPA：theme 只有第一次 render 是 undefined
  const { theme, setTheme } = useTheme()
  const [prefs, setPrefs] = useState<CardDisplayPrefs>(getCardDisplayPrefs)

  function update(patch: Partial<CardDisplayPrefs>) {
    setPrefs(setCardDisplayPrefs(patch))
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-4 sm:p-6">
      <div className="space-y-3">
        <h1 className="text-xl font-bold">設定</h1>

        <div className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
          {/* 只在 Android App 裡出現：網頁分頁關掉就發不了通知 */}
          {notifyAvailable() && (
            <Link
              to="/settings/notifications"
              className="flex min-h-14 items-center justify-between gap-3 px-4 font-medium outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              單字通知
              <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
            </Link>
          )}
          <SegmentRow label="外觀" groupLabel="外觀主題" options={THEME_OPTIONS} value={theme} onChange={setTheme} />
          <SegmentRow
            label="卡片大小"
            optionLabel={(l) => `卡片大小 ${l}`}
            options={LEVEL_OPTIONS}
            value={prefs.size}
            onChange={(size) => update({ size })}
          />
          <SegmentRow
            label="字體大小"
            optionLabel={(l) => `字體大小 ${l}`}
            options={LEVEL_OPTIONS}
            value={prefs.fontSize}
            onChange={(fontSize) => update({ fontSize })}
          />
        </div>
      </div>

      <TagManager />
    </div>
  )
}
