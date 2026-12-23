import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createGame, updateGame } from '../src/game.js';
import { createEnemy } from '../src/enemies.js';
import { createBoss, bossCore } from '../src/boss.js';
import { STAGES } from '../src/level.js';

const idle = { axisX: 0, axisY: 0, dragX: 0, dragY: 0, charging: false, drone: false };
const run = (g, seconds, input = idle) => {
  for (let i = 0; i < seconds / CONFIG.step; i++) updateGame(g, input, CONFIG.step);
};

test('integração: tiro destrói inimigo e soma pontos', () => {
  const g = createGame();
  g.script = [];
  g.enemies.push(createEnemy('dart', 300, g.player.y));
  run(g, 1);
  assert.equal(g.enemies.length, 0);
  assert.ok(g.score >= 100);
});

test('integração: onda carregada é liberada ao soltar o botão', () => {
  const g = createGame();
  g.script = [];
  run(g, 1.5, { ...idle, charging: true });
  updateGame(g, idle, CONFIG.step);
  assert.ok(g.shots.some((s) => s.pierce));
});

test('integração: perder todas as vidas encerra a partida', () => {
  const g = createGame();
  g.script = [];
  for (let life = 0; life < CONFIG.player.lives; life++) {
    g.player.invulnerable = 0;
    g.bullets.push({ x: g.player.x, y: g.player.y, r: 4, vx: 0, vy: 0 });
    run(g, 1.4);
  }
  assert.equal(g.status, 'gameover');
});

test('integração: derrotar os três chefes leva à vitória', () => {
  const g = createGame();
  for (let stage = 0; stage < STAGES.length; stage++) {
    assert.equal(g.stage, stage);
    g.script = [];
    g.boss = createBoss(stage);
    g.boss.x = 600;
    g.boss.hp = 1;
    const c = bossCore(g.boss);
    g.shots.push({ x: c.x, y: c.y, r: 4, vx: 0, vy: 0, damage: 5, pierce: false, hits: new Set() });
    g.player.invulnerable = 99;
    run(g, 3);
  }
  assert.equal(g.status, 'victory');
});

test('estabilidade: 5 minutos de jogo automático sem estado inválido', () => {
  const g = createGame(42);
  for (let i = 0; i < 18000 && g.status === 'playing'; i++) {
    g.player.invulnerable = 1;
    const y = g.boss ? bossCore(g.boss).y : 180 + Math.sin(i / 90) * 100;
    updateGame(g, { ...idle, dragY: Math.sign(y - g.player.y) * 3, charging: i % 100 < 75, drone: i % 700 === 0 }, CONFIG.step);
    assert.ok(Number.isFinite(g.player.x + g.player.y + g.score));
    assert.ok(g.shots.length < 200 && g.bullets.length < 200);
  }
  assert.ok(g.stage > 0, 'o piloto automático deve passar da primeira fase');
});
