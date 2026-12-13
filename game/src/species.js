// Ten original species. Body plan params drive render-fish.js so every fish
// reads differently: length/height ratio, tail fork, markings, whiskers, glow.
// spots/phases are affinity weights (missing key = neutral 0.35).
export const SPECIES = [
  { id: 'minnow', name: 'Mud Minnow', kg: [0.08, 0.3], perKg: 6, fight: 0.25, rarity: 10,
    len: 0.62, hgt: 0.30, fork: 0.25, mark: 'plain', colors: ['#9db38a', '#e6e8c8', '#6d8560'],
    spots: { pier: 1.6, estuary: 1.2 }, phases: { morn: 1.3, noon: 1.3 }, zone: 0 },
  { id: 'perch', name: 'Sunperch', kg: [0.3, 1.1], perKg: 14, fight: 0.45, rarity: 9,
    len: 0.85, hgt: 0.52, fork: 0.35, mark: 'bars', colors: ['#e8a33d', '#ffe3a3', '#b85c2e'],
    spots: { pier: 1.7, lake: 0.9 }, phases: { dawn: 1.2, morn: 1.4, noon: 1.1 }, zone: 0 },
  { id: 'bream', name: 'Cobalt Bream', kg: [0.5, 1.8], perKg: 18, fight: 0.55, rarity: 7,
    len: 0.9, hgt: 0.58, fork: 0.3, mark: 'scales', colors: ['#3d6fb8', '#bcd8f5', '#274a7d'],
    spots: { pier: 1.1, lake: 1.3 }, phases: { morn: 1.2, noon: 1.4 }, zone: 1 },
  { id: 'pike', name: 'Reed Pike', kg: [1.2, 4.5], perKg: 22, fight: 0.95, rarity: 5,
    len: 1.45, hgt: 0.30, fork: 0.55, mark: 'spots', colors: ['#5d7d3c', '#d8e6b0', '#3c5525'],
    spots: { estuary: 1.9, lake: 0.8 }, phases: { dawn: 1.4, dusk: 1.4 }, zone: 1 },
  { id: 'trout', name: 'Amber Trout', kg: [0.8, 3.2], perKg: 30, fight: 0.85, rarity: 5,
    len: 1.1, hgt: 0.40, fork: 0.45, mark: 'speckle', colors: ['#c97b3d', '#f7dfae', '#8a4f24'],
    spots: { lake: 1.7, cove: 1.0 }, phases: { dawn: 1.5, morn: 1.2, dusk: 1.2 }, zone: 1 },
  { id: 'eel', name: 'Glass Eel', kg: [0.4, 1.6], perKg: 34, fight: 0.7, rarity: 4,
    len: 1.7, hgt: 0.16, fork: 0.1, mark: 'plain', colors: ['#7fb8a8', '#dff5ea', '#4a7d6e'],
    spots: { estuary: 1.6, cove: 1.2 }, phases: { dusk: 1.5, night: 1.6 }, zone: 2 },
  { id: 'catfish', name: 'Velvet Catfish', kg: [2.0, 7.5], perKg: 26, fight: 1.15, rarity: 3.4,
    len: 1.25, hgt: 0.46, fork: 0.3, mark: 'plain', whiskers: true, colors: ['#5a4a72', '#cbb8dd', '#382c4c'],
    spots: { lake: 1.5, estuary: 1.1 }, phases: { dusk: 1.3, night: 1.7 }, zone: 2 },
  { id: 'koi', name: 'Lantern Koi', kg: [1.0, 3.8], perKg: 55, fight: 0.9, rarity: 2.2,
    len: 1.05, hgt: 0.44, fork: 0.5, mark: 'patches', glow: '#ffb35c', colors: ['#f2ede4', '#fff8ec', '#d94f3d'],
    spots: { cove: 2.2, pier: 0.4 }, phases: { dusk: 1.9, night: 1.4 }, zone: 1 },
  { id: 'sturgeon', name: 'Storm Sturgeon', kg: [4.0, 12.0], perKg: 42, fight: 1.5, rarity: 1.4,
    len: 1.6, hgt: 0.36, fork: 0.65, mark: 'plates', colors: ['#4a5a66', '#c8d4da', '#2c3840'],
    spots: { lake: 2.0 }, phases: { dawn: 1.3, night: 1.3 }, zone: 2 },
  { id: 'moonfin', name: 'Moonfin', kg: [0.6, 2.4], perKg: 90, fight: 1.05, rarity: 0.8,
    len: 0.95, hgt: 0.62, fork: 0.85, mark: 'crescent', glow: '#bfe3ff', colors: ['#2c4a8a', '#dceeff', '#16294f'],
    spots: { cove: 1.8, lake: 1.0 }, phases: { night: 2.4 }, zone: 2 },
];

// Weighted pick given where/when/how deep, plus bait + spot rare boosts.
export function pickSpecies(spot, phaseId, zone, rareBoost, rand) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = s.rarity;
    w *= s.spots[spot.id] ?? 0.35;
    w *= s.phases[phaseId] ?? 0.35;
    w *= zone === s.zone ? 1.7 : Math.abs(zone - s.zone) === 1 ? 0.75 : 0.3;
    if (s.rarity <= 2.5) w *= rareBoost;
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(species, rand) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rand(), 1.6); // big ones are uncommon
  return +(lo + (hi - lo) * t).toFixed(2);
}

export function fishValue(species, kg) {
  return Math.max(1, Math.round(kg * species.perKg));
}
