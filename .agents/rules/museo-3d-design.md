---
description: Locked MUSEO Bauhaus design system, verified 3D asset rules, and motion/performance invariants for src/ and public/models/.
---

# MUSEO Design, 3D & Motion Invariants

## 1. Locked Visual Identity
- **Palette**: `#0A0A0A` obsidian ink · `#171717` architectural charcoal · `#EDE9E0` warm museum limestone · `#FFD400` cadmium yellow accent. The 5 geological era tints (`#B3261E`, `#1F6F8B`, `#4C9A5B`, `#E0701A`, `#4F86F7`) are for **3D scenes only**.
- **Typography**: `Geist` (`--font-geist-sans`) + `Geist Mono` (`--font-geist-mono`, `tabular-nums` for ages/coordinates). Do not introduce serif display faces (`Newsreader`, `Playfair`, etc.) unless explicitly requested.
- **Geometry**: Strict `0px` sharp corners, `1px` architectural hairlines on flagship/editorial views, no pill buttons, no purple/indigo neon glows, no decorative `backdrop-blur` glassmorphism.
- **Accessibility & UX**: Keep native scrolling on `/` (`Lenis` stays disabled there in `SmoothScrollProvider.tsx`), default ambient audio muted (opt-in only), minimum `44×44px` mobile tap targets, and honor `prefers-reduced-motion: reduce`.

## 2. 3D Asset & WebGL Guardrails
- **Verify GLB byte sizes before wiring**: 34 files in `public/models/` are `~1.3 KB` placeholder stubs (`MUSEO MuseumAssetLoader GLB Pipeline v2.0`), including `antikythera-mechanism.glb` (`1,304 B`). Never load a `< 10 KB` stub. The real Antikythera mesh is `/models/scene.glb` (`1,305,648 B`, CC-BY-4.0 attribution required for Thomas Weibel) or use procedural geometry. Never preload `otzi-iceman.glb` (`59.8 MB`) on landing routes.
- **Single persistent Canvas on `/`**: Separate `stageVisible`, `stageInteractive`, and `stageMotionEnabled`. Default Canvas to `pointer-events: none`; enable pointer events only while user activates orbit inspection (`enableZoom={false}`, `enablePan={false}`, `Esc` to exit). Handle both `webglcontextlost` and `webglcontextrestored`, plus individual per-model `ModelErrorBoundary` fallbacks with static `<Image>` posters.
- **Drei `useGLTF` Draco configuration**: Call `useGLTF.setDecoderPath('/draco/')` centrally and pass boolean `true` (not a path string) as the second argument to `useGLTF` / `useGLTF.preload`.
- **Modern Three.js (`0.185.1+`)**: Use `THREE.Timer` (`connect(document)`, call `timer.update()` before `getDelta()` / `getElapsed()`, `timer.reset()` on hide/pause, `dispose()` on unmount) instead of deprecated `THREE.Clock` / `state.clock`.
- **Perspective-aware fitting**: Project transformed `Box3` corners into camera space accounting for FOV, aspect, depth, and center — never assume hard-coded `viewport.width > 6` (at `1440×900`, `fov: 38`, `z: 4.9`, world width is `≈5.4`). Never mutate shared `useGLTF` cached materials directly.

## 3. Motion Library Ownership
- **GSAP (`src/lib/gsap.ts`)**: Reuse the existing SSR-safe wrapper (`{ gsap, useGSAP, ScrollTrigger }`) with scoped `useGSAP(..., { scope })` for scroll-driven 3D choreography. Never import paid GSAP plugins.
- **Anime.js (`4.5.0`)**: Use ES named imports only (`animate`, `createTimeline`, `stagger`, `spring`, `createScope`), explicit spring parameters (`mass`, `stiffness`, `damping`, `velocity`), `scope.revert()` cleanup, and `prefers-reduced-motion` bypass. Never reinstall `@types/animejs` (v3 conflict).
- **Framer Motion**: Keep on non-conflicting editorial transitions only; never animate the same DOM element's `transform`/`opacity` with both Anime.js and Framer Motion. When snapping a `useSpring(raw)` immediately, call `.jump()` on both or anchor via CSS.

## 4. Verification Before Declaring Done
- Run `npx tsc --noEmit --pretty false` and `graphify update .` after code changes.
- Verify live desktop (`1440×900`) and mobile (`390×844`) renders, single WebGL context, zero console errors, `0px` horizontal overflow, and real performance metrics (`frameTimeMs`, draw calls, geometries, textures) before claiming completion.
