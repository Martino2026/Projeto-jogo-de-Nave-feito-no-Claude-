import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fitViewport, toWorld } from '../src/viewport.js';
import { loadBest, saveBest } from '../src/storage.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('viewport: mantém proporção e converte toques', () => {
  assert.equal(fitViewport(844, 390, 720, 360).height, 390);
  assert.deepEqual(toWorld(400, 200, { left: 0, top: 0, width: 800, height: 400 }, 720, 360), { x: 360, y: 180 });
});

test('recorde: persiste e tolera armazenamento indisponível', () => {
  const data = new Map();
  const store = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
  saveBest(store, 1234);
  assert.equal(loadBest(store), 1234);
  assert.equal(loadBest(null), 0);
  assert.doesNotThrow(() => saveBest(null, 1));
});

test('PWA: tudo que o jogo usa está no cache offline', () => {
  const sw = read('sw.js');
  const cached = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]);
  cached.forEach((f) => assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f));
  readdirSync(new URL('../src', import.meta.url)).forEach((f) => assert.ok(cached.includes(`src/${f}`), f));
});

test('PWA: manifest em paisagem e ícones existentes', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.orientation, 'landscape');
  m.icons.forEach((i) => assert.ok(existsSync(new URL(`../${i.src}`, import.meta.url)), i.src));
});
