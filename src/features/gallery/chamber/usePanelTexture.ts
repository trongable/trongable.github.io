import type React from 'react'
import { useState, useEffect } from 'react'
import * as THREE from 'three'
import { createFallbackPanelTexture } from '@/features/gallery/chamber/panelShader'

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
 * mipmapping, and anisotropy, immediately installing a fallback canvas texture
 * and syncing `uMap`/`uHasMap` uniforms.
 */
export function usePanelTexture({
  thumbnailUrl,
  imageUrl,
  maxAnisotropy,
  screenUniforms,
  screenMatRef,
}: UsePanelTextureOptions): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    let active = true
    const fallbackTex = createFallbackPanelTexture()
    if (fallbackTex && active) setTexture(fallbackTex)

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
          setTexture(loadedTex)
        },
        undefined,
        () => {}
      )
    }

    return () => {
      active = false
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
