/**
 * Piezas 3D de los pueblos con trazado «villa» (js/pueblo-plano.js): lonja, lavadero, granero, establo, molino, pozos,
 * cruceros, cementerio, parque, huertos, viñas, trigales, corrales, colmenas, tendederos, letreros, macetas, humo…
 *
 * Todo se modela por código y se funde por parcela de CELDA metros y por material: un pueblo entero son unas decenas de
 * órdenes de dibujo, la cámara descarta las parcelas que no ve y los detalles se ocultan a más de LEJOS metros.
 *
 * Para añadir una pieza: una función que reciba un Sitio y use caja/tubo/bola/cono (x a la derecha, z hacia la
 * fachada, y desde el suelo) y su llamada en ZONAS, EDIFICIOS_3D o construirPiezasPueblo.
 */
import { SUELO } from './pueblo-plano.js';
import { levantarCasa, CUERPO, DETALLE } from './pueblo-casas.js';
import { levantarMuralla } from './pueblo-murallas.js';
import { levantarCastillo, levantarFortaleza } from './pueblo-castillo.js';
import { levantarPlaza } from './pueblo-plazas.js';
import { levantarArroyo } from './pueblo-arroyo-piezas.js';
import { levantarIglesia } from './pueblo-iglesias.js';
import { levantarPaseo } from './pueblo-paseos.js';
import { levantarCerca, levantarSeto, cancela, arcoFlorido, bolaBoj } from './pueblo-cercas.js';

const CELDA = 78, LEJOS = 125, LEJOS_CAMPO = 340;
const MENUDO = new Set(['color', 'trim', 'madera', 'hierro', 'brillo', 'agua', 'mMadera', 'mHierro', 'mOscuro']); // de muy lejos no se distinguen: a más de LEJOS_CAMPO no se dibujan ni en lo que se ve siempre
const CELDA_CASAS = 52, LEJOS_CASAS = 78; // las casas van en parcelas más pequeñas: sus detalles solo se dibujan alrededor de la cámara
const TAU = Math.PI * 2;

const COLOR = {
  tierra: '#4a3524', tierra2: '#5b4430', paja: '#c9a24e', paja2: '#b08a3c', saco: '#b59b70', barro: '#a4552f', barro2: '#8c4427',
  hoja: '#4c7a2f', hoja2: '#6a9438', hoja3: '#3a6330', roja: '#b3302a', naranja: '#d9772b', amarilla: '#e0b23a', morada: '#6d3f7a', blanca: '#ece6d8', rosa: '#d98aa0', azul: '#4a6fa0',
  tela: ['#e9e2d2', '#c9d3dc', '#c96f55', '#d9b56a', '#7f9fb5', '#e6d6c2', '#9fae7c'], bandera: ['#b8352c', '#e0b23a', '#3f6f9f', '#4f8a4a', '#e9e2d2'], flores: ['#c93a35', '#e07a9a', '#e8b93a', '#f0ebe0', '#7a4fa0', '#d9622b']
};

const vaiven = q => { const f = ((q % 2) + 2) % 2; return f <= 1 ? f : 2 - f; };
// Copa irregular: una esfera con bultos (la sombra entre ellos va en el color de cada vértice)
function mata(T) {
  const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(x * 8 + z * 5) * Math.cos(y * 7 + x * 3) + 0.06 * Math.sin(z * 15 + y * 12); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}

// Caja cuyo frente (+z) se inclina hacia dentro al subir: k es lo que queda del frente arriba
function talud(T, k) {
  const g = new T.BoxGeometry(1, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0 && p.getZ(i) > 0) p.setZ(i, 0.5 * k);
  g.computeVertexNormals(); return g;
}

// Tabla acabada en punta
function estaca(T) {
  const s = new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.38], [0, 0.5], [-0.5, 0.38]].map(q => new T.Vector2(q[0], q[1])));
  const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g;
}

export class Taller {
  constructor(THREE, mats, altura) {
    this.T = THREE; this.mats = mats; this.altura = altura; this.lotes = new Map(); this.formas = new Map();
    this._m = new THREE.Matrix4(); this._l = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this._c = new THREE.Color();
  }
  forma(clave) {
    if (this.formas.has(clave)) return this.formas.get(clave);
    const T = this.T, [t, a, b] = clave.split(':');
    const g = t === 'caja' ? new T.BoxGeometry(1, 1, 1)
      : t === 'tubo' ? new T.CylinderGeometry(Number(b) / 100, 1, 1, Number(a))
      : t === 'bola' ? new T.IcosahedronGeometry(1, Number(a))
      : t === 'mata' ? mata(T)
      : t === 'estaca' ? estaca(T)
      : t === 'talud' ? talud(T, Number(a) / 100)
      : t === 'aro' ? new T.TorusGeometry(1, Number(b) / 100, 5, Number(a)) : null;
    if (t === 'bola') g.computeVertexNormals();
    const d = { p: g.attributes.position.array, n: g.attributes.normal.array, i: g.index ? g.index.array : null };
    g.dispose(); this.formas.set(clave, d); return d;
  }
  sitio(x, z, rot = 0, opts = {}) { return new Sitio(this, x, z, rot, opts); }
  lote(mat, x, z, grande) {
    if (mat === 'trim' && grande !== 1) mat = 'piedra'; // en las piezas pequeñas no se distingue: un material menos
    const C = grande >= CUERPO ? CELDA_CASAS : CELDA, cx = Math.floor(x / C), cz = Math.floor(z / C), k = mat + '|' + cx + '|' + cz + '|' + Number(grande || 0);
    let l = this.lotes.get(k);
    if (!l) this.lotes.set(k, l = { mat, grande: Number(grande || 0), x: (cx + 0.5) * C, z: (cz + 0.5) * C, p: [], n: [], u: [], c: [], i: [] });
    return l;
  }
  /** Triángulos sueltos ya en coordenadas del pueblo: puntos [x,y,z…], índices y color. */
  malla(mat, x, z, p, idx, col, normales) {
    const l = this.lote(mat, x, z), b = l.p.length / 3; this._c.set(col);
    for (let k = 0; k < p.length; k += 3) {
      l.p.push(p[k], p[k + 1], p[k + 2]);
      if (normales) l.n.push(normales[k], normales[k + 1], normales[k + 2]); else l.n.push(0, 1, 0);
      l.u.push(p[k] / 1.6, p[k + 2] / 1.6); l.c.push(this._c.r, this._c.g, this._c.b);
    }
    for (const q of idx) l.i.push(b + q);
  }
  /**
   * Una geometría de Three.js (en metros, coordenadas del sitio s) con la foto proyectada por sus caras; o: { x, y, z, ry, uv, col }.
   * Sirve para lo que no sale con cajas y tubos: muros con arcos.
   */
  solido(mat, geo, s, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, l = this.lote(mat, s.x, s.z, s.grande), b = l.p.length / 3, e = 1 / (o.uv || 2.6), c = this._c.set(o.col || '#ffffff');
    if (!g.attributes.normal) g.computeVertexNormals();
    const N = g.attributes.normal, k = Math.cos(o.ry || 0), q = Math.sin(o.ry || 0);
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), x = px * k + pz * q + (o.x || 0), z = -px * q + pz * k + (o.z || 0), a = nx * k + nz * q, d = -nx * q + nz * k;
      l.p.push(s.x + x * s.cos + z * s.sin, s.y + py + (o.y || 0), s.z - x * s.sin + z * s.cos); l.n.push(a * s.cos + d * s.sin, ny, -a * s.sin + d * s.cos);
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      if (ay > ax && ay > az) l.u.push(px * e, pz * e); else if (az >= ax) l.u.push(px * e, py * e); else l.u.push(pz * e, py * e);
      l.c.push(c.r, c.g, c.b); l.i.push(b + i);
    }
    if (g !== geo) g.dispose(); geo.dispose();
  }
  mallas() {
    const T = this.T, out = [];
    this.lotes.forEach(l => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(l.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(l.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(l.u, 2));
      const m = this.mats[l.mat];
      if (this.desgaste && l.mat[0] === 'm' && this.desgaste.mats.has(l.mat)) { // humedad y musgo al pie de las murallas
        const { tono, mezcla } = this.desgaste;
        for (let i = 0; i < l.p.length; i += 3) {
          const h = Math.max(0, Math.min(1, 1 - (l.p[i + 1] - this.altura(l.p[i], l.p[i + 2])) / 2.2)); if (h <= 0) continue;
          const q = mezcla * h * (0.65 + 0.35 * Math.sin(l.p[i] * 0.37 + l.p[i + 2] * 0.41)), k = 1 - 0.34 * h * h;
          for (let c = 0; c < 3; c++) l.c[i + c] = l.c[i + c] * ((1 - q) + q * tono[c] * 1.6) * k;
        }
      }
      if (m.vertexColors) g.setAttribute('color', new T.Float32BufferAttribute(l.c, 3));
      g.setIndex(l.i); g.computeBoundingSphere();
      const o = new T.Mesh(g, m);
      o.castShadow = l.mat !== 'cCristal' && !(l.grande === DETALLE && l.mat === 'color') && l.mat !== 'cHoja' && l.mat !== 'labor' && l.mat !== 'follaje' && l.mat !== 'brillo' && l.mat !== 'agua'; o.receiveShadow = l.mat !== 'brillo';
      o.name = 'villa-' + l.mat; o.userData.detalle = (l.grande !== 1 && l.grande !== CUERPO) || MENUDO.has(l.mat); o.userData.hasta = l.grande === DETALLE ? LEJOS_CASAS : l.grande ? LEJOS_CAMPO : LEJOS; o.userData.celda = { x: l.x, z: l.z };
      out.push(o);
    });
    this.lotes.clear();
    return out;
  }
}

/** Un sitio del pueblo: coordenadas locales con x a la derecha y z hacia delante, a la altura del suelo. */
export class Sitio {
  constructor(t, x, z, rot, o) {
    this.t = t; this.x = x; this.z = z; this.rot = rot; this.y = o.y != null ? o.y : t.altura(x, z); this.grande = Number(o.grande || 0); // 0: detalle; 1: se ve siempre; 2: campos, se ven de lejos
    this.cos = Math.cos(rot); this.sin = Math.sin(rot);
  }
  mundo(x, z) { return { x: this.x + x * this.cos + z * this.sin, z: this.z - x * this.sin + z * this.cos }; }
  /** Altura del suelo en el punto local (x, z), relativa al sitio */
  suelo(x, z) { const m = this.mundo(x, z); return this.t.altura(m.x, m.z) - this.y; }
  otro(x, z, rot = 0, o = {}) { const m = this.mundo(x, z); return new Sitio(this.t, m.x, m.z, this.rot + rot, Object.assign({ grande: this.grande }, o)); }
  pieza(forma, mat, sx, sy, sz, x, y, z, o = {}) {
    if (mat === 'hierro' && this.grande !== 1) { mat = 'color'; o = Object.assign({}, o, { col: '#2a2d31' }); }
    const t = this.t, f = t.forma(forma), l = t.lote(mat, this.x, this.z, this.grande), T = t.T;
    t._e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
    t._l.compose(t._p.set(x, y, z), t._q.setFromEuler(t._e), t._s.set(sx, sy, sz));
    t._m.makeRotationY(this.rot).setPosition(this.x, this.y, this.z).multiply(t._l);
    const e = t._m.elements, b = l.p.length / 3, col = t._c.set(o.col || '#ffffff'), esc = 1 / (o.uv || 1.8), var_ = o.var || 0;
    const n = f.p.length / 3;
    for (let i = 0; i < n; i++) {
      const px = f.p[i * 3], py = f.p[i * 3 + 1], pz = f.p[i * 3 + 2], ax = f.n[i * 3], ay = f.n[i * 3 + 1], az = f.n[i * 3 + 2];
      l.p.push(e[0] * px + e[4] * py + e[8] * pz + e[12], e[1] * px + e[5] * py + e[9] * pz + e[13], e[2] * px + e[6] * py + e[10] * pz + e[14]);
      // la normal, con la escala inversa al cuadrado (la matriz lleva la escala dentro)
      const qx = ax / (sx * sx), qy = ay / (sy * sy), qz = az / (sz * sz);
      const nx = e[0] * qx + e[4] * qy + e[8] * qz, ny = e[1] * qx + e[5] * qy + e[9] * qz, nz = e[2] * qx + e[6] * qy + e[10] * qz, ln = Math.hypot(nx, ny, nz) || 1;
      l.n.push(nx / ln, ny / ln, nz / ln);
      // la foto se proyecta por la cara, en metros; la veta va por el lado largo
      const mx = px * sx, my = py * sy, mz = pz * sz, bx = Math.abs(ax), by = Math.abs(ay), bz = Math.abs(az);
      let u, v; if (by >= bx && by >= bz) { u = mx; v = mz; if (sz > sx * 1.5) { u = mz; v = mx; } } else if (bz >= bx) { u = mx; v = my; } else { u = mz; v = my; }
      if (forma[0] === 't' && by < 0.6) { u = Math.atan2(pz, px) * Math.max(sx, sz) * 0.9; v = my; }
      if ((mat === 'madera' || mat === 'cMadera') && sy > Math.max(sx, sz) * 1.6) { const w = u; u = v; v = w; }
      // las hojas usan solo el centro de la foto (el borde del seto es transparente)
      if (mat === 'follaje') l.u.push(0.22 + 0.56 * vaiven((mx + mz) * 1.7 + this.x), 0.22 + 0.56 * vaiven(my * 1.9 + mz)); else l.u.push(u * esc, v * esc);
      const w = forma === 'mata' ? 0.55 + 0.45 * Math.max(0, Math.min(1, (Math.hypot(px, py, pz) - 0.86) * 3.4 + py * 0.25)) : 1 + var_ * (Math.sin((px * 3.1 + py * 5.7 + pz * 4.3 + this.x) * 7) * 0.5);
      l.c.push(col.r * w, col.g * w, col.b * w);
    }
    if (f.i) for (const q of f.i) l.i.push(b + q); else for (let i = 0; i < n; i++) l.i.push(b + i);
    return this;
  }
  caja(mat, w, h, d, x, y, z, o) { return this.pieza('caja', mat, w, h, d, x, y, z, o); }
  tubo(mat, r, h, x, y, z, o = {}) { return this.pieza('tubo:' + (o.n || 8) + ':' + Math.round((o.r2 == null ? 1 : o.r2) * 100), mat, r, h, r, x, y, z, o); }
  bola(mat, r, x, y, z, o = {}) { return this.pieza('bola:' + (o.det || 0), mat, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), x, y, z, o); }
  /** Mata de hojas: con la foto de los setos (mat 'follaje') o de color liso */
  mata(mat, r, x, y, z, o = {}) { return this.pieza('mata', mat, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), x, y, z, o); }
  aro(mat, r, x, y, z, o = {}) { return this.pieza('aro:' + (o.n || 14) + ':' + (o.g || 7), mat, r, r, r, x, y, z, o); }
  /** Barra redonda o cuadrada entre dos puntos locales */
  barra(mat, a, b, g, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), ry = Math.atan2(dx, dz), rx = Math.acos(Math.max(-1, Math.min(1, dy / (L || 1))));
    return this.pieza(o.redonda ? 'tubo:6:100' : 'caja', mat, g, L, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Object.assign({}, o, { rx, ry }));
  }
  /** Tejado a dos aguas: largo en x, ancho en z, desde la altura y */
  tejado(w, d, h, y, mat = 'tejado', o = {}) {
    const L = Math.hypot(d / 2, h), a = Math.atan2(h, d / 2), g = o.g || 0.16;
    for (const s of [-1, 1]) this.caja(mat, w, g, L, 0, y + h / 2, s * d / 4, { rx: s * a, uv: o.uv || 2.4 });
    this.tubo(mat === 'paja' ? 'color' : mat, 0.13, w, 0, y + h + 0.03, 0, { rz: Math.PI / 2, n: 6, col: '#8a6a3a' });
    return this;
  }
  /** Los dos triángulos que cierran un tejado a dos aguas */
  hastiales(w, d, h, y, mat) {
    const l = this.t.lote(mat, this.x, this.z, this.grande);
    for (const s of [-1, 1]) {
      const b = l.p.length / 3, pts = [[s * w / 2, y, -d / 2], [s * w / 2, y, d / 2], [s * w / 2, y + h, 0]];
      pts.forEach(q => { const m = this.mundo(q[0], q[2]); l.p.push(m.x, this.y + q[1], m.z); l.n.push(s * this.cos, 0, -s * this.sin); l.u.push(q[2] / 1.8, q[1] / 1.8); l.c.push(1, 1, 1); });
      if (s > 0) l.i.push(b, b + 2, b + 1); else l.i.push(b, b + 1, b + 2);
    }
    return this;
  }
}

// ---------------------------------------------------------------- menaje
function cajon(s, x, z, l = 0.6, contenido) {
  const y = s.suelo(x, z);
  s.caja('madera', l, l * 0.62, l, x, y + l * 0.31, z, { uv: 1.1 });
  if (contenido) for (let k = 0; k < 5; k++) s.bola('color', l * 0.17, x + (k % 3 - 1) * l * 0.26, y + l * 0.66, z + (k > 2 ? 0.16 : -0.12) * l * 1.4, { col: contenido });
}
function barril(s, x, z) {
  const y = s.suelo(x, z);
  s.tubo('madera', 0.3, 0.42, x, y + 0.21, z, { r2: 1.2, uv: 0.9 }).tubo('madera', 0.36, 0.42, x, y + 0.63, z, { r2: 0.83, uv: 0.9 });
  s.tubo('hierro', 0.335, 0.05, x, y + 0.2, z).tubo('hierro', 0.335, 0.05, x, y + 0.66, z);
}
function maceta(s, x, z, flor, esc = 1) {
  const y = s.suelo(x, z);
  s.tubo('color', 0.17 * esc, 0.32 * esc, x, y + 0.16 * esc, z, { r2: 1.35, col: COLOR.barro });
  s.mata('follaje', 0.28 * esc, x, y + 0.5 * esc, z, { ry: x * 7 + z, sy: 0.9 });
  for (let k = 0; k < 7; k++) { const a = k * 2.4; s.bola('color', 0.065 * esc, x + Math.cos(a) * 0.2 * esc, y + (0.56 + (k % 3) * 0.08) * esc, z + Math.sin(a) * 0.2 * esc, { col: flor }); }
}
function banco(s, x, z, rot = 0) {
  const b = s.otro(x, z, rot);
  for (const q of [-0.62, 0.62]) b.caja('trim', 0.2, 0.9, 0.4, q, 0, 0);
  b.caja('madera', 1.7, 0.08, 0.46, 0, 0.48, 0).caja('madera', 1.7, 0.28, 0.06, 0, 0.8, -0.24, { rx: -0.16 });
}
function carro(s, x, z, rot, carga) {
  const c = s.otro(x, z, rot);
  c.caja('madera', 1.25, 0.09, 2.1, 0, 0.72, 0);
  for (const q of [-0.6, 0.6]) {
    c.caja('madera', 0.06, 0.36, 2.1, q, 0.93, 0);
    c.aro('madera', 0.6, q * 1.28, 0.62, 0, { ry: Math.PI / 2, g: 8, n: 16 });
    for (let k = 0; k < 4; k++) c.caja('madera', 0.05, 1.1, 0.07, q * 1.28, 0.62, 0, { rx: k * Math.PI / 4 });
    c.barra('madera', [q * 0.7, 0.72, 1], [q * 0.6, 0.12, 2.5], 0.08);
  }
  c.caja('madera', 1.25, 0.36, 0.06, 0, 0.93, -1.04).barra('madera', [-0.85, 0.62, 0], [0.85, 0.62, 0], 0.09);
  if (carga === 'heno') c.mata('color', 0.85, 0, 1.22, -0.05, { col: '#d8b25e', sx: 0.72, sy: 0.62, sz: 1.15, var: 0.3 });
  else if (carga === 'calabazas') for (let k = 0; k < 9; k++) c.bola('color', 0.2, (k % 3 - 1) * 0.36, 0.92, (Math.floor(k / 3) - 1) * 0.55, { col: COLOR.naranja, det: 1, sy: 0.8 });
  else if (carga === 'sacos') for (let k = 0; k < 5; k++) c.bola('color', 0.32, (k % 2 - 0.5) * 0.55, 1 + (k > 3 ? 0.3 : 0), (k % 4 - 1.5) * 0.42, { col: COLOR.saco, det: 1, sy: 0.75 });
}
function sacos(s, x, z) { for (let k = 0; k < 3; k++) { const px = x + (k - 1) * 0.42, pz = z + (k === 1 ? 0.16 : 0); s.bola('color', 0.27, px, s.suelo(px, pz) + 0.27, pz, { col: COLOR.saco, det: 1, sy: 1.15, var: 0.15 }); } }
function bala(s, x, z, rot = 0, y = 0) { s.caja('color', 1.05, 0.5, 0.6, x, s.suelo(x, z) + y + 0.25, z, { ry: rot, col: COLOR.paja, var: 0.25 }); }
function lena(s, x, z, w = 1.8, alto = 4) {
  const y = s.suelo(x, z);
  for (let f = 0; f < alto; f++) for (let k = 0; k < w / 0.27; k++) s.pieza('tubo:6:100', 'madera', 0.125, 0.7, 0.125, x - w / 2 + 0.13 + k * 0.27 + (f % 2) * 0.1, y + 0.13 + f * 0.225, z, { rx: Math.PI / 2, uv: 0.8 });
}
function abrevadero(s, x, z, rot = 0) {
  const a = s.otro(x, z, rot);
  a.caja('piedra', 2.1, 0.55, 0.75, 0, 0.18, 0).caja('agua', 1.8, 0.04, 0.48, 0, 0.462, 0);
  for (const q of [-1, 1]) { a.caja('trim', 2.1, 0.12, 0.14, 0, 0.5, q * 0.31); a.caja('trim', 0.14, 0.12, 0.6, q * 0.98, 0.5, 0); }
}
function gallina(s, x, z, rot, col) {
  const g = s.otro(x, z, rot);
  g.bola('color', 0.15, 0, 0.23, 0, { col, det: 1, sz: 1.3 }).bola('color', 0.075, 0, 0.4, 0.17, { col, det: 1 }).caja('color', 0.03, 0.05, 0.09, 0, 0.48, 0.17, { col: COLOR.roja });
  g.pieza('tubo:4:0', 'color', 0.025, 0.07, 0.025, 0, 0.4, 0.26, { rx: Math.PI / 2, col: COLOR.amarilla }).caja('color', 0.05, 0.2, 0.12, 0, 0.36, -0.2, { rx: -0.6, col });
  for (const q of [-0.05, 0.05]) g.caja('color', 0.02, 0.14, 0.02, q, 0.07, 0, { col: COLOR.amarilla });
}
function espantapajaros(s, x, z) {
  const e = s.otro(x, z, 0.3);
  e.barra('madera', [0, 0, 0], [0, 1.9, 0], 0.07).barra('madera', [-0.75, 1.35, 0], [0.75, 1.35, 0], 0.06);
  e.caja('color', 0.5, 0.65, 0.24, 0, 1.12, 0, { col: COLOR.azul }).caja('color', 0.5, 0.16, 0.18, -0.45, 1.35, 0, { col: COLOR.azul }).caja('color', 0.5, 0.16, 0.18, 0.45, 1.35, 0, { col: COLOR.azul });
  e.bola('color', 0.17, 0, 1.66, 0, { col: COLOR.saco, det: 1 }).tubo('color', 0.36, 0.03, 0, 1.76, 0, { col: COLOR.paja2 }).tubo('color', 0.19, 0.25, 0, 1.88, 0, { r2: 0.5, col: COLOR.paja2 });
}

// ---------------------------------------------------------------- pozos, fuentes y centros de plaza
function pozo(s, k = 1) {
  s.tubo('piedra', 1.05 * k, 1.5, 0, 0.12, 0, { n: 14 }).tubo('trim', 1.16 * k, 0.14, 0, 0.92, 0, { n: 14 }).tubo('agua', 0.8 * k, 0.02, 0, 0.996, 0, { n: 14 });
  for (const q of [-1, 1]) s.caja('madera', 0.16, 2.3, 0.16, q * 0.98 * k, 1.7, 0);
  s.barra('madera', [-1 * k, 2.25, 0], [1 * k, 2.25, 0], 0.13).tejado(2.7 * k, 1.9, 0.75, 2.75, 'tejado');
  s.barra('color', [0, 2.2, 0], [0, 1.35, 0], 0.03, { col: COLOR.saco }).tubo('madera', 0.15, 0.3, 0, 1.25, 0, { r2: 1.25 });
}
function crucero(s, k = 1) {
  [2.0, 1.5, 1.05].forEach((r, i) => s.tubo('trim', r * k, 0.95 + i * 0.01, 0, -0.22 + i * 0.26, 0, { n: 8 }));
  s.caja('piedra', 0.6 * k, 0.7, 0.6 * k, 0, 1.1, 0).tubo('trim', 0.2 * k, 2.4 * k, 0, 1.4 + 1.2 * k, 0, { r2: 0.8 });
  const y = 1.4 + 2.4 * k;
  s.tubo('trim', 0.26 * k, 0.2, 0, y, 0, { r2: 1.4 }).caja('trim', 0.2 * k, 1.35 * k, 0.18 * k, 0, y + 0.72 * k, 0).caja('trim', 0.92 * k, 0.2 * k, 0.18 * k, 0, y + 0.88 * k, 0);
}
function bancoRedondo(s, r) {
  s.tubo('piedra', r, 0.95, 0, 0.0, 0, { n: 16 }).tubo('madera', r + 0.1, 0.09, 0, 0.51, 0, { n: 16 }).tubo('color', r - 0.42, 0.05, 0, 0.56, 0, { n: 16, col: COLOR.tierra });
}
function fuentecilla(s) {
  s.tubo('piedra', 1.35, 1.1, 0, 0.05, 0, { n: 8 }).tubo('trim', 1.45, 0.12, 0, 0.62, 0, { n: 8 }).tubo('agua', 1.15, 0.02, 0, 0.69, 0, { n: 8 });
  s.caja('trim', 0.5, 1.9, 0.5, 0, 1.2, 0).pieza('tubo:4:0', 'trim', 0.45, 0.4, 0.45, 0, 2.35, 0, { ry: Math.PI / 4 });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; s.barra('hierro', [Math.sin(a) * 0.22, 1.3, Math.cos(a) * 0.22], [Math.sin(a) * 0.5, 1.26, Math.cos(a) * 0.5], 0.05); s.barra('agua', [Math.sin(a) * 0.5, 1.25, Math.cos(a) * 0.5], [Math.sin(a) * 0.62, 0.66, Math.cos(a) * 0.62], 0.045); }
}
function quiosco(s) {
  s.tubo('piedra', 3.7, 1.7, 0, 0.0, 0, { n: 8 }).tubo('trim', 3.85, 0.14, 0, 0.9, 0, { n: 8 }).tubo('madera', 3.5, 0.03, 0, 0.98, 0, { n: 8 });
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * TAU / 8, b = a + TAU / 8, x = Math.cos(a) * 3.3, z = Math.sin(a) * 3.3, x2 = Math.cos(b) * 3.3, z2 = Math.sin(b) * 3.3;
    s.tubo('madera', 0.1, 2.9, x, 2.4, z).barra('madera', [x, 3.75, z], [x2, 3.75, z2], 0.2);
    if (k !== 1) { s.barra('madera', [x, 1.85, z], [x2, 1.85, z2], 0.09); for (let q = 1; q < 6; q++) { const t = q / 6; s.barra('madera', [x + (x2 - x) * t, 0.98, z + (z2 - z) * t], [x + (x2 - x) * t, 1.85, z + (z2 - z) * t], 0.05); } }
  }
  s.pieza('tubo:8:12', 'tejado', 4.3, 1.7, 4.3, 0, 4.65, 0, { ry: Math.PI / 8 }).tubo('trim', 0.4, 0.5, 0, 5.6, 0, { n: 8 }).bola('hierro', 0.2, 0, 6, 0, { det: 1 });
  for (let k = 0; k < 3; k++) s.caja('trim', 1.9, 0.9 - k * 0.3, 0.36, 0, 0.45 - k * 0.15 - 0.02, 3.65 + k * 0.34);
}

// ---------------------------------------------------------------- edificios
export const EDIFICIOS_3D = {
  lonja(s) {
    const W = 11.4, D = 6.8, yB = 0.18;
    s.caja('trim', W + 0.8, 0.3, D + 0.8, 0, yB - 0.15, 0).caja('piedra', W + 0.6, 3, D + 0.6, 0, yB - 1.7, 0);
    for (const x of [-W / 2 + 0.3, -W / 6, W / 6, W / 2 - 0.3]) for (const z of [-D / 2 + 0.3, D / 2 - 0.3]) {
      s.caja('piedra', 0.7, 0.9, 0.7, x, yB + 0.45, z).caja('madera', 0.36, 2.7, 0.36, x, yB + 2.2, z);
      for (const q of [-1, 1]) if (Math.abs(x + q) < W / 2) s.barra('madera', [x, yB + 2.7, z], [x + q * 0.8, yB + 3.5, z], 0.17);
    }
    for (const z of [-D / 2 + 0.3, D / 2 - 0.3]) s.caja('madera', W + 0.3, 0.32, 0.32, 0, yB + 3.65, z);
    for (const x of [-W / 2 + 0.3, -W / 6, W / 6, W / 2 - 0.3]) s.caja('madera', 0.28, 0.28, D, x, yB + 3.55, 0);
    s.tejado(W + 1.4, D + 1.7, 2.7, yB + 3.72).hastiales(W + 0.4, D + 0.4, 2.35, yB + 3.8, 'madera');
    s.tubo('madera', 0.5, 0.9, 0, yB + 6.7, 0, { n: 6 }).pieza('tubo:6:0', 'tejado', 0.8, 1.1, 0.8, 0, yB + 7.7, 0); // linterna
    const gen = [COLOR.roja, COLOR.naranja, COLOR.amarilla, COLOR.hoja2, COLOR.morada, COLOR.blanca];
    for (let i = 0; i < 4; i++) { // mostradores
      const x = -4 + i * 2.65, z = i % 2 ? 1.1 : -1.1;
      s.caja('madera', 2.1, 0.09, 1, x, yB + 0.85, z); for (const q of [-0.9, 0.9]) s.caja('madera', 0.1, 0.82, 0.85, x + q, yB + 0.41, z);
      for (let k = 0; k < 3; k++) { s.caja('madera', 0.58, 0.16, 0.8, x - 0.66 + k * 0.66, yB + 0.97, z, { uv: 1 }); for (let q = 0; q < 6; q++) s.bola('color', 0.1, x - 0.8 + k * 0.66 + (q % 3) * 0.15, yB + 1.08, z - 0.2 + (q > 2 ? 0.34 : 0), { col: gen[(i * 3 + k) % 6] }); }
    }
    s.otro(0, 0, 0, { y: s.y + yB }); sacos(s, 5.1, 2.2);
    return [[-5.4, 3.1], [5.4, 3.1], [-5.4, -3.1], [5.4, -3.1], [-1.9, 3.1], [1.9, 3.1], [-1.9, -3.1], [1.9, -3.1]].map(([x, z]) => ({ x, z, hx: 0.35, hz: 0.35, h: 4 }))
      .concat([0, 1, 2, 3].map(i => ({ x: -4 + i * 2.65, z: i % 2 ? 1.1 : -1.1, hx: 1.05, hz: 0.5, h: 1 })));
  },
  lavadero(s) {
    s.caja('trim', 8.6, 0.3, 6.2, 0, -0.05, 0).caja('piedra', 8.4, 3, 6, 0, -1.6, 0);
    for (const x of [-3.7, 0, 3.7]) for (const z of [-2.5, 2.5]) s.caja('piedra', 0.48, 2.7, 0.48, x, 1.35, z);
    for (const z of [-2.5, 2.5]) s.caja('madera', 8.4, 0.26, 0.26, 0, 2.8, z);
    for (const x of [-3.7, 0, 3.7]) s.caja('madera', 0.22, 0.22, 5, x, 2.78, 0);
    s.tejado(9.2, 6.6, 1.7, 2.85).hastiales(8.2, 5.6, 1.45, 2.9, 'madera');
    s.caja('piedra', 5.8, 0.62, 2.2, 0, 0.3, 0).caja('agua', 5.2, 0.03, 1.5, 0, 0.625, 0);
    for (const q of [-1, 1]) { s.caja('trim', 6, 0.12, 0.5, 0, 0.68, q * 1.05, { rx: q * 0.22 }); s.caja('trim', 0.34, 0.14, 1.9, q * 2.85, 0.68, 0); }
    s.caja('piedra', 0.6, 1.5, 0.6, -3, 0.75, 0).barra('hierro', [-2.7, 1.2, 0], [-2.3, 1.15, 0], 0.07).barra('agua', [-2.3, 1.14, 0], [-2.2, 0.63, 0], 0.06);
    s.tubo('madera', 0.28, 0.3, 2.2, 0.25, 2, { r2: 1.2 }).bola('color', 0.26, 2.2, 0.42, 2, { col: COLOR.blanca, det: 1, sy: 0.5 });
    for (let k = 0; k < 4; k++) s.caja('color', 0.62, 0.05, 0.46, -1.6 + k * 1.1, 0.76, k % 2 ? 1.08 : -1.08, { col: COLOR.tela[k], rx: k % 2 ? 0.22 : -0.22 });
    return [{ x: 0, z: 0, hx: 3, hz: 1.2, h: 0.8 }, ...[-3.7, 0, 3.7].flatMap(x => [-2.5, 2.5].map(z => ({ x, z, hx: 0.25, hz: 0.25, h: 2.7 })))];
  },
  granero(s) {
    const W = 7.6, D = 11.4, H = 3.5;
    s.caja('piedra', W + 0.3, 2.4, D + 0.3, 0, -0.5, 0).caja('madera', W, H - 0.7, D, 0, 0.7 + (H - 0.7) / 2, 0);
    for (const x of [-1, 1]) for (let k = 0; k <= 4; k++) s.caja('madera', 0.22, H - 0.6, 0.24, x * W / 2, 0.65 + (H - 0.7) / 2, -D / 2 + k * D / 4);
    const t = s.otro(0, 0, Math.PI / 2, { y: s.y }); t.grande = s.grande;
    t.tejado(D + 1.3, W + 1.3, 3.1, H - 0.15).hastiales(D, W, 2.72, H, 'madera');
    s.caja('madera', 3.2, 2.9, 0.1, 0, 1.55, D / 2 + 0.06, { uv: 1.2 }); // portón con aspas
    for (const q of [-0.8, 0.8]) { for (const y of [0.25, 2.85]) s.caja('madera', 1.5, 0.16, 0.08, q, y, D / 2 + 0.14, { uv: 0.7 }); s.barra('madera', [q - 0.68, 0.3, D / 2 + 0.15], [q + 0.68, 2.8, D / 2 + 0.15], 0.13); }
    s.caja('color', 1.3, 1.2, 0.1, 0, 4.4, D / 2 + 0.03, { col: '#1d1610' }).barra('madera', [0, 5.75, D / 2 - 0.3], [0, 5.75, D / 2 + 1.5], 0.16).barra('color', [0, 5.7, D / 2 + 1.35], [0, 3.4, D / 2 + 1.35], 0.03, { col: COLOR.saco });
    s.bola('color', 0.5, 0, 4, D / 2 + 0.05, { col: COLOR.paja, det: 1, sz: 0.5, sy: 0.6 });
    const b = s.otro(-W / 2 - 1.1, 1.5, 0); bala(b, 0, 0); bala(b, 0, -1.4, 0.2); bala(b, 0.1, -0.7, 0.1, 0.5);
    carro(s, W / 2 - 1, D / 2 + 2.4, 2.6, 'heno');
    return [{ x: 0, z: 0, hx: W / 2 + 0.15, hz: D / 2 + 0.15, h: 6 }];
  },
  establo(s) {
    const W = 11.4, D = 5.2;
    s.caja('piedra', W, 3.6, 0.35, 0, 1.1, -D / 2 + 0.17); for (const q of [-1, 1]) s.caja('piedra', 0.35, 3.4, D, q * (W / 2 - 0.17), 1, 0);
    s.caja('color', W - 0.4, 0.06, D - 0.3, 0, 0.03, 0.1, { col: '#6b5230' }).caja('piedra', W, 3, D, 0, -1.52, 0);
    for (let k = 0; k <= 4; k++) { const x = -W / 2 + 0.2 + k * (W - 0.4) / 4; s.caja('madera', 0.24, 2.9, 0.24, x, 1.45, D / 2 - 0.15); if (k > 0 && k < 4) s.caja('madera', 0.1, 1.4, D - 1, x, 0.75, 0); }
    s.caja('madera', W, 0.28, 0.28, 0, 2.95, D / 2 - 0.15).tejado(W + 1, D + 1.6, 1.5, 2.85).hastiales(W - 0.2, D + 0.4, 1.15, 2.9, 'madera');
    for (let k = 0; k < 4; k++) { const x = -W / 2 + 0.2 + (k + 0.5) * (W - 0.4) / 4; if (k !== 1) { s.caja('madera', 2.4, 0.12, 0.08, x, 0.55, D / 2 - 0.15).caja('madera', 2.4, 0.12, 0.08, x, 1.05, D / 2 - 0.15); } s.caja('madera', 2, 0.4, 0.5, x, 0.9, -D / 2 + 0.65).bola('color', 0.5, x, 1.12, -D / 2 + 0.65, { col: COLOR.paja, sx: 1.7, sy: 0.4, sz: 0.5 }); }
    bala(s, -W / 2 - 0.9, 1, 1.5); abrevadero(s, 3.4, D / 2 + 1);
    return [{ x: 0, z: -D / 2 + 0.17, hx: W / 2, hz: 0.3, h: 3 }, { x: -W / 2 + 0.17, z: 0, hx: 0.3, hz: D / 2, h: 3 }, { x: W / 2 - 0.17, z: 0, hx: 0.3, hz: D / 2, h: 3 }, { x: 0, z: D / 2 - 0.15, hx: W / 2, hz: 0.18, h: 1.3 }, { x: 3.4, z: D / 2 + 1, hx: 1.1, hz: 0.42, h: 0.6 }];
  },
  molino(s, ctx) {
    s.tubo('piedra', 4.1, 2.6, 0, -0.75, 0, { n: 16 }).pieza('tubo:16:74', 'pared', 3.5, 8.2, 3.5, 0, 4.5, 0, { uv: 2.6 }).tubo('trim', 2.75, 0.3, 0, 8.6, 0, { n: 16 });
    s.pieza('tubo:16:0', 'tejado', 3.1, 2.7, 3.1, 0, 10.05, 0).bola('hierro', 0.2, 0, 11.5, 0, { det: 1 });
    s.caja('madera', 1.3, 2.3, 0.3, 0, 1.65, 3.32, { rx: -0.11 }).caja('trim', 1.7, 0.25, 0.5, 0, 2.9, 3.25);
    for (const [a, y] of [[0, 5.2], [2, 4.4], [4, 6], [0.05, 7.4]]) { const r = 3.5 - 0.111 * (y - 0.4) * 1.0; s.caja('trim', 0.8, 1, 0.22, Math.sin(a) * r, y, Math.cos(a) * r, { ry: a }).caja('brillo', 0.5, 0.7, 0.26, Math.sin(a) * r, y, Math.cos(a) * r, { ry: a }); }
    s.barra('madera', [0, 9.1, 1.5], [0, 9.3, 4], 0.4);
    ctx.aspas(s, 9.3, 4.05);
    sacos(s, 2.2, 3.5); carro(s, -3.4, 3.4, 0.7, 'sacos');
    return [{ circulo: 4.15, x: 0, z: 0, h: 11 }];
  }
};

// ---------------------------------------------------------------- huertos, campos y patios. Reciben el sitio (centro) y hx, hz
const HORTALIZAS = [
  (s, x, y, z, v) => s.bola('labor', 0.2, x, y + 0.13, z, { col: v < 0.5 ? '#6d9a45' : '#87ad55', sy: 0.75, var: 0.3 }), // coles
  (s, x, y, z, v) => { s.bola('labor', 0.22, x, y + 0.42 + v * 0.1, z, { col: COLOR.hoja, sy: 1.9, var: 0.3 }); s.bola('labor', 0.07, x + 0.16, y + 0.4, z + 0.1, { col: COLOR.roja }); s.bola('labor', 0.07, x - 0.1, y + 0.6, z + 0.14, { col: COLOR.roja }); }, // tomates
  (s, x, y, z, v) => { s.bola('labor', 0.26, x, y + 0.1, z, { col: COLOR.hoja3, sy: 0.5, var: 0.3 }); if (v < 0.5) s.bola('labor', 0.19, x + 0.2, y + 0.13, z + 0.06, { col: COLOR.naranja, sy: 0.8, det: 1 }); }, // calabazas
  (s, x, y, z, v) => { for (let k = 0; k < 3; k++) s.pieza('tubo:4:0', 'labor', 0.05, 0.34 + v * 0.14, 0.05, x + (k - 1) * 0.07, y + 0.18, z, { rz: (k - 1) * 0.3, col: '#7fa64e' }); }, // puerros
  (s, x, y, z, v) => { s.bola('labor', 0.16, x, y + 0.14, z, { col: COLOR.hoja2, sy: 0.9 }); s.bola('labor', 0.07, x, y + 0.3, z, { col: COLOR.flores[Math.floor(v * 6)] }); } // flores de corte
];
function bancales(s, hx, hz, rnd) {
  const n = Math.max(2, Math.floor((hx * 2 - 0.8) / 1.25)), t = s.t;
  for (let i = 0; i < n; i++) {
    const x = -hx + 0.75 + i * (hx * 2 - 1.5) / Math.max(1, n - 1), planta = HORTALIZAS[Math.floor(rnd() * HORTALIZAS.length)], L = hz * 2 - 1;
    // caballón: una tira que sigue el suelo
    const p = [], idx = [], m = Math.max(2, Math.ceil(L / 1.4));
    for (let k = 0; k <= m; k++) { const z = -L / 2 + L * k / m; [[-0.5, -0.04], [-0.26, 0.14], [0.26, 0.14], [0.5, -0.04]].forEach(([dx, dy]) => { const w = s.mundo(x + dx, z); p.push(w.x, t.altura(w.x, w.z) + dy, w.z); }); if (k < m) for (let q = 0; q < 3; q++) { const a = k * 4 + q; idx.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } }
    t.malla('labor', s.x, s.z, p, idx, i % 2 ? COLOR.tierra : COLOR.tierra2);
    const paso = 0.62; for (let z = -L / 2 + 0.3; z < L / 2 - 0.1; z += paso) if (rnd() < 0.92) planta(s, x + (rnd() - 0.5) * 0.1, s.suelo(x, z) + 0.12, z, rnd());
  }
}
export const ZONAS = {
  huerto(s, z, rnd, ctx) {
    bancales(s, z.hx, z.hz, rnd);
    if (z.hx > 5) { espantapajaros(s, 0.6, 0); cajon(s, -z.hx + 0.6, z.hz - 0.5, 0.55, COLOR.roja); }
    else if (rnd() < 0.4) s.tubo('hierro', 0.13, 0.26, z.hx - 0.4, s.suelo(z.hx - 0.4, z.hz - 0.3) + 0.13, z.hz - 0.3);
  },
  frutales(s, z, rnd, ctx) {
    const nx = Math.max(1, Math.round(z.hx * 2 / 5.2)), nz = Math.max(1, Math.round(z.hz * 2 / 5.2)), esp = z.campo ? 'frutal' : 'frutalito';
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = s.mundo((i + 0.5) / nx * z.hx * 2 - z.hx, (j + 0.5) / nz * z.hz * 2 - z.hz); ctx.arbol(p.x, p.z, esp, rnd()); }
    const x = z.hx * 0.5; cajon(s, x * 0.2, 0.2, 0.55, COLOR.roja); if (z.hx > 6) { cajon(s, x * 0.2 + 0.7, 0.5, 0.55, COLOR.amarilla); carro(s, -0.4, -0.3, rnd() * 6, 'sacos'); }
  },
  patio(s, z, rnd) {
    s.caja('madera', 1.5, 0.08, 0.8, 0, s.suelo(0, 0) + 0.76, 0); for (const x of [-0.6, 0.6]) s.caja('madera', 0.1, 0.9, 0.6, x, s.suelo(0, 0) + 0.3, 0);
    for (const q of [-0.75, 0.75]) s.caja('madera', 1.4, 0.07, 0.3, 0, s.suelo(0, q) + 0.44, q), s.caja('madera', 0.09, 0.6, 0.25, -0.5, s.suelo(0, q) + 0.14, q), s.caja('madera', 0.09, 0.6, 0.25, 0.5, s.suelo(0, q) + 0.14, q);
    barril(s, -z.hx + 0.6, -z.hz + 0.6);
    for (let k = 0; k < 4; k++) maceta(s, z.hx - 0.5, -z.hz + 0.6 + k * Math.min(0.9, z.hz * 0.4), COLOR.flores[Math.floor(rnd() * 6)], 0.9 + rnd() * 0.4);
  },
  tendedero(s, z, rnd) {
    const n = z.hz > 3.5 ? 2 : 1, X = z.hx - 0.5;
    for (let q = 0; q < n; q++) {
      const zz = n > 1 ? (q - 0.5) * 2.6 : 0, ya = s.suelo(-X, zz), yb = s.suelo(X, zz);
      s.barra('madera', [-X, ya - 0.2, zz], [-X, ya + 2, zz], 0.1).barra('madera', [X, yb - 0.2, zz], [X, yb + 2, zz], 0.1).barra('color', [-X, ya + 1.95, zz], [X, yb + 1.95, zz], 0.022, { col: COLOR.saco });
      for (let x = -X + 0.5; x < X - 0.5;) { const w = 0.45 + rnd() * 0.7, h = 0.6 + rnd() * 0.6, t = (x + w / 2 + X) / (2 * X); s.caja('color', w, h, 0.025, x + w / 2, ya + (yb - ya) * t + 1.93 - h / 2, zz, { col: COLOR.tela[Math.floor(rnd() * COLOR.tela.length)], rx: (rnd() - 0.5) * 0.12 }); x += w + 0.12 + rnd() * 0.2; }
    }
    s.tubo('color', 0.28, 0.28, 0, s.suelo(0, 1) + 0.14, 1, { r2: 1.25, col: COLOR.paja2 });
  },
  gallinero(s, z, rnd, ctx) {
    const c = s.otro(-z.hx + 1.4, -z.hz + 1.1);
    for (const x of [-0.8, 0.8]) for (const q of [-0.5, 0.5]) c.caja('madera', 0.1, 0.8, 0.1, x, 0.3, q);
    c.caja('madera', 1.9, 1, 1.3, 0, 1.15, 0, { uv: 1.1 }).tejado(2.2, 1.7, 0.55, 1.62).hastiales(1.9, 1.3, 0.45, 1.64, 'madera').caja('color', 0.4, 0.5, 0.05, 0.3, 1, 0.66, { col: '#1d1610' }).barra('madera', [0.3, 0.72, 0.7], [0.3, 0.02, 1.7], 0.26);
    for (let k = 0; k < 5; k++) gallina(s, (rnd() - 0.4) * z.hx * 1.3, (rnd() - 0.35) * z.hz * 1.2, rnd() * 6, ['#b5713a', '#e9e2d2', '#5a3a26'][k % 3]);
  },
  lena(s, z, rnd) {
    lena(s, 0, -z.hz + 0.6, Math.min(3.4, z.hx * 1.5), 5); s.tubo('madera', 0.32, 0.6, 0.4, s.suelo(0.4, 0.8) + 0.25, 0.8, { uv: 0.9 });
    s.barra('madera', [0.4, s.suelo(0.4, 0.8) + 0.6, 0.8], [0.8, s.suelo(0.4, 0.8) + 1.15, 0.9], 0.05).caja('hierro', 0.06, 0.18, 0.24, 0.42, s.suelo(0.4, 0.8) + 0.62, 0.8);
    s.barra('madera', [-1, s.suelo(-1, 1) + 0.13, 1], [-0.4, s.suelo(-0.4, 1.4) + 0.13, 1.4], 0.12); barril(s, -z.hx + 0.6, -z.hz + 0.7);
  },
  corral(s, z, rnd, ctx) {
    const c = s.otro(-z.hx + 2.1, -z.hz + 1.7);
    for (const x of [-1.6, 1.6]) { c.caja('madera', 0.16, 2.3, 0.16, x, 1.1, 1.1); c.caja('madera', 0.16, 2.1, 0.16, x, 0.9, -1.1); }
    c.caja('madera', 3.4, 1.7, 0.1, 0, 0.95, -1.15).caja('madera', 0.1, 1.7, 2.2, -1.65, 0.95, 0).caja('tejado', 4, 0.14, 3.1, 0, 2.2, 0, { rx: 0.1, uv: 2.4 });
    c.mata('color', 0.8, 0.3, 0.12, -0.3, { col: '#d8b25e', sy: 0.45 });
    abrevadero(s, z.hx - 1.6, -z.hz + 0.9);
    ctx.manada(z, rnd());
  },
  trigal(s, z, rnd) { // haces de espigas en tiras cruzadas
    const t = s.t, tono = ['#c8a044', '#d3ad52', '#b99240'];
    for (let x = -z.hx + 0.3; x < z.hx; x += 0.42) {
      const p = [], n = [], idx = [], px = x + (rnd() - 0.5) * 0.1;
      for (let q = -z.hz; q < z.hz - 0.3; q += 0.34) {
        const a = s.mundo(px + (rnd() - 0.5) * 0.24, q), b = s.mundo(px + (rnd() - 0.5) * 0.24, q + 0.44), c = s.mundo(px + (rnd() - 0.5) * 0.34, q + 0.2 + rnd() * 0.12), k = p.length / 3, h = 0.86 + rnd() * 0.26;
        p.push(a.x, t.altura(a.x, a.z), a.z, b.x, t.altura(b.x, b.z), b.z, c.x, t.altura(c.x, c.z) + h, c.z); idx.push(k, k + 1, k + 2);
        n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      }
      t.malla('mies', s.x, s.z, p, idx, tono[Math.floor(rnd() * 3)], n);
    }
    espantapajaros(s, z.hx * 0.3, z.hz * 0.2); carro(s, -z.hx * 0.4, z.hz + 1.1, 1.6, 'heno');
  },
  vinedo(s, z, rnd) {
    for (let x = -z.hx + 0.8; x < z.hx - 0.3; x += 2.1) {
      for (let q = -z.hz + 0.5; q <= z.hz - 0.4; q += 2.4) { const y = s.suelo(x, q); s.caja('madera', 0.09, 1.7, 0.09, x, y + 0.7, q); }
      for (let q = -z.hz + 0.9; q < z.hz - 0.6; q += 0.72) { const y = s.suelo(x, q); s.mata('follaje', 0.46, x + (rnd() - 0.5) * 0.14, y + 1.05 + rnd() * 0.2, q, { col: rnd() < 0.75 ? '#ffffff' : '#efe3a0', ry: q * 3, sx: 0.62, sy: 0.85 }); if (rnd() < 0.6) s.bola('labor', 0.11, x + (rnd() < 0.5 ? -0.28 : 0.28), y + 0.78, q, { col: '#4a2350', sy: 1.6 }); s.tubo('madera', 0.05, 0.8, x, y + 0.4, q, { n: 5 }); }
    }
    cajon(s, 0.2, z.hz - 0.5, 0.6, '#4a2350');
  },
  colmenas(s, z, rnd) {
    for (let i = 0; i < 5; i++) { const x = -z.hx + 0.9 + i * (z.hx * 2 - 1.8) / 4, q = i % 2 ? 0.7 : -0.5, y = s.suelo(x, q); s.caja('madera', 0.7, 0.36, 0.7, x, y + 0.15, q); [0.36, 0.33, 0.27, 0.17].forEach((r, k) => s.tubo('color', r, 0.17, x, y + 0.42 + k * 0.16, q, { r2: 0.9, n: 10, col: k % 2 ? COLOR.paja : COLOR.paja2 })); s.caja('color', 0.13, 0.09, 0.05, x, y + 0.4, q + 0.35, { col: '#1d1610' }); }
    for (let k = 0; k < 26; k++) { const x = (rnd() - 0.5) * z.hx * 2, q = (rnd() - 0.5) * z.hz * 2, y = s.suelo(x, q); s.caja('labor', 0.02, 0.4, 0.02, x, y + 0.2, q, { col: COLOR.hoja }).bola('labor', 0.07, x, y + 0.42, q, { col: COLOR.flores[k % 6] }); }
  },
  pajar(s, z, rnd) {
    for (const [x, q, r] of [[-z.hx * 0.45, -z.hz * 0.35, 1.7], [z.hx * 0.45, z.hz * 0.1, 1.35]]) { const y = s.suelo(x, q); s.tubo('color', r, 1.7, x, y + 0.75, q, { r2: 1.12, n: 11, col: COLOR.paja, var: 0.2 }).pieza('tubo:11:4', 'color', r * 1.16, 1.5, r * 1.16, x, y + 2.34, q, { col: COLOR.paja2, var: 0.2 }).barra('madera', [x, y + 2.8, q], [x, y + 3.6, q], 0.09); }
    bala(s, -0.6, z.hz - 0.8); bala(s, 0.6, z.hz - 0.9, 0.2); bala(s, 0, z.hz - 0.85, 0.1, 0.5); carro(s, z.hx * 0.5, z.hz - 0.9, 1.9, 'heno');
  },
  cementerio(s, z, rnd, ctx) {
    const nx = Math.floor((z.hx * 2 - 2) / 2.1), nz = Math.floor((z.hz * 2 - 3) / 2.7);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (Math.abs(i - (nx - 1) / 2) < 0.6 || rnd() < 0.12) continue;
      const x = -z.hx + 1.6 + i * (z.hx * 2 - 3.2) / Math.max(1, nx - 1), q = -z.hz + 1.6 + j * 2.7, g = s.otro(x, q, (rnd() - 0.5) * 0.12), t = rnd(), inc = (rnd() - 0.5) * 0.14;
      g.caja('trim', 0.95, 0.24, 1.8, 0, 0.03, 0.7, { uv: 1.3 });
      if (t < 0.4) g.caja('piedra', 0.72, 1.3, 0.16, 0, 0.45, -0.2, { rz: inc, uv: 1.2 }).pieza('tubo:12:100', 'piedra', 0.36, 0.16, 0.36, 0, 1.1, -0.2, { rx: Math.PI / 2 });
      else if (t < 0.75) g.caja('trim', 0.17, 1.6, 0.15, 0, 0.6, -0.2, { rz: inc }).caja('trim', 0.75, 0.17, 0.15, 0, 1, -0.2, { rz: inc });
      else g.caja('piedra', 0.55, 0.9, 0.42, 0, 0.35, -0.2).pieza('tubo:4:0', 'trim', 0.45, 0.6, 0.45, 0, 1.08, -0.2, { ry: Math.PI / 4 });
      if (rnd() < 0.45) for (let k = 0; k < 4; k++) g.bola('color', 0.08, (k - 1.5) * 0.13, 0.22, 0.2, { col: COLOR.flores[Math.floor(rnd() * 6)] });
    }
    for (const q of [-1.15, 1.15]) s.caja('piedra', 0.55, 3, 0.55, q, s.suelo(q, z.hz) + 1.1, z.hz);
    const y = s.suelo(0, z.hz); s.caja('trim', 3.1, 0.3, 0.7, 0, y + 2.75, z.hz).caja('trim', 0.16, 0.9, 0.14, 0, y + 3.3, z.hz).caja('trim', 0.55, 0.15, 0.14, 0, y + 3.42, z.hz);
    for (const [x, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = s.mundo(x * (z.hx - 0.9), q * (z.hz - 0.9)); ctx.arbol(p.x, p.z, 'cipres', rnd()); }
  },
  parque(s, z, rnd, ctx) {
    const r = Math.min(z.hx, z.hz) * 0.42, n = 26, t = s.t;
    let yA = Infinity; for (let k = 0; k < n; k++) yA = Math.min(yA, s.suelo(Math.cos(k / n * TAU) * r * 1.25, Math.sin(k / n * TAU) * r));
    // estanque: agua a la altura de la orilla más baja y un borde de cantos
    const p = [], idx = [], c0 = s.mundo(0, 0), yw = Math.max(yA, s.suelo(0, 0) + 0.03) + 0.05 + s.y; p.push(c0.x, yw, c0.z);
    for (let k = 0; k <= n; k++) { const a = k / n * TAU, w = 1 + 0.1 * Math.sin(a * 3 + 1), m = s.mundo(Math.cos(a) * r * 1.25 * w, Math.sin(a) * r * w); p.push(m.x, yw, m.z); if (k) idx.push(0, k + 1, k); }
    t.malla('agua', s.x, s.z, p, idx, '#ffffff');
    for (let k = 0; k < n * 1.5; k++) { const a = k / (n * 1.5) * TAU, w = 1 + 0.1 * Math.sin(a * 3 + 1), x = Math.cos(a) * r * 1.27 * w, q = Math.sin(a) * r * 1.03 * w; s.bola('piedra', 0.3 + rnd() * 0.18, x, yw - s.y - 0.05, q, { sy: 0.8, ry: rnd() * 6 }); }
    for (let k = 0; k < 9; k++) { const a = rnd() * TAU, q = rnd() * r * 0.75, x = Math.cos(a) * q * 1.2, zz = Math.sin(a) * q; s.tubo('color', 0.2 + rnd() * 0.12, 0.015, x, yw - s.y + 0.015, zz, { n: 9, col: COLOR.hoja2 }); if (k % 3 === 0) s.bola('color', 0.09, x, yw - s.y + 0.08, zz, { col: COLOR.rosa, det: 1, sy: 0.7 }); }
    [[0, z.hz - 1.1, Math.PI], [0, -z.hz + 1.1, 0], [z.hx - 1.1, 0, -Math.PI / 2], [-z.hx + 1.1, 0, Math.PI / 2]].forEach(([x, q, a]) => banco(s, x, q, a));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, q], k) => { const m = s.mundo(x * (z.hx - 2), q * (z.hz - 1.8)); ctx.arbol(m.x, m.z, k % 2 ? 'flor' : 'sombra', rnd()); });
    for (let k = 0; k < 46; k++) { const a = rnd() * TAU, x = Math.cos(a) * (r * 1.25 + 0.7 + rnd() * 0.7), q = Math.sin(a) * (r + 0.7 + rnd() * 0.7), y = s.suelo(x, q); s.mata('follaje', 0.2, x, y + 0.1, q, { ry: a * 5 }).bola('labor', 0.075, x, y + 0.29, q, { col: COLOR.flores[Math.floor(a * 1.6) % 6] }); }
  }
};

// ---------------------------------------------------------------- fachadas
const SIMBOLO = {
  panaderia: s => s.bola('color', 0.2, 0, 0, 0, { col: '#c98b3c', det: 1, sx: 1.4, sy: 0.7, sz: 0.4 }),
  sastreria: s => s.caja('color', 0.07, 0.5, 0.1, -0.08, 0, 0, { rz: 0.4, col: '#c9ced4' }).caja('color', 0.07, 0.5, 0.1, 0.08, 0, 0, { rz: -0.4, col: '#c9ced4' }),
  botica: s => s.tubo('color', 0.17, 0.26, 0, -0.06, 0, { r2: 1.2, col: '#e9e2d2' }).barra('color', [0, 0, 0], [0.18, 0.28, 0], 0.05, { col: '#5a8a4a' }),
  carpinteria: s => s.caja('color', 0.5, 0.15, 0.08, 0, 0, 0, { rz: 0.4, col: '#c9ced4' }).caja('color', 0.16, 0.2, 0.1, -0.24, -0.11, 0, { rz: 0.4, col: '#7a4a26' }),
  alfareria: s => s.bola('color', 0.18, 0, -0.03, 0, { col: COLOR.barro, det: 1, sz: 0.6 }).tubo('color', 0.09, 0.14, 0, 0.17, 0, { r2: 1.3, col: COLOR.barro }),
  barberia: s => { for (let k = 0; k < 4; k++) s.tubo('color', 0.08, 0.12, 0, -0.18 + k * 0.12, 0, { col: k % 2 ? '#e9e2d2' : COLOR.roja }); },
  zapateria: s => s.caja('color', 0.18, 0.34, 0.1, -0.08, 0.05, 0, { col: '#6b3f22' }).caja('color', 0.36, 0.13, 0.1, 0.01, -0.14, 0, { col: '#6b3f22' }),
  libreria: s => s.caja('color', 0.24, 0.32, 0.08, -0.12, 0, 0, { rz: 0.12, col: '#7a2f2a' }).caja('color', 0.24, 0.32, 0.08, 0.12, 0, 0, { rz: -0.12, col: '#e9e2d2' })
};
function letrero(s, oficio, x, y, z) {
  s.barra('hierro', [x, y + 0.45, z - 0.35], [x, y + 0.45, z + 0.85], 0.05).barra('hierro', [x, y + 0.1, z - 0.2], [x, y + 0.45, z + 0.3], 0.03);
  for (const q of [0.15, 0.72]) s.barra('hierro', [x, y + 0.45, z + q], [x, y + 0.3, z + q], 0.02);
  s.pieza('tubo:14:100', 'madera', 0.42, 0.07, 0.42, x, y - 0.1, z + 0.44, { rz: Math.PI / 2 });
  for (const q of [-0.07, 0.07]) { const k = s.otro(x + q, z + 0.44, Math.PI / 2, { y: s.y + y - 0.1 }); SIMBOLO[oficio](k); }
}
function genero(s, oficio, w, z) { // lo que cada oficio saca a la puerta
  const x = w / 2 - 0.9;
  if (oficio === 'panaderia') { s.caja('madera', 1.2, 0.7, 0.45, x, 0.35, z); for (let k = 0; k < 6; k++) s.bola('color', 0.11, x - 0.4 + (k % 3) * 0.38, 0.75, z - 0.1 + (k > 2 ? 0.2 : 0), { col: '#c98b3c', sx: 1.4, det: 1 }); }
  else if (oficio === 'alfareria') for (let k = 0; k < 5; k++) { const q = x - 0.8 + k * 0.38, r = 0.14 + (k % 3) * 0.04; s.bola('color', r, q, r, z, { col: k % 2 ? COLOR.barro : COLOR.barro2, det: 1 }).tubo('color', r * 0.5, r, q, r * 2, z, { r2: 1.4, col: COLOR.barro }); }
  else if (oficio === 'carpinteria') { s.caja('madera', 1.3, 0.08, 0.4, x, 0.6, z); for (const q of [-0.5, 0.5]) s.caja('madera', 0.08, 0.6, 0.35, x + q, 0.3, z); s.barra('madera', [x - 0.9, 0, z - 0.1], [x - 0.75, 1.9, z - 0.28], 0.12); }
  else if (oficio === 'sastreria') for (let k = 0; k < 4; k++) s.pieza('tubo:8:100', 'color', 0.1, 0.9, 0.1, x - 0.35 + k * 0.24, 0.45, z, { col: COLOR.tela[(k * 2 + 1) % 7] });
  else if (oficio === 'botica') for (let k = 0; k < 4; k++) maceta(s, x - 0.7 + k * 0.42, z, COLOR.flores[(k + 3) % 6], 0.7);
  else barril(s, x, z);
}

function banderines(s, a, b, y1, y2, rnd) { // cuerda con triángulos de colores entre dos puntos locales
  const n = Math.max(6, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.55)), en = t => [a[0] + (b[0] - a[0]) * t, y1 + (y2 - y1) * t - Math.sin(Math.PI * t) * 0.9, a[1] + (b[1] - a[1]) * t];
  const t = s.t, i0 = Math.floor(rnd() * 5);
  for (let k = 0; k < 6; k++) s.barra('color', en(k / 6), en((k + 1) / 6), 0.02, { col: '#4a3a28' });
  for (let k = 0; k < n; k++) {
    const p = en((k + 0.12) / n), q = en((k + 0.88) / n), A = s.mundo(p[0], p[2]), B = s.mundo(q[0], q[2]);
    t.malla('mies', s.x, s.z, [A.x, s.y + p[1], A.z, B.x, s.y + q[1], B.z, (A.x + B.x) / 2, s.y + (p[1] + q[1]) / 2 - 0.42, (A.z + B.z) / 2], [0, 1, 2], COLOR.bandera[(k + i0) % 5]);
  }
}

/** Humo de las chimeneas: una sola malla de puntos para todo el pueblo. */
function humo(THREE, bocas) {
  const N = 9, n = bocas.length * N, p = new Float32Array(n * 3), f = new Float32Array(n * 2);
  bocas.forEach((b, i) => { for (let k = 0; k < N; k++) { const j = i * N + k; p.set([b.x, b.y, b.z], j * 3); f[j * 2] = k / N + (i * 0.137) % 1; f[j * 2 + 1] = b.fuerza || 1; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aFase', new THREE.BufferAttribute(f, 2));
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uLuz: { value: 1 } }]), fog: true, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 aFase; uniform float uT; varying float vA; varying float vG;
      #include <fog_pars_vertex>
      void main(){ float t = fract(aFase.x + uT * 0.07); vec3 q = position; float s = aFase.x * 41.0;
        q.y += t * 6.5; q.x += t * t * 2.6 + sin(t * 7.0 + s) * 0.3 * t; q.z += t * t * 0.9 + cos(t * 6.0 + s) * 0.3 * t;
        vec4 mvPosition = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = min(220.0, (0.5 + t * 2.1) * projectionMatrix[1][1] * 420.0 / max(0.5, -mvPosition.z));
        vA = smoothstep(0.0, 0.12, t) * (1.0 - t) * (1.0 - t) * 0.34 * aFase.y; vG = s;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uLuz; varying float vA; varying float vG;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float r = length(c) + 0.13 * sin(atan(c.y, c.x) * 3.0 + vG); float a = vA * smoothstep(1.0, 0.1, r); if (a < 0.004) discard;
        gl_FragColor = vec4(vec3(0.62, 0.63, 0.66) * uLuz, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 3; o.name = 'villa-humo'; o.userData.sinRecorte = true;
  return o;
}

/**
 * Construye las piezas de un plano. ctx: { THREE, plano, altura(x, z), mats: { piedra, trim, pared, madera, tejado, hierro,
 * brillo }, casas: [{ id, x, z, rot, w, chimenea: {x,y,z} | null, piedra }], conMenaje, edit }
 * Devuelve { mallas, moviles, colisiones, decor, arboles, manadas, actualizar(t), detalle(camLocal) }.
 */
export function construirPiezasPueblo(ctx) {
  const { THREE, plano, altura } = ctx;
  const color = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.88 });
  const mies = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const agua = new THREE.MeshStandardMaterial({ color: '#3b6470', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88 });
  const propios = [color, mies, agua];
  const mats = Object.assign({ color, labor: color, mies, agua }, ctx.mats);
  const t = new Taller(THREE, mats, altura); if (mats.mTono) { t.desgaste = Object.assign({ mats: new Set(['mMuro', 'mTrim']) }, mats.mTono); delete mats.mTono; }
  ctx.sueltas = [];
  const colisiones = [], decor = [], arboles = [], manadas = [], moviles = [], animar = [];
  const quitado = id => !!(ctx.edit && ctx.edit.removedDecor && ctx.edit.removedDecor.has(id));
  const aleatorio = txt => { let h = (plano.seed ^ 2166136261) >>> 0; for (let i = 0; i < txt.length; i++) h = Math.imul(h ^ txt.charCodeAt(i), 16777619) >>> 0; return () => { h = (h + 0x6D2B79F5) >>> 0; let q = Math.imul(h ^ (h >>> 15), 1 | h); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; };
  const caja = (s, x, z, hx, hz, h, rot = 0) => { const m = s.mundo(x, z); colisiones.push({ type: 'box', x: m.x, z: m.z, hx, hz, rot: s.rot + rot, h }); };
  const circulo = (x, z, r, h) => colisiones.push({ type: 'circle', x, z, r, h });
  const api = {
    arbol(x, z, papel, v) { arboles.push({ x, z, papel, v }); circulo(x, z, 0.35, 5); },
    manada(z, v) { manadas.push({ zona: z, v }); },
    aspas(s, y, z) {
      const g = new Taller(THREE, mats, () => 0), q = g.sitio(0, 0, 0, { y: 0 });
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2, u = [Math.sin(a), Math.cos(a)], v = [Math.cos(a), -Math.sin(a)], P = (r, l) => [u[0] * r + v[0] * l, u[1] * r + v[1] * l, 0];
        q.barra('madera', P(0, 0), P(6.4, 0), 0.17); q.barra('madera', P(1.4, 1.15), P(6.3, 1.15), 0.07); for (let r = 1.4; r <= 6.3; r += 0.7) q.barra('madera', P(r, 0), P(r, 1.15), 0.06);
        const c = [P(1.5, 0.05), P(1.5, 1.1), P(6.2, 1.1), P(6.2, 0.05)].flat().map((w, i) => i % 3 === 2 ? 0.05 : w); g.malla('mies', 0, 0, c, [0, 1, 2, 0, 2, 3], '#e4dac4', [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
      }
      q.tubo('hierro', 0.32, 0.5, 0, 0, 0, { rx: Math.PI / 2 });
      const grupo = new THREE.Group(), m = s.mundo(0, z); grupo.position.set(m.x, s.y + y, m.z); grupo.rotation.y = s.rot; const giro = new THREE.Group(); grupo.add(giro);
      g.mallas().forEach(o => giro.add(o)); grupo.userData.movil = giro.userData.movil = true; moviles.push(grupo); animar.push(e => { giro.rotation.z = -e * 0.42; });
    }
  };

  // Casas por piezas (js/pueblo-casas.js)
  const chimeneas = [];
  (ctx.fichas || []).forEach(({ h, f }) => { const q = levantarCasa(t, h, f); if (q.chimenea) chimeneas.push(q.chimenea); });

  // Cercas, setos y sus entradas (js/pueblo-cercas.js)
  (ctx.cercas || []).forEach(c => (c.seto ? levantarSeto : levantarCerca)(t, c.p, c.q, c.e));
  (ctx.entradas || []).forEach(c => {
    if (!c.seto) return cancela(t, c, c.ancho, c.e);
    if (c.arco) arcoFlorido(t, c, c.ancho, c.e);
    else if (c.e.bolas) for (const k of [-1, 1]) bolaBoj(t, c.x + k * (c.ancho / 2 + 0.2) * Math.cos(c.rot), c.z - k * (c.ancho / 2 + 0.2) * Math.sin(c.rot), c.e);
  });

  // Edificios nuevos (los de siempre los hace js/village-core.js)
  plano.edificios.forEach(e => {
    if (e.modelo) { if (!(ctx.sinEdificio && ctx.sinEdificio(e.id))) levantarIglesia(t, e, ctx, caja); return; }
    const f = EDIFICIOS_3D[e.type]; if (!f || ctx.sinEdificio && ctx.sinEdificio(e.id)) return;
    let y = altura(e.x, e.z); const s = t.sitio(e.x, e.z, e.rot, { grande: true });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) y = Math.max(y, s.suelo(a * e.hx * 0.8, b * e.hz * 0.8) + s.y - 0.35);
    s.y = y;
    (f(s, api) || []).forEach(c => { if (c.circulo) circulo(e.x, e.z, c.circulo, c.h); else caja(s, c.x, c.z, c.hx, c.hz, c.h); });
  });

  // Murallas, castillo y plaza con escalones (js/pueblo-defensas.js decide dónde)
  const pared = c => colisiones.push(c);
  if (plano.muralla) levantarMuralla(t, plano, ctx, pared);
  if (plano.castillo && !(ctx.sinEdificio && ctx.sinEdificio('castillo'))) { levantarCastillo(t, plano, ctx, pared); decor.push({ id: 'castillo', x: plano.castillo.x, z: plano.castillo.z, r: plano.castillo.hx, label: plano.castillo.tipo === 'torre' ? 'Torre señorial' : 'Castillo', especial: true }); }
  if (plano.fortaleza) levantarFortaleza(t, plano, ctx, pared, decor);
  if (plano.plaza) levantarPlaza(t, plano, ctx, pared);
  if (plano.arroyo) levantarArroyo(t, plano, ctx, pared, api);
  if (plano.paseo) levantarPaseo(t, plano, ctx, pared, banco);

  // Centro de la plaza y plazuelas
  if (plano.centro !== 'fuente' && plano.centro !== 'libre' && !quitado('fuente_central')) {
    const s = t.sitio(0, 0, 0.4, { grande: true });
    if (plano.centro === 'crucero') { crucero(s, 1.35); circulo(0, 0, 2.7, 4); }
    else if (plano.centro === 'quiosco') { quiosco(s); circulo(0, 0, 3.8, 4); }
    else if (plano.centro === 'pozo') { s.tubo('trim', 3.1, 0.9, 0, -0.28, 0, { n: 12 }); s.y += 0.16; pozo(s, 1.35); circulo(0, 0, 2.2, 3); }
    else { bancoRedondo(s, 2.5); arboles.push({ x: 0, z: 0, papel: 'centenario', v: 0.5 }); circulo(0, 0, 2.6, 3); }
    decor.push({ id: 'fuente_central', x: 0, z: 0, r: 4.2, label: { crucero: 'Crucero', quiosco: 'Quiosco', pozo: 'Pozo', arbol: 'Árbol centenario' }[plano.centro] });
  }
  plano.plazuelas.forEach(p => {
    if (quitado(p.id)) return;
    const s = t.sitio(p.x, p.z, Math.atan2(-p.x, -p.z));
    if (p.tema === 'pozo') { pozo(s); circulo(p.x, p.z, 1.2, 3); }
    else if (p.tema === 'crucero') { crucero(s, 0.85); circulo(p.x, p.z, 1.6, 3); }
    else if (p.tema === 'fuentecilla') { fuentecilla(s); circulo(p.x, p.z, 1.5, 2.5); }
    else { bancoRedondo(s, 1.6); arboles.push({ x: p.x, z: p.z, papel: 'sombra', v: 0.6 }); circulo(p.x, p.z, 1.7, 3); }
    decor.push({ id: p.id, x: p.x, z: p.z, r: 2.4, label: 'Plazuela' });
  });

  // Zonas
  plano.zonas.forEach(z => {
    if (quitado(z.id) || !ZONAS[z.tipo]) return;
    const s = t.sitio(z.x, z.z, z.rot, { grande: z.casa ? 0 : 2 });
    ZONAS[z.tipo](s, z, aleatorio(z.id), api);
    if (z.tipo === 'pajar') { caja(s, -z.hx * 0.45, -z.hz * 0.35, 1.6, 1.6, 3); caja(s, z.hx * 0.45, z.hz * 0.1, 1.3, 1.3, 3); }
    if (z.tipo === 'parque') circulo(z.x, z.z, Math.min(z.hx, z.hz) * 0.42 + 0.3, 0.5);
    // tapia baja de piedra: tres lados en los patios (el cuarto es la casa), y cuatro con paso en el resto
    if (z.tipo === 'cementerio') {
      const lados = [[-z.hx, -z.hz, z.hx, -z.hz], [-z.hx, -z.hz, -z.hx, z.hz], [z.hx, -z.hz, z.hx, z.hz]], h = z.tipo === 'cementerio' ? 1.25 : 1.0;
      if (!z.casa) lados.push([-z.hx, z.hz, -1.2, z.hz], [1.2, z.hz, z.hx, z.hz]);
      lados.forEach(([x0, z0, x1, z1]) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.2)), ry = Math.atan2(-(z1 - z0), x1 - x0);
        for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * (k + 0.5) / n, q = z0 + (z1 - z0) * (k + 0.5) / n, y = s.suelo(x, q); s.caja('piedra', L / n + 0.04, h + 0.7, 0.36, x, y + (h - 0.7) / 2, q, { ry }).caja('trim', L / n + 0.08, 0.12, 0.48, x, y + h + 0.04, q, { ry }); }
        caja(s, (x0 + x1) / 2, (z0 + z1) / 2, L / 2, 0.22, h, ry);
      });
    }
  });

  // Delante de cada casa: macetas, barriles, bancos, leña y los letreros de los oficios
  if (ctx.conMenaje) ctx.casas.forEach(c => {
    const r = aleatorio('f' + c.id), s = t.sitio(c.x, c.z, c.rot), z = c.d / 2 + 0.38, w = c.w, az = r(), lado = c.ficha && Math.abs(c.ficha.puertaX) > 0.5 ? -Math.sign(c.ficha.puertaX) : az < 0.5 ? -1 : 1; // el menaje, lejos de la puerta
    s.y = altura(c.x, c.z);
    if (c.oficio) { letrero(s, c.oficio, -lado * (w / 2 - 0.75), 2.95, c.d / 2 - 0.05); const g = s.otro(0, 0, 0, { y: s.y + s.suelo(0, z) }); genero(g, c.oficio, w * (lado > 0 ? 1 : 1), z); }
    else {
      const q = r(), x = lado * (w / 2 - 0.8);
      if (q < 0.34) { maceta(s, x, z, COLOR.flores[Math.floor(r() * 6)]); maceta(s, x - lado * 0.5, z, COLOR.flores[Math.floor(r() * 6)], 0.75); }
      else if (q < 0.5) barril(s, x, z);
      else if (q < 0.62) { cajon(s, x, z, 0.55, r() < 0.6 ? COLOR.naranja : null); }
      else if (q < 0.74 && c.adosada) { const b = s.otro(x - lado * 0.4, z); b.caja('madera', 1.4, 0.07, 0.36, 0, 0.45, 0); for (const k of [-0.5, 0.5]) b.caja('madera', 0.1, 0.6, 0.3, k, 0.15, 0); }
      else if (q < 0.82) lena(s, x - lado * 0.2, z + 0.05, 1.3, 3);
    }
    if (r() < 0.5) maceta(s, -lado * (w / 2 - 0.55), z, COLOR.flores[Math.floor(r() * 6)], 0.85);
  });
  // carros, sacos y cajas arrimados a las calles principales
  if (ctx.conMenaje) plano.calles.filter(c => c.clase !== 'callejon').forEach(c => {
    const r = aleatorio('m' + c.id);
    for (let i = 6 + Math.floor(r() * 6); i < c.pts.length - 4; i += 9 + Math.floor(r() * 10)) {
      const a = c.pts[i - 1], b = c.pts[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, lado = r() < 0.5 ? -1 : 1, d = c.width / 2 + 1.5, x = c.pts[i].x - (b.z - a.z) / l * lado * d, z = c.pts[i].z + (b.x - a.x) / l * lado * d;
      if (!plano.rejilla.discoLibre(x, z, 0.8)) continue;
      const s = t.sitio(x, z, Math.atan2(b.x - a.x, b.z - a.z)), q = r();
      if (q < 0.3) { carro(s, 0, 0, 0, ['heno', 'calabazas', 'sacos'][Math.floor(r() * 3)]); caja(s, 0, 0, 0.85, 1.1, 1.2); }
      else if (q < 0.55) { banco(s, 0, 0, -lado * Math.PI / 2); caja(s, 0, 0, 0.35, 0.85, 0.8); }
      else if (q < 0.8) { cajon(s, 0, 0, 0.7); cajon(s, 0, 0.75, 0.6, COLOR.amarilla); barril(s, 0.1, -0.75); circulo(x, z, 0.7, 0.8); }
      else { sacos(s, 0, 0); barril(s, 0, 0.9); circulo(x, z, 0.6, 0.8); }
      plano.rejilla.disco(x, z, 1.2, SUELO.CESPED);
    }
  });
  // plaza en fiesta: mástiles con banderines
  if (ctx.conMenaje && ctx.fiesta) {
    const s = t.sitio(0, 0, 0, { grande: false }), n = plano.huecosPlaza.length;
    const P = plano.huecosPlaza.slice().sort((a, b) => a - b).map(a => { const R = plano.enBorde(a + 0.12, 14.4); return [Math.cos(a + 0.12) * R, Math.sin(a + 0.12) * R]; });
    P.forEach(([x, z]) => { const y = s.suelo(x, z); s.tubo('madera', 0.09, 5.4, x, y + 2.6, z, { r2: 0.7 }).bola('hierro', 0.12, x, y + 5.35, z, { det: 1 }); const m = s.mundo(x, z); circulo(m.x, m.z, 0.15, 5); });
    P.forEach((p, i) => { const q = P[(i + 1) % n]; if (n > 1) banderines(s, p, q, s.suelo(...p) + 5.2, s.suelo(...q) + 5.2, aleatorio('b' + i)); });
  }

  const mallas = t.mallas();
  const celdas = mallas.filter(m => m.userData.detalle);
  let ux = Infinity, uz = 0;
  return {
    mallas, moviles, sueltas: ctx.sueltas, colisiones, decor, arboles, manadas, chimeneas,
    actualizar(e) { for (const f of animar) f(e); },
    detalle(cam) { // oculta las parcelas de detalles que quedan lejos
      if (Math.hypot(cam.x - ux, cam.z - uz) < 3) return; ux = cam.x; uz = cam.z;
      for (const m of celdas) m.visible = Math.hypot(m.userData.celda.x - cam.x, m.userData.celda.z - cam.z) < m.userData.hasta;
    },
    /** Pone humo en estas bocas ([{ x, y, z, fuerza }]); devuelve la malla. Se llama cuando ya se sabe dónde están las chimeneas. */
    ponerHumo(lista) { const h = humo(THREE, lista); propios.push(h.material); animar.push(e => { h.material.uniforms.uT.value = e; }); return h; },
    liberar() { propios.forEach(m => m.dispose()); }
  };
}
