---
name: refactor-project
description: >-
  Plan and execute zero-behavioral-change refactors to organize trongable.github.io
  more logically and improve human readability (splitting mixed-concern modules,
  extracting pure logic and reusable React/R3F view components, simplifying control
  flow, and cleaning up obsolete shims). Always audits first, presents a concrete
  refactoring plan, and waits for user feedback/approval before modifying any code.
---

# Project Organization & Readability Refactor

Use this workflow whenever the user asks to organize the codebase, clean up a feature or file, extract reusable components, or improve readability.

## Non-Negotiable Contract

1. **Zero Behavioral Changes**: Never alter runtime behavior, UI/DOM structure, accessibility attributes, styling, 3D geometry/math results, shader output, physics, timing/randomness semantics, routes, URL query parameters, or terminal commands.
2. **Mandatory Plan & Feedback Gate**: Never edit source files until you have presented a concrete refactoring plan and received explicit user approval.
3. **Invariant Compliance**: Uphold every invariant in `AGENTS.md` (which is already loaded in context—do not violate `useFrame` zero-allocation, WebGL disposal, energy/sleep guards, rendering/color settings, accessibility, or `vmThreads` test hygiene).

---

## Workflow

### Phase 1: Scope, Baseline & Full Deep Audit

1. **Determine Scope & Read in Full**:
   - **Targeted scope**: If the user named a feature, page, or file, deep-read every file in that target plus its direct callers, callees, sibling variants, and co-located `__tests__/`.
   - **Unscoped (whole-repo) scope**: Deep-read **every module and co-located `__tests__/` suite in `src/`**—never rely on a metadata-only sweep or cap discovery to 1–2 targets. Partition `src/` into cohesive domain/layer slices and fan them out across **parallel read-only `research` subagents** (or `run_workflow`) by default so every file is read in full without context overflow, then run a parent **Cross-Slice Synthesis Pass**:
     1. `src/pages/` + `src/routes/` + `src/App.tsx` (with `pages/__tests__/`)
     2. `src/features/topologies/` (with `__tests__/`)
     3. `src/features/gallery/` (with `__tests__/`)
     4. `src/features/marbles/` (with `__tests__/`)
     5. `src/features/about/` + `src/features/angel/` (with `__tests__/`)
     6. `src/features/effects/` + `src/features/scene/` (with `__tests__/`)
     7. `src/features/tuner/` (with `__tests__/`)
     8. `src/context/` + `src/hooks/` + `src/utils/` + `src/components/` + `src/testUtils/` (with `__tests__/`)
   - **Pure catalog/data files** (e.g., `galleryCatalog.ts`, `angelCatalog.ts`): inspect types, schema, exports, and structural duplication without spending context reading repetitive asset array literals line-by-line; read 100% of all logic, math, physics, shader, hook, scene, UI, and test files.
   - **Cross-Slice Synthesis Pass (Parent Agent)**: Merge all slice findings in the parent context to catch cross-feature duplication, sibling divergence across features, shared kernels, boundary coupling, and duplicated test mocks across slices.
2. **Check Baseline**:
   - Inspect `git status` so refactors do not mix with unrelated uncommitted work.
   - Run `npm run verify:agent` (or targeted tests for single-file scopes) to confirm the baseline passes before proposing changes.

### Phase 2: Organization, Readability & Discovery Audit

Deep-audit the scoped files (both production modules and `__tests__/`) for concrete friction using the navigation conventions and **7 discovery lenses** below. Optimize for **human readability, naming consistency, and low-token agent navigation**, and skip code that is already clear and cohesive:

- **Navigation Ergonomics, Naming Consistency & Anti-Churn**:
  - **Consistent Domain Stems & Role Suffixes**: Align newly created/split files and exported symbols with repo conventions so related files, types, hooks, shaders, and tests sort and grep together (`*Data.ts`, `*TunerConfig.ts`, `*Shader.ts`, `math/*`, `scene/*SceneCanvas.tsx`, `use<Domain><Role>.ts`, `<Domain><Role>.tsx`, `<Component>Props`, `DEFAULT_<DOMAIN>_*`). Flag vague/generic names (`helpers.ts`, `utils.ts`, `common.ts`, bare `types.ts`), but do not mass-rename stable existing files solely for suffix symmetry when it would churn imports, tests, and docs for negligible clarity gain.
  - **Cohesive Module Sizing (~80–250 lines production sweet spot)**: Use `~80–250` lines as a *split target for production modules* along genuine responsibility boundaries—never as an exemption from auditing `<250`-line files (which frequently hide ref-bag prop drilling, `useEffect` sync chains, or duplicated kernels), and do not shatter a clear module into micro-files that force multi-hop `read_file` chains. **Do not apply a line-count cap to test files**; long test suites are valid when thoroughly covering behavior.
  - **Direct `@/` Imports**: Prefer direct `@/` imports to the defining file over introducing new barrel `index.ts` re-exports so grep and symbol navigation resolve in one hop.
  - **Concise Contract Signposts**: Keep short 1–2 line JSDoc headers on exported modules, hooks, and pure helpers stating ownership and key invariants (e.g., `useFrame` out-param mutation, `dispose()` ownership) so humans and agents can triage from the top of a file without reading every line.

- **7 Active Discovery Lenses**:
  1. **Module Cohesion & Layering**: Separate distinct responsibilities when a single file mixes them (static data/configs vs. pure math/physics vs. shaders/WebGL geometry builders vs. React/R3F hooks vs. view components; keep route pages as thin composition shells).
  2. **Sibling & Family Symmetry**: Compare peer implementations side-by-side (`topologies/menus/*` 8 topology menus, `topologies/badge/*` badge variants, `pages/*` routes, `tuner/*Tab.tsx` panels, `marbles/math/*` solvers, `shaders/*`) to surface drifted contracts, duplicated setup/cleanup, and copy-pasted animation or layout loops.
  3. **Cross-Feature Kernels & Duplicated Pipelines**: Look across feature boundaries for shared runtime mechanics (URL query sync, pointer/orbit/pinch handlers, canvas/texture loaders, glitch/scramble schedulers, WebGL disposal, or an entity rendered both as a summary badge and on its feature page, e.g., `MarbleBadge` vs. `features/marbles/`). When 2+ genuine callers share the same contract or lifecycle, extract the **shared kernel** and keep route-specific behavior in thin wrappers parameterized by config/props—never via sprawling `if (variant)` flags or speculative abstractions for a single caller. Check existing shared primitives (`TunerControls`, `UiCatalogPage`, `features/effects/`, `useScenePageShell`, `AngelContainers`) first, and replace parallel `if/else` or `switch` branches with lookup tables.
  4. **Boundary Coupling, Prop/Ref Bags & Globals**: Flag overly wide option/prop bags (especially multi-ref forwarding such as 10+ Three.js refs passed down a component tree), multi-hop `Page -> Canvas -> Child` pass-through props, and ad-hoc `window.*` debug/command globals.
  5. **React / R3F Effect, Hot-Path & Disposal Hygiene**: Hunt for `useEffect` chains mirroring derived state, `react-hooks/exhaustive-deps` suppressions, duplicated `window`/`document`/RAF listeners, `useFrame` hot-path coupling/allocations, and `useMemo` GPU allocations (`BufferGeometry`, `Material`, `CanvasTexture`, `DataTexture`) lacking symmetric `dispose()` ownership.
  6. **Type Escape Hatches, Obsolete Shims & Placement**: Audit `as any`, `as unknown as`, `@typescript-eslint/no-explicit-any` suppressions, unused exports/props/type aliases, leftover re-export shims, and helpers living in `utils/` vs. feature folders.
  7. **Pure Logic Extraction & Test Suite Hygiene**:
     - Move deterministic math, formatting, or state transitions out of `.tsx` components and hooks into pure `.ts` modules so they read cleanly in isolation and can run in fast `node`-environment unit tests (updating `vitest.config.ts` `environmentMatchGlobs` where appropriate).
     - Audit `__tests__/` files for duplicated local setup, fixture builders, and redundant R3F/Canvas mocks already provided by `vitest.setup.ts` or `src/testUtils/r3fTestUtils.tsx`, as well as heavy component mocking that signals unextracted pure `.ts` logic.
     - **Test Anti-Fragility & `vmThreads` Guardrails**: Never split or cap test files solely on line count, never extract hoisted `vi.mock(...)` factories out of test files (breaks `vmThreads` hoisting/isolation), and keep `it(...)` assertions explicit and readable rather than burying failures inside opaque test DSLs.
- **Comments & Naming**: Preserve existing non-obvious "why" comments and docstrings; clarify cryptic math, shader, or state invariants without narrating obvious code.

### Phase 3: Refactoring Plan & User Feedback Gate (STOP)

Before making **any** code changes, present a concrete plan (as a planning artifact with feedback requested if in `/plan` mode, or directly in chat otherwise) ranked by impact and grouped into **coherent, independently verifiable waves**:

1. **Prioritized Findings Inventory (with `file:line` evidence)**:
   - **High-Impact Structural / Cross-Feature**: Shared kernels, wide ref/prop bags, mixed-concern monoliths, `exhaustive-deps`/`any` hotspots, high-duplication test setups.
   - **Local Cohesion & Pure Extraction**: Single-module splits, control-flow flattening, pure `.ts` + `node` test extraction, local test fixture factories.
   - **Defer / Low-ROI**: Cosmetic renames, speculative 1-caller abstractions, long-but-clear test suites, already cohesive modules.
2. **Wave Breakdown & Proposed Structure**: Group actionable items into sequential waves (e.g., Wave 1: shared kernels, Wave 2: feature splits, Wave 3: test/type hygiene) with exact before -> after file paths, symbol moves, extracted helpers/components, and consolidated views so the user can approve all waves or select a subset.
3. **Zero-Change & Invariant Safeguards**:
   - How `useFrame` zero-allocation (e.g., passing pre-allocated `Vector3`/arrays as out-params) and WebGL `dispose()` ownership remain intact across splits.
   - Exact DOM, `aria-*`, `data-*`, and class parity for any extracted view components.
   - Downstream updates required when files move or split: `@/` imports, co-located `__tests__/`, `vitest.config.ts` (`environmentMatchGlobs` / `coverage.exclude`), and path references in `docs/` or `ADDING_*.md`.
4. **Verification Commands**: The exact Tier 1, Tier 2, and (if applicable) Tier 3 commands you will run after each wave to prove zero behavioral change.

**STOP here.** Explicitly ask the user for feedback and approval, and wait for their response before editing any files.

### Phase 4: Incremental Execution & Verification

Once the user approves the plan (with any requested adjustments):

1. **Apply Incrementally**: Execute the approved refactor in small, coherent steps—update `@/` imports, move/split co-located `__tests__/`, and update `vitest.config.ts` or `docs/` links if moved paths are referenced there.
2. **Audit Behavioral Equivalence**: Review `git diff` to verify no accidental changes to constants, formulas, shader uniforms/GLSL, props/defaults, event handlers, DOM structure, or accessibility attributes.
3. **Run Verification Gates**:
   - **During edits (Tier 1)**: `npm run test:related -- <modified-file>` or `npm run test:fast -- <test-file>`
   - **Pre-completion (Tier 2)**: `npm run verify:agent` (`oxlint src && tsc --noEmit && vitest run --silent --reporter=dot`)
   - **Structural/UI/3D Parity (Tier 3)**: Run `npm run verify:ci` (coverage thresholds + production Vite build) whenever files are moved/split, bundles/configs are touched, or shared UI/3D code changes; run relevant `npm run e2e:agent -- e2e/<spec>` when gallery, about, angel, or home 3D/UI flows are refactored.
4. **Report Clearly**: Summarize only observed file changes, invariants verified, and actual command outputs.
