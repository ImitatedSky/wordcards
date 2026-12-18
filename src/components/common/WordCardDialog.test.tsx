import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { WordCardDialog } from './WordCardDialog'
import {
  getCardDisplayPrefs,
  setCardDisplayPrefs,
} from '@/utils/cardDisplayPrefs'
import { newCard } from '@/features/vocab/factories'

const card = newCard({ front: 'Circumscribe (v.)', back: '限制' })

function renderDialog() {
  return render(
    <MemoryRouter>
      <WordCardDialog card={card} onClose={() => {}} />
    </MemoryRouter>,
  )
}

afterEach(() => localStorage.clear())

describe('cardDisplayPrefs', () => {
  it('defaults to small size and font', () => {
    expect(getCardDisplayPrefs()).toEqual({ size: 'sm', fontSize: 'sm' })
  })

  it('persists partial updates', () => {
    setCardDisplayPrefs({ size: 'lg' })
    expect(getCardDisplayPrefs()).toEqual({ size: 'lg', fontSize: 'sm' })
    setCardDisplayPrefs({ fontSize: 'md' })
    expect(getCardDisplayPrefs()).toEqual({ size: 'lg', fontSize: 'md' })
  })

  it('falls back to defaults on corrupted storage', () => {
    localStorage.setItem('cardDisplayPrefs', '{not json')
    expect(getCardDisplayPrefs()).toEqual({ size: 'sm', fontSize: 'sm' })
    localStorage.setItem('cardDisplayPrefs', JSON.stringify({ size: 'huge' }))
    expect(getCardDisplayPrefs().size).toBe('sm')
  })
})

describe('WordCardDialog display prefs', () => {
  it('uses the small width and font by default', () => {
    renderDialog()
    const dialog = screen.getByRole('dialog', { name: '單字卡：Circumscribe' })
    expect(dialog.className).toContain('max-w-sm')
    expect(screen.getByRole('heading', { name: 'Circumscribe' }).className).toContain('text-2xl')
  })

  it('applies the configured size and font level', () => {
    setCardDisplayPrefs({ size: 'lg', fontSize: 'lg' })
    renderDialog()
    const dialog = screen.getByRole('dialog', { name: '單字卡：Circumscribe' })
    expect(dialog.className).toContain('max-w-2xl')
    expect(screen.getByRole('heading', { name: 'Circumscribe' }).className).toContain('text-4xl')
  })
})

describe('WordCardDialog 帶入字典', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('顯示字根色塊、字典音標和查字典入口，筆記裡重複的字根行拿掉', async () => {
    const shard = { transport: ["'trænspɔ:t", 'n. 運輸', '', '', 1] }
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(shard)))
    const notes = '字根：trans（穿越）+ port（搬運）\n【同義詞】carry'
    render(
      <MemoryRouter>
        <WordCardDialog card={newCard({ front: 'transport', back: '運輸', notes })} onClose={() => {}} />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('link', { name: '查字典' })).toHaveAttribute('href', '/lookup?q=transport')
    expect(screen.getByText("/'trænspɔ:t/")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /trans/ })).toHaveAttribute('href', '/lookup/roots?tab=prefixes&f=trans')
    expect(screen.queryByText(/字根：/)).not.toBeInTheDocument()
    expect(screen.getByText('【同義詞】carry')).toBeInTheDocument()
  })
})
