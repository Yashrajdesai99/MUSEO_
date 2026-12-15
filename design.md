# MUSEO — Canonical Design Specification

> Source of truth for UI tokens and runtime styles is [`src/app/globals.css`](src/app/globals.css). Engineering guardrails for 3D assets and motion live in [`.agents/rules/museo-3d-design.md`](.agents/rules/museo-3d-design.md).

## 1. Visual System (Swiss-Bauhaus Obsidian Museum)

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--color-ink` | `#0A0A0A` | Primary obsidian gallery voids, display typography on limestone |
| `--color-ink-soft` | `#171717` | Architectural charcoal console & secondary dark surfaces |
| `--color-paper` | `#EDE9E0` | Warm museum limestone surfaces, display typography on dark |
| `--color-accent` | `#FFD400` | Cadmium yellow reserved strictly for actions, active indicators, accession marks |

**3D-Scene-Only Geological Era Tints:**
- Hadean–Archean: `#B3261E`
- Proterozoic: `#1F6F8B`
- Paleozoic: `#4C9A5B`
- Mesozoic: `#E0701A`
- Cenozoic: `#4F86F7`

## 2. Typography
- **Display & Body:** `Geist` (`--font-geist-sans`), tight display tracking (`-0.04em` to `-0.06em`), generous hierarchy contrast, crisp `>= 4.5:1` body contrast.
- **Metadata / Measurements:** `Geist Mono` (`--font-geist-mono`) with `tabular-nums` for ages (`67.0 Ma`), coordinates, accession IDs, and telemetry readouts.

## 3. Architectural Grammar
- **Corners:** Strict `0px` sharp geometry across containers, plaques, controls, and buttons.
- **Dividers:** `1px` architectural hairlines (`rgba(242,237,228,0.15)` on obsidian, `rgba(14,14,14,0.20)` on paper).
- **Avoid:** Purple/indigo neon glows, gradient display text, pill badges, decorative `backdrop-blur` glassmorphism, comic drop shadows on hairline editorial views, or serif display substitutions.

## 4. Motion & 3D Architecture
- **One persistent WebGL `<Canvas>`** on `/` spanning Hero (`T. rex`), Strata (`kpg-boundary-core.glb` + tectonic rings), Pedestal (`Rosetta Stone` ↔ `Trilobite`), and Mechanism (procedural kinematic gear study + GLSL oxidation shader).
- **Native scroll** on `/` coupled to `GSAP ScrollTrigger` (no Lenis hijack on landing).
- **Discrete UI motion** via `Anime.js v4` (`createScope`, `prefers-reduced-motion` instant state); **editorial transitions** via `Framer Motion` on disjoint elements.
- **Opt-in audio:** Ambient sound defaults to muted (`localStorage.museo_sound_pref === 'enabled'`).
- **Static poster fallbacks:** Every 3D chapter keeps a matching high-resolution poster image visible at `t = 0ms`, during `webglcontextlost` recovery, on individual model errors, and under `prefers-reduced-motion: reduce`.
