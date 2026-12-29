// Hierba, trigo, flores, hierba alta y bambú alrededor de la cámara, con los atlas de js/pradera-atlas.js.
// Qué crece en cada sitio lo decide Escenario.vegetacionEn (pintado a mano o automático sobre suelos de hierba).
// El suelo se reparte en teselas de 16 m; cada tesela se calcula una vez (cerca: matas cada ~0,9 m con la
// geometría de 3 planos; lejos: matas grandes cada ~2,2 m con la de 2 planos) y se guarda. Al moverse la cámara
// solo se juntan las teselas que tocan. Los bordes se funden con la distancia en el propio shader.
//
// Para dibujar poco: las teselas se juntan en lotes fijos en el mundo (32 m cerca, 64 m lejos), cada uno con su esfera
// envolvente, así que la cámara y cada cascada de sombra descartan los que no ven. Cada mata cercana se parte en dos
// mallas que comparten sus instancias: la base (la mitad de las briznas, hasta el final del anillo cercano) y el
// detalle (la otra mitad, que se encoge y desaparece a DETALLE metros). La sombra la da solo la base, hasta SOMBRA metros.
import { cantidadDetalle, calva, bosquesConHojas, hojarasca } from './detalle-suelo.js';
import * as THREE from 'three';
import { MatorralDesierto } from './matorral-desierto.js';
import { MatorralLadera } from './matorral-ladera.js';
import { Arbustos } from './arbustos.js';
import { HierbaPisada, HUELLAS } from './hierba-pisada.js';
import { PlantasSilvestres } from './plantas-silvestres.js';
import { anexarSencilla, usarTramo } from './pieza-sencilla.js';

const E = window.Escenario;
const L = window.PraderaAtlasLib;
const TIPOS = ['hierba', 'trigo', 'flores', 'hierbaAlta', 'bambu', 'juncos', 'camino']; // camino: mata corta y ligera, rellena los claros
const TESELA = 16;
// Cuánto se inclina cada tipo (1 = lo normal)
const INCLINACION = { hierba: 1, flores: 0.8, hierbaAlta: 1.25, trigo: 0.3, bambu: 0.25, juncos: 0.42, camino: 1 };

// Radios (m): cerca = matas detalladas, lejos = fin de la pradera
export const RADIOS_PRADERA = {
  baja: { cerca: 28, lejos: 90, paso: 1.05, pasoLejos: 2.80 },
  media: { cerca: 48, lejos: 148, paso: 0.86, pasoLejos: 2.40 },
  alta: { cerca: 68, lejos: 215, paso: 0.78, pasoLejos: 2.28 }
};
const DETALLE = { baja: 16, media: 24, alta: 36 };
const RELLENO = { baja: 0, media: 30, alta: 42 }; // hasta dónde se rellenan los claros con hierba corta
const SOMBRA = { baja: 0, media: 21, alta: 32 };
// En la cascada de sombra lejana un píxel mide casi 1 m: ahí una brizna no se ve y no se dibuja
const SEMIANCHO_SOMBRA_MAX = 220;
function antesSombra(_r, o, _c, camSombra) {
  o.userData.nReal = o.count;
  if (camSombra.isOrthographicCamera && (camSombra.right - camSombra.left) / 2 > SEMIANCHO_SOMBRA_MAX) o.count = 0;
  usarTramo(o.geometry, true); // la sombra no distingue los tramos de una brizna ni los pétalos
}
function trasSombra(_r, o) { o.count = o.userData.nReal; usarTramo(o.geometry, false); }
function antesDibujo(_r, _s, _c, geo) { usarTramo(geo, !!this.userData.sencilla); }
const LOTE_CERCA = 1, LOTE_LEJOS = 4; // teselas por lado de cada lote; los de cerca, pequeños: el detalle se decide por lote
// Color según el suelo donde crece (hierba ligeramente desaturada hacia oliva natural, hierba seca más dorada…)
const TINTE_SUELO = { 1: [0.88, 0.84, 0.72], 2: [2.15, 1.30, 0.95], 10: [0.85, 0.90, 0.72], 3: [1.06, 0.94, 0.76], 5: [1.12, 1.00, 0.70], 8: [0.88, 0.85, 0.68], 6: [1.05, 1.08, 1.1] };

function hash(ix, iz, k) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(k + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Parte una mata de briznas 3D en dos geometrías que comparten vértices: [base, detalle]. Las briznas (y las flores
// enteras, con su tallo) se reconocen por su fase (aBlade.y) y se reparten alternas, para que la base quede uniforme.
// Detrás de sus triángulos cada geometría lleva la mata sencilla, para las sombras y para lotes a más de DETALLE metros:
// un triángulo por brizna o tallo y tres por flor (js/pieza-sencilla.js).
function mataSencilla(fase, lista) {
  const piezas = new Map(), sal = [];
  const pieza = f => piezas.get(f) || piezas.set(f, { brizna: new Set(), flor: new Set() }).get(f);
  for (let i = 0; i < lista.length; i += 3) {
    const t = lista.slice(i, i + 3), esFlor = t.every(v => fase.getX(v) === 1), p = pieza(fase.getY(t[0]));
    for (const v of t) (esFlor ? p.flor : p.brizna).add(v);
  }
  for (const { brizna, flor } of piezas.values()) {
    const b = [...brizna].sort((x, y) => x - y);
    if (b.length) sal.push(b[0], b[1], b[b.length - 1]); // los dos vértices de la raíz y la punta
    // flor: centro y, por pétalo, borde, punta y borde. Un abanico con las puntas
    const f = [...flor].sort((x, y) => x - y), puntas = f.filter((_, k) => k % 3 === 2);
    for (let k = 2; k < puntas.length; k++) sal.push(puntas[0], puntas[k - 1], puntas[k]);
  }
  return sal;
}
export function partirMata(geo) {
  const fase = geo.attributes.aBlade, idx = geo.index;
  if (!fase || !idx) return null;
  const turno = new Map(), listas = [[], []];
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i), f = fase.getY(a);
    if (!turno.has(f)) turno.set(f, turno.size % 2);
    listas[turno.get(f)].push(a, idx.getX(i + 1), idx.getX(i + 2));
  }
  if (!listas[1].length) return null;
  return listas.map(l => {
    const g = new THREE.BufferGeometry();
    for (const k in geo.attributes) if (k !== 'aCell') g.setAttribute(k, geo.attributes[k]);
    g.setIndex(l);
    return anexarSencilla(g, mataSencilla(fase, l));
  });
}

export class Pradera {
  // opts: { renderer, calidad, sombras }
  constructor(opts) {
    this.o = opts;
    this.r = RADIOS_PRADERA[opts.calidad] || RADIOS_PRADERA.media;
    this.sombras = opts.sombras != null ? !!opts.sombras : (opts.calidad !== 'baja');
    this.grupo = new THREE.Group(); this.grupo.name = 'pradera';
    this.u = { uTime: { value: 0 }, uHeroXZ: { value: new THREE.Vector2() } };
    this.pisada = new HierbaPisada();
    if (opts.calidad !== 'baja') { this.u.uPisada = { value: this.pisada.tex }; this.u.uPisadaViva = { value: 0 }; }
    this.cache = new Map();     // 'tx,tz,nivel' → { ver, datos: { tipo: { m, c, col: Float32Array, n } } }
    this.capas = null;
    this.centro = null;
    this.visible = true;
    // Cactus y matorral del desierto (sobre la arena y los suelos secos): se encienden y apagan con la pradera
    this.desierto = new MatorralDesierto({ calidad: opts.calidad, libre: (x, z) => !this._areas || this._libre(x, z) });
    this.grupo.add(this.desierto.grupo);
    // Matorral bajo y parches de roca en laderas de transición (~15°–32°)
    this.ladera = new MatorralLadera({ calidad: opts.calidad, libre: (x, z, esJ, y) => !this._areas || this._libre(x, z, esJ, y) });
    this.grupo.add(this.ladera.grupo);
    // Avellanos, enebros, retamas, brezos… en laderas, bosques y prados
    this.arbustos = new Arbustos({ calidad: opts.calidad, pradera: this });
    this.grupo.add(this.arbustos.grupo);
    // Helechos, flores y plantas de orilla y de camino entre la hierba
    this.plantas = new PlantasSilvestres({ calidad: opts.calidad, uTiempo: this.u.uTime });
    this.grupo.add(this.plantas.grupo);
  }
  // Un molde por tipo y nivel (geometría y materiales); los lotes se crean a partir de él
  _crearCapas() {
    if (!L) { console.warn('Falta PraderaAtlasLib (js/pradera-atlas.js)'); return; }
    const r = this.r, rend = this.o.renderer, cal = RADIOS_PRADERA[this.o.calidad] ? this.o.calidad : 'media';
    this.dDetalle = DETALLE[cal]; this.dRelleno = RELLENO[cal]; this.dSombra = SOMBRA[cal];
    this.lotes = new Map();     // 'nivel,lx,lz' → { firma, mallas: { tipo: malla }, x, z, lado, nivel }
    this.libres = {};           // mallas sin usar, por molde
    this.capas = {};
    const sombra = { castShadow: true, sombraFadeStart: this.dSombra - 7, sombraFadeEnd: this.dSombra };
    for (const tipo of TIPOS) {
      const cerca = L.crearCapaPradera(THREE, tipo, 1, this.u, rend, tipo === 'camino' ? { fadeStart: this.dRelleno * 0.6, fadeEnd: this.dRelleno, castShadow: false } : Object.assign({ fadeStart: r.cerca - 9, fadeEnd: r.cerca }, sombra));
      const lejos = L.crearCapaPradera(THREE, tipo, 1, this.u, rend, { esLejana: true, castShadow: false, texCompartida: cerca.userData.atlasTex, fadeInStart: r.cerca - 9, fadeInEnd: r.cerca - 1, fadeStart: r.lejos - 30, fadeEnd: r.lejos });
      this.capas[tipo] = { cerca: { malla: cerca }, lejos: { malla: lejos } };
      const partes = cerca.userData.esGeo3D ? partirMata(cerca.geometry) : null;
      if (partes) {
        const detalle = L.crearCapaPradera(THREE, tipo, 1, this.u, rend, Object.assign({ fadeStart: this.dDetalle - 8, fadeEnd: this.dDetalle }, sombra));
        cerca.geometry = partes[0]; detalle.geometry = partes[1];
        detalle.name = cerca.name + '_detalle';
        this.capas[tipo].cerca.detalle = detalle;
      }
      for (const c of Object.values(this.capas[tipo])) {
        c.malla.geometry.computeBoundingSphere();
        c.margen = (c.malla.geometry.boundingSphere.center.length() + c.malla.geometry.boundingSphere.radius) * 1.6 + 0.6;
      }
    }
  }
  setSombras(v) {
    this.sombras = !!v;
    if (this.lotes) this._ajustarLotes();
  }

  _copiaMalla(molde, cap, compartir) {
    let geo = molde.geometry;
    if (!molde.userData.esGeo3D) {
      // las matas de atlas llevan su dibujo por instancia (aCell): geometría propia, para poder liberarla
      geo = molde.geometry.clone();
      geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2).setUsage(THREE.DynamicDrawUsage));
    }
    const m = new THREE.InstancedMesh(geo, molde.material, compartir ? 1 : cap);
    if (compartir) { m.instanceMatrix = compartir.instanceMatrix; m.instanceColor = compartir.instanceColor; }
    else {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    }
    m.name = molde.name; m.receiveShadow = molde.receiveShadow; m.castShadow = false;
    if (molde.customDepthMaterial) m.customDepthMaterial = molde.customDepthMaterial;
    m.onBeforeShadow = antesSombra; m.onAfterShadow = trasSombra;
    if (geo.userData.nCompleta) m.onBeforeRender = antesDibujo;
    m.userData = Object.assign({}, molde.userData);
    m.matrixAutoUpdate = false;
    m.boundingSphere = new THREE.Sphere();
    return m;
  }
  _tomarMalla(tipo, k, n) {
    const clave = tipo + k, pila = this.libres[clave] || (this.libres[clave] = []);
    // la más justa de las que caben
    let mejor = -1;
    for (let i = 0; i < pila.length; i++) if (pila[i].cap >= n && (mejor < 0 || pila[i].cap < pila[mejor].cap)) mejor = i;
    if (mejor >= 0) return pila.splice(mejor, 1)[0];
    const cap = Math.ceil(n * 1.2 / 64) * 64, c = this.capas[tipo][k];
    const malla = this._copiaMalla(c.malla, cap);
    const detalle = c.detalle ? this._copiaMalla(c.detalle, cap, malla) : null;
    if (detalle) { detalle.boundingSphere = malla.boundingSphere; malla.userData.detalle = detalle; }
    return { clave, cap, malla, detalle };
  }
  // Una malla de cada clase de hierba que puede salir en este mapa, para compilar sus programas antes de empezar.
  // Devuelve la función que las retira (quedan guardadas para usarlas luego)
  muestras() {
    if (!this.capas) return () => {};
    const auto = this._autoCfg(), hay = this.esc.terreno.hierbaAuto > 0, veg = new Set(this.esc.terreno.vegetacion || []);
    const puestas = [];
    for (const tipo of TIPOS) {
      if ((tipo === 'trigo' || tipo === 'bambu') && !(hay && auto[tipo]) && !(this.cuenta && this.cuenta[tipo].cerca + this.cuenta[tipo].lejos)) continue;
      if (!hay && !veg.size) continue;
      for (const k of ['cerca', 'lejos']) {
        const p = this._tomarMalla(tipo, k, 1);
        for (const m of [p.malla, p.detalle]) if (m) { m.count = 0; m.visible = true; m.castShadow = k === 'cerca' && tipo !== 'camino' && m === p.malla; this.grupo.add(m); }
        puestas.push(p);
      }
    }
    return () => { for (const p of puestas) this._soltarMalla(p); };
  }
  _soltarMalla(p) {
    this.grupo.remove(p.malla); if (p.detalle) this.grupo.remove(p.detalle);
    const pila = this.libres[p.clave];
    if (pila.length < 6) { pila.push(p); return; }
    if (!p.malla.userData.esGeo3D) p.malla.geometry.dispose();
    p.malla.dispose(); if (p.detalle) p.detalle.dispose();
  }
  _soltarLote(l) { for (const p of Object.values(l.mallas)) this._soltarMalla(p); l.mallas = {}; }

  // Rellena un lote con sus teselas: [tesela, …]. Solo se llama si alguna ha cambiado.
  _rellenarLote(l, teselas) {
    const total = {};
    for (const t of teselas) for (const tipo in t.datos) total[tipo] = (total[tipo] || 0) + t.datos[tipo].n;
    for (const tipo of Object.keys(l.mallas)) if (!total[tipo] || l.mallas[tipo].cap < total[tipo]) { this._soltarMalla(l.mallas[tipo]); delete l.mallas[tipo]; }
    for (const tipo in total) {
      const n = total[tipo];
      let p = l.mallas[tipo];
      if (!p) { p = l.mallas[tipo] = this._tomarMalla(tipo, l.k, n); this.grupo.add(p.malla); if (p.detalle) this.grupo.add(p.detalle); }
      const m = p.malla, celda = m.userData.esGeo3D ? null : m.geometry.attributes.aCell;
      let i0 = 0, yMin = Infinity, yMax = -Infinity;
      for (const t of teselas) {
        const d = t.datos[tipo]; if (!d) continue;
        m.instanceMatrix.array.set(d.m, i0 * 16); m.instanceColor.array.set(d.col, i0 * 3);
        if (celda) celda.array.set(d.c, i0 * 2);
        for (let i = 13; i < d.m.length; i += 16) { const y = d.m[i]; if (y < yMin) yMin = y; if (y > yMax) yMax = y; }
        i0 += d.n;
      }
      m.count = n; if (p.detalle) p.detalle.count = n;
      // solo se sube a la GPU la parte usada de cada búfer
      for (const [a, ancho] of [[m.instanceMatrix, 16], [m.instanceColor, 3], [celda, 2]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, n * ancho); a.needsUpdate = true; }
      const medio = l.lado / 2;
      m.boundingSphere.center.set(l.x + medio, (yMin + yMax) / 2, l.z + medio);
      m.boundingSphere.radius = Math.hypot(medio, medio, (yMax - yMin) / 2) + this.capas[tipo][l.k].margen + TESELA * 0.1;
    }
  }
  // Según la distancia a la cámara: ¿se dibuja el detalle del lote?, ¿da sombra?
  _ajustarLotes() {
    if (!this.centroCam) return;
    const { x: cx, z: cz } = this.centroCam;
    for (const l of this.lotes.values()) {
      if (l.k !== 'cerca') continue;
      const d = Math.hypot(Math.max(l.x - cx, 0, cx - l.x - l.lado), Math.max(l.z - cz, 0, cz - l.z - l.lado)) - 2;
      const sombra = this.sombras && d < this.dSombra;
      for (const tipo in l.mallas) {
        const { malla, detalle } = l.mallas[tipo];
        if (tipo === 'camino') { malla.visible = d < this.dRelleno; if (detalle) detalle.visible = malla.visible && d < this.dDetalle; continue; }
        malla.castShadow = sombra;
        if (detalle) detalle.visible = d < this.dDetalle;
        malla.userData.sencilla = d > this.dDetalle * 1.3;
      }
    }
  }

  // Escenario y escena (para la altura, los caminos y las áreas que no llevan hierba)
  usar(esc, escena) { this.esc = esc; this.escena = escena; this.pisada.limpiar(); this.invalidar(); this.desierto.usar(esc); this.ladera.usar(esc); this.arbustos.usar(esc); }
  // Vuelve a calcular todo, o solo las teselas de una región de la rejilla del terreno
  invalidar(reg) {
    this.desierto.invalidar();
    this.ladera.invalidar();
    this.arbustos.invalidar();
    if (!reg || !this.esc) { this.cache.clear(); this._aMedias = null; this.centro = null; return; }
    const p = E.paso(this.esc), m = this.esc.terreno.tam / 2;
    const x0 = Math.floor((-m + reg.i0 * p) / TESELA) - 1, x1 = Math.floor((-m + reg.i1 * p) / TESELA) + 1;
    const z0 = Math.floor((-m + reg.j0 * p) / TESELA) - 1, z1 = Math.floor((-m + reg.j1 * p) / TESELA) + 1;
    for (const k of Array.from(this.cache.keys())) { const [tx, tz] = k.split(',').map(Number); if (tx >= x0 && tx <= x1 && tz >= z0 && tz <= z1) this.cache.delete(k); }
    this.centro = null;
  }
  setVisible(v) { this.visible = v; this.grupo.visible = v; }

  _margenRuido(x, z) {
    return this._N ? this._N.ruido(x * 0.55 + 5.1, z * 0.55 - 3.7) * 0.28 : 0;
  }

  // Altura de la hierba dentro de los pueblos con trazado «villa»: 0 en calles, casas y labrados; corta en el resto; 1 fuera
  _enPueblo(x, z) {
    for (const v of this._villas || []) {
      const dx = x - v.x, dz = z - v.z; if (Math.abs(dx) > v.lado || Math.abs(dz) > v.lado) continue;
      const lx = dx * v.c + dz * v.s, lz = -dx * v.s + dz * v.c, q = v.plano.rejilla.en(lx, lz);
      if (q && q !== 4) return 0; // 4: SUELO.CESPED
      if (q === 4 || lx * lx + lz * lz < v.r2) return 0.42;
    }
    return 1;
  }

  // ¿Hay algo encima que impida la hierba? Caminos, fuentes, plazas de pueblos y bocas/suelos de cuevas.
  // Los caminos naturales dejan entrar la hierba hasta el borde irregular de la tierra sin invadir jamás el centro.
  _libre(x, z, esJuncos, y) {
    const jitter = this._margenRuido(x, z);
    if (this._villas && this._villas.length && this._enPueblo(x, z) === 0) return false;
    if (this.escena) {
      for (const c of this.escena.muestrasCaminos()) {
        if (esJuncos && c.esRio) continue;
        if (c.esRio) {
          if (c.cerca(x, z)) return false;
        } else if (c.borde) {
          // a trozos la hierba se come el borde; en otros se aparta
          if (c.borde(x, z) < (c.invade ? 0.08 + jitter * 1.9 - (c.fusion || 0) * 0.75 : 0.26 + jitter)) return false;
        } else if (c.cerca(x, z)) {
          return false;
        }
      }
    }
    if (this._fuentes && this._fuentes.length) {
      for (let i = 0; i < this._fuentes.length; i++) {
        const f = this._fuentes[i];
        if (Math.hypot(f.x - x, f.z - z) < f.r + 0.18 + jitter) return false;
      }
    }
    for (const a of this._areas) {
      if (esJuncos && a.esLago) {
        if (Math.hypot(a.x - x, a.z - z) < a.r * 0.84) return false;
      } else if (Math.hypot(a.x - x, a.z - z) < a.r) {
        return false;
      }
    }
    if (this._cuevas && this._cuevas.length) {
      for (const cv of this._cuevas) {
        if (Math.hypot(x - cv.cx, z - cv.cz) > cv.rMax) continue;
        for (let i = 0; i < cv.pts.length; i++) {
          const s = cv.pts[i];
          if (Math.hypot(x - s.wx, z - s.wz) <= s.r && (y == null || y <= s.yTop)) {
            return false;
          }
        }
      }
    }
    return true;
  }

  _autoCfg() {
    const p = (this.esc && this.esc.terreno && this.esc.terreno.praderaAuto) || null;
    return {
      hierba: !p || p.hierba !== false,
      flores: !p || p.flores !== false,
      hierbaAlta: !p || p.hierbaAlta !== false,
      juncos: !p || p.juncos !== false,
      trigo: !!(p && p.trigo),
      bambu: !!(p && p.bambu)
    };
  }

  // Juncos y espadañas automáticos en orillas de ríos, lagos y márgenes someros de agua
  _orillaJuncos(x, z, y) {
    const esc = this.esc;
    if (!(esc.terreno.hierbaAuto > 0)) return null;
    if (!this._autoCfg().juncos) return null;
    const baseAuto = Math.min(1, 0.45 + esc.terreno.hierbaAuto * 0.65);
    const macizo = this._N ? this._N.ruido(x / 5.4 + 31.2, z / 5.4 - 19.7) * 0.5 + 0.5 : 0.65;
    let mejor = 0, enAgua = false;

    // 1) Orillas de ríos (riachuelos): racimos naturales a ambos lados, entrando ligeramente en la lámina somera
    if (this.escena && this.escena.muestrasCaminos) {
      for (const c of this.escena.muestrasCaminos()) {
        if (!c.esRio || !c.infoRio) continue;
        const info = c.infoRio(x, z);
        if (!info || info.borde > 2.7 || info.d < info.ancho * 0.28) continue;
        const dy = y - info.nivel;
        if (dy < -0.32 || dy > 0.85) continue;
        // Densidad máxima justo junto a la línea de agua (dy ~ -0.10..+0.35) y en la franja de orilla
        const wAlt = dy < 0 ? Math.max(0, 1 + dy / 0.32) : Math.max(0, 1 - dy / 0.85);
        const wBorde = info.borde < 0 ? Math.max(0.25, (info.d - info.ancho * 0.28) / Math.max(0.4, info.ancho * 0.22)) : Math.max(0, 1 - info.borde / 2.7);
        const w = wAlt * wBorde * (0.35 + macizo * 0.95) * baseAuto;
        if (w > mejor) { mejor = w; enAgua = dy < 0.03; }
      }
    }

    // 2) Orillas de lagos colocados como elemento
    for (const l of this._lagos) {
      const dist = Math.hypot(x - l.x, z - l.z);
      if (dist < l.r * 0.72 || dist > l.r * 1.18) continue;
      const dy = y - l.nivel;
      if (dy < -0.30 || dy > 0.65) continue;
      const wRad = dist < l.r ? (dist - l.r * 0.72) / (l.r * 0.28) : 1 - (dist - l.r) / (l.r * 0.18);
      const wAlt = dy < 0 ? Math.max(0, 1 + dy / 0.30) : Math.max(0, 1 - dy / 0.65);
      const w = wRad * wAlt * (0.28 + macizo * 0.95) * baseAuto;
      if (w > mejor) { mejor = w; enAgua = dy < 0.03; }
    }

    // 3) Humedales y ensenadas en el borde del agua global (solo en parches orgánicos para no tapar todas las playas)
    const ag = esc.terreno.agua;
    const bio = esc.terreno.bioma;
    if (ag && ag.activa && bio !== 'desierto' && bio !== 'volcanico' && bio !== 'nieve') {
      const dy = y - ag.nivel;
      if (dy >= -0.24 && dy <= 0.48) {
        const humedal = this._N ? this._N.fbm(x / 24 - 5.3, z / 24 + 13.7, 2) : 0;
        if (humedal > 0.06) {
          const wAlt = dy < 0 ? Math.max(0, 1 + dy / 0.24) : Math.max(0, 1 - dy / 0.48);
          const w = wAlt * Math.min(1, (humedal - 0.06) * 2.4) * (0.3 + macizo * 0.85) * baseAuto;
          if (w > mejor) { mejor = w; enAgua = dy < 0.03; }
        }
      }
    }

    return mejor > 0.16 ? { tipo: 'juncos', d: Math.min(1, mejor), suelo: 8, enAgua } : null;
  }

  // Bosque (con su sotobosque) en (x, z): { el, t (0 centro … 1 borde), dentro (0–1, para la sombra) }
  _bosqueEn(x, z) {
    for (const b of this._bosques) {
      const d = Math.hypot(x - b.x, z - b.z);
      if (d < b.r * 1.08) return { el: b.el, t: d / b.r, dentro: Math.max(0, Math.min(1, (1.0 - d / b.r) / 0.25)) };
    }
    return null;
  }
  // Qué crece bajo los árboles según el sotobosque del bosque
  _sotobosque(bq, veg, x, z, ix, iz) {
    const p = bq.el.props, modo = p.sotobosque || 'natural', dens = p.densidadSoto == null ? 0.6 : p.densidadSoto;
    if (modo === 'prado') return veg;
    // Bosque de cactus: nada de hierba verde debajo (crece el matorral del desierto, js/matorral-desierto.js)
    if (p.especie === 'cactus' && modo === 'natural') return veg;
    if (modo === 'nada') return bq.t > 0.95 ? veg : null;
    const agua = (this.esc.terreno.agua && this.esc.terreno.agua.activa) ? this.esc.terreno.agua.nivel : -Infinity;
    if (!veg && E.alturaEn(this.esc, x, z) < agua + 0.4) return null;
    const suelo = veg ? veg.suelo : 1;
    if (bq.t > 1) return veg; // fuera, pero cerca: el prado sigue
    if (modo === 'natural') {
      const auto = this._autoCfg();
      if (!(this.esc.terreno.hierbaAuto > 0) || (!auto.hierba && !auto.flores && !auto.hierbaAlta)) return null;
      // orla de hierba alta y flores silvestres en el borde; dentro, hierba de sombra con claros floridos
      if (bq.t > 0.74) {
        const rf = hash(ix, iz, 9);
        let tBorde = auto.hierba ? 'hierba' : (auto.flores ? 'flores' : 'hierbaAlta');
        if (auto.flores && rf < 0.24) tBorde = 'flores';
        else if (auto.hierbaAlta && rf < 0.62) tBorde = 'hierbaAlta';
        return { tipo: tBorde, d: Math.min(1, dens * 1.24), suelo };
      }
      const tInt = (auto.flores && (!auto.hierba || hash(ix, iz, 9) < 0.14))
        ? 'flores'
        : (auto.hierba ? 'hierba' : 'hierbaAlta');
      return { tipo: tInt, d: dens * (0.58 + 0.42 * bq.t) * (this.plantas.densidad(this.esc) ? 0.8 : 1), suelo }; // más rala entre los helechos
    }
    return { tipo: modo, d: dens, suelo };
  }
  // Distancia (m) al borde del camino o base de fuente más cercana (para densificar los márgenes de tierra)
  _bordeCamino(x, z) {
    let d = 99;
    if (this.escena && this.escena.muestrasCaminos) {
      for (const c of this.escena.muestrasCaminos()) if (!c.esRio && c.borde) d = Math.min(d, c.borde(x, z));
    }
    if (this._fuentes && this._fuentes.length) {
      for (let i = 0; i < this._fuentes.length; i++) {
        const f = this._fuentes[i];
        d = Math.min(d, Math.hypot(x - f.x, z - f.z) - f.r);
      }
    }
    return d;
  }
  // 0–1: cerca de lagos y del nivel del mar/río, la hierba crece más
  _humedad(x, z, y) {
    let h = 0;
    for (const l of this._lagos) { const d = Math.hypot(x - l.x, z - l.z) / l.r; if (d < 1.6) h = Math.max(h, Math.min(1, (1.6 - d) / 0.6)); }
    const agua = (this.esc.terreno.agua && this.esc.terreno.agua.activa) ? this.esc.terreno.agua.nivel : null;
    if (agua != null && y - agua < 3) h = Math.max(h, 1 - Math.max(0, y - agua) / 3);
    return h;
  }

  _tesela(tx, tz, lejos) {
    const clave = tx + ',' + tz + ',' + (lejos ? 1 : 0);
    let t = this.cache.get(clave);
    if (t) return t;
    // Presupuesto por fotograma: lo que no da tiempo se calcula en los siguientes (primero lo más cercano)
    // y una tesela a medias sigue por la fila en que se quedó
    if (performance.now() > this._limite) { this._pendiente = true; return null; }
    const previa = this._aMedias && this._aMedias.clave === clave ? this._aMedias : null;
    this._aMedias = null;
    const esc = this.esc, pasoC = lejos ? this.r.pasoLejos : this.r.paso;
    const n = Math.ceil(TESELA / pasoC), pasoR = TESELA / n;
    const listas = previa ? previa.listas : {}, fila0 = previa ? previa.fila : 0;
    const q = new THREE.Quaternion(), qi = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), m4 = new THREE.Matrix4(), eje = new THREE.Vector3(0, 1, 0);
    const vegArr = esc.terreno.vegetacion, resT = esc.terreno.res;

    const anadirMata = (tipoMata, px, py, pz, tamM, altoM, rotY, hx, hz, celda, colR, colG, colB, ix, iz, kSalt) => {
      const incl = INCLINACION[tipoMata] != null ? INCLINACION[tipoMata] : 1;
      const aAzar = hash(ix, iz, 13 + kSalt) * 6.2831;
      const gAzar = (4 + hash(ix, iz, 19 + kSalt) * 9) * Math.PI / 180;
      const lx = Math.cos(aAzar) * gAzar - hx * 0.16 + this._viento.x * 0.06;
      const lz = Math.sin(aAzar) * gAzar - hz * 0.16 + this._viento.z * 0.06;
      let g = Math.hypot(lx, lz) * incl;
      if (g > 0.26) g = 0.26;
      q.setFromAxisAngle(eje, rotY);
      if (g > 0.001) {
        const l = Math.hypot(lx, lz);
        qi.setFromAxisAngle(v.set(lz / l, 0, -lx / l), g);
        q.premultiply(qi);
      }
      m4.compose(v.set(px, py, pz), q, s.set(tamM, altoM, tamM));
      const l = listas[tipoMata] || (listas[tipoMata] = { m: [], c: [], col: [] });
      for (const e of m4.elements) l.m.push(e);
      l.c.push(celda & 1, celda < 2 ? 1 : 0);
      l.col.push(colR, colG, colB);
    };

    const auto = this._autoCfg();
    const N = this._N;

    for (let a = fila0; a < n; a++) for (let b = 0; b < n; b++) {
      if (b === 0 && a > fila0 && performance.now() > this._limite) {
        this._aMedias = { clave, listas, fila: a };
        this._pendiente = true;
        return null;
      }
      const ix = tx * n + a, iz = tz * n + b;
      const r1 = hash(ix, iz, lejos ? 7 : 1), r2 = hash(ix, iz, 2), r3 = hash(ix, iz, 3), r4 = hash(ix, iz, 4);
      // Desplazamiento orgánico con distorsión de dominio para romper cualquier patrón de cuadrícula
      const warpX = N ? N.ruido(ix * 0.41 + 17.3, iz * 0.41 - 9.7) : 0;
      const warpZ = N ? N.ruido(ix * 0.41 - 23.1, iz * 0.41 + 13.4) : 0;
      const x = (ix + 0.5 + (r1 - 0.5) * 1.56 + warpX * 0.64) * pasoR;
      const z = (iz + 0.5 + (hash(ix, iz, 5) - 0.5) * 1.56 + warpZ * 0.64) * pasoR;
      const yTerreno = E.alturaEn(esc, x, z);
      let veg = E.vegetacionEn(esc, x, z);
      // Si el usuario no borró a mano ni pintó otro tipo, comprobar orillas de ríos/lagos para juncos automáticos
      let borrado = false;
      if (!veg || !veg.pintado) {
        if (vegArr && E.dentro(esc, x, z)) {
          const g = E.aRejilla(esc, x, z);
          const gi = Math.max(0, Math.min(resT - 1, Math.round(g.gi)));
          const gj = Math.max(0, Math.min(resT - 1, Math.round(g.gj)));
          borrado = vegArr[gj * resT + gi] === E.VEG_NADA;
        }
        if (!borrado) {
          const junc = this._orillaJuncos(x, z, yTerreno);
          if (junc) veg = junc;
        }
      }
      // Bosques: el sotobosque manda sobre la hierba automática (lo pintado a mano y los juncos de ribera se respetan)
      let sombra = 0;
      const bq = (!veg || (!veg.pintado && veg.tipo !== 'juncos')) && this._bosqueEn(x, z);
      if (bq) {
        veg = this._sotobosque(bq, veg, x, z, ix, iz);
        sombra = bq.dentro;
      }
      const bordeTierra = this._bordeCamino(x, z);
      const enBordeTierra = bordeTierra > 0.12 && bordeTierra < 2.35;
      const pesoBorde = enBordeTierra ? Math.sin(Math.min(1, Math.max(0, (bordeTierra - 0.12) / 2.23)) * Math.PI) : 0;
      // En el margen exterior de la tierra de caminos/fuentes, brotan matas naturales si la hierba automática está activa
      if (!veg && enBordeTierra && bordeTierra > 0.36 && !borrado && esc.terreno.hierbaAuto > 0 && (auto.hierba || auto.flores)) {
        const aguaNiv = (esc.terreno.agua && esc.terreno.agua.activa) ? esc.terreno.agua.nivel : -Infinity;
        if (yTerreno > aguaNiv + 0.35) {
          veg = { tipo: auto.hierba ? 'hierba' : 'flores', d: Math.min(1, 0.55 + esc.terreno.hierbaAuto * 0.5), suelo: 1 };
        }
      }
      if (!veg) continue;
      const esJuncos = veg.tipo === 'juncos';
      // En las calvas y sobre la hojarasca (js/detalle-suelo.js), solo matas sueltas
      if (!veg.pintado && !esJuncos && this._detalle) {
        const ralo = bq && bq.t <= 1 ? hojarasca(this._hojas, x, z) * 0.6 : calva(x, z, this._detalle, E.paso(esc)) * 0.92;
        if (ralo > 0.02) veg = Object.assign({}, veg, { d: veg.d * (1 - ralo) });
      }
      // Corros orgánicos multiescala: grupos tupidos alternados con claros naturales, más densos junto a los bordes de tierra
      const corro = N ? N.fbm(x / 6.2 + 11.3, z / 6.2 - 7.1, 2) * 0.5 + 0.5 : 0.5;
      let umbralCorro = esJuncos ? (0.58 + corro * 0.88) : (veg.pintado ? (0.42 + corro * 1.05) : (0.24 + corro * 1.24));
      if (!esJuncos && pesoBorde > 0.01) umbralCorro *= (1.0 + pesoBorde * 0.72);
      // Los claros de la pradera llevan hierba corta (solo cerca): se ve un manto, no matas sueltas
      let relleno = false;
      if (r2 > veg.d * umbralCorro) {
        relleno = !lejos && this.dRelleno > 0 && auto.hierba && !veg.pintado && (veg.tipo === 'hierba' || veg.tipo === 'flores' || veg.tipo === 'hierbaAlta') && r4 < veg.d * 1.25;
        if (!relleno) continue;
      }
      if (!this._libre(x, z, esJuncos, yTerreno)) continue;
      // Corros naturales de flores silvestres y mechones de hierba alta dentro de la pradera
      const zona = N ? N.fbm(x / 18, z / 18, 2) : 0;
      const manchaAlta = N ? N.ruido(x / 9.2 - 17.4, z / 9.2 + 23.1) * 0.5 + 0.5 : 0.4;
      const manchaFlor = N ? N.fbm(x / 8.6 + 29.3, z / 8.6 - 14.6, 2) * 0.5 + 0.5 : 0.3;
      const hum = this._humedad(x, z, yTerreno);
      let tipo = veg.tipo;
      if (!veg.pintado) {
        if (tipo === 'flores' && auto.hierba && r3 < 0.14) tipo = 'hierba';
        else if (tipo === 'hierba') {
          const probFlorMancha = (auto.flores && manchaFlor > 0.44) ? (0.40 + (manchaFlor - 0.44) * 0.68) : 0;
          if (probFlorMancha > 0 && r3 < probFlorMancha) tipo = 'flores';
          else if (auto.flores && enBordeTierra && r3 < 0.26) tipo = 'flores';
          else if (auto.flores && hum > 0.20 && r3 < 0.28) tipo = 'flores';
          else if (auto.flores && r3 < 0.13) tipo = 'flores';
          else if (auto.hierbaAlta && (manchaAlta + hum * 0.35 > 0.72) && r3 > 0.74) tipo = 'hierbaAlta';
        } else if (tipo === 'trigo' && auto.hierba && r3 < 0.08) tipo = 'hierba';
      } else if (tipo === 'flores' && r3 < 0.10) {
        tipo = 'hierba';
      }
      if (relleno) tipo = 'camino';
      const y = yTerreno - (esJuncos && veg.enAgua ? 0.07 : 0.03);
      // Tamaño por zonas (corros de hierba alta y claros de hierba corta) + variación orgánica por mata
      let tam = Math.max(0.46, 0.98 + zona * 0.58) * (0.76 + r4 * 0.46);
      if (esJuncos) {
        tam = (0.76 + r4 * 0.48) * (0.88 + Math.max(-0.2, zona) * 0.32);
      } else {
        // Junto a los bordes de tierra de caminos y fuentes, matas tupidas de altura media/natural
        if (bordeTierra < 2.6) tam *= 0.78 + 0.26 * Math.max(0, bordeTierra) / 2.6;
        tam *= 1 + hum * 0.32;                             // junto al agua, más lozana y alta
      }
      // hacia los claros, la hierba va bajando en vez de cortarse de golpe
      if (!esJuncos && !veg.pintado) { const f = Math.max(0, Math.min(1, (corro - 0.28) / 0.34)); tam *= 0.66 + 0.40 * f * f * (3 - 2 * f); }
      if (tipo === 'flores') tam *= r1 > 0.84 ? 1.48 : 0.86 + r4 * 0.54;
      if (tipo === 'hierbaAlta' && veg.tipo === 'hierba') tam *= 0.74 + r4 * 0.28;
      if (sombra > 0 && tipo === 'hierba') tam *= 1 + sombra * 0.16;
      let alto = tam * (esJuncos ? (0.86 + r2 * 0.34) : (0.80 + r2 * 0.44) * (tipo === 'trigo' ? 1 : 1 + zona * 0.14));
      if (relleno) { tam = 1.45 + r1 * 0.55; alto = 0.55 + r3 * 0.5; }
      // Altura elegida para el mapa o pintada en la zona (los juncos y el bambú no se siegan)
      if (tipo !== 'juncos' && tipo !== 'bambu') {
        const kAlto = E.altoHierbaEn(esc, x, z);
        if (kAlto !== 1) { alto *= kAlto; tam *= kAlto < 1 ? 0.6 + 0.4 * kAlto : 1 + (kAlto - 1) * 0.25; }
      }
      const kPueblo = this._villas.length ? this._enPueblo(x, z) : 1;
      if (kPueblo < 1) { alto *= kPueblo; tam *= 0.8; }
      const hx = E.alturaEn(esc, x + 0.8, z) - E.alturaEn(esc, x - 0.8, z), hz = E.alturaEn(esc, x, z + 0.8) - E.alturaEn(esc, x, z - 0.8);
      const celda = Math.floor(hash(ix, iz, 6) * 4);
      const ti = (tipo === 'hierba' || tipo === 'hierbaAlta' || relleno)
        ? (TINTE_SUELO[veg.suelo] || TINTE_SUELO[1])
        : (esJuncos ? (veg.enAgua ? [0.88, 0.96, 0.90] : [0.98, 0.98, 0.88]) : (tipo === 'flores' && veg.suelo === 2 ? [1.75, 1.22, 1.05] : [1, 1, 1])); // sobre hierba seca, también las matas con flores
      const calidez = (tipo === 'hierba' || tipo === 'hierbaAlta' || relleno) ? (zona * 0.11 + (r4 - 0.5) * 0.10 - hum * 0.07) : 0;
      const bri = (0.86 + r1 * 0.26) * (1 - sombra * 0.26) * (1 + zona * 0.06);
      const colR = ti[0] * bri * (1 + calidez * 0.85);
      const colG = ti[1] * bri * (1 + calidez * 0.15 + hum * 0.05);
      const colB = ti[2] * bri * (1 - calidez * 0.65 + sombra * 0.06);

      // 1) Mata principal del grupo
      anadirMata(tipo, x, y, z, tam, alto, hash(ix, iz, 23) * Math.PI * 2, hx, hz, celda, colR, colG, colB, ix, iz, 0);

      // 2) Agrupación orgánica en racimos irregulares (solo anillo cercano): más tupidos en los bordes de tierra
      if (!lejos && (tipo === 'hierba' || tipo === 'hierbaAlta' || tipo === 'flores') && (corro > 0.34 || tipo === 'flores' || enBordeTierra)) {
        let nComp = ((corro > 0.64 && veg.d > 0.48) || (tipo === 'flores' && corro > 0.45)) ? 2 : 1;
        if (enBordeTierra && pesoBorde > 0.25) nComp = Math.min(3, nComp + 1);
        for (let k = 0; k < nComp; k++) {
          const aC = hash(ix, iz, 31 + k * 11) * Math.PI * 2;
          const dC = (0.18 + hash(ix, iz, 37 + k * 11) * (enBordeTierra ? 0.52 : 0.66)) * Math.max(0.70, Math.min(1.30, tam));
          const cx = x + Math.cos(aC) * dC;
          const cz = z + Math.sin(aC) * dC;
          const cyT = E.alturaEn(esc, cx, cz);
          if (Math.abs(cyT - yTerreno) > 0.55) continue;
          if (!this._libre(cx, cz, false, cyT)) continue;
          const escC = 0.56 + hash(ix, iz, 43 + k * 11) * 0.46;
          const altoC = alto * escC * (0.78 + hash(ix, iz, 47 + k * 11) * 0.40);
          let tipoComp = tipo;
          if (!veg.pintado && tipo === 'hierba' && auto.flores && k === 0 && (manchaFlor > 0.45 || enBordeTierra) && hash(ix, iz, 61) < 0.34) tipoComp = 'flores';
          const briC = 0.88 + hash(ix, iz, 53 + k * 11) * 0.22;
          const cR = tipoComp === 'flores' ? bri * briC : colR * briC;
          const cG = tipoComp === 'flores' ? bri * briC : colG * briC;
          const cB = tipoComp === 'flores' ? bri * briC : colB * briC;
          anadirMata(
            tipoComp, cx, cyT - 0.03, cz,
            tam * escC, altoC,
            hash(ix, iz, 59 + k * 11) * Math.PI * 2,
            hx, hz, (celda + k + 1 + Math.floor(hash(ix, iz, 67 + k) * 3)) & 3,
            cR, cG, cB,
            ix, iz, k + 1
          );
        }
      }
    }
    t = { ver: (this._verTesela = (this._verTesela || 0) + 1), datos: {}, plantas: lejos ? null : this.plantas.sembrar(this, tx, tz, TESELA, hash) };
    for (const [tipo, l] of Object.entries(listas)) t.datos[tipo] = { m: new Float32Array(l.m), c: new Float32Array(l.c), col: new Float32Array(l.col), n: l.c.length / 2 };
    this.cache.set(clave, t);
    if (this.cache.size > 1500) { const k = this.cache.keys().next().value; this.cache.delete(k); }
    return t;
  }

  _juntar(cx, cz) {
    if (!this.capas) this._crearCapas();
    if (!this.capas) return;
    // bosques con su sotobosque y lagos (humedad y juncos de orilla); si cambian, se rehace todo lo calculado
    this._bosques = this.esc.elementos.filter(e => e.tipo === 'bosque').map(e => ({ el: e, x: e.x, z: e.z, r: e.props.radio }));
    this._lagos = this.esc.elementos.filter(e => e.tipo === 'lago').map(e => ({
      x: e.x, z: e.z, r: e.props.radio,
      nivel: E.alturaEn(this.esc, e.x, e.z) + ((e.props && e.props.nivel) || 0) + 0.05
    }));
    this._cuevas = this.esc.elementos.filter(e => e.tipo === 'cueva').map(e => {
      const a = (e.rotY || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
      const baseY = E.alturaEn(this.esc, e.x, e.z) + (e.y || 0);
      const esp = E.calcularEspinaCueva ? E.calcularEspinaCueva(e, { conEscala: true }) : null;
      const pts = [];
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      if (esp && esp.muestras.length) {
        for (let k = 0; k < esp.muestras.length; k += 2) {
          const m = esp.muestras[k];
          const wx = e.x + m.x * cs + m.z * sn;
          const wz = e.z - m.x * sn + m.z * cs;
          const r = m.halfW + 1.1;
          pts.push({ wx, wz, r, yTop: baseY + m.alto + 0.9 });
          if (wx - r < minX) minX = wx - r;
          if (wx + r > maxX) maxX = wx + r;
          if (wz - r < minZ) minZ = wz - r;
          if (wz + r > maxZ) maxZ = wz + r;
        }
      }
      const cx = isFinite(minX) ? (minX + maxX) * 0.5 : e.x;
      const cz = isFinite(minZ) ? (minZ + maxZ) * 0.5 : e.z;
      const rMax = isFinite(minX) ? Math.hypot(maxX - cx, maxZ - cz) + 2 : 12;
      return { cx, cz, rMax, pts, firma: [e.x, e.z, e.rotY || 0, pts.length, Math.round(rMax)].join() };
    });
    this._fuentes = this.esc.elementos
      .filter(e => e.tipo === 'fuente' || (e.tipo === 'monolito' && e.props && e.props.estilo === 'fuente_antigua'))
      .map(e => ({
        x: e.x, z: e.z,
        r: 3.05 * ((e.props && e.props.tam != null) ? e.props.tam : 1.2) * (e.escala || 1) * 1.26
      }));
    const pa = this._autoCfg();
    const firma = this._bosques.map(b => [b.x, b.z, b.r, b.el.props.sotobosque, b.el.props.densidadSoto].join()).join('|')
      + '#' + this._lagos.map(l => [l.x, l.z, l.r, l.nivel.toFixed(2)].join()).join('|')
      + '#' + this._cuevas.map(c => c.firma).join('|')
      + '#' + this._fuentes.map(f => [f.x.toFixed(1), f.z.toFixed(1), f.r.toFixed(2)].join()).join('|')
      + '#' + [this.esc.terreno.hierbaAuto || 0, pa.hierba, pa.flores, pa.hierbaAlta, pa.juncos, pa.trigo, pa.bambu, this.plantas.densidad(this.esc), cantidadDetalle(this.esc)].join(',');
    this._detalle = (this.esc.terreno.hierbaAlto || 1) < 0.6 ? 0 : cantidadDetalle(this.esc); this._hojas = bosquesConHojas(this.esc);
    if (this.escena && this.escena.detalleSueloAlDia) this.escena.detalleSueloAlDia();
    if (firma !== this._firma) { this._firma = firma; this.cache.clear(); this._aMedias = null; }
    const sem = (this.esc.terreno.gen && this.esc.terreno.gen.semilla) || 1;
    if (!this._N || this._N.sem !== sem) { this._N = E.crearRuido(sem * 7 + 101); this._N.sem = sem; const a = this._N.ruido(3.3, 7.7) * Math.PI * 2; this._viento = { x: Math.cos(a), z: Math.sin(a) }; }
    this._villas = [];
    const vivos = this.escena && this.escena.pueblosVivos;
    if (vivos) for (const [id, p] of vivos) {
      const el = p.pueblo && p.pueblo.plano && this.esc.elementos.find(e => e.id === id); if (!el) continue;
      const pl = p.pueblo.plano; this._villas.push({ id, x: el.x, z: el.z, c: Math.cos(p.giro), s: Math.sin(p.giro), lado: pl.mitad * 1.42, r2: (pl.R - 2) ** 2, plano: pl });
    }
    this._areas = this.esc.elementos.filter(e => e.tipo === 'pueblo' && !this._villas.some(v => v.id === e.id)).map(e => ({ x: e.x, z: e.z, r: e.props.radio * 0.3 }))
      .concat(this._lagos.map(l => ({ x: l.x, z: l.z, r: l.r * 0.85, esLago: true })));
    const cuenta = {};
    for (const tipo of TIPOS) cuenta[tipo] = { cerca: 0, lejos: 0 };
    const conPlantas = [];
    const nuevos = new Map(); // lotes de esta vuelta: clave → [{ ver, datos }]
    const r = this.r, tMax = Math.ceil(r.lejos / TESELA) + 1;
    const tcx = Math.floor(cx / TESELA), tcz = Math.floor(cz / TESELA);
    const m = this.esc.terreno.tam / 2;
    this._limite = performance.now() + 4;
    this._pendiente = false;
    const orden = [];
    for (let a = -tMax; a <= tMax; a++) for (let b = -tMax; b <= tMax; b++) orden.push([a, b, a * a + b * b]);
    orden.sort((p, q) => p[2] - q[2]);
    for (const [a, b] of orden) {
      const tx = tcx + a, tz = tcz + b;
      const x0 = tx * TESELA, z0 = tz * TESELA;
      if (x0 > m || z0 > m || x0 + TESELA < -m || z0 + TESELA < -m) continue;
      // distancia mínima y máxima de la tesela a la cámara
      const dx = Math.max(x0 - cx, 0, cx - x0 - TESELA), dz = Math.max(z0 - cz, 0, cz - z0 - TESELA);
      const dMin = Math.hypot(dx, dz);
      const dMax = Math.hypot(Math.max(Math.abs(x0 - cx), Math.abs(x0 + TESELA - cx)), Math.max(Math.abs(z0 - cz), Math.abs(z0 + TESELA - cz)));
      if (dMin > r.lejos) continue;
      const niveles = [];
      if (dMin < r.cerca) niveles.push(false);
      if (dMax > r.cerca - 9) niveles.push(true);
      for (const lejos of niveles) {
        const t = this._tesela(tx, tz, lejos);
        if (!t) continue;
        if (t.plantas && dMin < this.plantas.radio + 5) conPlantas.push(t.plantas);
        const k = lejos ? 'lejos' : 'cerca', lote = lejos ? LOTE_LEJOS : LOTE_CERCA;
        for (const tipo in t.datos) cuenta[tipo][k] += t.datos[tipo].n;
        const cl = k + ',' + Math.floor(tx / lote) + ',' + Math.floor(tz / lote);
        let lista = nuevos.get(cl); if (!lista) nuevos.set(cl, lista = []);
        lista.push(t);
      }
    }
    for (const [cl, l] of this.lotes) if (!nuevos.has(cl)) { this._soltarLote(l); this.lotes.delete(cl); }
    for (const [cl, lista] of nuevos) {
      const firmaL = lista.map(t => t.ver).sort((p, q) => p - q).join();
      let l = this.lotes.get(cl);
      if (!l) {
        const [k, lx, lz] = cl.split(','), lado = (k === 'lejos' ? LOTE_LEJOS : LOTE_CERCA) * TESELA;
        this.lotes.set(cl, l = { k, lado, x: lx * lado, z: lz * lado, firma: null, mallas: {} });
      }
      if (l.firma !== firmaL) { l.firma = firmaL; this._rellenarLote(l, lista); }
    }
    this.plantas.juntar(conPlantas);
    this.cuenta = cuenta;
  }

  actualizar(camara, dt) {
    this.u.uTime.value += dt;
    if (!this.esc || !this.visible) return;
    const cx = camara.position.x, cz = camara.position.z;
    this.u.uHeroXZ.value.set(cx, cz);
    if (this.u.uPisada) { this.pisada.actualizar(cx, cz, dt); this.u.uPisadaViva.value = this.pisada.vivas ? 1 : 0; HUELLAS.tex.value = this.pisada.tex; }
    HUELLAS.viva.value = this.u.uPisada && this.pisada.vivas ? 1 : 0; HUELLAS.centro.value.set(cx, cz);
    // Muy alta sobre el suelo, la hierba no se distingue: no se dibuja
    const alto = camara.position.y - E.sueloEn(this.esc, cx, cz);
    const lejos = alto > this.r.lejos * 0.9;
    this.grupo.visible = !lejos;
    if (lejos) return;
    if (!this.centro || this._pendiente || Math.hypot(cx - this.centro.x, cz - this.centro.z) > 4) {
      this.centro = { x: cx, z: cz };
      this._juntar(cx, cz);
    }
    this.centroCam = { x: cx, z: cz };
    if (this.lotes) this._ajustarLotes();
    this.plantas.actualizar(camara);
    this.desierto.actualizar(camara, dt);
    this.ladera.actualizar(camara, dt);
    this.arbustos.actualizar(camara, dt);
  }

  resumen() {
    const r = {};
    for (const [t, c] of Object.entries(this.cuenta || {})) r[t] = c.cerca + '+' + c.lejos;
    return r;
  }
}
