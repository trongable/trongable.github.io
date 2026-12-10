import type React from 'react'
import { useState, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { createCanvas2DTexture } from '@/utils/webglUtils'

function createFallbackPanelTexture(): THREE.CanvasTexture | null {
  try {
    return createCanvas2DTexture(
      320,
      180,
      (ctx) => {
        ctx.fillStyle = '#17161d'
        ctx.fillRect(0, 0, 320, 180)
        ctx.strokeStyle = '#2a2836'
        ctx.lineWidth = 1
        for (let x = 0; x < 320; x += 32) {
          ctx.beginPath()
          ctx.moveTo(x, 0)
          ctx.lineTo(x, 180)
          ctx.stroke()
        }
        for (let y = 0; y < 180; y += 18) {
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.lineTo(320, y)
          ctx.stroke()
        }
      },
      { colorSpace: THREE.NoColorSpace }
    )
  } catch {
    return null
  }
}

interface UsePanelTextureOptions {
  thumbnailUrl?: string
  imageUrl: string
  maxAnisotropy: number
  screenUniforms: {
    uMap: { value: THREE.Texture | null }
    uHasMap: { value: boolean }
  }
  screenMatRef: React.RefObject<THREE.ShaderMaterial | null>
}

/**
 * Loads a gallery panel texture with raw sRGB passthrough (`NoColorSpace`),
 * mipmapping, and anisotropy, immediately installing a fallback canvas texture,
 * syncing `uMap`/`uHasMap` uniforms, and owning explicit GPU disposal.
 */
export function usePanelTexture({
  thumbnailUrl,
  imageUrl,
  maxAnisotropy,
  screenUniforms,
  screenMatRef,
}: UsePanelTextureOptions): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)
  const activeTextureRef = useRef<THREE.Texture | null>(null)

  useEffect(() => {
    let active = true

    const installTexture = (nextTex: THREE.Texture) => {
      const prevTex = activeTextureRef.current
      activeTextureRef.current = nextTex
      setTexture(nextTex)
      if (prevTex && prevTex !== nextTex) {
        prevTex.dispose()
      }
    }

    const fallbackTex = createFallbackPanelTexture()
    if (fallbackTex && active) {
      installTexture(fallbackTex)
    }

    if (typeof Image !== 'undefined') {
      const loader = new THREE.TextureLoader()
      loader.setCrossOrigin('anonymous')
      const targetUrl = thumbnailUrl || imageUrl
      loader.load(
        targetUrl,
        (loadedTex) => {
          if (!active) {
            loadedTex.dispose()
            return
          }
          // Keep NoColorSpace (GL_RGBA8) so GPU mipmaps average in sRGB space without linear-light shadow lifting
          loadedTex.colorSpace = THREE.NoColorSpace
          loadedTex.generateMipmaps = true
          loadedTex.minFilter = THREE.LinearMipmapLinearFilter
          loadedTex.magFilter = THREE.LinearFilter
          loadedTex.anisotropy = maxAnisotropy
          installTexture(loadedTex)
        },
        undefined,
        () => {}
      )
    }

    return () => {
      active = false
      if (activeTextureRef.current) {
        activeTextureRef.current.dispose()
        activeTextureRef.current = null
      }
    }
  }, [thumbnailUrl, imageUrl, maxAnisotropy])

  useEffect(() => {
    screenUniforms.uMap.value = texture
    screenUniforms.uHasMap.value = Boolean(texture)
    if (screenMatRef.current?.uniforms) {
      screenMatRef.current.uniforms.uMap.value = texture
      screenMatRef.current.uniforms.uHasMap.value = Boolean(texture)
    }
  }, [texture, screenUniforms, screenMatRef])

  return texture
}
