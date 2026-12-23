import { CONFIG } from './config.js';

export const ENEMY_TYPES = Object.freeze({
  dart:   { hp: 1, r: 10, speed: 150, score: 100 },
  wave:   { hp: 1, r: 11, speed: 110, score: 150 },
  turret: { hp: 4, r: 13, speed: 60, score: 300, fire: 1.8 },
  hunter: { hp: 3, r: 12, speed: 95, score: 250, fire: 2.4 },
  crate:  { hp: 2, r: 11, speed: 70, score: 50 },
});

export function createEnemy(type, x, y, extra = {}) {
  const t = ENEMY_TYPES[type];
  if (!t) throw new Error(`Inimigo desconhecido: ${type}`);
  return { type, x, y, baseY: y, r: t.r, hp: t.hp, age: 0, cooldown: t.fire ? t.fire * 0.6 : 0, ...extra };
}

export function enemyBullet(from, target, speed) {
  const dist = Math.hypot(target.x - from.x, target.y - from.y) || 1;
  return {
    x: from.x, y: from.y, r: 4,
    vx: ((target.x - from.x) / dist) * speed,
    vy: ((target.y - from.y) / dist) * speed,
  };
}

/** Atualiza um inimigo e devolve os projéteis que ele disparou. */
export function updateEnemy(e, player, dt, difficulty = 1) {
  const t = ENEMY_TYPES[e.type];
  e.age += dt;
  e.x -= t.speed * dt * (e.type === 'turret' ? 1 : difficulty);
  if (e.type === 'wave') e.y = e.baseY + Math.sin(e.age * 3) * 55;
  if (e.type === 'hunter') e.y += Math.sign(player.y - e.y) * 55 * dt;
  if (!t.fire) return [];
  e.cooldown -= dt;
  if (e.cooldown > 0 || e.x > CONFIG.width || e.x < player.x + 60) return [];
  e.cooldown = t.fire / difficulty;
  return [enemyBullet(e, player, 130 * difficulty)];
}
