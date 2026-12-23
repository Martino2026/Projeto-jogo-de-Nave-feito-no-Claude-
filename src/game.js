/** Regras do jogo: estado, atualização e colisões. Sem DOM, canvas ou áudio. */
import { CONFIG } from './config.js';
import { circlesHit, createRng } from './math.js';
import { createPlayer, movePlayer, damagePlayer, tickPlayer } from './player.js';
import { createVolley, createWave, chargeLevel, moveProjectiles } from './weapons.js';
import { createDrone, toggleDrone, updateDrone } from './drone.js';
import { ENEMY_TYPES, updateEnemy } from './enemies.js';
import { STAGES, buildScript, spawnDue, terrainAt } from './level.js';
import { createBoss, bossCore, updateBoss } from './boss.js';

const SCROLL = 60;

export function createGame(seed = 1) {
  const game = { rng: createRng(seed), score: 0, status: 'playing', events: [], scroll: 0, player: createPlayer() };
  startStage(game, 0);
  return game;
}

export function startStage(game, index) {
  Object.assign(game, {
    stage: index, time: 0, status: 'playing', banner: 2.5, clearTimer: 0,
    script: buildScript(index, game.rng),
    drone: createDrone(), boss: null, bossDone: false,
    shots: [], enemies: [], bullets: [], items: [], blasts: [],
    charge: 0, shotCooldown: 0,
  });
  game.player.invulnerable = CONFIG.player.invulnerable;
}

const emit = (game, name) => game.events.push(name);
const blast = (game, x, y, size) => game.blasts.push({ x, y, size, age: 0 });

function hurtPlayer(game) {
  if (!damagePlayer(game.player)) return;
  blast(game, game.player.x, game.player.y, 30);
  game.charge = 0;
  emit(game, 'death');
}

function killEnemy(game, e) {
  game.score += ENEMY_TYPES[e.type].score;
  blast(game, e.x, e.y, e.r * 1.6);
  emit(game, 'boom');
  if (e.type === 'crate') {
    const kind = game.rng() < 0.65 ? 'power' : 'shield';
    game.items.push({ x: e.x, y: e.y, r: 10, kind });
  }
}

function collect(game, item) {
  const p = game.player;
  if (item.kind === 'power') p.power = Math.min(3, p.power + 1);
  else p.shield = Math.min(2, p.shield + 1);
  game.score += 200;
  emit(game, 'item');
}

function fire(game, input, dt) {
  const p = game.player;
  game.shotCooldown -= dt;
  if (input.charging) {
    game.charge += dt;
    return;
  }
  if (game.charge > 0) {
    const wave = createWave(p.x, p.y, chargeLevel(game.charge));
    if (wave) {
      game.shots.push(wave);
      emit(game, 'wave');
    }
    game.charge = 0;
  }
  if (game.shotCooldown <= 0) {
    game.shots.push(...createVolley(p.x + 16, p.y, p.power));
    game.shotCooldown = CONFIG.shot.cooldown;
    emit(game, 'shot');
  }
}

function updateDroneRole(game, input, dt) {
  const { drone, player } = game;
  if (input.drone) toggleDrone(drone, player);
  updateDrone(drone, player, dt);
  if (drone.cooldown === 0 && player.dead === 0) {
    drone.cooldown = CONFIG.drone.fireCooldown;
    const dir = drone.mode === 'docked' ? drone.side : 1;
    for (const s of createVolley(drone.x, drone.y, 1)) game.shots.push({ ...s, vx: s.vx * dir });
  }
}

function resolveShots(game) {
  for (const s of game.shots) {
    for (const e of game.enemies) {
      if (s.gone || e.hp <= 0 || s.hits.has(e) || !circlesHit(s, e)) continue;
      s.hits.add(e);
      e.hp -= s.damage;
      if (e.hp <= 0) killEnemy(game, e);
      if (!s.pierce) s.gone = true;
    }
    const b = game.boss;
    if (!b || s.gone || s.hits.has(b)) continue;
    if (circlesHit(s, bossCore(b))) {
      s.hits.add(b);
      s.gone = true;
      b.hp -= s.damage;
      emit(game, 'hit');
    } else if (!s.pierce && circlesHit(s, b)) {
      s.gone = true; // casco blindado
    }
  }
}

function resolveDrone(game, dt) {
  const d = game.drone;
  game.bullets = game.bullets.filter((b) => !circlesHit(b, d));
  for (const e of game.enemies) {
    if (e.hp > 0 && circlesHit(e, d)) {
      e.hp -= CONFIG.drone.contactDps * dt;
      if (e.hp <= 0) killEnemy(game, e);
    }
  }
}

function resolvePlayer(game) {
  const p = game.player;
  if (p.dead > 0) return;
  for (const b of game.bullets) {
    if (circlesHit(p, b)) {
      b.gone = true;
      hurtPlayer(game);
    }
  }
  for (const e of game.enemies) {
    if (e.hp > 0 && circlesHit(p, e)) {
      e.hp = 0;
      killEnemy(game, e);
      hurtPlayer(game);
    }
  }
  if (game.boss && circlesHit(p, game.boss)) hurtPlayer(game);
  const { top, bottom } = terrainAt(game.stage, game.scroll + p.x);
  if (p.y - p.r < top || p.y + p.r > bottom) {
    hurtPlayer(game);
    p.y = Math.min(bottom - p.r - 6, Math.max(top + p.r + 6, p.y));
  }
  game.items = game.items.filter((i) => {
    if (!circlesHit(p, i)) return true;
    collect(game, i);
    return false;
  });
}

function updateBossRole(game, dt) {
  if (!game.boss && !game.bossDone && game.time >= STAGES[game.stage].length) {
    game.boss = createBoss(game.stage);
    emit(game, 'alarm');
  }
  if (!game.boss) return;
  const { bullets, minions } = updateBoss(game.boss, game.player, dt);
  game.bullets.push(...bullets);
  game.enemies.push(...minions);
}

function checkProgress(game, dt) {
  const b = game.boss;
  if (b && b.hp <= 0) {
    game.score += 5000;
    for (let i = 0; i < 6; i++) blast(game, b.x + (i % 3) * 30 - 30, b.y + (i % 2) * 40 - 20, 45);
    game.boss = null;
    game.bossDone = true;
    game.bullets = [];
    game.clearTimer = 2.5;
    emit(game, 'bossdown');
  }
  if (game.player.lives <= 0 && game.player.dead === 0) {
    game.status = 'gameover';
  } else if (game.bossDone && game.player.lives > 0) {
    game.clearTimer -= dt;
    if (game.clearTimer > 0) return;
    if (game.stage + 1 < STAGES.length) startStage(game, game.stage + 1);
    else game.status = 'victory';
  }
}

export function updateGame(game, input, dt) {
  if (game.status !== 'playing') return;
  game.time += dt;
  game.scroll += SCROLL * dt;
  game.banner = Math.max(0, game.banner - dt);

  const p = game.player;
  tickPlayer(p, dt);
  if (p.dead === 0 && p.lives > 0) {
    movePlayer(p, input, dt);
    fire(game, input, dt);
  }
  updateDroneRole(game, input, dt);

  const { difficulty } = STAGES[game.stage];
  game.enemies.push(...spawnDue(game.script, game.time));
  for (const e of game.enemies) {
    game.bullets.push(...updateEnemy(e, p, dt, difficulty));
    if (e.type === 'turret' || e.type === 'crate') {
      const { top, bottom } = terrainAt(game.stage, game.scroll + e.x);
      e.y = Math.min(bottom - e.r, Math.max(top + e.r, e.y));
    }
  }
  updateBossRole(game, dt);

  game.shots = moveProjectiles(game.shots, dt);
  game.bullets = moveProjectiles(game.bullets, dt);
  for (const i of game.items) i.x -= SCROLL * dt;

  resolveShots(game);
  resolveDrone(game, dt);
  resolvePlayer(game);

  for (const x of game.blasts) x.age += dt;
  game.blasts = game.blasts.filter((x) => x.age < 0.45);
  game.enemies = game.enemies.filter((e) => e.hp > 0 && e.x > -40);
  game.shots = game.shots.filter((s) => !s.gone);
  game.bullets = game.bullets.filter((b) => !b.gone);
  game.items = game.items.filter((i) => i.x > -20);
  checkProgress(game, dt);
}
