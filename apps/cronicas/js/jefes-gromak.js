// Gromak, el jefe del Sello del Bastión: lo que hace en su duelo (datos y reglas en jefes.js; lo común a los jefes, en
// jefes-ia.js). Su modelo sale del estudio de Armaduras-glb (herramientas/heroes/) y se anima con sus propios clips.
//  · Tajo de cerca, sismo que se salta y, desde la segunda parte, salto hasta donde estés.
//  · Uno de cada dos turnos embiste en línea recta. Si en su camino hay un pebetero encendido, se estrella: estado 'quemado',
//    el único en que los golpes le duelen (CORAZA). La franja del suelo se vuelve dorada cuando va a chocar.
//  · Al empezar la segunda y la tercera parte llama a dos orcos (`secuaz`), que caen con él.
import * as THREE from 'three';
import { JEFES, CORAZA, FRAGUA, parte, pebeteroEn } from './jefes.js';
import { pasar, contar, despertar, dormir } from './jefes-ia.js';

const BORDE = 17.5, ANCHO = 1.7, VEL = 19; // metros desde el centro donde frena la embestida, media anchura y m/s
const GOLPE = { tajo: 1.08, sismo: 1.8, salto: 0.85 }; // s del clip en que el hacha llega abajo
const ROJO = new THREE.Color(3.2, 0.95, 0.45), NORMAL = new THREE.Color(1.9, 1.75, 1.65); // algo aclarada: su armadura es casi negra
const SITIOS = [[-175, -146], [-152, -130], [-174, -128], [-150, -145]]; // por donde llegan los suyos

// Sin el modelo (no ha cargado): un bulto con el que se pueda pelear igual
export function crearGromak() {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 1.6, 6, 12).translate(0, 1.55, 0), new THREE.MeshStandardMaterial({ color: '#3a3230', roughness: 0.6, metalness: 0.4 }));
  m.castShadow = true; g.add(m); g.userData = { altura: 3.1 }; return g;
}

export const clip = (e, n, o) => { const an = e.modelo.userData.anim; if (an) an.reproducir(n, o); };
// Ataque que da a los `dur` segundos justos
export function golpeEn(e, n, t, dur) { clip(e, n, { unaVez: true, reiniciar: true, fundido: 0.12, desde: Math.max(0, t - dur), velocidad: Math.min(1, dur > t ? t / dur : 1) }); }
const golpe = (e, n, dur) => golpeEn(e, n, GOLPE[n], dur);
const enTemplete = (x, z, m = 0) => Math.hypot(x - FRAGUA.templete.x, z - FRAGUA.templete.z) < FRAGUA.templete.r + m;
const cabe = (x, z) => Math.hypot(x - FRAGUA.x, z - FRAGUA.z) < BORDE && z < -122.5 && !enTemplete(x, z);

// Anda por la explanada bordeando el templete; devuelve los m/s
function mover(G, e, dt, x, z, vel) {
  const dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, vel * dt), T = FRAGUA.templete; let nx = e.pos.x + dx / d * s, nz = e.pos.z + dz / d * s;
  const a = nx - T.x, b = nz - T.z, l = Math.hypot(a, b) || 1;
  if (l < T.r) { const lado = Math.sign(a * dz - b * dx) || 1; nx = T.x + a / l * T.r - b / l * lado * s; nz = T.z + b / l * T.r + a / l * lado * s; }
  const cx = nx - FRAGUA.x, cz = nz - FRAGUA.z, c = Math.hypot(cx, cz), tope = Math.max(FRAGUA.r, Math.hypot(e.pos.x - FRAGUA.x, e.pos.z - FRAGUA.z)); // tras embestir puede haber quedado fuera: vuelve andando
  if (c > tope) { nx = FRAGUA.x + cx / c * tope; nz = FRAGUA.z + cz / c * tope; }
  const v = Math.hypot(nx - e.pos.x, nz - e.pos.z) / Math.max(dt, 1e-4); e.pos.x = nx; e.pos.z = nz; G._girarHacia(e, Math.atan2(dx, dz), dt, 5); return Math.min(v, vel);
}

function polvo(G, x, z, n, color = '#b09a80') { G.vfx.emitir(x, G.alturaEn(x, z) + 0.2, z, { n, color, vel: 5, subida: 1.5, vida: 0.9, tam: 0.45, gravedad: 6, dispersion: 1.6 }); }
export function onda(G, e, radio, dur, fuerza, color = '#ff8a3a') { G.ondas.push({ e, x: e.pos.x, z: e.pos.z, fx: G.vfx.onda(e.pos.x, e.pos.z, { radio, dur, color }), dano: false, fuerza }); }

function prepara(G, e, tipo, dur, jp) {
  pasar(e, 'prepara'); const a = e.ataqueActual = { tipo, dur }, x = e.pos.x, z = e.pos.z;
  if (G.audio) (tipo === 'embestida' ? G.audio.grunido : G.audio.carga).call(G.audio);
  if (tipo === 'embestida') { clip(e, 'ruge', { unaVez: true, reiniciar: true, fundido: 0.12, desde: 0.2, velocidad: 1.1 }); return; }
  golpe(e, tipo, dur);
  if (tipo === 'tajo') e.telegrafo = G.vfx.telegrafo(x, z, { radio: 5.8, arco: 2.5, yaw: e.yaw, dur, color: '#ff9a2e' });
  if (tipo === 'sismo') e.telegrafo = G.vfx.telegrafo(x, z, { radio: 4, dur, color: '#ff6a1e' });
  if (tipo === 'salto') {
    // cae donde estés, sin salir de la explanada
    let tx = jp.x, tz = jp.z; for (let i = 0; i < 40 && !cabe(tx, tz); i++) { tx += (FRAGUA.x - tx) * 0.08; tz += (FRAGUA.z - tz) * 0.08; }
    Object.assign(a, { x0: x, z0: z, x: tx, z: tz }); e.telegrafo = G.vfx.telegrafo(tx, tz, { radio: 3.6, dur, color: '#ff4a1e' });
  }
}
// Fija el rumbo de la embestida y mira contra qué va a dar
function apuntar(G, e, cara) {
  const a = e.ataqueActual, sn = Math.sin(cara), cs = Math.cos(cara); let l = 0; e.yaw = a.yaw = cara;
  while (l < 34 && cabe(e.pos.x + sn * (l + 0.5), e.pos.z + cs * (l + 0.5))) l += 0.5;
  a.queda = Math.max(2, l); a.choca = G.mundo ? pebeteroEn(e.pos.x, e.pos.z, e.pos.x + sn * a.queda, e.pos.z + cs * a.queda, i => G.mundo.pebeteroArde(i)) : -1;
  a.fija = true; e.telegrafo = G.vfx.telegrafoRecto(e.pos.x, e.pos.z, { largo: a.queda, ancho: ANCHO * 2, yaw: cara, dur: a.dur - e.tEstado, color: a.choca >= 0 ? '#ffd24a' : '#ff5a2e' });
  clip(e, 'run', { fundido: 0.15, velocidad: 0.5 });
}

function estrellarse(G, e, i) {
  const a = e.ataqueActual; e.ataqueActual = null; pasar(e, 'quemado'); e.pos.x -= Math.sin(a.yaw) * 1.2; e.pos.z -= Math.cos(a.yaw) * 1.2;
  G.mundo.apagarPebetero(i, CORAZA.quemado + CORAZA.pebetero); clip(e, 'Death', { unaVez: true, reiniciar: true, fundido: 0.08, desde: 0.12, velocidad: 0.9 });
  G.vfx.onda(e.pos.x, e.pos.z, { radio: 7, dur: 0.5, color: '#ffd06a' }); polvo(G, e.pos.x, e.pos.z, 40);
  if (G.al.golpeJefe) G.al.golpeJefe('aplastar'); contar(G, e, 'herido');
}

function llamar(G, e, n) {
  const jp = G._jugadorPos || e.pos, l = SITIOS.slice().sort((p, q) => Math.hypot(q[0] - jp.x, q[1] - jp.z) - Math.hypot(p[0] - jp.x, p[1] - jp.z));
  [['centinela', 'orco'], n === 2 ? ['centinela', 'orco'] : ['arquero', 'orcoArquero']].forEach(([tipo, modelo], i) => {
    const [x, z] = l[i], q = G.crear(tipo, x, z, { modelo }); q.secuaz = true; q.estado = 'persigue'; q.yaw = Math.atan2(jp.x - x, jp.z - z); polvo(G, x, z, 40); G.vfx.onda(x, z, { radio: 3, dur: 0.5, color: '#ff8a3a' });
  });
}
// Los suyos caen con él, o se van si te alejas
export function despedirSecuaces(G) { for (const q of G.lista) if (q.secuaz && !q.muerto) { q.muerto = true; q.vida = 0; q.tMuerto = 0; G._cancelarTelegrafo(q); polvo(G, q.pos.x, q.pos.z, 20); } }

export function iaGromak(G, e, dt, jugador, dist, dx, dz) {
  const jp = jugador.pos, cara = Math.atan2(dx, dz), J = JEFES.bastion, n = parte(e.vida / e.vidaMax), prisa = [1, 0.9, 0.8][n - 1], u = e.modelo.userData, an = u.anim;
  const lejos = Math.hypot(jp.x - e.home.x, jp.z - e.home.z); let vel = 0; G._jugadorPos = jp;
  if (e.estado === 'patrulla') pasar(e, 'dormido');
  if (lejos > J.sale && e.estado !== 'dormido' && e.estado !== 'nace') { e.vuelo = 0; dormir(G, e); }
  switch (e.estado) {
    case 'nace': { // cae de un salto en el segundo plano de su escena
      const t = e.tEstado; e.modelo.visible = t >= 0; e.vuelo = 15 * Math.pow(1 - Math.max(0, Math.min(1, t / 0.75)), 1.5);
      if (t >= 0 && !e._cae) { e._cae = 1; golpe(e, 'salto', 0.75); }
      if (t >= 0.75 && e._cae === 1) { e._cae = 2; G.vfx.onda(e.pos.x, e.pos.z, { radio: 9, dur: 0.6, color: J.color }); polvo(G, e.pos.x, e.pos.z, 70); if (G.audio) G.audio.onda(); if (G.al.golpeJefe) G.al.golpeJefe('sismo'); }
      if (t >= 1.7 && e._cae === 2) { e._cae = 3; clip(e, 'ruge', { unaVez: true, reiniciar: true, fundido: 0.25 }); if (G.audio) G.audio.rugido(); }
      if (t > 4.2) pasar(e, 'dormido'); break;
    }
    case 'dormido': e.modelo.visible = true; e.vuelo = 0; clip(e, 'Idle', { fundido: 0.3 }); if (lejos < 40) G._girarHacia(e, cara, dt, 2); if ((lejos < J.entra || e.vida < e.vidaMax) && G.activo !== false) { e.llamadas = 1; despertar(G, e); } break;
    case 'despierta': G._girarHacia(e, cara, dt, 5); clip(e, 'ruge', { unaVez: true, fundido: 0.2, velocidad: 1.2 }); if (e.tEstado > 1.6) { pasar(e, 'persigue'); e.espera = 0.3; } break;
    case 'llama':
      G._girarHacia(e, cara, dt, 4); clip(e, 'ruge', { unaVez: true, fundido: 0.15 });
      if (!e._llamo && e.tEstado > 0.9) { e._llamo = true; llamar(G, e, n); }
      if (e.tEstado > 1.9) { pasar(e, 'persigue'); e.espera = 0.5; } break;
    case 'persigue': {
      if (n > (e.llamadas || 1)) { e.llamadas = n; e._llamo = false; pasar(e, 'llama'); if (G.audio) G.audio.rugido(); contar(G, e, 'llama'); break; }
      if (dist > 3.4) vel = mover(G, e, dt, jp.x, jp.z, e.def.velPersigue * (n === 3 ? 1.15 : 1)); else G._girarHacia(e, cara, dt, 5);
      clip(e, vel > 3 ? 'run' : vel > 0.3 ? 'Walk' : 'Idle', { fundido: 0.2, velocidad: vel > 3 ? vel / 6.5 : vel > 0.3 ? vel / 2 : 1 });
      if (e.tEstado < (e.espera || 0.8)) break;
      e.turno = (e.turno || 0) + 1; e.yaw = cara;
      if (e.turno % 2 === 0) prepara(G, e, 'embestida', 1.55 * prisa, jp);
      else if (dist < 5.2) prepara(G, e, e.turno % 4 === 3 ? 'sismo' : 'tajo', (e.turno % 4 === 3 ? 1.3 : 0.95) * prisa, jp);
      else if (n > 1 && !enTemplete(jp.x, jp.z)) prepara(G, e, 'salto', 1.15 * prisa, jp);
      else if (e.tEstado > 1.8 || enTemplete(jp.x, jp.z, 1)) prepara(G, e, 'sismo', 1.3 * prisa, jp);
      else e.turno--;
      break;
    }
    case 'prepara': {
      const a = e.ataqueActual;
      if (a.tipo === 'embestida') {
        if (!a.fija) { G._girarHacia(e, cara, dt, 8); if (e.tEstado > a.dur * 0.5) apuntar(G, e, cara); } else if (Math.random() < dt * 25) polvo(G, e.pos.x - Math.sin(e.yaw), e.pos.z - Math.cos(e.yaw), 2);
        if (e.tEstado >= a.dur) { G.vfx.quitar(e.telegrafo); e.telegrafo = null; pasar(e, 'embiste'); clip(e, 'run', { fundido: 0.08, velocidad: 1.9 }); if (G.audio) G.audio.rugido(); }
        break;
      }
      if (a.tipo === 'salto') { const t = Math.max(0, Math.min(1, 1 - (a.dur - e.tEstado) / 0.55)); e.pos.x = a.x0 + (a.x - a.x0) * t; e.pos.z = a.z0 + (a.z - a.z0) * t; e.vuelo = Math.sin(t * Math.PI) * 4; e.yaw = Math.hypot(a.x - a.x0, a.z - a.z0) > 0.5 ? Math.atan2(a.x - a.x0, a.z - a.z0) : e.yaw; }
      if (e.tEstado < a.dur) break;
      G._cancelarTelegrafo(e); e.vuelo = 0; e.golpeAhora = a.tipo; pasar(e, 'ataca'); const sn = Math.sin(e.yaw), cs = Math.cos(e.yaw);
      if (a.tipo === 'tajo') { G._golpeZona(e, jugador, e.pos.x, e.pos.z, 6, 1.3, e.def.dano, 'barrido'); G.vfx.onda(e.pos.x + sn * 3, e.pos.z + cs * 3, { radio: 3.5, dur: 0.3, color: '#ffb27a' }); polvo(G, e.pos.x + sn * 3.4, e.pos.z + cs * 3.4, 18); }
      else {
        const r = a.tipo === 'salto' ? 3.7 : 4.1; G._golpeZona(e, jugador, e.pos.x, e.pos.z, r, null, e.def.dano * 1.1, 'aplastar'); polvo(G, e.pos.x, e.pos.z, 45);
        if (a.tipo === 'sismo') onda(G, e, 21, 1.5, 17); else G.vfx.onda(e.pos.x, e.pos.z, { radio: 5, dur: 0.4, color: '#ff8a3a' });
        if (G.al.golpeJefe) G.al.golpeJefe(a.tipo === 'sismo' ? 'sismo' : 'aplastar');
      }
      if (G.audio) G.audio.onda(); break;
    }
    case 'ataca': if (e.tEstado > 0.85) { pasar(e, 'persigue'); e.espera = (e.golpeAhora === 'sismo' ? 1.1 : 0.7) * prisa; } break;
    case 'embiste': {
      const a = e.ataqueActual, sn = Math.sin(a.yaw), cs = Math.cos(a.yaw), s = Math.min(VEL * dt, a.queda), x0 = e.pos.x, z0 = e.pos.z; e.yaw = a.yaw; e.pos.x += sn * s; e.pos.z += cs * s; a.queda -= s; polvo(G, x0, z0, 2);
      const cerca = q => { const t = Math.max(0, Math.min(s + 0.8, (q.x - x0) * sn + (q.z - z0) * cs)); return Math.hypot(q.x - x0 - sn * t, q.z - z0 - cs * t) < ANCHO; };
      if (!a.dio && cerca(jp) && Math.abs(jp.y - e.pos.y) < 3) { a.dio = true; G.al.danarJugador(e.def.dano * 1.25, { x: x0, z: z0 }, 'barrido'); a.queda = Math.min(a.queda, 3); }
      else if (!a.dio && !a.libro && jugador.esquiva && G.al.esquivado && cerca(jugador.esquiva)) { a.libro = true; G.al.esquivado(); }
      const i = a.dio || !G.mundo ? -1 : pebeteroEn(x0, z0, e.pos.x + sn * 1.2, e.pos.z + cs * 1.2, k => G.mundo.pebeteroArde(k));
      if (i >= 0) { estrellarse(G, e, i); break; }
      if (a.queda > 0) break;
      e.ataqueActual = null; e.golpeAhora = 'embestida'; pasar(e, 'frena'); clip(e, 'Hit', { unaVez: true, reiniciar: true, fundido: 0.15 }); polvo(G, e.pos.x, e.pos.z, 25); break;
    }
    case 'frena': if (e.tEstado > 1) { pasar(e, 'persigue'); e.espera = 0.5 * prisa; } break;
    case 'quemado':
      if (an && an.nombre === 'Death' && e.tEstado > 1.15) clip(e, 'Death', { velocidad: 0 }); // a cuatro patas
      if (Math.random() < dt * 34) G.vfx.emitir(e.pos.x, e.pos.y + 0.6 + Math.random() * 1.2, e.pos.z, { color: Math.random() < 0.7 ? '#ff9a3a' : '#6a5a50', vel: 0.8, subida: 2.4, vida: 0.9, tam: 0.34, dispersion: 1.1, dispY: 0.4 });
      if (e.tEstado > CORAZA.quemado) { despertar(G, e, true); contar(G, e, 'crece'); } break;
  }
  G._posar(e, dt, 0); e._vel = vel; tenir(e, dt, e.estado === 'quemado');
}

// La armadura al rojo: con el color del material, así no hay que compilar nada en plena pelea
export function tenir(e, dt, rojo, normal = NORMAL, alRojo = ROJO) {
  if (!e._mats) { e._mats = []; e.modelo.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.userData.matPropio = true; e._mats.push(o.material); } }); }
  e._rojo = (e._rojo || 0) + ((rojo ? 0.75 + 0.25 * Math.sin(e.t * 7) : 0) - (e._rojo || 0)) * Math.min(1, dt * (rojo ? 9 : 1.6)); for (const m of e._mats) m.color.lerpColors(normal, alRojo, e._rojo);
}

export function morirGromak(G, e, dt) {
  const an = e.modelo.userData.anim, t = e.tMuerto;
  if (t <= dt * 1.5) { e.vuelo = 0; despedirSecuaces(G); if (an) an.reproducir('Death', { unaVez: true, reiniciar: true, fundido: 0.12, velocidad: 0.8 }); }
  if (an) an.actualizar(dt); tenir(e, dt, false);
  e.modelo.position.y = e.pos.y - Math.pow(Math.max(0, Math.min(1, (t - 2.6) / 1.4)), 2) * 2.2;
  if (t < 3.6 && Math.random() < dt * 40) G.vfx.emitir(e.pos.x, e.pos.y + 0.4 + Math.random() * 1.4, e.pos.z, { color: Math.random() < 0.7 ? '#ff9a3a' : '#ffe0a0', vel: 1, subida: 2, vida: 1.6, tam: 0.24, dispersion: 1.8, dispY: 0.4 });
}
