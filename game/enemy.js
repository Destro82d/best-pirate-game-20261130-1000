// SALTWIND CROWNS — enemy.js
// One job: the five named enemy captains — how they patrol, chase, fight
// and sink, and what they pay when they go down.

// Hull sizes by silhouette, so ships are tellable apart at a glance:
// sloop one mast and quick, brig two masts, galleon three and broad,
// man-o-war three masts and twice the guns.
const HULL_SIZE = {
  sloop: { len: 52, beam: 15, masts: 1 },
  brig: { len: 66, beam: 18, masts: 2 },
  galleon: { len: 84, beam: 24, masts: 3 },
  manowar: { len: 96, beam: 27, masts: 3 },
};

function spawnEnemies() {
  const anchor = [
    { x: 2600, y: 1300 }, { x: 900, y: 1700 }, { x: 2900, y: 2000 },
    { x: 1500, y: 900 }, { x: 3300, y: 1700 },
  ];
  G.enemies = ENEMY_CAPTAINS.map(function (def, i) {
    const size = HULL_SIZE[def.hull];
    return {
      def: def, x: anchor[i].x, y: anchor[i].y,
      heading: Math.PI * (0.25 + i * 0.3),
      speed: 0, hull: def.hullMax,
      state: 'patrol',           // 'patrol' | 'chase' | 'flee' | 'sinking'
      patrolIdx: i % 4,          // waypoints has 4 stops; stagger the start
      waypoints: patrolWaypoints(anchor[i].x, anchor[i].y, i),
      fireTimer: 2 + i,
      sinkTimer: 0,
      smokeTimer: 0,
    };
  });
}

function patrolWaypoints(cx, cy, i) {
  const pts = [];
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + i * 0.7;
    pts.push({ x: clamp(cx + Math.cos(a) * 420, 200, WORLD_W - 200), y: clamp(cy + Math.sin(a) * 320, 200, WORLD_H - 200) });
  }
  return pts;
}

// Steer an enemy toward a target point, at its own turn rate.
function steerEnemy(e, tx, ty, dt) {
  const want = Math.atan2(ty - e.y, tx - e.x);
  const diff = angleDiff(want, e.heading);
  const turn = clamp(diff, -1.1 * dt, 1.1 * dt);
  e.heading += turn;
  return Math.abs(diff);
}

// Enemy speed also answers the wind, like the player's, but simplified:
// a beam reach is quick, head to wind is slow.
function enemyTopSpeed(e) {
  const angleOff = Math.abs(angleDiff(e.heading, G.windDir)) * 180 / Math.PI;
  return e.def.speed * sailFactorFor(angleOff) * (e.state === 'flee' ? 1.1 : 1);
}

function updateEnemies(dt) {
  const p = G.player;
  G.enemies.forEach(function (e) {
    if (e.state === 'sinking') {
      e.sinkTimer -= dt;
      e.speed *= (1 - dt);
      if (Math.random() < dt * 6) spawnSmoke(e.x, e.y, 1.6);
      return;
    }
    const d = dist(e.x, e.y, p.x, p.y);

    if (e.state === 'patrol' && d < 560) e.state = 'chase';
    if (e.state === 'chase' && d > 900) e.state = 'patrol';
    if (e.hull < e.def.hullMax * 0.25 && e.state !== 'flee') {
      e.state = 'flee';
      addMessage(e.def.ship + ' is striking her colours and running!');
    }

    let tx, ty;
    if (e.state === 'patrol') {
      const wp = e.waypoints[e.patrolIdx];
      tx = wp.x; ty = wp.y;
      if (dist(e.x, e.y, wp.x, wp.y) < 60) e.patrolIdx = (e.patrolIdx + 1) % e.waypoints.length;
    } else if (e.state === 'chase') {
      // Close to broadside range, then hold off the player's beam.
      const beam = p.heading + Math.PI / 2;
      const range = 300;
      tx = p.x + Math.cos(beam) * range * 0.4 + Math.cos(p.heading) * 60;
      ty = p.y + Math.sin(beam) * range * 0.4 + Math.sin(p.heading) * 60;
    } else { // flee: run from the player
      tx = e.x + (e.x - p.x); ty = e.y + (e.y - p.y);
    }

    steerEnemy(e, tx, ty, dt);
    const top = enemyTopSpeed(e);
    e.speed += (top - e.speed) * Math.min(1, dt * 0.5);
    e.x += Math.cos(e.heading) * e.speed * dt;
    e.y += Math.sin(e.heading) * e.speed * dt;
    e.x = clamp(e.x, 80, WORLD_W - 80);
    e.y = clamp(e.y, 80, WORLD_H - 80);

    // Keep enemies off the land, like the player.
    const isle = landAt(e.x, e.y);
    if (isle) {
      const a = Math.atan2(e.y - isle.y, e.x - isle.x);
      e.x = isle.x + Math.cos(a) * (isle.r * 1.02);
      e.y = isle.y + Math.sin(a) * (isle.r * 1.02);
      e.speed *= 0.5;
    }

    // Fire a broadside when the player is abeam and in range.
    e.fireTimer -= dt;
    if (e.state === 'chase' && d < 430 && e.fireTimer <= 0) {
      const side = Math.sin(angleDiff(Math.atan2(p.y - e.y, p.x - e.x), e.heading)) > 0 ? 1 : -1;
      fireBroadside(e, side, true);
      e.fireTimer = 3.2 + Math.random() * 1.6;
    }

    // A burning ship smokes.
    if (e.hull < e.def.hullMax * 0.5) {
      e.smokeTimer -= dt;
      if (e.smokeTimer <= 0) { spawnSmoke(e.x, e.y, 1.2); e.smokeTimer = 0.25; }
    }
  });
  // Drop the wrecks of the sunk.
  G.enemies = G.enemies.filter(function (e) { return !(e.state === 'sinking' && e.sinkTimer <= 0); });
}

function damageEnemy(e, amount) {
  if (e.state === 'sinking') return;
  e.hull -= amount;
  if (e.hull <= 0) {
    e.hull = 0;
    e.state = 'sinking';
    e.sinkTimer = 2.4;
    G.shipsSunk++;
    addGold(e.def.bounty, 'plunder');
    addScore(SCORE.shipSunk, 'Sunk ' + e.def.ship + ': +' + SCORE.shipSunk);
    addMessage('SUNK ' + e.def.ship + ' (' + e.def.captain + ') — +' + e.def.bounty + ' gold bounty!');
    playBoom(1);
  }
}
