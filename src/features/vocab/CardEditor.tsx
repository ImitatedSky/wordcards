import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cardFields, lookupAll } from '@/features/lookup/fill'

export type CardEditorValues = {
  front: string
  back: string
  example: string
  pronunciation: string
  notes: string
}

type Props = {
  mode: 'create' | 'edit'
  initial?: Partial<CardEditorValues>
  onSave: (values: CardEditorValues) => void
  onCancel: () => void
}

export function CardEditor({ mode, initial, onSave, onCancel }: Props) {
  const [front, setFront] = useState(initial?.front ?? '')
  const [back, setBack] = useState(initial?.back ?? '')
  const [example, setExample] = useState(initial?.example ?? '')
  const [pronunciation, setPronunciation] = useState(initial?.pronunciation ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [errors, setErrors] = useState<string[]>([])
  const [lookupNote, setLookupNote] = useState('')

  // 輸入英文後自動帶入中文、音標、字根；只填空白的欄位，不蓋掉使用者打的字
  async function fillFromDict() {
    const word = front.trim()
    if (!word || !/^[a-z][a-z' -]*$/i.test(word)) return
    try {
      const f = cardFields(await lookupAll(word))
      if (!f.back && !f.notes) return setLookupNote('字典裡找不到這個字')
      setBack((v) => v || f.back)
      setPronunciation((v) => v || f.pronunciation)
      setNotes((v) => v || f.notes)
      setLookupNote(f.back ? '已從字典帶入，可以再修改' : '字典沒有中文，只帶入字根')
    } catch {
      setLookupNote('字典還沒下載好，連上網路後再試')
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs: string[] = []
    if (!front.trim()) errs.push('正面 必填')
    if (!back.trim()) errs.push('背面 必填')
    if (errs.length > 0) {
      setErrors(errs)
      return
    }
    setErrors([])
    onSave({ front: front.trim(), back: back.trim(), example, pronunciation, notes })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-xl font-bold">{mode === 'create' ? '新增單字' : '編輯單字'}</h2>
      <div className="space-y-1.5">
        <Label htmlFor="card-front">正面</Label>
        <div className="flex gap-2">
          <Input
            id="card-front"
            aria-label="正面"
            value={front}
            onChange={(e) => setFront(e.target.value)}
            onBlur={() => {
              if (!back.trim()) void fillFromDict()
            }}
          />
          <Button type="button" variant="outline" className="h-11" onClick={fillFromDict}>
            查字典帶入
          </Button>
        </div>
        <p role="status" className="text-sm text-muted-foreground">
          {lookupNote}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="card-back">背面</Label>
        <Input id="card-back" aria-label="背面" value={back} onChange={(e) => setBack(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="card-example">例句</Label>
        <Input id="card-example" aria-label="例句" value={example} onChange={(e) => setExample(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="card-pronunciation">發音</Label>
        <Input
          id="card-pronunciation"
          aria-label="發音"
          value={pronunciation}
          onChange={(e) => setPronunciation(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="card-notes">備註</Label>
        <textarea
          id="card-notes"
          aria-label="備註"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="block min-h-24 w-full rounded-lg border border-input bg-card px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      {errors.length > 0 && (
        <div role="alert" className="text-sm text-destructive">
          {errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" className="h-11" onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" className="h-11">
          儲存
        </Button>
      </div>
    </form>
  )
}
