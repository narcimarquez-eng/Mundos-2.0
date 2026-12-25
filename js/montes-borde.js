// Colinas o montañas que cierran el mapa (terreno.bordes = 'colinas' | 'montanas').
// Un anillo de terreno que nace en el borde, a su misma altura, y sube hacia fuera: detrás hay una segunda sierra. No
// cambia el mapa ni las alturas guardadas, y no hace falta que choque: el jugador ya no puede salir del mapa
// (resolverCapsula en js/mundo-sdk.js), así que se queda al pie de la ladera. Donde el borde está bajo el agua no hay
// ladera: sigue el agua y las montañas quedan al fondo, al otro lado.
// Usa el material del terreno (js/suelos.js) con su propia mezcla: mismas fotos, manchas, matas y bruma.
import * as THREE from 'three';
import { materialTerreno, crearMezcla, actualizarMezcla } from './suelos.js';

export const BORDES_MONTE = {
  colinas: { alto: 0.075, min: 14, max: 45, largo: 2.0, picos: 0.5 },   // alto: del lado del mapa · largo: base por metro de altura
  montanas: { alto: 0.2, min: 45, max: 130, largo: 1.0, picos: 1 }
};
const MARGEN = 30;      // m fuera del mapa en los que la cámara aún ve el anillo (una cámara en tercera persona se sale un poco)
const PROPIOS = new Set(['uMezcla', 'uTam', 'uRes']); // uniformes que no comparte con el terreno

const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const suave = u => { u = lim(u, 0, 1); return u * u * (3 - 2 * u); };
const sube = u => { u = lim(u, 0, 1); return 1 - (1 - u) * (1 - u); }; // empieza ya en cuesta

// Árboles de la ladera (terreno.arbolesBorde, 0–1). Van en grupos y solo donde la ladera es de hierba (en la roca, no)
export const ARBOLES_LADERA = { porDefecto: 0.6, tope: { baja: 450, media: 1100, alta: 1800 }, por1000: 12, fondo: 130, pendiente: 0.9 };

export const hayMontes = esc => !!(esc && esc.terreno && BORDES_MONTE[esc.terreno.bordes]);

// Relieve del anillo: { altura(x, z), tierra(x, z), ancho, alto }. Solo datos: sirve también en Node
export function relieveMontes(E, esc) {
  const t = esc.terreno, cfg = BORDES_MONTE[t.bordes], r = t.res, m = t.tam / 2, p = E.paso(esc), q = r - 1, n = 4 * q;
  const H = lim(t.tam * cfg.alto, cfg.min, cfg.max), L = H * cfg.largo, ancho = lim(t.tam, 260, 900);
  const nivel = t.agua && t.agua.activa ? t.agua.nivel : -Infinity;
  const N = E.crearRuido(((t.gen && t.gen.semilla) || 1) * 17 + 31), h = t.alturas;
  // Alturas del borde, en orden alrededor del mapa, y suavizadas: cuanto más lejos, menos se nota cada bache
  const borde = new Float32Array(n);
  for (let k = 0; k < q; k++) {
    borde[k] = h[k]; borde[q + k] = h[k * r + q]; borde[2 * q + k] = h[q * r + q - k]; borde[3 * q + k] = h[(q - k) * r];
  }
  const media = (a, metros) => {
    let o = a; const w = Math.max(1, Math.min(q >> 1, Math.round(metros / p)));
    for (let v = 0; v < 2; v++) {
      const s = new Float32Array(n); let suma = 0;
      for (let k = -w; k <= w; k++) suma += o[(k + n) % n];
      for (let k = 0; k < n; k++) { s[k] = suma / (2 * w + 1); suma += o[(k + w + 1) % n] - o[(k - w + n) % n]; }
      o = s;
    }
    return o;
  };
  const cerca = media(borde, 8), lejos = media(borde, 50);
  const seco = media(borde.map(v => suave((v - nivel + 0.6) / 1.2)), 18);
  let suelo = Infinity; for (const v of lejos) suelo = Math.min(suelo, v);
  suelo = Math.max(suelo, nivel);
  const lee = (a, s) => { const i = Math.floor(s), f = s - i; return a[i % n] * (1 - f) + a[(i + 1) % n] * f; };
  const sitio = (x, z) => {
    const cx = lim(x, -m, m), cz = lim(z, -m, m), ox = Math.abs(x) - m, oz = Math.abs(z) - m;
    const s = oz >= ox ? (z < 0 ? (cx + m) / p : 2 * q + (m - cx) / p) : (x > 0 ? q + (cz + m) / p : 3 * q + (m - cz) / p);
    return { s: lim(s, 0, n), d: Math.hypot(x - cx, z - cz) };
  };
  const cresta = (x, z) => { const n = N.ruido(x + N.ruido(z * 0.7, x * 0.7) * 0.5, z); return 1 - Math.min(1, (Math.sqrt(n * n + 0.012) - 0.11) * 2); }; // cresta redondeada
  // Aristas y barrancos: crestas dentro de crestas, más marcadas en lo alto (los valles se rellenan y quedan suaves)
  const aristas = (x, z) => {
    let s = 0, peso = 1, amp = 0.6, f = 1 / (1.25 * L);
    const wx = x + N.ruido(x / (0.9 * L) + 3.3, z / (0.9 * L)) * L * 0.22, wz = z + N.ruido(x / (0.9 * L), z / (0.9 * L) - 6.1) * L * 0.22;
    for (let o = 0; o < 4; o++) {
      const c = 1 - Math.min(1, (Math.hypot(N.ruido(wx * f + o * 17.3, wz * f - o * 9.1), 0.07) - 0.07) * 1.9), v = c * c * peso;
      s += v * amp; peso = lim(v * 1.8, 0, 1); amp *= 0.4; f *= 2.13;
    }
    return s;
  };
  const altura = (x, z) => {
    const { s, d } = sitio(x, z);
    if (d <= 0) return lee(borde, s);
    const hl = lee(lejos, s), base = lee(borde, s) * (1 - suave(d / 14)) + (lee(cerca, s) * (1 - suave(d / 60)) + hl * suave(d / 60)) * suave(d / 14);
    // Un borde que ya es alto sube menos
    const Hr = H * lim(1 - (hl - suelo) / (1.6 * H), 0.35, 1) * lim(0.9 + N.fbm(x / (1.7 * L), z / (1.7 * L), 3) * 0.9, 0.5, 1.5);
    const sierra = Hr * (0.52 * sube(d / L) + 0.48 * suave((d - 0.8 * L) / (2 * L)))
      + H * cfg.picos * (0.24 * suave(d / (0.9 * L)) * (cresta(x / L, z / L) - 0.4)
        + 0.85 * suave((d - 0.42 * ancho) / (0.4 * ancho)) * (0.7 * cresta(x / (3 * L) + 9.3, z / (3 * L) - 4.1) + 0.3 * cresta(x / (1.1 * L) - 2.7, z / (1.1 * L) + 5.5)))
      + H * cfg.picos * 0.5 * suave((d - 0.12 * ancho) / (0.35 * ancho)) * (aristas(x, z) - 0.32)
      + Math.min(d * 0.16, 2.4) * N.ruido(x / 13, z / 13);
    const w = lee(seco, s);
    if (w >= 0.999) return base + sierra;
    // Mar o lago que se sale del mapa: fondo bajo el agua y, muy lejos, la sierra de la otra orilla
    const mar = Math.min(base, nivel) - 1.5 * suave(d / 10) - Math.min(8, d * 0.05), otra = suave((d - 0.55 * ancho) / (0.35 * ancho)) * 0.7;
    const v = Math.max(w, otra);
    return mar + (Math.max(base, nivel) + sierra - mar) * v;
  };
  return { altura, tierra: (x, z) => lee(seco, sitio(x, z).s), haySeco: seco.some(v => v > 0.02), hayMar: seco.some(v => v < 0.98), ancho, alto: H, nivel };
}

// Sitios para los árboles: [{ x, y, z, a, b, c }] (a, b, c: azar de 0 a 1). y = altura de la malla en ese punto
export function sitiosLadera(E, esc, rel, altura, calidad) {
  const t = esc.terreno, A = ARBOLES_LADERA, k = lim(t.arbolesBorde == null ? A.porDefecto : Number(t.arbolesBorde) || 0, 0, 1);
  const m = t.tam / 2, D = Math.min(A.fondo, rel.ancho * 0.4), lado = m + D, sem = (t.gen && t.gen.semilla) || 1;
  const rng = E.mulberry32(sem * 7 + 5), N = E.crearRuido(sem * 3 + 77), out = [];
  if (k <= 0) return out;
  const meta = Math.round(Math.min(A.tope[calidad] || A.tope.media, 8 * m * D / 1000 * A.por1000) * k);
  for (let v = 0; v < meta * 30 && out.length < meta; v++) {
    const x = (rng() * 2 - 1) * lado, z = (rng() * 2 - 1) * lado, d = Math.max(Math.abs(x), Math.abs(z)) - m, a = rng(), b = rng(), c = rng();
    if (d < 5 || a < d / D * 0.75) continue;                       // más tupido abajo, claro hacia arriba
    if (N.fbm(x / 60, z / 60, 2) < 0.12 - (1 - d / D) * 0.1) continue; // bosquetes y claros
    if (rel.tierra(x, z) < 0.97) continue;
    const y = altura(x, z), px = (altura(x + 3, z) - altura(x - 3, z)) / 6, pz = (altura(x, z + 3) - altura(x, z - 3)) / 6, s = Math.hypot(px, pz);
    if (s > A.pendiente || y < rel.nivel + 1.5) continue;
    out.push({ x, y: y - 0.15 - s * 0.35, z, a: rng(), b, c });
  }
  return out;
}

export class MontesBorde {
  // o: { E, suelos, calidad, terreno (malla del mapa), agua (malla del agua o null), color(material) }
  constructor(esc, o) {
    const { E } = o, t = esc.terreno, baja = o.calidad === 'baja', rel = relieveMontes(E, esc), m = t.tam / 2, r = t.res, p = E.paso(esc);
    this.m = m; this.grupo = new THREE.Group(); this.grupo.name = 'montes-borde';

    // Material de cada punto: una rejilla que cubre mapa y anillo, con las mismas reglas que el terreno
    const R = baja ? 129 : 193, T = t.tam + 2 * rel.ancho, P = T / (R - 1), al = new Float32Array(R * R), mt = new Uint8Array(R * R);
    const rango = { min: Infinity, max: -Infinity };
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) {
      const x = -T / 2 + i * P, z = -T / 2 + j * P, k = j * R + i, dentro = Math.abs(x) <= m && Math.abs(z) <= m;
      const v = al[k] = dentro ? E.alturaEn(esc, x, z) : rel.altura(x, z);
      if (dentro) mt[k] = t.materiales[Math.round((z + m) / p) * r + Math.round((x + m) / p)];
      if (v < rango.min) rango.min = v; if (v > rango.max) rango.max = v;
    }
    const falso = Object.assign({}, esc, { elementos: [], caminos: [], terreno: Object.assign({}, t, { tam: T, res: R, alturas: al, materiales: mt }) });
    const uT = o.terreno && o.terreno.material.userData.u;
    if (o.suelos && uT) {
      this.mezcla = crearMezcla(R);
      actualizarMezcla(this.mezcla, falso, { i0: 0, i1: R - 1, j0: 0, j1: R - 1 }, rango);
      o.suelos.pedirCapas(this.mezcla.userData.capas);
      this.material = materialTerreno(o.suelos, this.mezcla, falso, { calidad: o.calidad, montes: true });
      const u = this.material.userData.u;
      for (const k in uT) if (!PROPIOS.has(k)) u[k] = uT[k]; // luz, bruma, nubes y tiempo: los del terreno
    } else this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });

    // Malla: filas alrededor del mapa, cada vez más separadas. La primera se mete bajo el borde para que no haya rendijas
    const paso = Math.max(1, Math.ceil((r - 1) / (baja ? 128 : 256))), q = Math.floor((r - 1) / paso), n = 4 * q, filas = [-p, 0];
    for (let d = Math.max(p * paso, 1.2), s = d; ; s = Math.min(s * (baja ? 1.3 : 1.17), rel.ancho / (baja ? 24 : 45)), d += s) { if (d > rel.ancho - s * 0.5) { filas.push(rel.ancho); break; } filas.push(d); }
    const F = filas.length, pos = new Float32Array((n + 1) * F * 3), col = new Float32Array((n + 1) * F * 3), c = new THREE.Color(1, 1, 1);
    const N = E.crearRuido(((t.gen && t.gen.semilla) || 1) + 555);
    for (let k = 0; k <= n; k++) {
      const lado = Math.floor(k / q) % 4, a = (k % q) / q * t.tam;
      const ex = lado === 0 ? a - m : lado === 1 ? m : lado === 2 ? m - a : -m, ez = lado === 0 ? -m : lado === 1 ? a - m : lado === 2 ? m : m - a;
      for (let f = 0; f < F; f++) {
        const e = 1 + filas[f] / m, x = ex * e, z = ez * e, o3 = (f * (n + 1) + k) * 3;
        pos[o3] = x; pos[o3 + 2] = z;
        pos[o3 + 1] = f === 0 ? E.alturaEn(esc, x, z) - 0.5 - p * 0.3 : f === 1 ? E.alturaEn(esc, x, z) - (paso > 1 ? 0.15 : 0) : rel.altura(x, z);
        if (!this.mezcla && o.color) c.copy(o.color(falso, lim(Math.round((x + T / 2) / P), 0, R - 1), lim(Math.round((z + T / 2) / P), 0, R - 1), rango));
        const v = 0.92 + N.fbm(x / 90, z / 90, 3) * 0.16;
        col[o3] = c.r * v; col[o3 + 1] = c.g * v; col[o3 + 2] = c.b * v;
      }
    }
    // Los barrancos, en penumbra, y las aristas, claras: de lejos es lo que dibuja la montaña
    for (let f = 4; f < F - 1; f++) for (let k = 0; k <= n; k++) {
      const Y = (ff, kk) => pos[(ff * (n + 1) + (kk + n) % n) * 3 + 1], o3 = (f * (n + 1) + k) * 3, s = filas[f + 1] - filas[f];
      const w = Math.max(1, Math.round(s * q / (t.tam + 2 * filas[f]))), hondo = ((Y(f - 1, k) + Y(f + 1, k) + Y(f, k - w) + Y(f, k + w)) / 4 - Y(f, k)) / s;
      const v = lim(1 - hondo * 1.5, 0.5, 1.3);
      for (let e = 0; e < 3; e++) col[o3 + e] *= v;
    }
    const aPos = new THREE.BufferAttribute(pos, 3), aCol = new THREE.BufferAttribute(col, 3), total = new THREE.BufferGeometry(), idx = [[], [], [], []];
    for (let k = 0; k < n; k++) for (let f = 0; f < F - 1; f++) {
      const a = f * (n + 1) + k, b = a + 1, c2 = a + n + 1, d = c2 + 1;
      idx[Math.floor(k / q)].push(a, b, c2, b, d, c2);
    }
    total.setAttribute('position', aPos); total.setIndex(idx.flat()); total.computeVertexNormals();
    const nor = total.attributes.normal;
    for (let f = 0; f < F; f++) { // la vuelta se cierra: misma normal en el primer punto y en el último
      const a = f * (n + 1), b = a + n, v = new THREE.Vector3(nor.getX(a) + nor.getX(b), nor.getY(a) + nor.getY(b), nor.getZ(a) + nor.getZ(b)).normalize();
      nor.setXYZ(a, v.x, v.y, v.z); nor.setXYZ(b, v.x, v.y, v.z);
    }
    for (let l = 0; l < 4; l++) { // un trozo por lado: los que quedan a la espalda no se dibujan
      const g = new THREE.BufferGeometry(), caja = new THREE.Box3(), v = new THREE.Vector3();
      g.setAttribute('position', aPos); g.setAttribute('normal', nor); g.setAttribute('color', aCol); g.setIndex(idx[l]);
      for (const i of idx[l]) caja.expandByPoint(v.fromBufferAttribute(aPos, i));
      g.boundingBox = caja; g.boundingSphere = caja.getBoundingSphere(new THREE.Sphere());
      const malla = new THREE.Mesh(g, this.material); malla.receiveShadow = true; malla.name = 'monte'; malla.renderOrder = 1; malla.userData.sinRecorte = true;
      this.grupo.add(malla);
    }

    // Altura de la malla (no la del relieve: a lo lejos las filas están separadas y un árbol quedaría en el aire)
    const alturaMalla = (x, z) => {
      const e = Math.max(Math.abs(x), Math.abs(z)) / m, d = (e - 1) * m, ex = x / e, ez = z / e;
      let f = 1; while (f < F - 2 && filas[f + 1] <= d) f++;
      const u = lim((d - filas[f]) / (filas[f + 1] - filas[f]), 0, 1), g = q / t.tam;
      const kk = lim(-ez >= m - 1e-4 ? (ex + m) * g : ex >= m - 1e-4 ? q + (ez + m) * g : ez >= m - 1e-4 ? 2 * q + (m - ex) * g : 3 * q + (m - ez) * g, 0, n - 1e-4);
      const k0 = Math.floor(kk), w = kk - k0, Y = (ff, k) => pos[(ff * (n + 1) + k) * 3 + 1];
      return (Y(f, k0) * (1 - w) + Y(f, k0 + 1) * w) * (1 - u) + (Y(f + 1, k0) * (1 - w) + Y(f + 1, k0 + 1) * w) * u;
    };
    this.sitiosArboles = () => sitiosLadera(E, esc, rel, alturaMalla, o.calidad);
    this.bruma = T / 2; // escala de la bruma del suelo del anillo (BORDE_MONTES en js/suelos.js), para que los árboles la sigan

    // El agua general sigue fuera del mapa hasta la otra orilla (el mar oceánico ya llega solo)
    if (o.agua && !o.agua.userData.marOceanico && rel.hayMar) this._agua(rel, o.agua, T);
    this.ancho = rel.ancho; this.alto = rel.alto;
  }

  _agua(rel, agua, T) {
    const m = this.m, B = [-T / 2, -m, m, T / 2], pos = [], prof = [], idx = [], S = 24;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      if (a === 1 && b === 1) continue;
      const ini = pos.length / 3;
      for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) {
        const x = B[a] + (B[a + 1] - B[a]) * i / S, z = B[b] + (B[b + 1] - B[b]) * j / S;
        pos.push(x, 0, z); prof.push(rel.nivel - rel.altura(x, z));
      }
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = ini + j * (S + 1) + i; idx.push(k, k + S + 1, k + 1, k + 1, k + S + 1, k + S + 2); }
    }
    const g = new THREE.BufferGeometry(), n = prof.length, uv = new Float32Array(n * 2), nor = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { uv[k * 2] = pos[k * 3] / 12; uv[k * 2 + 1] = pos[k * 3 + 2] / 12; nor[k * 3 + 1] = 1; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aProf', new THREE.Float32BufferAttribute(prof, 1));
    g.setAttribute('aOrilla', new THREE.BufferAttribute(new Float32Array(n).fill(2), 1)); g.setIndex(idx);
    const malla = new THREE.Mesh(g, agua.material); malla.position.y = agua.position.y; malla.renderOrder = agua.renderOrder; malla.receiveShadow = true;
    malla.name = 'agua-lejana'; malla.userData.sinRecorte = true; this.grupo.add(malla);
  }

  // Desde fuera del mapa (órbita del editor o del visor) el anillo taparía la vista: se quita. Devuelve si se ve
  ver(camara) {
    const c = camara.position, tope = this.m + MARGEN;
    return (this.grupo.visible = Math.abs(c.x) < tope && Math.abs(c.z) < tope);
  }

  liberar() {
    this.grupo.removeFromParent();
    this.grupo.traverse(o => o.geometry && o.geometry.dispose());
    this.material.dispose(); if (this.mezcla) this.mezcla.dispose();
  }
}
