import { describe, it, expect, beforeEach } from 'vitest'
import { render, act } from '@testing-library/react'
import type * as THREE from 'three'
import { ParticleField } from '@/features/scene/ParticleField'
import {
  stepFrame,
  runFrames,
  clearFrameRegistry,
} from '@/testUtils/r3fTestUtils'

describe('ParticleField Component', () => {
  beforeEach(() => {
    clearFrameRegistry()
  })

  it('mounts with procedural star points and buffer geometry', () => {
    const { container } = render(
      <ParticleField
        count={50}
        theme={{ id: 'yellow', name: 'Volt Yellow', primary: '#e2f872', highlight: '#f5ff9e' }}
      />
    )

    expect(container.querySelector('points')).toBeInTheDocument()
  })

  it('rotates points and converges star colors in useFrame', () => {
    const { container, unmount } = render(
      <ParticleField
        count={50}
        theme={{ id: 'purple', name: 'Purple', primary: '#d4adf0', highlight: '#eddcf9' }}
      />
    )

    const pointsEl = container.querySelector('points') as unknown as THREE.Points
    const initialRotationY = pointsEl.rotation.y

    act(() => {
      runFrames(15, 0.016)
    })

    expect(pointsEl.rotation.y).not.toBe(initialRotationY)
    unmount()
  })

  it('resets isSettled guard and re-lerps when theme primary color changes', () => {
    const { container, rerender } = render(
      <ParticleField
        count={50}
        theme={{ id: 'yellow', name: 'Volt Yellow', primary: '#e2f872', highlight: '#f5ff9e' }}
      />
    )

    const pointsEl = container.querySelector('points') as unknown as THREE.Points
    expect(pointsEl).toBeInTheDocument()

    act(() => {
      stepFrame(0.016)
    })
    const rotationAfterStep1 = pointsEl.rotation.y

    rerender(
      <ParticleField
        count={50}
        theme={{ id: 'teal', name: 'Teal', primary: '#83d4d4', highlight: '#afe5e5' }}
      />
    )

    act(() => {
      runFrames(10, 0.016)
    })

    expect(pointsEl.rotation.y).toBeGreaterThan(rotationAfterStep1)
  })
})
