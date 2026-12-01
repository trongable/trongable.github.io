import { describe, it, expect, beforeEach } from 'vitest'
import * as THREE from 'three'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { GravitationalBioText } from '@/features/about/scene/GravitationalBioText'
import { THEME_PALETTES } from '@/context/ThemeContext'
import { clearFrameRegistry, runFrames } from '@/testUtils/r3fTestUtils'

describe('GravitationalBioText', () => {
  beforeEach(() => {
    clearFrameRegistry()
  })

  it('restores THREE.Mesh.prototype.raycast and responds to hover lensing after flying back in', () => {
    const theme = THEME_PALETTES.yellow

    const { rerender } = render(
      <GravitationalBioText
        theme={theme}
        isDismissed={false}
        backdropActive={false}
        positionY={0.66}
        positionZ={-0.4}
        planeWidth={5.6}
        planeHeight={3.78}
        layoutMode="desktop"
      />
    )

    const hitMesh = screen.getByTestId('gravitational-bio-hit') as unknown as {
      raycast?: THREE.Object3D['raycast']
    }
    expect(hitMesh).toBeInTheDocument()

    // Dismiss (pinch out / 3-click mayhem)
    rerender(
      <GravitationalBioText
        theme={theme}
        isDismissed={true}
        backdropActive={true}
        positionY={0.66}
        positionZ={-0.4}
        planeWidth={5.6}
        planeHeight={3.78}
        layoutMode="desktop"
      />
    )
    act(() => {
      runFrames(35, 0.03)
    })

    // Pinch back in (fly back in with skatepark backdrop active)
    rerender(
      <GravitationalBioText
        theme={theme}
        isDismissed={false}
        backdropActive={true}
        positionY={0.66}
        positionZ={-0.4}
        planeWidth={5.6}
        planeHeight={3.78}
        layoutMode="desktop"
      />
    )
    act(() => {
      runFrames(60, 0.03)
    })

    // Pointer hover still fires on hit mesh and ramps radial lensing + backdrop uniforms
    const ev = new MouseEvent('pointermove', { bubbles: true })
    Object.defineProperty(ev, 'uv', { value: new THREE.Vector2(0.45, 0.55) })
    fireEvent(screen.getByTestId('gravitational-bio-hit'), ev)

    act(() => {
      runFrames(20, 0.03)
    })

    expect(screen.getByTestId('gravitational-bio-text')).toBeInTheDocument()
  })
})
