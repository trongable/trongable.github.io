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

### Phase 1: Scope & Live Baseline

1. **Determine Scope**:
   - If the user named a feature, page, or file, scope the audit there (plus its direct dependents/tests).
   - If no target was specified, use a **two-stage discovery** so breadth does not cause token bloat:
     1. **Broad Metadata Sweep (no arbitrary cap)**: Run a single metadata-only pass across `src/` (file line counts, folder layout, `docs/README.md`, and lightweight pattern/import greps—**without** reading full file bodies) to surface *all* candidates meeting concrete friction thresholds (e.g., oversized mixed-concern modules, cross-feature pattern duplication, leftover shims, or inconsistent/generic naming), grouped by theme.
     2. **Focused Deep Audit**: Deep-read only **1–2** high-impact targets/themes (or the subset the user selects from the Stage 1 map) before designing a concrete Phase 3 plan.
2. **Check Baseline**:
   - Inspect `git status` so refactors do not mix with unrelated uncommitted work.
   - Run `npm run verify:agent` (or targeted tests for single-file scopes) to confirm the baseline passes before proposing changes.

### Phase 2: Organization & Readability Audit

Inspect only the scoped target files for concrete friction. Optimize for **human readability, naming consistency, and low-token agent navigation**, and skip code that is already clear and cohesive:

- **Navigation Ergonomics, Naming Consistency & Anti-Churn**:
  - **Consistent Domain Stems & Role Suffixes**: Align newly created/split files and exported symbols with repo conventions so related files, types, hooks, shaders, and tests sort and grep together (`*Data.ts`, `*TunerConfig.ts`, `*Shader.ts`, `math/*`, `scene/*SceneCanvas.tsx`, `use<Domain><Role>.ts`, `<Domain><Role>.tsx`, `<Component>Props`, `DEFAULT_<DOMAIN>_*`). Flag vague/generic names (`helpers.ts`, `utils.ts`, `common.ts`, bare `types.ts`), but do not mass-rename stable existing files solely for suffix symmetry when it would churn imports, tests, and docs for negligible clarity gain.
  - **Cohesive Module Sizing (~80–250 lines sweet spot)**: Split only along genuine responsibility boundaries; do not shatter a clear module into dozens of micro-files that force multi-hop `read_file` chains.
  - **Direct `@/` Imports**: Prefer direct `@/` imports to the defining file over introducing new barrel `index.ts` re-exports so grep and symbol navigation resolve in one hop.
  - **Concise Contract Signposts**: Keep short 1–2 line JSDoc headers on exported modules, hooks, and pure helpers stating ownership and key invariants (e.g., `useFrame` out-param mutation, `dispose()` ownership) so humans and agents can triage from the top of a file without reading every line.

- **Module Cohesion & Layering**: Separate distinct responsibilities when a single file mixes them (for example, static data/configs vs. pure math/physics vs. shaders/WebGL geometry builders vs. React/R3F hooks vs. view components; keep route pages as thin composition shells).
- **Pure Logic Extraction**: Move deterministic math, formatting, or state-transition helpers out of `.tsx` components and hooks into pure `.ts` modules so they read cleanly in isolation and can run in fast `node`-environment unit tests.
- **Cross-Feature Patterns & Shared Abstractions**:
  - Look beyond single files for **shared mechanics, effects, or entity behaviors across multiple pages/features**—for example, duplicated page wiring/VFX pipelines (glitch scheduling, overlay rendering, pause/query parsing) or a domain entity rendered both as a summary/navigation badge and on its dedicated feature page (e.g., `MarbleBadge` vs. `features/marbles/`, or `ImageBadge` vs. `features/angel/`).
  - When 2+ genuine callers share the same runtime contract, shader/texture pipeline, or physics/state lifecycle, extract the **shared kernel** (pure helper, custom hook, shader/material factory, or reusable R3F/React view) and keep route-specific behavior in thin wrappers parameterized by config/props—never via sprawling `if (variant)` flags or speculative abstractions for a single caller.
  - Check existing shared primitives (such as `TunerControls`, `UiCatalogPage`, `features/effects/`, or existing feature components) before introducing new abstractions, and replace parallel `if/else` or `switch` branches with lookup tables or configuration mappings.
- **Control Flow & Signatures**: Flatten deep nesting with early returns and small single-purpose helpers; replace magic numbers with named domain constants (including units); group overly wide prop bags only when doing so clarifies intent without altering external contracts.
- **Obsolete Shims & Placement**: Identify leftover re-export shims, unused type aliases, or files living in the wrong domain folder relative to surrounding conventions.
- **Comments & Naming**: Preserve existing non-obvious "why" comments and docstrings; clarify cryptic math, shader, or state invariants without narrating obvious code.

### Phase 3: Refactoring Plan & User Feedback Gate (STOP)

Before making **any** code changes, present a concise, concrete plan (as a planning artifact with feedback requested if in `/plan` mode, or directly in chat otherwise) containing:

1. **Why**: Specific readability or organizational friction observed in the audited files.
2. **Proposed Structure**: Exact before -> after file paths, symbol moves, extracted helpers/components, and consolidated views.
3. **Zero-Change & Invariant Safeguards**:
   - How `useFrame` zero-allocation (e.g., passing pre-allocated `Vector3`/arrays as out-params) and WebGL `dispose()` ownership remain intact across splits.
   - Exact DOM, `aria-*`, `data-*`, and class parity for any extracted view components.
   - Downstream updates required when files move or split: `@/` imports, co-located `__tests__/`, `vitest.config.ts` (`environmentMatchGlobs` / `coverage.exclude`), and path references in `docs/` or `ADDING_*.md`.
4. **Verification Commands**: The exact Tier 1, Tier 2, and (if applicable) Tier 3 commands you will run to prove zero behavioral change.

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
