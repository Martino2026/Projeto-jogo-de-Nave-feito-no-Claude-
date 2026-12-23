/**
 * Traduz toques e teclas em um estado neutro de comandos.
 * Não acessa o DOM: recebe coordenadas já convertidas para o mundo do jogo.
 */
export const BUTTONS = Object.freeze({
  charge: { x: 655, y: 290, r: 46 },
  drone: { x: 560, y: 318, r: 30 },
  pause: { x: 696, y: 24, r: 20 },
});

const DRAG_GAIN = 1.35;

export function createInput() {
  const keys = new Set();
  const pointers = new Map();
  let dx = 0;
  let dy = 0;
  let dronePressed = false;
  let pausePressed = false;

  const hit = (b, x, y) => Math.hypot(x - b.x, y - b.y) <= b.r * 1.2;

  return {
    pointerDown(id, x, y) {
      let role = 'move';
      if (hit(BUTTONS.pause, x, y)) { role = 'pause'; pausePressed = true; }
      else if (hit(BUTTONS.charge, x, y)) role = 'charge';
      else if (hit(BUTTONS.drone, x, y)) { role = 'drone'; dronePressed = true; }
      pointers.set(id, { role, x, y });
      return role;
    },
    pointerMove(id, x, y) {
      const p = pointers.get(id);
      if (!p) return;
      if (p.role === 'move') {
        dx += (x - p.x) * DRAG_GAIN;
        dy += (y - p.y) * DRAG_GAIN;
      }
      p.x = x;
      p.y = y;
    },
    pointerUp(id) { pointers.delete(id); },
    keyDown(code) {
      if (!keys.has(code)) {
        if (code === 'KeyX') dronePressed = true;
        if (code === 'KeyP' || code === 'Escape') pausePressed = true;
      }
      keys.add(code);
    },
    keyUp(code) { keys.delete(code); },
    reset() {
      keys.clear();
      pointers.clear();
      dx = dy = 0;
      dronePressed = pausePressed = false;
    },
    /** Lê o estado atual e consome os eventos de disparo único. */
    read() {
      const axis = (neg, pos) => (keys.has(pos) ? 1 : 0) - (keys.has(neg) ? 1 : 0);
      const state = {
        axisX: axis('ArrowLeft', 'ArrowRight'),
        axisY: axis('ArrowUp', 'ArrowDown'),
        dragX: dx,
        dragY: dy,
        charging: keys.has('Space') || [...pointers.values()].some((p) => p.role === 'charge'),
        drone: dronePressed,
        pause: pausePressed,
      };
      dx = dy = 0;
      dronePressed = pausePressed = false;
      return state;
    },
  };
}
