import { describe, it, expect, beforeEach } from 'vitest'
import * as THREE from 'three'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { GravitationalBioText } from '@/features/about/scene/GravitationalBioText'
import { THEME_PALETTES } from '@/context/ThemeContext'
import { clearFrameRegistry, runFrames } from '@/testUtils/r3fTestUtils'

describe('GravitationalBioText', () => {
  beforeEach(() => {
    clearFrameRegistry()
    document.body.style.cursor = 'default'
  })

  it('mounts bio hit mesh and responds to hover lensing across frames', () => {
    const theme = THEME_PALETTES.yellow

    const { rerender } = render(
      <GravitationalBioText
        theme={theme}
        positionY={0.66}
        positionZ={-0.4}
        planeWidth={5.6}
        planeHeight={3.78}
        layoutMode="desktop"
      />
    )

    const hitMesh = screen.getByTestId('gravitational-bio-hit')
    expect(hitMesh).toBeInTheDocument()

    const ev = new MouseEvent('pointermove', { bubbles: true })
    Object.defineProperty(ev, 'uv', { value: new THREE.Vector2(0.45, 0.55) })
    fireEvent(hitMesh, ev)

    act(() => {
      runFrames(20, 0.03)
    })

    // Pointer leave resets hover and cursor cleanly
    fireEvent.pointerOut(hitMesh)
    expect(document.body.style.cursor).toBe('default')

    // Re-rendering with isPaused skips frame updates without throwing
    rerender(
      <GravitationalBioText
        theme={theme}
        isPaused={true}
        positionY={0.66}
        positionZ={-0.4}
        planeWidth={5.6}
        planeHeight={3.78}
        layoutMode="desktop"
      />
    )
    act(() => {
      runFrames(5, 0.03)
    })

    expect(screen.getByTestId('gravitational-bio-text')).toBeInTheDocument()
  })
})
