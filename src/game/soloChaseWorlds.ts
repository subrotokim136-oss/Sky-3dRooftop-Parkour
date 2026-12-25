import type { DeckPattern, SceneryStyle } from './types';

export type SnatchRelicShape =
  | 'phone'
  | 'keys'
  | 'watch'
  | 'camera'
  | 'sneaker'
  | 'compass'
  | 'tube'
  | 'headphones'
  | 'remote'
  | 'feather'
  | 'gem'
  | 'gear'
  | 'visor'
  | 'trophy'
  | 'mask'
  | 'flute'
  | 'egg'
  | 'pass'
  | 'orb'
  | 'lantern'
  | 'shell'
  | 'nugget'
  | 'umbrella'
  | 'goblet'
  | 'battery'
  | 'bear'
  | 'flower'
  | 'frisbee'
  | 'cartridge'
  | 'crown'
  | 'fan'
  | 'croissant'
  | 'mic'
  | 'lens'
  | 'ticket';

export type CivilianHeadgear =
  | 'bucket_hat'
  | 'baseball_cap'
  | 'beanie'
  | 'sun_hat'
  | 'visor_cap'
  | 'hard_hat'
  | 'cowboy_hat'
  | 'bandana'
  | 'straw_hat'
  | 'chef_hat'
  | 'short_hair'
  | 'ponytail';

export type GroundEnvironmentTheme =
  | 'spillway_water'
  | 'urban_concrete'
  | 'park_grass'
  | 'dirt_canyon'
  | 'snow_ice'
  | 'wet_night_urban';

export type CorridorStyle =
  | 'spillway_dam'
  | 'open_highway_rails'
  | 'forest_valley'
  | 'desert_mesa'
  | 'harbor_boardwalk'
  | 'industrial_yard'
  | 'glacier_ice_pass'
  | 'ancient_ruins';

export type CourseBlockStyle =
  | 'concrete_block'
  | 'rusted_car'
  | 'concrete_stair'
  | 'river_boulder'
  | 'park_pillar'
  | 'granite_block'
  | 'wood_pier'
  | 'steel_footing'
  | 'tetrapod'
  | 'canal_slab'
  | 'rooftop_vent'
  | 'rail_container'
  | 'forest_log'
  | 'sandstone_rock'
  | 'snow_bank'
  | 'brick_crate'
  | 'wet_pavement'
  | 'campus_stone'
  | 'bamboo_stump'
  | 'basalt_rock'
  | 'marble_block';

export interface ChaserVisualTheme {
  shirtColor: number;
  pantsColor: number;
  shoeColor: number;
  skinColor: number;
  hairColor: number;
  wearsShorts: boolean;
  headgear: CivilianHeadgear;
  headgearColor: number;
  accentColor: number;
}

export interface SoloChaseWorldDef {
  id: number;
  name: string;
  snatchItem: string;
  snatchShape: SnatchRelicShape;
  snatchPrimaryColor: number;
  snatchGlowColor: number;
  chaserName: string;
  chaserTheme: ChaserVisualTheme;
  courseTheme: string;
  groundTheme: GroundEnvironmentTheme;
  corridorStyle: CorridorStyle;
  blockStyle: CourseBlockStyle;
  hasWater: boolean;
  hasDamHorizon: boolean;
  waterColor: number;
  waterOpacity: number;
  bedColor: number;
  wallColor: number;
  wallTrimColor: number;
  mountainColor: number;
  blockPrimary: number;
  blockWetColor: number;
  accentHex: string;
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  fogColor: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  deckBase: string;
  deckSeam: string;
  deckStripe: string;
  deckLane: string;
  deckPattern: DeckPattern;
  bridgeBase: string;
  bridgeAccent: string;
  sceneryStyle: SceneryStyle;
}

interface RawGroundedWorldSeed {
  id: number;
  name: string;
  snatchItem: string;
  snatchShape: SnatchRelicShape;
  snatchColors: [number, number];
  chaserName: string;
  shirt: number;
  pants: number;
  shorts?: boolean;
  headgear: CivilianHeadgear;
  headgearColor: number;
  skin?: number;
  hair?: number;
  courseTheme: string;
  groundTheme: GroundEnvironmentTheme;
  blockStyle: CourseBlockStyle;
  hasWater?: boolean;
  hasDamHorizon?: boolean;
  blockPrimary: number;
  accentHex: string;
  deckPattern?: DeckPattern;
}

interface ThemeVisualPreset {
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  fogColor: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  waterColor: number;
  waterOpacity: number;
  bedColor: number;
  wallColor: number;
  wallTrimColor: number;
  mountainColor: number;
  blockWetColor: number;
  deckBase: string;
  deckSeam: string;
  deckStripe: string;
  deckLane: string;
  deckPattern: DeckPattern;
  bridgeBase: string;
  bridgeAccent: string;
  sceneryStyle: SceneryStyle;
}

const THEME_PRESETS: Record<GroundEnvironmentTheme, ThemeVisualPreset> = {
  spillway_water: {
    skyTop: 0x4586cf,
    skyMid: 0x86bee9,
    skyHorizon: 0xdbeaf6,
    fogColor: 0xd3e4f2,
    sunColor: 0xfff5dc,
    sunIntensity: 2.35,
    hemiSky: 0xdbeafe,
    hemiGround: 0x8a7d65,
    waterColor: 0x4d7762,
    waterOpacity: 0.66,
    bedColor: 0x7c7559,
    wallColor: 0xc8bfac,
    wallTrimColor: 0x9b927f,
    mountainColor: 0x9a846c,
    blockWetColor: 0x625d51,
    deckBase: '#d4ccbc',
    deckSeam: '#aba291',
    deckStripe: '#c4baa8',
    deckLane: '#9e9584',
    deckPattern: 'concrete',
    bridgeBase: '#c8bfad',
    bridgeAccent: '#8c8372',
    sceneryStyle: 'desert',
  },
  urban_concrete: {
    skyTop: 0x3b82d6,
    skyMid: 0x7db9ec,
    skyHorizon: 0xd9ecfa,
    fogColor: 0xcfe4f5,
    sunColor: 0xfff6e0,
    sunIntensity: 2.25,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x78716c,
    waterColor: 0x4a6b73,
    waterOpacity: 0.6,
    bedColor: 0x7c7a74,
    wallColor: 0xb9b4aa,
    wallTrimColor: 0x7d7a73,
    mountainColor: 0x878d94,
    blockWetColor: 0x5c5b57,
    deckBase: '#c9c4ba',
    deckSeam: '#9b968c',
    deckStripe: '#b8b2a6',
    deckLane: '#8f8a80',
    deckPattern: 'concrete',
    bridgeBase: '#b7b2a8',
    bridgeAccent: '#78746c',
    sceneryStyle: 'city',
  },
  park_grass: {
    skyTop: 0x3582d6,
    skyMid: 0x7bc2f0,
    skyHorizon: 0xdcf0fa,
    fogColor: 0xcce8f2,
    sunColor: 0xfff7dd,
    sunIntensity: 2.25,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x5d7a47,
    waterColor: 0x3f7b70,
    waterOpacity: 0.64,
    bedColor: 0x637d47,
    wallColor: 0x748f54,
    wallTrimColor: 0x9c8b70,
    mountainColor: 0x5f7b55,
    blockWetColor: 0x555c4a,
    deckBase: '#c7bea9',
    deckSeam: '#9c927d',
    deckStripe: '#b5ab95',
    deckLane: '#8c836f',
    deckPattern: 'stone',
    bridgeBase: '#9e7d56',
    bridgeAccent: '#6b5236',
    sceneryStyle: 'nature',
  },
  dirt_canyon: {
    skyTop: 0x4684c8,
    skyMid: 0x94bee0,
    skyHorizon: 0xebd9be,
    fogColor: 0xe2ceb0,
    sunColor: 0xffecc7,
    sunIntensity: 2.4,
    hemiSky: 0xfef3c7,
    hemiGround: 0x8f6b47,
    waterColor: 0x667458,
    waterOpacity: 0.58,
    bedColor: 0xa27d55,
    wallColor: 0xb78b62,
    wallTrimColor: 0x876242,
    mountainColor: 0x9c7250,
    blockWetColor: 0x6d523a,
    deckBase: '#cca880',
    deckSeam: '#9e7b56',
    deckStripe: '#b8946c',
    deckLane: '#8c6b49',
    deckPattern: 'sand',
    bridgeBase: '#a87d51',
    bridgeAccent: '#735334',
    sceneryStyle: 'desert',
  },
  snow_ice: {
    skyTop: 0x4b7fb8,
    skyMid: 0x95bddb,
    skyHorizon: 0xe6f2fa,
    fogColor: 0xdbeaf4,
    sunColor: 0xf4f9ff,
    sunIntensity: 2.15,
    hemiSky: 0xf0f9ff,
    hemiGround: 0x7e94a8,
    waterColor: 0x3b6f8c,
    waterOpacity: 0.68,
    bedColor: 0xcbd9e6,
    wallColor: 0xd8e4ee,
    wallTrimColor: 0x9ab0c4,
    mountainColor: 0x8da4ba,
    blockWetColor: 0x6c8599,
    deckBase: '#d6e3ed',
    deckSeam: '#a7bccf',
    deckStripe: '#c4d5e3',
    deckLane: '#91a8bd',
    deckPattern: 'ice',
    bridgeBase: '#9c7d5c',
    bridgeAccent: '#705840',
    sceneryStyle: 'glacier',
  },
  wet_night_urban: {
    skyTop: 0x1d2d4a,
    skyMid: 0x334b6e,
    skyHorizon: 0x5c738f,
    fogColor: 0x3c506b,
    sunColor: 0xffe4b5,
    sunIntensity: 1.75,
    hemiSky: 0x8da9c9,
    hemiGround: 0x3f4752,
    waterColor: 0x2c4a5c,
    waterOpacity: 0.7,
    bedColor: 0x3d4652,
    wallColor: 0x5a6370,
    wallTrimColor: 0x8894a3,
    mountainColor: 0x3a4659,
    blockWetColor: 0x2a313b,
    deckBase: '#69727d',
    deckSeam: '#4a525c',
    deckStripe: '#7f8994',
    deckLane: '#565f6b',
    deckPattern: 'asphalt',
    bridgeBase: '#68717d',
    bridgeAccent: '#485059',
    sceneryStyle: 'city',
  },
};

const RAW_GROUNDED_WORLDS: RawGroundedWorldSeed[] = [
  {
    id: 1,
    name: 'Dam Spillway',
    snatchItem: 'Smartphone',
    snatchShape: 'phone',
    snatchColors: [0x1e293b, 0x38bdf8],
    chaserName: 'Man in Bucket Hat',
    shirt: 0x8e866f,
    pants: 0x6f8da3,
    shorts: true,
    headgear: 'bucket_hat',
    headgearColor: 0xb9aa84,
    courseTheme: 'Concrete blocks over shallow water',
    groundTheme: 'spillway_water',
    blockStyle: 'concrete_block',
    hasWater: true,
    hasDamHorizon: true,
    blockPrimary: 0xd4ccbc,
    accentHex: '#d97706',
  },
  {
    id: 2,
    name: 'Car Junkyard',
    snatchItem: 'Car Keys',
    snatchShape: 'keys',
    snatchColors: [0xf59e0b, 0xfef08a],
    chaserName: 'Scrapyard Worker',
    shirt: 0x8c4a2f,
    pants: 0x374151,
    headgear: 'baseball_cap',
    headgearColor: 0x991b1b,
    courseTheme: 'Stacked rusted car roofs & tires',
    groundTheme: 'dirt_canyon',
    blockStyle: 'rusted_car',
    blockPrimary: 0x9c6644,
    accentHex: '#b45309',
    deckPattern: 'concrete',
  },
  {
    id: 3,
    name: 'Concrete Spiral Stairs',
    snatchItem: 'Smart Watch',
    snatchShape: 'watch',
    snatchColors: [0x0f172a, 0x22d3ee],
    chaserName: 'College Student',
    shirt: 0x991b1b,
    pants: 0x334155,
    shorts: true,
    headgear: 'short_hair',
    headgearColor: 0x2c1e16,
    courseTheme: 'Winding concrete stairs & railings',
    groundTheme: 'urban_concrete',
    blockStyle: 'concrete_stair',
    blockPrimary: 0xc9c4ba,
    accentHex: '#0284c7',
  },
  {
    id: 4,
    name: 'River Boulder Basin',
    snatchItem: 'Action Cam',
    snatchShape: 'camera',
    snatchColors: [0x1e293b, 0xf97316],
    chaserName: 'Outdoor Hiker',
    shirt: 0x3f6212,
    pants: 0x786248,
    shorts: true,
    headgear: 'sun_hat',
    headgearColor: 0xa18868,
    courseTheme: 'Wet river rocks & timber logs',
    groundTheme: 'park_grass',
    blockStyle: 'river_boulder',
    hasWater: true,
    blockPrimary: 0x949188,
    accentHex: '#15803d',
  },
  {
    id: 5,
    name: 'City Park Pillars',
    snatchItem: 'Golden Sneaker',
    snatchShape: 'sneaker',
    snatchColors: [0xf59e0b, 0xfef08a],
    chaserName: 'Street Skater',
    shirt: 0xd97706,
    pants: 0x3f4e5e,
    shorts: true,
    headgear: 'beanie',
    headgearColor: 0x1f2937,
    courseTheme: 'Red park posts & grass pathways',
    groundTheme: 'park_grass',
    blockStyle: 'park_pillar',
    blockPrimary: 0xb94a3e,
    accentHex: '#dc2626',
  },
  {
    id: 6,
    name: 'Granite Quarry',
    snatchItem: 'Brass Compass',
    snatchShape: 'compass',
    snatchColors: [0xd97706, 0xfde68a],
    chaserName: 'Quarry Worker',
    shirt: 0xb45309,
    pants: 0x4b5563,
    headgear: 'hard_hat',
    headgearColor: 0xeab308,
    courseTheme: 'Cut stone blocks & gravel ramps',
    groundTheme: 'dirt_canyon',
    blockStyle: 'granite_block',
    blockPrimary: 0xa8a29e,
    accentHex: '#78716c',
    deckPattern: 'stone',
  },
  {
    id: 7,
    name: 'Old Harbor Pier',
    snatchItem: 'Sailor Watch',
    snatchShape: 'watch',
    snatchColors: [0xd97706, 0x38bdf8],
    chaserName: 'Local Fisherman',
    shirt: 0x3b607a,
    pants: 0x57534e,
    shorts: true,
    headgear: 'bucket_hat',
    headgearColor: 0xd6c39c,
    courseTheme: 'Wooden pier pilings over water',
    groundTheme: 'spillway_water',
    blockStyle: 'wood_pier',
    hasWater: true,
    blockPrimary: 0x9c7651,
    accentHex: '#0369a1',
    deckPattern: 'wood',
  },
  {
    id: 8,
    name: 'Construction Yard',
    snatchItem: 'Blueprint Tube',
    snatchShape: 'tube',
    snatchColors: [0x2563eb, 0x93c5fd],
    chaserName: 'Site Builder',
    shirt: 0xd97706,
    pants: 0x334155,
    headgear: 'hard_hat',
    headgearColor: 0xfacc15,
    courseTheme: 'Concrete footings & steel pipes',
    groundTheme: 'urban_concrete',
    blockStyle: 'steel_footing',
    blockPrimary: 0xb8b3a8,
    accentHex: '#ea580c',
  },
  {
    id: 9,
    name: 'Beach Breakwater',
    snatchItem: 'GoPro Camera',
    snatchShape: 'camera',
    snatchColors: [0x334155, 0x38bdf8],
    chaserName: 'Surfer',
    shirt: 0x0d9488,
    pants: 0xea580c,
    shorts: true,
    headgear: 'short_hair',
    headgearColor: 0xb5894c,
    courseTheme: 'Coastal tetrapods & sandy shore',
    groundTheme: 'spillway_water',
    blockStyle: 'tetrapod',
    hasWater: true,
    blockPrimary: 0xc4beb1,
    accentHex: '#0891b2',
  },
  {
    id: 10,
    name: 'Urban Drainage Canal',
    snatchItem: 'Headphones',
    snatchShape: 'headphones',
    snatchColors: [0x1e293b, 0xef4444],
    chaserName: 'Jogger',
    shirt: 0x16a34a,
    pants: 0x1e293b,
    shorts: true,
    headgear: 'baseball_cap',
    headgearColor: 0x334155,
    courseTheme: 'Sloped concrete canal walls & puddles',
    groundTheme: 'spillway_water',
    blockStyle: 'canal_slab',
    hasWater: true,
    blockPrimary: 0xc2bcb0,
    accentHex: '#475569',
  },
  {
    id: 11,
    name: 'Rooftop AC Alley',
    snatchItem: 'Drone Remote',
    snatchShape: 'remote',
    snatchColors: [0x334155, 0x22d3ee],
    chaserName: 'Teenager',
    shirt: 0x7c3aed,
    pants: 0x334155,
    shorts: true,
    headgear: 'baseball_cap',
    headgearColor: 0x1e293b,
    courseTheme: 'Grounded building roofs & AC vents',
    groundTheme: 'urban_concrete',
    blockStyle: 'rooftop_vent',
    blockPrimary: 0xb6b2a9,
    accentHex: '#6366f1',
  },
  {
    id: 12,
    name: 'Train Freight Yard',
    snatchItem: 'Pocket Watch',
    snatchShape: 'watch',
    snatchColors: [0xd97706, 0xfef08a],
    chaserName: 'Rail Worker',
    shirt: 0x475569,
    pants: 0x1e293b,
    headgear: 'beanie',
    headgearColor: 0xb45309,
    courseTheme: 'Gravel tracks & cargo containers',
    groundTheme: 'dirt_canyon',
    blockStyle: 'rail_container',
    blockPrimary: 0x9e5143,
    accentHex: '#b91c1c',
    deckPattern: 'concrete',
  },
  {
    id: 13,
    name: 'Forest Dirt Trail',
    snatchItem: 'Gold Feather',
    snatchShape: 'feather',
    snatchColors: [0xf59e0b, 0xfef08a],
    chaserName: 'Photographer',
    shirt: 0x78716c,
    pants: 0x44403c,
    headgear: 'bucket_hat',
    headgearColor: 0x57534e,
    courseTheme: 'Fallen tree trunks & mud gaps',
    groundTheme: 'park_grass',
    blockStyle: 'forest_log',
    blockPrimary: 0x855e3c,
    accentHex: '#166534',
    deckPattern: 'wood',
  },
  {
    id: 14,
    name: 'Desert Canyon Floor',
    snatchItem: 'Gold Scarab',
    snatchShape: 'gem',
    snatchColors: [0xd97706, 0x38bdf8],
    chaserName: 'Desert Traveler',
    shirt: 0xd6c39c,
    pants: 0x785a3c,
    headgear: 'sun_hat',
    headgearColor: 0xc4a478,
    skin: 0xc28a63,
    courseTheme: 'Sandstone boulders & dry gullies',
    groundTheme: 'dirt_canyon',
    blockStyle: 'sandstone_rock',
    blockPrimary: 0xc79565,
    accentHex: '#c2410c',
  },
  {
    id: 15,
    name: 'Snowy Village Road',
    snatchItem: 'Frost Gem',
    snatchShape: 'gem',
    snatchColors: [0x38bdf8, 0xe0f2fe],
    chaserName: 'Snowboarder',
    shirt: 0xdc2626,
    pants: 0x1e293b,
    headgear: 'beanie',
    headgearColor: 0x0ea5e9,
    courseTheme: 'Packed snowbanks & wooden fences',
    groundTheme: 'snow_ice',
    blockStyle: 'snow_bank',
    blockPrimary: 0xdce8f2,
    accentHex: '#0284c7',
  },
  {
    id: 16,
    name: 'Brick Factory Yard',
    snatchItem: 'Brass Gear',
    snatchShape: 'gear',
    snatchColors: [0xd97706, 0xfde047],
    chaserName: 'Mechanic',
    shirt: 0x334155,
    pants: 0x1f2937,
    headgear: 'baseball_cap',
    headgearColor: 0x475569,
    courseTheme: 'Concrete floor, crates & low pipes',
    groundTheme: 'urban_concrete',
    blockStyle: 'brick_crate',
    blockPrimary: 0x9c5a44,
    accentHex: '#9a3412',
  },
  {
    id: 17,
    name: 'Neon Night Market',
    snatchItem: 'Cyber Visor',
    snatchShape: 'visor',
    snatchColors: [0xec4899, 0x22d3ee],
    chaserName: 'Street Gamer',
    shirt: 0x4f46e5,
    pants: 0x1e293b,
    headgear: 'visor_cap',
    headgearColor: 0xec4899,
    courseTheme: 'Wet pavement, stalls & scooters',
    groundTheme: 'wet_night_urban',
    blockStyle: 'wet_pavement',
    hasWater: true,
    blockPrimary: 0x64748b,
    accentHex: '#ec4899',
  },
  {
    id: 18,
    name: 'University Campus',
    snatchItem: 'Gold Trophy',
    snatchShape: 'trophy',
    snatchColors: [0xf59e0b, 0xfef08a],
    chaserName: 'Athlete',
    shirt: 0x1d4ed8,
    pants: 0x1e293b,
    shorts: true,
    headgear: 'ponytail',
    headgearColor: 0x4a2e1b,
    courseTheme: 'Stone stairs, hedges & bike racks',
    groundTheme: 'park_grass',
    blockStyle: 'campus_stone',
    blockPrimary: 0xcfc8ba,
    accentHex: '#2563eb',
  },
  {
    id: 19,
    name: 'Mountain Stone Steps',
    snatchItem: 'Wooden Mask',
    snatchShape: 'mask',
    snatchColors: [0x92400e, 0xf59e0b],
    chaserName: 'Woodcarver',
    shirt: 0x785a40,
    pants: 0x44403c,
    headgear: 'bandana',
    headgearColor: 0xb91c1c,
    courseTheme: 'Steep village stairs & stone walls',
    groundTheme: 'park_grass',
    blockStyle: 'granite_block',
    blockPrimary: 0xb0aba0,
    accentHex: '#78716c',
  },
  {
    id: 20,
    name: 'Bamboo Grove Path',
    snatchItem: 'Jade Flute',
    snatchShape: 'flute',
    snatchColors: [0x10b981, 0xa7f3d0],
    chaserName: 'Tea Farmer',
    shirt: 0x6b705c,
    pants: 0x3f4238,
    headgear: 'straw_hat',
    headgearColor: 0xd4b475,
    courseTheme: 'Cut bamboo stumps & dirt trails',
    groundTheme: 'park_grass',
    blockStyle: 'bamboo_stump',
    blockPrimary: 0x7d9650,
    accentHex: '#65a30d',
  },
  {
    id: 21,
    name: 'Dry Riverbed Gorge',
    snatchItem: 'Fossil Egg',
    snatchShape: 'egg',
    snatchColors: [0xd97706, 0xfde68a],
    chaserName: 'Climber',
    shirt: 0xea580c,
    pants: 0x57534e,
    shorts: true,
    headgear: 'bandana',
    headgearColor: 0x0f766e,
    courseTheme: 'Cracked mud floor & canyon ledges',
    groundTheme: 'dirt_canyon',
    blockStyle: 'sandstone_rock',
    blockPrimary: 0xb88f64,
    accentHex: '#b45309',
  },
  {
    id: 22,
    name: 'Parking Garage Ramps',
    snatchItem: 'VIP Pass',
    snatchShape: 'pass',
    snatchColors: [0xf59e0b, 0x38bdf8],
    chaserName: 'Car Driver',
    shirt: 0x334155,
    pants: 0x475569,
    headgear: 'baseball_cap',
    headgearColor: 0x1d4ed8,
    courseTheme: 'Concrete decks, barriers & ramps',
    groundTheme: 'urban_concrete',
    blockStyle: 'concrete_block',
    blockPrimary: 0xbcb8b0,
    accentHex: '#0284c7',
  },
  {
    id: 23,
    name: 'Abandoned Warehouse',
    snatchItem: 'Plasma Core',
    snatchShape: 'orb',
    snatchColors: [0x06b6d4, 0xfef08a],
    chaserName: 'Electrician',
    shirt: 0x1e40af,
    pants: 0x374151,
    headgear: 'hard_hat',
    headgearColor: 0xf8fafc,
    courseTheme: 'Concrete floor, pallets & beams',
    groundTheme: 'urban_concrete',
    blockStyle: 'brick_crate',
    blockPrimary: 0xa69f95,
    accentHex: '#0891b2',
  },
  {
    id: 24,
    name: 'Fishing Village Dock',
    snatchItem: 'Treasure Map',
    snatchShape: 'tube',
    snatchColors: [0xfde68a, 0xd97706],
    chaserName: 'Sailor',
    shirt: 0xe2e8f0,
    pants: 0x1e3a8a,
    shorts: true,
    headgear: 'beanie',
    headgearColor: 0x1e3a8a,
    courseTheme: 'Cobblestone dock, nets & barrels',
    groundTheme: 'spillway_water',
    blockStyle: 'wood_pier',
    hasWater: true,
    blockPrimary: 0x997856,
    accentHex: '#0284c7',
    deckPattern: 'stone',
  },
  {
    id: 25,
    name: 'Autumn Park Alley',
    snatchItem: 'Brass Lantern',
    snatchShape: 'lantern',
    snatchColors: [0xf59e0b, 0xfef08a],
    chaserName: 'Dog Walker',
    shirt: 0x9a3412,
    pants: 0x3f4e5e,
    headgear: 'beanie',
    headgearColor: 0x78350f,
    courseTheme: 'Leafy dirt paths & stone benches',
    groundTheme: 'dirt_canyon',
    blockStyle: 'campus_stone',
    blockPrimary: 0xba9e7c,
    accentHex: '#ea580c',
    deckPattern: 'stone',
  },
  {
    id: 26,
    name: 'Rocky Sea Cliffs',
    snatchItem: 'Conch Shell',
    snatchShape: 'shell',
    snatchColors: [0xfdba74, 0xf472b6],
    chaserName: 'Scuba Diver',
    shirt: 0x0f172a,
    pants: 0x0f766e,
    shorts: true,
    headgear: 'short_hair',
    headgearColor: 0x3b2618,
    courseTheme: 'Wet coastal rocks & tidal pools',
    groundTheme: 'spillway_water',
    blockStyle: 'river_boulder',
    hasWater: true,
    blockPrimary: 0x8f8e88,
    accentHex: '#0d9488',
  },
  {
    id: 27,
    name: 'Wild West Dirt Town',
    snatchItem: 'Gold Nugget',
    snatchShape: 'nugget',
    snatchColors: [0xfacc15, 0xfef08a],
    chaserName: 'Cowboy',
    shirt: 0x9a3412,
    pants: 0x4b5563,
    headgear: 'cowboy_hat',
    headgearColor: 0x78492a,
    courseTheme: 'Dusty road, wooden wagons & hay',
    groundTheme: 'dirt_canyon',
    blockStyle: 'wood_pier',
    blockPrimary: 0xb08152,
    accentHex: '#b45309',
    deckPattern: 'wood',
  },
  {
    id: 28,
    name: 'Monsoon Flooded Road',
    snatchItem: 'Yellow Umbrella',
    snatchShape: 'umbrella',
    snatchColors: [0xfacc15, 0xfef08a],
    chaserName: 'Commuter',
    shirt: 0x475569,
    pants: 0x1e293b,
    headgear: 'short_hair',
    headgearColor: 0x1f2937,
    courseTheme: 'Wet asphalt, bollards & puddles',
    groundTheme: 'wet_night_urban',
    blockStyle: 'wet_pavement',
    hasWater: true,
    blockPrimary: 0x747e8a,
    accentHex: '#eab308',
  },
  {
    id: 29,
    name: 'Limestone Cave Floor',
    snatchItem: 'Purple Crystal',
    snatchShape: 'gem',
    snatchColors: [0xa855f7, 0xf0abfc],
    chaserName: 'Cave Explorer',
    shirt: 0x57534e,
    pants: 0x44403c,
    headgear: 'hard_hat',
    headgearColor: 0xea580c,
    courseTheme: 'Rocky cave floor & shallow pools',
    groundTheme: 'spillway_water',
    blockStyle: 'granite_block',
    hasWater: true,
    blockPrimary: 0xa69f92,
    accentHex: '#9333ea',
    deckPattern: 'stone',
  },
  {
    id: 30,
    name: 'Old Stone Courtyard',
    snatchItem: 'Gold Goblet',
    snatchShape: 'goblet',
    snatchColors: [0xf59e0b, 0xfef08a],
    chaserName: 'Blacksmith',
    shirt: 0x44403c,
    pants: 0x292524,
    headgear: 'bandana',
    headgearColor: 0x78350f,
    courseTheme: 'Flagstone ground & wooden carts',
    groundTheme: 'dirt_canyon',
    blockStyle: 'campus_stone',
    blockPrimary: 0xb5aa98,
    accentHex: '#a16207',
    deckPattern: 'stone',
  },
  {
    id: 31,
    name: 'Street Bazaar Alley',
    snatchItem: 'Brass Lamp',
    snatchShape: 'lantern',
    snatchColors: [0xd97706, 0xfde047],
    chaserName: 'Rug Merchant',
    shirt: 0x9f1239,
    pants: 0x57534e,
    headgear: 'bandana',
    headgearColor: 0xd97706,
    skin: 0xc28a63,
    courseTheme: 'Narrow stone alley & spice sacks',
    groundTheme: 'dirt_canyon',
    blockStyle: 'sandstone_rock',
    blockPrimary: 0xc9a377,
    accentHex: '#be185d',
    deckPattern: 'stone',
  },
  {
    id: 32,
    name: 'Solar Mirror Farm',
    snatchItem: 'Battery Cell',
    snatchShape: 'battery',
    snatchColors: [0x22c55e, 0x38bdf8],
    chaserName: 'Technician',
    shirt: 0x0284c7,
    pants: 0x334155,
    headgear: 'hard_hat',
    headgearColor: 0xf8fafc,
    courseTheme: 'Hard desert dirt & steel mounts',
    groundTheme: 'dirt_canyon',
    blockStyle: 'steel_footing',
    blockPrimary: 0xb6b2a6,
    accentHex: '#0284c7',
    deckPattern: 'concrete',
  },
  {
    id: 33,
    name: 'Amusement Park Midway',
    snatchItem: 'Plush Bear',
    snatchShape: 'bear',
    snatchColors: [0xb45309, 0xfde68a],
    chaserName: 'Park Visitor',
    shirt: 0xe11d48,
    pants: 0x3b82f6,
    shorts: true,
    headgear: 'baseball_cap',
    headgearColor: 0xfacc15,
    courseTheme: 'Paved midway, booths & rails',
    groundTheme: 'urban_concrete',
    blockStyle: 'park_pillar',
    blockPrimary: 0xd1b399,
    accentHex: '#e11d48',
  },
  {
    id: 34,
    name: 'Subway Station Tunnel',
    snatchItem: 'Metro Card',
    snatchShape: 'pass',
    snatchColors: [0x06b6d4, 0xfacc15],
    chaserName: 'Commuter',
    shirt: 0x334155,
    pants: 0x1e293b,
    headgear: 'beanie',
    headgearColor: 0x475569,
    courseTheme: 'Tiled platform, barriers & tracks',
    groundTheme: 'wet_night_urban',
    blockStyle: 'concrete_stair',
    blockPrimary: 0x89929e,
    accentHex: '#06b6d4',
    deckPattern: 'concrete',
  },
  {
    id: 35,
    name: 'Botanical Garden Path',
    snatchItem: 'Rare Orchid',
    snatchShape: 'flower',
    snatchColors: [0xec4899, 0xf0abfc],
    chaserName: 'Botanist',
    shirt: 0x15803d,
    pants: 0x786248,
    shorts: true,
    headgear: 'sun_hat',
    headgearColor: 0xd6c39c,
    courseTheme: 'Brick paths, planters & pipes',
    groundTheme: 'park_grass',
    blockStyle: 'brick_crate',
    blockPrimary: 0xb5654d,
    accentHex: '#16a34a',
  },
  {
    id: 36,
    name: 'Lakeside Picnic Trail',
    snatchItem: 'Gold Frisbee',
    snatchShape: 'frisbee',
    snatchColors: [0xfacc15, 0xfef08a],
    chaserName: 'Camper',
    shirt: 0xb45309,
    pants: 0x3f6212,
    shorts: true,
    headgear: 'bucket_hat',
    headgearColor: 0x6b705c,
    courseTheme: 'Grassy shore, logs & picnic tables',
    groundTheme: 'park_grass',
    blockStyle: 'forest_log',
    hasWater: true,
    blockPrimary: 0x99734e,
    accentHex: '#15803d',
    deckPattern: 'wood',
  },
  {
    id: 37,
    name: 'Volcanic Basalt Field',
    snatchItem: 'Red Fire Gem',
    snatchShape: 'gem',
    snatchColors: [0xef4444, 0xf97316],
    chaserName: 'Geologist',
    shirt: 0x78716c,
    pants: 0x292524,
    headgear: 'sun_hat',
    headgearColor: 0x8c775c,
    courseTheme: 'Dark lava rock blocks & cracks',
    groundTheme: 'dirt_canyon',
    blockStyle: 'basalt_rock',
    blockPrimary: 0x57534e,
    accentHex: '#dc2626',
    deckPattern: 'stone',
  },
  {
    id: 38,
    name: 'Arctic Snowfield Base',
    snatchItem: 'Weather Sensor',
    snatchShape: 'remote',
    snatchColors: [0x38bdf8, 0xfef08a],
    chaserName: 'Scientist',
    shirt: 0xea580c,
    pants: 0x334155,
    headgear: 'beanie',
    headgearColor: 0x1e293b,
    courseTheme: 'Packed ice ground & supply crates',
    groundTheme: 'snow_ice',
    blockStyle: 'snow_bank',
    blockPrimary: 0xc9dce8,
    accentHex: '#0284c7',
  },
  {
    id: 39,
    name: 'Retro Arcade Street',
    snatchItem: 'Game Cartridge',
    snatchShape: 'cartridge',
    snatchColors: [0xfacc15, 0x22c55e],
    chaserName: 'Arcade Kid',
    shirt: 0x2563eb,
    pants: 0x334155,
    shorts: true,
    headgear: 'baseball_cap',
    headgearColor: 0xdc2626,
    courseTheme: 'Tiled plaza & arcade cabinets',
    groundTheme: 'wet_night_urban',
    blockStyle: 'wet_pavement',
    blockPrimary: 0x7d8694,
    accentHex: '#8b5cf6',
  },
  {
    id: 40,
    name: 'Giant Chess Park',
    snatchItem: 'Gold Chess King',
    snatchShape: 'crown',
    snatchColors: [0xfacc15, 0xfef08a],
    chaserName: 'Chess Player',
    shirt: 0x57534e,
    pants: 0x1e293b,
    headgear: 'short_hair',
    headgearColor: 0x64748b,
    courseTheme: 'Marble park floor & giant pieces',
    groundTheme: 'park_grass',
    blockStyle: 'marble_block',
    blockPrimary: 0xdcd7cd,
    accentHex: '#475569',
    deckPattern: 'chess',
  },
  {
    id: 41,
    name: 'Quarry Water Trench',
    snatchItem: 'Uncut Diamond',
    snatchShape: 'gem',
    snatchColors: [0x38bdf8, 0xffffff],
    chaserName: 'Stone Mason',
    shirt: 0x64748b,
    pants: 0x44403c,
    headgear: 'hard_hat',
    headgearColor: 0xd97706,
    courseTheme: 'Flooded trench & concrete cubes',
    groundTheme: 'spillway_water',
    blockStyle: 'concrete_block',
    hasWater: true,
    blockPrimary: 0xc8c2b4,
    accentHex: '#0284c7',
  },
  {
    id: 42,
    name: 'Sakura Canal Street',
    snatchItem: 'Painted Fan',
    snatchShape: 'fan',
    snatchColors: [0xf472b6, 0xfde047],
    chaserName: 'Street Artist',
    shirt: 0xbe185d,
    pants: 0x334155,
    headgear: 'beret_cap' as never as CivilianHeadgear,
    headgearColor: 0x1e293b,
    courseTheme: 'Stone street & canal stepping blocks',
    groundTheme: 'park_grass',
    blockStyle: 'campus_stone',
    hasWater: true,
    blockPrimary: 0xd1c7bc,
    accentHex: '#ec4899',
  },
  {
    id: 43,
    name: 'Cafe & Bakery Lane',
    snatchItem: 'Gold Croissant',
    snatchShape: 'croissant',
    snatchColors: [0xf59e0b, 0xfde68a],
    chaserName: 'Baker',
    shirt: 0xf8fafc,
    pants: 0x334155,
    headgear: 'chef_hat',
    headgearColor: 0xf8fafc,
    courseTheme: 'Brick sidewalk, tables & bikes',
    groundTheme: 'urban_concrete',
    blockStyle: 'brick_crate',
    blockPrimary: 0xb87556,
    accentHex: '#d97706',
  },
  {
    id: 44,
    name: 'Music Festival Field',
    snatchItem: 'Gold Mic',
    snatchShape: 'mic',
    snatchColors: [0xfacc15, 0x38bdf8],
    chaserName: 'Musician',
    shirt: 0x7c3aed,
    pants: 0x1f2937,
    shorts: true,
    headgear: 'bandana',
    headgearColor: 0xfacc15,
    courseTheme: 'Grass field, speakers & stage ramps',
    groundTheme: 'park_grass',
    blockStyle: 'park_pillar',
    blockPrimary: 0x64748b,
    accentHex: '#9333ea',
  },
  {
    id: 45,
    name: 'Jungle Stone Ruins',
    snatchItem: 'Sun Medallion',
    snatchShape: 'compass',
    snatchColors: [0xf59e0b, 0xfde047],
    chaserName: 'Archaeologist',
    shirt: 0xa18868,
    pants: 0x57534e,
    shorts: true,
    headgear: 'sun_hat',
    headgearColor: 0x8c7250,
    courseTheme: 'Earthy jungle floor & stone slabs',
    groundTheme: 'park_grass',
    blockStyle: 'granite_block',
    blockPrimary: 0xa69f8c,
    accentHex: '#65a30d',
  },
  {
    id: 46,
    name: 'Modern Tech Courtyard',
    snatchItem: 'Proto Watch',
    snatchShape: 'watch',
    snatchColors: [0x0f172a, 0x38bdf8],
    chaserName: 'Developer',
    shirt: 0x334155,
    pants: 0x475569,
    headgear: 'short_hair',
    headgearColor: 0x2c1e16,
    courseTheme: 'Concrete plaza & glass planters',
    groundTheme: 'urban_concrete',
    blockStyle: 'marble_block',
    blockPrimary: 0xd0ccc4,
    accentHex: '#0284c7',
  },
  {
    id: 47,
    name: 'Art Plaza Street',
    snatchItem: 'Origami Cup',
    snatchShape: 'trophy',
    snatchColors: [0xf97316, 0xfef08a],
    chaserName: 'Paper Artist',
    shirt: 0x0d9488,
    pants: 0x334155,
    headgear: 'ponytail',
    headgearColor: 0x3b2416,
    courseTheme: 'Wide paved plaza & art blocks',
    groundTheme: 'urban_concrete',
    blockStyle: 'marble_block',
    blockPrimary: 0xd8cfc2,
    accentHex: '#f97316',
  },
  {
    id: 48,
    name: 'Observatory Hill Road',
    snatchItem: 'Star Lens',
    snatchShape: 'lens',
    snatchColors: [0x38bdf8, 0xe0f2fe],
    chaserName: 'Stargazer',
    shirt: 0x1e3a8a,
    pants: 0x334155,
    headgear: 'beanie',
    headgearColor: 0x312e81,
    courseTheme: 'Mountain asphalt & stone dividers',
    groundTheme: 'dirt_canyon',
    blockStyle: 'granite_block',
    blockPrimary: 0xa69e94,
    accentHex: '#4f46e5',
    deckPattern: 'asphalt',
  },
  {
    id: 49,
    name: 'Coastal Highway Wall',
    snatchItem: 'Race Ticket',
    snatchShape: 'ticket',
    snatchColors: [0xf59e0b, 0xef4444],
    chaserName: 'Biker',
    shirt: 0x1f2937,
    pants: 0x374151,
    headgear: 'bandana',
    headgearColor: 0xdc2626,
    courseTheme: 'Seaside concrete wall & road blocks',
    groundTheme: 'spillway_water',
    blockStyle: 'canal_slab',
    hasWater: true,
    blockPrimary: 0xc6c0b4,
    accentHex: '#dc2626',
    deckPattern: 'asphalt',
  },
  {
    id: 50,
    name: 'Grand Dam Finale',
    snatchItem: 'Gold Cup',
    snatchShape: 'trophy',
    snatchColors: [0xfacc15, 0xfef08a],
    chaserName: 'Rival Runner',
    shirt: 0xdc2626,
    pants: 0x1e293b,
    shorts: true,
    headgear: 'visor_cap',
    headgearColor: 0xf8fafc,
    courseTheme: 'Massive concrete spillway & finish arch',
    groundTheme: 'spillway_water',
    blockStyle: 'concrete_block',
    hasWater: true,
    hasDamHorizon: true,
    blockPrimary: 0xd6cebe,
    accentHex: '#f59e0b',
  },
];

// Normalize World 42 headgear safely to beanie (clean civilian artist cap)
RAW_GROUNDED_WORLDS[41].headgear = 'beanie';

const CORRIDOR_STYLE_BY_WORLD_ID: Record<number, CorridorStyle> = {
  1: 'spillway_dam',
  2: 'industrial_yard',
  3: 'open_highway_rails',
  4: 'forest_valley',
  5: 'ancient_ruins',
  6: 'desert_mesa',
  7: 'harbor_boardwalk',
  8: 'industrial_yard',
  9: 'harbor_boardwalk',
  10: 'open_highway_rails',
  11: 'open_highway_rails',
  12: 'industrial_yard',
  13: 'forest_valley',
  14: 'desert_mesa',
  15: 'glacier_ice_pass',
  16: 'industrial_yard',
  17: 'open_highway_rails',
  18: 'ancient_ruins',
  19: 'desert_mesa',
  20: 'forest_valley',
  21: 'desert_mesa',
  22: 'open_highway_rails',
  23: 'industrial_yard',
  24: 'harbor_boardwalk',
  25: 'forest_valley',
  26: 'harbor_boardwalk',
  27: 'desert_mesa',
  28: 'harbor_boardwalk',
  29: 'desert_mesa',
  30: 'ancient_ruins',
  31: 'open_highway_rails',
  32: 'desert_mesa',
  33: 'open_highway_rails',
  34: 'industrial_yard',
  35: 'forest_valley',
  36: 'forest_valley',
  37: 'desert_mesa',
  38: 'glacier_ice_pass',
  39: 'open_highway_rails',
  40: 'ancient_ruins',
  41: 'spillway_dam',
  42: 'forest_valley',
  43: 'open_highway_rails',
  44: 'forest_valley',
  45: 'ancient_ruins',
  46: 'open_highway_rails',
  47: 'ancient_ruins',
  48: 'glacier_ice_pass',
  49: 'harbor_boardwalk',
  50: 'spillway_dam',
};

function resolveCorridorStyle(raw: RawGroundedWorldSeed): CorridorStyle {
  const mapped = CORRIDOR_STYLE_BY_WORLD_ID[raw.id];
  if (mapped) return mapped;
  if (raw.hasDamHorizon) return 'spillway_dam';
  if (raw.groundTheme === 'snow_ice') return 'glacier_ice_pass';
  if (raw.groundTheme === 'dirt_canyon') return 'desert_mesa';
  if (raw.groundTheme === 'park_grass') return 'forest_valley';
  if (raw.groundTheme === 'spillway_water') return 'harbor_boardwalk';
  return 'open_highway_rails';
}

export const SOLO_CHASE_WORLDS: SoloChaseWorldDef[] = RAW_GROUNDED_WORLDS.map((raw) => {
  const preset = THEME_PRESETS[raw.groundTheme];
  return {
    id: raw.id,
    name: raw.name,
    snatchItem: raw.snatchItem,
    snatchShape: raw.snatchShape,
    snatchPrimaryColor: raw.snatchColors[0],
    snatchGlowColor: raw.snatchColors[1],
    chaserName: raw.chaserName,
    chaserTheme: {
      shirtColor: raw.shirt,
      pantsColor: raw.pants,
      shoeColor: 0x4b5563,
      skinColor: raw.skin ?? 0xdca57c,
      hairColor: raw.hair ?? 0x3b2618,
      wearsShorts: Boolean(raw.shorts),
      headgear: raw.headgear,
      headgearColor: raw.headgearColor,
      accentColor: raw.snatchColors[0],
    },
    courseTheme: raw.courseTheme,
    groundTheme: raw.groundTheme,
    corridorStyle: resolveCorridorStyle(raw),
    blockStyle: raw.blockStyle,
    hasWater: Boolean(raw.hasWater),
    hasDamHorizon: Boolean(raw.hasDamHorizon),
    waterColor: preset.waterColor,
    waterOpacity: preset.waterOpacity,
    bedColor: preset.bedColor,
    wallColor: preset.wallColor,
    wallTrimColor: preset.wallTrimColor,
    mountainColor: preset.mountainColor,
    blockPrimary: raw.blockPrimary,
    blockWetColor: preset.blockWetColor,
    accentHex: raw.accentHex,
    skyTop: preset.skyTop,
    skyMid: preset.skyMid,
    skyHorizon: preset.skyHorizon,
    fogColor: preset.fogColor,
    sunColor: preset.sunColor,
    sunIntensity: preset.sunIntensity,
    hemiSky: preset.hemiSky,
    hemiGround: preset.hemiGround,
    deckBase: preset.deckBase,
    deckSeam: preset.deckSeam,
    deckStripe: preset.deckStripe,
    deckLane: preset.deckLane,
    deckPattern: raw.deckPattern ?? preset.deckPattern,
    bridgeBase: preset.bridgeBase,
    bridgeAccent: preset.bridgeAccent,
    sceneryStyle: preset.sceneryStyle,
  };
});

export function getSoloChaseWorld(worldId: number): SoloChaseWorldDef {
  const safeId = Math.max(1, Math.floor(worldId));
  return SOLO_CHASE_WORLDS[(safeId - 1) % SOLO_CHASE_WORLDS.length];
}
