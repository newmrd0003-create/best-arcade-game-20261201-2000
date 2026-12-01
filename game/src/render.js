// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the
// backdrop colour. Canvas shapes and text for the HUD and the panels; nothing here
// allocates per frame except the font strings, which are cached by size.
import { FIELD, FONT, LIVES, PALETTE, ROCK, SHIP } from './config.js';
import { ORB } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 150, line: 32, bottom: 72 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const waveLabel = cachedLabel('WAVE ');
  const finalLabel = cachedLabel('FINAL SCORE ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Convert a point in CSS pixels on the canvas to field coordinates. */
  function toField(cx, cy) {
    const ratio = window.devicePixelRatio || 1;
    return {
      x: (cx * ratio - view.x) / view.scale,
      y: (cy * ratio - view.y) / view.scale,
    };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawBackground(state, time) {
    context.fillStyle = PALETTE.space;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const neb of state.nebulae) {
      const grad = context.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
      const color = neb.hue === 0 ? PALETTE.nebulaA : PALETTE.nebulaB;
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(11,16,36,0)');
      context.fillStyle = grad;
      context.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
    }
    for (const s of state.stars) {
      const tw = 0.55 + 0.45 * Math.sin(time * 2 + s.phase);
      context.globalAlpha = tw;
      context.fillStyle = PALETTE.star;
      context.fillRect(s.x, s.y, s.r, s.r);
    }
    context.globalAlpha = 1;
  }

  function drawRock(rock) {
    const spec = ROCK.sizes[rock.size];
    context.save();
    context.translate(rock.x, rock.y);
    context.rotate(rock.angle);
    context.beginPath();
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      const r = rock.verts[i];
      if (i === 0) context.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else context.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    context.closePath();
    context.fillStyle = PALETTE.rock;
    context.fill();
    context.strokeStyle = PALETTE.rockDark;
    context.lineWidth = 3;
    context.stroke();
    context.beginPath();
    context.arc(-spec.radius * 0.25, -spec.radius * 0.2, spec.radius * 0.22, 0, Math.PI * 2);
    context.arc(spec.radius * 0.3, spec.radius * 0.25, spec.radius * 0.16, 0, Math.PI * 2);
    context.fillStyle = PALETTE.rockDark;
    context.fill();
    context.restore();
  }

  function drawShip(ship, time) {
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (ship.invulnerable > 0 && Math.floor(ship.invulnerable * 10) % 2 === 0) return;
    context.save();
    context.translate(ship.x, ship.y);
    context.rotate(ship.tilt);
    const flame = 10 + Math.sin(time * 40) * 5;
    context.beginPath();
    context.moveTo(-6, 12);
    context.lineTo(0, 12 + flame);
    context.lineTo(6, 12);
    context.closePath();
    context.fillStyle = PALETTE.flame;
    context.fill();
    context.beginPath();
    context.moveTo(0, -20);
    context.lineTo(14, 12);
    context.lineTo(6, 8);
    context.lineTo(-6, 8);
    context.lineTo(-14, 12);
    context.closePath();
    context.fillStyle = PALETTE.ship;
    context.fill();
    context.beginPath();
    context.arc(0, -4, 4.5, 0, Math.PI * 2);
    context.fillStyle = PALETTE.shipDark;
    context.fill();
    context.restore();
  }

  function drawField(state, time) {
    drawBackground(state, time);
    for (const o of state.orbs) {
      if (!o.active) continue;
      const pulse = 1 + Math.sin(time * 6 + o.x) * 0.12;
      context.beginPath();
      context.arc(o.x, o.y, ORB.radius * pulse + 6, 0, Math.PI * 2);
      context.fillStyle = o.golden ? 'rgba(255,217,77,0.18)' : 'rgba(126,231,255,0.18)';
      context.fill();
      context.beginPath();
      context.arc(o.x, o.y, ORB.radius * pulse, 0, Math.PI * 2);
      context.fillStyle = o.golden ? PALETTE.golden : PALETTE.orb;
      context.fill();
      context.beginPath();
      context.arc(o.x - 3, o.y - 3, 3.5, 0, Math.PI * 2);
      context.fillStyle = '#ffffff';
      context.fill();
    }
    for (const r of state.rocks) if (r.active) drawRock(r);
    for (const b of state.bullets) {
      if (!b.active) continue;
      context.fillStyle = PALETTE.bullet;
      context.fillRect(b.x - 2, b.y - 10, 4, 20);
    }
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
    drawShip(state.ship, time);
  }

  function drawShipIcon(x, y, size) {
    context.beginPath();
    context.moveTo(x, y - size);
    context.lineTo(x + size * 0.8, y + size * 0.7);
    context.lineTo(x, y + size * 0.3);
    context.lineTo(x - size * 0.8, y + size * 0.7);
    context.closePath();
    context.fillStyle = PALETTE.ship;
    context.fill();
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 30, PALETTE.text, 'left');
    text(waveLabel(state.wave), FIELD.width / 2, 18, 30, PALETTE.text, 'center');
    const mult = state.combo >= 4 ? Math.min(5, 1 + Math.floor(state.combo / 4)) : 1;
    if (mult > 1) {
      text(`COMBO x${mult}`, 24, 54, 20, PALETTE.golden, 'left');
      context.fillStyle = 'rgba(255,217,77,0.35)';
      context.fillRect(24, 80, 120 * (state.comboTimer / 4), 6);
    }
    const firstLife = FIELD.width - 24 - LIVES * 30;
    text('LIVES', firstLife - 14, 18, 30, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      if (life < state.lives) drawShipIcon(firstLife + life * 30 + 12, 32, 11);
      else {
        context.globalAlpha = 0.25;
        drawShipIcon(firstLife + life * 30 + 12, 32, 11);
        context.globalAlpha = 1;
      }
    }
    if (state.bannerTimer > 0) {
      context.globalAlpha = Math.min(1, state.bannerTimer);
      text(state.banner, FIELD.width / 2, 120, 54, PALETTE.golden, 'center');
      context.globalAlpha = 1;
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.ship;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.orb, 'center');
  }

  const TITLE_LINES = [
    'Blast the asteroids. Catch the salvage orbs.',
    'Arrows or WASD to fly, Space or click to fire.',
    'Chain hits for a combo up to x5. Wave bonus grows.',
    'Extra life at 5,000 / 15,000 / 30,000 points.',
    '',
  ];
  const PAUSED_LINES = ['The asteroids will wait for you.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 18 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 18 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawField(state, time);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('STAR SALVAGE', TITLE_LINES, 'Press Space or click to launch');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = `WAVE ${state.wave}  ·  ${bestLabel(best)}`;
      OVER_LINES[2] = state.score >= best && state.score > 0 ? 'NEW BEST!' : '';
      drawPanel('Game over', OVER_LINES, 'Press Space or click to fly again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
