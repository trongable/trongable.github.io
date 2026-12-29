import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from '@/App'

vi.mock('@/features/scene/SceneContainer', () => ({
  SceneContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="mock-scene-container">{children}</div>
  ),
}))

vi.mock('@/features/topologies/GeometryDispatcher', () => ({
  GeometryDispatcher: () => <div data-testid="mock-geometry-dispatcher" />,
}))

describe('App Component', () => {
  beforeEach(() => {
    window.location.hash = ''
  })

  it('renders HomePage and icon-only top-right sound toggle on root path', () => {
    render(<App />)
    expect(screen.getByTestId('welcome-trigger')).toBeInTheDocument()
    const toggle = screen.getByTestId('sound-toggle-button')
    expect(toggle).toBeInTheDocument()
    expect(toggle.textContent).toBe('')
  })

  it('renders AboutPage and icon-only sound toggle on #/about', () => {
    window.location.hash = '#/about'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('about')
    const toggle = screen.getByTestId('sound-toggle-button')
    expect(toggle).toBeInTheDocument()
    expect(toggle.textContent).toBe('')
  })

  it('renders MarblesPage and icon-only sound toggle on #/marbles', () => {
    window.location.hash = '#/marbles'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('marbles')
    const toggle = screen.getByTestId('sound-toggle-button')
    expect(toggle).toBeInTheDocument()
    expect(toggle.textContent).toBe('')
  })

  it('renders MorePage and icon-only sound toggle on #/more', () => {
    window.location.hash = '#/more'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('more')
    const toggle = screen.getByTestId('sound-toggle-button')
    expect(toggle).toBeInTheDocument()
    expect(toggle.textContent).toBe('')
  })
})
