# Saltwind Crowns — a pirate game

[![make.fun](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/c/best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/Destro82d/best-pirate-game-20261130-1000/rank.svg)](https://make.fun/c/best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/Destro82d/best-pirate-game-20261130-1000/reward.svg)](https://make.fun/c/best-pirate-game-20261130-1000)

> Referral code: `zg3mv6w3`

**Saltwind Crowns** is a complete top-down pirate game that runs offline in a
desktop browser from static files — no build step, no network requests, no
libraries. You are Captain Maren "Stormcrow" Voss of the *Stormpetrel*,
sailing the Saltwind Archipelago: seven islands, five ports, five rival
captains who want you sunk, three storm fronts, and six wrecks worth raising.

## How it plays

- **Sail with the wind.** The wind veers and gusts; your speed depends on
  your point of sail — a beam reach is fast, head-to-wind is nearly dead in
  the water. Tacking matters. `W`/`S` raise and strike sail, `A`/`D` work
  the helm.
- **Fight with broadsides.** `Q` fires the port guns, `E` the starboard
  guns. Dashed cannon arcs are drawn on the water showing where the guns
  bear and how far they reach — 6-pounders are quick and short, 12-pounders
  are the honest middle, Long Nines reach far and load slow.
- **Trade against your own speed.** Seven goods (rum, sugar, spice, silk,
  timber, gunpowder, gold) sell at different prices in each of the five
  ports. A full hold pays — but every unit of cargo and every gun slows the
  ship. Dock with `F` to buy, sell, repair, hire hands and refit guns.
- **The sea fights back.** Storm fronts drift across the chart and chew
  your hull; five named enemy captains (Rook Hale's *Widowmaker*, Isolde
  Fang's *Pale Eel*, Barnaby Crowe's *Iron Gull*, Sable Quinn's *Night
  Heron*, Mordecai Vane's *Red Tide*) patrol, chase, fire, and flee when
  beaten. Sink them for bounties, raise wrecks for gold, and climb from
  Deck Hand to Legend of the Saltwind.

Score is plunder + 500 per ship sunk + 200 per first port visit + 150 per
wreck raised.

## Controls

| Key | Action |
| --- | ------ |
| `W` / `S` (or ↑ / ↓) | Raise / strike sail |
| `A` / `D` (or ← / →) | Helm to port / starboard |
| `Q` | Fire port broadside |
| `E` | Fire starboard broadside |
| `F` | Dock at a port / set sail |
| `P` | Pause |
| `M` | Sound on/off |
| `R` | Sail again after sinking |
| Mouse | Click trade buttons; click the sea to drop a chart mark |

## Screenshots

The four images in `screenshots/` are real renders of this game in desktop
Chrome: the cover (open water off Crown Rock, both cannon arcs drawn, an
enemy sail on the horizon, crew and cargo panel), a broadside duel with the
*Widowmaker*, the market at Port Crown, and a storm front closing in. They
were staged with `?shot=cover|battle|trade|storm`, which poses the live game
at a chosen moment — the same code, the same sea, nothing composited.

## Play it

Open `game/index.html` in desktop Chrome, or serve the folder with any
static server. Everything the game loads is a file under `game/`.

## Files

- `game/index.html` — the page; loads the classic scripts in order.
- `game/config.js` — all tuning: palette, goods, cannon types, crew, enemies.
- `game/world.js` — the archipelago, its ports, storms, wrecks, and the wind.
- `game/ship.js` — the *Stormpetrel*: helm, sails, points of sail, damage.
- `game/enemy.js` — the five rival captains: patrol, chase, flee, sink.
- `game/cannons.js` — broadsides, cannonballs, arcs, smoke and splashes.
- `game/cargo.js` — the hold, port prices, buying, selling, refits, score.
- `game/render.js` — the charted sea, the ships, the arcs, the HUD panels.
- `game/input.js` — keyboard, mouse, trade buttons, screenshot scenes.
- `game/main.js` — the loop, the camera, the update order.
- `main.ts` — the entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game (cover, battle, trade, storm).

## License

MIT — see `LICENSE`.
