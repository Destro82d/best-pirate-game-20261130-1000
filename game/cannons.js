// SALTWIND CROWNS — cannons.js
// One job: cannon fire — broadsides, the balls in the air, the arcs drawn
// on the water, and the smoke and splashes that give a broadside weight.

function cannonSpec() {
  return CANNON_TYPES.find(function (t) { return t.id === G.cannonType; }) || CANNON_TYPES[1];
}

// Reload time, shortened by Ada Flint, the gunner, when the crew is full.
function reloadTime() {
  const base = cannonSpec().reload;
  return G.crewHired >= 3 ? base * 0.75 : base;
}

// The two arcs drawn on the water: a sector off each beam showing where the
// guns bear and how far they reach. Rendered by render.js from this data.
function broadsideArcs(ship, type) {
  const range = type.range;
  const halfArc = 0.85; // radians either side of abeam
  return [
    { side: -1, color: PALETTE.arcPort, cx: ship.x, cy: ship.y, heading: ship.heading, range: range, halfArc: halfArc },
    { side: 1, color: PALETTE.arcStarboard, cx: ship.x, cy: ship.y, heading: ship.heading, range: range, halfArc: halfArc },
  ];
}

// Fire a broadside from a ship. side -1 is port, +1 is starboard. A
// broadside is a fan of balls across the arc, with recoil and smoke.
function fireBroadside(ship, side, isEnemy) {
  const type = isEnemy ? { damage: 5, range: 300, reload: 3 } : cannonSpec();
  const count = isEnemy ? 4 : Math.min(10, 4 + Math.floor(G.cannonCount / 2));
  const baseAngle = ship.heading + side * Math.PI / 2;
  const shipLen = isEnemy ? HULL_SIZE[ship.def.hull].len : 70;
  for (let i = 0; i < count; i++) {
    const along = (i / (count - 1) - 0.5) * shipLen * 0.8;
    const sx = ship.x + Math.cos(ship.heading) * along + Math.cos(baseAngle) * 14;
    const sy = ship.y + Math.sin(ship.heading) * along + Math.sin(baseAngle) * 14;
    const spread = (Math.random() - 0.5) * 0.22;
    const speed = 420 + Math.random() * 60;
    G.balls.push({
      x: sx, y: sy,
      vx: Math.cos(baseAngle + spread) * speed,
      vy: Math.sin(baseAngle + spread) * speed,
      range: type.range, travelled: 0,
      damage: type.damage, fromEnemy: isEnemy,
      life: 1.6,
    });
    spawnSmoke(sx, sy, 0.9);
  }
  // Recoil: the ship shudders away from her own guns.
  ship.x -= Math.cos(baseAngle) * (isEnemy ? 2 : 4);
  ship.y -= Math.sin(baseAngle) * (isEnemy ? 2 : 4);
  if (!isEnemy) {
    G.reloadPort = G.reloadPort || 0;
    G.reloadStarboard = G.reloadStarboard || 0;
    if (side < 0) G.reloadPort = reloadTime(); else G.reloadStarboard = reloadTime();
    playBoom(0.6);
    shakeScreen(3);
  }
}

// Player broadside input: Q fires port, E fires starboard, when loaded.
function tryPlayerBroadside(side) {
  if (G.state !== 'sail') return;
  if (side < 0 && (G.reloadPort || 0) > 0) return;
  if (side > 0 && (G.reloadStarboard || 0) > 0) return;
  fireBroadside(G.player, side, false);
}

function spawnSmoke(x, y, scale) {
  G.smokes.push({ x: x, y: y, r: 6 * scale, life: 1.1, max: 1.1, drift: 0.4 });
}

function spawnSplash(x, y) {
  G.splashes.push({ x: x, y: y, r: 3, life: 0.6, max: 0.6 });
}

function shakeScreen(amount) {
  G.shake = Math.max(G.shake || 0, amount);
}

function updateCannons(dt) {
  G.reloadPort = Math.max(0, (G.reloadPort || 0) - dt);
  G.reloadStarboard = Math.max(0, (G.reloadStarboard || 0) - dt);

  // Balls fly straight, fall short past their range, and splash or hit.
  for (let i = G.balls.length - 1; i >= 0; i--) {
    const b = G.balls[i];
    const step = Math.hypot(b.vx, b.vy) * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.travelled += step;
    b.life -= dt;
    let dead = b.life <= 0 || b.travelled > b.range;
    if (!dead) {
      if (b.fromEnemy) {
        // Enemy balls bite the player's hull.
        if (dist(b.x, b.y, G.player.x, G.player.y) < 26) {
          damagePlayer(b.damage, 'battle');
          spawnSmoke(b.x, b.y, 1.4);
          addMessage('Hit! Enemy guns found us (-' + b.damage + ' hull)');
          dead = true;
        }
      } else {
        for (let j = 0; j < G.enemies.length; j++) {
          const e = G.enemies[j];
          if (e.state === 'sinking') continue;
          const size = HULL_SIZE[e.def.hull];
          if (dist(b.x, b.y, e.x, e.y) < size.len * 0.55) {
            damageEnemy(e, b.damage);
            spawnSmoke(b.x, b.y, 1.2);
            dead = true;
            break;
          }
        }
      }
    }
    if (dead) {
      if (b.life > 0 && b.travelled <= b.range) { /* hit: smoke already spawned */ }
      else spawnSplash(b.x, b.y);
      G.balls.splice(i, 1);
    }
  }

  for (let i = G.smokes.length - 1; i >= 0; i--) {
    const s = G.smokes[i];
    s.life -= dt;
    s.r += 26 * dt;
    s.x += s.drift * 10 * dt;
    if (s.life <= 0) G.smokes.splice(i, 1);
  }
  for (let i = G.splashes.length - 1; i >= 0; i--) {
    const s = G.splashes[i];
    s.life -= dt;
    s.r += 30 * dt;
    if (s.life <= 0) G.splashes.splice(i, 1);
  }
  G.shake = Math.max(0, (G.shake || 0) - dt * 14);
}
