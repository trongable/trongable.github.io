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

  it('renders HomePage and top-right sound toggle on root path', () => {
    render(<App />)
    expect(screen.getByTestId('welcome-trigger')).toBeInTheDocument()
    expect(screen.getByTestId('sound-toggle-button')).toBeInTheDocument()
  })

  it('renders AboutPage and sound toggle on #/about', () => {
    window.location.hash = '#/about'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('about')
    expect(screen.getByTestId('sound-toggle-button')).toBeInTheDocument()
  })

  it('renders MarblesPage and sound toggle on #/marbles', () => {
    window.location.hash = '#/marbles'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('marbles')
    expect(screen.getByTestId('sound-toggle-button')).toBeInTheDocument()
  })

  it('renders MorePage and sound toggle on #/more', () => {
    window.location.hash = '#/more'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('more')
    expect(screen.getByTestId('sound-toggle-button')).toBeInTheDocument()
  })
})
