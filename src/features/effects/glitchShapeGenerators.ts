/**
 * Pure orthogonal (90-degree) blocky shape and sky-exclusion clipPath generators
 * for `GpuGlitchOverlay` and `CerebroGlitchStorm`.
 */

export interface GlitchShape {
  clipPath?: string
  top: string
  left: string
  width: string
  height: string
}

export interface SkyExcludeRect {
  top: number
  left: number
  right: number
  bottom: number
}

export interface BlockyShapeOptions {
  excludeRectPercent?: SkyExcludeRect | null
}

/**
 * Builds an evenodd orthogonal polygon clipPath punching out `excludeRectPercent`
 * so sky glitch artifacts never appear over or behind protected content.
 */
export function buildSkyExcludeClipPath(
  rect: SkyExcludeRect | null | undefined
): string | undefined {
  if (!rect) return undefined
  const t = Math.max(0, Math.min(100, Math.round(rect.top * 10) / 10))
  const l = Math.max(0, Math.min(100, Math.round(rect.left * 10) / 10))
  const r = Math.max(l, Math.min(100, Math.round(rect.right * 10) / 10))
  const b = Math.max(t, Math.min(100, Math.round(rect.bottom * 10) / 10))
  return `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${l}% ${t}%, ${r}% ${t}%, ${r}% ${b}%, ${l}% ${b}%, ${l}% ${t}%)`
}

function fullBoundsShape(clipPath?: string): GlitchShape {
  return clipPath
    ? { clipPath, top: '0%', left: '0%', width: '100%', height: '100%' }
    : { top: '0%', left: '0%', width: '100%', height: '100%' }
}

function randRound(min: number, span: number): number {
  return Math.round(min + Math.random() * span)
}

function generateSkyMarginShape(exclude: SkyExcludeRect): GlitchShape {
  const bandChoice = Math.random()
  const topBandH = Math.max(8, Math.round(exclude.top))
  const bottomBandY = Math.min(92, Math.round(exclude.bottom))
  const bottomBandH = Math.max(8, 100 - bottomBandY)

  if (bandChoice < 0.38) {
    // Upper sky chunky bar + stepped ledge
    const x1 = randRound(5, 25)
    const x2 = Math.round(Math.min(95, x1 + 35 + Math.random() * 40))
    const yMid = Math.max(6, Math.round(topBandH * 0.55))
    const poly = `polygon(${x1}% 0%, ${x2}% 0%, ${x2}% ${yMid}%, 100% ${yMid}%, 100% ${topBandH}%, 0% ${topBandH}%, 0% ${yMid}%, ${x1}% ${yMid}%)`
    return fullBoundsShape(poly)
  }
  if (bandChoice < 0.72) {
    // Lower sky rectilinear sweep (below icons/text)
    const left = Math.round(Math.random() * 25)
    const width = Math.round(60 + Math.random() * (98 - left - 60))
    return {
      top: `${bottomBandY}%`,
      left: `${left}%`,
      width: `${width}%`,
      height: `${bottomBandH}%`,
    }
  }
  // Full-sky outer takeover (outer sky clipPath carves the protected center cleanly)
  return fullBoundsShape()
}

function generateFullscreenBlockyShape(): GlitchShape {
  const shapeType = Math.random()

  // 1. Multi-Tier Stepped Staircase Blocks (~40% of triggers)
  if (shapeType < 0.40) {
    const quadrant = Math.floor(Math.random() * 4)

    if (quadrant === 0) {
      const x1 = randRound(25, 20)
      const x2 = randRound(x1 + 20, 20)
      const y1 = randRound(20, 25)
      const y2 = randRound(y1 + 25, 20)
      return fullBoundsShape(
        `polygon(${x1}% 100%, ${x1}% ${y2}%, ${x2}% ${y2}%, ${x2}% ${y1}%, 100% ${y1}%, 100% 100%)`
      )
    } else if (quadrant === 1) {
      const x1 = randRound(35, 25)
      const x2 = randRound(x1 + 20, 20)
      const y1 = randRound(20, 25)
      const y2 = randRound(y1 + 25, 20)
      return fullBoundsShape(
        `polygon(0% 100%, 0% ${y1}%, ${x1}% ${y1}%, ${x1}% ${y2}%, ${x2}% ${y2}%, ${x2}% 100%)`
      )
    } else if (quadrant === 2) {
      const x1 = randRound(25, 20)
      const x2 = randRound(x1 + 20, 20)
      const y1 = randRound(35, 20)
      const y2 = randRound(y1 + 25, 20)
      return fullBoundsShape(
        `polygon(${x1}% 0%, 100% 0%, 100% ${y2}%, ${x2}% ${y2}%, ${x2}% ${y1}%, ${x1}% ${y1}%)`
      )
    } else {
      const x1 = randRound(35, 20)
      const x2 = randRound(x1 + 20, 20)
      const y1 = randRound(30, 20)
      const y2 = randRound(y1 + 25, 20)
      return fullBoundsShape(
        `polygon(0% 0%, ${x2}% 0%, ${x2}% ${y1}%, ${x1}% ${y1}%, ${x1}% ${y2}%, 0% ${y2}%)`
      )
    }
  }

  // 2. Orthogonal L-Shaped & T-Shaped Block Clusters (~30% of triggers)
  if (shapeType < 0.70) {
    const isL = Math.random() > 0.5
    if (isL) {
      const x0 = randRound(10, 30)
      const x1 = randRound(x0 + 25, 20)
      const x2 = randRound(x1 + 25, 20)
      const y0 = randRound(15, 30)
      const y1 = randRound(y0 + 25, 20)
      const y2 = randRound(y1 + 25, 20)
      return fullBoundsShape(
        `polygon(${x0}% ${y0}%, ${x2}% ${y0}%, ${x2}% ${y1}%, ${x1}% ${y1}%, ${x1}% ${y2}%, ${x0}% ${y2}%)`
      )
    } else {
      const x0 = randRound(15, 20)
      const x1 = randRound(x0 + 20, 15)
      const x2 = randRound(x1 + 25, 15)
      const x3 = randRound(x2 + 20, 15)
      const y0 = randRound(15, 25)
      const y1 = randRound(y0 + 25, 15)
      const y2 = randRound(y1 + 35, 20)
      return fullBoundsShape(
        `polygon(${x0}% ${y0}%, ${x3}% ${y0}%, ${x3}% ${y1}%, ${x2}% ${y1}%, ${x2}% ${y2}%, ${x1}% ${y2}%, ${x1}% ${y1}%, ${x0}% ${y1}%)`
      )
    }
  }

  // 3. Staggered Horizontal Memory Row Clusters (~15% of triggers)
  if (shapeType < 0.85) {
    const y0 = randRound(20, 30)
    const y1 = randRound(y0 + 20, 15)
    const y2 = randRound(y1 + 20, 15)
    const xMid = randRound(35, 30)
    return fullBoundsShape(
      `polygon(0% ${y0}%, 100% ${y0}%, 100% ${y1}%, ${xMid}% ${y1}%, ${xMid}% ${y2}%, 0% ${y2}%)`
    )
  }

  // 4. Arbitrary Rectilinear Bounding Box (~15% of triggers)
  const top = randRound(8, 45)
  const left = randRound(8, 45)
  const width = randRound(35, 55)
  const height = randRound(30, 55)

  return {
    top: `${top}%`,
    left: `${left}%`,
    width: `${width}%`,
    height: `${height}%`,
  }
}

/**
 * Generates strictly orthogonal (rectilinear) blocky overtake shapes.
 * Every edge is strictly horizontal (dy = 0) or vertical (dx = 0).
 * Absolutely ZERO diagonals, ZERO trapezoids, ZERO hexagons.
 */
export function generateBlockyShape(options?: BlockyShapeOptions): GlitchShape {
  const exclude = options?.excludeRectPercent
  if (exclude) {
    return generateSkyMarginShape(exclude)
  }
  return generateFullscreenBlockyShape()
}
