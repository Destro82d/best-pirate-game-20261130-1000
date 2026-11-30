// SALTWIND CROWNS — world.js
// One job: the charted sea itself — the archipelago, its five ports, the
// storms that cross it, the wrecks worth diving for, and the wind.
// All placement is fixed by hand (a chart, not a dice roll) so the sea is
// the same every game and the screenshots stage reliably.

// A small seeded generator: the same seed always builds the same sea.
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

// The seven islands of the Saltwind Archipelago. Each has a hand-placed
// centre, a radius and a lumpy outline (12 radii around the centre), so the
// coast looks drawn, not stamped from a circle.
function buildIslands(rng) {
  const defs = [
    { name: 'Crown Rock', x: 2100, y: 900, r: 330, port: 'Port Crown' },
    { name: "Gull's Rest", x: 620, y: 1150, r: 260, port: 'Gullhaven' },
    { name: "Widow's Cay", x: 3520, y: 1250, r: 280, port: "Widow's Quay" },
    { name: 'Saltwind Isle', x: 1050, y: 2350, r: 300, port: 'Saltwind Town' },
    { name: 'Broken Compass', x: 3150, y: 2400, r: 290, port: 'Compass Point' },
    { name: 'Turtleback', x: 800, y: 520, r: 190, port: null },
    { name: "Devil's Anvil", x: 3450, y: 480, r: 210, port: null },
  ];
  return defs.map(function (d) {
    const bumps = [];
    for (let i = 0; i < 12; i++) bumps.push(0.78 + rng() * 0.42);
    return {
      name: d.name, x: d.x, y: d.y, r: d.r, bumps: bumps,
      port: d.port, trees: Math.floor(d.r / 14),
      seedOff: rng() * TAU,
    };
  });
}

// Five named ports, one on each of the five inhabited islands. Each port
// buys and sells the seven goods at its own prices, and sells its own
// speciality cheap: the trade game is sailing the price gaps.
function buildPorts(islands) {
  const priceTable = {
    'Port Crown':      { rum: 0.9, sugar: 1.1, spice: 1.3, silk: 1.0, timber: 0.8, powder: 1.2, gold: 1.0 },
    'Gullhaven':       { rum: 1.3, sugar: 0.8, spice: 1.1, silk: 1.2, timber: 1.0, powder: 0.9, gold: 1.1 },
    "Widow's Quay":    { rum: 1.0, sugar: 1.2, spice: 0.8, silk: 1.3, timber: 1.1, powder: 1.0, gold: 0.9 },
    'Saltwind Town':   { rum: 1.1, sugar: 1.0, spice: 1.2, silk: 0.9, timber: 0.7, powder: 1.3, gold: 1.0 },
    'Compass Point':   { rum: 0.8, sugar: 1.3, spice: 1.0, silk: 1.1, timber: 1.2, powder: 0.8, gold: 1.2 },
  };
  const ports = [];
  islands.forEach(function (isle) {
    if (!isle.port) return;
    // The pier sticks out from the island's south-east shore into open water.
    const pierAngle = Math.PI * 0.28;
    const px = isle.x + Math.cos(pierAngle) * (isle.r * 0.92);
    const py = isle.y + Math.sin(pierAngle) * (isle.r * 0.92);
    ports.push({
      name: isle.port, island: isle.name,
      x: px, y: py, angle: pierAngle,
      prices: priceTable[isle.port],
      visited: false,
    });
  });
  return ports;
}

// Dotted trade routes drawn on the chart between ports, for looks and for
// telling the player where the money sails.
function buildRoutes(ports) {
  const byName = {};
  ports.forEach(function (p) { byName[p.name] = p; });
  const pairs = [
    ['Port Crown', 'Gullhaven'], ['Port Crown', "Widow's Quay"],
    ['Port Crown', 'Saltwind Town'], ['Port Crown', 'Compass Point'],
    ['Gullhaven', 'Saltwind Town'], ["Widow's Quay", 'Compass Point'],
  ];
  return pairs.map(function (pair) {
    return { a: byName[pair[0]], b: byName[pair[1]] };
  });
}

// Three storm fronts that drift across the sea on slow, fixed courses.
function buildStorms() {
  return [
    { x: 1500, y: 1600, r: STORMS.radius, vx: 7, vy: 4, seed: 11 },
    { x: 3000, y: 800, r: STORMS.radius * 0.85, vx: -6, vy: 6, seed: 47 },
    { x: 2200, y: 2600, r: STORMS.radius * 1.1, vx: 5, vy: -7, seed: 83 },
  ];
}

// Six wreck sites with treasure chests. Sail over one to raise the gold.
function buildWrecks(rng) {
  const spots = [
    { x: 1400, y: 700, gold: 90 }, { x: 2700, y: 1500, gold: 120 },
    { x: 900, y: 1800, gold: 80 }, { x: 3400, y: 1900, gold: 140 },
    { x: 1900, y: 2700, gold: 100 }, { x: 3800, y: 700, gold: 160 },
  ];
  return spots.map(function (s, i) {
    return { id: i, x: s.x, y: s.y, gold: s.gold, taken: false, bob: rng() * TAU };
  });
}

// Build the whole world once, from the seed in G.
function buildWorld() {
  const rng = makeRng(G.seed);
  G.islands = buildIslands(rng);
  G.ports = buildPorts(G.islands);
  G.routes = buildRoutes(G.ports);
  G.storms = buildStorms();
  G.wrecks = buildWrecks(rng);
  G.windDir = 0.9;
  G.windKnots = WIND.baseKnots;
  G.gust = 0;
}

// The wind veers slowly and gusts in a slow swell, so no two minutes sail
// the same and a run downwind can turn into a beat to windward.
function updateWind(dt) {
  G.windDir += WIND.shiftPerSec * dt * 0.35;
  const gustWave = Math.sin(G.time / WIND.gustPeriod * TAU * 0.5);
  const gustTarget = gustWave > 0.55 ? WIND.gustStrength * (gustWave - 0.55) * 2 : 0;
  G.gust += (gustTarget - G.gust) * Math.min(1, dt * 0.8);
  G.windKnots = clamp(WIND.baseKnots + G.gust + Math.sin(G.time * 0.11) * 2.5,
    WIND.minKnots, WIND.maxKnots);
  // Storms drift and bounce softly off the chart's edges.
  G.storms.forEach(function (s) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < 300 || s.x > WORLD_W - 300) s.vx *= -1;
    if (s.y < 300 || s.y > WORLD_H - 300) s.vy *= -1;
  });
}

// True when a point is inside any storm cell (wind, rain and damage apply).
function stormAt(x, y) {
  for (let i = 0; i < G.storms.length; i++) {
    if (dist(x, y, G.storms[i].x, G.storms[i].y) < G.storms[i].r) return G.storms[i];
  }
  return null;
}

// True when a point is on land (inside an island's lumpy outline).
function landAt(x, y) {
  for (let i = 0; i < G.islands.length; i++) {
    const isle = G.islands[i];
    const d = dist(x, y, isle.x, isle.y);
    if (d > isle.r * 1.25) continue;
    const a = Math.atan2(y - isle.y, x - isle.x);
    let idx = Math.floor(((a - isle.seedOff) % TAU + TAU) % TAU / TAU * 12) % 12;
    if (d < isle.r * isle.bumps[idx] * 0.96) return isle;
  }
  return null;
}

// Nearest port and its distance, for docking prompts and the trade panel.
function nearestPort(x, y) {
  let best = null, bestD = Infinity;
  G.ports.forEach(function (p) {
    const d = dist(x, y, p.x, p.y);
    if (d < bestD) { bestD = d; best = p; }
  });
  return { port: best, dist: bestD };
}
