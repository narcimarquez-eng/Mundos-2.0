// Los otros tres héroes, peleando a tu lado: en las rondas del Corro (corro-escena.js) y, con los doce votos, en la cumbre (aventura.js). Van a
// por el enemigo que quede libre, se llevan a alguno detrás y, cada tanto, hacen lo suyo (auxilios.js). Nunca caen: hincan la rodilla y siguen.
// G: el juego (ModoAventura). Modelo y arma de cada uno son los de la partida, como en companeros.js.
import { ModeloAnimado, cargarModelo } from './modelos.js';
import { piezas } from './arsenal.js';
import { traerPiezas, Manos } from './arsenal-escena.js';
import { modeloDe, armaDe } from './armaduras.js';
import { CLIPS_HEROE } from './jugador.js';
import { habilidadesDe } from './habilidades.js';
import { NOMBRE, VOZ_HEROE, ORIGENES } from './origenes.js';
import { AUXILIOS, PEGA, AGUANTE, RODILLA, quienAyuda } from './auxilios.js';

const RECORTE = { radio: 1.4, alto: 1.2, distancia: { movil: 80, equilibrado: 110, cinematografico: 140 } }, VEL = 5.8, LEJOS = 9.5;
const ANGULO = [2.2, -2.2, 3.1]; // por dónde rodea cada uno a su enemigo, respecto a ti: nunca se te cruzan delante
const giro = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class Aliados {
  constructor(G) { this.G = G; this.lista = []; this.pelean = false; this._ampara = 0; this._vez = 0; this.pega = PEGA; }
  quienes() { return Object.keys(ORIGENES).filter(k => k !== this.G.personaje); }
  // Modelos y armas, para tenerlos antes de empezar. Devuelve los datos de los que hay
  async traer(p = this.G.partida || this.G.guardado) {
    return (await Promise.all(this.quienes().map(async id => { const [datos, arma] = await Promise.all([cargarModelo(modeloDe(p, id)).catch(() => null), traerPiezas(piezas(p, id))]); return datos && { id, datos, arma, clave: modeloDe(p, id) }; }))).filter(Boolean);
  }
  // Los pone en sitios: [{ x, z, mira: [x, z] }]
  poner(l, sitios) {
    this.quitar(); const G = this.G, p = G.partida || G.guardado;
    l.forEach(({ id, datos, arma }, i) => {
      const s = sitios[i], m = new ModeloAnimado(datos), y = G.E.alturaEn(G.esc, s.x, s.z), yaw = Math.atan2(s.mira[0] - s.x, s.mira[1] - s.z), tipo = armaDe(p, id);
      m.raiz.userData.recorte = RECORTE; m.reproducir('Idle'); m.actualizar(Math.random() * 3); G.scene.add(m.raiz);
      this.lista.push({ id, i, m, manos: arma ? new Manos(m, arma) : null, C: { ...CLIPS_HEROE, ...datos.def.animacion }, tipo, tiro: tipo === 'arco' || tipo === 'baston', color: AUXILIOS[id].color, pos: { x: s.x, y, z: s.z }, yaw, sitio: s, vel: 0, espera: 0.6 + i * 0.5, turno: i, golpes: 0, rodilla: 0, gesto: 0, recarga: 8 + i * 5, ataque: null });
      m.raiz.position.set(s.x, y, s.z); m.raiz.rotation.y = yaw;
    });
  }
  quitar() { for (const c of this.lista) { if (c.manos) c.manos.quitar(); this.G.scene.remove(c.m.raiz); c.m.destruir(); } this.lista.length = 0; this._soltarRivales(); this.pelean = false; this._ampara = 0; }
  // si: a pelear; no: cada uno a su sitio
  pelear(si, sitios) { this.pelean = si; this._ampara = 0; if (sitios) this.lista.forEach((c, i) => { c.sitio = sitios[i]; }); if (!si) this._soltarRivales(); for (const c of this.lista) { c.golpes = c.rodilla = 0; c.ataque = null; } }
  _soltarRivales() { if (this.G.enemigos) for (const e of this.G.enemigos.lista) e.rival = null; }
  ampara() { return this._ampara > 0; }

  // Un enemigo ha alcanzado a uno de ellos (enemigos.js, `contra`)
  golpeado(c) {
    if (c.rodilla > 0 || !this.lista.includes(c)) return; const V = this.G.vfx; V.chispas({ x: c.pos.x, y: c.pos.y + 1.2, z: c.pos.z }, c.color, 8);
    if (++c.golpes < AGUANTE) { if (!c.ataque) { c.m.reproducir('Hit', { unaVez: true, reiniciar: true, fundido: 0.06, velocidad: 1.4 }); c.gesto = 0.4; } return; }
    c.golpes = 0; c.rodilla = RODILLA; c.ataque = null; c.m.reproducir('Hit', { unaVez: true, reiniciar: true, fundido: 0.12, velocidad: 0.3 });
    for (const e of this.G.enemigos.lista) if (e.rival === c) e.rival = null;
    this.G.hud.aviso(`${NOMBRE[c.id]} hinca la rodilla`, 1.8);
  }

  actualizar(dt) {
    if (!this.lista.length) return; const G = this.G, vivos = this.pelean ? G.enemigos.lista.filter(e => !e.muerto && !['nace', 'dormido'].includes(e.estado)) : [];
    if (this._ampara > 0) { this._ampara -= dt; const p = G.jugador.pos; if (Math.random() < dt * 40) { const a = Math.random() * 6.283; G.vfx.emitir(p.x + Math.sin(a) * 1.3, p.y + 0.3, p.z + Math.cos(a) * 1.3, { color: AUXILIOS.draconico.color, vel: 0.2, subida: 1.8, vida: 0.7, tam: 0.2 }); } }
    if (this.pelean) { this._repartir(vivos, dt); this._ayudar(vivos, dt); }
    for (const c of this.lista) this._uno(c, vivos, dt);
  }

  // Cada uno se lleva a un enemigo; siempre queda alguno para ti, y si le pegas tú, vuelve contigo
  _repartir(vivos, dt) {
    let sueltos = 0; for (const e of vivos) { if (e.provoca > 0) { e.provoca -= dt; e.rival = null; } if (!e.rival) sueltos++; }
    if ((this._vez -= dt) > 0) return; this._vez = 0.8;
    for (const c of this.lista) {
      if (sueltos < 2) return; if (c.tiro || c.rodilla > 0 || vivos.some(e => e.rival === c)) continue;
      const e = vivos.filter(e => !e.rival && !(e.provoca > 0) && e.def.bestia && !e.def.jefe && ['persigue', 'patrulla'].includes(e.estado)).sort((a, b) => Math.hypot(a.pos.x - c.pos.x, a.pos.z - c.pos.z) - Math.hypot(b.pos.x - c.pos.x, b.pos.z - c.pos.z))[0];
      if (e) { e.rival = c; sueltos--; }
    }
  }

  _ayudar(vivos, dt) {
    const G = this.G, J = G.jugador.pos, j = G.j; if (G.estado !== 'juego' || j.muerto) return;
    for (const c of this.lista) if (c.recarga > 0) c.recarga -= dt;
    if ((this._tAyuda = (this._tAyuda || 0) - dt) > 0) return; this._tAyuda = 0.4;
    const d = e => Math.hypot(e.pos.x - J.x, e.pos.z - J.z), cerca = vivos.filter(e => d(e) < 9), libre = this.lista.filter(c => c.recarga <= 0 && !(c.rodilla > 0) && !c.ataque);
    const k = quienAyuda(libre.map(c => c.id), { vida: j.vida / j.vidaMax, cerca: cerca.length, alguien: vivos.some(e => !e.invulnerable) }); if (!k) return;
    const c = this.lista.find(q => q.id === k), A = AUXILIOS[k], V = G.vfx, h = habilidadesDe(c.tipo)[+A.clip[1] - 1]; c.recarga = A.recarga; this._tAyuda = 3.5; // de una en una
    c.m.reproducir(A.clip, { unaVez: true, reiniciar: true, fundido: 0.1, velocidad: h.vel, desde: h.desde }); c.gesto = 1.1;
    if (k === 'vitral') { j.vida = Math.min(j.vidaMax, j.vida + A.cura); V.columna(J.x, J.y, J.z, { color: A.color, radio: 1.2, alto: 7 }); V.emitir(J.x, J.y + 1, J.z, { n: 40, color: A.color, vel: 1.4, subida: 2, vida: 1.1, tam: 0.25, dispersion: 0.8 }); G.audio.cristal(4); }
    if (k === 'draconico') { this._ampara = A.dura; V.onda(J.x, J.z, { radio: 3.4, dur: 0.5, color: A.color }); G.audio.impactoMetal(true); }
    if (k === 'arquera') { for (const e of vivos.sort((a, b) => d(a) - d(b)).slice(0, A.cuantos)) { V.caida(c.pos.x, c.pos.y + 1.5, c.pos.z, { color: A.color, dur: 0.22, gordo: 0.9, hasta: { x: e.pos.x, y: e.pos.y + 1.1, z: e.pos.z }, fin: () => { if (G.enemigos) G.enemigos.enfriar(e, A.k, A.dura); V.onda(e.pos.x, e.pos.z, { radio: 2, dur: 0.35, color: A.color }); } }); } G.audio.flecha(); }
    if (k === 'sombra') { const e = G.fijado && !G.fijado.muerto ? G.fijado : vivos.filter(e => !e.invulnerable).sort((a, b) => d(a) - d(b))[0]; if (!e) return; e.marca = A.dura; V.emitir(c.pos.x, c.pos.y + 1, c.pos.z, { n: 24, color: A.color, vel: 2, vida: 0.5, tam: 0.3 }); V.onda(e.pos.x, e.pos.z, { radio: 2.4, dur: 0.45, color: A.color }); V.corte(e.pos.x, e.pos.y + 1.2, e.pos.z, c.yaw, { color: A.color, radio: 2, arco: 2.6 }); G.audio.tajo(2, true); }
    const f = A.frases[c.dicho = ((c.dicho ?? -1) + 1) % A.frases.length]; G.hud.aviso(`${NOMBRE[k]}: ${A.nombre}`, 2.2); G.audio.voz('aliado', f, VOZ_HEROE[k], { volumen: 0.4 });
  }

  _uno(c, vivos, dt) {
    const G = this.G, J = G.jugador.pos, p = c.pos, C = c.C; if (c.gesto > 0) c.gesto -= dt;
    let e = null; if (c.rodilla > 0) c.rodilla -= dt; else if (vivos.length) e = this._blanco(c, vivos);
    if (c.ataque) { // el golpe ya lanzado
      const a = c.ataque; a.t += dt; c.yaw += giro(Math.atan2(a.e.pos.x - p.x, a.e.pos.z - p.z), c.yaw) * Math.min(1, dt * 12);
      if (!a.dado && a.t >= a.en) { a.dado = true; this._pegar(c, a.e); } if (a.t >= a.fin) c.ataque = null;
    } else if (!(c.rodilla > 0) && !(c.gesto > 0)) {
      let mx = c.sitio.x, mz = c.sitio.z, cara = Math.atan2(c.sitio.mira[0] - p.x, c.sitio.mira[1] - p.z), corre = false, llega = 0.35;
      if (e) {
        const dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz) || 1, avisa = e.telegrafo && e.rival !== c && e.def.dano >= 24, quiere = avisa ? 12 : c.tiro ? LEJOS + e.radio : 1.5 + e.radio;
        // rodea al enemigo por el lado contrario al tuyo; si avisa un golpe gordo, se aparta
        const a = e.rival === c || c.tiro || avisa ? Math.atan2(dx, dz) : Math.atan2(J.x - e.pos.x, J.z - e.pos.z) + ANGULO[c.i]; mx = e.pos.x + Math.sin(a) * quiere; mz = e.pos.z + Math.cos(a) * quiere; cara = Math.atan2(-dx, -dz); corre = true; llega = c.tiro ? 2 : 0.5;
        c.espera -= dt; if (c.espera <= 0 && !avisa && !e.invulnerable && d < quiere + (c.tiro ? 6 : 1.1)) { this._atacar(c, e); c.vel = 0; }
      } else if (this.pelean) { const a = Math.atan2(p.x - J.x, p.z - J.z), d = Math.hypot(p.x - J.x, p.z - J.z); if (d > 6 || d < 2) { mx = J.x + Math.sin(a) * 4; mz = J.z + Math.cos(a) * 4; } else { mx = p.x; mz = p.z; } cara = Math.atan2(J.x - p.x, J.z - p.z); llega = 1; }
      if (!c.ataque) {
        const q = G.nav && G.nav.lista && !this.sinNav ? G.nav.guiar(c, p, { x: mx, z: mz }) : { x: mx, z: mz }, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), falta = Math.hypot(mx - p.x, mz - p.z), va = falta > (c.vel > 0.2 ? 0.25 : llega);
        const v = va ? (corre || this.pelean || falta > 5 ? VEL : 1.7) : 0; c.vel += (v - c.vel) * Math.min(1, dt * 8);
        if (va && d > 0.01) { const s = Math.min(d, c.vel * dt); p.x += dx / d * s; p.z += dz / d * s; } else if (!va) c.vel = 0;
        c.yaw += giro(va && !(e && falta < 2) ? Math.atan2(dx, dz) : cara, c.yaw) * Math.min(1, dt * 9);
        const M = C.marcha; c.m.reproducir(c.vel > M.corre ? 'run' : c.vel > 0.4 ? 'Walk' : 'Idle', { fundido: 0.2, velocidad: c.vel > M.corre ? Math.min(M.topeCorrer, Math.max(0.6, c.vel / M.correr)) : c.vel > 0.4 ? Math.min(M.topeAndar, Math.max(0.7, c.vel / M.andar)) : 1 });
      }
    }
    this._apartar(c); if (this.limite) this.limite(p); p.y += (G.E.alturaEn(G.esc, p.x, p.z) - p.y) * Math.min(1, dt * 14);
    c.m.raiz.position.set(p.x, p.y, p.z); c.m.raiz.rotation.y = c.yaw; c.m.actualizar(dt); if (c.manos) c.manos.actualizar(dt);
  }
  // Ni unos encima de otros, ni encima de ti
  _apartar(c) {
    const p = c.pos, J = this.G.jugador.pos, f = (x, z, r) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < r) { p.x += (d ? dx / d : 1) * (r - d) * 0.5; p.z += (d ? dz / d : 0) * (r - d) * 0.5; } };
    for (const q of this.lista) if (q !== c) f(q.pos.x, q.pos.z, 1); f(J.x, J.z, 0.95);
  }
  // Su enemigo: el que lo persigue; si no, el más cercano, y mejor si no es el tuyo
  _blanco(c, vivos) {
    if (c.e && !c.e.muerto && vivos.includes(c.e) && (c.tCambia = (c.tCambia || 0) - 1) > 0 && !vivos.some(e => e.rival === c && e !== c.e)) return c.e;
    c.tCambia = 60; let m = null, bn = 1e9; for (const e of vivos) { const n = Math.hypot(e.pos.x - c.pos.x, e.pos.z - c.pos.z) + (e.rival === c ? -40 : e.rival ? 6 : 0) + this.lista.filter(q => q !== c && q.e === e).length * 7; if (n < bn) { bn = n; m = e; } } return (c.e = m);
  }
  _atacar(c, e) {
    const g = c.C.golpes[c.turno++ % c.C.golpes.length], v = g.velocidad || 1; c.espera = this.pega.cada * (0.85 + Math.random() * 0.4);
    c.m.reproducir(g.clip, { unaVez: true, reiniciar: true, fundido: 0.1, velocidad: v, desde: Math.max(0, g.impacto - 0.28 * v) }); c.ataque = { e, t: 0, en: 0.28, fin: c.tiro ? 0.75 : 0.62, dado: false };
  }
  _pegar(c, e) {
    const G = this.G, V = G.vfx, p = c.pos; if (e.muerto) return; const da = () => { if (G.enemigos && !e.muerto && !e.invulnerable) G.enemigos.golpear(e, this.pega.dano, 'guardia', p); };
    if (c.tiro) { V.caida(p.x + Math.sin(c.yaw) * 0.6, p.y + 1.4, p.z + Math.cos(c.yaw) * 0.6, { color: c.color, dur: 0.2, gordo: 0.5, hasta: { x: e.pos.x, y: e.pos.y + Math.min(2.4, e.modelo.userData.altura * 0.6), z: e.pos.z }, fin: da }); return; }
    V.corte(p.x, p.y + 1.15, p.z, c.yaw, { color: c.color, radio: 1.9, arco: 2.1, lado: c.turno % 2 ? 1 : -1 }); if (Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < e.radio + 2.9) da();
  }
}
