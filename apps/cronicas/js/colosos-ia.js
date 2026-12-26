// Cómo pelean los colosos (colosos.js): duermen medio enterrados, avisan siempre en el suelo y tiran a dar. De pie son duros; con golpes
// seguidos se les llena la rodilla, caen y entonces sí se les hace daño. G: GestorEnemigos (enemigos.js). La llama iaBestia (bestias-ia.js).
import * as THREE from 'three';
import { RODILLA, golpeColoso, ataqueColoso } from './colosos.js';
import { traerArma } from './arsenal-escena.js';

const pasar = (e, s) => { e.estado = s; e.tEstado = 0; };
const clip = (e, n, o) => { const an = e.modelo.userData.anim; return an && an.reproducir(n, o); };
const alto = e => e.modelo.userData.altura;
const HONDO = 0.46, DESPIERTA = 2.8; // parte del cuerpo bajo tierra mientras duerme, y lo que tarda en salir
export const PRESENTA = 15;          // a cuántos metros nota a alguien (quien le pega de lejos también lo despierta)

const polvo = (G, e, n, r = 3) => { for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, q = r * (0.5 + Math.random() * 0.6), x = e.pos.x + Math.cos(a) * q, z = e.pos.z + Math.sin(a) * q; G.vfx.emitir(x, G.alturaEn(x, z) + 0.3, z, { n: 2, color: e.def.polvo || '#a08a6a', vel: 2.4, subida: 2, vida: 1.1, tam: 0.7, gravedad: 4 }); } };
const sacude = (G, f) => G.al.golpeJefe && G.al.golpeJefe('coloso', f);

// Un golpe del héroe: devuelve el daño que le hace. Lo llama GestorEnemigos.golpear
export function filtroColoso(G, e, dano, fuente) {
  if (e.estado === 'dormido' || e.estado === 'despierta') { if (e.estado === 'dormido') { pasar(e, 'despierta'); e.sal = false; } return dano * 0.25; }
  const r = golpeColoso(e.vidaMax, e.rodilla || 0, e.estado === 'rodilla', dano); e.rodilla = r.rodilla;
  if (r.cae && fuente !== 'quema') { G._cancelarTelegrafo(e); e.vuelo = 0; pasar(e, 'rodilla'); e.ataqueActual = null; clip(e, 'Hit', { unaVez: true, reiniciar: true, fundido: 0.12, velocidad: 0.45 }); if (G.audio) { G.audio.rugido(); G.audio.onda(); } sacude(G, 0.9); polvo(G, e, 20, e.radio + 1); if (G.al.coloso) G.al.coloso(e, 'rodilla'); }
  else if (r.cae) e.rodilla = 0.98;
  return r.dano;
}

export function iaColoso(G, e, dt, jugador, dist, dx, dz) {
  const def = e.def, H = alto(e), jp = jugador.pos, cara = Math.atan2(dx, dz), casa = Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z), herido = e.vida < e.vidaMax / 2;
  if (e.estado === 'patrulla') { pasar(e, 'dormido'); e.vuelo = -H * HONDO; e.yaw = def.mira ?? e.yaw; }
  if (e.rodilla > 0 && e.estado !== 'rodilla') e.rodilla = Math.max(0, e.rodilla - RODILLA.olvida * dt);
  switch (e.estado) {
    case 'dormido':
      e.vuelo = -H * HONDO + Math.sin(e.t * 0.8) * 0.05; clip(e, 'Idle', { velocidad: 0.12, fundido: 0.6 }); e.vida = e.vidaMax; e.rodilla = 0;
      if (Math.random() < dt * 1.5) polvo(G, e, 1, e.radio);
      if (dist < PRESENTA) { pasar(e, 'despierta'); e.sal = false; }
      break;
    case 'despierta': {
      const k = Math.min(1, e.tEstado / DESPIERTA); e.vuelo = -H * HONDO * (1 - k * k * (3 - 2 * k)); G._girarHacia(e, cara, dt, 1.5);
      if (!e.sal) { e.sal = true; clip(e, 'SpecialSkill', { unaVez: true, reiniciar: true, fundido: 0.4, velocidad: 0.9 }); if (G.audio) { G.audio.onda(); G.audio.rugido(); } sacude(G, 1); if (G.al.coloso) G.al.coloso(e, 'despierta'); }
      if (Math.random() < dt * 14) polvo(G, e, 3, e.radio + 0.8); if (Math.random() < dt * 5) sacude(G, 0.3);
      if (k >= 1) { e.vuelo = 0; pasar(e, 'persigue'); e.espera = 0.4; e.turno = 0; }
      break;
    }
    case 'persigue': {
      if (casa > 44 || dist > 62) { pasar(e, 'vuelve'); if (G.al.coloso) G.al.coloso(e, 'vuelve'); break; }
      const cerca = e.radio + H * 0.42, vel = def.velPersigue * (herido ? 1.25 : 1);
      if (dist > cerca) { G._mover(e, dt, jp.x, jp.z, vel); pisadas(G, e, dt, vel, H, dist); } else { G._girarHacia(e, cara, dt, 3.4); clip(e, 'Idle', { fundido: 0.3 }); }
      if (e.tEstado < (e.espera || 0.5) || (dist > cerca * 1.25 && e.tEstado < 3)) break;
      e.turno = (e.turno || 0) + 1; atacar(G, e, ataqueColoso(e.turno, dist, H, herido), cara, jp, H, herido);
      break;
    }
    case 'prepara': {
      const a = e.ataqueActual; if (!a) { pasar(e, 'persigue'); break; }
      if (a.tipo === 'lluvia') {
        G._girarHacia(e, cara, dt, 2);
        if (a.n < a.cuantas && e.tEstado > 0.9 + a.n * 0.3) { const w = Math.random() * 6.283, r = a.n % 3 ? 2.5 + Math.random() * 6 : 0; G._caeRoca(e, jp.x + Math.cos(w) * r, jp.z + Math.sin(w) * r); a.n++; }
        if (e.tEstado > 1.6 + a.cuantas * 0.3) { e.ataqueActual = null; descanso(e, 1.3); } break;
      }
      if (a.tipo === 'salto') { // se agacha y cae donde estabas
        const v = 0.85, t0 = a.dur - v; if (e.tEstado > t0) { const k = Math.min(1, (e.tEstado - t0) / v); e.pos.x = a.x0 + (a.x - a.x0) * k; e.pos.z = a.z0 + (a.z - a.z0) * k; e.vuelo = Math.sin(k * Math.PI) * H * 0.55; } else G._girarHacia(e, Math.atan2(a.x - e.pos.x, a.z - e.pos.z), dt, 4);
      }
      if (e.tEstado < a.dur) break;
      G._cancelarTelegrafo(e); e.ataqueActual = null; e.vuelo = 0;
      G._golpeZona(e, jugador, a.x, a.z, a.radio, a.arco ? a.arco / 2 : null, def.dano * (a.tipo === 'barrido' ? 1 : 1.15), a.tipo === 'barrido' ? 'barrido' : 'aplastar');
      if (G.audio) { G.audio.onda(); if (a.tipo === 'barrido') G.audio.impactoMetal(true); } sacude(G, 1); polvo(G, e, a.tipo === 'barrido' ? 6 : 16, a.radio * 0.8);
      if (a.tipo !== 'barrido') { G.vfx.onda(a.x, a.z, { radio: a.radio, dur: 0.35, color: def.jefe.color }); G.ondas.push({ e, x: a.x, z: a.z, fx: G.vfx.onda(a.x, a.z, { radio: 22, dur: 1.5, color: def.jefe.color }), dano: false, fuerza: Math.round(def.dano * 0.6) }); }
      if (a.tipo === 'barrido' && herido && !a.doble) { atacar(G, e, 'barrido', cara, jp, H, true, true); break; }
      descanso(e, a.tipo === 'barrido' ? 1.2 : 1.7);
      break;
    }
    case 'rodilla': {
      const k = Math.min(1, e.tEstado / 0.4), s = Math.min(1, Math.max(0, (e.tEstado - RODILLA.dura + 0.7) / 0.7)); e.vuelo = -H * 0.2 * k * (1 - s);
      if (Math.random() < dt * 10) G.vfx.emitir(e.pos.x, e.pos.y + H * 0.9, e.pos.z, { color: '#ffe08a', vel: 1.4, vida: 0.9, tam: 0.4, dispersion: e.radio });
      if (e.tEstado > RODILLA.dura) { e.vuelo = 0; if (G.al.coloso) G.al.coloso(e, 'levanta'); atacar(G, e, 'pisoton', cara, jp, H, herido); }
      break;
    }
    case 'vuelve':
      if (casa > 2.5) { G._mover(e, dt, e.home.x, e.home.z, def.velPersigue * 1.4); pisadas(G, e, dt, def.velPersigue * 1.4, H, dist); if (dist < 22 && casa < 26) { pasar(e, 'persigue'); e.espera = 0.6; } }
      else { clip(e, 'Idle', { velocidad: 0.3, fundido: 0.5 }); e.vuelo = Math.max(-H * HONDO, (e.vuelo || 0) - dt * H * 0.2); if (Math.random() < dt * 8) polvo(G, e, 2, e.radio); if (e.vuelo <= -H * HONDO) pasar(e, 'dormido'); }
      break;
    case 'recupera': if (e.tEstado > 0.5) clip(e, 'Idle', { fundido: 0.4 }); G._girarHacia(e, cara, dt, 1.6); if (e.tEstado > e.dura) { pasar(e, 'persigue'); e.espera = herido ? 0.15 : 0.4; } break;
    default: pasar(e, 'persigue');
  }
  G._posar(e, dt, 0);
}

function descanso(e, s) { pasar(e, 'recupera'); e.dura = s; }
// Los pies marcan el paso: cada zancada tiembla más cuanto más cerca
function pisadas(G, e, dt, vel, H, dist) {
  clip(e, 'Walk', { velocidad: Math.min(1.5, vel / (H * 0.42)), fundido: 0.3 }); e.zancada = (e.zancada || 0) + vel * dt;
  if (e.zancada > H * 0.34) { e.zancada = 0; polvo(G, e, 3, e.radio * 0.7); if (dist < 40) { sacude(G, 0.34 * (1 - dist / 42)); } }
}
function atacar(G, e, tipo, cara, jp, H, herido, doble) {
  pasar(e, 'prepara'); const p = herido ? 0.86 : 1, color = e.def.jefe.color;
  if (tipo === 'lluvia') { e.ataqueActual = { tipo, n: 0, cuantas: herido ? 9 : 6 }; clip(e, 'SpecialSkill', { unaVez: true, reiniciar: true, fundido: 0.2, velocidad: 0.8 }); if (G.audio) G.audio.rugido(); return; }
  if (tipo === 'barrido') {
    const dur = (doble ? 0.9 : 1.35) * p, radio = e.radio + H * 0.62; e.yaw = cara; e.ataqueActual = { tipo, dur, x: e.pos.x, z: e.pos.z, radio, arco: 2.3, doble };
    e.telegrafo = G.vfx.telegrafo(e.pos.x, e.pos.z, { radio, arco: 2.3, yaw: cara, dur, color: '#ffae2e' }); clip(e, 'Attack', { unaVez: true, reiniciar: true, fundido: 0.15, velocidad: 2.51 * 0.36 / dur }); return;
  }
  const salta = tipo === 'salto', dur = (salta ? 1.9 : 1.5) * p, radio = salta ? H * 0.6 : e.radio + H * 0.5, x = salta ? jp.x : e.pos.x, z = salta ? jp.z : e.pos.z;
  e.ataqueActual = { tipo, dur, x, z, x0: e.pos.x, z0: e.pos.z, radio }; e.telegrafo = G.vfx.telegrafo(x, z, { radio, dur, color });
  clip(e, salta ? 'JumpBite' : 'Whirlwind', { unaVez: true, reiniciar: true, fundido: 0.2, velocidad: (salta ? 1.85 : 1.7) * 0.7 / dur }); if (G.audio) G.audio.carga();
}

// El arma que lleva clavada en el lomo. Se cuelga del torso y se mueve con él
export async function clavar(e) {
  const c = e.def.lomo, ud = e.modelo.userData, an = ud.anim, hueso = an && an.huesos.Torso_Main; if (!c || !hueso) return;
  const m = await traerArma(e.def.arma, 'mandoble'); if (!m || !e.modelo.parent) return;
  const o = new THREE.Group(), H = ud.altura, q = m.clone(); o.add(q); q.traverse(x => { if (x.isMesh) x.frustumCulled = false; });
  o.scale.setScalar(H * c.largo); const a = Math.PI + c.x, r = c.largo * 0.62; o.position.set(0, H * (c.y - Math.cos(a) * r), H * (c.z - Math.sin(a) * r)); o.rotation.set(a, 0, 0.12); // la hoja dentro, la empuñadura fuera
  const dentro = new THREE.Group(); an.raiz.add(dentro); dentro.add(o); an.raiz.updateMatrixWorld(true); hueso.attach(o); dentro.removeFromParent(); e.clavada = o;
}
