[![Make the best arcade game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/newmrd0003-create/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/newmrd0003-create/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Star Salvage — an original arcade space shooter

A complete, original arcade game that runs offline in a desktop browser from
static files. Pilot the salvage ship through an asteroid field: blast the
rocks apart — big ones split into two smaller ones — catch the glowing
salvage orbs they drop, chain your hits into a combo up to x5, and clear
wave after wave. A hit costs a life; three lives and the run is over.

## How a run goes

1. **Fly** — Arrows or WASD to steer, or move the mouse and the ship follows it.
2. **Fire** — hold Space or the mouse button for twin bolts. Big asteroids
   split into two medium ones, medium ones into two small ones.
3. **Salvage** — destroyed rocks drop orbs: blue is worth 100, rare gold 500.
   Grab them fast to keep the combo alive.
4. **Waves** — clear a wave's quota of rocks for a wave bonus that grows every
   wave. Extra life at 5,000 / 15,000 / 30,000 points (max 4 lives).

One rule learned in ten seconds, a hundred waves to master: spend your
position for the orb, or play safe and keep the combo ticking — the scoring
pays for risk.

## Controls

- **← ↑ ↓ → / WASD** fly, **mouse** steer toward the pointer
- **Space** or **mouse button** fire
- **P / Esc** pause, **Enter** or click to launch / fly again

## Play it

Serve the repo with any static server — `node serve.ts` serves it at
http://localhost:8080 — and open `game/index.html` in desktop Chrome.
No network request, no build step, all sound synthesised live with WebAudio.

## Screenshots

`?shot=start|play|wave|end&seed=7` stages each scene deterministically
from the real game rules, so the same seed always gives the same frame.
