import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { clamp, circlesHit, createRng } from '../src/math.js';
import { createInput, BUTTONS } from '../src/input.js';
import { createPlayer, movePlayer, damagePlayer, tickPlayer } from '../src/player.js';
import { createVolley, createWave, chargeLevel, moveProjectiles } from '../src/weapons.js';
import { createDrone, toggleDrone, updateDrone } from '../src/drone.js';
import { createEnemy, updateEnemy } from '../src/enemies.js';
import { STAGES, buildScript, spawnDue, terrainAt } from '../src/level.js';
import { createBoss, updateBoss } from '../src/boss.js';

const idle = { axisX: 0, axisY: 0, dragX: 0, dragY: 0 };

test('math: clamp, colisão e RNG determinístico', () => {
  assert.equal(clamp(10, 0, 5), 5);
  assert.ok(circlesHit({ x: 0, y: 0, r: 5 }, { x: 9, y: 0, r: 5 }));
  assert.ok(!circlesHit({ x: 0, y: 0, r: 5 }, { x: 11, y: 0, r: 5 }));
  assert.equal(createRng(7)(), createRng(7)());
});

test('input: arrasto move, botões não movem e disparo único é consumido', () => {
  const input = createInput();
  input.pointerDown(1, 100, 100);
  input.pointerMove(1, 110, 100);
  input.pointerDown(2, BUTTONS.charge.x, BUTTONS.charge.y);
  input.pointerDown(3, BUTTONS.drone.x, BUTTONS.drone.y);
  const a = input.read();
  assert.ok(a.dragX > 10 && a.charging && a.drone);
  input.pointerUp(2);
  const b = input.read();
  assert.ok(b.dragX === 0 && !b.charging && !b.drone);
});

test('player: limites de tela, escudo, vida e renascimento', () => {
  const p = createPlayer();
  movePlayer(p, { ...idle, dragX: -999, dragY: 999 }, CONFIG.step);
  assert.deepEqual([p.x, p.y], [18, CONFIG.height - 14]);
  assert.equal(damagePlayer(p), false, 'invulnerável no início');
  p.invulnerable = 0;
  p.shield = 1;
  assert.equal(damagePlayer(p), false);
  p.invulnerable = 0;
  assert.equal(damagePlayer(p), true);
  assert.equal(p.lives, 2);
  tickPlayer(p, 5);
  assert.ok(p.dead === 0 && p.invulnerable > 0);
});

test('armas: níveis de tiro, onda carregada e descarte fora da tela', () => {
  assert.deepEqual([1, 2, 3].map((n) => createVolley(0, 0, n).length), [1, 2, 4]);
  assert.equal(createWave(0, 0, chargeLevel(0.05)), null);
  assert.equal(createWave(0, 0, chargeLevel(9)).damage, CONFIG.charge.maxDamage);
  assert.equal(moveProjectiles([{ x: CONFIG.width, y: 10, vx: 999, vy: 0 }], 1).length, 0);
});

test('drone: acopla, lança e retorna', () => {
  const p = createPlayer();
  const d = createDrone();
  const run = () => { for (let i = 0; i < 180; i++) updateDrone(d, p, CONFIG.step); };
  run();
  assert.equal(d.mode, 'docked');
  toggleDrone(d, p);
  run();
  assert.equal(d.mode, 'launched');
  assert.ok(Math.abs(d.x - p.x) > 100);
  toggleDrone(d, p);
  run();
  assert.equal(d.mode, 'docked');
});

test('inimigos: avançam e atiradores miram na nave', () => {
  const p = createPlayer();
  const e = createEnemy('turret', 600, 100);
  const bullets = [];
  for (let i = 0; i < 120; i++) bullets.push(...updateEnemy(e, p, CONFIG.step));
  assert.ok(e.x < 600);
  assert.ok(bullets.length >= 1 && bullets[0].vx < 0);
  assert.throws(() => createEnemy('xyz', 0, 0));
});

test('fase: roteiro ordenado, surgimento por tempo e terreno transitável', () => {
  STAGES.forEach((_, i) => {
    const script = buildScript(i, createRng(1));
    assert.ok(script.every((ev, k) => k === 0 || ev.time >= script[k - 1].time));
    assert.ok(script.some((ev) => ev.type === 'crate'));
    for (let x = 0; x < 6000; x += 13) {
      const t = terrainAt(i, x);
      assert.ok(t.bottom - t.top > 240);
    }
  });
  const script = buildScript(0, createRng(1));
  const total = script.length;
  const spawned = spawnDue(script, 5);
  assert.equal(spawned.length + script.length, total);
});

test('chefe: entra em cena antes de atirar', () => {
  const b = createBoss(0);
  const p = createPlayer();
  assert.equal(updateBoss(b, p, CONFIG.step).bullets.length, 0);
  let shots = 0;
  for (let i = 0; i < 600; i++) shots += updateBoss(b, p, CONFIG.step).bullets.length;
  assert.ok(shots > 0);
});
