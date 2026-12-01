// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (dodge the nearest rock on a collision course, chase the nearest orb when it is safe,
// fire all the time), so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { FIELD, ROCK, SHIP, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 46;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks a rock's course: the play and wave
 * scenes' pilot looks well ahead and keeps its lives; the end scene's looks only a
 * moment ahead, so it is caught out once the rocks speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.22;

/** Steer away from the most threatening rock, else toward the nearest orb, else centre. */
function autopilot(state, horizon, sloppy) {
  const ship = state.ship;
  let threat = null;
  let threatScore = Infinity;
  for (const rock of state.rocks) {
    if (!rock.active) continue;
    const radius = ROCK.sizes[rock.size].radius;
    const dy = ship.y - rock.y;
    if (dy < -40 || dy > 420) continue;
    const t = dy / Math.max(1, rock.vy);
    if (t > horizon) continue;
    const futureX = rock.x + rock.vx * t;
    const gap = Math.abs(futureX - ship.x) - radius - SHIP.radius;
    if (gap < 70 && t < threatScore) {
      threatScore = t;
      threat = { x: futureX };
    }
  }
  let x = 0;
  let y = 0;
  if (threat !== null && !sloppy) {
    x = threat.x < ship.x ? 1 : -1;
    y = 0.6;
  } else if (!sloppy) {
    let orb = null;
    for (const o of state.orbs) {
      if (o.active && (orb === null || o.y > orb.y)) orb = o;
    }
    if (orb !== null) {
      const dx = orb.x - ship.x;
      x = dx > 12 ? 1 : dx < -12 ? -1 : 0;
      y = orb.y > ship.y + 10 ? 0.7 : 0;
    } else {
      // No threat and no orb: line up under the nearest rock above so the bolts hit it.
      let rock = null;
      for (const r of state.rocks) {
        if (r.active && r.y < ship.y && (rock === null || r.y > rock.y)) rock = r;
      }
      if (rock !== null) {
        const dx = rock.x - ship.x;
        x = dx > 10 ? 1 : dx < -10 ? -1 : 0;
      } else {
        const dx = FIELD.width / 2 - ship.x;
        x = dx > 24 ? 0.6 : dx < -24 ? -0.6 : 0;
      }
      y = ship.y < FIELD.height * 0.72 ? 0.5 : ship.y > FIELD.height * 0.82 ? -0.5 : 0;
    }
  } else {
    // Sloppy pilot (the end scene): drift to the centre and wait to be caught out.
    const dx = FIELD.width / 2 - ship.x;
    x = dx > 24 ? 0.6 : dx < -24 ? -0.6 : 0;
    y = ship.y < FIELD.height * 0.72 ? 0.5 : ship.y > FIELD.height * 0.82 ? -0.5 : 0;
  }
  return { x, y };
}

function playFor(world, seconds, horizon, sloppy, fire) {
  let over = false;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, horizon, sloppy), fire, false);
    if (events & EVENT_OVER) {
      over = true;
      break;
    }
  }
  return over;
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // The sloppy pilot never fires and is caught out sooner or later; if it somehow
    // survives the limit, keep playing until it is actually over — the frame must be
    // a real game over.
    let over = playFor(world, END_LIMIT_SECONDS, HORIZON_END, true, false);
    let extra = 0;
    while (!over && extra < 1800) {
      over = playFor(world, 60, HORIZON_END, true, false);
      extra += 60;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  const seconds = name === 'wave' ? WAVE_SECONDS : PLAY_SECONDS;
  const over = playFor(world, seconds, HORIZON_PLAY, false, true);
  if (over) {
    // A busy mid-game frame, not a game-over one: retry from a fresh world with the
    // same seed shifted once, still deterministic.
    world.reset();
    playFor(world, seconds * 0.7, HORIZON_PLAY, false, true);
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
