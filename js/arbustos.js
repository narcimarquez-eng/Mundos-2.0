// Arbustos silvestres: avellano, coscoja, enebro, retama, brezo y majuelo. Salen solos, siempre en el mismo sitio:
//   · en las laderas de pendiente media (en cualquier mapa menos el desierto), y
//   · en llano, donde hay hierba automática: en el borde y dentro de los bosques y en corros por los prados.
// Cada uno son ramas (láminas de assets/arboles/arbustos.webp, tools/preparar-arbustos.mjs) repartidas por su copa: de
// cerca, unos 250 triángulos; a más de CERCA metros, unos 35. Un solo material. No chocan.
// Cantidad: terreno.arbustos (0–1; sin definir = POR_DEFECTO; 0 = ninguno).
import * as THREE from 'three';

const E = window.Escenario;
export const POR_DEFECTO = 0.5;
const RADIO = { baja: 85, media: 145, alta: 210 };
const CERCA = { baja: 14, media: 30, alta: 46 };
const TESELA = 24, PASO = 2.4, N_LADO = TESELA / PASO;
const TOPE = 1600; // de cada especie y nivel
const SUELOS_SIN = new Set([5, 6, 11, 12, 13, 14, 15, 16, 17]); // arena, nieve, hielo y firmes
const SUAVE = new Set(['bosque', 'luz', 'spawn', 'animales', 'fauna', 'plantio', 'sonido', 'trigger', 'zona']);

// celda: lámina; alto y ancho (m, de radio); forma: 'mata' (copa redonda), 'huso' (en punta) o 'vara' (abanico desde el pie)
export const ARBUSTOS = {
  avellano: { celda: 0, alto: 2.1, ancho: 1.05, forma: 'mata', ramas: 52, rama: 0.95, tono: [0.90, 0.80, 0.46] },
  coscoja: { celda: 1, alto: 1.35, ancho: 0.95, forma: 'mata', ramas: 46, rama: 0.75, tono: [0.80, 0.72, 0.46] },
  enebro: { celda: 2, alto: 2.0, ancho: 0.72, forma: 'huso', ramas: 54, rama: 0.72, tono: [0.98, 0.90, 0.66] },
  retama: { celda: 3, alto: 1.35, ancho: 0.85, forma: 'vara', ramas: 24, rama: 1.15, tono: [0.80, 0.82, 0.70] },
  brezo: { celda: 4, alto: 0.6, ancho: 0.62, forma: 'vara', ramas: 24, rama: 0.52, tono: [0.80, 0.78, 0.76] },
  majuelo: { celda: 5, alto: 2.0, ancho: 1.0, forma: 'mata', ramas: 50, rama: 0.92, tono: [0.88, 0.80, 0.54] }
};
// Qué sale en cada lugar: [especie, peso]
export const LUGARES_ARBUSTO = {
  ladera: [['enebro', 3], ['coscoja', 3.5], ['brezo', 2.6], ['retama', 1.5], ['avellano', 0.8], ['majuelo', 0.3]],
  bosque: [['avellano', 4], ['coscoja', 2], ['majuelo', 0.7], ['brezo', 0.6]],
  pradera: [['avellano', 3], ['coscoja', 3], ['majuelo', 1.2], ['retama', 1]],
  seco: [['retama', 3], ['coscoja', 3], ['enebro', 1.5], ['brezo', 1.5]],
  frio: [['enebro', 4], ['brezo', 2]]
};

function hash(ix, iz, k) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(k + 211, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function elegirArbusto(lista, u) {
  let total = 0; for (const [, p] of lista) total += p;
  for (const [sp, p] of lista) { u -= p / total; if (u <= 0) return sp; }
  return lista[lista.length - 1][0];
}

// La copa: láminas que nacen dentro y asoman hacia fuera y hacia arriba. lejos: menos, más grandes y sin doblar
export function geometriaArbusto(sp, lejos) {
  const A = ARBUSTOS[sp], P = [], N = [], U = [], C = [], I = [];
  let s = 977 + A.celda * 131; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const n = lejos ? Math.round(A.ramas * 0.33) : A.ramas, T = A.rama * (lejos ? 1.55 : 1), tramos = lejos ? 1 : 2;
  const u0 = (A.celda % 3) / 3, v0 = A.celda < 3 ? 0.5 : 0, vara = A.forma === 'vara';
  const base = new THREE.Vector3(), d = new THREE.Vector3(), g = new THREE.Vector3(), lado = new THREE.Vector3(), cara = new THREE.Vector3(), p = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + r() * 0.5, f = (k + 0.5) / n;
    if (vara) { // en abanico desde el pie, las de fuera más tumbadas
      const q = Math.sqrt(f), tum = q * 0.95;
      base.set(Math.cos(a) * A.ancho * 0.42 * q, -0.05, Math.sin(a) * A.ancho * 0.42 * q);
      g.set(Math.cos(a) * Math.sin(tum), Math.cos(tum), Math.sin(a) * Math.sin(tum));
      d.copy(g).setY(g.y * 0.5).normalize();
    } else {
      const h = 0.1 + 0.9 * Math.pow(1 - f, 0.85); // de arriba abajo
      const perfil = A.forma === 'huso' ? Math.pow(1 - h, 0.7) * 1.15 + 0.12 : Math.sqrt(Math.max(0.05, 1 - Math.pow((h - 0.42) / 0.62, 2)));
      const dentro = k % 4 === 3 ? 0.45 : 0.72 + r() * 0.2; // una de cada cuatro, dentro: tapa los huecos
      const R = A.ancho * Math.min(1, perfil) * dentro;
      d.set(Math.cos(a), (h - 0.35) * 1.5, Math.sin(a)).normalize();
      g.set(Math.cos(a) * (0.55 + r() * 0.4), 0.55 + h * 0.6, Math.sin(a) * (0.55 + r() * 0.4)).normalize();
      base.set(Math.cos(a) * R, Math.max(-0.05, A.alto * h - T * 0.62), Math.sin(a) * R).addScaledVector(g, -T * 0.25);
      base.y = Math.max(base.y, -0.12);
    }
    // de cara hacia fuera, con un giro para que no parezcan escamas
    lado.crossVectors(g, d); if (lado.lengthSq() < 0.02) lado.set(-Math.sin(a), 0, Math.cos(a)); lado.normalize();
    cara.crossVectors(lado, g).normalize();
    const giro = (r() - 0.5) * 1.5; lado.applyAxisAngle(g, giro); cara.applyAxisAngle(g, giro);
    const largo = T * (0.78 + r() * 0.44), an = largo * 0.5 * (r() < 0.5 ? -1 : 1), cae = vara ? 0.1 : 0.16, b = P.length / 3, luz = 0.86 + r() * 0.28;
    for (let j = 0; j <= tramos; j++) {
      const t = j / tramos;
      p.copy(base).addScaledVector(g, largo * t).addScaledVector(d, largo * cae * t * t); p.y -= largo * cae * 0.6 * t * t;
      // hacia dentro y hacia abajo llega menos luz
      const fuera = Math.min(1, Math.hypot(p.x, p.z) / A.ancho), alto = Math.min(1, Math.max(0, p.y / A.alto));
      const ao = luz * (0.36 + 0.64 * Math.min(1, alto * 0.75 + fuera * 0.4));
      nn.set(p.x / A.ancho, 0.35 + alto * 0.9, p.z / A.ancho).normalize();
      for (const q of [-1, 1]) {
        P.push(p.x + lado.x * an * q, p.y + lado.y * an * q, p.z + lado.z * an * q); N.push(nn.x, nn.y, nn.z);
        U.push(u0 + (0.5 + q * 0.5) / 3, v0 + t * 0.5); C.push(ao * A.tono[0], ao * A.tono[1], ao * A.tono[2]);
      }
      if (j < tramos) { const o = b + j * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setIndex(I); geo.computeBoundingSphere();
  return geo;
}

let _tex = null;
export function textura() {
  if (_tex) return _tex;
  _tex = new THREE.TextureLoader().load(new URL('../assets/arboles/arbustos.webp', import.meta.url).href);
  _tex.colorSpace = THREE.SRGBColorSpace; _tex.anisotropy = 4;
  return _tex;
}
export const GLSL_OPACIDAD = `#include <map_fragment>
      { vec2 tArb = vMapUv * vec2(1152.0, 768.0); vec2 xArb = dFdx(tArb), yArb = dFdy(tArb);
        diffuseColor.a *= 1.0 + 0.3 * max(0.0, 0.5 * log2(max(dot(xArb, xArb), dot(yArb, yArb)))); }`;
// El azul del cielo, en la sombra, vuelve las hojas azuladas: se queda en gris verdoso, como en las copas de los árboles
const LUZ_CIELO = `#include <lights_fragment_maps>
  #if defined( RE_IndirectDiffuse ) && defined( USE_ENVMAP ) && defined( STANDARD )
    iblIrradiance = mix(iblIrradiance, dot(iblIrradiance, vec3(0.2126, 0.7152, 0.0722)) * vec3(1.0, 1.02, 0.78), 0.85);
  #endif`;
const NORMAL_SIN_GIRO = THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');
function crearMaterial(uTiempo, radio) {
  const mat = new THREE.MeshStandardMaterial({ map: textura(), alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.86, metalness: 0, envMapIntensity: 0.8 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTiempoArb = uTiempo; sh.uniforms.uRadioArb = { value: radio };
    sh.vertexShader = 'uniform float uTiempoArb;\nuniform float uRadioArb;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        vec3 oArb = instanceMatrix[3].xyz;
        float fArb = uTiempoArb * 1.35 + oArb.x * 0.23 + oArb.z * 0.19, hArb = max(0.0, transformed.y);
        transformed.x += (sin(fArb) + 0.35 * sin(fArb * 3.1 + position.z * 4.0)) * 0.016 * hArb * hArb;
        transformed.z += cos(fArb * 0.8) * 0.013 * hArb * hArb;
        // al final se encogen, cada uno a su distancia
        float lArb = distance(oArb.xz, cameraPosition.xz) + 14.0 * fract(sin(dot(oArb.xz, vec2(41.31, 17.77))) * 9137.31);
        transformed *= 1.0 - smoothstep(uRadioArb - 12.0, uRadioArb, lArb);
      }`);
    // Al alejarse, las hojas se harían transparentes al reducir la lámina: se les devuelve opacidad
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', NORMAL_SIN_GIRO).replace('#include <map_fragment>', GLSL_OPACIDAD).replace('#include <lights_fragment_maps>', LUZ_CIELO);
  };
  mat.customProgramCacheKey = () => 'arbustos-1';
  return mat;
}

export class Arbustos {
  // opts: { calidad, pradera } — de la Pradera salen los caminos, los bosques y los pueblos
  constructor({ calidad, pradera }) {
    const c = RADIO[calidad] ? calidad : 'media';
    this.p = pradera; this.radio = RADIO[c]; this.dCerca = CERCA[c];
    this.grupo = new THREE.Group(); this.grupo.name = 'arbustos';
    this.uTiempo = { value: 0 }; this.cache = new Map(); this.mallas = {}; this.centro = null; this.n = 0;
    this.evitar = []; // { x, z, r }: sitios que un juego quiere despejados (Escena3D.despejarArbustos)
    if (typeof document === 'undefined') return;
    const mat = crearMaterial(this.uTiempo, this.radio);
    for (const sp in ARBUSTOS) for (const k of ['cerca', 'lejos']) {
      const m = new THREE.InstancedMesh(geometriaArbusto(sp, k === 'lejos'), mat, 64);
      this._capacidad(m, 64); m.count = 0; m.name = 'Arbusto_' + sp + '_' + k; m.matrixAutoUpdate = false;
      m.receiveShadow = true; m.castShadow = c !== 'baja'; m.boundingSphere = new THREE.Sphere();
      this.mallas[sp + '|' + k] = m; this.grupo.add(m);
    }
  }
  _capacidad(m, n) {
    m.dispose(); // suelta los búferes viejos de la gráfica
    m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16).setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);
  }
  usar(esc) { this.esc = esc; this.evitar = []; this.invalidar(); }
  invalidar() { this.cache.clear(); this.centro = null; }
  densidad() { const v = this.esc.terreno.arbustos, d = v == null ? POR_DEFECTO : Number(v) || 0; return Math.max(0, Math.min(1, d)); }

  // Lugar y probabilidad (0–1) en (x, z), o null
  _lugar(x, z, N) {
    const esc = this.esc, t = esc.terreno, bio = t.bioma || 'templado';
    if (bio === 'desierto' || !E.dentro(esc, x, z)) return null;
    const g = E.aRejilla(esc, x, z), i = Math.round(g.gi), j = Math.round(g.gj);
    const pintada = t.vegetacion ? t.vegetacion[j * t.res + i] : 0;
    if (pintada) return null; // lo pintado a mano manda (también lo despejado)
    const pend = E.pendienteIdx(esc, i, j); if (pend > 0.7) return null;
    const suelo = E.materialEn(esc, i, j, E.rangoCache(esc)); if (SUELOS_SIN.has(suelo)) return null;
    const y = E.alturaEn(esc, x, z); if (t.agua && t.agua.activa && y < t.agua.nivel + 0.7) return null;
    const mancha = N.fbm(x / 27 + 5.1, z / 27 - 4.3, 3) * 0.5 + 0.5, frio = bio === 'nevado' || bio === 'volcanico';
    const corro = (a, b) => { const u = Math.max(0, Math.min(1, (mancha - a) / (b - a))); return u * u * (3 - 2 * u); };
    if (pend > 0.24) return { y, pend, lugar: frio ? 'frio' : 'ladera', d: 0.42 * corro(0.44, 0.66) * Math.max(0.35, 1 - Math.abs(pend - 0.43) / 0.4) };
    if (!(t.hierbaAuto > 0) || E.altoHierbaEn(esc, x, z) < 0.5) return null; // el césped segado va limpio
    const bq = this.p._bosqueEn(x, z);
    if (bq) {
      const m = bq.el.props.sotobosque || 'natural'; if (m !== 'natural' || bq.el.props.especie === 'cactus') return null;
      return { y, pend, lugar: frio ? 'frio' : 'bosque', d: (bq.t > 0.78 ? 0.34 : 0.15) * corro(0.3, 0.55) };
    }
    return { y, pend, lugar: frio ? 'frio' : suelo === 2 ? 'seco' : 'pradera', d: 0.3 * corro(0.56, 0.72) };
  }
  // ¿Cabe uno de radio r? Lejos de caminos, agua, pueblos y de todo lo colocado en el mapa
  _cabe(x, z, y, r) {
    const p = this.p; if (!p._libre(x, z, false, y) || p._bordeCamino(x, z) < r + 0.35) return false;
    if (p.escena && p.escena.muestrasCaminos) for (const c of p.escena.muestrasCaminos()) if (c.esRio && c.cerca(x, z, r + 0.4)) return false;
    for (const o of this._estorbos) if (Math.abs(o.x - x) < o.r + r && Math.hypot(o.x - x, o.z - z) < o.r + r) return false;
    return true;
  }
  _mirarEstorbos() {
    const v = this.p._villas || [];
    this._estorbos = this.esc.elementos.filter(e => !SUAVE.has(e.tipo)).map(e => { const w = v.find(q => q.id === e.id); return { x: e.x, z: e.z, r: w ? Math.sqrt(w.r2) + 3 : e.tipo === 'pueblo' ? E.radioElemento(e) : Math.max(1.6, E.radioElemento(e)) + 0.8 }; }).concat(this.evitar);
    const b = this.p._bosques || [];
    const firma = this._estorbos.map(o => Math.round(o.x * 2) + ',' + Math.round(o.z * 2) + ',' + Math.round(o.r * 2)).join('|') + '#' + b.map(o => [o.x, o.z, o.r].join()).join('|') + '#' + this.densidad() + '#' + (this.esc.terreno.hierbaAuto > 0);
    if (firma !== this._firma) { this._firma = firma; this.cache.clear(); }
  }

  // Arbustos de una tesela: [{ sp, m: 16 números, c: [r, g, b], x, z }, …]
  sembrar(tx, tz) {
    const sal = [], dens = this.densidad(); if (!dens) return sal;
    const N = this._N, bio = this.esc.terreno.bioma, eje = new THREE.Vector3(0, 1, 0), nor = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (let a = 0; a < N_LADO; a++) for (let b = 0; b < N_LADO; b++) {
      const ix = tx * N_LADO + a, iz = tz * N_LADO + b, u = hash(ix, iz, 1);
      if (u > 0.42 * dens * 2) continue; // más no puede haber: lo barato primero
      const x = (ix + 0.1 + hash(ix, iz, 2) * 0.8) * PASO, z = (iz + 0.1 + hash(ix, iz, 3) * 0.8) * PASO, l = this._lugar(x, z, N);
      if (!l || u > l.d * dens * 2) continue;
      // por corros de la misma especie, con alguno suelto
      const sp = elegirArbusto(LUGARES_ARBUSTO[l.lugar], hash(ix, iz, 4) < 0.16 ? hash(ix, iz, 5) : hash(Math.floor((x + N.ruido(z / 9, x / 9) * 5) / 15), Math.floor((z + N.ruido(x / 9, z / 9) * 5) / 15), 6));
      const A = ARBUSTOS[sp], tam = 0.62 + Math.pow(hash(ix, iz, 7), 1.6) * 0.75;
      if (!this._cabe(x, z, l.y, A.ancho * tam)) continue;
      const e = 1.2; nor.set(E.alturaEn(this.esc, x - e, z) - E.alturaEn(this.esc, x + e, z), 2 * e, E.alturaEn(this.esc, x, z - e) - E.alturaEn(this.esc, x, z + e)).normalize().lerp(eje, 0.6).normalize();
      q.setFromAxisAngle(eje, hash(ix, iz, 8) * Math.PI * 2).premultiply(q2.setFromUnitVectors(eje, nor));
      m4.compose(v.set(x, l.y - 0.08 - l.pend * A.ancho * tam * 0.35, z), q, s.set(tam, tam * (0.85 + hash(ix, iz, 9) * 0.3), tam));
      const t = 0.82 + hash(ix, iz, 10) * 0.34, c = [t * (0.94 + hash(ix, iz, 11) * 0.14), t, t * 0.96];
      if (bio === 'otono' && A.celda !== 2 && A.celda < 3) { c[0] *= 1.9; c[1] *= 0.86; c[2] *= 0.6; }
      sal.push({ sp, m: m4.toArray(), c, x, z });
    }
    return sal;
  }

  _juntar(cx, cz) {
    const sem = (this.esc.terreno.gen && this.esc.terreno.gen.semilla) || 1;
    if (!this._N || this._N.sem !== sem) { this._N = E.crearRuido(sem * 23 + 911); this._N.sem = sem; this.cache.clear(); }
    this._mirarEstorbos();
    const fin = performance.now() + 3, mitad = this.esc.terreno.tam / 2, n = Math.ceil(this.radio / TESELA) + 1, ox = Math.floor(cx / TESELA), oz = Math.floor(cz / TESELA), orden = [], por = {};
    this._pendiente = false;
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) orden.push([ox + a, oz + b, a * a + b * b]);
    orden.sort((p, q) => p[2] - q[2]);
    for (const [tx, tz] of orden) {
      const x0 = tx * TESELA, z0 = tz * TESELA;
      if (x0 > mitad || z0 > mitad || x0 + TESELA < -mitad || z0 + TESELA < -mitad) continue;
      if (Math.hypot(Math.max(x0 - cx, 0, cx - x0 - TESELA), Math.max(z0 - cz, 0, cz - z0 - TESELA)) > this.radio) continue;
      const k = tx + ',' + tz; let l = this.cache.get(k);
      if (!l) { if (performance.now() > fin) { this._pendiente = true; continue; } this.cache.set(k, l = this.sembrar(tx, tz)); if (this.cache.size > 900) this.cache.delete(this.cache.keys().next().value); }
      for (const o of l) { const cl = o.sp + (Math.hypot(o.x - cx, o.z - cz) < this.dCerca ? '|cerca' : '|lejos'); (por[cl] || (por[cl] = [])).push(o); }
    }
    this.n = 0;
    const caja = new THREE.Box3(), v = new THREE.Vector3();
    for (const cl in this.mallas) {
      const m = this.mallas[cl], l = por[cl] || [], c = Math.min(TOPE, l.length); m.count = c; this.n += c; if (!c) continue;
      if (m.instanceMatrix.count < c) this._capacidad(m, Math.ceil(c * 1.3 / 32) * 32);
      caja.makeEmpty();
      for (let i = 0; i < c; i++) { m.instanceMatrix.array.set(l[i].m, i * 16); m.instanceColor.array.set(l[i].c, i * 3); caja.expandByPoint(v.set(l[i].x, l[i].m[13], l[i].z)); }
      caja.getBoundingSphere(m.boundingSphere); m.boundingSphere.radius += 3.5;
      for (const [at, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { at.clearUpdateRanges(); at.addUpdateRange(0, c * w); at.needsUpdate = true; }
    }
  }
  actualizar(camara, dt) {
    this.uTiempo.value += dt; if (!this.esc) return;
    const x = camara.position.x, z = camara.position.z;
    if (!this.centro || this._pendiente || Math.hypot(x - this.centro.x, z - this.centro.z) > 5) { this.centro = { x, z }; this._juntar(x, z); }
  }
}
