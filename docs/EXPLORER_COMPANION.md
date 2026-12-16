# MUSEO Interactive Explorer Companion (Blender 5.2 Sculpted GLB + AnimationMixer)

A real **Blender 5.2 LTS sculpted 3D character and Willys Jeep** exported as self-contained `.glb` assets with embedded PBR textures, skeletal `Armature` skinning, facial Shape Key morph targets, facial control bones, and 9 baked NLA animation clips — zero photos, zero image sprites, zero videos.

## Architecture

| File | Responsibility |
| :--- | :--- |
| `public/models/explorer-companion.glb` | Voxel-remeshed seamless Pixar-style Explorer sculpted in Blender 5.2 LTS (`ExplorerHead` with `smile`/`cheek_puff`/`jaw_open` morph targets, facial bones `EyeL/R`, `EyelidBoneL/R`, `BrowBoneL/R`, `MouthBone`, `TeethBone`, 512px amber-hazel iris eyeballs, swept chestnut hair locks, pinched fedora, thin bronze glasses, shrinkwrapped flat leather bandolier straps, billowing breeches, 3D lug boots with tied bows) + 9 baked NLA clips (`Idle`, `Wave`, `Salute`, `Walk`, `Think`, `Present`, `Point`, `Cheer`, `Shrug`) |
| `public/models/explorer-jeep.glb` | Beveled Blender 5.2 LTS Willys Expedition Jeep (`Chassis`, `SteeringWheel`, `Wheel_FL`/`FR`/`RL`/`RR` with 3D tread lugs, 7-slot grille, hood louvers, split windshield + side mirror, tow rope, shovel, jerrycan, spare tire, 5-point star) |
| `src/components/explorer/ExplorerGLBStage.tsx` | Primary 3D stage loading both GLBs via `GLTFLoader` with crossfading `THREE.AnimationMixer`, Gaussian-smoothed morph-target facial blending, anatomical parent-space bone tracking (pointer gaze, double-blink + lash sweep, brow tilt/raise, lip-sync mouth/teeth), custom studio softbox `PMREMGenerator` reflections, `2048×2048` `PCFShadowMap` shadows, arrival portal ring, camera impact shake, dust/sparkle pools, atmospheric Jeep headlight cones, and automatic fallback to `Explorer25DStage` |
| `src/components/explorer/explorerTextures.ts` | Procedural fallback texture generator used by `Explorer25DStage` |
| `src/components/explorer/explorer3DBuilder.ts` | Houses `createStudioEnvScene()` studio softbox reflections + procedural fallback Explorer/Jeep builder |
| `src/components/explorer/Explorer25DStage.tsx` | Procedural WebGL fallback stage (mounted only if GLB fetch ever fails) |
| `src/components/explorer/ExplorerAvatarBadge.tsx` | Lightweight 2D Canvas launcher badge matching the 2.5D Explorer while `HIDDEN` (zero extra WebGL contexts when dismissed) |
| `src/components/explorer/explorerTypes.ts` | State machine, entrances, expressions, gestures, visemes, and message types |
| `src/components/explorer/explorerExpressions.ts` | 12-expression parameter table and damping/easing helpers |
| `src/components/explorer/explorerStateMachine.ts` | Guarded animation state transitions + shuffled session-aware entrance selector |
| `src/components/explorer/museumKnowledgeEngine.ts` | Zero-hallucination museum Q&A grounded in `src/data/entities.ts`, `EXTINCTION_EVENTS`, and `GUIDED_TOURS`, with follow-up memory & optional `ExplorerBrainAdapter` hook |
| `src/components/explorer/useExplorerVoice.ts` | Web Speech API TTS (`speechSynthesis` with word-boundary lip sync) and STT microphone input |
| `src/components/explorer/MuseoExplorerCompanion.tsx` | Floating Swiss-Bauhaus companion drawer (`#0A0A0A` / `#171717` / `#EDE9E0` / `#FFD400`), tight body hitbox, and collapsible `Rig` controls |

## Adding Expressions or Entrances

- **Expression**: add to `FacialExpression` (`explorerTypes.ts`), `EXPRESSION_CONFIGS` (`explorerExpressions.ts`), and `exprMorphTargets()` inside `ExplorerGLBStage.tsx` (plus `getExprPose()` in fallback `Explorer25DStage.tsx`).
- **Entrance**: add to `EntranceType` (`explorerTypes.ts`), `ALL_ENTRANCES` (`explorerStateMachine.ts`), and the `cur.state === 'ARRIVING'` branch in `ExplorerGLBStage.tsx` (and fallback `Explorer25DStage.tsx`).
- **Live LLM backend**: implement `ExplorerBrainAdapter` and pass `<MuseoExplorerCompanion brainAdapter={apiAdapter} />` in `src/app/layout.tsx`.
