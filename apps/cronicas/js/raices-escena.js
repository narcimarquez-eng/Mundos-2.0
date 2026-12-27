// Las Raíces Hondas, bajo Cantalba: tres campanas mudas que se hacen sonar de un tiro, la esquirla sobre la sima y Silvan, que toca la
// flauta. Lo común a las mazmorras de los pueblos está en mazmorra-natal.js; las reglas y la gente, en natal.js; los pasos, en origenes.js;
// cómo pelea Silvan, en bestias-ia.js (truco «flauta»). Con la historia ya contada (o con otro héroe) queda lo que ronda las salas y sus cofres.
import * as THREE from 'three';
import { E_ } from './mazmorra-escena.js';
import { MazmorraNatal } from './mazmorra-natal.js';
import { CAMPANA, CAMPANAS, centroDe } from './natal.js';
import { tocarMarca } from './origenes.js';
import { ESCENAS } from './escenas.js';
import { BESTIAS } from './bestiario.js';
import { marear } from './bestias-ia.js';

const DATOS = {
  plano: new URL('../mundo/raices-hondas.plano.json', import.meta.url).href, color: '#8ee05a', polvo: '#b8d88a', toques: 'campanas', modelos: ['mozo'],
  bajando: 'Bajando entre las raíces', falla: 'La tierra ha cedido: vuelve a intentarlo', salir: 'Subir al Árbol Madre', reja: 'Abrir la despensa', falta: 'Una despensa vieja: falta la llave',
  sinLlave: 'Hace falta su llave. Los de Cantalba la guardaban en la capilla', hallada: 'La llave de la despensa vieja', leyenda: '🔔 campana · ◈ cofre',
  abre: 'Las raíces de la entrada se apartan. Alguien quiere que bajes', escuchar: 'Escuchar entre las raíces', tapada: 'Las raíces tapan la entrada. Detrás, muy abajo, alguien toca la flauta',
  ultimo: 'Una flauta, lejos. Y tres campanas viejas, mudas, colgadas de las raíces', consuelo: 'Aquí abajo aún queda algo escondido',
  oleada: '¡Strigores! Suben de la sima a por la esquirla', tras: 'Al fondo se han soltado unas raíces. La flauta suena más cerca', fin: ['La flauta calla', 'Alguien se despereza al fondo de la sala'],
  otraVez: 'La flauta te ha llevado hasta la entrada. Allí abajo sigue tocando', despierta: 'Despiertas entre las raíces, a la entrada', enDuelo: 'Si toca la flauta, dispara a una campana',
  donde: { sima: ['La Sima', 'Las raíces no tocan fondo'], sala: ['La Sala de la Savia', 'Aquí se estaba quieto hasta el aire'] }, calma: 'Lo que dejaron aquí los primeros de Cantalba', quieta: 'Aquí abajo ya solo se oye el agua'
};

export class Raices extends MazmorraNatal {
  constructor(A, mapa = A.ctx.lugar) { super(A, mapa, DATOS); this.campanas = []; this.raigones = []; }
  _crearTapon() { return enredo(3, 3.4, 13, 5); }
  _agarre() { return puno(); }
  _cierre() { return enredo(3, 3.1, 11, 9); }
  _aprieta(k, ve) { const g = this.agarre; g.visible = k > 0.02 && ve; g.scale.set(1 + (1 - k) * 0.7, Math.max(0.03, k), 1 + (1 - k) * 0.7); }
  _tapada() { this.A.audio.flauta(0.12); }

  _montarSuyo(maz, P) {
    const J = this.sala, cj = centroDe(J);
    const cuelga = (e, q, n) => { const p = maz.punto(q), b = campana(Math.max(0.6, e.alto - CAMPANA.alto - 0.3)); b.g.position.set(p.x, p.y + CAMPANA.alto, p.z); b.g.rotation.y = n * 1.3; this._pon(b.g); const o = new THREE.Vector3(p.x, p.y + CAMPANA.alto - 0.35, p.z); o.facil = 0.4; return { ...b, n, sala: e.id, p: o, t: 0, giro: 0, fase: n }; };
    this.campanas = this.salas.map((e, i) => cuelga(e, centroDe(e), i)).concat([-1, 1].map((s, i) => cuelga(J, { ...cj, z: cj.z + s * 7 }, i + 3)));
    const datosIvo = this.A._modelosGente.mozo; if (datosIvo) this.gente.poner({ id: 'ivo', nombre: 'Ivo, hermano de Aelis', modelo: 'mozo', datos: datosIvo, alto: 0.92, papel: 'quieto', x: this.centroSala.x - 11, z: this.centroSala.z, mira: [this.centroSala.x, this.centroSala.z] });
    this.raigones = P.espacios.filter(e => e.tipo === 'sala').map(e => { const m = raigones(e); m.position.copy(maz.punto({ x: 0, z: 0, piso: e.piso })); m.userData.sala = e.id; return this._pon(m); });
  }
  _alEntrar() { this._tFlauta = 2; }
  _alPoblar(l) { for (const b of this.campanas) b.t = 0; super._alPoblar(l); }
  _ponerJefe(c) { const e = this.G.poner('silvan', { ...c }); return Object.assign(e, { velado: true, invulnerable: true, capitan: 'silvan', nombre: 'Silvan, Sátiro del Bosque Negro', yaw: Math.PI }); }
  _presenta() { return { plano: { alto: 1.9, plano: 0.62, lejos: 0.46 }, escena: ESCENAS.silvan, region: ['Silvan', BESTIAS.silvan.jefe.region], consejo: 'Cuando toque la flauta, haz sonar una campana', suena: () => this.A.audio.flauta(0.3) }; }
  _diceVelo() { return this.G.duelo ? 'Las raíces no se apartarán mientras uno de los dos siga en pie' : this._es('campanas') ? 'Raíces apretadas como dedos. Al otro lado suena la flauta' : 'Las raíces aún no ceden'; }

  // --- Campanas ----------------------------------------------------------------------
  // Las que se pueden acertar ahora: las que suenan y están a la vista
  objetivosLanza() { const p = this.A.jugador.pos; return this.campanas.filter(b => b.t <= 0 && this._sirve(b) && this._ve(b.sala) && Math.abs(b.p.y - p.y) < 8 && this.G.libre(p, { x: b.p.x, y: b.p.y - 1.6, z: b.p.z })).map(b => b.p); }
  _sirve(b) { return b.n > 2 ? !!this.G.duelo : true; }
  impactoLanza(q) { const b = this.campanas.find(o => o.t <= 0 && Math.hypot(o.p.x - q.x, o.p.y - q.y, o.p.z - q.z) < CAMPANA.toca); if (!b) return false; this._tocar(b); return true; }
  _tocar(b) {
    const A = this.A; b.giro = 1; b.t = this.G.duelo ? CAMPANA.duelo : CAMPANA.muda;
    A.audio.campanada(1 - (b.n % 3) * 0.12); A.vfx.onda(b.p.x, b.p.z, { radio: 11, dur: 0.9, color: '#ffe08a' }); A.vfx.emitir(b.p.x, b.p.y, b.p.z, { n: 30, color: '#ffe08a', vel: 4, vida: 0.9, tam: 0.22 }); A.camAv.sacudir(0.25);
    let callo = false; for (const e of this.G.lista) if (!e.muerto && e.esp === b.sala && !e.velado) { if (e === this.jefe) { if (e.estado === 'flauta') callo = marear(this.G, e); } else marear(this.G, e); }
    if (this.G.duelo) A.hud.aviso(callo ? '¡La campana lo ha callado! Ahora' : 'No estaba tocando: guarda la otra para cuando empiece', callo ? 2 : 2.6);
    if (b.n < 3) this._toque(b.n, CAMPANAS[b.n], tocarMarca, 'Han vuelto a sonar las tres');
  }
  _porTocar() { const h = this.A.partida.prologo.hechas; return this.campanas.filter(b => b.n < 3 && !h.includes(b.n)).map(b => this.maz.punto(centroDe(this.salas[b.n]))); }

  // --- Cada fotograma, dentro -----------------------------------------------------------
  _suyo(dt, dtJ) {
    const A = this.A, p = A.jugador.pos, x = this.x, ve = i => this._ve(i);
    const toca = this.jefe && this.jefe.estado === 'flauta'; for (const r of this.raigones) r.visible = ve(r.userData.sala);
    for (const b of this.campanas) {
      b.p.tira = toca ? 0.22 : 0.6; // mientras toca, el tiro se va a la campana
      if (b.t > 0 && (b.t -= dtJ) <= 0 && this.G.duelo && b.n > 2) A.audio.cristal(1);
      b.g.visible = ve(b.sala); b.giro = Math.max(0, b.giro - dt * 0.28); b.fase += dt * 5.2; b.eje.rotation.z = Math.sin(b.fase) * (0.02 + b.giro * 0.5); b.lengua.rotation.z = Math.sin(b.fase + 1.1) * (0.03 + b.giro * 0.7);
      const viva = b.t <= 0 && this._sirve(b) && (this.G.duelo || (x && x.tipo === 'campanas' && !A.partida.prologo.hechas.includes(b.n))); b.luz.visible = !!viva; if (viva) b.luz.material.opacity = 0.2 + 0.12 * Math.sin(this.t * 3 + b.n);
    }
    // Ivo, hasta que se lo llevan a casa
    this.gente.grupo.visible = !!x && !this._pasado('rescate') && ve(this.sala.id); if (this.gente.grupo.visible) this.gente.actualizar(dt, { pos: p, camara: A.camara });
    // la flauta se oye por toda la mazmorra, más cuanto más cerca
    if (this.jefe && !this.jefe.muerto && !this.G.duelo && A.estado === 'juego' && (this._tFlauta -= dt) <= 0) { this._tFlauta = 9 + Math.random() * 5; A.audio.flauta(Math.max(0.05, 0.3 - Math.hypot(p.x - this.centroSala.x, p.z - this.centroSala.z) / 240)); }
  }
  // Silvan empieza a tocar, acaba o lo callan (bestias-ia.js)
  flauta(e, empieza) { const A = this.A; if (!empieza) return; A.audio.flauta(0.32); A.hud.aviso('¡Está tocando! Se cura y despierta las raíces: dispara a una campana 🔔', 3.4); }

  // --- Ivo, y lo que se señala ------------------------------------------------------------
  _cerca(p) {
    const h = this._es('rescate') && this.gente.lista[0]; if (h && Math.hypot(h.x - p.x, h.z - p.z) < 2.8) return { tipo: 'cripta', que: 'ivo', texto: E_ + 'Despertar a Ivo' };
    return super._cerca(p);
  }
  usar(o) { if (o.que === 'ivo') this._enPaz(); else super.usar(o); }
  _metaSuya(x) { const h = x.tipo === 'rescate' && this.gente.lista[0]; return h ? { icono: '🪶', p: new THREE.Vector3(h.x + 1.2, h.y, h.z) } : null; }
  _marcas(add) { if (this.G.duelo) for (const b of this.campanas) if (b.n > 2 && b.t <= 0) add('b-' + b.n, '🔔', b.p.x, b.p.z); }
  _iconos(pon, loc, piso, ha) {
    const H = this._es('campanas') ? this.A.partida.prologo.hechas : [0, 1, 2]; for (const b of this.campanas) if (ha(b.sala)) pon('🔔', loc(b.p), b.n < 3 && H.includes(b.n)); super._iconos(pon, loc, piso, ha);
  }
  _desmontarCosas() { this.campanas = []; this.raigones = []; super._desmontarCosas(); }
}

// ---- Piezas ----
const azar = s => () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; };
const corteza = () => new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: 0.95 });
// Une tubos en una sola malla
function tubos(l, lados = 6) {
  const pos = [], nor = [], idx = [];
  for (const [pts, r] of l) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r, lados), b = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(i + b); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, corteza()); m.castShadow = m.receiveShadow = true; return m;
}
// Raíces cruzadas que cierran un hueco de ese ancho y alto; crecen desde el suelo
function enredo(ancho, alto, n, semilla) {
  const R = azar(semilla), l = []; for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n - 0.5) * ancho, b = a + (R() - 0.5) * 1.6, z = () => (R() - 0.5) * 0.45; l.push([[new THREE.Vector3(a * 1.05, -0.3, z()), new THREE.Vector3(a + (R() - 0.5) * 0.7, alto * 0.33, z()), new THREE.Vector3((a + b) / 2 + (R() - 0.5) * 0.7, alto * 0.66, z()), new THREE.Vector3(b, alto, z())], 0.07 + R() * 0.12]); }
  for (let k = 0; k < 4; k++) { const y = alto * (0.2 + k * 0.2); l.push([[new THREE.Vector3(-ancho / 2, y, 0.1), new THREE.Vector3(-ancho / 6, y + (R() - 0.5) * 0.9, 0.25), new THREE.Vector3(ancho / 6, y + (R() - 0.5) * 0.9, 0.25), new THREE.Vector3(ancho / 2, y + (R() - 0.5) * 0.5, 0.1)], 0.06 + R() * 0.07]); }
  const g = new THREE.Group(); g.add(tubos(l)); return g;
}
// Las raíces que han entrado en una sala: bajan pegadas a los muros, lejos de las puertas, y algunas cuelgan del techo
function raigones(e) {
  const R = azar(e.id * 7 + 11), l = [], V = (x, y, z) => new THREE.Vector3(x, y, z), H = e.alto;
  for (const [x0, z0, x1, z1] of e.rects.slice(0, 1)) {
    for (const [cx, cz, sx, sz] of [[x0, z0, 1, 1], [x1, z0, -1, 1], [x1, z1, -1, -1], [x0, z1, 1, -1]]) for (let k = 0; k < 3; k++) { // en cada rincón, tres que se abren
      const u = R() < 0.5, a = 0.5 + R() * 2.2, b = a + 0.4 + R() * 1.6, p = (t, y, d) => (u ? V(cx + sx * t, y, cz + sz * d) : V(cx + sx * d, y, cz + sz * t));
      l.push([[p(a * 0.4, H * 0.92, 0.5), p(a * 0.7, H * 0.6, 0.22), p(a, H * 0.3, 0.2 + R() * 0.1), p(b, 0.12, 0.3 + R() * 0.3), p(b + 0.9 + R(), -0.12, 0.7 + R() * 0.8)], 0.08 + R() * 0.13]);
    }
    for (let k = 0; k < 7; k++) { const x = x0 + 1.5 + R() * (x1 - x0 - 3), z = z0 + 1.5 + R() * (z1 - z0 - 3), h = H * (0.62 + R() * 0.16); l.push([[V(x, H * 1.02, z), V(x + (R() - 0.5), H * 0.92, z + (R() - 0.5)), V(x + (R() - 0.5) * 1.4, (H + h) / 2, z + (R() - 0.5) * 1.4), V(x + (R() - 0.5) * 1.8, h, z + (R() - 0.5) * 1.8)], 0.03 + R() * 0.05]); }
  }
  const m = tubos(l, 5); m.castShadow = false; return m;
}
// El puño que aprieta la esquirla: dedos que salen del suelo y se cierran encima
function puno() {
  const R = azar(3), l = []; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + R() * 0.3, s = Math.sin(a), c = Math.cos(a), t = a + 0.7 + R() * 0.5; l.push([[new THREE.Vector3(s * 1.5, -0.25, c * 1.5), new THREE.Vector3(s * 1.05, 0.7, c * 1.05), new THREE.Vector3(Math.sin(t) * 0.62, 1.35 + R() * 0.3, Math.cos(t) * 0.62), new THREE.Vector3(Math.sin(t + 0.8) * 0.16, 1.95 + R() * 0.25, Math.cos(t + 0.8) * 0.16)], 0.09 + R() * 0.05]); }
  const g = new THREE.Group(); g.add(tubos(l)); return g;
}
// Una campana de bronce que cuelga de una raíz. largo: hasta el techo. El origen, donde se sujeta
function campana(largo) {
  const g = new THREE.Group(), eje = new THREE.Group(), lengua = new THREE.Group(), bronce = new THREE.MeshStandardMaterial({ color: '#a87a38', metalness: 0.75, roughness: 0.42, side: THREE.DoubleSide, emissive: '#3a2408', emissiveIntensity: 0.6 });
  const perfil = [[0.05, 0], [0.2, -0.03], [0.27, -0.14], [0.3, -0.36], [0.36, -0.58], [0.48, -0.74], [0.5, -0.78], [0.45, -0.77]].map(([x, y]) => new THREE.Vector2(x, y));
  const c = new THREE.Mesh(new THREE.LatheGeometry(perfil, 22), bronce); c.castShadow = true; eje.add(c); eje.add(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 12).translate(0, 0.05, 0), bronce));
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8).translate(0, -0.7, 0), new THREE.MeshStandardMaterial({ color: '#4a4440', metalness: 0.6, roughness: 0.5 })), v = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 5).translate(0, -0.34, 0), h.material); lengua.add(h, v); lengua.position.y = -0.06; eje.add(lengua);
  const luz = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12).translate(0, -0.4, 0), new THREE.MeshBasicMaterial({ color: '#ffd36a', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(luz);
  g.add(eje, tubos([[[new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0.12, largo * 0.35, 0.05), new THREE.Vector3(-0.1, largo * 0.7, -0.06), new THREE.Vector3(0.05, largo + 0.3, 0)], 0.05], [[new THREE.Vector3(0.04, 0.1, 0.03), new THREE.Vector3(-0.1, largo * 0.4, 0.1), new THREE.Vector3(0.14, largo * 0.75, 0), new THREE.Vector3(0.3, largo + 0.3, 0.1)], 0.035]]));
  return { g, eje, lengua, luz };
}
