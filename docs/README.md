# Documentation & Architecture Hub

## System Architecture

```mermaid
flowchart TD
    App["App (RootErrorBoundary + Global Providers)"] --> Terminal["CyberTerminalLine (global keyboard commands)"]
    App --> Router["RouterProvider (pushState + hash fallback)"]

    Router -->|"/"| Home["HomePage"]
    Router -->|"/gallery"| Gallery["GalleryPage"]
    Router -->|"/about"| About["AboutPage"]
    Router -->|"/marbles"| Marbles["MarblesPage"]
    Router -->|"/more"| More["MorePage"]
    Router -->|"/angel"| Angel["AngelPage (AngelStudioCanvas + AngelCustomizerPanel)"]
    Router -->|"/ui-catalog (terminal: ui-catalog)"| UiCatalog["UiCatalogPage (internal)"]
    Router -->|"external"| DCHC["https://dc-hardcore.com"]

    subgraph HomeTree["/ HomePage Components"]
        Home --> Glitch["features/effects (GpuGlitchOverlay + glitchGenerators)"]
        Home --> Scene["features/scene (SceneContainer, CameraController, ParticleField, FrameGovernor)"]
        Scene --> Dispatcher["features/topologies (GeometryDispatcher, 8 Menus, math/)"]
        Dispatcher --> Guide["ProceduralGuide + guideGeometry"]
        Dispatcher --> Badge["MenuItemBadge + features/angel/AngelContainers"]
        Home --> HomeHUD["HomeHudOverlay + HomeScreenReaderNav"]
        Home --> HomeHooks["useHomeCamera + useHomeInteraction + useHomeQuerySync + useHomeConsoleCommands"]
        Home --> TunerHome["features/tuner (Tuner, CompactInspectDock, TunerGeometryTab, TunerVfxTab)"]
    end

    subgraph GalleryTree["/gallery GalleryPage Components"]
        Gallery --> Chamber["features/gallery/chamber (CerebroChamber + ChamberCameraController + useChamberInput)"]
        Chamber --> SphereWall["CerebroSphereWall"]
        SphereWall --> MediaPanel["CurvedMediaPanel + usePanelMotion + panelShader"]
        Gallery --> Theater["features/gallery/theater (GalleryTheaterOverlay)"]
        Gallery --> TunerGallery["features/tuner (TunerGalleryTab + TunerVfxTab)"]
    end

    subgraph CatalogTree["/ui-catalog UiCatalogPage Components"]
        UiCatalog --> CatalogTokens["Theme Palettes & Tokens"]
        UiCatalog --> CatalogControls["TunerControls (Slider, Checkbox, StyleGrid)"]
        UiCatalog --> CatalogFx["scrambleGlyphs & GpuGlitchOverlay"]
        UiCatalog --> Catalog3D["SceneContainer + GeometryDispatcher + MenuItemBadge"]
    end
```

---

## Manuals & Task Checklists

- **Tuner HUD Manual**: [tuner-manual.md](./tuner-manual.md)
- **Adding a 3D Menu Route**: [ADDING_ROUTES.md](../src/features/topologies/ADDING_ROUTES.md)
- **Adding a Glitch Memory Photo**: [ADDING_GLITCH_IMAGES.md](../src/features/effects/ADDING_GLITCH_IMAGES.md)
- **Adding a Gallery Photo**: [ADDING_PHOTOS.md](../src/features/gallery/ADDING_PHOTOS.md)
- **Adding a Marble**: [ADDING_MARBLES.md](../src/features/marbles/ADDING_MARBLES.md)

---

## Engineering Chronicles

| Chapter | Topic | File |
| :---: | :--- | :--- |
| **01** | Procedural 3D Topologies & Mathematical Manifolds | [01-procedural-topologies-and-manifolds.md](./chronicles/01-procedural-topologies-and-manifolds.md) |
| **02** | Mobile Touch & Viewport Architecture | [02-mobile-touch-and-viewport-architecture.md](./chronicles/02-mobile-touch-and-viewport-architecture.md) |
| **03** | Cyber GPU Glitch VFX & Memory Corruption | [03-cyber-gpu-glitch-vfx-and-memory-corruption.md](./chronicles/03-cyber-gpu-glitch-vfx-and-memory-corruption.md) |
| **04** | Dynamic Theming, Color Science & Tuner HUD | [04-dynamic-theming-color-science-and-tuner-hud.md](./chronicles/04-dynamic-theming-color-science-and-tuner-hud.md) |
| **05** | Zero-Allocation & Energy Governance | [05-zero-allocation-and-energy-governance.md](./chronicles/05-zero-allocation-and-energy-governance.md) |
| **06** | Sonny 3D Containers & Turntable Animation | [06-sonny-3d-containers-and-turntable-animation.md](./chronicles/06-sonny-3d-containers-and-turntable-animation.md) |
| **07** | Pure Optical Perspective Scaling | [07-pure-optical-perspective-scaling.md](./chronicles/07-pure-optical-perspective-scaling.md) |
| **08** | 4D Tesseract Degeneracy & The Clifford Quad Fix | [08-tesseract-4d-degeneracy-and-clifford-quad.md](./chronicles/08-tesseract-4d-degeneracy-and-clifford-quad.md) |
| **09** | Real-Time 3D Telemetry HUD & Spatial Metrics | [09-realtime-3d-telemetry-hud-and-coordinates.md](./chronicles/09-realtime-3d-telemetry-hud-and-coordinates.md) |
| **10** | Cerebro 3D Chamber & Spherical Flight | [10-cerebro-chamber-and-spherical-flight.md](./chronicles/10-cerebro-chamber-and-spherical-flight.md) |
| **11** | Display P3 Color Washout & Raw sRGB Shader Passthrough | [11-display-p3-color-washout-and-srgb-shader.md](./chronicles/11-display-p3-color-washout-and-srgb-shader.md) |
| **12** | Wall of Art: Double-Curved Patches, CRT Shaders & Glitch Storm | [12-wall-of-art-spherical-patches-and-crt-shaders.md](./chronicles/12-wall-of-art-spherical-patches-and-crt-shaders.md) |
| **13** | Modular 3D Angel Builder, GLB Kit & Procedural Face Canvas | [13-modular-angel-builder-and-glb-rig.md](./chronicles/13-modular-angel-builder-and-glb-rig.md) |
| **14** | Gravitational Bio Typography, Floor Lensing & Marble Sleep Physics | [14-gravitational-bio-lensing-and-marble-sleep-physics.md](./chronicles/14-gravitational-bio-lensing-and-marble-sleep-physics.md) |
| **15** | Orthogonal Skatepark Mayhem, Ramp Boosters & Full-Wrap Marble Glitch | [15-orthogonal-skatepark-mayhem-and-marble-glitch.md](./chronicles/15-orthogonal-skatepark-mayhem-and-marble-glitch.md) |
| **16** | Zero-Noise Agentic Verification, R3F Frame Harness & Modularization | [16-agentic-verification-r3f-harness-and-modularization.md](./chronicles/16-agentic-verification-r3f-harness-and-modularization.md) |
