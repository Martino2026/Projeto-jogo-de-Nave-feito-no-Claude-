/**
 * Drone escudeiro: acopla na frente ou atrás da nave, pode ser lançado,
 * bloqueia projéteis e causa dano por contato.
 */
import { CONFIG } from './config.js';
import { clamp } from './math.js';

const OFFSET = 22;

export function createDrone() {
  return { x: CONFIG.width + 30, y: CONFIG.height / 2, r: CONFIG.drone.radius, mode: 'return', side: 1, cooldown: 0 };
}

export function toggleDrone(d, player) {
  if (d.mode === 'docked') {
    d.mode = 'launched';
    d.targetX = clamp(player.x + d.side * 280, 20, CONFIG.width - 60);
    d.targetY = d.y;
  } else {
    d.mode = 'return';
  }
}

export function updateDrone(d, player, dt) {
  d.cooldown = Math.max(0, d.cooldown - dt);
  if (d.mode === 'docked') {
    d.x = player.x + OFFSET * d.side;
    d.y = player.y;
    return;
  }
  const tx = d.mode === 'return' ? player.x : d.targetX;
  const ty = d.mode === 'return' ? player.y : d.targetY;
  const dist = Math.hypot(tx - d.x, ty - d.y);
  const step = CONFIG.drone.speed * dt;
  if (d.mode === 'return' && dist <= Math.max(step, OFFSET + 4)) {
    d.side = d.x >= player.x ? 1 : -1;
    d.mode = 'docked';
  } else if (dist > step) {
    d.x += ((tx - d.x) / dist) * step;
    d.y += ((ty - d.y) / dist) * step;
  } else {
    d.x = tx;
    d.y = ty;
  }
}
