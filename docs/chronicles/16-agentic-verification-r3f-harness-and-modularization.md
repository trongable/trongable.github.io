# Chapter 16: Zero-Noise Agentic Verification, R3F Frame Harness & Modularization

> **Timeline**: Milestone 16 (Verification Optimization, Feature Modularization, `/ui-catalog` & CI Deploy Hardening)  
> **Source Files**: [`src/testUtils/r3fTestUtils.tsx`](file:///c:/developer/trongable.github.io/src/testUtils/r3fTestUtils.tsx), [`vitest.config.ts`](file:///c:/developer/trongable.github.io/vitest.config.ts), [`vitest.setup.ts`](file:///c:/developer/trongable.github.io/vitest.setup.ts), [`.github/workflows/deploy.yml`](file:///c:/developer/trongable.github.io/.github/workflows/deploy.yml), [`src/pages/internal/UiCatalogPage.tsx`](file:///c:/developer/trongable.github.io/src/pages/internal/UiCatalogPage.tsx)  
> **Engineering Focus**: Deterministic `useFrame` Testing in JSDOM, `vmThreads` Execution & Isolation, Feature-Driven Modularization, GitHub Pages Race Elimination

---

## 1. The Verification Bottleneck

As the codebase expanded across 8 topologies, the Cerebro Gallery, the Angel Builder, and `/about` physics, standard test runs suffered from three compounding issues:
1. **Blind `useFrame` Code Paths**: JSDOM lacks a WebGL context, leaving R3F `useFrame` animation loops, zero-allocation mutations, and disposal hooks untested (initial coverage hovered near **54%**).
2. **Slow Wall-Clock Feedback**: Running full verbose Vitest and cross-browser Playwright suites on every edit added tens of seconds of latency and noisy JSDOM canvas warnings.
3. **CI Artifact Race**: Building and deploying GitHub Pages inside a single job or without attempt-scoped artifacts risked race conditions during re-runs.

```mermaid
flowchart LR
    T1["Tier 1: test:fast / test:related (<1.5s)"] --> T2["Tier 2: verify:agent (oxlint + tsc + dot vitest)"]
    T2 --> CI["Pre-Push / CI: verify:ci (coverage gates + vite build)"]
    CI --> Pages["deploy.yml: build job -> upload-pages-artifact -> deploy job"]
```

---

## 2. Deterministic In-Memory R3F Frame Harness (`r3fTestUtils.tsx`)

To execute real `useFrame` loops inside sub-second Vitest tests without launching a browser:
1. **`frameRegistry` + `stepFrame` / `runFrames`**: [`vitest.setup.ts`](file:///c:/developer/trongable.github.io/vitest.setup.ts) globally mocks `@react-three/fiber`'s `useFrame` to register callbacks into `frameRegistry`. Tests invoke `stepFrame(delta)` or `runFrames(count, delta)` inside `act(...)` to step physics, lerp curves, and `isSettled` guards deterministically.
2. **`installThreeElementMock()`**: Augments `HTMLElement.prototype` with lazy `.position` (`THREE.Vector3`), `.rotation`, `.scale`, and material/geometry stubs so R3F JSX primitives (`<mesh>`, `<points>`, `<group>`) accept in-place Three.js mutations in JSDOM cleanly.
3. **Coverage Threshold Gates**: [`vitest.config.ts`](file:///c:/developer/trongable.github.io/vitest.config.ts) enforces V8 coverage floors (**85% lines, 85% statements, 75% functions, 70% branches**).

---

## 3. Tiered Verification Loop & `vmThreads` Hygiene

### 3.1 `vmThreads` & `environmentMatchGlobs`
Moving Vitest to `pool: 'vmThreads'` with `server.deps.inline: ['three']` and routing pure math/data tests (`src/utils/**`, `geometryMath.test.ts`, `galleryData.test.ts`) to the lightweight `node` environment cut wall-clock suite latency by **~45%**.

Because `vmThreads` shares module isolation semantics strictly across workers:
- `afterEach` must restore mocked globals, timers, and DOM state (`clearFrameRegistry()`, `resetMockThreeState()`).
- Hoisted `vi.mock(...)` factories must never capture top-level variables or `importOriginal`; tests override `vitest.setup.ts` mocks via `vi.mocked(...).mockImplementation(...)` inside `beforeEach`.

### 3.2 Tiered Commands
- **Inner Loop**: `npm run test:fast -- <file>` (`--silent --bail=1`) and `npm run test:related -- <src>`.
- **Pre-Completion Gate**: `npm run verify:agent` (`oxlint src && tsc --noEmit && vitest run --silent --reporter=dot`).
- **Pre-Push & CI Parity**: `npm run verify:ci` (enforced by `.githooks/pre-push` on `master`) and `npm run e2e:agent -- e2e/<spec>` (Desktop Chromium with `?paused=true&geo=...`).

---

## 4. Feature-Driven Modularization, `/ui-catalog` & Pages Hardening

- **Feature Modules (`src/features/*`)**: Reorganized flat `components/` trees into self-contained domain modules (`about`, `angel`, `effects`, `gallery`, `scene`, `topologies`, `tuner`) with co-located `__tests__/` and task-named `ADDING_*.md` guides.
- **Internal Design System (`/ui-catalog`)**: Added [`UiCatalogPage.tsx`](file:///c:/developer/trongable.github.io/src/pages/internal/UiCatalogPage.tsx) (accessible via the `ui-catalog` terminal command) showcasing theme palettes, Tuner controls, glyph scramble FX, and live 3D topology previews in one place.
- **CI Deploy Split**: [`.github/workflows/deploy.yml`](file:///c:/developer/trongable.github.io/.github/workflows/deploy.yml) separates `build` (lint, typecheck, coverage, Vite build, attempt-scoped `github-pages-${{ github.run_attempt }}` artifact upload) from the dependent `deploy` job (`needs: build`), eliminating GitHub Pages artifact races.
