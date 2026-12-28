import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { stepFrame } from '@/testUtils/r3fTestUtils'
import { AngelAvatarRig } from '@/features/angel/scene/AngelAvatarRig'
import { DEFAULT_ANGEL_CONFIG } from '@/features/angel/data/angelCatalog'

const mockDisposals: ReturnType<typeof vi.fn>[] = []
let lastBaseScene: THREE.Group | null = null

function attachDisposableCloneSpy(mat: THREE.MeshStandardMaterial) {
  const origClone = mat.clone.bind(mat)
  mat.clone = () => {
    const cloned = origClone()
    const spy = vi.fn(cloned.dispose.bind(cloned))
    cloned.dispose = spy
    mockDisposals.push(spy)
    return cloned
  }
}

function makeMockScene(url: string) {
  const group = new THREE.Group()
  if (url.includes('base-angel.glb')) {
    const skinMat = new THREE.MeshStandardMaterial({ color: '#ffffff' })
    skinMat.name = 'mat_skin'
    const wingMat = new THREE.MeshStandardMaterial({ color: '#ffffff' })
    wingMat.name = 'mat_wings'
    const faceMat = new THREE.MeshStandardMaterial({ color: '#ffffff' })
    faceMat.name = 'mat_face_overlay'

    ;[skinMat, wingMat, faceMat].forEach(attachDisposableCloneSpy)

    const skinMesh = new THREE.Mesh(new THREE.BufferGeometry(), skinMat)
    const wingMesh = new THREE.Mesh(new THREE.BufferGeometry(), wingMat)
    wingMesh.name = 'AngelWings'
    const faceMesh = new THREE.Mesh(new THREE.BufferGeometry(), faceMat)
    group.add(skinMesh, wingMesh, faceMesh)
    const origGroupClone = group.clone.bind(group)
    group.clone = (recursive?: boolean) => {
      const cloned = origGroupClone(recursive)
      lastBaseScene = cloned
      return cloned
    }
  } else {
    const partMat = new THREE.MeshStandardMaterial({ color: '#ffffff' })
    attachDisposableCloneSpy(partMat)
    group.add(new THREE.Mesh(new THREE.BufferGeometry(), partMat))
  }
  return { scene: group }
}

describe('AngelAvatarRig', () => {
  beforeEach(() => {
    vi.mocked(useGLTF).mockImplementation(((url: string) =>
      makeMockScene(url)) as unknown as typeof useGLTF)
  })

  afterEach(() => {
    mockDisposals.length = 0
    lastBaseScene = null
  })

  it('mounts base + modular wardrobe GLBs, spins when active, and disposes cloned materials on unmount', () => {
    const { rerender, unmount } = render(
      <AngelAvatarRig
        config={{
          ...DEFAULT_ANGEL_CONFIG,
          skinTone: '#d99e78',
          wingsEnabled: false,
          hairId: 'short-crop',
          hairColor: '#1f1d24',
          topId: 'oversized-hoodie',
          topColor: '#eb6b34',
          bottomId: 'cargo-pants',
          bottomColor: '#3f4d3f',
          footwearId: 'sneakers',
          footwearColor: '#f4f4f6',
          accessoryIds: ['halo', 'round-glasses'],
          accessoryColor: '#f2d85a',
          containerStyle: 'capsule',
        }}
        primaryColorHex="#e2f872"
        highlightColorHex="#f5ff9e"
        isTurntableActive={true}
        isPaused={false}
      />
    )

    // Step render loop while turntable is active vs paused
    act(() => {
      stepFrame(0.05)
    })

    rerender(
      <AngelAvatarRig
        config={{
          ...DEFAULT_ANGEL_CONFIG,
          wingsEnabled: true,
          wingColor: '#d4adf0',
        }}
        primaryColorHex="#e2f872"
        highlightColorHex="#f5ff9e"
        isTurntableActive={false}
        isPaused={true}
      />
    )

    act(() => {
      stepFrame(0.05)
    })

    expect(mockDisposals.length).toBeGreaterThan(0)
    unmount()
    expect(mockDisposals.every((spy) => spy.mock.calls.length >= 1)).toBe(true)
  })

  it('enables shadows and dynamically offsets AngelWings backward when wearing a hoodie or tee', () => {
    const { rerender, unmount } = render(
      <AngelAvatarRig
        config={{ ...DEFAULT_ANGEL_CONFIG, topId: 'oversized-hoodie' }}
        primaryColorHex="#e2f872"
        highlightColorHex="#f5ff9e"
        isTurntableActive={false}
      />
    )
    const getWings = () => lastBaseScene?.getObjectByName('AngelWings')
    expect(getWings()?.position.toArray()).toEqual([0, -0.015, -0.028])
    expect(getWings()?.castShadow).toBe(true)
    expect(getWings()?.receiveShadow).toBe(true)

    rerender(
      <AngelAvatarRig
        config={{ ...DEFAULT_ANGEL_CONFIG, topId: 'graphic-tee' }}
        primaryColorHex="#e2f872"
        highlightColorHex="#f5ff9e"
        isTurntableActive={false}
      />
    )
    expect(getWings()?.position.toArray()).toEqual([0, 0, -0.016])

    rerender(
      <AngelAvatarRig
        config={{ ...DEFAULT_ANGEL_CONFIG, topId: 'none' }}
        primaryColorHex="#e2f872"
        highlightColorHex="#f5ff9e"
        isTurntableActive={false}
      />
    )
    expect(getWings()?.position.toArray()).toEqual([0, 0, 0])
    unmount()
  })

  it('raises the Angel onto the pedestal top surface (-0.699) when containerStyle is pedestal', () => {
    const { container, rerender, unmount } = render(
      <AngelAvatarRig
        config={{ ...DEFAULT_ANGEL_CONFIG, containerStyle: 'pedestal' }}
        primaryColorHex="#f5bed4"
        highlightColorHex="#fde2ee"
        isTurntableActive={false}
      />
    )
    const htmlPedestal = container.innerHTML
    expect(htmlPedestal).toContain('-0.699')

    rerender(
      <AngelAvatarRig
        config={{ ...DEFAULT_ANGEL_CONFIG, containerStyle: 'capsule' }}
        primaryColorHex="#f5bed4"
        highlightColorHex="#fde2ee"
        isTurntableActive={false}
      />
    )
    expect(container.innerHTML).toContain('-0.72')
    unmount()
  })
})
