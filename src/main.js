/** Integração: liga DOM, entrada, regras, desenho e som. */
import { CONFIG } from './config.js';
import { createGame, updateGame } from './game.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { createAudio } from './audio.js';
import { loadBest, saveBest } from './storage.js';
import { fitViewport, toWorld } from './viewport.js';

const stageEl = document.getElementById('stage');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
const audio = createAudio();
const portrait = window.matchMedia('(orientation: portrait)');

let storage = null;
try { storage = window.localStorage; } catch { /* armazenamento bloqueado */ }

let game = createGame(Date.now());
let screen = 'menu';
let best = loadBest(storage);
let endedAt = 0;

function resize() {
  const fit = fitViewport(stageEl.clientWidth, stageEl.clientHeight, CONFIG.width, CONFIG.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.style.width = `${fit.width}px`;
  canvas.style.height = `${fit.height}px`;
  canvas.width = Math.round(fit.width * dpr);
  canvas.height = Math.round(fit.height * dpr);
  ctx.setTransform(canvas.width / CONFIG.width, 0, 0, canvas.height / CONFIG.height, 0, 0);
}

function pause() {
  if (screen === 'playing' && game.status === 'playing') screen = 'paused';
  input.reset();
}

async function goFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
    await window.screen.orientation?.lock?.('landscape');
  } catch { /* iOS não permite: o aviso de "gire o celular" cobre o caso */ }
}

/** Trata toques em telas de menu, pausa e fim. Retorna true se consumiu o toque. */
function advanceScreen() {
  audio.unlock();
  if (screen === 'menu') {
    goFullscreen();
    screen = 'playing';
  } else if (screen === 'paused') {
    screen = 'playing';
  } else if (game.status !== 'playing') {
    if (performance.now() - endedAt < 900) return true;
    game = createGame(Date.now());
  } else return false;
  input.reset();
  return true;
}

const point = (e) => toWorld(e.clientX, e.clientY, canvas.getBoundingClientRect(), CONFIG.width, CONFIG.height);

stageEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (advanceScreen()) return;
  stageEl.setPointerCapture(e.pointerId);
  const { x, y } = point(e);
  input.pointerDown(e.pointerId, x, y);
});
stageEl.addEventListener('pointermove', (e) => {
  const { x, y } = point(e);
  input.pointerMove(e.pointerId, x, y);
});
for (const type of ['pointerup', 'pointercancel']) {
  stageEl.addEventListener(type, (e) => input.pointerUp(e.pointerId));
}
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!e.repeat && (e.code === 'Enter' || e.code === 'Space') && advanceScreen()) return;
  if (screen === 'paused' && (e.code === 'KeyP' || e.code === 'Escape')) { screen = 'playing'; return; }
  input.keyDown(e.code);
});
window.addEventListener('keyup', (e) => input.keyUp(e.code));
window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => document.hidden && pause());
portrait.addEventListener('change', () => portrait.matches && pause());

function step() {
  if (screen !== 'playing' || game.status !== 'playing') return;
  const state = input.read();
  if (state.pause) { pause(); return; }
  updateGame(game, state, CONFIG.step);
  for (const name of game.events.splice(0)) audio.play(name);
  if (game.status !== 'playing') {
    endedAt = performance.now();
    best = Math.max(best, game.score);
    saveBest(storage, best);
  }
}

let last = performance.now();
let pending = 0;
function frame(now) {
  pending += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (pending >= CONFIG.step) {
    if (!portrait.matches) step();
    pending -= CONFIG.step;
  }
  render(ctx, game, screen, best);
  requestAnimationFrame(frame);
}

resize();
requestAnimationFrame(frame);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('Sem modo offline:', err));
}
