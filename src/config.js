export const CONFIG = Object.freeze({
  width: 720,
  height: 360,
  step: 1 / 60,
  player: { speed: 230, radius: 7, lives: 3, invulnerable: 2.2, respawnDelay: 1.2 },
  shot: { speed: 520, cooldown: 0.16, damage: 1 },
  charge: { time: 1.2, min: 0.25, speed: 460, maxDamage: 14 },
  drone: { radius: 9, speed: 420, fireCooldown: 0.45, contactDps: 8 },
});
