// SALTWIND CROWNS — cargo.js
// One job: money and goods — the hold, port prices, buying and selling,
// repairs and refits, and the score that measures a pirate's career.

// A port's price for one good: base price times the port's own multiplier,
// rounded to whole gold. Selling pays the same table, so the gap between
// two ports is the profit.
function portPrice(port, goodId) {
  const good = GOODS.find(function (g) { return g.id === goodId; });
  const mult = port.prices[goodId] || 1;
  return Math.max(1, Math.round(good.base * mult));
}

function cargoUnits() {
  let n = 0;
  GOODS.forEach(function (g) { n += G.cargo[g.id] || 0; });
  return n;
}

function cargoValue() {
  let v = 0;
  GOODS.forEach(function (g) { v += (G.cargo[g.id] || 0) * g.base; });
  return v;
}

function addGold(amount, kind) {
  G.gold += amount;
  if (kind === 'plunder' || kind === 'treasure') G.plunder += amount;
}

function addScore(amount, why) {
  G.score += amount;
  if (why) addMessage(why);
}

function addMessage(text) {
  G.messages.unshift({ text: text, t: G.time });
  if (G.messages.length > 5) G.messages.pop();
}

// Docking: within range of a pier, slow, and press F (or click the DOCK
// button). First visit to a port pays a bonus and is logged.
function tryDock() {
  if (G.state !== 'sail') return false;
  const near = nearestPort(G.player.x, G.player.y);
  if (!near.port || near.dist > SHIP.dockRange) return false;
  if (Math.abs(G.player.speed) > 55) {
    addMessage('Too fast to dock — strike sail and come in slow');
    return false;
  }
  G.state = 'docked';
  G.tradePort = near.port;
  G.player.speed = 0;
  if (!near.port.visited) {
    near.port.visited = true;
    G.portsVisited.push(near.port.name);
    addScore(SCORE.portFirstVisit, 'First visit to ' + near.port.name + ': +' + SCORE.portFirstVisit);
  }
  addMessage('Docked at ' + near.port.name + ' — the market is open');
  return true;
}

function leavePort() {
  if (G.state !== 'docked') return;
  const port = G.tradePort;
  G.state = 'sail';
  G.tradePort = null;
  // Push gently off the pier, out to sea, so she does not sit on the shore.
  if (port) {
    G.player.x += Math.cos(port.angle) * 90;
    G.player.y += Math.sin(port.angle) * 90;
    G.player.heading = port.angle;
  }
}

// Buy one unit of a good at the docked port.
function buyGood(goodId) {
  if (G.state !== 'docked' || !G.tradePort) return;
  const price = portPrice(G.tradePort, goodId);
  if (G.gold < price) { addMessage('Not enough gold for that'); return; }
  if (cargoWeight() + goodWeight(goodId) > cargoCapacity()) {
    addMessage('The hold is full — sell or strike cargo first');
    return;
  }
  G.gold -= price;
  G.cargo[goodId] = (G.cargo[goodId] || 0) + 1;
  addMessage('Bought 1 ' + goodName(goodId) + ' for ' + price + 'g at ' + G.tradePort.name);
}

// Sell one unit of a good at the docked port. The sale is plunder: gold
// earned trading counts toward the pirate's plunder total.
function sellGood(goodId) {
  if (G.state !== 'docked' || !G.tradePort) return;
  if ((G.cargo[goodId] || 0) <= 0) return;
  const price = portPrice(G.tradePort, goodId);
  G.cargo[goodId]--;
  G.gold += price;
  G.plunder += price;
  addMessage('Sold 1 ' + goodName(goodId) + ' for ' + price + 'g at ' + G.tradePort.name);
}

function goodWeight(goodId) {
  const g = GOODS.find(function (x) { return x.id === goodId; });
  return g ? g.weight : 1;
}

function goodName(goodId) {
  const g = GOODS.find(function (x) { return x.id === goodId; });
  return g ? g.name : goodId;
}

// Repair the hull at the docked port, at the per-point price.
function repairHull() {
  if (G.state !== 'docked' || !G.tradePort) return;
  const missing = SHIP.hullMax - G.player.hull;
  if (missing <= 0) { addMessage('The hull is already sound'); return; }
  const cost = Math.min(G.gold, missing * SHIP.repairCostPerHull);
  const points = Math.floor(cost / SHIP.repairCostPerHull);
  if (points <= 0) { addMessage('Not enough gold to repair'); return; }
  G.gold -= points * SHIP.repairCostPerHull;
  repairPlayer(points);
  addMessage('Carpenters patched ' + points + ' hull for ' + (points * SHIP.repairCostPerHull) + 'g');
}

// Refit to a heavier (or lighter) gun at the docked port. Guns are bought
// as a full broadside set; the old guns are traded in for half their price.
function buyCannons(typeId) {
  if (G.state !== 'docked' || !G.tradePort) return;
  const type = CANNON_TYPES.find(function (t) { return t.id === typeId; });
  if (!type) return;
  const old = cannonSpec();
  const tradeIn = Math.floor(old.price * G.cannonCount * 0.5);
  const cost = type.price * G.cannonCount - tradeIn;
  if (G.gold < cost) { addMessage('Not enough gold for ' + type.name + ' (' + cost + 'g after trade-in)'); return; }
  G.gold -= cost;
  G.cannonType = typeId;
  addMessage('Refit to ' + type.name + ' — ' + type.desc);
}

// Legend ranks: the scoreboard titles a pirate earns as the score climbs.
function legendRank() {
  let rank = 'Deck Hand';
  for (let i = 0; i < SCORE.legendAt.length; i++) {
    if (G.score >= SCORE.legendAt[i]) rank = SCORE.legendNames[i];
  }
  return rank;
}
