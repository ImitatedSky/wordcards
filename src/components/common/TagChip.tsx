import { X } from 'lucide-react'
import type { Tag } from '@/types/tag'

type Props = {
  tag: Tag
  onRemove?: (id: string) => void
  className?: string
}

export function TagChip({ tag, onRemove, className = '' }: Props) {
  return (
    <span
      className={
        'inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground ' +
        className
      }
      // 自訂顏色是使用者存的色碼，不跟主題變，所以字固定用黑色
      style={tag.color ? { backgroundColor: tag.color, color: 'black' } : undefined}
    >
      {tag.icon && <span aria-hidden="true">{tag.icon}</span>}
      <span>{tag.name}</span>
      {onRemove && (
        <button
          type="button"
          aria-label={`移除 ${tag.name}`}
          onClick={() => onRemove(tag.id)}
          className="-mr-1 rounded-full opacity-70 outline-none hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </span>
  )
}
