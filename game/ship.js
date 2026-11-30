// SALTWIND CROWNS — ship.js
// One job: the player's ship, the Stormpetrel — how she answers the helm,
// how the wind fills (or starves) her sails, and how cargo and guns slow her.

// How fast the wind lets her go at a given angle off it. 0 deg means head
// to wind (in irons); 180 means running dead downwind.
function sailFactorFor(angleOffWindDeg) {
  for (let i = 0; i < SAIL_POINTS.length; i++) {
    if (angleOffWindDeg <= SAIL_POINTS[i].maxDeg) return SAIL_POINTS[i].factor;
  }
  return 0.72;
}

function newPlayerShip() {
  return {
    name: 'Stormpetrel',
    x: 2100, y: 1500,       // open water south of Crown Rock
    heading: -Math.PI / 2,  // pointing north, up the chart
    speed: 0,
    sailStep: 2,            // 0 bare poles .. 3 full sail
    hull: SHIP.hullMax,
    turnInput: 0,
    heel: 0,                // visual heel into the wind, never steering
    wake: 0,
  };
}

// Total dead weight aboard: cargo plus guns. Every unit costs speed.
function cargoWeight() {
  let w = 0;
  GOODS.forEach(function (g) {
    w += (G.cargo[g.id] || 0) * g.weight;
  });
  return w;
}

function gunWeight() {
  const type = CANNON_TYPES.find(function (t) { return t.id === G.cannonType; });
  return G.cannonCount * (type ? type.weight : 2);
}

function cargoCapacity() {
  return 60 + (G.crewHired >= 5 ? 20 : 0); // Pella Marsh, the quartermaster
}

// Top speed right now, after wind angle, sail set, cargo and guns.
function currentTopSpeed() {
  const p = G.player;
  // Angle off the wind: 0 deg means head to wind (in irons), 180 means
  // running dead downwind. windDir is where the wind blows FROM.
  const angleOff = Math.abs(angleDiff(p.heading, G.windDir)) * 180 / Math.PI;
  const factor = sailFactorFor(angleOff);
  let top = SHIP.maxSpeed * factor * (p.sailStep / 3);
  top *= 1 - cargoWeight() * SHIP.cargoSpeedPenalty * 0.35;
  top *= 1 - gunWeight() * SHIP.gunSpeedPenalty * 0.5;
  if (stormAt(p.x, p.y)) top *= 1.15; // a gale drives her, at a price
  return Math.max(0, top);
}

function updatePlayer(dt) {
  const p = G.player;
  const keys = G.keys;

  // Helm: A / Left turns to port, D / Right to starboard. She answers at
  // once, but a fast ship turns a touch slower than a drifting one.
  let helm = 0;
  if (keys['KeyA'] || keys['ArrowLeft']) helm -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) helm += 1;
  const turnAuthority = 1 - Math.min(0.35, Math.abs(p.speed) / SHIP.maxSpeed * 0.35);
  p.heading += helm * SHIP.turnRate * turnAuthority * dt;
  p.turnInput = helm;

  // Sail trim: W raises sail, S strikes it. No sail, no way on.
  if (keys['KeyW'] || keys['ArrowUp']) p.sailStep = Math.min(3, p.sailStep + dt * 1.4);
  if (keys['KeyS'] || keys['ArrowDown']) p.sailStep = Math.max(0, p.sailStep - dt * 1.4);
  p.sailStep = Math.round(p.sailStep * 10) / 10;

  // Work up to (or down to) the speed the wind allows right now.
  const top = currentTopSpeed();
  const rate = top > p.speed ? SHIP.accel : SHIP.accel * 1.6;
  if (p.speed < top) p.speed = Math.min(top, p.speed + rate * dt);
  else p.speed = Math.max(top, p.speed - rate * dt);
  p.speed *= (1 - SHIP.drag * 0.12 * dt);

  p.x += Math.cos(p.heading) * p.speed * dt;
  p.y += Math.sin(p.heading) * p.speed * dt;

  // The chart has edges. She will not sail off the map.
  p.x = clamp(p.x, 60, WORLD_W - 60);
  p.y = clamp(p.y, 60, WORLD_H - 60);

  // Land is land: push her gently back off the shore, scraping paint.
  const isle = landAt(p.x, p.y);
  if (isle) {
    const a = Math.atan2(p.y - isle.y, p.x - isle.x);
    p.x = isle.x + Math.cos(a) * (isle.r * 1.02);
    p.y = isle.y + Math.sin(a) * (isle.r * 1.02);
    p.speed *= 0.4;
    if (Math.abs(p.speed) > 20) damagePlayer(2 * dt * 10, 'rocks');
  }

  // A storm cell chews the hull while it holds her.
  const storm = stormAt(p.x, p.y);
  if (storm) damagePlayer(STORMS.damagePerSec * dt, 'storm');

  // Heel is pure feel: she leans away from the wind, more at speed.
  const windSide = Math.sin(angleDiff(G.windDir, p.heading));
  p.heel += ((windSide * 0.10 * (0.4 + Math.abs(p.speed) / SHIP.maxSpeed)) - p.heel) * Math.min(1, dt * 3);
  p.wake += Math.abs(p.speed) * dt;

  // Wrecks: sail over one and the chest comes aboard.
  G.wrecks.forEach(function (w) {
    if (!w.taken && dist(p.x, p.y, w.x, w.y) < 46) {
      w.taken = true;
      addGold(w.gold, 'treasure');
      addScore(SCORE.treasure, 'Raised a wreck: +' + SCORE.treasure);
      addMessage('Raised a wreck off ' + nearestIsleName(w.x, w.y) + ' — +' + w.gold + ' gold');
    }
  });
}

function nearestIsleName(x, y) {
  let best = null, bestD = Infinity;
  G.islands.forEach(function (isle) {
    const d = dist(x, y, isle.x, isle.y);
    if (d < bestD) { bestD = d; best = isle; }
  });
  return best ? best.name : 'open water';
}

function damagePlayer(amount, cause) {
  const p = G.player;
  if (G.state === 'over' || amount <= 0) return;
  p.hull -= amount;
  if (p.hull <= 0) {
    p.hull = 0;
    G.state = 'over';
    G.overReason = cause === 'storm' ? 'taken by the storm' : cause === 'rocks' ? 'wrecked on the rocks' : 'sunk in battle';
  }
}

function repairPlayer(amount) {
  G.player.hull = Math.min(SHIP.hullMax, G.player.hull + amount);
}
