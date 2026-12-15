export interface TimeMilestone {
  date: string;
  title: string;
  detail: string;
}

export interface TimeSpecimenLink {
  id: string;
  label: string;
  age: string;
  category: string;
}

export interface EraTelemetry {
  surfaceTemp: string;
  oxygen: string;
  dayLength: string;
  moonDistanceKm: string;
  lifeForm: string;
}

export interface TimeMachineEra {
  id: string;
  index: string;
  domain: 'Geological Time' | 'Human History';
  title: string;
  shortLabel: string;
  dateRange: string;
  anchorDate: string;
  headline: string;
  summary: string;
  visualType: 'earth-3d' | 'hybrid-plate';
  earthEra: number;
  showClouds: boolean;
  showCityLights: boolean;
  cameraDistance: number;
  cameraTilt: number;
  /** Canonical design.md 3D-scene-only geological era tint (used inside WebGL & proportional chart) */
  sceneTint: string;
  sceneGlowRgb: string;
  /** Real proportional share of Earth's 4.54 billion year timeline */
  durationPct: number;
  durationLabel: string;
  /** Simulated Moon orbit radius & accretion debris intensity inside 3D scene */
  moonDistance: number;
  moonScale: number;
  debrisIntensity: number;
  telemetry: EraTelemetry;
  image: string;
  imageAlt: string;
  plateCaption?: string;
  keyDevelopments: string[];
  milestones: TimeMilestone[];
  specimens: TimeSpecimenLink[];
  relatedRoute?: { label: string; href: string };
}

// 3D-scene-only era tints per design.md:
// Hadean–Archean #B3261E · Proterozoic #1F6F8B · Paleozoic #4C9A5B · Mesozoic #E0701A · Cenozoic #4F86F7
export const TIME_MACHINE_ERAS: TimeMachineEra[] = [
  {
    id: 'formation',
    index: '01',
    domain: 'Geological Time',
    title: 'Formation of Earth',
    shortLabel: 'Earth Forms',
    dateRange: '4.54 – 4.00 Ga',
    anchorDate: '4.54 Ga',
    headline: 'Accretion, magma oceans, and the birth of the Moon',
    summary:
      'Dust and planetesimals coalesced inside the young solar nebula to form a molten rocky world. A giant Mars-sized impact formed the Moon, while heavy iron sank to build Earth’s core and magnetic shield.',
    visualType: 'earth-3d',
    earthEra: 0.0,
    showClouds: false,
    showCityLights: false,
    cameraDistance: 3.65,
    cameraTilt: 0.22,
    sceneTint: '#B3261E',
    sceneGlowRgb: '179, 38, 30',
    durationPct: 11.89,
    durationLabel: '540 Myr · 11.9%',
    moonDistance: 1.92,
    moonScale: 0.24,
    debrisIntensity: 1.0,
    telemetry: {
      surfaceTemp: '~1,200 °C',
      oxygen: '< 0.0001%',
      dayLength: '~6.0 hrs',
      moonDistanceKm: '~22,500 km',
      lifeForm: 'Prebiotic',
    },
    image: '/images/editorial/wing-earth-globe.jpg',
    imageAlt: 'Young planetary globe illuminated inside a dark museum observatory',
    keyDevelopments: [
      'Core-mantle differentiation establishes Earth’s early geodynamo',
      'Giant impact spawns the Earth–Moon system (~4.51 Ga)',
      'First surviving detrital zircon crystals record early liquid water (~4.40 Ga)',
    ],
    milestones: [
      { date: '4.54 Ga', title: 'Solar nebula accretion', detail: 'Earth forms across tens of millions of years of planetary collisions.' },
      { date: '4.51 Ga', title: 'Lunar-forming impact', detail: 'An orbiting debris ring condenses into the Moon, stabilizing axial tilt.' },
      { date: '4.40 Ga', title: 'Jack Hills zircons', detail: 'Oxygen isotopes hint at liquid oceans on a rapidly cooling crust.' },
    ],
    specimens: [
      { id: 'zircon-crystal', label: 'Jack Hills Zircon Crystal', age: '4.40 Ga', category: 'Mineral' },
    ],
  },
  {
    id: 'precambrian',
    index: '02',
    domain: 'Geological Time',
    title: 'Precambrian',
    shortLabel: 'Precambrian',
    dateRange: '4.00 Ga – 541 Ma',
    anchorDate: '3.48 Ga',
    headline: 'Microbial oceans, oxygen, and the first multicellular life',
    summary:
      'Spanning nearly 88% of Earth’s entire history, the Precambrian saw Archean cyanobacterial reefs release the first free oxygen, trigger global glaciations, and give rise to soft-bodied Ediacaran organisms.',
    visualType: 'earth-3d',
    earthEra: 1.65,
    showClouds: true,
    showCityLights: false,
    cameraDistance: 3.55,
    cameraTilt: -0.14,
    sceneTint: '#1F6F8B',
    sceneGlowRgb: '31, 111, 139',
    durationPct: 76.19,
    durationLabel: '3.46 Gyr · 76.2%',
    moonDistance: 2.18,
    moonScale: 0.21,
    debrisIntensity: 0.14,
    telemetry: {
      surfaceTemp: '−40 to +70 °C',
      oxygen: '0.1% → 8%',
      dayLength: '~18.0 hrs',
      moonDistanceKm: '~260,000 km',
      lifeForm: 'Microbes & Ediacarans',
    },
    image: '/images/editorial/plate-stromatolite.jpg',
    imageAlt: 'Layered Archean stromatolite dome showing ancient microbial laminations',
    keyDevelopments: [
      'Layered cyanobacterial mats (stromatolites) pump oxygen into oceans',
      'Great Oxidation Event rewrites atmosphere and iron chemistry (~2.4 Ga)',
      'First macroscopic soft-bodied Ediacaran fronds carpet seafloors (~575 Ma)',
    ],
    milestones: [
      { date: '3.48 Ga', title: 'Pilbara stromatolites', detail: 'Oldest widely recognized fossilized microbial reef structures.' },
      { date: '1.87 Ga', title: 'Grypania spiralis', detail: 'Early coiled macroscopic algal filaments appear in banded iron rock.' },
      { date: '560 Ma', title: 'Ediacaran biota', detail: 'Charnia and Dickinsonia pioneer multicellular deep-sea ecosystems.' },
    ],
    specimens: [
      { id: 'stromatolite-pilbara', label: 'Pilbara Stromatolite', age: '3.48 Ga', category: 'Fossil' },
      { id: 'grypania-spiralis', label: 'Grypania spiralis', age: '1.87 Ga', category: 'Fossil' },
      { id: 'charnia-masoni', label: 'Charnia masoni', age: '560 Ma', category: 'Fossil' },
    ],
  },
  {
    id: 'paleozoic',
    index: '03',
    domain: 'Geological Time',
    title: 'Paleozoic',
    shortLabel: 'Paleozoic',
    dateRange: '541 – 252 Ma',
    anchorDate: '505 Ma',
    headline: 'Armor, ancient forests, and the first vertebrates on land',
    summary:
      'Hard shells, jointed limbs, and compound eyes burst across Cambrian seas. Over 290 million years, plants and tetrapods colonized land before the devastating end-Permian extinction cleared ancient ecosystems.',
    visualType: 'earth-3d',
    earthEra: 3.0,
    showClouds: true,
    showCityLights: false,
    cameraDistance: 3.5,
    cameraTilt: 0.24,
    sceneTint: '#4C9A5B',
    sceneGlowRgb: '76, 154, 91',
    durationPct: 6.37,
    durationLabel: '289 Myr · 6.4%',
    moonDistance: 2.38,
    moonScale: 0.19,
    debrisIntensity: 0.0,
    telemetry: {
      surfaceTemp: '+22 °C avg',
      oxygen: '15% → 30%',
      dayLength: '~21.5 hrs',
      moonDistanceKm: '~355,000 km',
      lifeForm: 'Trilobites & Tetrapods',
    },
    image: '/images/editorial/plate-trilobite.jpg',
    imageAlt: 'Giant Paradoxides trilobite fossil embedded in dark slate shale',
    keyDevelopments: [
      'Cambrian radiation of trilobites, anomalocaridids, and reef builders',
      'Lobed-fin fishes transition onto coastal wetlands (~375 Ma)',
      'Permian sail-backed synapsids precede the Great Dying (252 Ma)',
    ],
    milestones: [
      { date: '505 Ma', title: 'Middle Cambrian seas', detail: 'Giant Paradoxides trilobites patrol coastal muddy shelves.' },
      { date: '375 Ma', title: 'Tiktaalik roseae', detail: 'Transitional fish-tetrapod bridges water and terrestrial locomotion.' },
      { date: '252 Ma', title: 'End-Permian crisis', detail: 'Siberian Traps volcanism eliminates most marine and land species.' },
    ],
    specimens: [
      { id: 'anomalocaris-canadensis', label: 'Anomalocaris canadensis', age: '508 Ma', category: 'Fossil' },
      { id: 'trilobite-paradoxides', label: 'Giant Trilobite', age: '505 Ma', category: 'Fossil' },
      { id: 'dunkleosteus-terrelli', label: 'Dunkleosteus terrelli', age: '360 Ma', category: 'Fossil' },
      { id: 'dimetrodon-grandis', label: 'Dimetrodon grandis', age: '280 Ma', category: 'Fossil' },
    ],
  },
  {
    id: 'mesozoic',
    index: '04',
    domain: 'Geological Time',
    title: 'Mesozoic',
    shortLabel: 'Mesozoic',
    dateRange: '252 – 66 Ma',
    anchorDate: '67 Ma',
    headline: 'Age of reptiles, feathered flight, and the Chicxulub impact',
    summary:
      'As Pangaea fractured into modern ocean basins, dinosaurs dominated land, pterosaurs crossed skies, and feathered theropods gave rise to birds—until the 66 Ma asteroid strike ended non-avian dinosaurs.',
    visualType: 'earth-3d',
    earthEra: 4.0,
    showClouds: true,
    showCityLights: false,
    cameraDistance: 3.45,
    cameraTilt: -0.18,
    sceneTint: '#E0701A',
    sceneGlowRgb: '224, 112, 26',
    durationPct: 4.10,
    durationLabel: '186 Myr · 4.1%',
    moonDistance: 2.52,
    moonScale: 0.18,
    debrisIntensity: 0.28,
    telemetry: {
      surfaceTemp: '+24 °C avg',
      oxygen: '~23%',
      dayLength: '~23.2 hrs',
      moonDistanceKm: '~376,000 km',
      lifeForm: 'Dinosaurs & Early Birds',
    },
    image: '/images/editorial/hero-trex-dramatic.jpg',
    imageAlt: 'Tyrannosaurus rex skull illuminated inside a dark obsidian museum hall',
    keyDevelopments: [
      'Early birds evolve from feathered theropod dinosaurs (~150 Ma)',
      'Flowering plants diversify alongside Late Cretaceous megafauna',
      'K–Pg boundary iridium clay marks the 66 Ma Chicxulub impact',
    ],
    milestones: [
      { date: '150 Ma', title: 'Archaeopteryx', detail: 'Lagoon limestone preserves asymmetrical flight feathers and teeth.' },
      { date: '67 Ma', title: 'Tyrannosaurus “Sue”', detail: 'Late Cretaceous apex predator patrols Hell Creek floodplains.' },
      { date: '66 Ma', title: 'Chicxulub asteroid', detail: 'Global ejecta layer triggers Earth’s fifth mass extinction.' },
    ],
    specimens: [
      { id: 'stegosaurus-sophie', label: 'Stegosaurus “Sophie”', age: '152 Ma', category: 'Fossil' },
      { id: 'archaeopteryx-london', label: 'Archaeopteryx', age: '150 Ma', category: 'Fossil' },
      { id: 'trex-sue', label: '“Sue” the T. rex', age: '67 Ma', category: 'Fossil' },
      { id: 'triceratops-hatcher', label: 'Triceratops horridus', age: '66 Ma', category: 'Fossil' },
    ],
  },
  {
    id: 'cenozoic',
    index: '05',
    domain: 'Geological Time',
    title: 'Cenozoic',
    shortLabel: 'Cenozoic',
    dateRange: '66 – 3.5 Ma',
    anchorDate: '25 Ma',
    headline: 'Mammalian radiation, drifting continents, and cooling climates',
    summary:
      'With large non-avian dinosaurs gone, mammals radiated into oceans, forests, and grasslands. Tectonic collisions raised the Himalayas and Andes, reshaping global monsoons and Antarctic ice sheets.',
    visualType: 'earth-3d',
    earthEra: 5.0,
    showClouds: true,
    showCityLights: false,
    cameraDistance: 3.5,
    cameraTilt: 0.14,
    sceneTint: '#4F86F7',
    sceneGlowRgb: '79, 134, 247',
    durationPct: 1.38,
    durationLabel: '62.5 Myr · 1.4%',
    moonDistance: 2.66,
    moonScale: 0.17,
    debrisIntensity: 0.0,
    telemetry: {
      surfaceTemp: '+14 °C avg',
      oxygen: '21.0%',
      dayLength: '23.9 hrs',
      moonDistanceKm: '~383,000 km',
      lifeForm: 'Mammals & Megalodon',
    },
    image: '/images/collection/megalodon-tooth.webp',
    imageAlt: 'Fossilized serrated Megalodon shark tooth plate',
    keyDevelopments: [
      'Modern whale, primate, and grazing mammal lineages emerge',
      'Himalayan uplift drives progressive Cenozoic global cooling',
      'Apex Neogene sharks including Otodus megalodon patrol warm oceans',
    ],
    milestones: [
      { date: '56 Ma', title: 'Thermal Maximum', detail: 'Rapid greenhouse warming reshapes early mammal distribution.' },
      { date: '34 Ma', title: 'Antarctic ice sheets', detail: 'Earth shifts from a greenhouse world into an icehouse climate.' },
      { date: '15 Ma', title: 'Megalodon seas', detail: 'Giant macropredatory sharks dominate coastal whale migrations.' },
    ],
    specimens: [
      { id: 'megalodon-tooth', label: 'Megalodon Tooth', age: '10 Ma', category: 'Fossil' },
    ],
  },
  {
    id: 'early-humans',
    index: '06',
    domain: 'Human History',
    title: 'Early Humans',
    shortLabel: 'Early Humans',
    dateRange: '3.5 Ma – 10 ka',
    anchorDate: '3.2 Ma',
    headline: 'Bipedal hominins, stone craftsmanship, and Ice Age migration',
    summary:
      'In contrast to geological eons lasting billions of years, human prehistory unfolds inside the final 0.08% of Earth’s clock—from upright Australopithecus afarensis to symmetric handaxes and Alpine copper tools.',
    visualType: 'hybrid-plate',
    earthEra: 5.0,
    showClouds: true,
    showCityLights: false,
    cameraDistance: 3.3,
    cameraTilt: 0.1,
    sceneTint: '#EDE9E0',
    sceneGlowRgb: '79, 134, 247',
    durationPct: 0.077,
    durationLabel: '3.49 Myr · 0.08%',
    moonDistance: 2.75,
    moonScale: 0.17,
    debrisIntensity: 0.0,
    telemetry: {
      surfaceTemp: '+9 to +14 °C',
      oxygen: '21.0%',
      dayLength: '24.0 hrs',
      moonDistanceKm: '384,400 km',
      lifeForm: 'Hominins',
    },
    image: '/images/collection/lucy-australopithecus.webp',
    imageAlt: 'Archival specimen photograph of Australopithecus fossil remains',
    plateCaption: 'Lucy (AL 288-1)',
    keyDevelopments: [
      'Habitual bipedalism evidenced by AL 288-1 (“Lucy”) in Ethiopia',
      'Standardized symmetric Acheulean stone handaxes spread (~1.7 Ma)',
      'Symbolic art, figurines, and survival gear span Ice Age Europe',
    ],
    milestones: [
      { date: '3.2 Ma', title: 'Lucy (AL 288-1)', detail: 'Early hominin pelvis & femur confirm efficient upright walking.' },
      { date: '1.5 Ma', title: 'Acheulean handaxe', detail: 'Bifacial stone tool tradition spans Africa and Eurasia.' },
      { date: '5.3 ka', title: 'Ötzi the Iceman', detail: 'Preserved Alpine traveler carrying a flanged copper-blade axe.' },
    ],
    specimens: [
      { id: 'lucy-australopithecus', label: 'Lucy (AL 288-1)', age: '3.2 Ma', category: 'Fossil' },
      { id: 'acheulean-handaxe', label: 'Acheulean Handaxe', age: '1.5 Ma', category: 'Artifact' },
      { id: 'otzi-iceman', label: 'Ötzi’s Copper Axe', age: '5.3 ka', category: 'Relic' },
    ],
  },
  {
    id: 'ancient-civilizations',
    index: '07',
    domain: 'Human History',
    title: 'Civilizations',
    shortLabel: 'Civilizations',
    dateRange: '10 ka – 500 yrs',
    anchorDate: '150 BCE',
    headline: 'Writing, monumental architecture, law, and analog computation',
    summary:
      'In the final blink of planetary time — 0.0002% of Earth’s story — settled cities invented writing, golden royal funerary art, trilingual decrees, and bronze geared astronomical computers.',
    visualType: 'hybrid-plate',
    earthEra: 5.0,
    showClouds: false,
    showCityLights: true,
    cameraDistance: 3.1,
    cameraTilt: 0.28,
    sceneTint: '#FFD400',
    sceneGlowRgb: '255, 212, 0',
    durationPct: 0.00022,
    durationLabel: '10 Kyr · 0.0002%',
    moonDistance: 2.8,
    moonScale: 0.16,
    debrisIntensity: 0.0,
    telemetry: {
      surfaceTemp: '+15 °C avg',
      oxygen: '21.0%',
      dayLength: '24.0 hrs',
      moonDistanceKm: '384,400 km',
      lifeForm: 'Astronomy & Law',
    },
    image: '/images/editorial/dark-antikythera-macro.jpg',
    imageAlt: 'Corroded Hellenistic bronze gears of the Antikythera Mechanism on obsidian',
    plateCaption: 'Antikythera Mechanism',
    keyDevelopments: [
      'New Kingdom Egypt crafts royal portraiture & funerary gold masks',
      'Trilingual Rosetta Stone preserves Ptolemaic decree in three scripts',
      'Hellenistic engineers build geared astronomical analog computers',
    ],
    milestones: [
      { date: '1323 BCE', title: 'Tutankhamun Mask', detail: 'Inlaid solid gold funerary mask sealed inside the Valley of the Kings.' },
      { date: '196 BCE', title: 'Rosetta Stone', detail: 'Trilingual stele that later unlocked Egyptian hieroglyphs in 1822.' },
      { date: '150–100 BCE', title: 'Antikythera Mechanism', detail: 'Differential bronze gears calculating eclipses & lunar anomalies.' },
    ],
    specimens: [
      { id: 'tutankhamun-death-mask', label: 'Tutankhamun Mask', age: '1323 BCE', category: 'Relic' },
      { id: 'rosetta-stone', label: 'Rosetta Stone', age: '196 BCE', category: 'Antiquity' },
      { id: 'antikythera-mechanism', label: 'Antikythera Mechanism', age: 'c. 150 BCE', category: 'Relic' },
      { id: 'nefertiti-bust', label: 'Bust of Nefertiti', age: '1345 BCE', category: 'Statue' },
    ],
    relatedRoute: { label: 'Enter Grand Hall', href: '/hall' },
  },
];
