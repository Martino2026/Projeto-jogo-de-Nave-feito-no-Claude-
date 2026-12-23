import { CONFIG } from './config.js';

const shot = (x, y, vx, vy) => ({
  x, y, vx, vy, r: 4, damage: CONFIG.shot.damage, pierce: false, hits: new Set(),
});

/** Padrão de tiro conforme o nível de força (1 a 3). */
export function createVolley(x, y, power) {
  const v = CONFIG.shot.speed;
  if (power <= 1) return [shot(x, y, v, 0)];
  const twin = [shot(x, y - 5, v, 0), shot(x, y + 5, v, 0)];
  if (power === 2) return twin;
  return [...twin, shot(x, y, v * 0.94, -v * 0.2), shot(x, y, v * 0.94, v * 0.2)];
}

export function chargeLevel(held) {
  return Math.min(1, held / CONFIG.charge.time);
}

/** Onda carregada: atravessa inimigos. Retorna null se a carga for insuficiente. */
export function createWave(x, y, level) {
  if (level < CONFIG.charge.min) return null;
  return {
    x: x + 10, y, vx: CONFIG.charge.speed, vy: 0,
    r: 6 + level * 18,
    damage: Math.round(2 + level * (CONFIG.charge.maxDamage - 2)),
    pierce: true, hits: new Set(),
  };
}

export function moveProjectiles(list, dt) {
  for (const s of list) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  return list.filter((s) => !s.gone && s.x > -40 && s.x < CONFIG.width + 40 && s.y > -40 && s.y < CONFIG.height + 40);
}
