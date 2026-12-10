import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MorePage } from '@/pages/MorePage'
import { RouterProvider } from '@/routes/Router'
import { LocationWatcher } from '@/testUtils/pageTestUtils'

describe('MorePage Component', () => {
  afterEach(() => {
    window.location.hash = ''
  })
  it('renders heading and navigates back home with halo query param', () => {
    window.location.hash = '#/more'

    render(
      <RouterProvider>
        <LocationWatcher />
        <MorePage />
      </RouterProvider>
    )

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('more')
    const backBtn = screen.getByRole('button', { name: /return home/i })
    expect(backBtn).toBeInTheDocument()

    fireEvent.click(backBtn)

    const watcher = screen.getByTestId('location-watcher')
    expect(watcher.getAttribute('data-search')).toContain('expanded=true')
  })
})
