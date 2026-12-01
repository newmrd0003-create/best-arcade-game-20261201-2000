// The game's rules and state, with no drawing and no browser in it: the salvage ship,
// its bullets, the splitting asteroids, the salvage orbs, waves, combo and lives.
// step() advances one fixed step and returns what happened as bit flags, so the caller
// can react (sounds, announcements) without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.
import { BULLET, COMBO, EXTRA_LIFE_AT, FIELD, LIVES, MAX_LIVES, ORB, POOL, ROCK, SHIP, WAVE } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_DESTROY = 2;
export const EVENT_ORB = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE_CLEAR = 16;
export const EVENT_LIFE = 32;
export const EVENT_SHOT = 64;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const ship = { x: 0, y: 0, vx: 0, vy: 0, tilt: 0, invulnerable: 0, fireTimer: 0 };
  const bullets = [];
  for (let i = 0; i < POOL.bullets; i += 1) bullets.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  const rocks = [];
  for (let i = 0; i < POOL.rocks; i += 1) {
    rocks.push({ active: false, spawned: false, size: 0, x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, verts: new Float32Array(9) });
  }
  const orbs = [];
  for (let i = 0; i < POOL.orbs; i += 1) orbs.push({ active: false, x: 0, y: 0, golden: false });
  const particles = [];
  for (let i = 0; i < POOL.particles; i += 1) particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, color: '#fff', size: 2 });
  const stars = [];
  for (let i = 0; i < 110; i += 1) stars.push({ x: 0, y: 0, r: 1, phase: 0 });
  const nebulae = [];
  for (let i = 0; i < 5; i += 1) nebulae.push({ x: 0, y: 0, r: 100, hue: 0 });

  const state = {
    ship, bullets, rocks, orbs, particles, stars, nebulae,
    score: 0, lives: LIVES, wave: 1, waveResolved: 0, spawnedThisWave: 0,
    combo: 0, comboTimer: 0, elapsed: 0, spawnTimer: 0,
    banner: '', bannerTimer: 0, shake: 0, extraLifeIndex: 0,
  };

  function comboMult() {
    return Math.min(COMBO.max, 1 + Math.floor(state.combo / 4));
  }

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const p = free(particles);
      if (p === null) return;
      const a = random() * Math.PI * 2;
      const s = speed * (0.3 + random() * 0.7);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * s;
      p.vy = Math.sin(a) * s;
      p.maxLife = 0.4 + random() * 0.5;
      p.life = p.maxLife;
      p.color = color;
      p.size = 1.5 + random() * 2.5;
    }
  }

  function spawnRock(size, x, y, spawned) {
    const rock = free(rocks);
    if (rock === null) return;
    const spec = ROCK.sizes[size];
    rock.active = true;
    rock.spawned = spawned;
    rock.size = size;
    rock.x = x;
    rock.y = y;
    rock.vx = (random() - 0.5) * 70;
    rock.vy = spec.speed + WAVE.speedBonus(state.wave) + random() * 40;
    rock.angle = random() * Math.PI * 2;
    rock.spin = (random() - 0.5) * 2 * ROCK.spin;
    for (let i = 0; i < 9; i += 1) rock.verts[i] = spec.radius * (0.72 + random() * 0.5);
  }

  function spawnOrb(x, y) {
    const orb = free(orbs);
    if (orb === null) return;
    orb.active = true;
    orb.x = x;
    orb.y = y;
    orb.golden = random() < ORB.goldenChance;
  }

  function destroyRock(rock, events) {
    const spec = ROCK.sizes[rock.size];
    rock.active = false;
    state.score += spec.points * comboMult();
    state.combo += 1;
    state.comboTimer = COMBO.window;
    burst(rock.x, rock.y, '#ffb347', 10, 220);
    // A spawned rock counts toward the wave whether it is shot down or slips past.
    if (rock.spawned) state.waveResolved += 1;
    if (rock.size < 2) {
      for (let i = 0; i < ROCK.sizes[rock.size].split; i += 1) {
        spawnRock(rock.size + 1, rock.x + (random() - 0.5) * 20, rock.y + (random() - 0.5) * 20, false);
      }
    }
    if (random() < ORB.dropChance) spawnOrb(rock.x, rock.y);
    return events | EVENT_DESTROY;
  }

  function reset() {
    ship.x = FIELD.width / 2;
    ship.y = FIELD.height * 0.78;
    ship.vx = 0;
    ship.vy = 0;
    ship.tilt = 0;
    ship.invulnerable = 0;
    ship.fireTimer = 0;
    for (const b of bullets) b.active = false;
    for (const r of rocks) r.active = false;
    for (const o of orbs) o.active = false;
    for (const p of particles) p.active = false;
    for (const s of stars) {
      s.x = random() * FIELD.width;
      s.y = random() * FIELD.height;
      s.r = 0.5 + random() * 1.4;
      s.phase = random() * Math.PI * 2;
    }
    for (let i = 0; i < nebulae.length; i += 1) {
      nebulae[i].x = random() * FIELD.width;
      nebulae[i].y = random() * FIELD.height;
      nebulae[i].r = 140 + random() * 160;
      nebulae[i].hue = i % 2;
    }
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.waveResolved = 0;
    state.spawnedThisWave = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.elapsed = 0;
    state.spawnTimer = 0.8;
    state.banner = 'WAVE 1';
    state.bannerTimer = WAVE.bannerSeconds;
    state.shake = 0;
    state.extraLifeIndex = 0;
  }

  function anyRockActive() {
    for (const r of rocks) if (r.active) return true;
    return false;
  }

  /**
   * One fixed step. `steer` is {x, y} in [-1, 1]; `firing` holds the trigger.
   * With `harmless` set (the title screen's backdrop) rocks fall but nothing
   * collides, nothing scores and the ship drifts on its own.
   */
  function step(dt, steer, firing, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    if (harmless) {
      ship.x = FIELD.width / 2 + Math.sin(state.elapsed * 0.5) * 120;
      ship.y = FIELD.height * 0.78 + Math.sin(state.elapsed * 0.9) * 12;
      ship.tilt = Math.cos(state.elapsed * 0.5) * 0.12;
    } else {
      const len = Math.hypot(steer.x, steer.y);
      const nx = len > 1 ? steer.x / len : steer.x;
      const ny = len > 1 ? steer.y / len : steer.y;
      ship.vx += nx * SHIP.accel * dt;
      ship.vy += ny * SHIP.accel * dt;
      const drag = Math.max(0, 1 - SHIP.drag * dt);
      ship.vx *= drag;
      ship.vy *= drag;
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > SHIP.maxSpeed) {
        ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
        ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
      }
      ship.x += ship.vx * dt;
      ship.y += ship.vy * dt;
      if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.max(0, ship.vx); }
      if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = Math.min(0, ship.vx); }
      if (ship.y < SHIP.radius + 56) { ship.y = SHIP.radius + 56; ship.vy = Math.max(0, ship.vy); }
      if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = Math.min(0, ship.vy); }
      ship.tilt = Math.max(-0.35, Math.min(0.35, ship.vx * 0.0009));
      if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

      ship.fireTimer -= dt;
      if (firing && ship.fireTimer <= 0) {
        ship.fireTimer = SHIP.fireInterval;
        for (const side of [-8, 8]) {
          const b = free(bullets);
          if (b === null) break;
          b.active = true;
          b.x = ship.x + side;
          b.y = ship.y - 18;
          b.vx = 0;
          b.vy = -BULLET.speed;
          b.life = BULLET.life;
        }
        events |= EVENT_SHOT;
      }
    }

    // Spawn the wave's rocks until its quota is out.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && state.spawnedThisWave < WAVE.quota(state.wave)) {
      spawnRock(0, 40 + random() * (FIELD.width - 80), -50, true);
      state.spawnedThisWave += 1;
      state.spawnTimer = WAVE.spawnInterval(state.wave) * (0.7 + random() * 0.6);
    }

    for (const b of bullets) {
      if (!b.active) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.y < -20 || b.life <= 0) b.active = false;
    }
    for (const r of rocks) {
      if (!r.active) continue;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.angle += r.spin * dt;
      if (r.x < -60) r.x = FIELD.width + 50;
      if (r.x > FIELD.width + 60) r.x = -50;
      if (r.y > FIELD.height + 70) {
        if (r.spawned) state.waveResolved += 1;
        r.active = false;
      }
    }
    for (const o of orbs) {
      if (!o.active) continue;
      o.y += ORB.fallSpeed * dt;
      if (o.y > FIELD.height + 20) o.active = false;
    }
    for (const p of particles) {
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) p.active = false;
    }

    if (!harmless) {
      // Bullets vs rocks.
      for (const b of bullets) {
        if (!b.active) continue;
        for (const r of rocks) {
          if (!r.active) continue;
          const rr = ROCK.sizes[r.size].radius + BULLET.radius;
          if (dist2(b.x, b.y, r.x, r.y) < rr * rr) {
            b.active = false;
            events = destroyRock(r, events);
            break;
          }
        }
      }
      // Rocks vs ship.
      if (ship.invulnerable === 0) {
        for (const r of rocks) {
          if (!r.active) continue;
          const rr = ROCK.sizes[r.size].radius * 0.85 + SHIP.radius * 0.8;
          if (dist2(ship.x, ship.y, r.x, r.y) < rr * rr) {
            r.active = false;
            if (r.spawned) state.waveResolved += 1;
            burst(r.x, r.y, '#ff5d6c', 14, 260);
            state.lives -= 1;
            state.combo = 0;
            state.comboTimer = 0;
            ship.invulnerable = SHIP.invulnerable;
            ship.vx = 0;
            ship.vy = 0;
            state.shake = 0.6;
            events |= EVENT_HIT;
            burst(ship.x, ship.y, '#5ef2c8', 18, 300);
            if (state.lives === 0) {
              events |= EVENT_OVER;
              return events;
            }
            break;
          }
        }
      }
      // Orbs vs ship.
      for (const o of orbs) {
        if (!o.active) continue;
        const rr = ORB.radius + SHIP.radius;
        if (dist2(ship.x, ship.y, o.x, o.y) < rr * rr) {
          o.active = false;
          state.score += (o.golden ? ORB.goldenPoints : ORB.points) * comboMult();
          state.combo += 1;
          state.comboTimer = COMBO.window;
          burst(o.x, o.y, o.golden ? '#ffd94d' : '#7ee7ff', 8, 160);
          events |= EVENT_ORB;
        }
      }
      // Extra life at score milestones.
      while (
        state.extraLifeIndex < EXTRA_LIFE_AT.length &&
        state.score >= EXTRA_LIFE_AT[state.extraLifeIndex]
      ) {
        state.extraLifeIndex += 1;
        if (state.lives < MAX_LIVES) {
          state.lives += 1;
          events |= EVENT_LIFE;
        }
      }
      // Wave clear: quota resolved and the field empty of rocks.
      if (state.waveResolved >= WAVE.quota(state.wave) && !anyRockActive()) {
        state.score += WAVE.clearBonus(state.wave) * comboMult();
        state.wave += 1;
        state.waveResolved = 0;
        state.spawnedThisWave = 0;
        state.spawnTimer = 1.0;
        state.banner = `WAVE ${state.wave}`;
        state.bannerTimer = WAVE.bannerSeconds;
        events |= EVENT_WAVE_CLEAR;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, comboMult };
}
