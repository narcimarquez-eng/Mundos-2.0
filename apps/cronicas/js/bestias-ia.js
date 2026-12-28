// Cómo pelean los enemigos del bestiario (bestiario.js). Todos avisan en el suelo antes de golpear; su habilidad se ve con las
// partículas del kit (js/enemigos-kit.js), que caen justo cuando el aviso se llena.
import { MathUtils } from 'three';
import { llevarRojo, enfriarRojo } from './rojo.js';
import { porLaEspalda } from './estado.js';
import { KIT, GOLPE, Habilidades } from '../../../js/enemigos-kit.js';

const pasar = (e, s) => { e.estado = s; e.tEstado = 0; };
const clip = (e, n, o) => { const an = e.modelo.userData.anim; return an && an.reproducir(n, o); };
const FURIA = 0.5;
const sinFuria = e => e.def.jefe && e.vida > e.vidaMax * FURIA;

export const RECORTE_BESTIA = e => { const h = e.modelo.userData.altura; return { radio: Math.max(2.2, h * 1.1), alto: h / 2, distancia: h > 3 ? { movil: 190, equilibrado: 230, cinematografico: 280 } : { movil: 115, equilibrado: 130, cinematografico: 160 } }; };

export const efectosBestias = G => G.habilidades || (G.habilidades = new Habilidades(G.scene, { maximo: 6 }));

// Lo llama GestorEnemigos al recibir un golpe
export function golpeBestia(G, e, dano, fuente) {
  if (e.def.jefe || e.estado === 'salta' || e.estado === 'embiste') return;
  const corta = fuente === 'lanza' || dano >= (e.def.pesado ? 34 : 22);
  if (e.estado === 'prepara' ? corta : corta || dano >= 16) { cortar(G, e); pasar(e, 'aturdido'); clip(e, 'Hit', { unaVez: true, reiniciar: true, fundido: 0.06, velocidad: 1.2 }); }
}
export function cortar(G, e) { G._cancelarTelegrafo(e); if (e.fx) { G.habilidades.cortar(e.fx); e.fx = null; } }

function andar(e) {
  const an = e.modelo.userData.anim, v = e._vel || 0, k = e.modelo.userData.altura / 2.2;
  if (!an) return;
  if (v > 0.35) an.reproducir(v > 4.4 && an.clips.Run ? 'Run' : 'Walk', { velocidad: MathUtils.clamp(v / (2 * k), 0.6, 2.4), fundido: 0.16 });
  else an.reproducir('Idle', { fundido: 0.25 });
}

function rectangulo(e, a) { return q => { const dx = q.x - a.x, dz = q.z - a.z, s = Math.sin(a.yaw), c = Math.cos(a.yaw), l = dx * s + dz * c, w = Math.abs(dx * c - dz * s); return l > -0.6 && l < a.alcance && w < a.ancho / 2 + 0.3; }; }
function golpeLinea(G, e, jugador, a, dano, tipo) {
  const dentro = rectangulo(e, a), C = G.contra; if (C) { G.contra = null; golpeLinea(G, e, G.heroe, a, dano, tipo); G.contra = C; }
  if (dentro(jugador.pos)) G.al.danarJugador(dano, e.pos, tipo); else if (jugador.esquiva && G.al.esquivado && dentro(jugador.esquiva)) G.al.esquivado();
}

export function iaBestia(G, e, dt, jugador, dist, dx, dz) {
  const def = e.def, jp = jugador.pos, cara = Math.atan2(dx, dz), casa = Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z), J = def.jefe, rabia = J && !sinFuria(e);
  if (e.tSalto > 0) e.tSalto -= dt;
  if (def.rojo) llevarRojo(G, e, dt);
  switch (e.estado) {
    case 'patrulla': {
      if (e.distraido) { // de espaldas y a lo suyo (como en enemigos.js): solo se entera si te ve de frente o te tiene encima
        clip(e, 'Idle'); e.modelo.rotation.y = e.yaw; if (dist < 1.2 || (dist < 9 && Math.cos(Math.atan2(dx, dz) - e.yaw) > 0.4)) { e.distraido = false; pasar(e, 'persigue'); e.espera = 0.3; }
        break;
      }
      if (!e.objPatrulla || e.tEstado > 7) { const a = Math.random() * 6.283, r = J ? 2 : 3 + Math.random() * 6, x = e.home.x + Math.cos(a) * r, z = e.home.z + Math.sin(a) * r; e.tEstado = 0; e.objPatrulla = G._pisable(e, x, z) ? { x, z } : { x: e.home.x, z: e.home.z }; }
      G._mover(e, dt, e.objPatrulla.x, e.objPatrulla.z, casa > 14 ? def.velPersigue : def.vel); andar(e);
      if (J && casa < 14 && e.vida < e.vidaMax) { e.vida = Math.min(e.vidaMax, e.vida + e.vidaMax * dt * 0.15); e.llamadas = 0; }
      if (dist < def.aggro) {
        for (const q of G.lista) if (q !== e && q.manada === e.manada && e.manada && q.estado === 'patrulla') { pasar(q, 'persigue'); q.espera = 0.5 + Math.random(); }
        if (J) { pasar(e, 'ruge'); clip(e, 'SpecialSkill', { unaVez: true, reiniciar: true, fundido: 0.2, velocidad: 1.4 }); if (G.audio) G.audio.rugido(); if (G.al.golpeJefe) G.al.golpeJefe('rugido'); if (G.al.despierta) G.al.despierta(e); }
        else { pasar(e, 'persigue'); e.espera = 0.3; }
      }
      break;
    }
    case 'ruge': G._girarHacia(e, cara, dt, 5); if (e.tEstado > 1.5) { pasar(e, 'persigue'); e.espera = 0.4; } break;
    case 'persigue': {
      if (dist > def.aggro * 2.2 || casa > (J ? 34 : 45)) { pasar(e, 'patrulla'); e.objPatrulla = null; break; }
      if (J && (J.truco === 'invoca' || J.llama) && e.vida < e.vidaMax * ((J.llama || [0.66, 0.33])[e.llamadas || 0] || 0)) { invocar(G, e); break; }
      if (def.ia === 'lejos') {
        const nx = dx / (dist || 1), nz = dz / (dist || 1), lado = Math.sin(e.t * 0.45 + e.home.x) > 0 ? 1 : -1; let mx = -nz * lado * 0.5, mz = nx * lado * 0.5;
        if (dist < 7) { mx -= nx; mz -= nz; } else if (dist > def.rango) { mx += nx; mz += nz; }
        const l = Math.hypot(mx, mz) || 1, x = e.pos.x + mx / l * 1.4, z = e.pos.z + mz / l * 1.4;
        if (dist > def.rango + 3) G._mover(e, dt, jp.x, jp.z, def.velPersigue);
        else { if (G._pisable(e, x, z) && Math.hypot(x - e.home.x, z - e.home.z) < Math.max(18, casa)) { e.pos.x += mx / l * def.velPersigue * 0.7 * dt; e.pos.z += mz / l * def.velPersigue * 0.7 * dt; } G._girarHacia(e, cara, dt, 7); }
        andar(e);
        if (e.tEstado > (e.espera || 1.2) && dist < def.rango + 4) {
          e.turno = (e.turno || 0) + 1;
          if (e.turno % def.especial.cada === 0) especial(G, e, jp, cara, dist);
          else if (dist < 4.2) golpe(G, e, cara);
          else if (G._tiroLibre(e, jp)) { pasar(e, 'prepara'); e.ataqueActual = { tipo: 'orbe', dur: def.carga }; e.telegrafo = G.vfx.telegrafo(e.pos.x, e.pos.z, { radio: 1.5 * e.modelo.userData.altura / 2.2, dur: def.carga, color: J ? J.color : '#7fd8ff' }); clip(e, 'Attack', { unaVez: true, reiniciar: true, fundido: 0.12, velocidad: KIT[e.tipo].clips.Attack * 0.36 / def.carga }); }
          else e.tEstado = 0.4;
        }
        break;
      }
      if (J && J.truco === 'carga' && !(e.tSalto > 0) && dist <= 8.4 && e.tEstado < 2.4) { // toma carrerilla: recula de cara antes de embestir
        const s = def.velPersigue * 1.15 * dt / (dist || 1), x = e.pos.x - dx * s, z = e.pos.z - dz * s;
        if (G._pisable(e, x, z)) { e.pos.x = x; e.pos.z = z; } else e.tEstado = 2.4;
        G._girarHacia(e, cara, dt, 7); andar(e); break;
      }
      const tapado = dist < def.rango * 1.6 && G._tapado(e, jp);
      if (dist > def.rango * 0.82 || tapado) G._mover(e, dt, jp.x, jp.z, def.velPersigue * (rabia ? 1.15 : 1)); else G._girarHacia(e, cara, dt, 7);
      andar(e);
      if (e.tEstado < (e.espera || 0.3) || tapado) break;
      const otro = e.manada && G.lista.some(q => q !== e && q.manada === e.manada && !q.muerto && q.estado === 'prepara' && q.tEstado < 0.4); // de uno en uno
      if (otro) break;
      if (J && J.truco === 'carga' && dist > 8 && dist < 22 && !(e.tSalto > 0)) { embestir(G, e, cara, dist); break; }
      if (J && J.truco === 'lluvia' && rabia && !(e.tSalto > 0)) { pasar(e, 'lluvia'); e.rocas = 0; e.tSalto = 13; clip(e, 'SpecialSkill', { unaVez: true, reiniciar: true, fundido: 0.15, velocidad: 0.9 }); if (G.audio) G.audio.rugido(); break; }
      if (J && J.truco === 'ventisca' && !(e.tSalto > 0) && e.vida < e.vidaMax * 0.92 && G.al.ventisca) { pasar(e, 'ventisca'); e.tSalto = rabia ? 19 : 26; e.dura = G.al.ventisca(e); clip(e, 'SpecialSkill', { unaVez: true, reiniciar: true, fundido: 0.2, velocidad: 0.8 }); if (G.audio) G.audio.rugido(); if (G.al.golpeJefe) G.al.golpeJefe('rugido'); break; }
      if (J && J.truco === 'flauta' && !(e.tSalto > 0) && e.vida < e.vidaMax * 0.9) { pasar(e, 'flauta'); e.tSalto = rabia ? FLAUTA.rabia : FLAUTA.cada; e.brotes = []; e.tBrote = 0.9; clip(e, 'SpecialSkill', { unaVez: true, reiniciar: true, fundido: 0.25, velocidad: 0.7 }); if (G.al.flauta) G.al.flauta(e, true); break; }
      if (J && J.truco === 'arena' && !(e.tSalto > 0) && e.vida < e.vidaMax * 0.94) { hundirse(G, e); break; }
      if (def.salto && !(e.tSalto > 0) && dist > 4.5 && dist < 10) { saltar(G, e, jp, cara); break; }
      if (dist < def.rango * 1.05 || (dist < def.especial.alcance * 0.8 && ((e.turno || 0) + 1) % def.especial.cada === 0)) {
        e.turno = (e.turno || 0) + 1;
        if (e.turno % def.especial.cada === 0) especial(G, e, jp, cara, dist); else golpe(G, e, cara, rabia);
      }
      break;
    }
    case 'prepara': {
      const a = e.ataqueActual;
      if (e.tEstado < a.dur) break;
      const f = e.fx; G._cancelarTelegrafo(e); e.fx = f; e.ataqueActual = null;
      if (a.tipo === 'orbe') {
        const n = def.orbes || 1; for (let k = 0; k < n; k++) { const w = cara + (k - (n - 1) / 2) * 0.3; G._lanzarOrbe(e, { x: e.pos.x + Math.sin(w) * dist, y: jp.y, z: e.pos.z + Math.cos(w) * dist }, def.dano); }
        if (G.audio) G.audio.lanza(); descanso(e, 0.7);
      } else if (a.tipo === 'golpe') {
        G._golpeZona(e, jugador, e.pos.x, e.pos.z, a.radio + 0.2, 0.95, def.dano, J ? 'barrido' : 'tajo');
        if (J) G.vfx.onda(e.pos.x, e.pos.z, { radio: a.radio, dur: 0.35, color: J.color });
        if (G.audio) { if (def.cuadrupedo) G.audio.grunido(); else G.audio.impactoMetal(true); }
        if (def.rojo && G.al.alcanza) G.al.alcanza(e, e.pos.x + Math.sin(e.yaw) * a.radio * 0.5, e.pos.z + Math.cos(e.yaw) * a.radio * 0.5, a.radio * 0.7);
        if (rabia && !a.doble) { golpe(G, e, cara, true, true); break; }
        descanso(e, J ? 0.9 : 1);
      } else {
        const s = def.especial;
        if (a.forma === 'linea') golpeLinea(G, e, jugador, a, s.dano, 'aplastar'); else G._golpeZona(e, jugador, a.x, a.z, a.alcance + 0.1, a.forma === 'cono' ? 0.62 : null, s.dano, a.forma === 'alli' ? 'orbe' : 'aplastar');
        if (G.audio) G.audio.onda(); if ((J || def.pesado) && G.al.golpeJefe) G.al.golpeJefe('habilidad');
        if (def.rojo) { if (G.al.alcanza) G.al.alcanza(e, a.x, a.z, a.alcance); enfriarRojo(G, e, def.rojo.frio); } // ha soltado el fuego que llevaba
        descanso(e, J ? 1.7 : def.rojo ? 1.9 : 1.4);
      }
      break;
    }
    case 'salta': {
      const a = e.ataqueActual, vuelo = 0.42;
      G._girarHacia(e, Math.atan2(a.x - e.pos.x, a.z - e.pos.z), dt, 14);
      if (e.tEstado > a.dur - vuelo) { const k = Math.min(1, (e.tEstado - a.dur + vuelo) / vuelo); e.pos.x = a.x0 + (a.x - a.x0) * k; e.pos.z = a.z0 + (a.z - a.z0) * k; e.vuelo = Math.sin(k * Math.PI) * 1.3; }
      if (e.tEstado >= a.dur) { G._cancelarTelegrafo(e); e.vuelo = 0; G._golpeZona(e, jugador, a.x, a.z, a.radio + 0.1, null, def.dano, 'mordisco'); if (G.audio) G.audio.grunido(); descanso(e, 0.8); }
      break;
    }
    case 'embiste': {
      const a = e.ataqueActual;
      if (e.tEstado < a.dur) { if (Math.random() < dt * 25) G.vfx.emitir(e.pos.x, e.pos.y + 0.2, e.pos.z, { color: '#a08a6a', vel: 2.2, subida: 1, vida: 0.6, tam: 0.4, gravedad: 4 }); break; }
      if (e.telegrafo) { G.vfx.quitar(e.telegrafo); e.telegrafo = null; clip(e, 'Walk', { velocidad: 3, fundido: 0.08 }); if (G.audio) G.audio.rugido(); }
      const s = Math.min(15 * dt, a.queda), sn = Math.sin(a.yaw), cs = Math.cos(a.yaw), sigue = G._pisable(e, e.pos.x + sn * 1.6, e.pos.z + cs * 1.6);
      if (sigue) { e.pos.x += sn * s; e.pos.z += cs * s; } a.queda -= s;
      G.vfx.emitir(e.pos.x, e.pos.y + 0.2, e.pos.z, { color: '#a08a6a', vel: 1.4, subida: 0.8, vida: 0.8, tam: 0.6, dispersion: 0.8 });
      const cerca = q => Math.hypot(q.x - e.pos.x, q.z - e.pos.z) < e.radio + 0.9;
      if (!a.dio && cerca(jp)) { a.dio = true; G.al.danarJugador(28, e.pos, 'embestida'); } else if (!a.dio && !a.libro && jugador.esquiva && G.al.esquivado && cerca(jugador.esquiva)) { a.libro = true; G.al.esquivado(); }
      if (a.queda > 0 && sigue) break;
      e.ataqueActual = null; e.tSalto = 9;
      if (a.choca && !a.dio) { pasar(e, 'mareado'); clip(e, 'Hit', { unaVez: true, reiniciar: true, fundido: 0.08, velocidad: 0.5 }); G.vfx.emitir(e.pos.x + sn * 2, e.pos.y + 2, e.pos.z + cs * 2, { n: 40, color: '#b09a86', vel: 7, vida: 0.9, tam: 0.45, gravedad: 9, dispersion: 2 }); if (G.audio) G.audio.impactoMetal(true); if (G.al.golpeJefe) G.al.golpeJefe('choque'); if (G.al.mareado) G.al.mareado(e); }
      else descanso(e, 1);
      break;
    }
    case 'lluvia': { // rocas de lava alrededor del jugador: la primera, donde está
      G._girarHacia(e, cara, dt, 3);
      if (e.rocas < 8 && e.tEstado > 0.8 + e.rocas * 0.34) { const a = Math.random() * 6.283, r = e.rocas % 3 ? 3 + Math.random() * 6 : 0; G._caeRoca(e, jp.x + Math.cos(a) * r, jp.z + Math.sin(a) * r); e.rocas++; }
      if (e.tEstado > 4.2) descanso(e, 1.2);
      break;
    }
    case 'ventisca': // quieto mientras sopla: quien se atreva a dejar el fuego, puede pegarle
      G._girarHacia(e, cara, dt, 2); if (e.tEstado > 3) clip(e, 'Idle', { fundido: 0.4 });
      if (Math.random() < dt * 40) G.vfx.emitir(e.pos.x, e.pos.y + 1.5, e.pos.z, { color: J.color, vel: 5, subida: 1, vida: 1.1, tam: 0.35, dispersion: 2 });
      if (e.tEstado > e.dura) descanso(e, 1.4);
      break;
    case 'flauta': { // quieto, tocando: se cura, y las raíces brotan donde pisa el jugador. Se le puede pegar, pero no se calla
      G._girarHacia(e, cara, dt, 3); e.vida = Math.min(e.vidaMax, e.vida + e.vidaMax * FLAUTA.cura * dt);
      if (!e._baila || (e._baila -= dt) <= 0) { e._baila = 3.4; if (e.tEstado > 1) clip(e, 'SpecialSkill', { unaVez: true, reiniciar: true, fundido: 0.3, velocidad: 0.7 }); }
      if (Math.random() < dt * 22) { const a = Math.random() * 6.283; G.vfx.emitir(e.pos.x + Math.cos(a) * 1.4, e.pos.y + 1.6, e.pos.z + Math.sin(a) * 1.4, { color: J.color, vel: 1.2, subida: 1.1, vida: 1.5, tam: 0.24 }); }
      if ((e.tBrote -= dt) <= 0 && e.tEstado < FLAUTA.dura - FLAUTA.avisa) {
        e.tBrote = rabia ? 0.72 : 0.95; const x = jp.x + (jugador.vel ? jugador.vel.x * 0.25 : 0), z = jp.z + (jugador.vel ? jugador.vel.z * 0.25 : 0);
        e.brotes.push({ x, z, t: FLAUTA.avisa, m: G.vfx.telegrafo(x, z, { radio: FLAUTA.radio, dur: FLAUTA.avisa, color: J.color }) });
      }
      brotar(G, e, dt, jugador);
      if (e.tEstado > FLAUTA.dura) { if (G.al.flauta) G.al.flauta(e, false); descanso(e, 1.2); }
      break;
    }
    case 'arena': { // se deshace, sigue al jugador por debajo y sale donde esté. Solo lo para la piedra (al.emerge: desierto-escena.js)
      const a = e.ataqueActual, hondo = -1.25 * e.modelo.userData.altura, polvo = n => G.vfx.emitir(e.pos.x + (Math.random() - 0.5) * 2, G.alturaEn(e.pos.x, e.pos.z) + 0.2, e.pos.z + (Math.random() - 0.5) * 2, { n, color: '#c9a878', vel: 2.6, subida: 1.8, vida: 0.8, tam: 0.42, gravedad: 5 });
      if (e.tEstado < ARENA.baja) { e.vuelo = hondo * (e.tEstado / ARENA.baja) ** 2; if (Math.random() < dt * 40) polvo(2); break; }
      if (e.tEstado < ARENA.baja + ARENA.sigue) {
        e.vuelo = hondo; const s = Math.min(dist, ARENA.vel * dt); e.pos.x += dx / (dist || 1) * s; e.pos.z += dz / (dist || 1) * s; e.yaw = cara; if (Math.random() < dt * 50) polvo(1);
        break;
      }
      if (!a.fijo) { a.fijo = true; if (Math.hypot(jp.x - e.home.x, jp.z - e.home.z) < 38) { e.pos.x = jp.x; e.pos.z = jp.z; } a.x = e.pos.x; a.z = e.pos.z; a.t = e.tEstado + ARENA.avisa; e.telegrafo = G.vfx.telegrafo(a.x, a.z, { radio: ARENA.radio, dur: ARENA.avisa, color: '#ff4a3a' }); if (G.audio) G.audio.carga(); }
      if (Math.random() < dt * 60) polvo(2);
      if (e.tEstado < a.t) break;
      G._cancelarTelegrafo(e); e.vuelo = 0; e.invulnerable = false; e.ataqueActual = null; polvo(40); if (G.al.golpeJefe) G.al.golpeJefe('choque');
      if (G.al.emerge && G.al.emerge(e, a.x, a.z)) { // contra la losa: queda aturdido, y a un lado
        const q = Math.random() * 6.283; for (let k = 0; k < 6; k++) { const w = q + k * 1.05, x = a.x + Math.sin(w) * 4.6, z = a.z + Math.cos(w) * 4.6; if (G._pisable(e, x, z)) { e.pos.x = x; e.pos.z = z; break; } }
        e.dobles = 0; pasar(e, 'mareado'); clip(e, 'Hit', { unaVez: true, reiniciar: true, fundido: 0.05, velocidad: 0.4 }); if (G.audio) G.audio.impactoMetal(true); if (G.al.mareado) G.al.mareado(e); break;
      }
      clip(e, 'Attack', { unaVez: true, reiniciar: true, fundido: 0.05, velocidad: 1.6 }); G.vfx.onda(a.x, a.z, { radio: ARENA.radio + 2, dur: 0.45, color: J.color }); G._golpeZona(e, jugador, a.x, a.z, ARENA.radio, null, ARENA.dano, 'aplastar'); if (G.audio) G.audio.onda();
      if (rabia && !e.dobles) { e.dobles = 1; hundirse(G, e, true); break; }
      e.dobles = 0; descanso(e, 1.5);
      break;
    }
    case 'llama': // a salvo mientras quede en pie alguno de los que ha llamado
      G._girarHacia(e, cara, dt, 3); clip(e, 'Idle', { fundido: 0.4 });
      if (Math.random() < dt * 30) G.vfx.emitir(e.pos.x, e.pos.y + 1.6, e.pos.z, { color: J.color, vel: 0.8, subida: 1.6, vida: 1, tam: 0.3, dispersion: 1.6 });
      if (e.tEstado > 1 && !G.lista.some(q => q.secuaz === e && !q.muerto)) { e.invulnerable = false; pasar(e, 'mareado'); clip(e, 'Hit', { unaVez: true, reiniciar: true, fundido: 0.1, velocidad: 0.5 }); if (G.al.mareado) G.al.mareado(e); }
      break;
    case 'cuenta': { // un avaro ante sus monedas: va hasta ellas y las cuenta, de espaldas a quien sea (distraer)
      const m = e.monedas, l = Math.hypot(m.x - e.pos.x, m.z - e.pos.z); if (!e.llego && (l < 1.7 || e.tEstado > 3)) { e.llego = true; e.tEstado = 0; clip(e, 'Idle', { fundido: 0.2, velocidad: 1.6 }); if (G.al.cuenta) G.al.cuenta(e); }
      if (!e.llego) { G._mover(e, dt, m.x, m.z, def.velPersigue * 1.5); andar(e); break; }
      G._girarHacia(e, Math.atan2(m.x - e.pos.x, m.z - e.pos.z), dt, 9); if (Math.random() < dt * 14) G.vfx.emitir(m.x, e.pos.y + 0.3, m.z, { color: '#ffd36a', vel: 1.2, subida: 1.6, vida: 0.6, tam: 0.14, dispersion: 0.8 });
      if (e.tEstado > CUENTA) { e.monedas = null; descanso(e, 0.5); }
      break;
    }
    case 'recupera': if (e.tEstado > 0.45) andar(e); if (e.tEstado > (e.dura || 1)) { pasar(e, 'persigue'); e.espera = (def.ia === 'lejos' ? 0.9 : 0.25) * (rabia ? 0.5 : 1) + Math.random() * 0.4; } break;
    case 'mareado': if (Math.random() < dt * 9) G.vfx.emitir(e.pos.x, e.pos.y + e.modelo.userData.altura + 0.2, e.pos.z, { color: '#ffe08a', vel: 0.8, vida: 0.7, tam: 0.24, dispersion: 0.6 }); if (e.tEstado > 3) { pasar(e, 'persigue'); e.espera = 0.3; } break;
    case 'aturdido': e.vuelo = 0; if (e.tEstado > 0.55) { pasar(e, 'persigue'); e.espera = 0.35; } break;
    default: pasar(e, 'persigue');
  }
  G._posar(e, dt, 0);
}

// Silvan: s que toca, lo que se cura por segundo, s de aviso de cada brote, y su golpe
export const FLAUTA = { dura: 6.6, cura: 0.022, avisa: 0.85, radio: 2.1, dano: 11, cada: 15, rabia: 11 };
function brotar(G, e, dt, jugador) {
  for (const b of e.brotes) if ((b.t -= dt) <= 0) { G.vfx.quitar(b.m); if (jugador) { G._golpeZona(e, jugador, b.x, b.z, FLAUTA.radio, null, FLAUTA.dano, 'aplastar'); const y = G.alturaEn(b.x, b.z); G.vfx.emitir(b.x, y + 0.2, b.z, { n: 26, color: '#6a4a2a', vel: 3, subida: 3.4, vida: 0.7, tam: 0.34, gravedad: 9 }); G.vfx.emitir(b.x, y + 0.4, b.z, { n: 14, color: e.def.jefe.color, vel: 1.6, subida: 2.6, vida: 0.8, tam: 0.22 }); if (G.audio) G.audio.impactoMetal(false); } }
  e.brotes = e.brotes.filter(b => b.t > 0);
}
// Una coraza que lo para casi todo mientras quien la lleva está entero (def.coraza: la parte que pasa). Aturdido, entra más
export function filtroCoraza(G, e, dano, fuente) {
  if (e.estado === 'mareado') return Math.round(dano * 1.25);
  const jp = G._jp || (G.heroe && G.heroe.pos); if (e.def.flanco && jp && (G.clave === 'paso' || porLaEspalda(e.yaw, e.pos.x - jp.x, e.pos.z - jp.z))) return dano; // por detrás no lleva nada
  if (e.def.farol && G.al.farol) { const k = G.al.farol(e, dano); if (k) return Math.round(dano * k); } // desde el charco de su color (catedral-escena.js)
  if (fuente !== 'quema') { G.vfx.chispas({ x: e.pos.x, y: e.pos.y + e.modelo.userData.altura * 0.6, z: e.pos.z }, '#ffe0b0', 6); if (G.audio) G.audio.impactoMetal(false); }
  return Math.max(1, Math.round(dano * e.def.coraza));
}
// A un avaro se le caen las monedas en `en` ({ x, z }): deja lo que esté haciendo y va a contarlas. false si ahora no puede
export const CUENTA = 4.4; // s que tarda
export function distraer(G, e, en) {
  if (e.muerto || e.invulnerable || e.estado === 'llama' || e.estado === 'cuenta') return false; cortar(G, e); e.ataqueActual = null; e.vuelo = 0; e.monedas = en; e.llego = false; pasar(e, 'cuenta'); return true;
}
// Deja a cualquiera sin saber dónde está unos segundos: una campana, un golpe contra la piedra…
export function marear(G, e) {
  if (e.muerto || e.invulnerable) return; const tocaba = e.estado === 'flauta'; cortar(G, e); e.ataqueActual = null; e.vuelo = 0; if (e.brotes) { for (const b of e.brotes) G.vfx.quitar(b.m); e.brotes = []; }
  pasar(e, 'mareado'); clip(e, 'Hit', { unaVez: true, reiniciar: true, fundido: 0.08, velocidad: 0.5 }); if (tocaba && G.al.flauta) G.al.flauta(e, false, true); return tocaba;
}

// Nekhemet: s que tarda en hundirse, s que persigue por debajo (a vel m/s), s de aviso antes de salir, y su golpe
export const ARENA = { baja: 0.9, sigue: 2.2, vel: 9, avisa: 0.95, radio: 3.4, dano: 32, cada: 17, rabia: 13 };
function hundirse(G, e, otra) {
  pasar(e, 'arena'); e.invulnerable = true; e.ataqueActual = {}; e.tSalto = e.vida > e.vidaMax * FURIA ? ARENA.cada : ARENA.rabia;
  clip(e, 'SpecialSkill', { unaVez: true, reiniciar: true, fundido: 0.15, velocidad: 1.6 }); if (G.audio) G.audio.rugido(); if (G.al.hunde) G.al.hunde(e, otra);
}

function descanso(e, s) { pasar(e, 'recupera'); e.dura = s; }

function golpe(G, e, cara, prisa, doble) {
  const def = e.def, dur = def.carga * (prisa ? 0.72 : 1), an = e.modelo.userData.anim, g = an ? an.def.golpe : 0.36;
  pasar(e, 'prepara'); e.yaw = cara; e.ataqueActual = { tipo: 'golpe', dur, radio: def.radioTajo, doble };
  e.telegrafo = G.vfx.telegrafo(e.pos.x, e.pos.z, { radio: def.radioTajo, arco: 1.9, yaw: cara, dur, color: '#ffae2e' });
  clip(e, 'Attack', { unaVez: true, reiniciar: true, fundido: 0.12, velocidad: KIT[e.tipo].clips.Attack * g / dur });
}

function especial(G, e, jp, cara, dist) {
  const s = e.def.especial, h = KIT[e.tipo].habilidad, vel = e.def.jefe ? 1 : 1.12, dur = h.dura * GOLPE / vel, alli = s.forma === 'alli', x = alli ? jp.x : e.pos.x, z = alli ? jp.z : e.pos.z, color = e.def.jefe ? e.def.jefe.color : '#ff5a2e';
  pasar(e, 'prepara'); e.yaw = cara; e.ataqueActual = { tipo: 'especial', forma: s.forma, dur, x, z, yaw: cara, alcance: s.alcance, ancho: s.ancho || 3 };
  e.telegrafo = s.forma === 'linea' ? G.vfx.telegrafoRecto(x, z, { largo: s.alcance, ancho: s.ancho, yaw: cara, dur, color })
    : G.vfx.telegrafo(x, z, { radio: s.alcance, dur, color, ...(s.forma === 'cono' ? { arco: 1.24, yaw: cara } : {}) });
  clip(e, 'SpecialSkill', { unaVez: true, reiniciar: true, fundido: 0.12, velocidad: vel });
  e.fx = efectosBestias(G).lanzar(e.tipo, { x, y: G.alturaEn(x, z), z, yaw: cara, escala: s.alcance / h.alcance, velocidad: vel });
  if (G.audio) G.audio.carga();
}

function saltar(G, e, jp, cara) {
  const dur = 0.95, radio = 1.9; pasar(e, 'salta'); e.yaw = cara; e.saltando = true; e.tSalto = e.def.salto;
  e.ataqueActual = { tipo: 'salto', dur, radio, x: jp.x, z: jp.z, x0: e.pos.x, z0: e.pos.z };
  e.telegrafo = G.vfx.telegrafo(jp.x, jp.z, { radio, dur, color: '#ff4a3a' });
  clip(e, 'JumpBite', { unaVez: true, reiniciar: true, fundido: 0.1, velocidad: KIT[e.tipo].clips.JumpBite * 0.55 / dur });
}

function embestir(G, e, cara, dist) {
  const largo0 = 26, tope = G._obstaculo({ x: e.pos.x, y: e.pos.y + 1.2, z: e.pos.z }, { x: Math.sin(cara), y: 0, z: Math.cos(cara) }, largo0), pide = Math.min(largo0, dist + 10), queda = Math.max(3, Math.min(pide, tope - 1.4)), dur = 1.05;
  pasar(e, 'embiste'); e.yaw = cara; e.ataqueActual = { tipo: 'embestida', dur, yaw: cara, queda, choca: tope - 1.4 <= pide };
  e.telegrafo = G.vfx.telegrafoRecto(e.pos.x, e.pos.z, { largo: queda + 1.5, ancho: 3.6, yaw: cara, dur, color: e.def.jefe.color });
  clip(e, 'Attack', { unaVez: true, reiniciar: true, fundido: 0.15, velocidad: 0.5 }); if (G.audio) G.audio.carga();
}

function invocar(G, e) {
  e.llamadas = (e.llamadas || 0) + 1; e.invulnerable = true; pasar(e, 'llama'); if (G.audio) G.audio.rugido(); if (G.al.golpeJefe) G.al.golpeJefe('rugido'); if (G.al.llama) G.al.llama(e);
  for (let k = 0; k < 3; k++) {
    const a = e.yaw + (k - 1) * 0.9, r = G.situar ? [6, 4, 2.4].find(d => G._pisable(e, e.pos.x + Math.sin(a) * d, e.pos.z + Math.cos(a) * d)) : 6, x = e.pos.x + Math.sin(a) * r, z = e.pos.z + Math.cos(a) * r;
    if (!r || (!G._pisable(e, e.pos.x + Math.sin(a) * 2, e.pos.z + Math.cos(a) * 2) && k !== 1)) continue;
    const q = G.crear(e.def.siervo || 'sorrel', x, z, {}); q.secuaz = e; if (G.situar) { G.situar(q, { x, y: e.ySuelo ?? e.pos.y, z }); q.dormita = false; } // en una mazmorra
     q.estado = 'persigue'; q.vida = q.vidaMax = Math.round(q.vidaMax * 0.7); G.vfx.onda(x, z, { radio: 3, dur: 0.5, color: e.def.jefe.color });
  }
}
