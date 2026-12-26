import {
  GlitchFrame,
  computeLoadProgress,
  generateRandomFrame,
  pickLoadCurve,
} from '@/features/effects/glitchGenerators'

export interface ProgressiveGlitchLoopOptions {
  duration: number
  primaryColor: string
  minIntervalMs: number
  intervalJitterMs: number
  onFrame: (frame: GlitchFrame) => void
  useWindowTimers?: boolean
}

/**
 * Starts a progressive VRAM-corruption glitch frame loop: emits an initial `0.1`-progress
 * frame immediately, then steps randomized intervals using `computeLoadProgress`.
 * Returns a cleanup function that cancels the active interval.
 */
export function startProgressiveGlitchLoop({
  duration,
  primaryColor,
  minIntervalMs,
  intervalJitterMs,
  onFrame,
  useWindowTimers = true,
}: ProgressiveGlitchLoopOptions): () => void {
  const startTime = Date.now()
  const loadCurve = pickLoadCurve()
  const frameInterval = minIntervalMs + Math.floor(Math.random() * intervalJitterMs)

  onFrame(generateRandomFrame(0.1, primaryColor))

  const tick = () => {
    const elapsed = Date.now() - startTime
    const progress = computeLoadProgress(elapsed, duration, loadCurve)
    onFrame(generateRandomFrame(progress, primaryColor))
  }

  const intervalId = useWindowTimers
    ? window.setInterval(tick, frameInterval)
    : setInterval(tick, frameInterval)

  return () => {
    if (useWindowTimers) {
      window.clearInterval(intervalId)
    } else {
      clearInterval(intervalId)
    }
  }
}
