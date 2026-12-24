// Las reglas de la excursión, sin Three.js ni página: qué hay que encontrar, cuánto falta y hacia dónde lleva el olfato.
export const CLAVE = 'excursion-drako';
export const CORRAL = { x: 46, z: 88, radio: 7 };
export const HUESOS = [[-22, 92], [50, 34], [-52, 52], [66, -8], [-34, -22], [24, -36]];
// Todas a este lado del río: las ovejas no nadan
export const OVEJAS = [[74, 58], [20, 14], [40, 4]];
// Un animal por ficha: lo que cuenta el narrador al verlo
export const ALBUM = {
  conejo: { n: 'Conejo', e: '🐰', t: 'Los conejos golpean el suelo con las patas para avisar del peligro.' },
  ardilla: { n: 'Ardilla', e: '🐿️', t: 'Las ardillas entierran comida para el invierno, ¡igual que Drako sus huesos!' },
  cierva: { n: 'Cierva', e: '🦌', t: 'Las ciervas oyen muy bien: por eso mueven tanto las orejas.' },
  zorro: { n: 'Zorro', e: '🦊', t: 'El zorro es familia de los perros. ¡Es como un primo de Drako!' },
  nutria: { n: 'Nutria', e: '🦦', t: 'Las nutrias duermen agarradas de la mano para no separarse en el agua.' },
  caballo: { n: 'Caballo', e: '🐴', t: 'Los caballos pueden dormir de pie.' }
};
const ESPECIES = Object.keys(ALBUM);
const dist = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const indices = (v, n) => [...new Set(Array.isArray(v) ? v : [])].filter(i => Number.isInteger(i) && i >= 0 && i < n);

export function leerPartida(texto) {
  let d = null; try { d = JSON.parse(texto || 'null'); } catch (e) { /* guardado roto: se empieza de nuevo */ }
  d = d && typeof d === 'object' ? d : {};
  return { huesos: indices(d.huesos, HUESOS.length), ovejas: indices(d.ovejas, OVEJAS.length), album: ESPECIES.filter(k => Array.isArray(d.album) && d.album.includes(k)), fin: d.fin === true };
}
export const completa = p => p.huesos.length === HUESOS.length && p.ovejas.length === OVEJAS.length && p.album.length === ESPECIES.length;

// Lo más cercano que falta. sigue: las ovejas que ya vienen detrás (entonces el rastro lleva al corral); animales: { especie: { x, z } }
export function olfato(p, pos, { sigue = [], ovejas = OVEJAS.map(([x, z]) => ({ x, z })), animales = {} } = {}) {
  if (sigue.some(i => !p.ovejas.includes(i))) return { tipo: 'corral', x: CORRAL.x, z: CORRAL.z };
  const l = [];
  HUESOS.forEach(([x, z], i) => { if (!p.huesos.includes(i)) l.push({ tipo: 'hueso', i, x, z }); });
  ovejas.forEach((o, i) => { if (!p.ovejas.includes(i)) l.push({ tipo: 'oveja', i, x: o.x, z: o.z }); });
  for (const k of ESPECIES) if (!p.album.includes(k) && animales[k]) l.push({ tipo: 'animal', especie: k, x: animales[k].x, z: animales[k].z });
  return l.sort((a, b) => dist(pos, a.x, a.z) - dist(pos, b.x, b.z))[0] || null;
}

// Huellas del rastro: de la nariz hacia el objetivo, haciendo una ese suave, sin pasarse de `largo` metros
export function huellas(pos, meta, { largo = 26, paso = 1.5 } = {}) {
  const d = dist(pos, meta.x, meta.z), hasta = Math.min(d, largo), res = [];
  if (d < 1) return res;
  const dx = (meta.x - pos.x) / d, dz = (meta.z - pos.z) / d;
  for (let s = 1.6; s <= hasta; s += paso) {
    const lado = Math.sin(s * 0.34) * 1.1 * Math.min(1, (d - s) / 5) + (res.length % 2 ? 0.16 : -0.16);
    res.push({ x: pos.x + dx * s - dz * lado, z: pos.z + dz * s + dx * lado, rumbo: Math.atan2(dx, dz) });
  }
  return res;
}

// Lo que asusta Drako: despacio se deja ver; corriendo o ladrando se oye desde lejos
export const susto = (vel, ladra) => (ladra ? 1.3 : vel > 4.4 ? 1.05 : vel > 0.3 ? 0.5 : 0.3);
