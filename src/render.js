/** Desenho no canvas. Toda a arte é vetorial, sem arquivos de imagem. */
import { CONFIG } from './config.js';
import { STAGES, terrainAt } from './level.js';
import { bossCore } from './boss.js';
import { BUTTONS } from './input.js';
import { chargeLevel } from './weapons.js';
import { createRng } from './math.js';

const { width: W, height: H } = CONFIG;
const rng = createRng(99);
const STARS = Array.from({ length: 90 }, () => ({ x: rng() * W, y: rng() * H, z: 0.2 + rng() * 0.8 }));

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, x, y, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([px, py], i) => (i ? ctx.lineTo(x + px, y + py) : ctx.moveTo(x + px, y + py)));
  ctx.closePath();
  ctx.fill();
}

function text(ctx, str, x, y, size = 14, align = 'left', color = '#e8f0ff') {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function background(ctx, game) {
  ctx.fillStyle = STAGES[game.stage].sky;
  ctx.fillRect(0, 0, W, H);
  for (const s of STARS) {
    const x = (((s.x - game.scroll * s.z * 1.5) % W) + W) % W;
    ctx.fillStyle = `rgba(200,220,255,${s.z})`;
    ctx.fillRect(x, s.y, s.z * 2.5, s.z * 1.5);
  }
}

function terrain(ctx, game) {
  if (!STAGES[game.stage].relief) return;
  for (const edge of ['top', 'bottom']) {
    const base = edge === 'top' ? 0 : H;
    ctx.fillStyle = STAGES[game.stage].rock;
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, terrainAt(game.stage, game.scroll + x)[edge]);
    ctx.lineTo(W + 12, base);
    ctx.fill();
  }
}

function ship(ctx, p, time) {
  if (p.dead > 0 || p.lives <= 0) return;
  if (p.invulnerable > 0 && Math.floor(time * 12) % 2) return;
  const t = p.tilt * 3;
  poly(ctx, p.x, p.y, [[-16, -2], [-26 - Math.random() * 8, 0], [-16, 2]], '#ffb14a');
  poly(ctx, p.x, p.y, [[22, 0], [2, -7 + t], [-14, -11 + t], [-10, 0], [-14, 11 + t], [2, 7 + t]], '#dfe8f5');
  poly(ctx, p.x, p.y, [[10, -1], [-2, -5], [-6, -1]], '#36d3ff');
  poly(ctx, p.x, p.y, [[-2, 4], [-14, 11 + t], [-12, 3]], '#e0455a');
  if (p.shield) {
    ctx.strokeStyle = p.shield > 1 ? '#7dffb0' : '#4ad9ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drone(ctx, d, time) {
  circle(ctx, d.x, d.y, d.r, '#1d6f63');
  circle(ctx, d.x, d.y, 4 + Math.sin(time * 8), '#8dffe4');
  for (let i = 0; i < 3; i++) {
    const a = time * 5 + (i * Math.PI * 2) / 3;
    circle(ctx, d.x + Math.cos(a) * d.r, d.y + Math.sin(a) * d.r, 2.5, '#e8fff9');
  }
}

const ENEMY_ART = {
  dart: (ctx, e) => poly(ctx, e.x, e.y, [[-13, 0], [10, -9], [4, 0], [10, 9]], '#ff5d73'),
  wave: (ctx, e) => { circle(ctx, e.x, e.y, 11, '#c86bff'); circle(ctx, e.x - 4, e.y, 4, '#fff0a8'); },
  turret: (ctx, e) => {
    poly(ctx, e.x, e.y, [[-13, -7], [-5, -13], [13, -13], [13, 13], [-5, 13], [-13, 7]], '#8f9bb3');
    circle(ctx, e.x - 6, e.y, 4, '#ff4747');
  },
  hunter: (ctx, e) => {
    poly(ctx, e.x, e.y, [[-14, 0], [0, -12], [14, -6], [6, 0], [14, 6], [0, 12]], '#ffa53d');
    circle(ctx, e.x - 3, e.y, 3, '#300');
  },
  crate: (ctx, e) => {
    poly(ctx, e.x, e.y, [[0, -12], [12, 0], [0, 12], [-12, 0]], '#46e08a');
    text(ctx, '?', e.x, e.y + 1, 13, 'center', '#063');
  },
};

function boss(ctx, b) {
  const hull = ['#59648c', '#8c5a32', '#6d3a82'][b.stage];
  poly(ctx, b.x, b.y, [[-46, -16], [-14, -46], [34, -36], [52, 0], [34, 36], [-14, 46], [-46, 16], [-22, 0]], hull);
  for (const s of [-1, 1]) circle(ctx, b.x + 14, b.y + s * 22, 8, '#222a3d');
  const c = bossCore(b);
  circle(ctx, c.x, c.y, c.r, '#ff3d55');
  circle(ctx, c.x, c.y, 7 + Math.sin(b.age * 6) * 3, '#ffe08a');
  ctx.fillStyle = '#400';
  ctx.fillRect(W / 2 - 120, H - 14, 240, 6);
  ctx.fillStyle = '#ff4d5e';
  ctx.fillRect(W / 2 - 120, H - 14, 240 * Math.max(0, b.hp / b.maxHp), 6);
}

function hud(ctx, game, best) {
  const p = game.player;
  text(ctx, `PONTOS ${game.score}`, 12, 18);
  text(ctx, `RECORDE ${Math.max(best, game.score)}`, 150, 18, 12, 'left', '#9fb0d0');
  text(ctx, `VIDAS ${Math.max(0, p.lives)}  FORÇA ${p.power}`, 300, 18, 12);
  text(ctx, `FASE ${game.stage + 1}`, 450, 18, 12);
}

function button(ctx, b, label, ring = 0) {
  ctx.globalAlpha = 0.25;
  circle(ctx, b.x, b.y, b.r, '#24345c');
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = '#8fb6ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.stroke();
  if (ring) {
    ctx.strokeStyle = ring >= 1 ? '#fff27a' : '#36d3ff';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r - 5, -Math.PI / 2, -Math.PI / 2 + ring * Math.PI * 2);
    ctx.stroke();
  }
  text(ctx, label, b.x, b.y, 12, 'center');
  ctx.globalAlpha = 1;
}

function world(ctx, game) {
  const time = game.time;
  background(ctx, game);
  terrain(ctx, game);
  for (const i of game.items) {
    circle(ctx, i.x, i.y, i.r, i.kind === 'power' ? '#ffd23f' : '#4ad9ff');
    text(ctx, i.kind === 'power' ? 'F' : 'E', i.x, i.y + 1, 12, 'center', '#123');
  }
  for (const s of game.shots) {
    if (s.pierce) {
      circle(ctx, s.x, s.y, s.r, 'rgba(80,190,255,0.65)');
      circle(ctx, s.x + s.r * 0.25, s.y, s.r * 0.55, '#f0fbff');
    } else {
      ctx.fillStyle = '#fff27a';
      ctx.fillRect(s.x - 8, s.y - 2, 14, 4);
    }
  }
  for (const e of game.enemies) ENEMY_ART[e.type](ctx, e);
  if (game.boss) boss(ctx, game.boss);
  for (const b of game.bullets) {
    circle(ctx, b.x, b.y, b.r + 1, '#ff6a3d');
    circle(ctx, b.x, b.y, 2, '#fff');
  }
  ship(ctx, game.player, time);
  drone(ctx, game.drone, time);
  for (const x of game.blasts) {
    const k = x.age / 0.45;
    ctx.globalAlpha = 1 - k;
    circle(ctx, x.x, x.y, x.size * (0.4 + k), '#ff9b3d');
    circle(ctx, x.x, x.y, x.size * 0.5 * (1 - k), '#fff3c4');
    ctx.globalAlpha = 1;
  }
}

function overlay(ctx, title, lines) {
  ctx.fillStyle = 'rgba(3,6,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, title, W / 2, H / 2 - 52, 34, 'center', '#fff27a');
  lines.forEach((l, i) => text(ctx, l, W / 2, H / 2 + i * 26, 15, 'center'));
}

/** screen: 'menu' | 'paused' | 'playing' */
export function render(ctx, game, screen, best) {
  world(ctx, game);
  if (screen === 'menu') {
    overlay(ctx, 'VANGUARDA ESTELAR', [
      'Arraste o dedo para pilotar. O tiro é automático.',
      'Segure CARGA e solte para a onda. DRONE lança ou recolhe o escudo.',
      'Toque para começar',
      `Recorde: ${best}`,
    ]);
    return;
  }
  hud(ctx, game, best);
  button(ctx, BUTTONS.charge, 'CARGA', game.charge ? chargeLevel(game.charge) : 0);
  button(ctx, BUTTONS.drone, 'DRONE');
  button(ctx, BUTTONS.pause, 'II');
  if (game.banner > 0 && game.status === 'playing') {
    text(ctx, `FASE ${game.stage + 1}: ${STAGES[game.stage].name}`, W / 2, H / 2 - 60, 20, 'center');
  }
  if (screen === 'paused') overlay(ctx, 'PAUSA', ['Toque para continuar']);
  if (game.status === 'gameover') overlay(ctx, 'FIM DE JOGO', [`Pontos: ${game.score}`, 'Toque para jogar de novo']);
  if (game.status === 'victory') overlay(ctx, 'VITÓRIA!', [`Pontos: ${game.score}`, 'Toque para jogar de novo']);
}
