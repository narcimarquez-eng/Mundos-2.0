// Hierba pisada: quien anda por la pradera la tumba a su paso y la hierba se levanta sola en unos segundos.
// Las huellas van en una textura pequeña que cubre LADO × LADO metros alrededor de la cámara y que lee el shader de las matas
// (js/pradera-atlas.js): cuesta lo mismo con un personaje que con cincuenta. Se usa con escena.pisarHierba(quien, pos, opts).
// Cada celda guarda un vector (hacia dónde cae la hierba) de largo 0 (de pie) a 1 (tumbada). La textura da la vuelta
// (módulo LADO), así que al moverse la cámara no hay que desplazar nada: solo se borran las celdas que quedan lejos.
import * as THREE from 'three';

export const LADO = 64, CELDAS = 128;
const CEL = LADO / CELDAS, MITAD = CELDAS / 2 - 1;
const SEGUNDOS = 9;          // lo que tarda en levantarse del todo
const SALTO = 8;             // más metros que esto en un fotograma es un teletransporte: no deja rastro
const ALTURA = 0.7;          // más alto que esto sobre el suelo (saltando, en un puente) no pisa
const mod = v => ((v % CELDAS) + CELDAS) % CELDAS;

// Lo mismo para las plantas (plantíos y plantas silvestres): sus materiales son compartidos, así que las huellas también.
// js/pradera.js lo pone al día en cada fotograma; centro es la cámara.
export const HUELLAS = { tex: { value: null }, viva: { value: 0 }, centro: { value: new THREE.Vector2() } };
export const GLSL_HUELLAS_DECL = 'uniform sampler2D uHuellas;\nuniform float uHuellasViva;\nuniform vec2 uHuellasCentro;\nuniform float uFlexPl;\n';
// Va tras <begin_vertex>. Cada hoja se aparta según dónde cae (no solo según la raíz): se abre paso entre los helechos
export const GLSL_HUELLAS = `
  if (uHuellasViva > 0.5) {
    mat4 matH = modelMatrix;
    #ifdef USE_INSTANCING
      matH = modelMatrix * instanceMatrix;
    #endif
    mat3 girH = mat3(matH);
    vec3 locH = girH * transformed;
    vec2 donH = matH[3].xz + locH.xz * 0.6;
    float disH = length(donH - uHuellasCentro);
    if (disH < 31.0) {
      vec2 pisH = (texture2D(uHuellas, donH / 64.0).rg * 255.0 - 128.0) / 127.0 * (1.0 - smoothstep(27.0, 31.0, disH)) * uFlexPl;
      float cuaH = min(1.0, length(pisH));
      if (cuaH > 0.02) {
        float altH = max(locH.y, 0.0), flexH = smoothstep(0.0, 0.3, altH);
        locH.y -= altH * 0.62 * cuaH * flexH;
        locH.xz += pisH * altH * 0.7 * flexH;
        transformed = (locH * girH) / dot(girH[0], girH[0]);
      }
    }
  }`;

export class HierbaPisada {
  constructor() {
    const n = CELDAS * CELDAS;
    this.x = new Float32Array(n); this.z = new Float32Array(n);
    this.ci = new Int32Array(n); this.cj = new Int32Array(n); // a qué celda del mundo pertenece cada hueco
    this.datos = new Uint8Array(n * 4).fill(128);
    this.tex = new THREE.DataTexture(this.datos, CELDAS, CELDAS, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.tex.wrapS = this.tex.wrapT = THREE.RepeatWrapping;
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
    this.tex.generateMipmaps = false; this.tex.needsUpdate = true;
    this.quienes = new Map();
    this.centro = { x: 0, z: 0 };
    this.vivas = 0;            // celdas con hierba tumbada
    this.reloj = 0;
  }

  limpiar() {
    this.x.fill(0); this.z.fill(0); this.datos.fill(128); this.quienes.clear(); this.vivas = 0; this.tex.needsUpdate = true;
  }

  // quien: cualquier clave que identifique al que pisa (objeto o texto). alto: metros de sus pies sobre el suelo
  pisar(quien, x, z, radio, alto) {
    let q = this.quienes.get(quien);
    if (!q) this.quienes.set(quien, q = { x, z, t: 0 });
    const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz);
    q.x = x; q.z = z; q.t = this.reloj;
    if (alto > ALTURA || Math.max(Math.abs(x - this.centro.x), Math.abs(z - this.centro.z)) > LADO / 2 + radio) return;
    const n = d > SALTO ? 1 : Math.max(1, Math.ceil(d / 0.3)), mx = d > 0.004 && d <= SALTO ? dx / d : 0, mz = d > 0.004 && d <= SALTO ? dz / d : 0;
    for (let k = 1; k <= n; k++) { const f = d > SALTO ? 0 : 1 - k / n; this._sello(x - dx * f, z - dz * f, radio, mx, mz); }
  }

  _sello(x, z, radio, mx, mz) {
    const R = radio + 0.45, gc = Math.floor(this.centro.x / CEL), hc = Math.floor(this.centro.z / CEL);
    const i0 = Math.floor((x - R) / CEL), i1 = Math.floor((x + R) / CEL), j0 = Math.floor((z - R) / CEL), j1 = Math.floor((z + R) / CEL);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (Math.abs(i - gc) > MITAD || Math.abs(j - hc) > MITAD) continue;
      const ex = (i + 0.5) * CEL - x, ez = (j + 0.5) * CEL - z, d = Math.hypot(ex, ez);
      if (d >= R) continue;
      const u = Math.min(1, Math.max(0, (d - radio * 0.6) / (R - radio * 0.6))), w = 1 - u * u * (3 - 2 * u);
      if (w < 0.02) continue;
      // En el centro cae hacia donde se anda; en los lados se abre hacia fuera
      const r = d / R, k = mod(j) * CELDAS + mod(i);
      let rx = d > 1e-4 ? ex / d : 0, rz = d > 1e-4 ? ez / d : 0;
      const atras = Math.min(0, rx * mx + rz * mz); rx -= atras * mx; rz -= atras * mz; // lo que queda detrás no se peina hacia atrás
      let vx = rx * (0.25 + r) + mx * (1.2 - r), vz = rz * (0.25 + r) + mz * (1.2 - r);
      if (this.ci[k] !== i || this.cj[k] !== j) { this.ci[k] = i; this.cj[k] = j; this.x[k] = this.z[k] = 0; }
      const antes = Math.hypot(this.x[k], this.z[k]);
      vx = vx * w + this.x[k] * (1 - w); vz = vz * w + this.z[k] * (1 - w);
      const l = Math.hypot(vx, vz) || 1, m = Math.max(antes, w);
      this.x[k] = vx / l * m; this.z[k] = vz / l * m;
      this.vivas++;
    }
  }

  // Una vez por fotograma: la hierba se va levantando y la textura se actualiza (solo si hay algo tumbado)
  actualizar(cx, cz, dt) {
    this.reloj += dt; this.centro.x = cx; this.centro.z = cz;
    if (this.quienes.size > 64) for (const [k, q] of this.quienes) if (this.reloj - q.t > 5) this.quienes.delete(k);
    if (!this.vivas) return;
    const baja = dt / SEGUNDOS, gc = Math.floor(cx / CEL), hc = Math.floor(cz / CEL), d = this.datos;
    let vivas = 0;
    for (let k = 0, o = 0; k < this.x.length; k++, o += 4) {
      const x = this.x[k], z = this.z[k];
      if (x === 0 && z === 0) { d[o] = d[o + 1] = 128; continue; }
      const m = Math.hypot(x, z), f = Math.max(0, m - baja) / m;
      if (f === 0 || Math.abs(this.ci[k] - gc) > MITAD || Math.abs(this.cj[k] - hc) > MITAD) { this.x[k] = this.z[k] = 0; d[o] = d[o + 1] = 128; continue; }
      this.x[k] = x * f; this.z[k] = z * f; vivas++;
      d[o] = 128 + Math.round(x * f * 127); d[o + 1] = 128 + Math.round(z * f * 127);
    }
    this.vivas = vivas;
    this.tex.needsUpdate = true;
  }

  // Hacia dónde y cuánto está tumbada la hierba en un punto (0–1): para tests y para la lógica de un juego (rastros)
  en(x, z) {
    const i = Math.floor(x / CEL), j = Math.floor(z / CEL), k = mod(j) * CELDAS + mod(i);
    return this.ci[k] === i && this.cj[k] === j ? { x: this.x[k], z: this.z[k], tumbada: Math.hypot(this.x[k], this.z[k]) } : { x: 0, z: 0, tumbada: 0 };
  }
}
