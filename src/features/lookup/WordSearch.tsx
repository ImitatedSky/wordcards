import { useEffect, useId, useState } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { suggest } from './dict'

type Props = {
  initial?: string
  autoFocus?: boolean
  placeholder?: string
  onGo: (word: string) => void
}

/** Search box with a dropdown of dictionary words that start with what was typed. */
export function WordSearch({ initial = '', autoFocus, placeholder = '輸入英文單字', onGo }: Props) {
  const [text, setText] = useState(initial)
  const [items, setItems] = useState<{ word: string; meaning: string }[]>([])
  const [active, setActive] = useState(-1)
  const [open, setOpen] = useState(false)
  const listId = useId()

  useEffect(() => {
    let live = true
    suggest(text)
      .then((list) => {
        if (!live) return
        setItems(list)
        setActive(-1)
      })
      .catch(() => live && setItems([]))
    return () => {
      live = false
    }
  }, [text])

  const pick = (w: string) => {
    setOpen(false)
    setText(w)
    if (w.trim()) onGo(w)
  }
  const shown = open && items.length > 0 && !(items.length === 1 && items[0].word === text.trim().toLowerCase())

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        pick(active >= 0 && shown ? items[active].word : text)
      }}
      className="relative"
    >
      <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        role="combobox"
        aria-label="查單字"
        aria-expanded={shown}
        aria-controls={listId}
        aria-activedescendant={active >= 0 && shown ? `${listId}-${active}` : undefined}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (!shown) return
          if (e.key === 'ArrowDown') setActive((i) => (i + 1) % items.length)
          else if (e.key === 'ArrowUp') setActive((i) => (i <= 0 ? items.length - 1 : i - 1))
          else if (e.key === 'Escape') setOpen(false)
          else return
          e.preventDefault()
        }}
        placeholder={placeholder}
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        autoFocus={autoFocus}
        className="h-12 w-full rounded-xl border border-border bg-card pl-12 pr-4 text-base shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {shown && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-border bg-card shadow-lg"
        >
          {items.map((it, i) => (
            <li
              key={it.word}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // 不讓輸入框失去焦點，清單才不會在 click 之前就關掉
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(it.word)}
              className={cn(
                'flex min-h-11 cursor-pointer items-baseline gap-3 px-4 py-2',
                i === active ? 'bg-muted' : 'hover:bg-muted',
              )}
            >
              <span className="font-medium">{it.word}</span>
              <span className="truncate text-sm text-muted-foreground">{it.meaning}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
