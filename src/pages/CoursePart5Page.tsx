import { Link } from 'react-router-dom'
import { BackLink } from '@/components/common/BackLink'
import { useCourse } from '@/features/grammar/course/useCourse'

const ROWS = [
  { options: '同字根不同字尾', type: '詞性', look: '空格前後', lessons: ['04', '05', '06', '07', '29'] },
  { options: '同一個動詞的不同形', type: '動詞', look: '主詞、時間詞、後面有沒有受詞', lessons: ['09', '10', '11', '12', '33', '34', '36'] },
  { options: '連接詞、介系詞、副詞混在一起', type: '連接', look: '空格後是句子還是名詞', lessons: ['16', '18', '30', '31'] },
  { options: 'he / his / him / himself、another / the other', type: '代名詞', look: '空格位置', lessons: ['08', '38'] },
  { options: 'who / which / whose / what', type: '關係詞', look: '空格前是人、東西，還是沒東西', lessons: ['21', '22', '45'] },
  { options: 'to V / V-ing / p.p.', type: '動詞變化', look: '前面的動詞或名詞', lessons: ['14', '32', '35', '37'] },
  { options: '四個意思不同的字', type: '單字', look: '讀全句', lessons: [] },
]

const CHIP = 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-background px-3 tabular-nums'

export function CoursePart5Page() {
  const data = useCourse()
  const titleOf = (id: string) => data?.course.lessons.find((l) => l.id === id)?.title

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
      <BackLink to="/grammar">文法</BackLink>
      <h1 className="text-xl font-bold">多益 Part 5 速解</h1>
      <p className="rounded-xl bg-primary p-5 text-lg font-bold text-primary-foreground">先看選項 → 再看空格前後 → 最後才讀句意</p>
      <ul className="divide-y divide-border overflow-hidden rounded-xl bg-secondary">
        {ROWS.map((row) => (
          <li key={row.type} className="px-4 py-3">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-sm text-muted-foreground">選項長這樣</dt>
              <dd className="font-medium">{row.options}</dd>
              <dt className="text-sm text-muted-foreground">題型</dt>
              <dd>{row.type}</dd>
              <dt className="text-sm text-muted-foreground">看哪裡</dt>
              <dd>{row.look}</dd>
            </dl>
            <div className="mt-2 flex flex-wrap gap-2">
              {row.lessons.length === 0 && (
                <Link to="/vocab" className={`${CHIP} font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring`}>
                  單字
                </Link>
              )}
              {row.lessons.map((id) => {
                const title = titleOf(id)
                return title ? (
                  <Link
                    key={id}
                    to={`/grammar/course/${id}`}
                    aria-label={`第 ${id} 課 ${title}`}
                    className={`${CHIP} font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring`}
                  >
                    {id}
                  </Link>
                ) : (
                  <span key={id} className={`${CHIP} text-muted-foreground`}>
                    {id}
                  </span>
                )
              })}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
