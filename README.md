<div align="center">

<img src="./public/images/museo-logo.png" alt="MUSEO Logo" width="84" />

# MUSEO

**Digital Museum of Deep Time — 4.54 Billion Years of Earth & Human Antiquity in Real-Time 3D**

[![Next.js](https://img.shields.io/badge/Next.js-16.2.11-0A0A0A?style=flat-square&logo=next.js&logoColor=EDE9E0)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.4-0A0A0A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.185.1-0A0A0A?style=flat-square&logo=three.js&logoColor=FFD400)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-0A0A0A?style=flat-square&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-0A0A0A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)
[![Catalog](https://img.shields.io/badge/Catalog-44_Records-FFD400?style=flat-square&labelColor=0A0A0A)](#core-experiences)
[![3D Assets](https://img.shields.io/badge/3D_Meshes-33_Verified_Files-EDE9E0?style=flat-square&labelColor=0A0A0A)](#3d-asset--performance-engineering)

<br />

<img src="./public/images/editorial/hero-trex-dramatic.jpg" alt="Tyrannosaurus rex skull illuminated inside an obsidian museum gallery" width="100%" />

<br />

[**Experiences**](#-core-experiences) ·
[**Routes**](#-application-routes) ·
[**Architecture**](#-system-architecture) ·
[**Design System**](#-swiss-bauhaus-design-system) ·
[**Shortcuts**](#-keyboard-shortcuts) ·
[**Quick Start**](#-quick-start) ·
[**Docs**](#-documentation--attribution)

</div>

---

## Overview

**MUSEO** is an interactive, browser-based digital museum that bridges **4.54 billion years of planetary evolution** with **human archaeology** inside a unified Swiss-Bauhaus obsidian interface. Every record in the archive pairs interactive WebGL 2.0 inspection with verified scientific sourcing, real discovery localities, named discoverers/excavators, museum vaults, and direct external archive links.

- **44 cataloged records** spanning fossils, minerals, prehistoric tools, antiquities, relics, and royal sculpture.
- **33 real 3D mesh assets** (`> 10 KB`, `32 .glb` + `1 .stl`, plus procedural GLSL shaders and Draco WASM decompression).
- **Zero-account browsing** — explore every wing, timeline, comparison lab, and field dossier freely in your browser.
- **Zero-asset procedural audio** — synthesized Web Audio acoustics, muted by default and strictly opt-in.

---

## Visual Preview

<table>
  <tr>
    <td width="33%" align="center">
      <img src="./public/images/editorial/wing-earth-globe.jpg" alt="Geological relief Earth globe illuminated in a dark museum hall" width="100%" />
      <sub><strong>THE TIME MACHINE</strong> · <code>/time-machine</code><br />4.54 Ga orbital chronology &amp; inline dossiers</sub>
    </td>
    <td width="33%" align="center">
      <img src="./public/images/editorial/dark-antikythera-macro.jpg" alt="Antikythera Mechanism bronze gear train macro photograph" width="100%" />
      <sub><strong>SPECIMEN DOSSIERS</strong> · <code>/museum/[slug]</code><br />Real find sites, discoverers &amp; 3D inspection</sub>
    </td>
    <td width="33%" align="center">
      <img src="./public/images/editorial/gallery-grand-hall.jpg" alt="Sunlit neoclassical museum colonnade and specimen hall" width="100%" />
      <sub><strong>GRAND EXHIBITION HALL</strong> · <code>/hall</code><br />Spatial 3D architectural gallery walkthrough</sub>
    </td>
  </tr>
</table>

---

## Core Experiences

### 1. Persistent Single-Canvas Editorial Landing (`/`)
- A **single shared WebGL `<Canvas>`** choreographed continuously across scroll chapters via `GSAP ScrollTrigger`:
  - **Hero Stage** — Monumental *Tyrannosaurus rex* skull on a dynamic travertine/obsidian plinth rig.
  - **Archive of Earth (`StrataMonolith`)** — Interactive geological earth globe & tectonic strata rings cycling through Archean, Cambrian, Jurassic, Cretaceous, and Antiquity.
  - **Object Theatre (`ExhibitionPedestal`)** — Live switching between the *Rosetta Stone* and giant *Paradoxides* trilobite with lighting and wireframe inspection.
  - **Specimen Ledger** — Editorial catalog rows with aligned floating specimen plates.
  - **The Machine (`BronzeInstrument`)** — Procedural kinematic Antikythera gear train with assembled/exploded views, axial guide shafts, and organic GLSL oxidation shader.
  - **The Time Machine Preview (`TimeMachineSection`)** — Zero-extra-WebGL interactive 7-era preview with eager-loaded plates, proportional 4.54 Ga bar, and deep links to `/time-machine?era=<id>`.
- **Native vertical scroll** is preserved on `/` (no Lenis scroll-jacking).

### 2. The Time Machine (`/time-machine`)
- Full-bleed **3D orbital observatory** spanning **7 chronological chapters**:
  1. **Formation of Earth** (`4.54 – 4.00 Ga` · `11.9%`) — Obsidian basalt crust with incandescent magma fissures, close orbiting cratered Moon (`~22,500 km`), and accretion debris ring.
  2. **Precambrian** (`4.00 Ga – 541 Ma` · `76.2%`) — Anoxic Archean seas, proto-cratons, and Snowball Earth glaciation transition.
  3. **Paleozoic** (`541 – 252 Ma` · `6.4%`) — Gondwana-style landmass, shallow shelf seas, and expanding oxygen levels.
  4. **Mesozoic** (`252 – 66 Ma` · `4.1%`) — Warm greenhouse Earth with elevated amber solar dust.
  5. **Cenozoic** (`66 – 3.5 Ma` · `1.4%`) — Modern Blue Marble basins using 2K NASA surface, normal, and specular maps.
  6. **Early Humans** (`3.5 Ma – 10 ka` · `0.08%`) — Hybrid framed archival plate (*Lucy AL 288-1*) over the live globe.
  7. **Civilizations** (`10 ka – 500 yrs` · `0.0002%`) — Framed *Antikythera Mechanism* plate over the glowing night-lights hemisphere.
- **Interactive observatory controls:** `OrbitControls` 360° drag spin, `+`/`−` zoom, **`Natural` / `Thermal` / `Biosphere`** GLSL shader modes, **`Play Voyage`** auto-tour with progress sweep, limestone-and-yellow armillary calibration rings, and 1,600 spectral star sprites.
- **True-Scale 4.54-Billion-Year Bar:** Visually contrasts Precambrian deep time (`76.2%`) against all recorded human civilizations (`0.0002%`).
- **Inline Field Dossier Panel:** Clicking any specimen card opens its full dossier directly below the grid — no page reload required.
- **Deep-linking:** Supports `/time-machine?era=<id>` (e.g., `?era=mesozoic`, `?era=ancient-civilizations`).

### 3. Collection & Complete Artifact Field Dossiers (`/museum`, `/museum/[slug]`)
- **44 cataloged records** sourced from natural history and archaeological institutions worldwide (Natural History Museum London, Smithsonian NMNH, Field Museum, British Museum, Neues Museum Berlin, Musée du Louvre, Egyptian Museum Cairo, National Archaeological Museum Athens, Royal Ontario Museum, and more).
- Every `/museum/[slug]` page pairs an interactive 3D darkroom (`museum` / `dramatic` lighting passes + `Wireframe` mode) with a **warm museum-paper Field Dossier** containing:
  - **At-a-glance strip:** Where Found (Discovery Site) · Discovered / Excavated By · When Discovered · Real Location Today
  - **The Full Story & Historical Significance**
  - **What You Have To Know** (numbered verified facts) + **Why It Matters Today**
  - **Real Location, Museum Vault & Access:** Institution name, city/country, department, catalog ID, official museum archive link, **Museum Map**, and **Discovery Site Map**
  - **Technical Catalog & Provenance:** Age, material, dimensions, condition, authenticity, species/geological period or culture/creator/commissioned by, provenance notes, source, archive license, and peer-reviewed literature references
  - **Audio Guide & Archival Certificate:** Opt-in synthesized narration and downloadable specimen certificate with collector passport stamping.

### 4. Earth Evolution Engine (`/evolution`)
- Continuous scroll-driven planetary timeline across 5 geological eons with procedural atmospheric Rayleigh scattering, terminator twilight glow, cloud layers, Black Marble city lights, polar aurora ribbons, and dynamic telemetry.

### 5. Grand Exhibition Hall (`/hall`) & Chrono Comparison Lab (`/compare`)
- **`/hall`** — Architectural 3D gallery walkthrough displaying curated specimens inside a monumental museum space.
- **`/compare`** — Side-by-side 3D comparative lab (`?item1=<id>&item2=<id>`) for inspecting age gaps, physical dimensions, materials, and morphology.

### 6. Admission Portal & Visitor Passport (`/login`, `/profile`)
- Multi-stage museum admission portal with tactile 3D pass presentation, signed session cookies (`src/lib/session.ts`), and saved passport stamps synced via `/profile`.

---

## Application Routes

| Route | Type | Purpose |
| :--- | :--- | :--- |
| `/` | Static | Editorial landing page with persistent single-canvas 3D choreography + `#time-machine` preview |
| `/time-machine` | Static | Full-bleed 3D planetary Time Machine (7 eras, GLSL modes, deep-time bar, inline Field Dossier) |
| `/evolution` | Static | Scroll-driven 3D Earth evolution timeline & planetary telemetry |
| `/museum` | Static | Filterable catalog of all 44 museum specimens and artifacts |
| `/museum/[slug]` | Dynamic | Interactive 3D specimen darkroom + complete museum Field Dossier |
| `/hall` | Static | Spatial 3D Grand Exhibition Hall walkthrough |
| `/compare` | Dynamic | Side-by-side 3D Chrono Comparison Lab (`?item1=&item2=`) |
| `/login` | Static | Museum admission portal & digital visitor pass desk |
| `/profile` | Static | Visitor Passport & stamped collection archive |
| `/snapshots` | Static | Visual component & scene registry preview bench |
| `/api/auth/login` | API | Authenticate session and issue admission cookie |
| `/api/auth/logout` | API | Clear visitor session cookie |
| `/api/auth/me` | API | Return current authenticated visitor session |
| `/api/auth/profile` | API | Read/update visitor passport profile |

---

## System Architecture

```mermaid
flowchart LR
  subgraph UI["App Router & UI Layer (Next.js 16 + React 19)"]
    Home["/ (Editorial Landing + TimeMachineSection)"]
    TM["/time-machine (Observatory + Inline Dossier)"]
    Museum["/museum & /museum/[slug] (Catalog + Field Dossier)"]
    Wings["/evolution · /hall · /compare · /login · /profile"]
  end

  subgraph State["Data & State Layer"]
    Entities["src/data/entities.ts (44 Records)"]
    Links["src/utils/museumLinks.ts (Institutional Registry)"]
    Stores["Zustand Stores (App · Auth · Collector · Stage)"]
    Plates["src/lib/specimenPlates.ts (Verified Plates)"]
  end

  subgraph Engine["Real-Time 3D & Audio Engine"]
    Stage["LandingStageCanvas (1 Persistent WebGL Context)"]
    Earth["ProceduralEarthSphere (NASA 2K + Custom GLSL)"]
    GLTF["useMuseoGLTF (Draco WASM + ErrorBoundary)"]
    Audio["Web Audio API Procedural Engine (Opt-In Muted)"]
  end

  Home --> Stage
  Home --> Entities
  TM --> Earth
  TM --> Entities
  TM --> Links
  Museum --> GLTF
  Museum --> Entities
  Museum --> Links
  Wings --> Stores
  Entities --> Plates
  Stage --> GLTF
  Stage --> Earth
  UI --> Audio
```

---

## Swiss-Bauhaus Design System

Canonical rules live in [`design.md`](./design.md) and [`.agents/rules/museo-3d-design.md`](./.agents/rules/museo-3d-design.md).

| Token | Hex | Role |
| :--- | :--- | :--- |
| **Obsidian Ink** | `#0A0A0A` | Primary dark gallery voids and display typography on limestone |
| **Architectural Charcoal** | `#171717` | Secondary consoles, dossier cards, and surface panels |
| **Museum Limestone** | `#EDE9E0` | Warm paper dossiers and display typography on obsidian |
| **Cadmium Yellow** | `#FFD400` | Strictly reserved for primary CTAs, active states, and accession marks |

- **3D-scene-only geological era tints:** `#B3261E` (Hadean–Archean) · `#1F6F8B` (Proterozoic) · `#4C9A5B` (Paleozoic) · `#E0701A` (Mesozoic) · `#4F86F7` (Cenozoic).
- **Typography:** `Geist` (`--font-geist-sans`, tight `-0.04em` to `-0.06em` display tracking) + `Geist Mono` (`--font-geist-mono`, `tabular-nums` for dates, measurements, and telemetry).
- **Geometry & Accessibility:** Strict `0px` sharp corners, `1px` architectural hairlines, no pill buttons or decorative glassmorphism, minimum `44×44px` mobile tap targets, `aria-live` announcements, and full `prefers-reduced-motion: reduce` support.

---

## Keyboard Shortcuts

| Scope | Key | Action |
| :--- | :--- | :--- |
| **Global** | `Cmd/Ctrl + K` | Open specimen archive search modal |
| **Inner Wings** | `1` – `4` | Navigate to Time Machine (`1`), Collection (`2`), Grand Hall (`3`), Compare (`4`) |
| **Time Machine** | `←` / `→` | Step to previous / next geological or human era |
| **Time Machine** | `1` – `7` | Jump directly to Era `01` through `07` (overrides global nav shortcuts on `/time-machine`) |
| **Time Machine** | `Space` | Toggle `Play Voyage` / `Pause` auto-tour |
| **Time Machine** | `Esc` | Pause voyage and reset zoom offset |

---

## 3D Asset & Performance Engineering

- **Modern Three.js (`0.185.1`):** Uses `THREE.Timer` (`useThreeTimer.ts`) connected to Page Visibility instead of deprecated `THREE.Clock`, preventing background-tab delta spikes.
- **Draco WebAssembly Decoding:** Configured centrally via `useGLTF.setDecoderPath('/draco/')` (`src/components/landing/stage/gltfConfig.ts`) with boolean `true`.
- **Resilient Rendering:** Every WebGL experience handles `webglcontextlost` / `webglcontextrestored`, isolates model failures behind `ModelErrorBoundary`, and retains crisp static `<Image>` fallbacks for immediate first paint and reduced-motion users.
- **Non-destructive materials:** Shared `useGLTF` cached materials are never mutated directly.
- **Verified Mesh Inventory:** Key models in `public/models/` include `trex-skull.glb` (`1.69 MB`), `rosetta-stone.glb` (`1.01 MB`), `nefertiti-bust.glb` (`4.18 MB`), `terracotta-warrior.glb` (`1.81 MB`), `trilobite.glb` (`0.74 MB`), `scene.glb` (`1.25 MB`, Antikythera mesh), `kpg-boundary-core.glb` (`0.31 MB`), `anomalocaris.glb` (`7.06 MB`), `stegosaurus.glb` (`5.43 MB`), and `otzi-iceman.glb` (`57.06 MB`, never preloaded on landing routes).
- **Motion Library Ownership:** `GSAP` (`src/lib/gsap.ts`) drives scroll choreography, `Anime.js v4` drives discrete spring micro-interactions, and `Framer Motion` drives disjoint editorial transitions.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js `16.2.11` (App Router + Turbopack) |
| **UI Runtime** | React `19.2.4` · TypeScript `5` (Strict) |
| **3D / WebGL** | Three.js `0.185.1` · `@react-three/fiber` `9.6.1` · `@react-three/drei` `10.7.7` · `@react-three/postprocessing` `3.0.4` · `@react-three/rapier` `2.2.0` |
| **Animation** | GSAP `3.15.0` · Anime.js `4.5.0` · Framer Motion `12.42.2` · Lenis `1.3.26` (disabled on `/` & full-screen 3D wings) |
| **State & Validation** | Zustand `5.0.14` · Zod `4.4.3` |
| **Styling** | Tailwind CSS v4 · `Geist` & `Geist Mono` via `next/font/google` |
| **Audio** | Procedural Web Audio API + Howler `2.2.4` (muted by default) |

---

## Quick Start

### Prerequisites
- **Node.js** `20+` (tested on Node `24`)
- **npm** `10+`

### 1. Clone & Install
```bash
git clone https://github.com/Yashrajdesai99/museo.git
cd museo
npm install
```
> `npm install` automatically runs `postinstall` (`node scripts/patch-threeui.js`).

### 2. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### 3. Type Check & Production Build
```bash
npx tsc --noEmit --pretty false
npm run build
npm start
```

### 4. Keep the Code Knowledge Graph Updated (Optional)
```bash
graphify update .
```

---

## Repository Structure

```text
museo/
├── .agents/rules/museo-3d-design.md   # Locked Bauhaus, 3D asset & motion invariants
├── docs/                              # Architecture, API reference & dev guide
├── public/
│   ├── draco/                         # Draco WASM geometry decoders
│   ├── images/                        # Curated editorial plates & collection photography
│   ├── models/                        # Verified 3D GLB/STL scans (33 files > 10 KB)
│   ├── textures/earth/                # NASA 2K surface, night lights, normal & specular maps
│   └── videos/                        # Editorial motion reel assets
├── src/
│   ├── app/                           # Next.js 16 App Router pages & /api/auth routes
│   ├── components/
│   │   ├── canvas/                    # ProceduralEarthSphere, Specimen3DViewer, Grand Hall
│   │   ├── landing/                   # Single-canvas scroll choreography & editorial bands
│   │   ├── signature/                 # Time Machine 3D observatory, data & landing section
│   │   └── ...                        # Navbar, Footer, Audio Guide, Certificate, Passport
│   ├── data/entities.ts               # 44 verified catalog records & discovery metadata
│   ├── lib/                           # GSAP wrapper, session auth, specimen plate map
│   ├── stores/                        # Zustand state stores
│   ├── types/                         # Discriminated union museum & catalog TypeScript types
│   └── utils/museumLinks.ts           # Institutional museum provenance & official portal map
├── CREDITS.md                         # Institutional, artist & asset provenance
└── design.md                          # Canonical Swiss-Bauhaus design specification
```

---

## Documentation & Attribution

| Document | Description |
| :--- | :--- |
| [`design.md`](./design.md) | Canonical Swiss-Bauhaus visual system, typography, and 3D architecture rules |
| [`CREDITS.md`](./CREDITS.md) | Museum institutional sources, catalog IDs, licenses, and 3D/audio attributions |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Rendering architecture, frame loop, and memory lifecycle |
| [`docs/API_REFERENCE.md`](./docs/API_REFERENCE.md) | Entity schema, stores, hooks, and auth API endpoints |
| [`docs/DEVELOPMENT_GUIDE.md`](./docs/DEVELOPMENT_GUIDE.md) | Setup, Draco mesh pipeline, testing, and deployment notes |

---

<div align="center">

<sub><strong>© 2026 MUSEO</strong> — Open Digital Museum of Deep Time &amp; Human Antiquity · Built for public &amp; classroom exploration.</sub>

</div>
