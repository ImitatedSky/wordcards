import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { RootsCatalog } from './RootsCatalog'

function renderAt(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <RootsCatalog />
    </MemoryRouter>,
  )
}

describe('RootsCatalog', () => {
  it('opens the exact entry when linked from a word piece, with example meanings', async () => {
    renderAt('/lookup/roots?tab=prefixes&f=anti')
    const row = await screen.findByRole('button', { name: /^anti \/ ant/ })
    expect(row).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('against, opposite')).toBeInTheDocument()
    expect(await screen.findByText('抗體')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /antibody/ })).toHaveAttribute('href', '/lookup?q=antibody')
  })

  it('lists 60 at a time, filters by Chinese and switches category', async () => {
    const user = userEvent.setup()
    renderAt('/lookup/roots')
    await screen.findByRole('button', { name: /^duc \/ duct/ })
    expect(screen.getAllByRole('button', { expanded: false })).toHaveLength(60)
    expect(screen.getByRole('button', { name: '顯示更多' })).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: '篩選字根' }), '引導')
    expect(screen.getByRole('button', { name: /^duc \/ duct/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^mit \/ miss/ })).not.toBeInTheDocument()

    await user.clear(screen.getByRole('textbox', { name: '篩選字根' }))
    await user.click(screen.getByRole('radio', { name: '字尾' }))
    expect(await screen.findByRole('button', { name: /^able/ })).toBeInTheDocument()
  })
})
