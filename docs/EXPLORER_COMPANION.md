# MUSEO Interactive Explorer Companion (2.5D Stylized Three.js Rig)

A pure procedural **2.5D/3D stylized collectible character** built with Three.js (`0.185.1`) — zero photos, zero image sprites, zero videos.

## Architecture

| File | Responsibility |
| :--- | :--- |
| `src/components/explorer/explorerTextures.ts` | Pure procedural 512px PBR color, roughness & Sobel tangent-space normal maps (`heightToNormalCanvas`: hazel radial iris, herringbone khaki twill, full-grain saddle leather & stitching, flowing chestnut hair, hammered olive Jeep steel, fluted headlight lens, treaded rubber, radial AO shadow) — zero photos/videos |
| `src/components/explorer/explorer3DBuilder.ts` | Peak-3D stylized procedural Three.js rig with custom cinema softbox `createStudioEnvScene()` PMREM reflections, GLSL subsurface scatter & warm Fresnel rim shaders, baked vertex cavity AO, cast `PCFShadowMap` (`2048×2048`) shadows, oval-heart head with recessed orbital eye sockets & fleshy eyelid rims, thin bronze glasses with gold nose pads, root-shaded tapered hair lock ribbons, sleek pinched safari fedora, seamless sloping shoulders, notched lapels, flat twist-free bandolier straps with brass roller buckles, billowing breeches, lug-sole laced boots with tied bows + upgraded Willys Jeep (cooling louvers, side mirror, fluted headlights, chassis rails, axles, jerrycan, exhaust) |
| `src/components/explorer/Explorer25DStage.tsx` | Narrow-FOV 2.5D cinema camera, studio 3-point + cast-shadow key lighting, `THREE.Timer` 60fps animator (3D cursor & saccadic eye tracking, rapid blinking, 12 expressions, 6 lip-sync visemes, contrapposto idle, autonomous photo-snap & inspect vignettes, secondary spring physics, 4 cinematic entrances, smooth 3D Y-axis goodbye), context-loss handling, and full GPU disposal on unmount/hide |
| `src/components/explorer/ExplorerAvatarBadge.tsx` | Lightweight 2D Canvas launcher badge matching the 2.5D Explorer while `HIDDEN` (zero extra WebGL contexts when dismissed) |
| `src/components/explorer/explorerTypes.ts` | State machine, entrances, expressions, gestures, visemes, and message types |
| `src/components/explorer/explorerExpressions.ts` | 12-expression parameter table and damping/easing helpers |
| `src/components/explorer/explorerStateMachine.ts` | Guarded animation state transitions + shuffled session-aware entrance selector |
| `src/components/explorer/museumKnowledgeEngine.ts` | Zero-hallucination museum Q&A grounded in `src/data/entities.ts`, `EXTINCTION_EVENTS`, and `GUIDED_TOURS`, with follow-up memory & optional `ExplorerBrainAdapter` hook |
| `src/components/explorer/useExplorerVoice.ts` | Web Speech API TTS (`speechSynthesis` with word-boundary lip sync) and STT microphone input |
| `src/components/explorer/MuseoExplorerCompanion.tsx` | Floating Swiss-Bauhaus companion drawer (`#0A0A0A` / `#171717` / `#EDE9E0` / `#FFD400`), tight body hitbox, and collapsible `Rig` controls |

## Adding Expressions or Entrances

- **Expression**: add to `FacialExpression` (`explorerTypes.ts`), `EXPRESSION_CONFIGS` (`explorerExpressions.ts`), and `getExprPose()` inside `Explorer25DStage.tsx`.
- **Entrance**: add to `EntranceType` (`explorerTypes.ts`), `ALL_ENTRANCES` (`explorerStateMachine.ts`), and the `cur.state === 'ARRIVING'` branch in `Explorer25DStage.tsx`.
- **Live LLM backend**: implement `ExplorerBrainAdapter` and pass `<MuseoExplorerCompanion brainAdapter={apiAdapter} />` in `src/app/layout.tsx`.
