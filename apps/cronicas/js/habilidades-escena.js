// Ejecuta en la escena las habilidades del héroe (reglas y números en habilidades.js): busca a quién van, mueve al héroe, reparte
// el daño y dibuja los efectos. G: el juego (ModoAventura o ModoRegion); sirve igual en el reino, en el valle y en la Cripta.
import * as THREE from 'three';
import { habilidadesDe, faltaHabilidad, usarHabilidad, duracion, momento, ICONO_ARMA } from './habilidades.js';
import { danoHabilidad, ganarEsencia, porLaEspalda } from './estado.js';
import { crearFlecha } from './enemigos.js';
import { aprendidas, COMO_SE_APRENDE } from './origenes.js';

const giro = a => Math.atan2(Math.sin(a), Math.cos(a));
// El mismo color más hondo: los efectos suman luz y, con el del icono, sobre la hierba salen blancos o amarillos
const HONDO = {}, _c = new THREE.Color(), _hsl = {};
const hondo = c => HONDO[c] || (HONDO[c] = (_c.set(c).getHSL(_hsl), '#' + _c.setHSL(_hsl.h, 1, 0.4).getHexString()));
const DURA_QUEMA = 3, VEL_MAX = 34;

export class HabilidadesHeroe {
  constructor(G) { this.G = G; this.ondas = []; this.lluvias = []; this.rayo = null; this._v = new THREE.Vector3(); this._visto = null; this.espera = null; }

  // i: 0, 1 o 2. Empieza la habilidad si se puede
  pulsar(i) {
    const G = this.G, ju = G.jugador, j = G.j, falta = faltaHabilidad(j, i);
    if (i >= aprendidas(G.partida)) { G.hud.aviso(COMO_SE_APRENDE[i], 2.2); return false; }
    if (ju.habilidad) { if (ju.habilidad.dur - ju.habilidad.t < 0.4) this.espera = i; return false; } // casi acaba: sale a continuación
    if (ju.dash > 0 || ju.bebiendo > 0 || ju.aturdido > 0 || ju.caido) return false;
    if (falta) { if (falta === 'aliento') G.hud.aviso('Sin aliento…', 0.8); else if (falta === 'recarga') G.hud.aviso(`${habilidadesDe(j.arma)[i].nombre}: ${Math.ceil(j.recargas[i])} s`, 0.8); return false; }
    this.espera = null; const h = usarHabilidad(j, i), objetivo = this._objetivo(h.lejos || 7);
    ju.ataque = null; ju.colaCombo = false; ju.lanzando = 0; ju.vel.x *= 0.3; ju.vel.z *= 0.3;
    ju.habilidad = { h, n: i + 1, t: 0, dur: duracion(h), dado: 0, objetivo, yaw: objetivo ? this._hacia(objetivo) : G.camAv.yaw, impulso: null, tocados: new Set() };
    if (h.tipo === 'golpe' || h.tipo === 'lluvia') { const c = ju.habilidad.centro = this._centro(ju.habilidad); G.vfx.telegrafo(c.x, c.z, { propio: true, radio: h.radio, dur: momento(h, 0) + 0.1, color: hondo(h.color) }); }
    if (['zigzag', 'sombra', 'asalto'].includes(h.tipo) || (h.tipo === 'tajo' && objetivo)) this._rumbo(ju.habilidad); // el tajo también da un paso hasta tenerlo al alcance
    if (G._practica === i) G._practica = null;
    G.hud.aviso(`${h.icono} ${h.nombre}`, 0.9);
    if (h.tipo === 'haz' || h.tipo === 'nova') G.audio.carga(); else if (h.tipo === 'flechas' || G.j.arma === 'arco') G.audio.tensar(); else G.audio.esquiva();
    G.vfx.emitir(ju.pos.x, ju.pos.y + 1.1, ju.pos.z, { n: 26, color: hondo(h.color), vel: 1.6, subida: 1.8, vida: 0.7, tam: 0.22, dispersion: 0.9 });
    return true;
  }

  limpiar() {
    for (const o of this.ondas) this._quitar(o.m); this.ondas.length = 0; this.lluvias.length = 0; this._apagarRayo();
    if (this.G.jugador) this.G.jugador.habilidad = null;
  }

  actualizar(dt) {
    const G = this.G, ju = G.jugador, a = ju.habilidad;
    this._ondas(dt); this._lluvias(dt);
    if (!a) { this._apagarRayo(); return; }
    const h = a.h; a.t += dt;
    if (h.esquiva) { G.j.iframes = Math.max(G.j.iframes, 0.12); if ((a.fant = (a.fant || 0) - dt) <= 0) { a.fant = 0.13; G.vfx.fantasma(ju.modelo, hondo(h.color)); } }
    if (a.objetivo && a.objetivo.muerto) a.objetivo = null;
    this._seguir(a);
    if (h.tipo === 'haz') this._haz(a, dt);
    else while (a.dado < h.golpes.length && a.t >= momento(h, a.dado)) { this._golpe(a, a.dado++); if (['zigzag', 'asalto'].includes(h.tipo) && a.dado < h.golpes.length) this._rumbo(a); }
    if (a.objetivo && !a.tramo && h.tipo !== 'haz') a.yaw = this._hacia(a.objetivo); // lo sigue con la mirada: el golpe va adonde esté
    if (h.tipo === 'haz' || h.tipo === 'nova') { const p = ju.pos; if (Math.random() < dt * 40) G.vfx.emitir(p.x, p.y + 1.4, p.z, { color: hondo(h.color), vel: 2, vida: 0.5, tam: 0.2, dispersion: 1.4 }); }
    if (a.t >= a.dur) { const i = this.espera; ju.habilidad = null; this.espera = null; this._apagarRayo(); if (i != null) this.pulsar(i); }
  }

  // ---- A quién y hacia dónde ----
  _hacia(e) { const p = this.G.jugador.pos; return Math.atan2(e.pos.x - p.x, e.pos.z - p.z); }
  // Lo fijado; si no, quien esté más cerca y más de frente
  _objetivo(lejos, salvo) {
    const G = this.G, ju = G.jugador, d = e => Math.hypot(e.pos.x - ju.pos.x, e.pos.z - ju.pos.z);
    if (!salvo && G.fijado && !G.fijado.muerto && d(G.fijado) < lejos + G.fijado.radio) return G.fijado;
    let mejor = null, nota = Infinity;
    for (const e of G.enemigos.lista) {
      if (e.muerto || e.estado === 'dormido' || (salvo && salvo.has(e))) continue;
      const q = d(e), ang = Math.abs(giro(this._hacia(e) - G.camAv.yaw)); if (q > lejos + e.radio || (!salvo && ang > (q < 5 ? 2 : 0.8)) || Math.abs(e.pos.y - ju.pos.y) > 9 || !G._aLaVista(e)) continue;
      const n = q * (1 + (salvo ? 0 : ang)); if (n < nota) { nota = n; mejor = e; }
    }
    return mejor;
  }
  _centro(a) {
    const G = this.G, p = G.jugador.pos, h = a.h; if (a.objetivo) return { x: a.objetivo.pos.x, z: a.objetivo.pos.z };
    return { x: p.x + Math.sin(a.yaw) * h.delante, z: p.z + Math.cos(a.yaw) * h.delante };
  }
  // El siguiente tramo de una habilidad que se mueve: llega justo para dar el golpe
  _rumbo(a) {
    const ju = this.G.jugador, h = a.h, lado = a.dado % 2 ? 1 : -1;
    if (h.tipo === 'zigzag') { a.objetivo = this._objetivo(h.lejos, a.tocados); if (!a.objetivo && a.tocados.size) { a.tocados.clear(); a.objetivo = this._objetivo(h.lejos, a.tocados); } if (a.objetivo) a.tocados.add(a.objetivo); }
    const e = a.objetivo; if (e) a.yaw = this._hacia(e);
    // sombra: a su espalda; zigzag: se le pasa por un lado
    const dir = e && h.tipo === 'sombra' ? e.yaw + Math.PI : a.yaw + (h.tipo === 'zigzag' ? lado * (e ? 0.5 : 0.7) : 0);
    a.tramo = { dir, fin: momento(h, a.dado) - 0.03, x: ju.pos.x + Math.sin(dir) * h.avance, z: ju.pos.z + Math.cos(dir) * h.avance };
  }
  // Va hacia el final del tramo, que sigue al objetivo si se mueve
  _seguir(a) {
    const q = a.tramo, ju = this.G.jugador, p = ju.pos, h = a.h, e = a.objetivo; if (!q) return;
    const queda = q.fin - a.t; if (queda <= 0) { a.tramo = null; a.impulso = null; ju.vel.x = ju.vel.z = 0; return; }
    let x = q.x, z = q.z;
    if (e) {
      const cerca = e.radio + 1;
      if (h.tipo === 'sombra' || h.tipo === 'zigzag') { x = e.pos.x + Math.sin(q.dir) * (cerca + 0.3); z = e.pos.z + Math.cos(q.dir) * (cerca + 0.3); }
      else { const yaw = a.yaw = this._hacia(e), k = Math.max(0, Math.min(Math.hypot(e.pos.x - p.x, e.pos.z - p.z) - cerca - (h.tipo === 'tajo' ? 1 : 0), 9)); x = p.x + Math.sin(yaw) * k; z = p.z + Math.cos(yaw) * k; }
    } else if (h.tipo === 'tajo') return;
    const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1, v = Math.min(VEL_MAX, l / Math.max(0.03, queda)); a.impulso = { x: dx / l * v, z: dz / l * v };
  }

  // ---- Daño ----
  _dar(e, dano, h, o = {}) {
    const G = this.G; if (e.muerto || (!o.lejos && !G._alcanza(e))) return false;
    const ju = G.jugador, detras = G.j.espalda > 1 && !o.lejos && (h.tipo === 'sombra' || porLaEspalda(e.yaw, e.pos.x - ju.pos.x, e.pos.z - ju.pos.z)), d = Math.max(1, Math.round(danoHabilidad(G.j, dano) * (detras ? G.j.espalda : 1) * G.cripta.mult(e)));
    G.enemigos.clave = h.id; const ok = G.enemigos.golpear(e, d, G.j.arma === 'baston' ? 'lanza' : 'espada', o.desde || ju.pos, detras); G.enemigos.clave = null; // con qué habilidad (reflejo.js)
    if (!ok) return false;
    ganarEsencia(G.j, 2);
    if (h.quema) G.enemigos.quemar(e, d * h.quema, DURA_QUEMA);
    if (h.frio) G.enemigos.enfriar(e, h.frio, h.dura);
    return true;
  }
  _enDisco(x, z, r, fn) { let n = 0; for (const e of this.G.enemigos.lista) if (!e.muerto && Math.hypot(e.pos.x - x, e.pos.z - z) < r + e.radio && fn(e)) n++; return n; }
  // Los cristales que protegen al jefe final también se rompen así (uno cada vez)
  _enlace(x, y, z, r) { const re = this.G.mundo.golpearEnlace(this._v.set(x, y, z), r); if (re) this.G._resultadoEnlace(re); }
  _temblor(n, k = 0.35) { const G = this.G; if (n) G.hitStop = Math.max(G.hitStop || 0, 0.06); G.camAv.sacudir(n ? k : k * 0.5); }

  _golpe(a, k) {
    const G = this.G, ju = G.jugador, p = ju.pos, h = a.h, sc = G.j.sobrecarga > 0, f = { x: Math.sin(a.yaw), z: Math.cos(a.yaw) };
    if (['tajo', 'asalto', 'zigzag', 'sombra'].includes(h.tipo)) {
      if (a.objetivo) a.yaw = this._hacia(a.objetivo);
      ju.yaw = h.tipo === 'zigzag' ? ju.yaw : a.yaw;
      G.vfx.corte(p.x, p.y + 1.15, p.z, a.yaw, { color: hondo(h.color), radio: h.alcance * 0.95, arco: h.arco, lado: k % 2 ? -1 : 1, inclina: h.alcance > 4 ? 0.08 : 0.3 }); G.audio.tajo(Math.min(2, k), sc);
      G.enemigos.cortarFlechas(p, 3); G.enemigos.reflejarOrbes(p, a.yaw, 3.4);
      const n = this._enDisco(p.x, p.z, h.alcance, e => Math.abs(e.pos.y - p.y) < 4 && (h.arco > 6 || Math.abs(giro(Math.atan2(e.pos.x - p.x, e.pos.z - p.z) - a.yaw)) < h.arco / 2 || Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < e.radio + 0.7) && this._dar(e, h.dano, h));
      this._enlace(p.x + f.x * 2, p.y + 2.4, p.z + f.z * 2, h.alcance); this._temblor(n);
    } else if (h.tipo === 'onda') {
      const m = G.vfx.mediaLuna(hondo(h.color), h.radio * 1.35); m.position.set(p.x, p.y + 1.1, p.z); m.rotation.y = a.yaw;
      this.ondas.push({ m, f, h, queda: h.alcance, dados: new Set(), enlace: false }); G.audio.tajo(2, true); G.audio.lanza(); this._temblor(0, 0.4);
    } else if (h.tipo === 'golpe' || h.tipo === 'nova') {
      const c = h.tipo === 'nova' ? p : a.centro, y = h.tipo === 'nova' ? p.y : G.vfx.alturaEn(c.x, c.z);
      if (h.columna) G.vfx.columna(c.x, y, c.z, { color: hondo(h.color), radio: h.radio * 0.45, alto: G.cripta.dentro ? 6 : 16 });
      this._estallido(c.x, y, c.z, h.radio, hondo(h.color), true);
      const n = this._enDisco(c.x, c.z, h.radio, e => Math.abs(e.pos.y - y) < 6 && this._dar(e, h.dano, h, { lejos: h.tipo === 'golpe' && h.lejos > 0, desde: c }));
      this._enlace(c.x, y + 2.4, c.z, h.radio); this._temblor(n, 0.8); if (h.tipo === 'nova') { G.audio.sobrecarga(); G.enemigos.cortarFlechas(p, h.radio); }
    } else if (h.tipo === 'flechas') this._flechas(a);
    else if (h.tipo === 'lluvia') {
      const c = a.objetivo && !a.objetivo.muerto ? { x: a.objetivo.pos.x, z: a.objetivo.pos.z } : a.centro;
      this.lluvias.push({ h, x: c.x, z: c.z, t: 0, hechos: 0 }); if (G.j.arma === 'arco') G.audio.flecha(); else G.audio.lanza();
      G.vfx.telegrafo(c.x, c.z, { propio: true, radio: h.radio, dur: h.durante + 0.5, color: hondo(h.color) });
      if (G.j.arma === 'arco') for (let i = 0; i < 5; i++) G.vfx.caida(p.x + f.x * 0.4, p.y + 1.6, p.z + f.z * 0.4, { color: hondo(h.colores[i % 3]), dur: 0.4, hasta: { x: p.x + f.x * 3 + (i - 2) * 0.5, y: p.y + 13, z: p.z + f.z * 3 } });
    }
  }

  _estallido(x, y, z, radio, color, grande) {
    const G = this.G; G.vfx.onda(x, z, { radio: radio * 1.1, dur: grande ? 0.5 : 0.32, color }); G.vfx.destello(this._v.set(x, y + 1.2, z), color, Math.min(5, radio * 1.2));
    G.vfx.emitir(x, y + 0.6, z, { n: grande ? 90 : 22, color, vel: radio * 1.7, vida: grande ? 0.9 : 0.55, tam: grande ? 0.32 : 0.24, gravedad: 3 }); if (grande) G.audio.onda();
  }

  _flechas(a) {
    const G = this.G, ju = G.jugador, h = a.h, origen = new THREE.Vector3(ju.pos.x + Math.sin(a.yaw) * 0.5, ju.pos.y + 1.45, ju.pos.z + Math.cos(a.yaw) * 0.5);
    const meta = a.objetivo && !a.objetivo.muerto ? new THREE.Vector3(a.objetivo.pos.x, a.objetivo.pos.y + a.objetivo.modelo.userData.altura * 0.55, a.objetivo.pos.z) : G._apuntar(true), vel = meta.sub(origen).normalize().multiplyScalar(62);
    for (let i = 0; i < h.flechas; i++) {
      const m = crearFlecha(), v = vel.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, h.flechas > 1 ? (i / (h.flechas - 1) - 0.5) * h.abanico : 0); m.position.copy(origen); m.lookAt(origen.clone().add(v)); G.scene.add(m);
      const dados = new Set();
      G.lanzas.push({ m, vel: v, vida: 0.8, dano: 0, flecha: { paso: 0, contra: false, runa: null }, saltos: 0, dados, color: hondo(h.color), estalla: q => {
        this._estallido(q.x, q.y - 0.8, q.z, h.radio, hondo(h.color), false); if (h.frio) G.audio.cristal(3); else G.audio.fuego();
        this._enDisco(q.x, q.z, h.radio, e => Math.abs(e.pos.y - q.y) < 5 && this._dar(e, h.dano, h, { lejos: true })); } });
    }
    G.audio.flecha(); this._temblor(0, 0.25);
  }

  _ondas(dt) {
    const G = this.G;
    for (let i = this.ondas.length - 1; i >= 0; i--) {
      const o = this.ondas[i], p = o.m.position, h = o.h, paso = 26 * dt, muro = G.cripta.dentro && G.cripta.maz.raycast(p, o.f3 || (o.f3 = new THREE.Vector3(o.f.x, 0, o.f.z)), paso + 0.4);
      p.x += o.f.x * paso; p.z += o.f.z * paso; o.queda -= paso; p.y += (G.vfx.alturaEn(p.x, p.z) + 1.15 - p.y) * Math.min(1, dt * 14);
      o.m.material.opacity = Math.min(0.9, o.queda / 4);
      G.vfx.emitir(p.x, p.y, p.z, { n: 2, color: hondo(h.color), vel: 1.5, vida: 0.4, tam: 0.2, dispersion: h.radio * 1.6, dispY: 0.3 });
      const n = this._enDisco(p.x, p.z, h.radio, e => !o.dados.has(e) && Math.abs(e.pos.y - p.y) < 4.5 && (o.dados.add(e), this._dar(e, h.dano, h, { lejos: true, desde: { x: p.x - o.f.x, z: p.z - o.f.z } })));
      if (n) this._temblor(n, 0.3); if (!o.enlace) { const re = G.mundo.golpearEnlace(this._v.set(p.x, p.y + 1.2, p.z), h.radio + 1); if (re) { o.enlace = true; G._resultadoEnlace(re); } }
      if (o.queda <= 0 || muro) { this._quitar(o.m); this.ondas.splice(i, 1); }
    }
  }
  _quitar(m) { this.G.vfx.grupo.remove(m); m.geometry.dispose(); m.material.dispose(); }

  // Impactos repartidos por la zona; uno de cada dos busca a alguien
  _lluvias(dt) {
    const G = this.G;
    for (let i = this.lluvias.length - 1; i >= 0; i--) {
      const l = this.lluvias[i], h = l.h; l.t += dt;
      while (l.hechos < h.impactos && l.t >= l.hechos / h.impactos * h.durante) {
        const k = l.hechos++, color = hondo(h.colores[k % h.colores.length]), ang = k * 2.4, r = h.radio * Math.sqrt((k + 0.5) / h.impactos) * 0.8; let x = l.x + Math.cos(ang) * r, z = l.z + Math.sin(ang) * r;
        if (k % 2 === 0) { const v = G.enemigos.lista.filter(e => !e.muerto && Math.hypot(e.pos.x - l.x, e.pos.z - l.z) < h.radio + e.radio + 1.5); if (v.length) { const e = v[(k / 2) % v.length]; x = e.pos.x; z = e.pos.z; } }
        const y = G.vfx.alturaEn(x, z), alto = G.cripta.dentro ? 5 : 15, meteoro = h.quema;
        G.vfx.caida(x - (meteoro ? 4 : 0.6), y + alto, z - (meteoro ? 3 : 0.4), { color, dur: 0.38, gordo: meteoro ? 2.4 : 0.8, hasta: { x, y: y + 0.4, z }, fin: () => {
          if (this.G.estado === 'titulo' || !this.G.enemigos) return;
          this._estallido(x, y, z, h.impacto, color, false); if (meteoro) { G.audio.onda(); this._temblor(0, 0.5); } else if (k % 3 === 0) G.audio.cristal(k % 4);
          this._enDisco(x, z, h.impacto, e => Math.abs(e.pos.y - y) < 5 && this._dar(e, h.dano, h, { lejos: true, desde: { x, z } })); if (k % 3 === 0) this._enlace(x, y + 2.4, z, h.impacto + 0.6); } });
      }
      if (l.hechos >= h.impactos) this.lluvias.splice(i, 1);
    }
  }

  // Rayo recto que sale del bastón y gira con la cámara
  _haz(a, dt) {
    const G = this.G, ju = G.jugador, h = a.h, t0 = momento(h, 0); if (a.t < t0) return;
    if (a.t > t0 + h.durante) { this._apagarRayo(); return; }
    const quiere = a.objetivo ? this._hacia(a.objetivo) : G.camAv.yaw; a.yaw += giro(quiere - a.yaw) * Math.min(1, dt * 5);
    const f = this._v.set(Math.sin(a.yaw), 0, Math.cos(a.yaw)), o = new THREE.Vector3(ju.pos.x + f.x * 0.9, ju.pos.y + 1.35, ju.pos.z + f.z * 0.9);
    let y = 0; if (a.objetivo) y = (a.objetivo.pos.y + a.objetivo.modelo.userData.altura * 0.5 - o.y) / Math.max(2, Math.hypot(a.objetivo.pos.x - o.x, a.objetivo.pos.z - o.z)); y = Math.max(-0.7, Math.min(0.7, y));
    let largo = h.alcance; const muro = G.cripta.dentro && G.cripta.maz.raycast(o, f.clone(), largo); if (muro) largo = Math.max(0.5, muro.distancia);
    const fin = new THREE.Vector3(o.x + f.x * largo, o.y + y * largo, o.z + f.z * largo);
    if (!this.rayo) { this.rayo = [G.vfx.haz(hondo(h.color)), G.vfx.haz('#fff6d8')]; G.audio.sobrecarga(); }
    this.rayo.forEach((q, i) => { q.set(o, fin); const g = (i ? 0.7 : 2.1) * (0.85 + Math.random() * 0.3); q.m.scale.x = g; q.m.scale.y = g; });
    G.vfx.emitir(fin.x, fin.y, fin.z, { n: 2, color: hondo(h.color), vel: 4, vida: 0.35, tam: 0.3 });
    const u = Math.random() * largo; G.vfx.emitir(o.x + f.x * u, o.y + y * u, o.z + f.z * u, { color: hondo(h.color), vel: 1.2, vida: 0.4, tam: 0.22, dispersion: 0.5 });
    if (a.dado < h.tics && a.t >= t0 + a.dado * h.durante / h.tics) {
      a.dado++; let n = 0; const fx = f.x, fz = f.z;
      for (const e of G.enemigos.lista) { if (e.muerto) continue; const dx = e.pos.x - o.x, dz = e.pos.z - o.z, s = dx * fx + dz * fz, yy = o.y + y * s; if (s < -0.5 || s > largo + e.radio || Math.abs(dx * fz - dz * fx) > h.radio + e.radio || yy < e.pos.y - 1 || yy > e.pos.y + e.modelo.userData.altura + 1) continue; if (this._dar(e, h.dano, h)) n++; }
      if (n) G.camAv.sacudir(0.16);
      if (a.dado % 2) for (let s = 2; s < largo; s += 2.5) { const re = G.mundo.golpearEnlace(new THREE.Vector3(o.x + fx * s, o.y + y * s + 1, o.z + fz * s), h.radio + 1); if (re) { G._resultadoEnlace(re); break; } }
    }
  }
  _apagarRayo() { if (!this.rayo) return; for (const q of this.rayo) { this.G.vfx.grupo.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); } this.rayo = null; }

  // ---- Botones ----
  olvidar() { this._visto = null; }
  mandos() {
    const G = this.G, j = G.j; if (!j) return;
    const n = aprendidas(G.partida), nueva = G._practica == null ? -1 : G._practica, c0 = `${j.arma}|${n}|${nueva}`;
    if (this._visto !== c0) { this._visto = c0; const l = habilidadesDe(j.arma); G.hud.habilidades(l, n, nueva); if (G.tactil) G.tactil.setHabilidades(l, ICONO_ARMA[j.arma], n, nueva); this._txt = []; }
    habilidadesDe(j.arma).forEach((h, i) => {
      const r = j.recargas[i], k = Math.ceil(r / h.recarga * 40) / 40, s = r > 0 ? String(Math.ceil(r)) : '', c = `${k}|${s}|${j.estamina < h.aliento * 0.5}`;
      if (this._txt[i] === c) return; const lista = this._txt[i] && this._txt[i][0] !== '0' && k === 0; this._txt[i] = c;
      G.hud.recarga(i, k, s, c.endsWith('true'), lista); if (G.tactil) G.tactil.setRecarga(i, k, s, c.endsWith('true'), lista);
    });
  }

  // Un ejemplar de cada material, para que se compile en la carga y no en el primer uso
  muestras(g) {
    const v = this.G.vfx, l = [v.mediaLuna('#fff', 1), v.haz('#fff').m]; for (const m of l) { m.visible = true; m.position.set(0, -500, 0); g.add(m); }
  }
}
