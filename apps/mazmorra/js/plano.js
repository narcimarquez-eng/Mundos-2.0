// Plano de lo descubierto, centrado en el jugador: solo el piso en el que está.
const M = 3.4; // píxeles por metro
const guardadas = new WeakMap();
function celdas(maz, e) { // celdas de 1 m de un pasillo
  let t = guardadas.get(maz); if (!t) { t = new Map(); guardadas.set(maz, t); const { W, pisos } = maz.rej; for (const P of pisos) P.esp.forEach((id, k) => { if (id >= 0 && maz.plano.espacios[id].tipo === 'pasillo') (t.get(id) || t.set(id, []).get(id)).push([k % W, Math.floor(k / W)]); }); }
  return t.get(e.id) || [];
}
export function dibujarPlano(cv, maz, pos, rumbo) {
  const g = cv.getContext('2d'), w = cv.width, yo = maz.alLocal(pos), aqui = maz.plano.espacios[maz.salaJugador]; g.clearRect(0, 0, w, w); if (!aqui) return;
  const x = v => (v - yo.x) * M + w / 2, z = v => (v - yo.z) * M + w / 2, enPiso = e => e.piso === aqui.piso || (e.bajada && e.piso + 1 === aqui.piso);
  for (const e of maz.plano.espacios) {
    if (!enPiso(e) || !maz.descubiertas.has(e.id)) continue;
    g.fillStyle = e === aqui ? '#d8b56a' : e.bajada ? '#6f8fb8' : e.tipo === 'sala' ? '#8a7f6c' : '#5c564c';
    if (e.tipo === 'pasillo') for (const [cx, cz] of celdas(maz, e)) g.fillRect(x(cx), z(cz), M + 0.5, M + 0.5);
    else for (const r of e.rects) g.fillRect(x(r[0]), z(r[1]), (r[2] - r[0]) * M, (r[3] - r[1]) * M);
  }
  for (const p of maz.rej.puertas) if (p.lados.some(i => maz.descubiertas.has(i) && enPiso(maz.plano.espacios[i])) && Math.abs(p.y - yo.y) < 6) { g.fillStyle = p.tipo === 'reja' && !p.abierta ? '#ff6a5a' : '#f2e6c8'; g.fillRect(x(p.x) - 3, z(p.z) - 3, 6, 6); }
  g.save(); g.translate(w / 2, w / 2); g.rotate(-rumbo + Math.PI); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(-7, 8); g.fill(); g.restore();
}
