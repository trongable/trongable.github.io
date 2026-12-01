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
   - If no target was specified, inspect the *live* workspace layout (`src/` file sizes, folder structure, cross-feature imports, and `docs/README.md`) to identify the top 3–5 highest-value candidates rather than relying on assumptions.
2. **Check Baseline**:
   - Inspect `git status` so refactors do not mix with unrelated uncommitted work.
   - Run `npm run verify:agent` (or targeted tests for single-file scopes) to confirm the baseline passes before proposing changes.

### Phase 2: Organization & Readability Audit

Inspect the target files for concrete friction—skip code that is already clear and cohesive, and never invent churn:

- **Module Cohesion & Layering**: Separate distinct responsibilities when a single file mixes them (for example, static data/configs vs. pure math/physics vs. shaders/WebGL geometry builders vs. React/R3F hooks vs. view components; keep route pages as thin composition shells).
- **Pure Logic Extraction**: Move deterministic math, formatting, or state-transition helpers out of `.tsx` components and hooks into pure `.ts` modules so they read cleanly in isolation and can run in fast `node`-environment unit tests.
- **Duplicated Logic & Views**:
  - Extract shared helpers for repeated computation.
  - Consolidate repeated React JSX or R3F scene markup (e.g., repeated HUD blocks, control groups, 3D wrappers, or panel layouts) into reusable components. Check existing shared primitives (such as `TunerControls`, `UiCatalogPage`, or existing feature components) before introducing new abstractions.
  - Replace parallel `if/else` or `switch` branches with lookup tables or configuration mappings.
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
