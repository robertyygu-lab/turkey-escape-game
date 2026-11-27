// Tuning for Turkey Trot: The Great Thanksgiving Escape.
// Every number that shapes the run lives here: the field, the turkey, the farmer
// who chases it, the hazards, the pickups and the four stages of the escape.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels on screen for one metre of escape distance. */
export const PX_PER_M = 14;

/** Screen x of the turkey; the world scrolls past it. */
export const TURKEY_X = 300;

/** How far the turkey must run to reach the woods and freedom. */
export const ESCAPE_DISTANCE = 1000;

export const TURKEY = {
  width: 58,
  height: 64,
  duckHeight: 38,
  /** Base running speed, metres per second. */
  speed: 8.5,
  sprintBonus: 3.2,
  slowPenalty: 2.6,
  jumpVelocity: 560,
  gravity: 1500,
  /** Metres of ground the turkey covers per point of score, and points per metre. */
  pointsPerMetre: 1,
};

export const LIVES = 3;

export const FARMER = {
  /** The farmer runs a touch slower than the turkey's base pace, so a steady
   *  runner pulls away and a stumbling one gets caught. */
  speed: 8.1,
  /** How far behind the turkey the farmer starts, in metres. */
  startGap: 14,
  /** Gap below which the farmer is close enough to grab the turkey. */
  catchGap: 0.5,
  /** Gap below which the "he's right behind you" warning shows. */
  warnGap: 4.5,
  /** Seconds the farmer stands searching when the turkey hides in a haystack. */
  searchSeconds: 2.6,
};

export const HAZARD = {
  ovenWidthM: 2.6,
  fenceWidthM: 1.1,
  fenceHeight: 58,
  puddleWidthM: 2.6,
  knifeSpeed: 26,
  /** Metres ahead of the turkey at which a hazard is spawned. */
  spawnAheadM: 95,
};

export const PICKUP = {
  cornPoints: 25,
  piePoints: 100,
  pieLife: 1,
  hideBonus: 50,
  nearMissPoints: 15,
};

/** One stage per stretch of the escape; each adds hazards and quickens the pace. */
export const STAGES = [
  { name: 'Farmyard', from: 0, speedBonus: 0, density: 1.0, sky: '#f7c873', ground: '#b98a4e', hill: '#d9a55f' },
  { name: 'The Barn', from: 250, speedBonus: 0.7, density: 1.25, sky: '#e8955a', ground: '#9c6b3a', hill: '#b57a44' },
  { name: 'The Kitchen', from: 550, speedBonus: 1.4, density: 1.55, sky: '#d96a4e', ground: '#7e5238', hill: '#96603f' },
  { name: 'The Woods', from: 850, speedBonus: 2.0, density: 1.7, sky: '#8fb573', ground: '#6d8a4f', hill: '#7d9c5c' },
];

/** Seconds of play per difficulty notch; spawn gaps shrink as notches pass. */
export const DIFFICULTY = { secondsPerNotch: 18, maxNotch: 10 };

export const PALETTE = {
  text: '#fff7e6',
  darkText: '#3a2415',
  muted: '#ffe9bf',
  panel: 'rgba(58, 36, 21, 0.82)',
  panelEdge: '#ffd27a',
  danger: '#e5484d',
  good: '#7ec850',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  tail: ['#b5502a', '#d2691e', '#e8a33c', '#c97b2d'],
  head: '#e8eef5',
  wattle: '#e5534b',
  beak: '#f2a93b',
  leg: '#f2a93b',
  farmerShirt: '#4a7ab5',
  farmerOveralls: '#3a5a8c',
  farmerSkin: '#e8b98a',
  farmerHat: '#c9a227',
  ovenBody: '#5a5a66',
  ovenGlow: '#ff7a2a',
  knifeBlade: '#dfe5ec',
  knifeHandle: '#7a4a26',
  corn: '#f2c94c',
  pie: '#d98a4a',
  hay: '#e8c25a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-trot.best';

/** Query-string shot names the screenshot stager understands. */
export const SHOTS = ['start', 'play', 'caught', 'escaped'];
