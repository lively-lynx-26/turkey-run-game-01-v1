// Pepper's Great Escape — keyboard and mouse input. One job: turn keys and
// clicks into the handful of actions the world reads (move, jump, hide, dash,
// confirm, pause, restart, mute), with edge detection so a held key does not
// re-trigger a menu action every frame.

/** Action names the world and the screens read. */
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';
export const ACTION_MENU = 'menu';

/**
 * Listens on the window and the canvas. `held(action)` is true while the key
 * is down; `pressed(action)` is true once, the first frame after the key went
 * down, and then false until the key is released and pressed again.
 */
export function createInput(canvas) {
  const down = new Set();
  const edge = new Set();
  let clicked = false;

  const KEY_ACTIONS = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'jump',
    KeyW: 'jump',
    Space: 'jump',
    ArrowDown: 'hide',
    KeyS: 'hide',
    ShiftLeft: 'dash',
    ShiftRight: 'dash',
    KeyJ: 'dash',
    Enter: ACTION_CONFIRM,
    KeyP: ACTION_PAUSE,
    Escape: ACTION_PAUSE,
    KeyR: ACTION_RESTART,
    KeyM: ACTION_MUTE,
    KeyQ: ACTION_MENU,
  };

  function onKeyDown(event) {
    const action = KEY_ACTIONS[event.code];
    if (action === undefined) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!down.has(action)) edge.add(action);
    down.add(action);
  }

  function onKeyUp(event) {
    const action = KEY_ACTIONS[event.code];
    if (action !== undefined) down.delete(action);
  }

  function onPointerDown() {
    clicked = true;
    edge.add(ACTION_CONFIRM);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** True while the move/jump/hide/dash key is held. */
    held(action) {
      return down.has(action);
    },
    /** True once, on the frame the action started. */
    pressed(action) {
      return edge.has(action);
    },
    /** True once, on the frame the canvas was clicked/tapped. */
    get clicked() {
      return clicked;
    },
    /** Forget this frame's edges; call once per frame after the world reads them. */
    endFrame() {
      edge.clear();
      clicked = false;
    },
  };
}
