// Keyboard and mouse input for the escape. Arrow keys / WASD move the turkey,
// Space or a mouse click jumps, holding Down ducks under the high knives, and
// P pauses while M mutes. Actions are consumed once per press, so a held key
// never restarts the game twice.

export const ACTION_JUMP = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

/** Keys that jump, duck, sprint and slow down. */
const JUMP_KEYS = new Set([' ', 'ArrowUp', 'w', 'W']);
const DUCK_KEYS = new Set(['ArrowDown', 's', 'S']);
const SPRINT_KEYS = new Set(['ArrowRight', 'd', 'D', 'Shift']);
const SLOW_KEYS = new Set(['ArrowLeft', 'a', 'A']);
const CONFIRM_KEYS = new Set([' ', 'Enter']);
const PAUSE_KEYS = new Set(['p', 'P', 'Escape']);
const MUTE_KEYS = new Set(['m', 'M']);

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let jumpQueued = false;
  let clicked = false;

  function isJumpKey(key) {
    return JUMP_KEYS.has(key);
  }

  function noteKeyDown(event) {
    if (event.repeat) return;
    held.add(event.key);
    if (isJumpKey(event.key)) jumpQueued = true;
    if (CONFIRM_KEYS.has(event.key)) queued |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(event.key)) queued |= ACTION_PAUSE;
    if (MUTE_KEYS.has(event.key)) queued |= ACTION_MUTE;
    if (JUMP_KEYS.has(event.key) || event.key === 'ArrowDown' || event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
    }
  }

  function noteKeyUp(event) {
    held.delete(event.key);
  }

  function notePointerDown(event) {
    event.preventDefault();
    clicked = true;
    jumpQueued = true;
    queued |= ACTION_CONFIRM;
  }

  function noteBlur() {
    held.clear();
  }

  window.addEventListener('keydown', noteKeyDown);
  window.addEventListener('keyup', noteKeyUp);
  window.addEventListener('blur', noteBlur);
  canvas.addEventListener('pointerdown', notePointerDown);

  function anyHeld(keys) {
    for (const key of keys) if (held.has(key)) return true;
    return false;
  }

  return {
    /** -1 to slow down, +1 to sprint, 0 to run at base pace. */
    pace() {
      if (anyHeld(SPRINT_KEYS)) return 1;
      if (anyHeld(SLOW_KEYS)) return -1;
      return 0;
    },
    /** True while the turkey is ducking under a high knife. */
    ducking() {
      return anyHeld(DUCK_KEYS);
    },
    /** Actions queued since the last read; reading clears them. Jumps are
     *  kept apart so the once-a-frame action read never swallows a jump. */
    takeActions() {
      const actions = queued;
      queued = 0;
      clicked = false;
      return actions;
    },
    /** True if a jump was pressed since the last read; reading clears it. */
    takeJump() {
      const was = jumpQueued;
      jumpQueued = false;
      return was;
    },
    /** True if the player just clicked the canvas. */
    takeClick() {
      const was = clicked;
      clicked = false;
      return was;
    },
  };
}
