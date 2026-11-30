// SALTWIND CROWNS — input.js
// One job: the player's hands — keyboard, mouse, the trade-panel buttons,
// and the staged screenshot scenes (?shot=cover|battle|trade|storm).
// No input here moves the ship directly; it sets keys and clicks that the
// update loop reads.

// A tiny WebAudio synth for cannon fire: a low thump made of noise-free
// oscillators, generated at run time. No sound files, no network.
let audioCtx = null;
function ensureAudio() {
  if (G.muted) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) { return null; }
}

function playBoom(strength) {
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(90, t);
  osc.frequency.exponentialRampToValueAtTime(38, t + 0.28);
  gain.gain.setValueAtTime(0.5 * strength, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  osc.connect(gain); gain.connect(ac.destination);
  osc.start(t); osc.stop(t + 0.4);
}

function initInput(canvas) {
  window.addEventListener('keydown', function (ev) {
    if (ev.repeat) return;
    G.keys[ev.code] = true;
    if (ev.code === 'KeyQ') tryPlayerBroadside(-1);
    if (ev.code === 'KeyE') tryPlayerBroadside(1);
    if (ev.code === 'KeyF') {
      if (G.state === 'sail') tryDock();
      else if (G.state === 'docked') leavePort();
    }
    if (ev.code === 'KeyP') {
      if (G.state === 'sail') G.state = 'paused';
      else if (G.state === 'paused') G.state = 'sail';
    }
    if (ev.code === 'KeyM') { G.muted = !G.muted; addMessage(G.muted ? 'Sound off' : 'Sound on'); }
    if (ev.code === 'KeyR' && G.state === 'over') restartGame();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(ev.code) >= 0) ev.preventDefault();
  });
  window.addEventListener('keyup', function (ev) { G.keys[ev.code] = false; });

  canvas.addEventListener('mousemove', function (ev) {
    const r = canvas.getBoundingClientRect();
    G.mouse.x = (ev.clientX - r.left) * (VIEW_W / r.width);
    G.mouse.y = (ev.clientY - r.top) * (VIEW_H / r.height);
  });
  canvas.addEventListener('click', function (ev) {
    const r = canvas.getBoundingClientRect();
    const mx = (ev.clientX - r.left) * (VIEW_W / r.width);
    const my = (ev.clientY - r.top) * (VIEW_H / r.height);
    G.mouse.clicked = true; G.mouse.clickX = mx; G.mouse.clickY = my;
    handleClick(mx, my);
  });
}

// Clicks: trade-panel buttons first, otherwise drop a chart mark on the sea.
function handleClick(mx, my) {
  if (G.state === 'docked' && G.tradeButtons) {
    for (let i = 0; i < G.tradeButtons.length; i++) {
      const b = G.tradeButtons[i];
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        if (b.kind === 'buy') buyGood(b.good);
        else if (b.kind === 'sell') sellGood(b.good);
        else if (b.kind === 'cannon') buyCannons(b.type);
        else if (b.kind === 'repair') repairHull();
        else if (b.kind === 'hire') hireHand();
        else if (b.kind === 'leave') leavePort();
        return;
      }
    }
  }
  if (G.state === 'sail') {
    // A chart mark: where the captain means to sail, drawn on the water.
    G.mark = { x: G.camera.x + (mx - VIEW_W / 2), y: G.camera.y + (my - VIEW_H / 2) };
  }
}

// Hire a hand at a port: a sixth berth costs 12g and steadies the guns.
function hireHand() {
  if (G.state !== 'docked') return;
  if (G.crewHired >= 5) { addMessage('The crew is full — five hands is all she carries'); return; }
  if (G.gold < 12) { addMessage('Not enough gold to hire'); return; }
  G.gold -= 12;
  G.crewHired++;
  addMessage('Hired a hand — ' + G.crewHired + ' aboard, guns run quicker');
}

// Restart after a sinking: a fresh ship, a fresh sea, the score kept as the
// last voyage's tale.
function restartGame() {
  const lastScore = G.score;
  G.player = newPlayerShip();
  G.enemies = [];
  spawnEnemies();
  G.balls = []; G.smokes = []; G.splashes = [];
  G.gold = 220; G.cargo = {}; G.score = 0; G.plunder = 0;
  G.shipsSunk = 0; G.portsVisited = [];
  G.ports.forEach(function (p) { p.visited = false; });
  G.wrecks.forEach(function (w) { w.taken = false; });
  G.cannonType = 'twelve';
  G.state = 'sail';
  G.overReason = '';
  addMessage('A new Stormpetrel puts to sea. Last voyage scored ' + lastScore + '.');
}

// ---------- Staged screenshot scenes ----------
// ?shot=cover|battle|trade|storm poses the real game for the camera: the
// same code, the same sea, just a chosen moment. Nothing is faked — the
// HUD, the arcs and the ships are all live.
function applyShotScene() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = params.get('seed');
  if (seedParam) G.seed = parseInt(seedParam, 10) || G.seed;
  if (!shot) return;
  G.shot = shot;
  const p = G.player;

  if (shot === 'cover') {
    // Open water south of Crown Rock, an enemy sail on the horizon, a
    // wreck nearby, full sail and a beam wind: the complete game in one frame.
    p.x = 2100; p.y = 1450; p.heading = -Math.PI / 2; p.sailStep = 3;
    G.windDir = Math.PI * 0.75; G.windKnots = 15;
    const eel = G.enemies[1];
    eel.x = 2430; eel.y = 1420; eel.heading = Math.PI * 0.9; eel.state = 'chase';
    G.cargo.rum = 12; G.cargo.sugar = 8; G.cargo.spice = 4;
    G.gold = 486;
  } else if (shot === 'battle') {
    // Broadside to broadside with the Widowmaker: she closes from 350m,
    // both ships fire as the camera catches them, smoke on the water.
    p.x = 2100; p.y = 1600; p.heading = 0; p.sailStep = 2;
    G.windDir = Math.PI * 0.5; G.windKnots = 16;
    const foe = G.enemies[0];
    foe.x = 2450; foe.y = 1600; foe.heading = Math.PI; foe.state = 'chase'; foe.hull = 62;
    foe.fireTimer = 1.8; // her guns speak just before the camera fires
    G.player.hull = 78;
    // The Stormpetrel's own starboard broadside, timed for the shot.
    G.stagedFire = { at: 1.9, side: 1, done: false };
    addMessage('The Widowmaker is on our beam — FIRE!');
  } else if (shot === 'trade') {
    // Docked at Port Crown with the market open and a hold full of goods.
    const port = G.ports[0];
    p.x = port.x + Math.cos(port.angle) * 60;
    p.y = port.y + Math.sin(port.angle) * 60;
    p.heading = port.angle; p.speed = 0; p.sailStep = 0;
    G.state = 'docked';
    G.tradePort = port;
    port.visited = true;
    if (G.portsVisited.indexOf(port.name) < 0) G.portsVisited.push(port.name);
    G.cargo.rum = 14; G.cargo.sugar = 10; G.cargo.spice = 6; G.cargo.silk = 3; G.cargo.powder = 5;
    G.gold = 612;
    addMessage('Docked at Port Crown — the market is open');
  } else if (shot === 'storm') {
    // Inside a storm cell off Turtleback, rain and a wreck ahead, the
    // Red Tide closing on the horizon.
    p.x = 1500; p.y = 1600; p.heading = Math.PI * 0.25; p.sailStep = 3;
    G.storms[0].x = 1500; G.storms[0].y = 1600;
    G.windDir = Math.PI * 1.1; G.windKnots = 22;
    const tide = G.enemies[4];
    tide.x = 1950; tide.y = 1450; tide.heading = Math.PI * 0.8; tide.state = 'chase';
    G.player.hull = 64;
    addMessage('Storm front on us — hold her steady, lads!');
  }
}
