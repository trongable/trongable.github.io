import * as THREE from 'three'
import {
  ABOUT_SOCIAL_LINKS,
  BioParagraphSegment,
  SocialLinkSpec,
} from '@/features/about/data/aboutData'

export const BIO_TEXT_VERTEX_SHADER = `
uniform vec2 uSwellCenter;
uniform float uSwellStrength;
uniform float uSwellRadius;
uniform float uMaxBulge;
uniform float uRadialLensing;
uniform float uAspect;
uniform float uFlyProgress;

varying vec2 vUv;
varying float vSwell;
varying float vDist;

void main() {
  vUv = uv;

  vec2 delta = uv - uSwellCenter;
  vec2 scaledDelta = vec2(delta.x * uAspect, delta.y);
  float dist = length(scaledDelta);
  vDist = dist;

  // Smooth Gaussian bell mimicking an invisible black hole pushing from behind the plane
  float r = max(0.05, uSwellRadius);
  float gaussian = exp(-(dist * dist) / (2.0 * r * r));
  float swell = gaussian * uSwellStrength;
  vSwell = swell;

  vec3 displaced = position;
  // Bulge outward toward the camera
  displaced.z += swell * uMaxBulge;

  // Radial lensing expansion over the apex of the bulge
  if (dist > 0.0001 && uRadialLensing > 0.0001) {
    vec2 dir = scaledDelta / dist;
    float radialLensing = swell * (1.0 - smoothstep(0.0, r * 1.85, dist)) * uRadialLensing;
    displaced.x += dir.x * radialLensing;
    displaced.y += dir.y * radialLensing;
  }

  // Radial scatter expansion when flying out of view
  if (uFlyProgress > 0.0001) {
    vec2 centerDelta = uv - vec2(0.5, 0.5);
    displaced.x += centerDelta.x * uFlyProgress * 2.8 * uAspect;
    displaced.y += centerDelta.y * uFlyProgress * 2.2;
    displaced.z += uFlyProgress * 0.45;
  }

  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
`

export const BIO_TEXT_FRAGMENT_SHADER = `
uniform sampler2D uMap;
uniform vec3 uPrimaryColor;
uniform vec3 uHighlightColor;
uniform vec4 uLinkUvRect; // (uMin, vMin, uMax, vMax)
uniform vec4 uSocialUvRect0;
uniform vec4 uSocialUvRect1;
uniform vec4 uSocialUvRect2;
uniform float uLinkHovered;
uniform int uHoveredSocialIndex;
uniform float uSwellStrength;
uniform float uSwellRadius;
uniform float uSwellRingOpacity;
uniform float uSwellGlowOpacity;
uniform float uTextSharpness;
uniform float uGlobalOpacity;
uniform float uAspect;
uniform vec4 uContentUvRect; // (uMin, vMin, uMax, vMax)
uniform float uBackdropStrength;

varying vec2 vUv;
varying float vSwell;
varying float vDist;

bool uvInRect(vec2 uv, vec4 rect) {
  return uv.x >= rect.x && uv.x <= rect.z && uv.y >= rect.y && uv.y <= rect.w;
}

void main() {
  vec4 texel = texture2D(uMap, vUv, -0.75);
  float rawA = texel.a;

  // Adaptive sharpening: only sharpen text under active gravitational warp
  float edge = clamp(fwidth(rawA) * 0.65, 0.015, 0.22);
  float sharpA = smoothstep(0.45 - edge, 0.50 + edge, rawA);
  float swellSharpness = clamp(vSwell * 2.5, 0.0, 1.0) * clamp(uTextSharpness, 0.0, 1.0);
  float contentAlpha = mix(rawA, sharpA, swellSharpness);

  bool inLink = uvInRect(vUv, uLinkUvRect);
  bool inSocial0 = uvInRect(vUv, uSocialUvRect0);
  bool inSocial1 = uvInRect(vUv, uSocialUvRect1);
  bool inSocial2 = uvInRect(vUv, uSocialUvRect2);

  bool isHoveredSocial =
    (uHoveredSocialIndex == 0 && inSocial0) ||
    (uHoveredSocialIndex == 1 && inSocial1) ||
    (uHoveredSocialIndex == 2 && inSocial2);

  vec3 baseColor = uPrimaryColor;
  if (inLink) {
    baseColor = mix(uHighlightColor, vec3(1.0), uLinkHovered * 0.45);
  } else if (isHoveredSocial) {
    baseColor = mix(uHighlightColor, vec3(1.0), 0.35);
  }

  // Brighten subtly along the gravitational crest
  vec3 crestColor = mix(baseColor, uHighlightColor, clamp(vSwell * 0.65, 0.0, 1.0));
  if (vSwell > 0.48) {
    crestColor = mix(crestColor, vec3(1.0), (vSwell - 0.48) * 0.22);
  }

  // Optional tunable gravitational ring & core backdrop glow
  float ringDist = abs(vDist - uSwellRadius * 0.78);
  float eventRim = exp(-(ringDist * ringDist) / (2.0 * 0.045 * 0.045)) * uSwellStrength * uSwellRingOpacity;
  float coreGlow = clamp(vSwell, 0.0, 1.0) * uSwellGlowOpacity;
  float glowAlpha = clamp(eventRim + coreGlow, 0.0, 1.0);

  // Feathered translucent dark backdrop behind text & social icons (deforms with radial lensing via vUv)
  float backdropAlpha = 0.0;
  if (uBackdropStrength > 0.001 && uContentUvRect.z > uContentUvRect.x) {
    vec2 rectCenter = 0.5 * (uContentUvRect.xy + uContentUvRect.zw);
    vec2 rectHalf = 0.5 * (uContentUvRect.zw - uContentUvRect.xy);
    vec2 p = vec2((vUv.x - rectCenter.x) * uAspect, vUv.y - rectCenter.y);
    vec2 b = vec2(rectHalf.x * uAspect, rectHalf.y) + vec2(0.005, 0.005);
    vec2 q = abs(p) - b;
    float sdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.08;
    float linearFeather = 1.0 - smoothstep(-0.07, 0.25, sdf);
    float feather = pow(linearFeather, 1.55);
    float edgeGuard =
      smoothstep(0.0, 0.07, vUv.x) *
      smoothstep(1.0, 0.93, vUv.x) *
      smoothstep(0.0, 0.07, vUv.y) *
      smoothstep(1.0, 0.93, vUv.y);
    backdropAlpha = feather * edgeGuard * 0.76 * clamp(uBackdropStrength, 0.0, 1.0);
  }

  vec3 bgColor = mix(uPrimaryColor, uHighlightColor, 0.5) * 0.75;
  vec3 darkColor = vec3(0.011, 0.010, 0.015);
  float underAlpha = clamp(glowAlpha + backdropAlpha * (1.0 - glowAlpha), 0.0, 1.0);
  vec3 underRgb = underAlpha > 0.0001
    ? (bgColor * glowAlpha + darkColor * backdropAlpha * (1.0 - glowAlpha)) / underAlpha
    : darkColor;

  float outAlpha = clamp(contentAlpha + underAlpha * (1.0 - contentAlpha), 0.0, 1.0);
  float finalAlpha = outAlpha * clamp(uGlobalOpacity, 0.0, 1.0);

  if (finalAlpha < 0.004) discard;

  vec3 finalRgb = outAlpha > 0.0001
    ? (crestColor * contentAlpha + underRgb * underAlpha * (1.0 - contentAlpha)) / outAlpha
    : crestColor;

  gl_FragColor = vec4(finalRgb, finalAlpha);
  #include <colorspace_fragment>
}
`

export interface SocialUvRegion {
  id: SocialLinkSpec['id']
  url: string
  uvRect: [number, number, number, number]
}

export interface BioTextureLayout {
  texture: THREE.CanvasTexture | null
  linkUvRect: [number, number, number, number]
  contentUvRect: [number, number, number, number]
  socialRegions: SocialUvRegion[]
  aspect: number
}

interface PositionedWord {
  text: string
  x: number
  y: number
  width: number
  isLink: boolean
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawSocialGlyphAt(
  ctx: CanvasRenderingContext2D,
  id: SocialLinkSpec['id'],
  centerX: number,
  centerY: number,
  iconSize: number
): void {
  ctx.save()
  ctx.translate(centerX - iconSize * 0.5, centerY - iconSize * 0.5)
  ctx.scale(iconSize / 24, iconSize / 24)
  ctx.strokeStyle = '#ffffff'
  ctx.fillStyle = '#ffffff'
  ctx.lineWidth = 1.65
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (id === 'linkedin') {
    drawRoundedRectPath(ctx, 3.5, 3.5, 17, 17, 3.5)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(8.2, 8.3, 0.9, 0, Math.PI * 2)
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(8.2, 11.2)
    ctx.lineTo(8.2, 16.5)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(11.6, 16.5)
    ctx.lineTo(11.6, 12.6)
    ctx.quadraticCurveTo(13.7, 10.2, 15.8, 12.8)
    ctx.lineTo(15.8, 16.5)
    ctx.stroke()
  } else if (id === 'instagram') {
    drawRoundedRectPath(ctx, 3.5, 3.5, 17, 17, 4.8)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(12, 12, 3.85, 0, Math.PI * 2)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(17.1, 6.9, 0.9, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.moveTo(9, 19)
    ctx.quadraticCurveTo(4.2, 20.1, 2.2, 16.2)
    ctx.moveTo(15, 21.5)
    ctx.lineTo(15, 17.6)
    ctx.quadraticCurveTo(15.0, 16.6, 14.6, 16.1)
    ctx.quadraticCurveTo(19.8, 15.4, 20.8, 10.6)
    ctx.quadraticCurveTo(21.1, 8.0, 19.6, 6.0)
    ctx.quadraticCurveTo(20.1, 4.4, 19.5, 2.7)
    ctx.quadraticCurveTo(18.0, 2.5, 16.0, 4.0)
    ctx.quadraticCurveTo(12.5, 3.2, 9.0, 4.0)
    ctx.quadraticCurveTo(7.0, 2.5, 5.5, 2.7)
    ctx.quadraticCurveTo(4.9, 4.4, 5.4, 6.0)
    ctx.quadraticCurveTo(3.9, 8.0, 4.2, 10.6)
    ctx.quadraticCurveTo(5.2, 15.4, 10.2, 16.1)
    ctx.quadraticCurveTo(9.8, 16.6, 9.8, 17.6)
    ctx.lineTo(9.8, 21.5)
    ctx.stroke()
  }

  ctx.restore()
}

export type BioLayoutMode = 'desktop' | 'mobile-portrait' | 'mobile-landscape'

interface LayoutMetrics {
  baseWidth: number
  baseHeight: number
  targetWidth: number
  fontSize: number
  horizontalPad: number
  iconSize: number
  iconRowGap: number
  iconSpacing: number
}

const LAYOUT_METRICS: Record<BioLayoutMode, LayoutMetrics> = {
  desktop: {
    baseWidth: 1600,
    baseHeight: 1080,
    targetWidth: 2880,
    fontSize: 36,
    horizontalPad: 72,
    iconSize: 82,
    iconRowGap: 84,
    iconSpacing: 195,
  },
  'mobile-portrait': {
    baseWidth: 1080,
    baseHeight: 1420,
    targetWidth: 2160,
    fontSize: 47,
    horizontalPad: 32,
    iconSize: 106,
    iconRowGap: 92,
    iconSpacing: 235,
  },
  'mobile-landscape': {
    baseWidth: 1860,
    baseHeight: 820,
    targetWidth: 2880,
    fontSize: 44,
    horizontalPad: 36,
    iconSize: 84,
    iconRowGap: 68,
    iconSpacing: 210,
  },
}

/**
 * Renders both the multi-paragraph bio AND the 3 social icons onto a single supersampled
 * transparent CanvasTexture in `NoColorSpace` so the gravitational swell vertex shader
 * deforms text and icons uniformly on the same plane.
 */
export function buildBioCanvasTexture(
  paragraphs: BioParagraphSegment[][],
  layoutMode: BioLayoutMode = 'desktop',
  maxTextureSize: number = 4096
): BioTextureLayout {
  const m = LAYOUT_METRICS[layoutMode]
  const width = Math.min(m.targetWidth, Math.max(m.baseWidth, maxTextureSize))
  const scale = width / m.baseWidth
  const height = Math.round(m.baseHeight * scale)
  const aspect = width / height
  const fallbackRect: [number, number, number, number] = [0, 0, 0, 0]
  const fallbackSocials: SocialUvRegion[] = ABOUT_SOCIAL_LINKS.map((link) => ({
    id: link.id,
    url: link.url,
    uvRect: fallbackRect,
  }))

  if (typeof document === 'undefined') {
    return {
      texture: null,
      linkUvRect: fallbackRect,
      contentUvRect: fallbackRect,
      socialRegions: fallbackSocials,
      aspect,
    }
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return {
      texture: null,
      linkUvRect: fallbackRect,
      contentUvRect: fallbackRect,
      socialRegions: fallbackSocials,
      aspect,
    }
  }

  ctx.clearRect(0, 0, width, height)

  const fontSize = Math.round(m.fontSize * scale)
  const lineHeight = Math.round(fontSize * 1.42)
  const paragraphGap = Math.round(fontSize * 0.78)
  const horizontalPad = Math.round(m.horizontalPad * scale)
  const maxLineWidth = width - horizontalPad * 2

  ctx.font = `italic 400 ${fontSize}px "Newsreader", Georgia, Cambria, "Times New Roman", Times, serif`
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'

  interface LineEntry {
    words: PositionedWord[]
    y: number
  }

  const lines: LineEntry[] = []
  let cursorY = 0

  paragraphs.forEach((segments, pIdx) => {
    const tokens: { text: string; isLink: boolean }[] = []
    segments.forEach((seg) => {
      const isLink = Boolean(seg.href)
      if (isLink) {
        tokens.push({ text: seg.text, isLink: true })
      } else {
        const parts = seg.text.split(/(\s+)/)
        for (const part of parts) {
          if (part.length > 0) {
            tokens.push({ text: part, isLink: false })
          }
        }
      }
    })

    let currentLine: { text: string; width: number; isLink: boolean }[] = []
    let currentWidth = 0

    const flushLine = () => {
      while (currentLine.length > 0 && /^\s+$/.test(currentLine[currentLine.length - 1].text)) {
        const popped = currentLine.pop()!
        currentWidth -= popped.width
      }
      if (currentLine.length > 0) {
        let x = (width - currentWidth) * 0.5
        const positioned: PositionedWord[] = currentLine.map((w) => {
          const entry: PositionedWord = {
            text: w.text,
            x,
            y: cursorY,
            width: w.width,
            isLink: w.isLink,
          }
          x += w.width
          return entry
        })
        lines.push({ words: positioned, y: cursorY })
        cursorY += lineHeight
      }
      currentLine = []
      currentWidth = 0
    }

    for (const tok of tokens) {
      const isSpace = /^\s+$/.test(tok.text)
      if (isSpace && currentLine.length === 0) continue

      const w = ctx.measureText(tok.text).width
      if (!isSpace && currentLine.length > 0 && currentWidth + w > maxLineWidth) {
        flushLine()
      }
      if (isSpace && currentLine.length === 0) continue
      currentLine.push({ text: tok.text, width: w, isLink: tok.isLink })
      currentWidth += w
    }
    flushLine()

    if (pIdx < paragraphs.length - 1) {
      cursorY += paragraphGap
    }
  })

  // Reserve room for the coplanar social icon row beneath the last line of text
  const iconSize = Math.round(m.iconSize * scale)
  const iconRowGap = Math.round(m.iconRowGap * scale)
  const iconCenterOffsetFromLine0 = cursorY - lineHeight + iconRowGap + iconSize * 0.5
  const totalBlockHeight = Math.max(lineHeight, iconCenterOffsetFromLine0 + iconSize * 0.5)
  const topOffset = Math.round((height - totalBlockHeight) * 0.5)

  let linkMinX = Infinity
  let linkMaxX = -Infinity
  let linkMinY = Infinity
  let linkMaxY = -Infinity

  let contentMinX = Infinity
  let contentMaxX = -Infinity
  let contentMinY = Infinity
  let contentMaxY = -Infinity

  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = Math.max(2, 2.2 * scale)

  for (const line of lines) {
    const baselineY = topOffset + line.y
    for (const word of line.words) {
      ctx.fillText(word.text, word.x, baselineY)

      contentMinX = Math.min(contentMinX, word.x)
      contentMaxX = Math.max(contentMaxX, word.x + word.width)
      contentMinY = Math.min(contentMinY, baselineY - fontSize * 0.9)
      contentMaxY = Math.max(contentMaxY, baselineY + fontSize * 0.3)

      if (word.isLink) {
        const underlineY = baselineY + Math.round(7 * scale)
        ctx.beginPath()
        ctx.moveTo(word.x, underlineY)
        ctx.lineTo(word.x + word.width, underlineY)
        ctx.stroke()

        const pad = Math.round(8 * scale)
        linkMinX = Math.min(linkMinX, word.x - pad)
        linkMaxX = Math.max(linkMaxX, word.x + word.width + pad)
        linkMinY = Math.min(linkMinY, baselineY - fontSize - Math.round(4 * scale))
        linkMaxY = Math.max(linkMaxY, baselineY + Math.round(14 * scale))
      }
    }
  }

  // Draw social icons onto the same canvas directly below the bio text
  const iconCenterY = topOffset + iconCenterOffsetFromLine0
  const iconSpacing = Math.round(m.iconSpacing * scale)
  const iconHitPad = Math.round(18 * scale)

  const socialRegions: SocialUvRegion[] = ABOUT_SOCIAL_LINKS.map((link, idx) => {
    const centerX = width * 0.5 + (idx - (ABOUT_SOCIAL_LINKS.length - 1) * 0.5) * iconSpacing
    drawSocialGlyphAt(ctx, link.id, centerX, iconCenterY, iconSize)

    contentMinX = Math.min(contentMinX, centerX - iconSize * 0.5)
    contentMaxX = Math.max(contentMaxX, centerX + iconSize * 0.5)
    contentMinY = Math.min(contentMinY, iconCenterY - iconSize * 0.5)
    contentMaxY = Math.max(contentMaxY, iconCenterY + iconSize * 0.5)

    const halfBox = iconSize * 0.5 + iconHitPad
    const uMin = THREE.MathUtils.clamp((centerX - halfBox) / width, 0, 1)
    const uMax = THREE.MathUtils.clamp((centerX + halfBox) / width, 0, 1)
    const vMin = THREE.MathUtils.clamp(1 - (iconCenterY + halfBox) / height, 0, 1)
    const vMax = THREE.MathUtils.clamp(1 - (iconCenterY - halfBox) / height, 0, 1)

    return {
      id: link.id,
      url: link.url,
      uvRect: [uMin, vMin, uMax, vMax],
    }
  })

  let linkUvRect: [number, number, number, number] = fallbackRect
  if (Number.isFinite(linkMinX)) {
    const uMin = THREE.MathUtils.clamp(linkMinX / width, 0, 1)
    const uMax = THREE.MathUtils.clamp(linkMaxX / width, 0, 1)
    const vMin = THREE.MathUtils.clamp(1 - linkMaxY / height, 0, 1)
    const vMax = THREE.MathUtils.clamp(1 - linkMinY / height, 0, 1)
    linkUvRect = [uMin, vMin, uMax, vMax]
  }

  let contentUvRect: [number, number, number, number] = fallbackRect
  if (Number.isFinite(contentMinX)) {
    contentUvRect = [
      THREE.MathUtils.clamp(contentMinX / width, 0, 1),
      THREE.MathUtils.clamp(1 - contentMaxY / height, 0, 1),
      THREE.MathUtils.clamp(contentMaxX / width, 0, 1),
      THREE.MathUtils.clamp(1 - contentMinY / height, 0, 1),
    ]
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.NoColorSpace
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true

  return { texture, linkUvRect, contentUvRect, socialRegions, aspect }
}
