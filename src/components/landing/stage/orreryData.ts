export type OrreryPlanetId =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'neptune'
  | 'uranus';

export interface OrreryPlanetMeta {
  id: OrreryPlanetId;
  order: string;
  name: string;
  /** Exact horizontal distance from Sun axis (0,0) in Root glTF space */
  orbitRadius: number;
  /** GLB arm node name driving this planet */
  nodeName: string;
  /** Harmonic turn count inside the 256s Take 01 animation loop */
  turnsPerLoop: number;
  /** Real astronomical orbital period */
  periodLabel: string;
  /** Real mean distance from the Sun */
  distanceAU: string;
  /** Real equatorial diameter */
  diameterKm: string;
  /** Concise museum plaque note */
  note: string;
  swatch: string;
}

/**
 * Verified orbital radii measured directly from public/models/orrery.glb.
 * Note: The original Sketchfab model places p7.neptune at r=0.826 and
 * p8.uranus at r=0.933 (swapped relative to real semi-major axes), so
 * ring highlights bind to each mesh's exact physical track in the GLB.
 */
export const ORRERY_PLANETS: OrreryPlanetMeta[] = [
  {
    id: 'mercury',
    order: '01',
    name: 'Mercury',
    orbitRadius: 0.1961,
    nodeName: 'p1.stk',
    turnsPerLoop: 128,
    periodLabel: '87.97 d',
    distanceAU: '0.39 AU',
    diameterKm: '4,879 km',
    note: 'Innermost silicate world; drives the fastest harmonic arm in the gear train.',
    swatch: '#9B9A96',
  },
  {
    id: 'venus',
    order: '02',
    name: 'Venus',
    orbitRadius: 0.3018,
    nodeName: 'p2.stk',
    turnsPerLoop: 64,
    periodLabel: '224.7 d',
    distanceAU: '0.72 AU',
    diameterKm: '12,104 km',
    note: 'Dense sulfuric cloud deck rotating retrograde beneath an intense greenhouse shroud.',
    swatch: '#D9A05B',
  },
  {
    id: 'earth',
    order: '03',
    name: 'Earth',
    orbitRadius: 0.4078,
    nodeName: 'p3.stk',
    turnsPerLoop: 32,
    periodLabel: '365.25 d',
    distanceAU: '1.00 AU',
    diameterKm: '12,742 km',
    note: 'Liquid-water biosphere and the reference frame for MUSEO’s 4.54 Ga Time Machine.',
    swatch: '#4F86F7',
  },
  {
    id: 'mars',
    order: '04',
    name: 'Mars',
    orbitRadius: 0.5107,
    nodeName: 'p4.stk',
    turnsPerLoop: 16,
    periodLabel: '686.98 d',
    distanceAU: '1.52 AU',
    diameterKm: '6,779 km',
    note: 'Iron-oxide desert planet hosting Olympus Mons and ancient fluvial valley networks.',
    swatch: '#C85D3B',
  },
  {
    id: 'jupiter',
    order: '05',
    name: 'Jupiter',
    orbitRadius: 0.6161,
    nodeName: 'p5.stk',
    turnsPerLoop: 8,
    periodLabel: '11.86 yr',
    distanceAU: '5.20 AU',
    diameterKm: '139,820 km',
    note: 'Gas giant holding 2.5× the combined mass of every other planet in the system.',
    swatch: '#C9A882',
  },
  {
    id: 'saturn',
    order: '06',
    name: 'Saturn',
    orbitRadius: 0.7205,
    nodeName: 'p6.stk',
    turnsPerLoop: 4,
    periodLabel: '29.45 yr',
    distanceAU: '9.58 AU',
    diameterKm: '116,460 km',
    note: 'Encircled by icy ring bands mounted at an inclined axial plane on arm p6.',
    swatch: '#D8C292',
  },
  {
    id: 'neptune',
    order: '07',
    name: 'Neptune',
    orbitRadius: 0.8261,
    nodeName: 'p7.stk',
    turnsPerLoop: 2,
    periodLabel: '164.8 yr',
    distanceAU: '30.05 AU',
    diameterKm: '49,244 km',
    note: 'Deep-blue ice giant driven by supersonic winds; placed on track 7 in this model.',
    swatch: '#3E65D6',
  },
  {
    id: 'uranus',
    order: '08',
    name: 'Uranus',
    orbitRadius: 0.9325,
    nodeName: 'p8.stk',
    turnsPerLoop: 1,
    periodLabel: '84.01 yr',
    distanceAU: '19.20 AU',
    diameterKm: '50,724 km',
    note: 'Cyan methane-rich ice giant orbiting on the outermost brass arm of the sculpture.',
    swatch: '#8FC8CF',
  },
];

export const ORRERY_SPEED_PRESETS = [0.25, 1, 3, 8] as const;
export const ORRERY_MODEL_URL = '/models/orrery.glb';
export const ORRERY_POSTER_URL = '/images/editorial/orrery-poster.jpg';

/** Exact GLB bounds measured around the true Sun spin axis (x=0, z=0) */
export const ORRERY_WORLD_MIN_Y = -0.9814;
export const ORRERY_WORLD_MAX_Y = 0.2711;
export const ORRERY_CENTER_OFFSET_Y = -(ORRERY_WORLD_MIN_Y + ORRERY_WORLD_MAX_Y) * 0.5;
export const ORRERY_PLANET_PLANE_Y = 0.1404;
export const ORRERY_SUN_CENTER_Y = 0.1484;
export const ORRERY_OUTER_RADIUS = 1.335;

export const ORRERY_ATTRIBUTION = {
  title: 'Orrery',
  author: 'buttr_toes',
  license: 'CC-BY-4.0',
  sourceUrl: 'https://sketchfab.com/3d-models/orrery-44849150982d4c228fca951a66df604f',
};
