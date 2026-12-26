import { describe, it, expect } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import { MorePage } from '@/pages/MorePage'
import { renderWithProviders } from '@/testUtils/pageTestUtils'

describe('MorePage Component', () => {
  it('renders heading and navigates back home with halo query param', () => {
    window.location.hash = '#/more'

    renderWithProviders(<MorePage />, { withLocationWatcher: true })

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('more')
    const backBtn = screen.getByRole('button', { name: /return home/i })
    expect(backBtn).toBeInTheDocument()

    fireEvent.click(backBtn)

    const watcher = screen.getByTestId('location-watcher')
    expect(watcher.getAttribute('data-search')).toContain('expanded=true')
  })
})
