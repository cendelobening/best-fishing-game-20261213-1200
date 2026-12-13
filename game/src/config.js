// Duskline Angler — shared constants: canvas geometry, spots, times of day, gear tiers.

export const VIEW = { w: 1280, h: 720, panelX: 952, panelW: 328, hudH: 54, waterY: 452 };
export const ANGLER = { x: 168, dockY: 452, rodTipX: 268, rodTipY: 318 };

// Four fishing spots. `deep` shifts the cast-distance zones, `bite` scales how
// fast fish find the bait, `rare` boosts uncommon species, `scene` picks scenery.
export const SPOTS = [
  { id: 'pier',    name: 'Old Pier',      key: '1', deep: 0.00, bite: 1.15, rare: 0.8,
    blurb: 'Shallow boards, friendly perch, quick bites.' },
  { id: 'estuary', name: 'Reed Estuary',  key: '2', deep: 0.12, bite: 1.00, rare: 1.0,
    blurb: 'Brackish channels where pike ambush the reeds.' },
  { id: 'lake',    name: 'Deepwater Lake', key: '3', deep: 0.30, bite: 0.85, rare: 1.35,
    blurb: 'Cold and still. Big old fish cruise the drop-off.' },
  { id: 'cove',    name: 'Lantern Cove',  key: '4', deep: 0.18, bite: 0.95, rare: 1.6,
    blurb: 'Rocky inlet that glows at dusk. Koi country.' },
];

// A day runs dawn -> night. `clock` is the phase start in day-fraction (0..1);
// palettes drive sky, water, hills and light in render-water.js.
export const PHASES = [
  { id: 'dawn',  name: 'Dawn',    clock: 0.00, sky: ['#2e3a67', '#c96f4a', '#f2b879'], water: ['#3d5a80', '#1d3557'],
    hillFar: '#4a4e7d', hillNear: '#2f3a5c', sun: '#ffd9a0', sunY: 0.78, light: 0.75, stars: 0.25 },
  { id: 'morn',  name: 'Morning', clock: 0.16, sky: ['#7ec8e3', '#bfe6f2', '#fdf3d8'], water: ['#4fa8c9', '#1f6f9f'],
    hillFar: '#8fb8a8', hillNear: '#5d8f74', sun: '#fff3c4', sunY: 0.34, light: 1.0, stars: 0 },
  { id: 'noon',  name: 'Midday',  clock: 0.40, sky: ['#4aa3df', '#9fd8f0', '#e8f7ff'], water: ['#2f9db8', '#14607e'],
    hillFar: '#7fb069', hillNear: '#4c956c', sun: '#ffffff', sunY: 0.14, light: 1.05, stars: 0 },
  { id: 'dusk',  name: 'Dusk',    clock: 0.66, sky: ['#3b2d5e', '#b5446e', '#f59e6c'], water: ['#5b4a8a', '#241f4e'],
    hillFar: '#574b7d', hillNear: '#352c55', sun: '#ffb37a', sunY: 0.86, light: 0.8, stars: 0.35 },
  { id: 'night', name: 'Night',   clock: 0.86, sky: ['#060b26', '#12224d', '#1d3a5f'], water: ['#16324f', '#081a30'],
    hillFar: '#16263f', hillNear: '#0c1a2e', sun: '#e8eef7', sunY: 0.22, light: 0.55, stars: 1 },
];

// Gear tracks: each tier is a named item; `stat` feeds cast/fight/bite math.
export const GEAR = {
  rod: { label: 'Rod', icon: '🎣', tiers: [
    { name: 'Bamboo Cane',    price: 0,   stat: 1.00, note: 'Grandpa swore by it.' },
    { name: 'Willow Flex',    price: 35,  stat: 1.18, note: 'Casts farther, bends kinder.' },
    { name: 'Carbon Whisper', price: 95,  stat: 1.38, note: 'Feather-light, fights hard.' },
    { name: 'Duskline Master', price: 220, stat: 1.62, note: 'Built for the one that got away.' },
  ]},
  line: { label: 'Line', icon: '🧵', tiers: [
    { name: 'Cotton Twine',   price: 0,   stat: 62,  note: 'Snaps if you bully it.' },
    { name: 'Braided Silk',   price: 30,  stat: 78,  note: 'Forgives a hard surge.' },
    { name: 'Steel Leader',   price: 85,  stat: 95,  note: 'Pike teeth fear this.' },
    { name: 'Moonthread',     price: 190, stat: 118, note: 'Nearly unbreakable. Nearly.' },
  ]},
  bait: { label: 'Bait', icon: '🪱', tiers: [
    { name: 'Garden Worms',   price: 0,   stat: 1.00, note: 'Honest worms, honest fish.' },
    { name: 'Glow Grubs',     price: 28,  stat: 1.35, note: 'Bites come sooner.' },
    { name: 'Amber Lure',     price: 80,  stat: 1.75, note: 'Rare fish notice it.' },
    { name: 'Starlight Fly',  price: 175, stat: 2.30, note: 'Tied under a full moon.' },
  ]},
};

export const DAY_TARGET_BASE = 120;   // dollars of catch value to "win" day 1
export const DAY_LENGTH = 300;        // seconds of fishing per day (clock 0..1)
export const ZONES = ['Shallows', 'Mid-water', 'Deep drop'];
