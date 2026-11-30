// SALTWIND CROWNS — render.js
// One job: everything the eye sees — the charted sea, the ships, the cannon
// arcs on the water, the storms, and the HUD panels (crew, cargo, wind).
// All drawing is Canvas 2D, no images, no network.

let ctx = null;
let renderCanvas = null;

function initRender(c) {
  renderCanvas = c;
  ctx = c.getContext('2d');
}

// World -> screen, through the camera (centred on the player, with shake).
function viewX(x) { return x - G.camera.x + VIEW_W / 2 + (G.shakeX || 0); }
function viewY(y) { return y - G.camera.y + VIEW_H / 2 + (G.shakeY || 0); }

function drawSea() {
  // Deep water with a slow breathing gradient, then the swell: long soft
  // lines that roll across the chart and never steer the ship.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PALETTE.seaMid);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Swell lines: arcs that drift with time, drawn faintly over the water.
  ctx.strokeStyle = 'rgba(191, 232, 226, 0.10)';
  ctx.lineWidth = 2;
  const t = G.time * 0.35;
  for (let i = 0; i < 9; i++) {
    const y = ((i * 97 + t * 22) % (VIEW_H + 120)) - 60;
    ctx.beginPath();
    for (let x = -20; x <= VIEW_W + 20; x += 40) {
      const yy = y + Math.sin(x * 0.012 + i * 1.7 + t) * 9;
      if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Shallow rings around every island, like a chart's depth soundings.
  G.islands.forEach(function (isle) {
    for (let r = 1; r <= 3; r++) {
      ctx.strokeStyle = 'rgba(42, 138, 165, ' + (0.34 - r * 0.08) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(viewX(isle.x), viewY(isle.y), isle.r * (1 + r * 0.14), 0, TAU);
      ctx.stroke();
    }
  });

  // Dotted trade routes between the ports.
  ctx.strokeStyle = 'rgba(242, 230, 196, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 9]);
  G.routes.forEach(function (r) {
    ctx.beginPath();
    ctx.moveTo(viewX(r.a.x), viewY(r.a.y));
    ctx.lineTo(viewX(r.b.x), viewY(r.b.y));
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Compass rose, fixed to the chart's south-east water.
  drawCompassRose(3520, 2620);
}

function drawCompassRose(wx, wy) {
  const x = viewX(wx), y = viewY(wy);
  if (x < -80 || x > VIEW_W + 80 || y < -80 || y > VIEW_H + 80) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(242, 230, 196, 0.55)';
  ctx.fillStyle = 'rgba(242, 230, 196, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const long = i % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
    ctx.lineTo(Math.cos(a) * (long ? 46 : 38), Math.sin(a) * (long ? 46 : 38));
    ctx.stroke();
  }
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -56);
  ctx.restore();
}

function drawIslands() {
  G.islands.forEach(function (isle) {
    const x = viewX(isle.x), y = viewY(isle.y);
    if (x < -isle.r - 40 || x > VIEW_W + isle.r + 40 || y < -isle.r - 40 || y > VIEW_H + isle.r + 40) return;
    // Sand fringe, then the green heart, drawn from the lumpy outline.
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = isle.seedOff + (i % 12) / 12 * TAU;
      const r = isle.r * isle.bumps[i % 12];
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = PALETTE.sand;
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = isle.seedOff + (i % 12) / 12 * TAU;
      const r = isle.r * 0.82 * isle.bumps[i % 12];
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = PALETTE.jungle;
    ctx.fill();
    // Tree dots and a rock or two, seeded by the island's own offset.
    const rng = makeRng(Math.floor(isle.x + isle.y));
    ctx.fillStyle = PALETTE.jungleDark;
    for (let i = 0; i < isle.trees; i++) {
      const a = rng() * TAU, rr = rng() * isle.r * 0.62;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 3.5, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.arc(x + isle.r * 0.3, y - isle.r * 0.25, 9, 0, TAU);
    ctx.fill();
    // Chart label, in the parchment ink of the map.
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(29, 43, 51, 0.85)';
    ctx.fillText(isle.name.toUpperCase(), x, y - isle.r - 16);
  });
}

function drawPorts() {
  G.ports.forEach(function (p) {
    const x = viewX(p.x), y = viewY(p.y);
    if (x < -80 || x > VIEW_W + 80 || y < -80 || y > VIEW_H + 80) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.angle);
    // The pier: planks out into the water, with mooring posts.
    ctx.fillStyle = '#8a6b42';
    ctx.fillRect(-8, -14, 74, 28);
    ctx.strokeStyle = '#5d4526';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(6 + i * 11, -14); ctx.lineTo(6 + i * 11, 14); ctx.stroke();
    }
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(64, -18, 6, 6); ctx.fillRect(64, 12, 6, 6);
    ctx.restore();
    // Port name and a small anchor mark.
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.parchment;
    ctx.fillText('⚓ ' + p.name, x, y + 34);
    if (p.visited) {
      ctx.fillStyle = PALETTE.good;
      ctx.fillText('✓ charted', x, y + 52);
    }
  });
}

function drawWrecks() {
  G.wrecks.forEach(function (w) {
    if (w.taken) return;
    const x = viewX(w.x), y = viewY(w.y) + Math.sin(G.time * 1.4 + w.bob) * 3;
    if (x < -40 || x > VIEW_W + 40 || y < -40 || y > VIEW_H + 40) return;
    // A floating chest, gold glinting, bobbing on the swell.
    ctx.fillStyle = 'rgba(42, 138, 165, 0.5)';
    ctx.beginPath(); ctx.arc(x, y, 20, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6b4a1f';
    ctx.fillRect(x - 13, y - 8, 26, 16);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x - 13, y - 2, 26, 3);
    ctx.fillStyle = '#e8b73a';
    ctx.beginPath(); ctx.arc(x, y - 8, 3, 0, TAU); ctx.fill();
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'center';
    ctx.fillText('WRECK', x, y - 26);
  });
}

function drawStorms() {
  G.storms.forEach(function (s) {
    const x = viewX(s.x), y = viewY(s.y);
    const r = s.r;
    if (x < -r - 40 || x > VIEW_W + r + 40 || y < -r - 40 || y > VIEW_H + r + 40) return;
    // A bruised cloud bank: layered dark discs, spinning slowly.
    for (let i = 0; i < 7; i++) {
      const a = s.seed + i * 0.9 + G.time * 0.12;
      const rr = r * (0.45 + (i % 3) * 0.2);
      ctx.fillStyle = 'rgba(44, 53, 80, ' + (0.30 + (i % 3) * 0.06) + ')';
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, rr * 0.55, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(242, 230, 196, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    // The storm's name only when the cell is clear of the crew panel.
    if (x > 300 && x < VIEW_W - 40) {
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillStyle = 'rgba(242, 230, 196, 0.9)';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ STORM', x, y - r - 12);
    }
  });
}

// Draw one ship, top-down: hull, deck stripe, masts and sails. The
// silhouette is the ship's identity — sloop, brig, galleon, man-o-war.
function drawShip(x, y, heading, size, hullColor, sailColor, isPlayer, heel) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading + (heel || 0) * 0.4);
  const len = size.len, beam = size.beam;
  // Wake: a fading V behind the stern.
  ctx.strokeStyle = 'rgba(191, 232, 226, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.lineTo(-len * 0.5 - 26, -beam * 0.9);
  ctx.moveTo(-len * 0.5, 0);
  ctx.lineTo(-len * 0.5 - 26, beam * 0.9);
  ctx.stroke();
  // Hull: a pointed bow, a square stern, a pale deck stripe.
  ctx.beginPath();
  ctx.moveTo(len * 0.55, 0);
  ctx.quadraticCurveTo(len * 0.3, beam * 0.62, -len * 0.42, beam * 0.5);
  ctx.lineTo(-len * 0.5, beam * 0.34);
  ctx.lineTo(-len * 0.5, -beam * 0.34);
  ctx.lineTo(-len * 0.42, -beam * 0.5);
  ctx.quadraticCurveTo(len * 0.3, -beam * 0.62, len * 0.55, 0);
  ctx.closePath();
  ctx.fillStyle = hullColor;
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 230, 196, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232, 183, 58, 0.7)';
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(len * 0.42, 0);
  ctx.stroke();
  // Masts and sails: triangles bellied by the wind, one per mast.
  const mastXs = size.masts === 1 ? [0] : size.masts === 2 ? [-len * 0.22, len * 0.22] : [-len * 0.28, 0, len * 0.28];
  mastXs.forEach(function (mx, i) {
    const sailLen = len * (size.masts === 3 ? 0.30 : 0.34);
    const belly = Math.sin(G.time * 1.8 + i) * 2;
    ctx.fillStyle = sailColor;
    ctx.beginPath();
    ctx.moveTo(mx - sailLen * 0.5, -beam * 0.42);
    ctx.quadraticCurveTo(mx + belly, -beam * 1.05, mx + sailLen * 0.5, -beam * 0.42);
    ctx.lineTo(mx + sailLen * 0.42, beam * 0.42);
    ctx.quadraticCurveTo(mx + belly, beam * 1.0, mx - sailLen * 0.42, beam * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(29, 43, 51, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath(); ctx.arc(mx, 0, 2.5, 0, TAU); ctx.fill();
  });
  // The player's crimson ensign at the stern; enemies fly black.
  ctx.fillStyle = isPlayer ? PALETTE.crimson : '#111111';
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.lineTo(-len * 0.5 - 14, -5);
  ctx.lineTo(-len * 0.5 - 14, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCannonArcs() {
  const p = G.player;
  const type = cannonSpec();
  broadsideArcs(p, type).forEach(function (arc) {
    const cx = viewX(arc.cx), cy = viewY(arc.cy);
    const base = arc.heading + arc.side * Math.PI / 2;
    const reloading = arc.side < 0 ? (G.reloadPort || 0) : (G.reloadStarboard || 0);
    const alpha = reloading > 0 ? 0.05 : 0.08; // faint wash: the arc must read, not shout
    // Fill the sector the guns bear on.
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, arc.range, base - arc.halfArc, base + arc.halfArc);
    ctx.closePath();
    ctx.fillStyle = hexA(arc.color, alpha);
    ctx.fill();
    ctx.strokeStyle = hexA(arc.color, 0.55);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(cx, cy, arc.range, base - arc.halfArc, base + arc.halfArc);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(base - arc.halfArc) * 18, cy + Math.sin(base - arc.halfArc) * 18);
    ctx.lineTo(cx + Math.cos(base - arc.halfArc) * arc.range, cy + Math.sin(base - arc.halfArc) * arc.range);
    ctx.moveTo(cx + Math.cos(base + arc.halfArc) * 18, cy + Math.sin(base + arc.halfArc) * 18);
    ctx.lineTo(cx + Math.cos(base + arc.halfArc) * arc.range, cy + Math.sin(base + arc.halfArc) * arc.range);
    ctx.stroke();
    ctx.setLineDash([]);
    // Label the arc with its gun and range, on the water.
    const lx = cx + Math.cos(base) * (arc.range * 0.62);
    const ly = cy + Math.sin(base) * (arc.range * 0.62);
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = hexA(arc.color, 0.95);
    ctx.fillText((arc.side < 0 ? 'PORT ' : 'STARBOARD ') + type.short + ' · ' + type.range + 'm', lx, ly);
  });
}

function hexA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
}

function drawBallsAndSmoke() {
  G.balls.forEach(function (b) {
    const x = viewX(b.x), y = viewY(b.y);
    ctx.fillStyle = '#111111';
    ctx.beginPath(); ctx.arc(x, y, 3.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(242, 230, 196, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, 5.5, 0, TAU); ctx.stroke();
  });
  G.smokes.forEach(function (s) {
    const x = viewX(s.x), y = viewY(s.y);
    const a = Math.max(0, s.life / s.max) * 0.5;
    ctx.fillStyle = 'rgba(220, 220, 210, ' + a + ')';
    ctx.beginPath(); ctx.arc(x, y, s.r, 0, TAU); ctx.fill();
  });
  G.splashes.forEach(function (s) {
    const x = viewX(s.x), y = viewY(s.y);
    const a = Math.max(0, s.life / s.max) * 0.8;
    ctx.strokeStyle = 'rgba(191, 232, 226, ' + a + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, s.r, 0, TAU); ctx.stroke();
  });
}

function drawEnemies() {
  G.enemies.forEach(function (e) {
    const x = viewX(e.x), y = viewY(e.y);
    if (x < -160 || x > VIEW_W + 160 || y < -160 || y > VIEW_H + 160) {
      // Off-screen enemies still get a horizon marker: a sail on the edge.
      drawHorizonMark(e);
      return;
    }
    const size = HULL_SIZE[e.def.hull];
    const sailColor = e.def.hull === 'sloop' ? PALETTE.sailFang : PALETTE.sailEnemy;
    if (e.state === 'sinking') {
      // A sinking ship settles lower and heels over as she goes down.
      const gone = 2.4 - e.sinkTimer;
      drawShip(x, y + gone * 16, e.heading + gone * 0.35, size, PALETTE.hullEnemy, sailColor, false, 0);
    } else {
      drawShip(x, y, e.heading, size, PALETTE.hullEnemy, sailColor, false, 0);
    }
    // Name, captain and hull bar above the ship, clamped on-screen and
    // kept off the crew panel (left) and the minimap (bottom-right): a
    // long name is wide, so the minimap guard starts well clear of it.
    const labelY = y - size.len * 0.62 - 14;
    // The guard tests the LABEL's own position, which sits above the ship.
    if (!(x < 260 && labelY < 430) && !(labelY > 520 && x > 980)) {
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd9a0';
      const labelX = clamp(x, 110, VIEW_W - 110);
      ctx.fillText(e.def.ship + ' — Capt. ' + e.def.captain, labelX, y - size.len * 0.62 - 14);
      const bw = 64;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - bw / 2, y - size.len * 0.62, bw, 5);
      ctx.fillStyle = e.hull < e.def.hullMax * 0.3 ? PALETTE.danger : PALETTE.good;
      ctx.fillRect(x - bw / 2, y - size.len * 0.62, bw * (e.hull / e.def.hullMax), 5);
    }
  });
}

function drawHorizonMark(e) {
  // An enemy sail on the horizon: a small sail glyph at the screen edge,
  // pointing the way, so the sea always feels hunted.
  const dx = e.x - G.camera.x, dy = e.y - G.camera.y;
  const a = Math.atan2(dy, dx);
  const ex = VIEW_W / 2 + Math.cos(a) * (VIEW_W / 2 - 30);
  const ey = VIEW_H / 2 + Math.sin(a) * (VIEW_H / 2 - 30);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.fillStyle = PALETTE.sailEnemy;
  ctx.beginPath();
  ctx.moveTo(0, -14); ctx.quadraticCurveTo(10, 0, 0, 12); ctx.quadraticCurveTo(-10, 0, 0, -14);
  ctx.fill();
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(-1, -14, 2, 28);
  ctx.restore();
  // The label stays off the crew panel (left), the minimap (bottom-right)
  // and the screen edges. A centred label is wide, so the minimap guard
  // starts well clear of the panel.
  if (ex < 270 && ey < 560) return;
  if (ex > 980 && ey > 520) return;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 217, 160, 0.85)';
  ctx.fillText(e.def.ship, clamp(ex, 60, VIEW_W - 60), ey + 26);
}

// ---------- HUD ----------

function panel(x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawTopBar() {
  panel(0, 0, VIEW_W, 46);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('⚓ SALTWIND CROWNS', 14, 24);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Capt. Maren Voss', 258, 25);

  // Gold, score and legend rank.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('◈ ' + G.gold + 'g', 520, 24);
  ctx.fillText('SCORE ' + G.score, 640, 24);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Plunder ' + G.plunder + ' · ' + legendRank(), 770, 25);

  // Hull bar.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(1000, 14, 130, 18);
  ctx.fillStyle = G.player.hull > 50 ? PALETTE.good : G.player.hull > 25 ? PALETTE.gold : PALETTE.danger;
  ctx.fillRect(1000, 14, 130 * (G.player.hull / SHIP.hullMax), 18);
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.strokeRect(1000.5, 14.5, 130, 18);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HULL ' + Math.ceil(G.player.hull), 1065, 24);

  // Wind compass: where the wind blows from, and how hard.
  drawWindCompass(1200, 23);
}

function windCompassLabel() {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const deg = ((G.windDir * 180 / Math.PI) % 360 + 360) % 360;
  return dirs[Math.round(deg / 45) % 8];
}

function drawWindCompass(cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.stroke();
  // Arrow points where the wind blows TO (downwind), labelled from.
  const to = G.windDir + Math.PI;
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(Math.cos(to) * 13, Math.sin(to) * 13);
  ctx.lineTo(Math.cos(to + 2.5) * 7, Math.sin(to + 2.5) * 7);
  ctx.lineTo(Math.cos(to - 2.5) * 7, Math.sin(to - 2.5) * 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(windCompassLabel() + ' ' + Math.round(G.windKnots) + 'kt', 20, 0);
  ctx.restore();
}

function drawCrewCargoPanel() {
  const x = 10, y = 56, w = 236;
  const crewH = 34 + CREW.length * 20;
  const cargoH = 30 + GOODS.length * 18 + 34;
  const h = crewH + cargoH + 46;
  panel(x, y, w, h);
  let cy = y + 10;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('CREW — 5 HANDS', x + 12, cy + 6);
  cy += 28;
  ctx.font = '13px Georgia, serif';
  CREW.forEach(function (c, i) {
    const hired = i < G.crewHired;
    ctx.fillStyle = hired ? PALETTE.hudText : 'rgba(168, 196, 187, 0.45)';
    ctx.fillText(c.name, x + 12, cy);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(c.role, x + 132, cy);
    cy += 20;
  });
  cy += 8;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('CARGO — ' + cargoUnits() + '/' + cargoCapacity() + ' · ' + cargoWeight() + ' wt', x + 12, cy + 6);
  cy += 28;
  ctx.font = '13px Georgia, serif';
  GOODS.forEach(function (g) {
    const n = G.cargo[g.id] || 0;
    ctx.fillStyle = n > 0 ? PALETTE.hudText : 'rgba(168, 196, 187, 0.45)';
    ctx.fillText(g.name, x + 12, cy);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(n > 0 ? ('×' + n + '  ·  ' + (n * g.base) + 'g') : '—', x + 132, cy);
    cy += 18;
  });
  cy += 8;
  const type = cannonSpec();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('GUNS — ' + type.name + ' ×' + G.cannonCount, x + 12, cy + 6);
  cy += 24;
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.hudText;
  const portReady = (G.reloadPort || 0) <= 0, stbdReady = (G.reloadStarboard || 0) <= 0;
  ctx.fillText('Port [Q]  ' + (portReady ? 'READY' : Math.ceil(G.reloadPort) + 's'), x + 12, cy);
  ctx.fillText('Stbd [E]  ' + (stbdReady ? 'READY' : Math.ceil(G.reloadStarboard) + 's'), x + 132, cy);
}

function drawMinimap() {
  const w = 190, h = 136, x = VIEW_W - w - 10, y = VIEW_H - h - 10;
  panel(x, y, w, h);
  const sx = w / WORLD_W, sy = h / WORLD_H;
  ctx.fillStyle = PALETTE.seaMid;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  G.islands.forEach(function (isle) {
    ctx.fillStyle = PALETTE.jungle;
    ctx.beginPath();
    ctx.arc(x + isle.x * sx, y + isle.y * sy, Math.max(3, isle.r * sx), 0, TAU);
    ctx.fill();
  });
  G.ports.forEach(function (p) {
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(x + p.x * sx, y + p.y * sy, 3, 0, TAU); ctx.fill();
  });
  G.storms.forEach(function (s) {
    ctx.fillStyle = 'rgba(44, 53, 80, 0.9)';
    ctx.beginPath(); ctx.arc(x + s.x * sx, y + s.y * sy, Math.max(4, s.r * sx), 0, TAU); ctx.fill();
  });
  G.enemies.forEach(function (e) {
    ctx.fillStyle = '#e5484d';
    ctx.beginPath(); ctx.arc(x + e.x * sx, y + e.y * sy, 3, 0, TAU); ctx.fill();
  });
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x + G.player.x * sx, y + G.player.y * sy, 3.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.stroke();
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.fillText('CHART — SALTWIND', x + 4, y - 6);
}

function drawMessages() {
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = '13px Georgia, serif';
  let y = VIEW_H - 176;
  G.messages.forEach(function (m, i) {
    const age = G.time - m.t;
    const a = age > 7 ? Math.max(0, 1 - (age - 7) / 2) : 1;
    if (a <= 0) return;
    ctx.fillStyle = 'rgba(242, 230, 196, ' + (0.9 * a) + ')';
    ctx.fillText(m.text, 266, y + i * 20);
  });
}

function drawDockPrompt() {
  const near = nearestPort(G.player.x, G.player.y);
  if (G.state === 'sail' && near.port && near.dist < SHIP.dockRange + 60) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = PALETTE.gold;
    const label = Math.abs(G.player.speed) > 55
      ? 'Strike sail to dock at ' + near.port.name
      : 'Press F to dock at ' + near.port.name + '  ·  [F]';
    ctx.fillText(label, VIEW_W / 2, VIEW_H - 44);
  }
  // Controls, bottom centre, quiet.
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = 'rgba(242, 230, 196, 0.6)';
  ctx.textAlign = 'center';
  ctx.fillText('W/S sails · A/D helm · Q port guns · E starboard guns · F dock · P pause · M sound', VIEW_W / 2, VIEW_H - 20);
}

// ---------- Overlays ----------

function drawTradePanel() {
  const port = G.tradePort;
  if (!port) return;
  ctx.fillStyle = 'rgba(6, 14, 19, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 760, h = 520, x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(x, y, w, h);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('⚓ ' + port.name + ' — ' + port.island, x + 24, y + 34);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Gold ' + G.gold + 'g  ·  Hold ' + cargoUnits() + '/' + cargoCapacity() + '  ·  Hull ' + Math.ceil(G.player.hull) + '/' + SHIP.hullMax, x + 24, y + 60);
  ctx.fillText('Buy low here, sell high at another port. Heavy cargo slows the Stormpetrel.', x + 24, y + 82);

  // Goods table.
  let cy = y + 112;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText('GOOD', x + 24, cy);
  ctx.fillText('PRICE', x + 180, cy);
  ctx.fillText('HELD', x + 280, cy);
  ctx.fillText('BUY / SELL', x + 380, cy);
  cy += 8;
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.beginPath(); ctx.moveTo(x + 24, cy); ctx.lineTo(x + w - 24, cy); ctx.stroke();
  cy += 20;
  ctx.font = '13px Georgia, serif';
  G.tradeButtons = [];
  GOODS.forEach(function (g) {
    const price = portPrice(port, g.id);
    const n = G.cargo[g.id] || 0;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(g.name + '  (' + g.weight + 'wt)', x + 24, cy);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(price + 'g', x + 180, cy);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('×' + n, x + 280, cy);
    drawTradeButton(x + 380, cy - 11, 64, 22, 'BUY ' + price + 'g', n >= 0);
    G.tradeButtons.push({ kind: 'buy', good: g.id, x: x + 380, y: cy - 11, w: 64, h: 22 });
    drawTradeButton(x + 452, cy - 11, 64, 22, 'SELL', n > 0);
    G.tradeButtons.push({ kind: 'sell', good: g.id, x: x + 452, y: cy - 11, w: 64, h: 22 });
    cy += 30;
  });

  // Refit and repair row.
  cy += 6;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('REFIT — GUNS  (' + cannonSpec().name + ' ×' + G.cannonCount + ' fitted)', x + 24, cy);
  cy += 26;
  CANNON_TYPES.forEach(function (t, i) {
    const bx = x + 24 + i * 236;
    drawTradeButton(bx, cy - 11, 220, 24, t.name + ' · ' + t.price * G.cannonCount + 'g · ' + t.desc, t.id !== G.cannonType);
    G.tradeButtons.push({ kind: 'cannon', type: t.id, x: bx, y: cy - 11, w: 220, h: 24 });
  });
  cy += 44;
  const missing = SHIP.hullMax - Math.ceil(G.player.hull);
  drawTradeButton(x + 24, cy - 11, 220, 24, 'REPAIR HULL (' + (missing * SHIP.repairCostPerHull) + 'g)', missing > 0);
  G.tradeButtons.push({ kind: 'repair', x: x + 24, y: cy - 11, w: 220, h: 24 });
  drawTradeButton(x + 260, cy - 11, 220, 24, 'HIRE HAND (12g)', G.crewHired < 5);
  G.tradeButtons.push({ kind: 'hire', x: x + 260, y: cy - 11, w: 220, h: 24 });
  drawTradeButton(x + 496, cy - 11, 220, 24, '⚓ SET SAIL  [F]', true);
  G.tradeButtons.push({ kind: 'leave', x: x + 496, y: cy - 11, w: 220, h: 24 });
}

function drawTradeButton(x, y, w, h, label, enabled) {
  ctx.fillStyle = enabled ? 'rgba(232, 183, 58, 0.18)' : 'rgba(255,255,255,0.05)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = enabled ? PALETTE.gold : 'rgba(242,230,196,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = enabled ? PALETTE.hudText : 'rgba(168,196,187,0.5)';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function drawPauseOverlay() {
  ctx.fillStyle = 'rgba(6, 14, 19, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('BECALMED — PAUSED', VIEW_W / 2, VIEW_H / 2 - 20);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Press P to take the helm again', VIEW_W / 2, VIEW_H / 2 + 22);
}

function drawGameOver() {
  ctx.fillStyle = 'rgba(6, 14, 19, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.crimson;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('THE STORMPETREL IS ' + (G.overReason === 'taken by the storm' ? 'TAKEN BY THE STORM' : G.overReason === 'wrecked on the rocks' ? 'WRECKED ON THE ROCKS' : 'SUNK'), VIEW_W / 2, VIEW_H / 2 - 70);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Score ' + G.score + '  ·  Plunder ' + G.plunder + 'g  ·  Ships sunk ' + G.shipsSunk + '  ·  Ports ' + G.portsVisited.length + '/5', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Rank earned: ' + legendRank(), VIEW_W / 2, VIEW_H / 2 + 26);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Press R to sail again', VIEW_W / 2, VIEW_H / 2 + 64);
}

function drawStormRain() {
  const storm = stormAt(G.player.x, G.player.y);
  if (!storm) return;
  ctx.strokeStyle = 'rgba(191, 232, 226, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const rx = ((i * 137 + G.time * 900) % (VIEW_W + 40)) - 20;
    const ry = ((i * 211 + G.time * 1400) % (VIEW_H + 40)) - 20;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 6, ry + 16);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(44, 53, 80, 0.18)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// The full frame: sea, chart, ships, arcs, HUD, overlays.
function render() {
  if (!ctx) return;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  G.shakeX = (Math.random() - 0.5) * (G.shake || 0);
  G.shakeY = (Math.random() - 0.5) * (G.shake || 0);
  drawSea();
  drawIslands();
  drawPorts();
  drawWrecks();
  drawStorms();
  drawCannonArcs();
  drawBallsAndSmoke();
  drawEnemies();
  drawShip(viewX(G.player.x), viewY(G.player.y), G.player.heading, { len: 70, beam: 20, masts: 2 }, PALETTE.hullPlayer, PALETTE.sailPlayer, true, G.player.heel);
  // Player name tag.
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Stormpetrel — Capt. Maren Voss', viewX(G.player.x), viewY(G.player.y) - 62);
  drawStormRain();
  drawTopBar();
  drawCrewCargoPanel();
  drawMinimap();
  drawMessages();
  drawDockPrompt();
  if (G.state === 'docked') drawTradePanel();
  if (G.state === 'paused') drawPauseOverlay();
  if (G.state === 'over') drawGameOver();
}
