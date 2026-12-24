// Orvan, el Velador: el jefe de la Cripta de los Doce (datos en jefes.js; lo común a los jefes, en jefes-ia.js). Su modelo sale
// del estudio de Armaduras-glb (herramientas/heroes/). Pelea en la nave de la catedral, con los muros y pilares de verdad.
//  · Su armadura está helada: solo le hiere un arma que arda (`G.arde()`), prendida en uno de los pebeteros votivos.
//  · Tajo de cerca, una grieta de hielo en línea recta, un sismo que se salta y un salto hasta donde estés.
//  · De vez en cuando alza la espada y sopla el frío: apaga los pebeteros y tu arma. Si le das bastante con fuego mientras la
//    alza, se le rompe la guardia: estado 'quebrado', en que le hiere cualquier golpe.
//  · A media vida levanta a tres de los que velaba (`secuaz`), que caen con él.
import * as THREE from 'three';
import { JEFES, CORAZA } from './jefes.js';
import { pasar, contar, despertar, dormir } from './jefes-ia.js';
import { clip, golpeEn, tenir, onda, despedirSecuaces } from './jefes-gromak.js';

const GOLPE = { tajo: 0.86, barrido: 0.55, sismo: 1.8, salto: 0.85, soplo: 1.2 }; // s del clip en que la espada llega
const NORMAL = new THREE.Color(1.25, 1.42, 1.7), ROTO = new THREE.Color(2.9, 1.5, 0.7), HIELO = '#9fdcff';
const LARGO = 14, MEDIO = 1.35, AIRE = 13, ROMPE = 70; // la grieta (largo y media anchura), alcance del soplo y daño que lo interrumpe

export function crearVelador() { // sin el modelo (no ha cargado): un bulto con el que se pueda pelear igual
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.6, 6, 12).translate(0, 1.4, 0), new THREE.MeshStandardMaterial({ color: '#7f93a8', roughness: 0.4, metalness: 0.7 }));
  m.castShadow = true; g.add(m); g.userData = { altura: 2.9 }; return g;
}

const arde = G => !!(G.arde && G.arde());
// Lo que le llega de un golpe
export function golpeVelador(G, e, dano) {
  if (e.estado === 'dormido' || e.estado === 'nace') return 0;
  const roto = e.estado === 'quebrado', fuego = arde(G);
  if (!roto && !fuego) { if ((e.duros = (e.duros || 0) + 1) % 6 === 1) contar(G, e, 'duro'); return Math.max(1, Math.round(dano * CORAZA.dura)); }
  const a = e.ataqueActual;
  if (fuego && e.estado === 'prepara' && a && a.tipo === 'soplo' && (a.lleva = (a.lleva || 0) + dano) >= ROMPE * Math.max(0.7, G.multVida || 1)) {
    G._cancelarTelegrafo(e); e.ataqueActual = null; pasar(e, 'quebrado'); clip(e, 'Hit', { unaVez: true, reiniciar: true, fundido: 0.08, velocidad: 0.6 }); contar(G, e, 'herido');
  }
  return Math.max(1, Math.round(dano * (roto ? CORAZA.herida : 1)));
}

const escarcha = (G, x, z, n, k = 1) => G.vfx.emitir(x, G.alturaEn(x, z) + 0.25, z, { n, color: Math.random() < 0.6 ? HIELO : '#eaf8ff', vel: 3.4 * k, subida: 2.2 * k, vida: 0.9, tam: 0.34, gravedad: 7, dispersion: 0.9 });
function mover(G, e, dt, x, z, vel) { // bordeando pilares y muebles
  const p = G._guiar(e, e.pos, { x, z }), dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz); if (d < 0.05) return 0;
  const s = Math.min(d, vel * dt); e.pos.x += dx / d * s; e.pos.z += dz / d * s; G._girarHacia(e, Math.atan2(dx, dz), dt, 5); return vel;
}
function prepara(G, e, tipo, dur, jp, cara) {
  pasar(e, 'prepara'); const a = e.ataqueActual = { tipo, dur }, x = e.pos.x, z = e.pos.z; e.yaw = cara; if (G.audio) G.audio.carga();
  golpeEn(e, tipo, GOLPE[tipo], dur);
  if (tipo === 'tajo') e.telegrafo = G.vfx.telegrafo(x, z, { radio: 5.2, arco: 2.6, yaw: cara, dur, color: '#8fc8ff' });
  if (tipo === 'sismo') e.telegrafo = G.vfx.telegrafo(x, z, { radio: 3.8, dur, color: '#6fb4ff' });
  if (tipo === 'soplo') { e.telegrafo = G.vfx.telegrafo(x, z, { radio: AIRE, dur, color: '#bfe6ff' }); contar(G, e, 'soplo'); }
  if (tipo === 'barrido') { const r = G._obstaculo({ x, y: e.pos.y + 1, z }, { x: Math.sin(cara), y: 0, z: Math.cos(cara) }, LARGO); a.yaw = cara; a.largo = Math.min(LARGO, r); e.telegrafo = G.vfx.telegrafoRecto(x, z, { largo: a.largo, ancho: MEDIO * 2, yaw: cara, dur, color: '#7fc4ff' }); }
  if (tipo === 'salto') {
    let tx = jp.x, tz = jp.z; for (let i = 0; i < 12 && !G._pisable(e, tx, tz); i++) { tx += (x - tx) * 0.15; tz += (z - tz) * 0.15; }
    Object.assign(a, { x0: x, z0: z, x: tx, z: tz }); e.telegrafo = G.vfx.telegrafo(tx, tz, { radio: 3.4, dur, color: '#6fb4ff' });
  }
}
function grieta(G, e, jugador, a) {
  const sn = Math.sin(a.yaw), cs = Math.cos(a.yaw);
  const en = q => { const x = q.x - e.pos.x, z = q.z - e.pos.z, t = x * sn + z * cs; return t > -0.6 && t < a.largo + 0.3 && Math.abs(x * cs - z * sn) < MEDIO + 0.3; };
  if (en(jugador.pos) && Math.abs(jugador.pos.y - e.pos.y) < 1.7) G.al.danarJugador(e.def.dano, e.pos, 'barrido');
  else if (jugador.esquiva && en(jugador.esquiva) && G.al.esquivado) G.al.esquivado();
  for (let t = 1.2; t < a.largo; t += 0.8) escarcha(G, e.pos.x + sn * t, e.pos.z + cs * t, 7, 0.8 + t / LARGO);
}
function llamar(G, e) {
  const jp = G._jp || e.pos; let n = 0;
  for (let i = 0; i < 24 && n < 3; i++) {
    const a = i / 24 * 15.1, r = 6 + (i % 3) * 1.5, x = e.pos.x + Math.cos(a) * r, z = e.pos.z + Math.sin(a) * r; if (!G._pisable(e, x, z)) continue;
    const q = G.crear(n === 2 ? 'arquero' : 'centinela', x, z); G.situar(q, { x, y: e.ySuelo ?? e.pos.y, z }); q.secuaz = true; q.dormita = false; q.estado = 'persigue'; q.yaw = Math.atan2(jp.x - x, jp.z - z); escarcha(G, x, z, 40, 1.2); G.vfx.onda(x, z, { radio: 2.6, dur: 0.5, color: HIELO }); n++;
  }
}

export function iaVelador(G, e, dt, jugador, dist, dx, dz) {
  const jp = jugador.pos, cara = Math.atan2(dx, dz), J = JEFES.cripta, n = e.vida > e.vidaMax * 0.5 ? 1 : 2, prisa = n === 1 ? 1 : 0.86, lejos = Math.hypot(jp.x - e.home.x, jp.z - e.home.z);
  let vel = 0; if (e.estado === 'patrulla') pasar(e, 'dormido');
  if (lejos > J.sale && e.estado !== 'dormido' && e.estado !== 'nace') { e.vuelo = 0; despedirSecuaces(G); dormir(G, e); G.situar(e, e.home); }
  const vela = () => clip(e, 'soplo', { unaVez: true, reiniciar: true, desde: 0.9, velocidad: 0, fundido: 0.3 }); // de guardia, con la espada ante el rostro
  switch (e.estado) {
    case 'nace': if (!e._vela) { e._vela = 1; vela(); } if (e.tEstado > 0.6 && e._vela === 1) { e._vela = 2; clip(e, 'ruge', { unaVez: true, reiniciar: true, fundido: 0.4, velocidad: 0.7 }); if (G.audio) G.audio.rugido(); escarcha(G, e.pos.x, e.pos.z, 60, 1.5); } break;
    case 'dormido': e.vuelo = 0; if (e._vela !== 3) { e._vela = 3; vela(); } if (e.vida < e.vidaMax && G.activo !== false) despertar(G, e); break; // lo despierta la escena (cripta-escena.js)
    case 'despierta': e._vela = 0; G._girarHacia(e, cara, dt, 5); clip(e, 'ruge', { unaVez: true, fundido: 0.2, velocidad: 1.3 }); if (e.tEstado > 1.5) { pasar(e, 'persigue'); e.espera = 0.4; } break;
    case 'llama':
      G._girarHacia(e, cara, dt, 4); clip(e, 'ruge', { unaVez: true, fundido: 0.15 });
      if (!e._llamo && e.tEstado > 0.9) { e._llamo = true; llamar(G, e); }
      if (e.tEstado > 1.9) { pasar(e, 'persigue'); e.espera = 0.6; } break;
    case 'persigue': {
      if (n === 2 && !e.llamadas) { e.llamadas = 1; e._llamo = false; pasar(e, 'llama'); if (G.audio) G.audio.rugido(); contar(G, e, 'llama'); break; }
      if (dist > 3) vel = mover(G, e, dt, jp.x, jp.z, e.def.velPersigue * (n === 2 ? 1.12 : 1)); else G._girarHacia(e, cara, dt, 5);
      clip(e, vel > 3 ? 'run' : vel > 0.3 ? 'Walk' : 'Idle', { fundido: 0.2, velocidad: vel > 3 ? vel / 6 : vel > 0.3 ? vel / 2 : 1 });
      if (e.tEstado < (e.espera || 0.9)) break;
      if (dist > 26 || Math.abs(jp.y - e.pos.y) > 2.5 || !G.libre(e.pos, jp)) break; // primero, que te vea
      const t = e.turno = (e.turno || 0) + 1; e.yaw = cara;
      if (t % 5 === 0 && G.nave && G.nave.hayFuego()) prepara(G, e, 'soplo', 1.9 * prisa, jp, cara);
      else if (dist < 4.8) prepara(G, e, ['tajo', 'barrido', 'sismo'][t % 3], [0.95, 0.9, 1.35][t % 3] * prisa, jp, cara);
      else if (dist > 7 && t % 2) prepara(G, e, 'salto', 1.15 * prisa, jp, cara);
      else if (dist < LARGO - 1) prepara(G, e, 'barrido', 1 * prisa, jp, cara);
      else e.turno--;
      break;
    }
    case 'prepara': {
      const a = e.ataqueActual;
      if (a.tipo === 'salto') { const t = Math.max(0, Math.min(1, 1 - (a.dur - e.tEstado) / 0.55)); e.pos.x = a.x0 + (a.x - a.x0) * t; e.pos.z = a.z0 + (a.z - a.z0) * t; e.vuelo = Math.sin(t * Math.PI) * 3.4; }
      if (a.tipo === 'soplo' && Math.random() < dt * 40) { const w = Math.random() * 6.28, r = 2 + Math.random() * 5; G.vfx.emitir(e.pos.x + Math.cos(w) * r, e.pos.y + 1 + Math.random() * 2, e.pos.z + Math.sin(w) * r, { color: '#cfeeff', vel: 0.6, subida: 1, vida: 0.8, tam: 0.26 }); }
      if (e.tEstado < a.dur) break;
      G._cancelarTelegrafo(e); e.vuelo = 0; e.golpeAhora = a.tipo; const sn = Math.sin(e.yaw), cs = Math.cos(e.yaw);
      if (a.tipo === 'tajo') { G._golpeZona(e, jugador, e.pos.x, e.pos.z, 5.4, 1.35, e.def.dano, 'barrido'); G.vfx.onda(e.pos.x + sn * 2.6, e.pos.z + cs * 2.6, { radio: 3.2, dur: 0.3, color: HIELO }); }
      else if (a.tipo === 'barrido') grieta(G, e, jugador, a);
      else if (a.tipo === 'soplo') { G.vfx.onda(e.pos.x, e.pos.z, { radio: AIRE, dur: 0.7, color: '#d6f1ff' }); escarcha(G, e.pos.x, e.pos.z, 90, 2.4); G._golpeZona(e, jugador, e.pos.x, e.pos.z, AIRE, null, e.def.dano * 0.4, 'fuego'); if (G.nave) G.nave.soplar(dist < AIRE && !jugador.esquiva); }
      else {
        G._golpeZona(e, jugador, e.pos.x, e.pos.z, a.tipo === 'salto' ? 3.5 : 3.9, null, e.def.dano * 1.1, 'aplastar'); escarcha(G, e.pos.x, e.pos.z, 45, 1.4);
        if (a.tipo === 'sismo') onda(G, e, 18, 1.4, 17, HIELO); else G.vfx.onda(e.pos.x, e.pos.z, { radio: 4.8, dur: 0.4, color: HIELO });
        if (G.al.golpeJefe) G.al.golpeJefe(a.tipo === 'sismo' ? 'sismo' : 'aplastar');
      }
      e.ataqueActual = null; pasar(e, 'ataca'); if (G.audio) G.audio.onda(); break;
    }
    case 'ataca': if (e.tEstado > 0.85) { pasar(e, 'persigue'); e.espera = (e.golpeAhora === 'sismo' ? 1.1 : e.golpeAhora === 'soplo' ? 1.4 : 0.75) * prisa; } break;
    case 'quebrado': if (Math.random() < dt * 30) escarcha(G, e.pos.x, e.pos.z, 2, 0.6); if (e.tEstado > 4) { pasar(e, 'persigue'); e.espera = 0.5; } break;
  }
  G._posar(e, dt, 0); e._vel = vel; tenir(e, dt, e.estado === 'quebrado', NORMAL, ROTO);
}

export function morirVelador(G, e, dt) {
  const an = e.modelo.userData.anim, t = e.tMuerto;
  if (t <= dt * 1.5) { e.vuelo = 0; despedirSecuaces(G); if (an) an.reproducir('Death', { unaVez: true, reiniciar: true, fundido: 0.15, velocidad: 0.7 }); }
  if (an) an.actualizar(dt); tenir(e, dt, false, NORMAL, ROTO);
  e.modelo.position.y = e.pos.y - Math.pow(Math.max(0, Math.min(1, (t - 2.8) / 1.2)), 2) * 2;
  if (t < 3.8 && Math.random() < dt * 45) G.vfx.emitir(e.pos.x, e.pos.y + 0.3 + Math.random() * 1.2, e.pos.z, { color: Math.random() < 0.6 ? '#ffe6a8' : '#cfeeff', vel: 0.7, subida: 2.4, vida: 1.8, tam: 0.22, dispersion: 1.4, dispY: 0.4 });
}
