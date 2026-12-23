const KEY = 'vanguarda-recorde';

export function loadBest(store) {
  try { return Number(store.getItem(KEY)) || 0; } catch { return 0; }
}

export function saveBest(store, value) {
  try { store.setItem(KEY, String(value)); } catch { /* modo privado */ }
}
