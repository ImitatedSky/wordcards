import { useState } from 'react'
import { useTags } from './hooks'
import { TagChip } from '@/components/common/TagChip'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function TagManager() {
  const { tags, loading, create, rename, remove } = useTags()
  const [newName, setNewName] = useState('')
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (loading) {
    return <p className="text-sm text-muted-foreground">載入中…</p>
  }

  const handleCreate = async () => {
    const name = newName.trim()
    if (!name) return
    setError(null)
    try {
      await create(name)
      setNewName('')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const handleRename = async (id: string) => {
    const name = renameValue.trim()
    if (!name) return
    setError(null)
    try {
      await rename(id, name)
      setRenamingId(null)
      setRenameValue('')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const handleRemove = async (id: string) => {
    setError(null)
    try {
      await remove(id)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">標籤</h2>

      <div className="flex gap-2">
        <Input
          type="text"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          placeholder="標籤名稱"
          aria-label="標籤名稱"
        />
        <Button type="button" className="h-11" onClick={handleCreate} disabled={!newName.trim()}>
          新增
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <ul className="divide-y divide-border rounded-xl bg-secondary">
        {tags.map(tag => (
          <li key={tag.id} className="flex min-h-14 flex-wrap items-center gap-1 px-4 py-1.5">
            {renamingId === tag.id ? (
              <>
                <Input
                  type="text"
                  value={renameValue}
                  onChange={e => setRenameValue(e.target.value)}
                  aria-label={`重新命名 ${tag.name}`}
                  className="mr-1 min-w-32 flex-1"
                  autoFocus
                />
                <Button type="button" className="h-11" onClick={() => handleRename(tag.id)}>
                  儲存
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11"
                  onClick={() => { setRenamingId(null); setRenameValue('') }}
                >
                  取消
                </Button>
              </>
            ) : (
              <>
                <TagChip tag={tag} className="mr-auto" />
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11"
                  onClick={() => { setRenamingId(tag.id); setRenameValue(tag.name) }}
                >
                  重新命名
                </Button>
                {!tag.builtIn && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 text-destructive"
                    onClick={() => handleRemove(tag.id)}
                    aria-label={`刪除 ${tag.name}`}
                  >
                    刪除
                  </Button>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
