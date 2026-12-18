import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StorageProvider } from '@/storage/StorageProvider'
import { IndexedDBStorage } from '@/storage/indexedDBStorage'
import { newCard, newDeck } from '@/features/vocab/factories'
import { NotifySettings } from './NotifySettings'

async function freshStorage(): Promise<IndexedDBStorage> {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase('english-app')
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
  const s = new IndexedDBStorage()
  await s.ready()
  return s
}

/** 模擬 Android 注入的 window.RoutinaNotify，把收到的東西記下來 */
function fakeBridge() {
  const state = { rules: '[]', decks: '{}' }
  const bridge = {
    getRules: vi.fn(() => state.rules),
    setRules: vi.fn((json: string) => {
      state.rules = json
      return 'ok'
    }),
    syncDecks: vi.fn((json: string) => {
      state.decks = json
      return 'ok'
    }),
    permission: vi.fn(() => 'granted'),
    requestPermission: vi.fn(),
    sendTest: vi.fn(() => 'posted'),
  }
  window.RoutinaNotify = bridge
  return { bridge, state }
}

describe('NotifySettings', () => {
  let storage: IndexedDBStorage

  beforeEach(async () => {
    storage = await freshStorage()
    const deck = newDeck({ name: '高中7000 LV1' })
    deck.cards = [newCard({ front: 'ability (n.)', back: '能力' })]
    await storage.saveDeck(deck)
  })

  afterEach(async () => {
    delete window.RoutinaNotify
    await storage.close()
  })

  function renderIt() {
    render(
      <StorageProvider storage={storage}>
        <NotifySettings />
      </StorageProvider>,
    )
  }

  it('adds a rule, hands it to the app and syncs the chosen deck', async () => {
    const user = userEvent.setup()
    const { bridge, state } = fakeBridge()
    renderIt()

    await user.click(await screen.findByRole('button', { name: /新增通知/ }))
    await user.click(screen.getByRole('button', { name: '多一個' }))
    await user.click(screen.getByRole('button', { name: '儲存' }))

    expect(bridge.setRules).toHaveBeenCalledTimes(1)
    const [rule] = JSON.parse(state.rules)
    expect(rule).toMatchObject({ enabled: true, count: 3, timing: { kind: 'daily', time: '08:00' } })
    expect(screen.getByText('每天 08:00')).toBeInTheDocument()

    await waitFor(() => expect(bridge.syncDecks).toHaveBeenCalled())
    const decks = JSON.parse(state.decks)
    expect(Object.values(decks)).toEqual([{ name: '高中7000 LV1', cards: [['ability (n.)', '能力', 0]] }])
  })

  it('a daily-words rule hides the deck picker, saves no decks and works without any deck', async () => {
    const user = userEvent.setup()
    const { state } = fakeBridge()
    for (const d of await storage.listDecks()) await storage.deleteDeck(d.id)
    renderIt()

    await user.click(await screen.findByRole('button', { name: /新增通知/ }))
    screen.getByRole('radiogroup', { name: '通知內容' })
    expect(screen.getByRole('radio', { name: '每日單字' })).toBeChecked()
    expect(screen.queryByText('牌組')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '儲存' }))

    expect(JSON.parse(state.rules)[0]).toMatchObject({ content: 'today', deckIds: [], count: 2 })
    expect(screen.getByText('每日單字 2 個')).toBeInTheDocument()
  })

  it('switching a rule to daily words keeps its decks but stops syncing them', async () => {
    const user = userEvent.setup()
    const { state } = fakeBridge()
    renderIt()

    await user.click(await screen.findByRole('button', { name: /新增通知/ }))
    await user.click(screen.getByRole('radio', { name: '每日單字' }))
    await user.click(screen.getByRole('button', { name: '儲存' }))

    const rule = JSON.parse(state.rules)[0]
    expect(rule.content).toBe('today')
    expect(rule.deckIds).toHaveLength(1)
    await waitFor(() => expect(state.decks).toBe('{}'))
  })

  it('test-send reports the result and delete removes the rule', async () => {
    const user = userEvent.setup()
    const { state } = fakeBridge()
    renderIt()
    await user.click(await screen.findByRole('button', { name: /新增通知/ }))
    await user.click(screen.getByRole('button', { name: '儲存' }))

    await user.click(screen.getByRole('button', { name: /試發一則/ }))
    expect(screen.getByRole('status')).toHaveTextContent('已發出')

    await user.click(screen.getByRole('button', { name: /刪除/ }))
    expect(JSON.parse(state.rules)).toEqual([])
  })

  it('an interval rule with the window reversed cannot be saved', async () => {
    const user = userEvent.setup()
    fakeBridge()
    renderIt()
    await user.click(await screen.findByRole('button', { name: /新增通知/ }))
    await user.click(screen.getByRole('radio', { name: '每隔幾小時' }))
    await user.selectOptions(screen.getByLabelText('開始'), '20')
    await user.selectOptions(screen.getByLabelText('結束'), '8')
    expect(screen.getByRole('alert')).toHaveTextContent('開始時間要早於結束時間')
    expect(screen.getByRole('button', { name: '儲存' })).toBeDisabled()
  })

  it('asks for permission when a rule is saved while notifications are off', async () => {
    const user = userEvent.setup()
    const { bridge } = fakeBridge()
    bridge.permission.mockReturnValue('denied')
    renderIt()
    await user.click(await screen.findByRole('button', { name: /新增通知/ }))
    await user.click(screen.getByRole('button', { name: '儲存' }))
    expect(bridge.requestPermission).toHaveBeenCalled()
    expect(screen.getByText(/通知權限沒開/)).toBeInTheDocument()
  })
})
