import { CONFIG } from './config.js';
import { clamp } from './math.js';

export function createPlayer(lives = CONFIG.player.lives) {
  return {
    x: 90, y: CONFIG.height / 2, r: CONFIG.player.radius,
    lives, shield: 0, power: 1,
    invulnerable: CONFIG.player.invulnerable, dead: 0, tilt: 0,
  };
}

export function movePlayer(p, input, dt) {
  const norm = input.axisX && input.axisY ? Math.SQRT1_2 : 1;
  const step = CONFIG.player.speed * dt * norm;
  const mx = input.axisX * step + input.dragX;
  const my = input.axisY * step + input.dragY;
  p.x = clamp(p.x + mx, 18, CONFIG.width - 30);
  p.y = clamp(p.y + my, 34, CONFIG.height - 14); // 34: abaixo do placar
  p.tilt = clamp(my / 3, -1, 1);
}

/** Retorna true se a nave foi destruída. */
export function damagePlayer(p) {
  if (p.invulnerable > 0 || p.dead > 0) return false;
  if (p.shield > 0) {
    p.shield -= 1;
    p.invulnerable = 1;
    return false;
  }
  p.lives -= 1;
  p.power = 1;
  p.dead = CONFIG.player.respawnDelay;
  return true;
}

export function tickPlayer(p, dt) {
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  if (p.dead > 0) {
    p.dead = Math.max(0, p.dead - dt);
    if (p.dead === 0 && p.lives > 0) {
      p.x = 90;
      p.y = CONFIG.height / 2;
      p.invulnerable = CONFIG.player.invulnerable;
    }
  }
}
