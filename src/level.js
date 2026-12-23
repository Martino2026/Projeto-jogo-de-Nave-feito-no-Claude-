import { CONFIG } from './config.js';
import { createEnemy } from './enemies.js';

export const STAGES = Object.freeze([
  { name: 'Cinturão de Destroços', length: 45, difficulty: 1,    relief: 0,  sky: '#050a1f', rock: '#3a4670' },
  { name: 'Cavernas de Âmbar',     length: 55, difficulty: 1.15, relief: 34, sky: '#160b05', rock: '#8a5320' },
  { name: 'Núcleo da Colmeia',     length: 60, difficulty: 1.3,  relief: 44, sky: '#0d0517', rock: '#5b2a75' },
]);

/** Monta o roteiro de ondas de uma fase, ordenado por tempo. */
export function buildScript(stageIndex, rng) {
  const stage = STAGES[stageIndex];
  const events = [];
  const margin = 40 + stage.relief * 2;
  const lane = () => margin + rng() * (CONFIG.height - margin * 2);
  const patterns = ['dart', 'wave', 'turret', 'hunter'];
  let wave = 0;
  for (let time = 2; time < stage.length - 3; time += 3.2 / stage.difficulty) {
    const type = patterns[Math.floor(rng() * Math.min(patterns.length, 2 + stageIndex + Math.floor(wave / 4)))];
    const count = type === 'dart' || type === 'wave' ? 4 : 1 + (stageIndex > 1 ? 1 : 0);
    const y = lane();
    for (let i = 0; i < count; i++) {
      events.push({ time: time + i * 0.35, type, y: type === 'turret' || type === 'hunter' ? lane() : y });
    }
    if (wave % 4 === 1) events.push({ time: time + 1.6, type: 'crate', y: lane() });
    wave++;
  }
  return events.sort((a, b) => a.time - b.time);
}

/** Retira do roteiro os eventos vencidos e cria os inimigos correspondentes. */
export function spawnDue(script, time) {
  const spawned = [];
  while (script.length && script[0].time <= time) {
    const ev = script.shift();
    spawned.push(createEnemy(ev.type, CONFIG.width + 30, ev.y));
  }
  return spawned;
}

/** Altura do teto e do chão na coluna x do mundo rolante. */
export function terrainAt(stageIndex, worldX) {
  const { relief } = STAGES[stageIndex];
  if (!relief) return { top: 0, bottom: CONFIG.height };
  const n = (p) => (Math.sin(worldX / p) + Math.sin(worldX / (p * 0.43) + 2)) / 4 + 0.5;
  return { top: relief * n(97), bottom: CONFIG.height - relief * n(131) };
}
