/** Efeitos sonoros sintetizados com Web Audio (sem arquivos). */
const SOUNDS = {
  shot: [880, 440, 0.05, 'square', 0.025],
  wave: [200, 1200, 0.35, 'sawtooth', 0.12],
  boom: [160, 40, 0.22, 'sawtooth', 0.1],
  hit: [300, 180, 0.06, 'square', 0.06],
  item: [500, 1300, 0.18, 'triangle', 0.12],
  death: [400, 30, 0.7, 'sawtooth', 0.16],
  alarm: [220, 660, 0.8, 'square', 0.08],
  bossdown: [600, 30, 1.2, 'sawtooth', 0.18],
};

export function createAudio() {
  let ctx = null;
  return {
    /** Precisa ser chamado a partir de um toque (exigência do iOS). */
    unlock() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx ??= new Audio();
      if (ctx.state !== 'running') ctx.resume();
    },
    play(name) {
      const sound = SOUNDS[name];
      if (!ctx || !sound) return;
      const [from, to, duration, type, volume] = sound;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + duration);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration);
    },
  };
}
