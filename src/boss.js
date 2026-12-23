import { CONFIG } from './config.js';
import { enemyBullet, createEnemy } from './enemies.js';

export function createBoss(stageIndex) {
  const hp = 70 + stageIndex * 40;
  return { x: CONFIG.width + 90, y: CONFIG.height / 2, r: 46, hp, maxHp: hp, age: 0, cooldown: 2, volley: 0, stage: stageIndex };
}

/** O núcleo (ponto fraco) fica à frente do casco. */
export const bossCore = (b) => ({ x: b.x - 34, y: b.y, r: 18 });

export function updateBoss(b, player, dt) {
  const out = { bullets: [], minions: [] };
  b.age += dt;
  const home = CONFIG.width - 110;
  if (b.x > home) {
    b.x = Math.max(home, b.x - 70 * dt);
    return out;
  }
  b.y = CONFIG.height / 2 + Math.sin(b.age * (0.8 + b.stage * 0.2)) * 100;
  b.cooldown -= dt;
  if (b.cooldown > 0) return out;
  const enraged = b.hp < b.maxHp / 2;
  b.cooldown = (enraged ? 1.1 : 1.6) - b.stage * 0.1;
  b.volley += 1;
  const core = bossCore(b);
  const spread = enraged ? [-90, -45, 0, 45, 90] : [-60, 0, 60];
  out.bullets = spread.map((o) => enemyBullet(core, { x: player.x, y: player.y + o }, 140 + b.stage * 20));
  if (b.stage > 0 && b.volley % 4 === 0) out.minions.push(createEnemy('dart', b.x, b.y - 60), createEnemy('dart', b.x, b.y + 60));
  return out;
}
