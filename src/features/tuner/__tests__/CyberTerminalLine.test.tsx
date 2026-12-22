import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { CyberTerminalLine } from '@/features/tuner/CyberTerminalLine'
import { Tuner } from '@/features/tuner/Tuner'
import { TunerProvider, useTuner } from '@/features/tuner/TunerContext'
import { RouterProvider } from '@/routes/Router'

function TunerStatusDisplay() {
  const { isTunerVisible } = useTuner()
  return <div data-testid="tuner-status">{isTunerVisible ? 'VISIBLE' : 'HIDDEN'}</div>
}

describe('CyberTerminalLine Component', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('is initially hidden until keyboard input occurs', () => {
    render(
      <TunerProvider>
        <CyberTerminalLine />
        <TunerStatusDisplay />
      </TunerProvider>
    )

    expect(screen.queryByTestId('cyber-terminal-line')).not.toBeInTheDocument()
    expect(screen.getByTestId('tuner-status')).toHaveTextContent('HIDDEN')
  })

  it('wakes up when user types on the page and displays typed buffer', () => {
    render(
      <TunerProvider>
        <CyberTerminalLine />
        <TunerStatusDisplay />
      </TunerProvider>
    )

    fireEvent.keyDown(window, { key: 't' })
    fireEvent.keyDown(window, { key: 'e' })
    fireEvent.keyDown(window, { key: 's' })
    fireEvent.keyDown(window, { key: 't' })

    const terminal = screen.getByTestId('cyber-terminal-line')
    expect(terminal).toBeInTheDocument()
    expect(terminal).toHaveClass('terminal-enter', 'origin-bottom')
    expect(terminal).toHaveAttribute('data-state', 'entering')
    expect(terminal).toHaveTextContent('test')
  })

  it('handles backspace and escape keys with unified exit animation', () => {
    vi.useFakeTimers()
    render(
      <TunerProvider>
        <CyberTerminalLine />
      </TunerProvider>
    )

    fireEvent.keyDown(window, { key: 'a' })
    fireEvent.keyDown(window, { key: 'b' })
    expect(screen.getByTestId('cyber-terminal-line')).toHaveTextContent('ab')

    fireEvent.keyDown(window, { key: 'Backspace' })
    expect(screen.getByTestId('cyber-terminal-line')).toHaveTextContent('a')

    fireEvent.keyDown(window, { key: 'Escape' })
    const exiting = screen.getByTestId('cyber-terminal-line')
    expect(exiting).toHaveClass('terminal-exit', 'origin-bottom')
    expect(exiting).toHaveAttribute('data-state', 'exiting')

    act(() => {
      vi.advanceTimersByTime(340)
    })
    expect(screen.queryByTestId('cyber-terminal-line')).not.toBeInTheDocument()
  })

  it('cancels exit animation when typing resumes during the exit window', () => {
    vi.useFakeTimers()
    render(
      <TunerProvider>
        <CyberTerminalLine />
      </TunerProvider>
    )

    fireEvent.keyDown(window, { key: 'a' })
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByTestId('cyber-terminal-line')).toHaveAttribute('data-state', 'exiting')

    act(() => {
      vi.advanceTimersByTime(100)
    })
    fireEvent.keyDown(window, { key: 'z' })

    const reopened = screen.getByTestId('cyber-terminal-line')
    expect(reopened).toHaveAttribute('data-state', 'entering')
    expect(reopened).toHaveClass('terminal-enter')
    expect(reopened).toHaveTextContent('z')

    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(screen.getByTestId('cyber-terminal-line')).toBeInTheDocument()
  })

  it('executes "tuner enable" and "tuner disable" on Enter', () => {
    render(
      <TunerProvider>
        <CyberTerminalLine />
        <TunerStatusDisplay />
      </TunerProvider>
    )

    // Type "tuner enable"
    const enableCmd = 'tuner enable'
    for (const char of enableCmd) {
      fireEvent.keyDown(window, { key: char })
    }
    expect(screen.getByTestId('cyber-terminal-line')).toHaveTextContent('tuner enable')

    // Press Enter
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(screen.getByTestId('tuner-status')).toHaveTextContent('VISIBLE')

    // Type "tuner disable"
    const disableCmd = 'tuner disable'
    for (const char of disableCmd) {
      fireEvent.keyDown(window, { key: char })
    }
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(screen.getByTestId('tuner-status')).toHaveTextContent('HIDDEN')
  })

  it('stops click propagation when clicking on the terminal line', () => {
    const parentClick = vi.fn()

    render(
      <div onClick={parentClick}>
        <TunerProvider>
          <CyberTerminalLine />
        </TunerProvider>
      </div>
    )

    fireEvent.keyDown(window, { key: 'h' })
    const terminal = screen.getByTestId('cyber-terminal-line')
    fireEvent.click(terminal)

    expect(parentClick).not.toHaveBeenCalled()
  })

  it('navigates to /ui-catalog when typing "ui-catalog" and pressing Enter', () => {
    window.location.hash = ''
    render(
      <RouterProvider>
        <TunerProvider>
          <CyberTerminalLine />
        </TunerProvider>
      </RouterProvider>
    )

    for (const char of 'ui-catalog') {
      fireEvent.keyDown(window, { key: char })
    }
    fireEvent.keyDown(window, { key: 'Enter' })

    expect(window.location.hash).toBe('#/ui-catalog')
  })

  it('shifts open Tuner upward on Y-axis above terminal line without changing z-index and restores immediately on Escape exit', () => {
    vi.useFakeTimers()
    render(
      <RouterProvider>
        <TunerProvider>
          <Tuner onClose={vi.fn()} />
          <CyberTerminalLine />
        </TunerProvider>
      </RouterProvider>
    )

    const tuner = screen.getByTestId('geometry-tuner')
    expect(tuner).toHaveClass('bottom-5', 'delay-0', 'z-[60]')
    expect(tuner).not.toHaveClass('bottom-16')

    // Opening terminal via typing moves Tuner upward along Y axis in sync with vertical expansion
    fireEvent.keyDown(window, { key: 't' })
    expect(screen.getByTestId('cyber-terminal-line')).toHaveClass('terminal-enter')
    expect(tuner).toHaveClass('bottom-16', 'delay-[320ms]', 'z-[60]')
    expect(tuner).not.toHaveClass('bottom-5')

    // Dismissing terminal with Escape immediately restores Tuner back to bottom-5 while terminal exits
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByTestId('cyber-terminal-line')).toHaveClass('terminal-exit')
    expect(tuner).toHaveClass('bottom-5', 'delay-0', 'z-[60]')

    act(() => {
      vi.advanceTimersByTime(340)
    })
    expect(screen.queryByTestId('cyber-terminal-line')).not.toBeInTheDocument()
  })
})
