// La Guardia Baja, bajo la fortaleza de Altaguarda: la guarnición de Vharek sigue en su puesto porque nadie la relevó. Tres cadenas (una
// por sala, con su guardia en formación) sostienen la jaula de la esquirla; Malrec, su capitán, manda aún; y en su sala está el libro donde
// se firma el relevo. Lo común está en mazmorra-natal.js; las reglas y la gente, en natal.js; los pasos, en origenes.js; cómo aguanta su
// coraza, en bestias-ia.js (filtroCoraza). Con el relevo hecho (o con otro héroe) solo rondan las gárgolas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { E_ } from './mazmorra-escena.js';
import { MazmorraNatal } from './mazmorra-natal.js';
import { CADENAS, LAMPARA, centroDe, formacion } from './natal.js';
import { tocarMarca } from './origenes.js';
import { ESCENAS } from './escenas.js';
import { BESTIAS } from './bestiario.js';
import { marear } from './bestias-ia.js';

const LUZ = '#ffb45a';
const DATOS = {
  plano: new URL('../mundo/guardia-baja.plano.json', import.meta.url).href, color: '#8fb4e8', polvo: '#b8b4a8', toques: 'cadenas',
  bajando: 'Bajando a la guardia', falla: 'El rastrillo se ha atascado: vuelve a intentarlo', salir: 'Subir al patio', reja: 'Abrir la armería', falta: 'La armería: falta la llave',
  sinLlave: 'Hace falta su llave. La guarda quien vigila la entrada', hallada: 'La llave de la armería', leyenda: '⛓ cadena · ◈ cofre',
  abre: 'El rastrillo sube solo. Abajo, alguien ha dado una orden', escuchar: 'Escuchar tras el rastrillo', tapada: 'Un rastrillo echado. Detrás, muy abajo, pasos que van y vienen. Siempre los mismos',
  ultimo: 'Pasos en la oscuridad, a compás. Tres cadenas sostienen algo en el foso', consuelo: 'La guardia se ha ido. Las estatuas, no',
  oleada: '«¡A la esquirla!» Vienen en fila: atraviésalos de una vez', tras: 'Se ha levantado el rastrillo del fondo. Alguien os ha oído', fin: ['La coraza cae vacía', 'Junto al trono hay un libro abierto'],
  otraVez: 'Has caído. Te han dejado en la entrada: la ordenanza no permite rematar', despierta: 'Despiertas en el cuerpo de guardia', enDuelo: 'Su coraza lo aguanta casi todo: suéltale una lámpara encima ⛓',
  donde: { sima: ['El Foso', 'Aquí se bajaba a quien dormía de guardia'], sala: ['La Sala del Capitán', 'El libro sigue abierto por el mismo día'] }, calma: 'Lo que dejó aquí la guardia de Vharek', quieta: 'Aquí abajo ya no da órdenes nadie'
};

export class Guardia extends MazmorraNatal {
  constructor(A, mapa = A.ctx.lugar) { super(A, mapa, DATOS); this.cadenas = []; this.lamparas = []; this.firmes = []; }
  _crearTapon() { return rastrillo(3.1, 3.5); }
  _cierre() { return rastrillo(3, 3.1); }
  _agarre() { return jaula(Math.max(3, this.sima.alto - 2.3)); }
  _aprieta(k, ve) { const g = this.agarre; g.visible = k > 0.02 && ve; g.position.y = this.centroSima.y + (1 - k) * 4.5; }
  _tapada() { this.A.audio.impactoMetal(false); }

  _montarSuyo(maz) {
    const hierro = metal('#5c5a58'); this.cadenas = this.salas.map((e, n) => {
      const p = maz.punto(centroDe(e)), g = new THREE.Group(), c = cadena(e.alto + 0.4, hierro), luz = halo(0.7); g.add(c, luz, argolla(hierro)); luz.position.y = 1.25; g.position.copy(p); this._pon(g);
      const o = new THREE.Vector3(p.x, p.y + 1.5, p.z); o.facil = 0.5; return { n, g, c, luz, p: o, x: p.x, y: p.y, z: p.z, sala: e.id, k: 0 };
    });
    // las lámparas de la sala del capitán: cada una sobre su círculo, con el contrapeso por fuera
    const c = centroDe(this.sala), alto = Math.min(LAMPARA.alto, this.sala.alto - 2);
    this.lamparas = [[0, -5], [0, 5], [-5.4, 0], [5.4, 0]].map(([dx, dz], n) => {
      const l = Math.hypot(dx, dz), en = q => { const p = maz.punto(q); p.y = maz.alturaSueloBajo(p.x, p.y + 1.2, p.z, 0.3, 1.2).altura; return p; }, p = en({ ...c, x: c.x + dx, z: c.z + dz }), a = en({ ...c, x: c.x + dx * (1 + LAMPARA.lejos / l), z: c.z + dz * (1 + LAMPARA.lejos / l) });
      const g = lampara(hierro), cuelga = cadena(this.sala.alto - alto, hierro), cable = cadena(alto + 0.2, hierro), marca = circulo(LAMPARA.radio), pie = new THREE.Group(), luz = halo(0.6);
      g.position.set(p.x, p.y + alto, p.z); cuelga.position.y = 0.1; g.add(cuelga); cable.scale.set(0.7, 1, 0.7); luz.position.y = 1.1; pie.add(argolla(hierro), cable, luz); pie.position.copy(a); marca.position.set(p.x, p.y + 0.05, p.z);
      this._pon(g); this._pon(pie); this._pon(marca); const o = new THREE.Vector3(p.x, p.y + alto, p.z); o.facil = 0.7;
      return { n, g, marca, pie, luz, x: p.x, z: p.z, y: p.y, a, alto, p: o, t: 0, que: 'arriba' };
    });
    const m = maz.punto({ ...c, x: c.x - 10, z: c.z - 1.8 }); m.y = maz.alturaSueloBajo(m.x, m.y + 1.2, m.z, 0.3, 1.2).altura; this.libro = { ...atril(), x: m.x, y: m.y, z: m.z }; this.libro.g.position.copy(m); this.libro.g.rotation.y = Math.PI / 2; this._pon(this.libro.g);
  }
  _solidos() { const l = this.libro; return l ? [{ x: l.x, y: l.y, z: l.z, r: 0.75 }] : []; }

  // --- La guardia, en formación hasta que cae su cadena o alguien les pega ----------------
  _alPoblar(l) {
    this.firmes = []; for (const c of this.cadenas) c.k = this.x && !this.hechas.includes(c.n) ? 0 : 1; for (const q of this.lamparas) { q.que = 'arriba'; q.t = 0; }
    this.salas.forEach((e, n) => {
      const suyos = l.filter(q => q.n === n), sitio = formacion(e, this.maz.plano.puertas.filter(p => p.sala === e.id || (this.maz.rej.puertas.find(r => r.id === p.id).lados || []).includes(e.id)), suyos.length);
      suyos.forEach((q, i) => {
        if (q.tipo === 'mordek') { this.G.poner(q.tipo, q, {}); return; }
        const g = this.G.poner(q.tipo, sitio[i], {}); Object.assign(g, { velado: true, firme: true, yaw: sitio[i].yaw, n }); this.firmes.push(g);
      });
    });
  }
  _descansen(n, dicho) {
    const l = this.firmes.filter(e => e.n === n && e.firme && !e.muerto); if (!l.length) return; for (const e of l) { e.firme = e.velado = false; if (e.estado === 'patrulla') this.G._levantar(e); }
    this.A.audio.impactoMetal(true); if (dicho) this.A.hud.aviso(dicho, 2.4);
  }
  _ponerJefe(c) { const e = this.G.poner('sir_malrec', { ...c }); return Object.assign(e, { velado: true, firme: true, invulnerable: true, capitan: 'sir_malrec', nombre: 'Malrec, capitán de la Guardia', yaw: Math.PI / 2 }); }
  _presenta() { return { plano: { alto: 2.1, plano: 0.72, lejos: 0.5 }, escena: ESCENAS.malrec, region: ['Malrec', BESTIAS.sir_malrec.jefe.region], consejo: 'Su coraza lo para casi todo. Llévalo bajo una lámpara y suelta su cadena ⛓', suena: () => this.A.audio.campanada(0.7) }; }
  _diceVelo() { return this.G.duelo ? 'El rastrillo no se levanta hasta que uno de los dos caiga' : this._es('cadenas') ? 'Un rastrillo. Al otro lado, alguien pasa lista a media voz' : 'El rastrillo sigue echado'; }

  // --- Cadenas y lámparas ------------------------------------------------------------------
  _viva(c) { const x = this.x; return !!x && x.tipo === 'cadenas' && !this.A.partida.prologo.hechas.includes(c.n); }
  _lista(l) { return !!this.G.duelo && l.que === 'arriba'; }
  objetivosLanza() {
    const p = this.A.jugador.pos, ve = o => Math.abs(o.y - p.y) < 8 && this.G.libre(p, { x: o.x, y: o.y - 1.6, z: o.z });
    return this.cadenas.filter(c => this._viva(c) && this._ve(c.sala) && ve(c.p)).map(c => c.p).concat(this.lamparas.filter(l => this._lista(l) && ve(l.p)).map(l => l.p));
  }
  impactoLanza(q) {
    const c = this.cadenas.find(o => this._viva(o) && Math.hypot(o.x - q.x, o.z - q.z) < 0.8 && q.y > o.y && q.y < o.y + 5); if (c) { this._cortar(c); return true; }
    const l = this.lamparas.find(o => this._lista(o) && Math.hypot(o.p.x - q.x, o.p.y - q.y, o.p.z - q.z) < 1.3); if (l) { this._soltar(l); return true; } return false;
  }
  _cortar(c) {
    const A = this.A; A.audio.impactoMetal(true); A.camAv.sacudir(0.35); A.vfx.emitir(c.x, c.y + 1.3, c.z, { n: 40, color: '#ffd9a0', vel: 5, vida: 0.7, tam: 0.18, gravedad: 9 });
    this._toque(c.n, CADENAS[c.n], tocarMarca, 'La jaula ha subido'); this._descansen(c.n, '«¿Quién va?»');
  }
  _soltar(l) { l.que = 'cae'; l.t = 0; this.A.audio.impactoMetal(false); this.A.vfx.emitir(l.a.x, l.a.y + 1, l.a.z, { n: 20, color: '#ffd9a0', vel: 4, vida: 0.5, tam: 0.16, gravedad: 9 }); }
  _golpeLampara(l) {
    const A = this.A, G = this.G, en = (p, r) => Math.hypot(p.x - l.x, p.z - l.z) < r; let dio = false;
    A.audio.impactoMetal(true); A.audio.onda(); A.camAv.sacudir(0.7); A.vfx.onda(l.x, l.z, { radio: LAMPARA.radio + 1, dur: 0.4, color: LUZ }); A.vfx.emitir(l.x, l.y + 0.4, l.z, { n: 70, color: LUZ, vel: 6, subida: 2, vida: 0.8, tam: 0.26, gravedad: 7 });
    for (const e of [...G.lista]) if (!e.muerto && !e.velado && Math.abs((e.ySuelo ?? e.pos.y) - l.y) < 1.5 && en(e.pos, LAMPARA.radio + (e === this.jefe ? 0.6 : 0.2))) {
      if (e !== this.jefe) { G.golpear(e, LAMPARA.dano, 'onda', l); continue; }
      if (e.invulnerable) continue; marear(G, e); if (e.estado === 'mareado') { e.tEstado = -1.6; dio = true; A.hitStop = 0.14; } G.golpear(e, LAMPARA.suya, 'onda', l);
    }
    if (en(A.jugador.pos, LAMPARA.radio * 0.8)) A.danarJugador(8, l, 'aplastar');
    A.hud.aviso(dio ? '¡La coraza se ha abierto! Ahora' : 'No estaba debajo. Volverán a izarla', dio ? 2.2 : 2);
  }
  _porTocar() { return this.cadenas.filter(c => this._viva(c)).map(c => new THREE.Vector3(c.x, c.y, c.z)); }

  // --- Cada fotograma, dentro -----------------------------------------------------------
  _suyo(dt, dtJ) {
    const A = this.A, late = 0.5 + 0.5 * Math.sin(this.t * 3.4);
    for (const c of this.cadenas) {
      const viva = this._viva(c); c.k = Math.min(1, Math.max(0, c.k + (!this.x || (this.x && !viva && this.hechas.includes(c.n)) ? dt * 0.8 : 0)));
      c.g.visible = this._ve(c.sala); c.c.position.y = c.k * 0.75 * this.salas[c.n].alto; c.c.rotation.z = Math.sin(this.t * 1.3 + c.n) * 0.008 * (1 + c.k * 3); c.luz.visible = viva; if (viva) c.luz.material.opacity = 0.4 + 0.35 * late;
    }
    const duelo = !!this.G.duelo, ve = this._ve(this.sala.id);
    for (const l of this.lamparas) {
      l.t += dtJ; let y = l.alto;
      if (l.que === 'cae') { y = l.alto - (l.alto - 0.35) * Math.min(1, (l.t / LAMPARA.cae) ** 2); if (l.t >= LAMPARA.cae) { l.que = 'abajo'; this._golpeLampara(l); } }
      else if (l.que === 'abajo') { const k = Math.max(0, (l.t - 4) / (LAMPARA.iza - 4)); y = 0.35 + (l.alto - 0.35) * Math.min(1, k); if (l.t >= LAMPARA.iza) { l.que = 'arriba'; if (duelo) A.audio.cristal(1); } }
      l.g.position.y = l.y + y; l.g.rotation.y = this.t * 0.05 + l.n; l.g.visible = l.pie.visible = ve; const si = duelo && l.que === 'arriba'; l.marca.visible = ve && si; l.luz.visible = si; if (si) { l.luz.material.opacity = 0.4 + 0.35 * late; l.marca.material.opacity = 0.16 + 0.14 * late; }
    }
    for (const e of this.firmes) if (e.firme && !e.muerto && (e.estado !== 'patrulla' || e.vida < e.vidaMax)) this._descansen(e.n, '«¡Alto a la guardia!»');
    if (this.jefe && this.jefe.firme && !this.jefe.velado) this.jefe.firme = false;
    const b = this.libro; b.g.visible = ve; b.luz.visible = this._es('relevo'); if (b.luz.visible) b.luz.material.opacity = 0.4 + 0.35 * late;
  }

  // --- Lo que se puede tocar --------------------------------------------------------------
  _cerca(p) {
    const en = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r && Math.abs(q.y - p.y) < 2.5;
    const c = this.cadenas.find(q => this._viva(q) && en(q, 2.1)); if (c) return { tipo: 'cripta', que: 'cadena', c, texto: E_ + 'Cortar la cadena' };
    const l = this.lamparas.find(q => this._lista(q) && en(q.a, 2.2)); if (l) return { tipo: 'cripta', que: 'lampara', l, texto: E_ + 'Soltar la lámpara' };
    if (this._es('relevo') && en(this.libro, 2.4)) return { tipo: 'cripta', que: 'libro', texto: E_ + 'Firmar el relevo' };
    return super._cerca(p);
  }
  usar(o) {
    if (o.que === 'cadena') this._cortar(o.c); else if (o.que === 'lampara') this._soltar(o.l);
    else if (o.que === 'libro') { const A = this.A, b = this.libro; A.audio.campanada(0.8); A.vfx.emitir(b.x, b.y + 1.2, b.z, { n: 60, color: '#cfe0ff', vel: 1.4, subida: 2.2, vida: 1.8, tam: 0.26 }); this._enPaz(); } else super.usar(o);
  }
  _metaSuya(x) { return x.tipo === 'relevo' ? { icono: x.icono, p: new THREE.Vector3(this.libro.x + 1.2, this.libro.y, this.libro.z) } : null; }
  _marcas(add) { if (this.G.duelo) for (const l of this.lamparas) if (l.que === 'arriba') add('l-' + l.n, '⛓', l.a.x, l.a.z); }
  _iconos(pon, loc, piso, ha) {
    for (const c of this.cadenas) if (ha(c.sala) && this.x) pon('⛓', loc(c.p), this.hechas.includes(c.n)); if (this._es('relevo') && ha(this.sala.id)) pon('📖', loc(this.libro.g.position)); super._iconos(pon, loc, piso, ha);
  }
  _desmontarCosas() { this.cadenas = []; this.lamparas = []; this.firmes = []; super._desmontarCosas(); this.libro = null; }
}

// ---- Piezas (las usa también caja-escena.js) ----
export const metal = (c, o) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.7, roughness: 0.5, emissive: '#1c1a18', emissiveIntensity: 0.6, ...o });
let _brillo = null; // un resplandor suave que mira siempre a la cámara
const brillo = () => { if (_brillo) return _brillo; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (_brillo = new THREE.CanvasTexture(c)); };
export const halo = r => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo(), color: '#ffd36a', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(r * 3.4); return s; };
export const malla = (l, m) => { const q = new THREE.Mesh(mergeGeometries(l.map(g => g.index ? g.toNonIndexed() : g)), m); for (const g of l) g.dispose(); q.castShadow = q.receiveShadow = true; return q; };
// Eslabones alternos, del suelo hacia arriba. Cada uno se suelta por separado, así que el material es siempre una copia
export function cadena(largo, m) { const l = []; for (let y = 0.1, k = 0; y < largo; y += 0.2, k++) l.push(new THREE.TorusGeometry(0.085, 0.026, 4, 8).scale(0.8, 1.55, 1).rotateY(k % 2 ? Math.PI / 2 : 0).translate(0, y, 0)); return malla(l, m.clone()); }
function argolla(m) { return malla([new THREE.CylinderGeometry(0.34, 0.42, 0.16, 10).translate(0, 0.08, 0), new THREE.TorusGeometry(0.17, 0.045, 6, 14).translate(0, 0.28, 0)], m.clone()); }
// Barras con punta y travesaños. El origen, abajo en el centro
function rastrillo(ancho, alto) {
  const l = [], n = Math.round(ancho / 0.36); for (let k = 0; k <= n; k++) { const x = (k / n - 0.5) * (ancho - 0.1); l.push(new THREE.BoxGeometry(0.085, alto - 0.18, 0.085).translate(x, alto / 2 + 0.09, 0), new THREE.ConeGeometry(0.075, 0.2, 4).rotateX(Math.PI).translate(x, 0.1, 0)); }
  for (let y = 0.5; y < alto; y += 0.62) l.push(new THREE.BoxGeometry(ancho, 0.09, 0.06).translate(0, y, 0.05)); const g = new THREE.Group(); g.add(malla(l, metal('#4a4644', { roughness: 0.62 }))); return g;
}
// La jaula de la esquirla, colgada de tres cadenas. largo: de su techo al de la sala
function jaula(largo) {
  const l = [], R = 0.95, H = 2.1, g = new THREE.Group(), m = metal('#55504c'); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, x = Math.cos(a), z = Math.sin(a); l.push(new THREE.CylinderGeometry(0.03, 0.03, H, 5).translate(x * R, H / 2, z * R), new THREE.CylinderGeometry(0.025, 0.03, 1.05, 5).rotateZ(1.18).rotateY(-a).translate(x * R / 2, H + 0.18, z * R / 2)); }
  for (const y of [0.05, H * 0.5, H]) l.push(new THREE.TorusGeometry(R, 0.045, 5, 24).rotateX(Math.PI / 2).translate(0, y, 0)); g.add(malla(l, m));
  for (let k = 0; k < 3; k++) { const c = cadena(largo, m), a = k * 2.094; c.position.set(Math.cos(a) * 0.5, H + 0.15, Math.sin(a) * 0.5); g.add(c); } return g;
}
// Corona de hierro con velas, de las que pesan
function lampara(m) {
  const g = new THREE.Group(), l = [new THREE.TorusGeometry(1.5, 0.09, 6, 28).rotateX(Math.PI / 2), new THREE.TorusGeometry(0.75, 0.06, 6, 20).rotateX(Math.PI / 2).translate(0, 0.32, 0), new THREE.CylinderGeometry(0.2, 0.32, 0.5, 8), new THREE.ConeGeometry(0.2, 0.5, 8).rotateX(Math.PI).translate(0, -0.45, 0)], v = [], f = [];
  for (let k = 0; k < 4; k++) l.push(new THREE.BoxGeometry(3, 0.09, 0.09).rotateY(k * Math.PI / 4)); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, x = Math.cos(a) * 1.5, z = Math.sin(a) * 1.5; l.push(new THREE.CylinderGeometry(0.12, 0.06, 0.08, 8).translate(x, 0.12, z)); v.push(new THREE.CylinderGeometry(0.05, 0.055, 0.24, 6).translate(x, 0.28, z)); f.push(new THREE.SphereGeometry(0.06, 6, 5).scale(0.8, 1.9, 0.8).translate(x, 0.5, z)); }
  g.add(malla(l, m.clone()), malla(v, new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.8, emissive: '#6a4a20', emissiveIntensity: 0.6 }))); const q = malla(f, new THREE.MeshBasicMaterial({ color: new THREE.Color(LUZ).multiplyScalar(2.2), toneMapped: false })); q.castShadow = false; g.add(q); return g;
}
const circulo = r => { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.16, r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: LUZ, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); m.renderOrder = 2; return m; };
// El libro de guardia, abierto en su atril
function atril() {
  const g = new THREE.Group(), madera = new THREE.MeshStandardMaterial({ color: '#4a3220', roughness: 0.8 }), hoja = new THREE.MeshStandardMaterial({ color: '#e6dabc', roughness: 0.9, emissive: '#5a4a30', emissiveIntensity: 0.45, side: THREE.DoubleSide }), luz = halo(0.75), t = 0.5;
  g.add(malla([new THREE.CylinderGeometry(0.34, 0.42, 0.12, 8).translate(0, 0.06, 0), new THREE.CylinderGeometry(0.08, 0.12, 1, 8).translate(0, 0.6, 0), new THREE.BoxGeometry(0.86, 0.06, 0.6).rotateX(t).translate(0, 1.14, 0)], madera));
  g.add(malla([-1, 1].map(s => new THREE.PlaneGeometry(0.36, 0.46).rotateX(-Math.PI / 2).rotateZ(s * 0.12).translate(s * 0.19, 0.06, 0).rotateX(t).translate(0, 1.16, 0)), hoja)); const r = []; for (const s of [-1, 1]) for (let k = 0; k < 7; k++) r.push(new THREE.BoxGeometry(0.26, 0.004, 0.012).translate(s * 0.19, 0.09, -0.17 + k * 0.05).rotateX(t).translate(0, 1.165, 0)); g.add(malla(r, new THREE.MeshStandardMaterial({ color: '#3a2a1a', roughness: 1 })));
  luz.position.y = 1.3; g.add(luz); return { g, luz };
}
