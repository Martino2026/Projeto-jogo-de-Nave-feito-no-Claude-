/** Encaixa o mundo lógico na área disponível mantendo a proporção. */
export function fitViewport(areaW, areaH, worldW, worldH) {
  const scale = Math.min(areaW / worldW, areaH / worldH);
  return { scale, width: worldW * scale, height: worldH * scale };
}

export function toWorld(clientX, clientY, rect, worldW, worldH) {
  return {
    x: ((clientX - rect.left) / rect.width) * worldW,
    y: ((clientY - rect.top) / rect.height) * worldH,
  };
}
