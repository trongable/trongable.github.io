# AGENTS.md

> Agent guide for `trongable.github.io` (`https://trongngyn.com`) — static React 19 + R3F v9 + Three.js 0.187 + Vite 8 + Tailwind v4 + TypeScript 7 lab deployed to GitHub Pages.

## Verification Loop

- `npm run test:fast -- <test-file>` — Tier 1 inner loop (`--bail=1`)
- `npm run test:related -- <source-file>` — Tier 1 tests for modified source
- `npm run verify:agent` — Tier 2 pre-completion gate (`oxlint` + `tsc --noEmit` + full Vitest dot reporter)
- `npm run verify:ci` — Pre-push / CI parity (`lint` + `typecheck` + `test:coverage` + `build`)
- `npm run e2e:agent -- e2e/<spec>` — Tier 3 Desktop Chromium E2E (see `package.json` for other scripts)

## Non-Negotiable Invariants

1. **Zero Allocations in `useFrame`**: Mutate pre-allocated `Vector3`/arrays in-place (`project4D`, `stepLorenz`, `computeToroidalHelixPoint`, `computeKeplerPosition`, `getTrefoilPoint`, `applyPanelShape`).
2. **Explicit WebGL Disposal**: Dispose every `BufferGeometry`, `Material`, or `CanvasTexture` created in `useMemo` on cleanup.
3. **Sleep & Energy Governance**: Set `frameloop="never"` and pause glitch timers when `document.visibilityState === 'hidden'`; skip math & `needsUpdate` when collapsed (`!isExpanded && scale <= 0.051`); manage energy via dynamic DPR clamped to `[1, 2]` (never throttle FPS); keep idle guards (`isSettled` in `ParticleField.tsx`, `0.0002` epsilon in `CameraController`, marble sleep latch in `marblePhysics.ts`).
4. **Glitch VFX & Accessibility**: `GpuGlitchOverlay.tsx` / `glitchGenerators.ts` must stay strictly orthogonal ($90^\circ$, zero diagonals); disable glitching on `prefers-reduced-motion: reduce`; keep `Tuner.tsx` at `z-[60]`.
5. **Gallery Color & Rendering**: Keep `toneMapping: THREE.NoToneMapping` in `CerebroChamber.tsx` and raw sRGB `ShaderMaterial` passthrough (`NoColorSpace`, `anisotropy`, `-0.75` LOD bias, `toneMapped={false}`) in `CurvedMediaPanel.tsx` / `panelShader.ts`; convert Display P3 assets to sRGB WebP via `npm run gallery:thumbnails`.
6. **Mobile & Touch**: Keep `min-h-dvh`, `overscroll-behavior: none`, and `touch-action: none` on `SceneContainer`.
7. **Conventions**: Use `@/` imports into `src/`; preserve minimalist cyber styling; keep `vite.config.ts` vendor chunks (`vendor-three`, `vendor-react`) and `index.html` font preloads intact.

## Testing Conventions

- **Unit & Component Tests**: Co-locate in `<feature>/__tests__/`. Add tests for every new feature, topology, or route.
- **`vmThreads` Hygiene**: Restore mocked globals, timers, and DOM state in `afterEach`; reuse `vitest.setup.ts` mocks via `vi.mocked(...).mockImplementation(...)` in `beforeEach`; never reference top-level variables or `importOriginal` inside hoisted `vi.mock(...)`.
- **CI Coverage & Environment Budgets**: Route pure-math/data `.test.ts` files without DOM dependencies to `'node'` in `vitest.config.ts` (`environmentMatchGlobs`), avoid per-frame heap allocations inside multi-hundred-step simulation test loops, and keep local `verify:ci` single-test runtimes well under `testTimeout` (account for `~3–4×` V8 coverage + GitHub Actions runner contention; use `process.env.CI` scaling only for genuinely heavy multi-seed stress tests rather than masking slow loops).
- **Deterministic E2E**: Freeze/orient 3D scenes via URL params (`?paused=true&geo=<mode>&yaw=0&pitch=0`) instead of timeouts.

## Architecture & Feature Checklists

- **Code Map**: `src/features/{about,angel,effects,gallery,scene,topologies,tuner}`, `src/pages/`, `src/routes/Router.tsx`, `src/context/`. Full diagram & docs index: `docs/README.md` (Tuner controls: `docs/tuner-manual.md`; optional deep math/history: `docs/chronicles/`).
- **Adding a 3D Menu Route**: See `src/features/topologies/ADDING_ROUTES.md`
- **Adding a Glitch Memory Photo**: See `src/features/effects/ADDING_GLITCH_IMAGES.md`
- **Adding a Gallery Photo**: See `src/features/gallery/ADDING_PHOTOS.md`
- **Adding an About Marble**: See `src/features/about/ADDING_MARBLES.md`
