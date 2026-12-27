// El Reflejo: el duelo con que acaba el Corro (corro-escena.js lo crea con la armadura, el arma y las tres habilidades del héroe). Reglas y
// comportamiento, sin Three.js; test/corro.test.js prueba su memoria.
//  · Aprende: el mismo golpe repetido (espada, lanza u onda) lo para. Se le olvida al recibir otro distinto, o si se le deja en paz.
//  · Hace lo mismo que tú, avisado en el suelo. Tras su tercera habilidad se queda sin aliento: es cuando más duele.
// Una habilidad nueva del héroe la sabe hacer sola, por su `tipo` (habilidades.js).
import { habilidadesDe } from './habilidades.js';

export const REFLEJO = { vida: 1900, dano: 21, aprende: 5, olvida: 4.5, para: 0.12, aliento: 2.8, rendido: 1.55, borde: 20.5 };
export const memoriaNueva = () => ({ clave: null, n: 0, t: -99 });
// ¿Para este golpe? clave: 'espada' | 'lanza' | 'onda', o la habilidad (esas no se aprenden: tardan en volver)
export function recordar(m, clave, ahora) {
  const hab = !['espada', 'lanza', 'onda'].includes(clave); if (ahora - m.t > REFLEJO.olvida || m.clave !== clave) { m.n = 0; m.clave = clave; } m.t = ahora;
  return hab ? false : ++m.n > REFLEJO.aprende;
}

const ACENTO = '#9a7bff', pasar = (e, s) => { e.estado = s; e.tEstado = 0; }, clip = (e, n, o) => { const a = e.modelo.userData.anim; if (a) a.reproducir(n, o); };
const cuenta = (G, que, h) => { if (G.al.reflejo) G.al.reflejo(que, h); };

export function golpeReflejo(G, e, dano, fuente) {
  if (e.estado === 'dormido') return 0; if (!['espada', 'lanza', 'onda'].includes(fuente)) return dano; // fuego, trueno…
  if (e.estado === 'rendido') { recordar(e.memoria, G.clave || fuente, e.t); return Math.round(dano * REFLEJO.rendido); }
  if (recordar(e.memoria, G.clave || fuente, e.t)) { cuenta(G, 'para'); G.vfx.onda(e.pos.x, e.pos.z, { radio: 1.8, dur: 0.25, color: ACENTO }); return Math.max(1, Math.round(dano * REFLEJO.para)); }
  if (e.estado === 'persigue' && !(e.tEsquiva > e.t) && Math.random() < 0.3) { // se aparta, como harías tú
    e.tEsquiva = e.t + 5; const a = e.yaw + Math.PI + (Math.random() - 0.5) * 2; e.paso = { x: Math.sin(a), z: Math.cos(a) }; e.invulnerable = true; pasar(e, 'esquiva'); clip(e, 'dodge', { unaVez: true, reiniciar: true, fundido: 0.06, desde: 0.12, velocidad: 2 });
  }
  return dano;
}

// ---- Sus golpes ----
// Cada ataque es una lista de golpes: { en: s desde que empieza, avisa: s antes que se pinta en el suelo, forma: 'arco' | 'disco' | 'linea', … }.
// El sitio se fija al avisar: a partir de ahí se puede esquivar
const mio = { vaA: 'cerca' }, espalda = { vaA: 'espalda' };
export function golpesDe(h) {
  const linea = (o = {}) => ({ en: 0.95, avisa: 0.95, forma: 'linea', largo: Math.min(h.alcance || 17, 17), ancho: 2, k: 1.15, ...o }), arco = (en, o = {}) => ({ en, avisa: 0.55, forma: 'arco', r: Math.min(4.6, (h.alcance || 3) + 0.4), a: 2.7, k: 0.8, ...o });
  switch (h.tipo) {
    case 'onda': return [linea({ ancho: h.radio * 1.6 + 0.8 })];
    case 'haz': return [linea({ en: 1.05, avisa: 1.05, ancho: 2.4, k: 1.3 })];
    case 'flechas': return h.flechas > 1 ? [-0.34, 0, 0.34].map(g => linea({ giro: g, ancho: 1.5, k: 1 })) : [linea({ ancho: 1.7 })];
    case 'golpe': return [{ en: 1.2, avisa: 1.2, forma: 'disco', donde: 'el', r: Math.min(5, h.radio), k: 1.5 }];
    case 'nova': return [{ en: 1.4, avisa: 1.4, forma: 'disco', donde: 'yo', r: Math.min(7, h.radio), k: 1.5 }];
    case 'lluvia': return [0, 1, 2, 3, 4].map(i => ({ en: 0.95 + i * 0.4, avisa: 0.95, forma: 'disco', donde: 'el', r: 2.5, k: 0.9, cae: true }));
    case 'tajo': return [arco(0.95, { avisa: 0.95, r: 5 }), arco(1.65, { r: 5 })];
    case 'sombra': return [arco(0.8, { avisa: 0.65, ...espalda }), arco(1.5)];
    case 'zigzag': return [0.75, 1.35, 1.95].map((t, i) => arco(t, { vaA: i % 2 ? 'dcha' : 'izda', a: 6.3, r: 3 }));
    default: return [0.75, 1.35, 1.95].map(t => arco(t, mio)); // asalto
  }
}
const BASICO = { cuerpo: [{ en: 0.62, avisa: 0.62, forma: 'arco', r: 3.4, a: 2.5, k: 0.8 }], doble: [{ en: 0.6, avisa: 0.6, forma: 'arco', r: 3.4, a: 2.5, k: 0.8 }, { en: 1.15, avisa: 0.45, forma: 'arco', r: 3.6, a: 2.5, k: 0.9, vaA: 'cerca' }], flecha: [{ en: 0.7, avisa: 0.7, forma: 'flecha' }], orbe: [{ en: 0.65, avisa: 0.65, forma: 'orbe' }] };

function empezar(G, e, golpes, h, n) {
  const C = e.clips, g = h ? { clip: 'h' + n, impacto: h.golpes[0] } : C.golpes[(e.nBasico = (e.nBasico || 0) + 1) % C.golpes.length], en = golpes[0].en, v = g.velocidad || 1, sube = Math.min(en, g.impacto / v);
  e.ataqueActual = { golpes: golpes.map(q => ({ ...q })), h, n, color: h ? h.color : ACENTO, fin: golpes.at(-1).en + 0.45, espera: en - sube }; e._clip = { n: g.clip, o: { unaVez: true, reiniciar: true, fundido: 0.12, desde: Math.max(0, g.impacto - sube * v), velocidad: v } };
  pasar(e, 'ataca'); if (h) { cuenta(G, 'habilidad', h); G.vfx.emitir(e.pos.x, e.pos.y + 1.1, e.pos.z, { n: 26, color: h.color, vel: 1.6, subida: 1.8, vida: 0.7, tam: 0.22, dispersion: 0.9 }); }
}
const dentro = (e, x, z) => { const c = e.home, d = Math.hypot(x - c.x, z - c.z), R = REFLEJO.borde; return d <= R ? { x, z } : { x: c.x + (x - c.x) / d * R, z: c.z + (z - c.z) / d * R }; };
function avisar(G, e, q, a, jp) {
  let yaw = Math.atan2(jp.x - e.pos.x, jp.z - e.pos.z); const dur = q.avisa;
  if (q.vaA) { // antes de golpear, se planta a tu lado
    const g = yaw + (q.vaA === 'izda' ? 1.9 : q.vaA === 'dcha' ? -1.9 : q.vaA === 'espalda' ? 0 : Math.PI), d = dentro(e, jp.x + Math.sin(g) * 1.7, jp.z + Math.cos(g) * 1.7); G.vfx.fantasma(e.modelo, a.color);
    if (q.vaA === 'espalda') { e.pos.x = d.x; e.pos.z = d.z; G.vfx.emitir(d.x, e.pos.y + 1, d.z, { n: 30, color: a.color, vel: 2.4, vida: 0.5, tam: 0.3, dispersion: 1 }); } else a.va = { x0: e.pos.x, z0: e.pos.z, ...d, t: 0, dur: dur * 0.6 };
    yaw = Math.atan2(jp.x - d.x, jp.z - d.z); q.x = d.x; q.z = d.z;
  } else if (q.donde === 'el') { q.x = jp.x; q.z = jp.z; } else { q.x = e.pos.x; q.z = e.pos.z; }
  q.yaw = yaw + (q.giro || 0); e.yaw = yaw;
  if (q.forma === 'disco') G.vfx.telegrafo(q.x, q.z, { radio: q.r, dur, color: a.color });
  else if (q.forma === 'arco') G.vfx.telegrafo(q.x, q.z, { radio: q.r, arco: Math.min(6.283, q.a), yaw: q.yaw, dur, color: a.color });
  else if (q.forma === 'linea') G.vfx.telegrafoRecto(q.x, q.z, { largo: q.largo, ancho: q.ancho, yaw: q.yaw, dur, color: a.color });
  else if (q.forma === 'flecha') G.vfx.telegrafoRecto(q.x, q.z, { largo: 15, ancho: 0.8, yaw: q.yaw, dur, color: a.color });
}
function dar(G, e, q, a, jugador) {
  const jp = jugador.pos, dano = e.def.dano * (q.k || 1), V = G.vfx, c = a.color, y = e.pos.y;
  if (q.forma === 'flecha') { G._lanzarFlecha(e, { x: q.x + Math.sin(q.yaw) * 14, y: jp.y + 1.1, z: q.z + Math.cos(q.yaw) * 14 }); if (G.audio) G.audio.flecha(); return; }
  if (q.forma === 'orbe') { G._lanzarOrbe(e, jp, 17); return; }
  if (q.forma === 'linea') {
    const sn = Math.sin(q.yaw), cs = Math.cos(q.yaw), en = p => { const x = p.x - q.x, z = p.z - q.z, t = x * sn + z * cs; return t > -0.5 && t < q.largo + 0.3 && Math.abs(x * cs - z * sn) < q.ancho / 2 + 0.3; };
    if (en(jp)) G.al.danarJugador(dano, e.pos, 'tajo'); else if (jugador.esquiva && en(jugador.esquiva) && G.al.esquivado) G.al.esquivado();
    for (let t = 1; t < q.largo; t += 1.1) V.emitir(q.x + sn * t, y + 1, q.z + cs * t, { n: 5, color: c, vel: 2.4, vida: 0.5, tam: 0.3, dispersion: q.ancho * 0.5, dispY: 0.6 }); V.corte(q.x + sn * 2, y + 1.15, q.z + cs * 2, q.yaw, { color: c, radio: q.ancho, arco: 2.6 }); if (G.audio) G.audio.tajo(2, true); return;
  }
  const yaw0 = e.yaw; e.yaw = q.yaw; G._golpeZona(e, jugador, q.x, q.z, q.r, q.forma === 'arco' && q.a < 6 ? q.a / 2 : null, dano, q.forma === 'disco' && !q.cae ? 'aplastar' : 'tajo'); e.yaw = yaw0;
  if (q.forma === 'arco') { V.corte(q.x, y + 1.15, q.z, q.yaw, { color: c, radio: q.r * 0.95, arco: Math.min(q.a, 6.2), lado: e.nBasico % 2 ? 1 : -1 }); if (G.audio) G.audio.tajo(1, false); return; }
  V.onda(q.x, q.z, { radio: q.r * 1.15, dur: 0.4, color: c }); V.emitir(q.x, y + 0.6, q.z, { n: q.cae ? 24 : 70, color: c, vel: q.r * 1.6, vida: 0.7, tam: 0.3, gravedad: 3 }); if (q.cae) V.caida(q.x - 2, y + 9, q.z - 2, { color: c, dur: 0.16, gordo: 1.8, hasta: { x: q.x, y: y + 0.4, z: q.z } }); else V.columna(q.x, y, q.z, { color: c, radio: q.r * 0.4, alto: 12 });
  if (G.audio) G.audio.onda(); if (!q.cae && G.al.golpeJefe) G.al.golpeJefe('sismo');
}

// Orden de sus ataques: b, un golpe corriente; 1 a 3, sus habilidades. Tras la tercera, sin aliento
const RONDA = ['b', 1, 'b', 2, 'b', 'b', 3];
export function iaReflejo(G, e, dt, jugador, dist, dx, dz) {
  const jp = jugador.pos, cara = Math.atan2(dx, dz), lejos = e.arma === 'arco' || e.arma === 'baston', fase = e.vida > e.vidaMax * 0.5 ? 1 : 2, prisa = fase === 1 ? 1 : 1.2; let vel = 0;
  if (!e.memoria) e.memoria = memoriaNueva();
  if (e.manos) e.manos.actualizar(dt);
  if (fase === 2 && !e.crecido && e.estado === 'persigue') { e.crecido = true; e.turno = RONDA.indexOf(3); cuenta(G, 'crece'); G.vfx.onda(e.pos.x, e.pos.z, { radio: 7, dur: 0.6, color: ACENTO }); if (G.audio) G.audio.rugido(); }
  switch (e.estado) {
    case 'dormido': case 'patrulla': clip(e, 'Idle', { fundido: 0.3 }); break;
    case 'persigue': {
      const quiere = lejos ? 9.5 : 2.6; let mx = 0, mz = 0, nx = dx / (dist || 1), nz = dz / (dist || 1);
      if (dist > quiere + 0.6) { mx = nx; mz = nz; } else if (lejos && dist < 5.5) { mx = -nx; mz = -nz; }
      if (dist < 13 && (e.espera || 0) > 0.25) { const s = Math.sin(e.t * 0.7) > 0 ? 1 : -1; mx += -nz * s * 0.7; mz += nx * s * 0.7; } // ronda, midiéndote
      const l = Math.hypot(mx, mz); if (l > 0.1) { vel = e.def.velPersigue * prisa * (dist > 7 ? 1 : 0.55); const p = dentro(e, e.pos.x + mx / l * vel * dt, e.pos.z + mz / l * vel * dt); e.pos.x = p.x; e.pos.z = p.z; }
      G._girarHacia(e, cara, dt, 9); clip(e, vel > 3.4 ? 'run' : vel > 0.3 ? 'Walk' : 'Idle', { fundido: 0.2, velocidad: vel > 3.4 ? vel / 5.6 : vel > 0.3 ? Math.min(2.4, vel / 1.4) : 1 });
      if ((e.espera = (e.espera ?? 1) - dt) > 0) break;
      const q = RONDA[(e.turno || 0) % RONDA.length], h = q === 'b' ? null : habilidadesDe(e.arma)[q - 1], alcance = h ? (['onda', 'haz', 'flechas'].includes(h.tipo) ? 14 : h.tipo === 'nova' ? 6 : h.tipo === 'tajo' ? 4.2 : 17) : lejos ? 18 : 3.4;
      if (dist > alcance) { if (e.tEstado > 4) { e.turno = (e.turno || 0) + 1; e.tEstado = 0; } break; } // huyen de él: prueba otra cosa
      e.turno = (e.turno || 0) + 1; e.tercera = q === 3;
      empezar(G, e, h ? golpesDe(h) : e.arma === 'arco' ? BASICO.flecha : e.arma === 'baston' ? BASICO.orbe : fase === 2 ? BASICO.doble : BASICO.cuerpo, h, q); break;
    }
    case 'ataca': {
      const a = e.ataqueActual, t = e.tEstado * (fase === 2 ? 1.12 : 1);
      if (e._clip && t >= a.espera) { clip(e, e._clip.n, e._clip.o); e._clip = null; }
      if (a.va) { const v = a.va; v.t += dt; const k = Math.min(1, v.t / v.dur), s = k * k * (3 - 2 * k); e.pos.x = v.x0 + (v.x - v.x0) * s; e.pos.z = v.z0 + (v.z - v.z0) * s; if (k >= 1) a.va = null; }
      for (const q of a.golpes) { if (!q.avisado && t >= q.en - q.avisa) { q.avisado = true; avisar(G, e, q, a, jp); } if (!q.dado && t >= q.en) { q.dado = true; dar(G, e, q, a, jugador); } }
      if (t < a.fin) break;
      e.ataqueActual = null; e.espera = (a.h ? 0.8 : 0.55) / prisa; if (e.tercera) { e.tercera = false; pasar(e, 'rendido'); clip(e, 'Hit', { unaVez: true, reiniciar: true, fundido: 0.15, velocidad: 0.35 }); cuenta(G, 'rendido'); } else pasar(e, 'persigue'); break;
    }
    case 'rendido': if (Math.random() < dt * 20) G.vfx.emitir(e.pos.x, e.pos.y + 1.6, e.pos.z, { color: '#ffffff', vel: 0.5, subida: 1.2, vida: 0.7, tam: 0.18, dispersion: 0.7 }); if (e.tEstado > REFLEJO.aliento) { pasar(e, 'persigue'); e.espera = 0.5; } break;
    case 'esquiva': { const p = dentro(e, e.pos.x + e.paso.x * 13 * dt, e.pos.z + e.paso.z * 13 * dt); e.pos.x = p.x; e.pos.z = p.z; if (e.tEstado > 0.38) { e.invulnerable = false; pasar(e, 'persigue'); e.espera = 0.35; } break; }
    default: pasar(e, 'persigue');
  }
  G._posar(e, dt, vel);
}
