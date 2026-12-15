import type React from 'react'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import type { MarblesSceneParams } from '@/features/marbles/data/marblesTunerConfig'
import { MARBLE_TEXTURE_MAX_DIM, loadMarbleTexture } from '@/features/marbles/loaders/marbleTextureLoader'
import {
  MarbleTextureUploadQueue,
  MarbleUploadQueueItem,
  disposeMarbleTexture,
} from '@/features/marbles/loaders/marbleUploadQueue'
import {
  OrnamentMarbleUniforms,
  configureMarbleTexture,
  setMarbleMapUniform,
  syncMarbleParamsUniforms,
  syncMarbleThemeUniform,
} from '@/features/marbles/shaders/ornamentMarbleShader'

interface UseMarbleSlotTextureOptions {
  slotIndex: number
  spec: MarbleSpec
  theme: ThemeColor
  params: MarblesSceneParams
  maxAnisotropy: number
  uploadQueue?: MarbleTextureUploadQueue
  uniforms: OrnamentMarbleUniforms
  localMatRef: React.RefObject<THREE.ShaderMaterial | null>
  onTexMount?: (idx: number, tex: THREE.Texture | null) => void
  onTextureQueued?: () => void
}

/**
 * Manages asynchronous bitmap decode, budgeted GPU upload queue staging, uniform syncing,
 * and explicit WebGL/ImageBitmap disposal for a single marble slot.
 */
export function useMarbleSlotTexture({
  slotIndex,
  spec,
  theme,
  params,
  maxAnisotropy,
  uploadQueue,
  uniforms,
  localMatRef,
  onTexMount,
  onTextureQueued,
}: UseMarbleSlotTextureOptions): void {
  const texRef = useRef<THREE.Texture | null>(null)
  const onTexMountRef = useRef(onTexMount)
  onTexMountRef.current = onTexMount
  const onTextureQueuedRef = useRef(onTextureQueued)
  onTextureQueuedRef.current = onTextureQueued
  const slotIndexRef = useRef(slotIndex)
  slotIndexRef.current = slotIndex

  useEffect(() => {
    onTexMountRef.current?.(slotIndex, texRef.current)
  }, [slotIndex])

  useEffect(() => {
    let active = true
    let queuedItem: MarbleUploadQueueItem | null = null
    const maxDimension =
      params.marbleTextureQuality === 'full' ? null : MARBLE_TEXTURE_MAX_DIM

    const commitTexture = (loadedTex: THREE.Texture) => {
      if (!active) {
        disposeMarbleTexture(loadedTex)
        return
      }
      const prevTex = texRef.current
      texRef.current = loadedTex
      onTexMountRef.current?.(slotIndexRef.current, loadedTex)
      setMarbleMapUniform(uniforms, localMatRef.current, loadedTex)
      if (prevTex && prevTex !== loadedTex) {
        disposeMarbleTexture(prevTex)
      }
    }

    const cancelLoad = loadMarbleTexture(spec.imageUrl, {
      maxAnisotropy,
      configureTexture: configureMarbleTexture,
      priority: slotIndexRef.current,
      maxDimension,
      imageWidth: spec.imageWidth,
      imageHeight: spec.imageHeight,
      imageAspect: spec.imageAspect,
      onLoaded: (loadedTex, usedFastPath) => {
        if (!active) {
          disposeMarbleTexture(loadedTex)
          return
        }
        if (usedFastPath && uploadQueue) {
          const item: MarbleUploadQueueItem = {
            priority: slotIndexRef.current,
            texture: loadedTex,
            onCommitted: () => {
              queuedItem = null
              commitTexture(loadedTex)
            },
            onCancel: () => {
              queuedItem = null
            },
          }
          queuedItem = item
          uploadQueue.enqueue(item)
          onTextureQueuedRef.current?.()
        } else {
          commitTexture(loadedTex)
        }
      },
    })

    return () => {
      active = false
      cancelLoad()
      if (queuedItem) {
        uploadQueue?.remove(queuedItem)
        disposeMarbleTexture(queuedItem.texture)
        queuedItem = null
      }
      onTexMountRef.current?.(slotIndexRef.current, null)
      setMarbleMapUniform(uniforms, localMatRef.current, null)
      disposeMarbleTexture(texRef.current)
      texRef.current = null
    }
  }, [
    spec.imageUrl,
    spec.imageWidth,
    spec.imageHeight,
    spec.imageAspect,
    maxAnisotropy,
    params.marbleTextureQuality,
    uploadQueue,
    uniforms,
    localMatRef,
  ])

  useEffect(() => {
    syncMarbleThemeUniform(uniforms, localMatRef.current, theme.primary)
    syncMarbleParamsUniforms(uniforms, localMatRef.current, spec, params)
  }, [theme.primary, params, spec.imageAspect, spec.swirlPhase, spec, uniforms, localMatRef])
}
