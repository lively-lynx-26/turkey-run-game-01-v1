// Pepper's Great Escape — shared constants: the numbers every other module
// agrees on (canvas size, physics, the turkey, the farmer, the three stages).
// One job: hold the tuning in one place so a balance change is a one-line edit.

/** The canvas every screen is drawn at (CSS scales it to the window). */
export const VIEW = { width: 1280, height: 720 };
/** The y of the top of the ground the turkey and the farmer run on. */
export const GROUND_Y = 620;
/** Fixed simulation step, seconds: the loop advances the world in these. */
export const STEP = 1 / 60;
/** Downward acceleration, px per second squared. */
export const GRAVITY = 2600;
/** How many hearts Pepper starts a run with. */
export const START_LIVES = 3;
/** Score for one corn cob, and per metre of ground covered. */
export const CORN_SCORE = 50;
export const METRE_SCORE = 2;
/** One metre of the distance meter, in world pixels. */
export const PX_PER_METRE = 40;

/** The turkey Pepper: size and movement. */
export const PEPPER = {
  width: 62,
  height: 74,
  runSpeed: 360,
  jumpSpeed: 1200,
  dashSpeed: 660,
  dashTime: 0.18,
  dashCooldown: 1.1,
  /** Seconds of blinking safety after a hit. */
  invulnerableTime: 1.6,
};

/** Farmer Otis: size and the speed of each of his moods. */
export const OTIS = {
  width: 74,
  height: 112,
  patrolSpeed: 125,
  suspiciousSpeed: 175,
  chaseSpeed: 315,
  searchSpeed: 150,
  /** How close Pepper must be before Otis gets suspicious. */
  sightRange: 560,
  /** How close Pepper must be before Otis gives full chase. */
  chaseRange: 380,
  /** Seconds between thrown carving knives while chasing. */
  throwEvery: 2.4,
  /** Chase speed multiplier when Pepper is cornered against an obstacle. */
  cornerBoost: 1.32,
};

/** The three stages, farmyard to kitchen: length in world pixels. */
export const STAGE_LENGTHS = [5200, 6200, 6800];
export const STAGE_NAMES = [
  'STAGE 1 — THE FARMYARD',
  'STAGE 2 — THE BARN',
  'STAGE 3 — THE KITCHEN',
];
export const STAGE_SUBS = [
  'Dawn. Otis is coming — run for the fence!',
  'Hide in the hay when he gets close.',
  'The oven is lit. Reach the back door!',
];

/** Warm autumn palette, one entry per stage: sky, ground, grass, accent. */
export const STAGE_PALETTES = [
  {
    skyTop: '#f7b267',
    skyBottom: '#f4845f',
    sun: '#ffe9a8',
    far: '#b5651d',
    ground: '#7a4a21',
    grass: '#c98a2e',
    accent: '#e36414',
  },
  {
    skyTop: '#e07a5f',
    skyBottom: '#8d4a2f',
    sun: '#ffd166',
    far: '#6d3b1f',
    ground: '#5d3a1a',
    grass: '#a06a1f',
    accent: '#f4a261',
  },
  {
    skyTop: '#3d2b1f',
    skyBottom: '#7a3b1e',
    sun: '#ffb703',
    far: '#4a2c17',
    ground: '#4c2e1b',
    grass: '#8a5a2b',
    accent: '#ff6b35',
  },
];

/** localStorage key for the best score (guarded: storage may be off). */
export const BEST_KEY = 'peppers-great-escape-best';
