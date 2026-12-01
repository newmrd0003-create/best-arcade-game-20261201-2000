// Keyboard and mouse input. Held keys give a steering vector and held fire; one-shot
// presses (start or restart, pause) are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice. The mouse aims:
// moving the pointer steers the ship toward it when no arrow key is held, and holding
// the button fires.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  const held = { up: false, down: false, left: false, right: false };
  let actions = 0;
  let spaceHeld = false;
  let mouseHeld = false;
  let mouse = null;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) held.up = true;
    else if (DOWN.has(event.code)) held.down = true;
    else if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (CONFIRM.has(event.code)) {
      spaceHeld = true;
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) held.up = false;
    else if (DOWN.has(event.code)) held.down = false;
    else if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
    else if (CONFIRM.has(event.code)) {
      spaceHeld = false;
    }
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.up = held.down = held.left = held.right = false;
    spaceHeld = false;
    mouseHeld = false;
  });
  target.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top, w: rect.width, h: rect.height };
  });
  target.addEventListener('pointerdown', (event) => {
    if (event.button === 0) {
      mouseHeld = true;
      actions |= ACTION_CONFIRM;
    }
  });
  window.addEventListener('pointerup', () => {
    mouseHeld = false;
  });

  return {
    /** Steering vector {x, y} in [-1, 1]: keys first, else toward the mouse pointer. */
    steer() {
      const kx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      const ky = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      if (kx !== 0 || ky !== 0) return { x: kx, y: ky, keys: true };
      return { x: 0, y: 0, keys: false, mouse };
    },
    /** Is the fire button held (Space or mouse button)? */
    get firing() {
      return spaceHeld || mouseHeld;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
