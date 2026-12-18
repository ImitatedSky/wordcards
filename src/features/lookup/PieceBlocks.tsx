import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import type { Piece } from './morph'

const PIECE_STYLE = {
  prefix: 'bg-chart-1 text-chart-foreground',
  root: 'bg-chart-2 text-chart-foreground',
  suffix: 'bg-chart-3 text-chart-foreground',
  link: 'bg-secondary text-muted-foreground',
} as const

const PIECE_TAB = { prefix: 'prefixes', root: 'roots', suffix: 'suffixes' } as const

/** 字根拆解的一排色塊，查字頁和單字卡共用。 */
export function PieceBlocks({ pieces, onNavigate }: { pieces: Piece[]; onNavigate?: () => void }) {
  return (
    <section aria-label="字根拆解" className="flex flex-wrap gap-1.5">
      {pieces.map((p, i) => (
        <PieceBlock key={i} piece={p} onNavigate={onNavigate} />
      ))}
    </section>
  )
}

/** 字首、字根、字尾的色塊點了開圖鑑裡的那一筆；連接字母沒有東西可看，只是色塊。 */
function PieceBlock({ piece: p, onNavigate }: { piece: Piece; onNavigate?: () => void }) {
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
      onClick={onNavigate}
      className={cn(className, 'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background')}
    >
      {body}
    </Link>
  )
}
