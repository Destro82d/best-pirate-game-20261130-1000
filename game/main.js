// SALTWIND CROWNS — main.js
// One job: start the game and keep it running — the loop, the camera, and
// the order the other files update in. No game rule lives here.

'use strict';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

let lastT = 0;

function initGame() {
  buildWorld();
  G.player = newPlayerShip();
  spawnEnemies();
  G.cargo = { rum: 6, sugar: 4 };
  G.messages = [];
  initRender(canvas);
  initInput(canvas);
  applyShotScene();
  // The wind line is written after the scene, so it names the wind the
  // staged scene actually set, not the pre-scene breeze.
  addMessage('The Stormpetrel clears Port Crown — the Saltwind is ours.');
  addMessage('Wind ' + windCompassLabel() + ' ' + Math.round(G.windKnots) + 'kt. W/S sails, A/D helm, Q/E broadsides.');
  updateCamera(0);
  requestAnimationFrame(frame);
}

// The camera sits on the player, eased so the sea glides instead of jerks.
function updateCamera(dt) {
  const p = G.player;
  const ease = dt <= 0 ? 1 : Math.min(1, dt * 4);
  G.camera.x += (p.x - G.camera.x) * ease;
  G.camera.y += (p.y - G.camera.y) * ease;
  G.camera.x = clamp(G.camera.x, VIEW_W / 2 - 200, WORLD_W - VIEW_W / 2 + 200);
  G.camera.y = clamp(G.camera.y, VIEW_H / 2 - 200, WORLD_H - VIEW_H / 2 + 200);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  if (G.state === 'paused') { render(); return; }
  G.time += dt;
  if (G.state === 'sail' || G.state === 'docked' || G.state === 'over') {
    updateWind(dt);
    if (G.state === 'sail') updatePlayer(dt);
    updateEnemies(dt);
    updateCannons(dt);
    // A staged broadside for the battle screenshot: the ship fires her
    // own guns on cue, so the shot catches balls in the air.
    if (G.stagedFire && !G.stagedFire.done && G.time >= G.stagedFire.at) {
      G.stagedFire.done = true;
      tryPlayerBroadside(G.stagedFire.side);
    }
    updateCamera(dt);
  }
  render();
}

// A debug handle for playtesting: the whole state, read-only from outside.
window.SALTWIND = G;
window.SALTWIND_VERSION = 'saltwind-crowns-1.0.0';

initGame();
