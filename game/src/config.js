// STAR SALVAGE — every tuning number and colour in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  accel: 1500,
  maxSpeed: 420,
  drag: 2.6,
  fireInterval: 0.16,
  invulnerable: 2.0,
};

export const LIVES = 3;
export const MAX_LIVES = 4;
/** Score milestones that earn an extra life. */
export const EXTRA_LIFE_AT = [5000, 15000, 30000];

export const BULLET = { speed: 760, radius: 4, life: 0.9 };

/** Asteroid sizes, big to small: a destroyed rock splits into two of the next size down. */
export const ROCK = {
  sizes: [
    { radius: 34, points: 150, speed: 70, split: 2 },
    { radius: 22, points: 100, speed: 110, split: 2 },
    { radius: 13, points: 50, speed: 160, split: 0 },
  ],
  spin: 1.6,
};

export const ORB = {
  radius: 11,
  fallSpeed: 90,
  points: 100,
  goldenPoints: 500,
  /** Chance a destroyed rock drops a salvage orb; of those, the golden share. */
  dropChance: 0.35,
  goldenChance: 0.06,
};

/** Combo: destroying rocks or collecting orbs inside this window raises the multiplier. */
export const COMBO = { window: 4.0, max: 5 };

export const WAVE = {
  /** Rocks to destroy to clear wave N (before splits). */
  quota: (wave) => 6 + wave * 3,
  /** Seconds between spawns at wave 1, shrinking per wave to a floor. */
  spawnInterval: (wave) => Math.max(0.45, 1.15 - (wave - 1) * 0.09),
  speedBonus: (wave) => (wave - 1) * 12,
  clearBonus: (wave) => 250 * wave,
  bannerSeconds: 2.2,
};

/** How many of each thing can exist at once; pools are allocated once, at boot. */
export const POOL = { bullets: 48, rocks: 40, orbs: 24, particles: 160 };

export const PALETTE = {
  backdrop: '#070a16',
  space: '#0b1024',
  nebulaA: '#1b2350',
  nebulaB: '#3d1e5e',
  star: '#dfe6ff',
  ship: '#5ef2c8',
  shipDark: '#1d8f73',
  flame: '#ffb347',
  bullet: '#ffe66d',
  rock: '#b08968',
  rockDark: '#7a5a40',
  orb: '#7ee7ff',
  golden: '#ffd94d',
  text: '#eef1f5',
  muted: '#93a0bb',
  danger: '#ff5d6c',
  panel: '#121830',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'star-salvage.best';
