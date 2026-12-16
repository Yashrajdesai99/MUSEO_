'use client';

import { create } from 'zustand';

export type StageChapter = 'hero' | 'strata' | 'pedestal' | 'antikythera' | 'orrery' | 'none';
export type HeroSpecimenId = 'trex-sue' | 'rosetta-stone' | 'trilobite-paradoxides';
export type PedestalSpecimenId = 'rosetta-stone' | 'trilobite-paradoxides';
export type MaterialMode = 'patina' | 'clay' | 'wireframe';
export type LightingPreset = 'rembrandt' | 'raking' | 'overhead';

export interface SpecimenSpec {
  id: HeroSpecimenId;
  slug: string;
  index: string;
  shortLabel: string;
  title: string;
  age: string;
  coordinates: string;
  institution: string;
  modelUrl: string;
  poster: string;
  posterAlt: string;
  /** Target NDC-space fill fraction inside its safe viewport corridor */
  fitFactor: number;
  initialRotation: [number, number, number];
  annotations: {
    upper: string;
    lower: string;
  };
}

export const HERO_SPECIMENS: SpecimenSpec[] = [
  {
    id: 'trex-sue',
    slug: 'trex-sue',
    index: '01',
    shortLabel: 'T. rex',
    title: 'Tyrannosaurus rex skull — FMNH PR 2081',
    age: '67.0 Ma',
    coordinates: '41.8663° N, 87.6170° W',
    institution: 'Field Museum, Chicago',
    modelUrl: '/models/trex-skull.glb',
    poster: '/images/editorial/hero-trex-dramatic.jpg',
    posterAlt:
      'Monumental fossilized Tyrannosaurus rex skull illuminated by an overhead museum spotlight in an obsidian gallery',
    fitFactor: 0.90,
    initialRotation: [0.04, 0.56, 0],
    annotations: {
      upper: 'Maxilla & antorbital fenestra · ~1.5 m cranial length',
      lower: 'Hell Creek Formation · Late Cretaceous',
    },
  },
  {
    id: 'rosetta-stone',
    slug: 'rosetta-stone',
    index: '02',
    shortLabel: 'Rosetta',
    title: 'Rosetta Stone — Granodiorite Stele',
    age: '2.22 ka',
    coordinates: '31.4017° N, 30.4182° E',
    institution: 'British Museum, London',
    modelUrl: '/models/rosetta-stone.glb',
    poster: '/images/editorial/wing-compare-lab.jpg',
    posterAlt:
      'Museum basalt conservation table preview while the interactive Rosetta Stone 3D stele loads',
    fitFactor: 0.88,
    initialRotation: [0.04, -1.42, 0],
    annotations: {
      upper: 'Trilingual decree · Hieroglyphic / Demotic / Greek',
      lower: 'Memphis, Egypt · 196 BCE · Granodiorite',
    },
  },
  {
    id: 'trilobite-paradoxides',
    slug: 'trilobite-paradoxides',
    index: '03',
    shortLabel: 'Trilobite',
    title: 'Paradoxides davidis — Giant Trilobite',
    age: '505 Ma',
    coordinates: '51.8742° N, 5.2634° W',
    institution: 'Natural History Museum, London',
    modelUrl: '/models/trilobite.glb',
    poster: '/images/editorial/plate-trilobite.jpg',
    posterAlt: 'Fossilized giant Paradoxides trilobite embedded in dark slate shale',
    fitFactor: 0.88,
    initialRotation: [1.26, -0.14, 0.04],
    annotations: {
      upper: 'Segmented thoracic pleurae & compound optics',
      lower: 'St David’s Formation, Wales · Middle Cambrian',
    },
  },
];

export const PEDESTAL_SPECIMENS: Record<
  PedestalSpecimenId,
  {
    id: PedestalSpecimenId;
    slug: string;
    label: string;
    accession: string;
    age: string;
    material: string;
    dimensions: string;
    institution: string;
    modelUrl: string;
    poster: string;
    posterAlt: string;
    fitFactor: number;
    initialRotation: [number, number, number];
  }
> = {
  'rosetta-stone': {
    id: 'rosetta-stone',
    slug: 'rosetta-stone',
    label: 'Rosetta Stone',
    accession: 'EA24',
    age: '2.22 ka (196 BCE)',
    material: 'Granodiorite stele',
    dimensions: '112.3 × 75.7 × 28.4 cm',
    institution: 'British Museum, London',
    modelUrl: '/models/rosetta-stone.glb',
    poster: '/images/editorial/wing-compare-lab.jpg',
    posterAlt: 'Museum basalt conservation table preview while the Rosetta Stone 3D stele loads',
    fitFactor: 0.84,
    initialRotation: [0.04, -1.42, 0],
  },
  'trilobite-paradoxides': {
    id: 'trilobite-paradoxides',
    slug: 'trilobite-paradoxides',
    label: 'Giant Trilobite',
    accession: 'NHMUK I 15159',
    age: '505 Ma (Cambrian)',
    material: 'Slate-matrix exoskeleton',
    dimensions: '21.0 × 14.0 × 3.5 cm',
    institution: 'Natural History Museum, London',
    modelUrl: '/models/trilobite.glb',
    poster: '/images/editorial/plate-trilobite.jpg',
    posterAlt: 'Paradoxides davidis giant trilobite fossil in slate shale',
    fitFactor: 0.86,
    initialRotation: [1.26, -0.14, 0.04],
  },
};

export const STAGE_CANONICAL_CAMERA: Record<
  Exclude<StageChapter, 'none'>,
  [number, number, number]
> = {
  hero: [0, 0.2, 4.9],
  strata: [0, 0.25, 5.25],
  pedestal: [0, 0.24, 4.55],
  antikythera: [0.18, 0.24, 4.55],
  orrery: [0.0, 2.25, 3.65],
};

export const STAGE_CANONICAL_FOV = 38;

/** 3D-scene-only geological era colors (locked in globals.css) */
export const ERA_STAGE_COLORS = [
  '#B3261E', // 0 · Archean
  '#1F6F8B', // 1 · Cambrian
  '#4C9A5B', // 2 · Jurassic
  '#E0701A', // 3 · Cretaceous
  '#4F86F7', // 4 · Antiquity
] as const;

export interface SlotRect {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  visible: boolean;
}

export const EMPTY_RECT: SlotRect = {
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  width: 0,
  height: 0,
  visible: false,
};

/**
 * Mutable high-frequency bridge shared between GSAP ScrollTrigger and R3F useFrame.
 * Avoids triggering React re-renders during scroll or animation loops.
 */
export const stageStateRef: {
  activeChapter: StageChapter;
  chapterProgress: number; // 0..1 within active chapter
  scrollProgress: number; // 0..1 across full landing shell
  pointerX: number; // normalized -1..1
  pointerY: number; // normalized -1..1
  heroProgress: number;
  strataProgress: number;
  pedestalProgress: number;
  antikytheraProgress: number;
  orreryProgress: number;
  slots: Record<Exclude<StageChapter, 'none'>, SlotRect>;
  slotElements: Record<Exclude<StageChapter, 'none'>, HTMLElement | null>;
  orbitPivot: [number, number, number];
  fittedBounds: {
    chapter: StageChapter;
    centerX: number;
    centerY: number;
    bottomY: number;
    width: number;
  };
  timeDt: number;
  timeElapsed: number;
  resetOrbitNonce: number;
} = {
  activeChapter: 'hero',
  chapterProgress: 0,
  scrollProgress: 0,
  pointerX: 0,
  pointerY: 0,
  heroProgress: 0,
  strataProgress: 0,
  pedestalProgress: 0,
  antikytheraProgress: 0,
  orreryProgress: 0,
  slots: {
    hero: { ...EMPTY_RECT },
    strata: { ...EMPTY_RECT },
    pedestal: { ...EMPTY_RECT },
    antikythera: { ...EMPTY_RECT },
    orrery: { ...EMPTY_RECT },
  },
  slotElements: {
    hero: null,
    strata: null,
    pedestal: null,
    antikythera: null,
    orrery: null,
  },
  orbitPivot: [0, 0, 0],
  fittedBounds: {
    chapter: 'none',
    centerX: 0,
    centerY: 0,
    bottomY: -0.5,
    width: 1.5,
  },
  timeDt: 0.016,
  timeElapsed: 0,
  resetOrbitNonce: 0,
};

export type OrbitTarget = 'none' | 'hero' | 'pedestal' | 'antikythera' | 'orrery';

interface StageUIState {
  // Three explicitly separated runtime states (per architecture review)
  stageVisible: boolean;
  stageInteractive: boolean;
  stageMotionEnabled: boolean;

  activeChapter: StageChapter;
  heroSpecimenId: HeroSpecimenId;
  pedestalSpecimenId: PedestalSpecimenId;
  materialMode: MaterialMode;
  lightingPreset: LightingPreset;
  orbitTarget: OrbitTarget;
  strataEraIndex: number;
  corrosionYears: number;
  gearExploded: boolean;
  pedestalZoom: number; // 0.72 (close) .. 1.35 (wide)
  orreryPlaying: boolean;
  orrerySpeed: number;
  orrerySelectedPlanet: string;

  webglHealthy: boolean;
  webglRecovering: boolean;
  heroModelReady: boolean;
  pedestalModelReady: boolean;
  strataModelReady: boolean;
  orreryModelReady: boolean;
  failedModelIds: Record<string, boolean>;

  setStageVisible: (v: boolean) => void;
  setStageMotionEnabled: (v: boolean) => void;
  setActiveChapter: (c: StageChapter) => void;
  setHeroSpecimenId: (id: HeroSpecimenId) => void;
  setPedestalSpecimenId: (id: PedestalSpecimenId) => void;
  setMaterialMode: (mode: MaterialMode) => void;
  setLightingPreset: (preset: LightingPreset) => void;
  setOrbitTarget: (target: OrbitTarget) => void;
  setStrataEraIndex: (idx: number) => void;
  setCorrosionYears: (years: number) => void;
  setGearExploded: (exploded: boolean) => void;
  setPedestalZoom: (zoom: number) => void;
  adjustPedestalZoom: (delta: number) => void;
  setOrreryPlaying: (playing: boolean) => void;
  setOrrerySpeed: (speed: number) => void;
  setOrrerySelectedPlanet: (planetId: string) => void;
  setWebglStatus: (healthy: boolean, recovering?: boolean) => void;
  setHeroModelReady: (ready: boolean) => void;
  setPedestalModelReady: (ready: boolean) => void;
  setStrataModelReady: (ready: boolean) => void;
  setOrreryModelReady: (ready: boolean) => void;
  markModelFailed: (id: string, failed: boolean) => void;
  triggerResetOrbit: () => void;
}

export const useStageStore = create<StageUIState>((set) => ({
  stageVisible: true,
  stageInteractive: false,
  stageMotionEnabled: true,

  activeChapter: 'hero',
  heroSpecimenId: 'trex-sue',
  pedestalSpecimenId: 'rosetta-stone',
  materialMode: 'patina',
  lightingPreset: 'rembrandt',
  orbitTarget: 'none',
  strataEraIndex: 3,
  corrosionYears: 400,
  gearExploded: false,
  pedestalZoom: 1.0,
  orreryPlaying: true,
  orrerySpeed: 1,
  orrerySelectedPlanet: 'earth',

  webglHealthy: true,
  webglRecovering: false,
  heroModelReady: false,
  pedestalModelReady: false,
  strataModelReady: false,
  orreryModelReady: false,
  failedModelIds: {},

  setStageVisible: (stageVisible) =>
    set((s) =>
      s.stageVisible === stageVisible
        ? s
        : {
            stageVisible,
            // Always release orbit capture when leaving stage visibility
            ...(stageVisible ? {} : { stageInteractive: false, orbitTarget: 'none' as const }),
          }
    ),
  setStageMotionEnabled: (stageMotionEnabled) =>
    set((s) => (s.stageMotionEnabled === stageMotionEnabled ? s : { stageMotionEnabled })),
  setActiveChapter: (activeChapter) =>
    set((s) => {
      if (s.activeChapter === activeChapter) return s;
      // Release orbit if user scrolled away from the inspected chapter
      const shouldDropOrbit = s.orbitTarget !== 'none' && s.orbitTarget !== activeChapter;
      return {
        activeChapter,
        ...(shouldDropOrbit ? { orbitTarget: 'none' as const, stageInteractive: false } : {}),
      };
    }),
  setHeroSpecimenId: (heroSpecimenId) =>
    set({ heroSpecimenId, heroModelReady: false, orbitTarget: 'none', stageInteractive: false }),
  setPedestalSpecimenId: (pedestalSpecimenId) =>
    set({ pedestalSpecimenId, pedestalModelReady: false }),
  setMaterialMode: (materialMode) => set({ materialMode }),
  setLightingPreset: (lightingPreset) => set({ lightingPreset }),
  setOrbitTarget: (orbitTarget) =>
    set({ orbitTarget, stageInteractive: orbitTarget !== 'none' }),
  setStrataEraIndex: (strataEraIndex) => set({ strataEraIndex }),
  setCorrosionYears: (corrosionYears) => set({ corrosionYears }),
  setGearExploded: (gearExploded) => set({ gearExploded }),
  setPedestalZoom: (pedestalZoom) =>
    set({ pedestalZoom: Math.min(1.35, Math.max(0.7, Number(pedestalZoom.toFixed(2)))) }),
  adjustPedestalZoom: (delta) =>
    set((s) => ({
      pedestalZoom: Math.min(1.35, Math.max(0.7, Number((s.pedestalZoom + delta).toFixed(2)))),
    })),
  setOrreryPlaying: (orreryPlaying) => set({ orreryPlaying }),
  setOrrerySpeed: (orrerySpeed) => set({ orrerySpeed }),
  setOrrerySelectedPlanet: (orrerySelectedPlanet) => set({ orrerySelectedPlanet }),
  setWebglStatus: (webglHealthy, webglRecovering = false) =>
    set({
      webglHealthy,
      webglRecovering,
      ...(webglHealthy ? {} : { stageInteractive: false, orbitTarget: 'none' as const }),
    }),
  setHeroModelReady: (heroModelReady) => set({ heroModelReady }),
  setPedestalModelReady: (pedestalModelReady) => set({ pedestalModelReady }),
  setStrataModelReady: (strataModelReady) => set({ strataModelReady }),
  setOrreryModelReady: (orreryModelReady) => set({ orreryModelReady }),
  markModelFailed: (id, failed) =>
    set((s) => ({ failedModelIds: { ...s.failedModelIds, [id]: failed } })),
  triggerResetOrbit: () => {
    stageStateRef.resetOrbitNonce += 1;
    set({ pedestalZoom: 1.0 });
  },
}));
