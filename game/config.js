// SALTWIND CROWNS — config.js
// One job: every tunable number, name and palette entry for the game.
// Nothing here moves, draws or decides; other files read these tables.

'use strict';

// Canvas the game draws into (internal pixels; CSS scales it to the window).
const VIEW_W = 1280;
const VIEW_H = 720;

// The charted sea, in world units. One unit is about one metre of water.
const WORLD_W = 4200;
const WORLD_H = 3000;

// Palette: a charted sea at late afternoon — deep teal water, parchment
// chart marks, crimson sails for the player's ship so it reads at a glance.
const PALETTE = {
  seaDeep: '#0d3a4d',
  seaMid: '#14607a',
  seaShallow: '#2a8aa5',
  seaFoam: '#bfe8e2',
  sand: '#e8d29a',
  sandDark: '#c9ad6d',
  jungle: '#2e6b3a',
  jungleDark: '#1f4d29',
  rock: '#6b6257',
  parchment: '#f2e6c4',
  ink: '#1d2b33',
  crimson: '#b3271e',
  gold: '#e8b73a',
  hullPlayer: '#1c1a17',
  hullEnemy: '#3a2a1c',
  sailPlayer: '#b3271e',
  sailEnemy: '#e8ddc0',
  sailFang: '#7fb069',
  arcPort: '#7fd4ff',
  arcStarboard: '#ffb347',
  storm: '#2c3550',
  hudPanel: 'rgba(12, 26, 34, 0.82)',
  hudLine: 'rgba(242, 230, 196, 0.35)',
  hudText: '#f2e6c4',
  hudDim: '#a8c4bb',
  danger: '#e5484d',
  good: '#7fd4a8',
};

// Points of sail: how fast a square-rigger moves at each angle off the wind.
// In irons (head to wind) she barely creeps; a beam reach is her best point;
// running dead downwind is slower than a broad reach. Tacking matters.
const SAIL_POINTS = [
  { maxDeg: 25, factor: 0.12 },   // in irons
  { maxDeg: 50, factor: 0.45 },   // close hauled
  { maxDeg: 80, factor: 0.75 },   // close reach
  { maxDeg: 115, factor: 1.00 },  // beam reach
  { maxDeg: 150, factor: 0.90 },  // broad reach
  { maxDeg: 181, factor: 0.72 },  // running
];

// Three cannon types. Heavier guns hit harder and reach further, but every
// gun is dead weight: cargo and guns trade against speed, by design.
const CANNON_TYPES = [
  { id: 'six', name: '6-pounder', short: '6lb', damage: 4, range: 260, reload: 1.6, weight: 1, price: 120, desc: 'Light, quick, short reach' },
  { id: 'twelve', name: '12-pounder', short: '12lb', damage: 7, range: 330, reload: 2.4, weight: 2, price: 320, desc: 'The honest middle gun' },
  { id: 'longnine', name: 'Long Nine', short: '9lb L', damage: 6, range: 430, reload: 3.1, weight: 3, price: 520, desc: 'Long reach, slow to load' },
];

// Seven cargo goods. Each port pays a different price for each one, so a
// run that buys low at one port and sells high at another is the trade game.
const GOODS = [
  { id: 'rum', name: 'Rum', base: 14, weight: 1 },
  { id: 'sugar', name: 'Sugar', base: 11, weight: 1 },
  { id: 'spice', name: 'Spice', base: 38, weight: 1 },
  { id: 'silk', name: 'Silk', base: 52, weight: 1 },
  { id: 'timber', name: 'Timber', base: 8, weight: 2 },
  { id: 'powder', name: 'Gunpowder', base: 26, weight: 1 },
  { id: 'gold', name: 'Gold', base: 90, weight: 2 },
];

// The crew of the Stormpetrel: a captain and four named hands, each with a
// job that shows in the panel and changes how the ship sails and fights.
const CREW = [
  { name: 'Maren Voss', role: 'Captain', skill: 'Stormcrow — holds course in a gale', wage: 0 },
  { name: 'Tomas Kettle', role: 'First Mate', skill: 'Keeps the guns fed', wage: 4 },
  { name: 'Ada Flint', role: 'Gunner', skill: 'Reloads 25% faster', wage: 5 },
  { name: 'Blythe Wren', role: 'Navigator', skill: 'Reads the wind true', wage: 4 },
  { name: 'Pella Marsh', role: 'Quartermaster', skill: 'Holds 20 more cargo', wage: 3 },
];

// Five enemy captains. Each sails a different hull so the silhouettes tell
// them apart at a glance: sloop, brig, galleon, brig, man-o-war.
const ENEMY_CAPTAINS = [
  { captain: 'Rook Hale', ship: 'The Widowmaker', hull: 'brig', hullMax: 90, guns: 8, speed: 92, bounty: 420 },
  { captain: 'Isolde Fang', ship: 'The Pale Eel', hull: 'sloop', hullMax: 60, guns: 6, speed: 118, bounty: 300 },
  { captain: 'Barnaby Crowe', ship: 'The Iron Gull', hull: 'galleon', hullMax: 140, guns: 12, speed: 74, bounty: 640 },
  { captain: 'Sable Quinn', ship: 'The Night Heron', hull: 'brig', hullMax: 90, guns: 8, speed: 96, bounty: 430 },
  { captain: 'Mordecai Vane', ship: 'The Red Tide', hull: 'manowar', hullMax: 190, guns: 16, speed: 68, bounty: 900 },
];

// Score: plunder is gold taken; ships and first visits to ports pay a bonus.
const SCORE = {
  shipSunk: 500,
  portFirstVisit: 200,
  treasure: 150,
  legendAt: [2500, 5000, 10000],
  legendNames: ['Sea Dog', 'Dread Pirate', 'Legend of the Saltwind'],
};

// Physics and pacing for the player's ship.
const SHIP = {
  turnRate: 1.55,        // radians per second at full helm
  accel: 46,             // world units per second squared
  maxSpeed: 132,         // at a beam reach, clean hull, no cargo
  hullMax: 100,
  drag: 0.55,            // water drag per second
  cargoSpeedPenalty: 0.011, // speed lost per unit of cargo weight
  gunSpeedPenalty: 0.03,    // speed lost per gun-weight unit
  sailSteps: 4,          // 0 = bare poles, 3 = full sail
  dockRange: 130,        // how close to a port pier to dock
  repairCostPerHull: 3,  // gold per hull point at a port
};

const WIND = {
  baseKnots: 14,
  minKnots: 6,
  maxKnots: 24,
  shiftPerSec: 0.012,    // slow veer, degrees per second in radians
  gustPeriod: 9,         // seconds between gusts
  gustStrength: 5,
};

const STORMS = {
  count: 3,
  radius: 190,
  drift: 9,              // world units per second
  damagePerSec: 1.6,     // hull damage while inside a storm cell
  gustBonus: 8,          // extra knots inside a storm
};

// The single shared game state. Files below read and write its fields;
// nothing else holds game state, so a staged screenshot can set it directly.
const G = {
  time: 0,
  state: 'sail',         // 'sail' | 'docked' | 'paused' | 'over'
  seed: 20261130,
  windDir: 0.9,          // radians, where the wind blows FROM
  windKnots: 14,
  gust: 0,
  player: null,          // filled by ship.js
  enemies: [],
  balls: [],
  smokes: [],
  splashes: [],
  storms: [],
  wrecks: [],
  ports: [],
  islands: [],
  routes: [],
  messages: [],
  score: 0,
  plunder: 0,
  shipsSunk: 0,
  portsVisited: [],
  gold: 220,
  cargo: {},
  crewHired: 5,
  cannonType: 'twelve',
  cannonCount: 8,
  camera: { x: 0, y: 0 },
  mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
  keys: {},
  mark: null,            // chart mark the player clicked on the sea
  tradePort: null,
  shot: null,            // staged screenshot name, from ?shot=
  muted: false,
  overReason: '',
};
