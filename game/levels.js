// levels.js — the escape route: Farmyard, Barn, Kitchen.
// Stages are distance bands; each stage raises speed and hazard density,
// and changes the scenery, the obstacles and the farmer's temper.

export const ESCAPE_DISTANCE = 1500; // metres to freedom

export const STAGES = [
  {
    id: 0,
    name: 'FARMYARD',
    subtitle: 'The chase begins — mind the fences',
    from: 0,
    to: 400,
    speed: 300,
    spawnEvery: 1.15,
    knifeChance: 0.25,
    ovenChance: 0,
    skyTop: '#f2a65e',
    skyBottom: '#fbe3b0',
    ground: '#b98a4e',
  },
  {
    id: 1,
    name: 'BARN',
    subtitle: 'Haystacks to hide in — ovens warming up',
    from: 400,
    to: 900,
    speed: 350,
    spawnEvery: 0.95,
    knifeChance: 0.4,
    ovenChance: 0.22,
    skyTop: '#c97e3f',
    skyBottom: '#e9c07a',
    ground: '#8a5a2b',
  },
  {
    id: 2,
    name: 'KITCHEN',
    subtitle: 'The oven is HOT — sprint for the back door!',
    from: 900,
    to: 1500,
    speed: 410,
    spawnEvery: 0.78,
    knifeChance: 0.5,
    ovenChance: 0.38,
    skyTop: '#7a4a3a',
    skyBottom: '#d9a05e',
    ground: '#6b4a35',
  },
];

export function stageForDistance(distance) {
  for (const s of STAGES) {
    if (distance < s.to) return s;
  }
  return STAGES[STAGES.length - 1];
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Obstacles -----------------------------------------------------------
// kind: 'fence' (jump it), 'bale' (jump it, taller), 'oven' (jump it, burns),
//       'knife' (falls from the sky, dodge sideways), 'haystack' (hide spot),
//       'corn' / 'feather' / 'gravy' / 'wishbone' (pickups).
export function createObstacle(kind, x, extra = {}) {
  const base = { kind, x, passed: false, hit: false, ...extra };
  if (kind === 'fence') return { ...base, y: 600, w: 46, h: 64 };
  if (kind === 'bale') return { ...base, y: 600, w: 70, h: 78 };
  if (kind === 'oven') return { ...base, y: 600, w: 96, h: 96, blastTimer: 0 };
  if (kind === 'knife') {
    return { ...base, y: -40, w: 26, h: 74, vy: 0, falling: false, warnTimer: 0.7, targetX: x };
  }
  if (kind === 'haystack') return { ...base, y: 600, w: 110, h: 96 };
  if (kind === 'corn') return { ...base, y: 520, w: 30, h: 30, bob: Math.random() * 6 };
  if (kind === 'feather') return { ...base, y: 470, w: 28, h: 28, bob: Math.random() * 6 };
  if (kind === 'gravy') return { ...base, y: 520, w: 34, h: 30, bob: 0 };
  if (kind === 'wishbone') return { ...base, y: 500, w: 32, h: 28, bob: 0 };
  return base;
}

export function pickSpawnKind(stage, rand) {
  const r = rand();
  if (r < stage.ovenChance) return 'oven';
  if (r < stage.ovenChance + stage.knifeChance) return 'knife';
  if (r < stage.ovenChance + stage.knifeChance + 0.12) return 'haystack';
  if (r < stage.ovenChance + stage.knifeChance + 0.30) return 'bale';
  // Haystacks stay rare on purpose: hiding must be a choice, not a crutch.
  return 'fence';
}

export function pickPickupKind(rand) {
  const r = rand();
  if (r < 0.55) return 'corn';
  if (r < 0.8) return 'feather';
  if (r < 0.92) return 'gravy';
  return 'wishbone';
}

// A fixed, hand-composed opening stretch so the first seconds teach the game.
export function openingObstacles() {
  return [
    createObstacle('corn', 700),
    createObstacle('corn', 760),
    createObstacle('fence', 1120),
    createObstacle('corn', 1300),
    createObstacle('haystack', 1480),
    createObstacle('feather', 1650),
    createObstacle('bale', 1900),
  ];
}
