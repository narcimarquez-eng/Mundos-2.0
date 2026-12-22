// Fieras corrompidas por el Umbral. Los modelos son animales de animaJS mutados (tools/animales/).
//  · Jabalí: escarba, marca una franja y embiste en línea recta. No gira: esquívalo de lado. Si choca con una roca, un
//    árbol o un muro queda aturdido más tiempo. La Lanza o un golpe fuerte le cortan la carga.
//  · Oso del Umbral (campeón Zarpa Negra): dentellada rápida delante y, a la tercera, se alza y aplasta el suelo; es
//    cuando queda expuesto. A media vida ruge y encadena dos aplastamientos.
//  · Ciervo Espectral (solo de noche): brama y suelta tres orbes en abanico, que la espada devuelve, y embiste.
import * as THREE from 'three';

export const FIERAS = {
  jabali: { vida: 85, radio: 0.8, vel: 1.1, velPersigue: 5, aggro: 20, rango: 17, dano: 17, carga: 0.95, embiste: 15.5, largo: 19 },
  oso: { vida: 160, radio: 1.2, vel: 1.4, velPersigue: 5.6, aggro: 21, rango: 4.4, dano: 21 },
  ciervo: { vida: 125, radio: 0.9, vel: 1.4, velPersigue: 5, aggro: 27, rango: 21, dano: 18, carga: 0.85, embiste: 18, largo: 24 }
};
const COLOR = { jabali: '#ff5a2e', oso: '#a47aff', ciervo: '#6fe6ff' };
const RESPIRO = { recupera: 1, mareado: 2.7, tocado: 1.2 };

const pasar = (e, s) => { e.estado = s; e.tEstado = 0; };
const clip = (e, n, o) => { const an = e.modelo.userData.anim; if (an) an.reproducir(n, o); };

// Paso, carrera o quieto, según lo que se mueve de verdad y sin que patinen las patas
function andar(e, quieto = 'Idle') {
  const an = e.modelo.userData.anim, v = e._vel || 0;
  if (!an || e._animBloqueo > 0) return;
  const k = e.modelo.scale.x, d = an.def;
  if (v > d.paso * k * 2.4) an.reproducir('Run', { velocidad: THREE.MathUtils.clamp(v / (d.carrera * k), 0.55, 1.7), fundido: 0.15 });
  else if (v > 0.3) an.reproducir('Walk', { velocidad: THREE.MathUtils.clamp(v / (d.paso * k), 0.6, 2.2) });
  else an.reproducir(quieto, { fundido: 0.35 });
}

// Lo llama GestorEnemigos.golpear
export function golpeFiera(G, e, dano, fuente) {
  if (e.tipo === 'oso' || e.estado !== 'prepara') return;
  if (fuente === 'lanza' || dano >= 28) { G._cancelarTelegrafo(e); pasar(e, 'mareado'); e.dura = RESPIRO.tocado; clip(e, e.tipo === 'jabali' ? 'Stun' : 'Hit', { fundido: 0.1, unaVez: e.tipo !== 'jabali' }); }
}

export function iaFiera(G, e, dt, jugador, dist, dx, dz) {
  const def = e.def, jp = jugador.pos, cara = Math.atan2(dx, dz), furia = e.vida < e.vidaMax * 0.5, k = e.campeon ? e.modelo.scale.x : 1;
  if (e._animBloqueo > 0) e._animBloqueo -= dt;
  const casa = Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z);
  switch (e.estado) {
    case 'aturdido': pasar(e, 'persigue'); break;
    case 'patrulla': {
      if (!e.objPatrulla || e.tEstado > 9) { const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 7, x = e.home.x + Math.cos(a) * r, z = e.home.z + Math.sin(a) * r; e.tEstado = 0; e.objPatrulla = G._pisable(e, x, z) ? { x, z } : { x: e.home.x, z: e.home.z }; }
      G._mover(e, dt, e.objPatrulla.x, e.objPatrulla.z, casa > 16 ? def.velPersigue : def.vel);
      andar(e, e.tipo === 'jabali' ? 'Root' : 'Idle');
      if (casa < 14 && e.vida < e.vidaMax) e.vida = Math.min(e.vidaMax, e.vida + e.vidaMax * dt * 0.12); // si lo dejas en paz, se recupera
      if (dist < def.aggro) { pasar(e, e.tipo === 'jabali' ? 'persigue' : 'ruge'); if (e.tipo === 'jabali' && G.audio) G.audio.grunido(); }
      break;
    }
    case 'ruge': {
      G._girarHacia(e, cara, dt, 6);
      const ciervo = e.tipo === 'ciervo', cuando = ciervo ? 1.15 : 0.95;
      if (e.tEstado <= dt * 1.5) { e.ha = false; clip(e, 'Roar', { unaVez: true, reiniciar: true, fundido: 0.2, velocidad: ciervo ? 1.25 : 1.1 }); if (ciervo) G.vfx.telegrafo(e.pos.x, e.pos.z, { radio: 2.6, dur: cuando, color: COLOR.ciervo }); }
      if (!e.ha && e.tEstado > cuando) {
        e.ha = true; G.vfx.onda(e.pos.x, e.pos.z, { radio: 6, dur: 0.6, color: COLOR[e.tipo] });
        if (ciervo) { if (G.audio) G.audio.bramido(); for (const a of [-0.32, 0, 0.32]) G._lanzarOrbe(e, { x: e.pos.x + Math.sin(cara + a) * dist, y: jp.y, z: e.pos.z + Math.cos(cara + a) * dist }, 12); }
        else { if (G.audio) G.audio.rugido(); if (G.al.golpeJefe) G.al.golpeJefe('rugido'); }
      }
      if (e.tEstado > (ciervo ? 2 : 2.2)) { pasar(e, 'persigue'); e.turno = 0; }
      break;
    }
    case 'persigue': {
      if (dist > def.aggro * 2.1 || casa > 50) { pasar(e, 'patrulla'); e.objPatrulla = null; e.furia = false; break; }
      if (e.tipo === 'oso') {
        if (furia && !e.furia) { e.furia = true; pasar(e, 'ruge'); break; }
        const tapado = dist < def.rango * 1.5 && G._tapado(e, jp);
        if (dist > def.rango * 0.8 || tapado) G._mover(e, dt, jp.x, jp.z, furia ? def.velPersigue * 1.15 : def.velPersigue); else G._girarHacia(e, cara, dt, 6);
        andar(e);
        if (dist < def.rango && !tapado && e.tEstado > 0.4) { e.turno = (e.turno || 0) + 1; if (e.turno % 3 === 0) aplastar(G, e, cara, 1.25, k); else morder(G, e, cara, furia ? 0.55 : 0.7); }
        break;
      }
      // jabalí y ciervo: se colocan entre 7 y `rango` metros, de cara, y cargan
      if (dist > def.rango - 3) G._mover(e, dt, jp.x, jp.z, def.velPersigue);
      else if (dist < 6) { const x = e.pos.x - dx / (dist || 1) * 3, z = e.pos.z - dz / (dist || 1) * 3; if (G._pisable(e, x, z)) { e.pos.x -= dx / (dist || 1) * 2.6 * dt; e.pos.z -= dz / (dist || 1) * 2.6 * dt; } G._girarHacia(e, cara, dt, 6); } else G._girarHacia(e, cara, dt, 6);
      andar(e);
      if (dist < def.rango && e.tEstado > (e.espera || 0.9)) {
        e.espera = 0.9 + Math.random() * 0.9; e.turno = (e.turno || 0) + 1;
        if (e.tipo === 'ciervo' && e.turno % 3 === 0) { pasar(e, 'ruge'); break; }
        cargar(G, e, cara, dist);
      }
      break;
    }
    case 'prepara': {
      const a = e.ataqueActual;
      if (a.tipo === 'embestida' && Math.random() < dt * 25) G.vfx.emitir(e.pos.x - Math.sin(e.yaw) * 0.8, e.pos.y + 0.15, e.pos.z - Math.cos(e.yaw) * 0.8, { color: e.tipo === 'ciervo' ? COLOR.ciervo : '#a08a6a', vel: 2.2, subida: 1, vida: 0.6, tam: 0.35, gravedad: 4 });
      if (e.tEstado < a.dur) break;
      if (a.tipo === 'embestida') { G.vfx.quitar(e.telegrafo); e.telegrafo = null; pasar(e, 'embiste'); clip(e, 'Run', { fundido: 0.08, velocidad: 1.5 }); if (G.audio) G.audio.grunido(); break; }
      G._cancelarTelegrafo(e);
      if (a.tipo === 'mordisco') { G._golpeZona(e, jugador, e.pos.x, e.pos.z, a.radio, a.arco, def.dano, 'mordisco'); if (G.audio) G.audio.grunido(); pasar(e, 'recupera'); e.dura = 0.6; break; }
      G._golpeZona(e, jugador, a.x, a.z, a.radio + 0.1, null, def.dano * 1.3, 'aplastar');
      G.vfx.onda(a.x, a.z, { radio: a.radio * 1.5, dur: 0.4, color: COLOR.oso });
      G.vfx.emitir(a.x, G.alturaEn(a.x, a.z) + 0.3, a.z, { n: 45, color: '#b09a86', vel: 7, vida: 0.9, tam: 0.45, gravedad: 9, dispersion: 2 });
      if (G.audio) G.audio.onda(); if (G.al.golpeJefe) G.al.golpeJefe('aplastar');
      if (furia && !a.doble) { aplastar(G, e, cara, 0.95, k, true); break; }
      pasar(e, 'recupera'); e.dura = 1.7;
      break;
    }
    case 'embiste': {
      const a = e.ataqueActual, sn = Math.sin(a.yaw), cs = Math.cos(a.yaw), s = Math.min(def.embiste * dt, a.queda), x0 = e.pos.x, z0 = e.pos.z, sigue = G._pisable(e, x0 + sn * 1.4, z0 + cs * 1.4);
      e.yaw = a.yaw; if (sigue) { e.pos.x += sn * s; e.pos.z += cs * s; } a.queda -= s;
      G.vfx.emitir(e.pos.x, e.pos.y + (e.tipo === 'ciervo' ? 1 : 0.2), e.pos.z, { color: e.tipo === 'ciervo' ? COLOR.ciervo : '#a08a6a', vel: 1, subida: 0.6, vida: 0.7, tam: 0.5, dispersion: 0.4 });
      const cerca = q => { const t = Math.max(0, Math.min(1.6, (q.x - x0) * sn + (q.z - z0) * cs)); return Math.hypot(q.x - x0 - sn * t, q.z - z0 - cs * t) < 1.35; };
      if (!a.dio && cerca(jp) && Math.abs(jp.y - e.pos.y) < 2.4) { a.dio = true; G.al.danarJugador(def.dano, { x: x0, z: z0 }, 'embestida'); clip(e, 'Attack', { unaVez: true, reiniciar: true, fundido: 0.06, desde: 0.45 }); a.queda = Math.min(a.queda, 3); }
      else if (!a.dio && !a.libro && jugador.esquiva && G.al.esquivado && cerca(jugador.esquiva)) { a.libro = true; G.al.esquivado(); }
      if (a.queda > 0 && sigue) break;
      const golpazo = a.choca && !a.dio && sigue; e.ataqueActual = null;
      if (golpazo) { pasar(e, 'mareado'); e.dura = RESPIRO.mareado; clip(e, e.tipo === 'jabali' ? 'Stun' : 'Hit', { fundido: 0.08, unaVez: e.tipo !== 'jabali' }); G.vfx.chispas(new THREE.Vector3(e.pos.x + sn, e.pos.y + 1, e.pos.z + cs), '#ffe0a0', 26); if (G.audio) G.audio.impactoMetal(true); if (G.al.golpeJefe) G.al.golpeJefe('choque'); }
      else { pasar(e, 'recupera'); e.dura = RESPIRO.recupera; if (!a.dio) clip(e, 'Idle', { fundido: 0.3 }); }
      break;
    }
    case 'recupera': case 'mareado':
      if (e.estado === 'mareado' && Math.random() < dt * 9) G.vfx.emitir(e.pos.x, e.pos.y + e.modelo.userData.altura + 0.2, e.pos.z, { color: '#ffe08a', vel: 0.8, vida: 0.7, tam: 0.22, dispersion: 0.5 });
      if (e.tEstado > (e.dura || 1)) { pasar(e, 'persigue'); e._animBloqueo = 0; }
      break;
  }
  if (e.tipo === 'ciervo' && Math.random() < dt * 10) G.vfx.emitir(e.pos.x, e.pos.y + 1.6, e.pos.z, { color: COLOR.ciervo, vel: 0.4, subida: 0.9, vida: 1.2, tam: 0.18, dispersion: 0.9 });
  G._posar(e, dt, 0);
}

function cargar(G, e, cara, dist) {
  const def = e.def, y = e.pos.y + 0.9, sn = Math.sin(cara), cs = Math.cos(cara), tope = G._obstaculo({ x: e.pos.x, y, z: e.pos.z }, { x: sn, y: 0, z: cs }, def.largo), largo = Math.max(2, Math.min(def.largo, dist + 9, tope - 1));
  e.yaw = cara; pasar(e, 'prepara');
  e.ataqueActual = { tipo: 'embestida', dur: def.carga, yaw: cara, queda: largo, choca: tope - 1 <= Math.min(def.largo, dist + 9) };
  e.telegrafo = G.vfx.telegrafoRecto(e.pos.x, e.pos.z, { largo, ancho: 2.5, yaw: cara, dur: def.carga, color: COLOR[e.tipo] });
  clip(e, 'Attack', { unaVez: true, reiniciar: true, fundido: 0.12, velocidad: 0.4 / def.carga }); // baja la cabeza
}

function morder(G, e, cara, dur) {
  e.yaw = cara; pasar(e, 'prepara'); const radio = 4.2 * (e.campeon ? 1.12 : 1);
  e.ataqueActual = { tipo: 'mordisco', dur, radio, arco: 0.95 };
  e.telegrafo = G.vfx.telegrafo(e.pos.x, e.pos.z, { radio, arco: 1.9, yaw: cara, dur, color: '#ff8a4a' });
  clip(e, 'Bite', { unaVez: true, reiniciar: true, fundido: 0.1, velocidad: 0.5 / dur });
}

// Se alza y cae con las dos zarpas `dur` segundos después (el impacto está a 1,25 s del clip)
function aplastar(G, e, cara, dur, k, doble) {
  e.yaw = cara; pasar(e, 'prepara'); const r = 4.4 * k, x = e.pos.x + Math.sin(cara) * 2.2 * k, z = e.pos.z + Math.cos(cara) * 2.2 * k;
  e.ataqueActual = { tipo: 'aplastar', dur, x, z, radio: r, doble };
  e.telegrafo = G.vfx.telegrafo(x, z, { radio: r, dur, color: '#ff4a3a' });
  clip(e, 'Attack', { unaVez: true, reiniciar: true, fundido: 0.12, velocidad: 1.25 / dur });
}
