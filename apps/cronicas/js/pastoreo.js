// Las ovejas perdidas de Rosario y Trufa, su perra pastora. Los animales, sus pasos y sus rodeos los pone el motor
// (escena.animales: soltar, guiar, gesto…); aquí está lo que hacen en el juego.
//  · Las ovejas esperan donde se perdieron. Al llamarlas te siguen; si se acerca un enemigo que pelea, se asustan y hay
//    que volver a llamarlas; si te alejas, se quedan pastando. Al llegar al corral del molino, están a salvo.
//  · Trufa te sigue y ladra hacia los enemigos que aún no te han visto y hacia las ovejas que faltan. Con ella, el rebaño
//    va más ligero. No pelea ni la atacan.
import * as THREE from 'three';
import { CORRAL, OVEJAS, ovejasPendientes, encargoListo } from './encargos.js';

export const TRUFA = { oido: 30, olfato: 48, lejos: 38, vel: 12, calla: 9 };
const NOMBRE = { centinela: 'un centinela', acolito: 'un chamán', bestia: 'una bestia', arquero: 'un arquero', lobo: 'lobos', jabali: 'un jabalí', oso: 'un oso', ciervo: 'un ciervo espectral', dragon: 'la dragona' };
const tranquilo = e => e.estado === 'patrulla' || e.estado === 'caza' || e.estado === 'dormido';

// A quién ladrar: el enemigo más cercano que no se ha dado cuenta de que estás. avisados: Map(enemigo → hora del último aviso)
export function amenaza(lista, pos, avisados = new Map(), t = 0, radio = TRUFA.oido) {
  let mejor = null, dm = radio;
  for (const e of lista) {
    if (e.muerto || !tranquilo(e) || e.tipo === 'guardian' || t - (avisados.get(e.manada || e) ?? -99) < 30) continue;
    const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z); if (d < dm) { dm = d; mejor = e; }
  }
  return mejor;
}

export class Pastoreo {
  // al: { aviso(texto, s), oveja(i) }
  constructor({ animales, audio, vfx, alturaEn, aguaEn, al }) {
    Object.assign(this, { animales, audio, vfx, alturaEn, aguaEn, al }); this.ovejas = []; this.perra = null; this.t = 0; this.avisados = new Map(); this.alerta = null; this._lado = new THREE.Vector3(); this._ladra = 0; this._bala = 6; this._quieto = 0;
  }

  // Pone las ovejas y la perra como diga la partida
  sincronizar(partida, pos) {
    const e = partida.encargos.ovejas, faltan = new Set(ovejasPendientes(partida).map(o => o.i)), hay = e.estado !== 'disponible';
    if (!hay || !this.ovejas.length || this.partida !== partida) { this._quitarOvejas(); if (hay) this.ovejas = OVEJAS.map(([x, z], i) => { const f = faltan.has(i), m = this.animales.soltar('oveja', f ? x : CORRAL.x, f ? z : CORRAL.z, { radio: f ? 4 : 9, semilla: 40 + i }); return { i, m, a: !f }; }); }
    const quiere = !!partida.perro;
    if (quiere && !this.perra) { const c = partida.perro === 'contigo' && pos ? pos : CORRAL; this.perra = this.animales.soltar('perro', c.x + 2, c.z + 2, { radio: 5, semilla: 7 }); } else if (!quiere && this.perra) { this.perra.quitar(); this.perra = null; }
    this.partida = partida; this.avisados.clear(); this.alerta = null;
  }

  // La oveja perdida que se puede llamar desde aquí
  cerca(pos) { for (const o of this.ovejas) { const q = o.m.lista[0]; if (q && !o.a && !q.guia && q.estado !== 'huye' && Math.hypot(q.x - pos.x, q.z - pos.z) < 4.5) return o; } return null; }
  llamar(o, pos) { this.animales.guiar(o.m.lista[0], pos, { cerca: 2.4 + this.ovejas.filter(p => p.m.lista[0] && p.m.lista[0].guia).length * 1.3, vel: 6.4 }); this.audio.balido(); }
  // Para la brújula y el mapa
  get perdidas() { return this.ovejas.filter(o => !o.a).map(o => { const q = o.m.lista[0], [x, z] = OVEJAS[o.i]; return { i: o.i, x: q ? q.x : x, z: q ? q.z : z, sigue: !!(q && q.guia) }; }); }

  // j: { pos, yaw, montado, velH }
  actualizar(dt, partida, j, enemigos, { yawCamara = 0, fuera = false } = {}) {
    this.t += dt; const p = j.pos, A = this.animales;
    for (const o of this.ovejas) {
      const q = o.m.lista[0]; if (!q || o.a || !q.guia) continue;
      q.guia.vel = this.perra && partida.perro === 'contigo' ? 7.6 : 6.4;
      if (Math.hypot(q.x - CORRAL.x, q.z - CORRAL.z) < CORRAL.radio) { o.a = true; A.guiar(q, null); o.m.mudar(CORRAL.x, CORRAL.z, 9); this.audio.balido(); if (this.vfx) this.vfx.emitir(q.x, this.alturaEn(q.x, q.z) + 0.8, q.z, { n: 26, color: '#ffe9a8', vel: 2.4, subida: 2, vida: 1, tam: 0.22 }); this.al.oveja(o.i); continue; }
      const malo = enemigos.find(e => !e.muerto && !tranquilo(e) && Math.hypot(e.pos.x - q.x, e.pos.z - q.z) < 6.5);
      if (malo) { A.asustar(q, malo.pos); o.huyo = 4; this.audio.balido(); this.al.aviso('¡La oveja se ha asustado! Vuelve a llamarla cuando pase el peligro', 3); }
      else if (Math.hypot(q.x - p.x, q.z - p.z) > 42) { A.guiar(q, null); o.m.mudar(q.x, q.z, 4); this.al.aviso('Una oveja se ha quedado atrás', 2.4); }
    }
    for (const o of this.ovejas) if (o.huyo > 0 && (o.huyo -= dt) <= 0) { const q = o.m.lista[0]; o.m.mudar(q.x, q.z, 4); } // donde se pare, ahí espera
    if ((this._bala -= dt) <= 0) { this._bala = 7 + Math.random() * 9; if (this.ovejas.some(o => { const q = o.m.lista[0]; return q && Math.hypot(q.x - p.x, q.z - p.z) < 22; })) this.audio.balido(0.5); }
    this._trufa(dt, partida, j, enemigos, yawCamara, fuera);
  }

  _trufa(dt, partida, j, enemigos, yawCamara, fuera) {
    const q = this.perra && this.perra.lista[0]; if (this.alerta && (this.alerta.t -= dt) <= 0) this.alerta = null; if (!q) return;
    const p = j.pos, A = this.animales, contigo = partida.perro === 'contigo' && !fuera;
    if (!contigo) { if (q.guia) { A.guiar(q, null); if (!fuera) this.perra.mudar(CORRAL.x, CORRAL.z, 9); } return; }
    // a un lado y algo atrás, para no estorbar a la cámara ni a la espada
    this._lado.set(p.x - Math.sin(j.yaw) * 1.3 + Math.cos(j.yaw) * 1.7, 0, p.z - Math.cos(j.yaw) * 1.3 - Math.sin(j.yaw) * 1.7);
    if (!q.guia) A.guiar(q, this._lado, { cerca: 1.1, vel: TRUFA.vel });
    q.guia.vel = j.montado ? 15 : TRUFA.vel;
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d > TRUFA.lejos) this._traer(q, p, yawCamara);
    if (q.hace && d > (q.hace.clip === 'Bark' ? 16 : 5.5)) q.hace = null;
    this._ladra -= dt; this._quieto = d < 4 && j.velH < 0.5 ? this._quieto + dt : 0;
    if (this._ladra <= 0) {
      const e = amenaza(enemigos, p, this.avisados, this.t);
      if (e) {
        this.avisados.set(e.manada || e, this.t); this.alerta = { e, t: 7 }; this._decir(q, e.pos, 2); this._ladra = 4;
        this.al.aviso(`Trufa ladra: ${e.nombre || NOMBRE[e.tipo] || 'un enemigo'} cerca`, 2.4); return;
      }
      if (enemigos.some(e => !e.muerto && !tranquilo(e) && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 16)) { this._decir(q, p, 1); this._ladra = 5; return; }
      const o = partida.encargos.ovejas.estado === 'activo' && !encargoListo(partida, 'ovejas') && this.perdidas.filter(o => !o.sigue).map(o => [Math.hypot(o.x - p.x, o.z - p.z), o]).sort((a, b) => a[0] - b[0])[0];
      if (o && o[0] < TRUFA.olfato && o[0] > 6) { this._decir(q, o[1], 1); this._ladra = TRUFA.calla; return; }
    }
    if (this._quieto > 5 && !q.hace) A.gesto(q, 'Graze', 6); // se sienta
  }

  _decir(q, hacia, veces) { this.animales.gesto(q, 'Bark', 1.12 * veces, { x: hacia.x, z: hacia.z }); this.audio.ladrido(veces * 2); }

  // Si se queda lejos, aparece a la espalda de la cámara, en seco y sin escalones
  _traer(q, p, yaw) {
    for (const [d, a] of [[13, 0], [13, 0.5], [13, -0.5], [8, 0.3], [5, 0]]) {
      const x = p.x - Math.sin(yaw + a) * d, z = p.z - Math.cos(yaw + a) * d, y = this.alturaEn(x, z);
      if (d > 5 && (Math.abs(y - p.y) > d * 0.35 || this.aguaEn(x, z) > y + 0.1)) continue;
      q.hace = null; this.animales.colocar(q, x, z, yaw); return;
    }
  }

  _quitarOvejas() { for (const o of this.ovejas) o.m.quitar(); this.ovejas = []; }
  destruir() { this._quitarOvejas(); if (this.perra) this.perra.quitar(); this.perra = null; }
}
