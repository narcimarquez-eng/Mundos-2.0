// Enemigos al rojo (bestiario.js, `rojo`): recién salidos de la fragua, pegarles de cerca quema y casi no les hace nada. Al soltar su
// habilidad se quedan sin fuego unos segundos, y el agua de una cuba los enfría más tiempo (volcan-escena.js): fríos, se parten.
import { Color } from 'three';

export const ROJO = { duro: 0.35, fragil: 1.7, quema: 6, cada: 0.7 }; // lo que les llega al rojo y en frío; lo que quema tocarlos, como mucho cada tantos s
const OSCURO = new Color('#3a3634');

// Copia propia de sus materiales, para apagarlos uno a uno
export function templar(e) {
  e.tibio = 0; e.mats = []; const hechos = new Map();
  e.modelo.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.color) return; let m = hechos.get(o.material); if (!m) { m = o.material.clone(); hechos.set(o.material, m); e.mats.push({ m, color: m.color.clone(), luz: m.emissiveIntensity }); } o.material = m; });
}
export const frio = e => e.tibio > 0;
export function enfriarRojo(G, e, s) {
  if (e.muerto || !(s > (e.tibio || 0))) return; const antes = e.tibio > 0; e.tibio = s;
  if (antes) return; G.vfx.emitir(e.pos.x, e.pos.y + e.modelo.userData.altura * 0.6, e.pos.z, { n: 26, color: '#dfe8ee', vel: 1.6, subida: 2.6, vida: 1.3, tam: 0.7, dispersion: e.radio }); if (G.al.rojo) G.al.rojo(e, 'frio');
}
export function llevarRojo(G, e, dt) {
  if (e.tibio > 0) e.tibio -= dt; if (e.tQuema > 0) e.tQuema -= dt;
  const k = e.tibio > 0 ? 1 : 0; e.apagado = (e.apagado || 0) + (k - (e.apagado || 0)) * Math.min(1, dt * (k ? 7 : 1.6));
  if (Math.abs(e.apagado - (e._apagado ?? -1)) > 0.02) { e._apagado = e.apagado; for (const q of e.mats) { q.m.color.copy(q.color).lerp(OSCURO, e.apagado * 0.72); q.m.emissiveIntensity = q.luz * (1 - e.apagado * 0.94) * (e.apagado < 0.1 ? 1.25 : 1); } }
  if (!k && Math.random() < dt * 7) G.vfx.emitir(e.pos.x, e.pos.y + e.modelo.userData.altura * 0.6, e.pos.z, { color: '#ff7a2a', vel: 0.7, subida: 2, vida: 0.8, tam: 0.2, dispersion: e.radio });
}
export function filtroRojo(G, e, dano, fuente) {
  if (fuente === 'quema') return 0; // el fuego no le hace nada
  if (e.tibio > 0) return dano * ROJO.fragil;
  if (fuente === 'espada' && !(e.tQuema > 0)) { e.tQuema = ROJO.cada; if (G.al.rojo) G.al.rojo(e, 'quema'); }
  return dano * ROJO.duro;
}
