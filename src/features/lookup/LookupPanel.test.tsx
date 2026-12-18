import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { StorageProvider } from '@/storage/StorageProvider'
import { IndexedDBStorage } from '@/storage/indexedDBStorage'
import { LookupPanel } from './LookupPanel'

describe('LookupPanel', () => {
  let storage: IndexedDBStorage

  beforeEach(async () => {
    storage = new IndexedDBStorage()
    await storage.ready()
    const shard = { cat: ['kæt', 'n. 貓', '', '', 1], cab: ['kæb', 'n. 計程車', '', '', 2] }
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(shard)))
  })

  afterEach(async () => {
    vi.unstubAllGlobals()
    await storage.close()
  })

  it('keeps a single search box when looking up one word after another', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/lookup?q=cat']}>
        <StorageProvider storage={storage}>
          <LookupPanel />
        </StorageProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByText('n. 貓')).toBeInTheDocument()

    const box = screen.getByRole('combobox', { name: '查單字' })
    await user.clear(box)
    await user.type(box, 'cab{Enter}')

    expect(await screen.findByText('n. 計程車')).toBeInTheDocument()
    expect(screen.getAllByRole('combobox', { name: '查單字' })).toHaveLength(1)
    expect(screen.queryByText('n. 貓')).not.toBeInTheDocument()
  })
})
