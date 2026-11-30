# Adding a Glitch Memory Photo

1. Add the JPG/PNG asset to `public/images/glitch/` or `public/images/`.
2. Append its public path to `GLITCH_MEMORY_IMAGES` in [`src/features/effects/GpuGlitchOverlay.tsx`](file:///c:/developer/trongable.github.io/src/features/effects/GpuGlitchOverlay.tsx).
3. Verify [`src/features/effects/__tests__/GpuGlitchOverlay.test.tsx`](file:///c:/developer/trongable.github.io/src/features/effects/__tests__/GpuGlitchOverlay.test.tsx) covers `GLITCH_MEMORY_IMAGES`.

> **Invariant**: Keep all glitch geometry strictly orthogonal ($90^\circ$, zero diagonals) in `glitchGenerators.ts`, and honor `prefers-reduced-motion: reduce`.
