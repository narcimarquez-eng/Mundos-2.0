// Lagos con agua realista de WateryJS (copia local en js/vendor/wateryjs/, MIT; solo la parte WebGL2).
//
// Un lago con la opción «realista» (props.realista; WorldAPI lake.realistic) no se dibuja con la lámina clásica:
// WateryJS pinta la escena en un búfer propio y compone encima el agua con refracción del fondo, cáusticas,
// reflejos, espuma de orilla y vista bajo el agua. Como mucho 4 lagos a la vez (los más cercanos a la cámara);
// el resto, y todo si el equipo no tiene WebGL2 con búferes en coma flotante, sigue con el agua clásica.
// La física (nado, flotación, nivel del agua) no cambia: usa el mismo nivel plano que el lago clásico.
//
// Además, WateryJS tiene UNA lámina de agua libre, que se da a lo más cercano a la cámara de:
//  · una cascada con «agua realista» (props.realista; WorldAPI waterfall.realistic): solo su poza, con refracción y
//    reflejos, y solo si no toca otra agua (pozaUnida); la caída, de un solo salto, la dibuja js/geo/agua.js como en cualquier otra cascada;
//  · un río con «rápidos realistas» (camino.realista; WorldAPI paths[].realistic): tramo de ~42 m con rápidos
//    (createRapids) cuyo campo de corriente rodea las rocas del río y deja espuma detrás.
import * as THREE from 'three';

const MAX_LAGOS = 4;          // límite de WateryJS (masas de agua visibles a la vez)
const DIST_MAX = 650;         // m: más lejos del borde no merece la pena la pasada extra
const RADIO_AGUA = 1.25;      // el agua del lago llega hasta radio × 1,25 (igual que aguaEn del núcleo)
const DIST_CASCADA = 260;     // m: cascada realista más cercana que se dibuja con WateryJS (solo una a la vez)
const CERCA_CASCADA = 60;     // m: a menos distancia, la cascada tiene prioridad sobre los rápidos
const DIST_RAPIDOS = 160;     // m: tramo de rápidos realista más cercano (comparte la única lámina con las cascadas)
const FUNDIDO = 7;            // m en que los extremos de los rápidos se funden con el río clásico
const LARGO_RAPIDOS = 42;     // m de río que cubre la lámina de rápidos
const PASO_RAPIDOS = 12;      // m: el tramo se desplaza a saltos (no se rehace cada fotograma al caminar)
const PENDIENTE_MAX = 0.14;   // pendiente máxima del tramo de rápidos
const DESNIVEL_MAX = 0.3;     // m que puede separarse el agua del río del plano de la lámina
const G = 9.81;

const _vista = new THREE.Frustum(), _m4 = new THREE.Matrix4(), _v3 = new THREE.Vector3();

// Caja de una masa de agua (honda, para que valga también con la cámara sumergida)
const cajaDe = b => ({ id: b.id, y: b.offset || 0, caja: new THREE.Box3(new THREE.Vector3(b.minX, (b.offset || 0) - 40, b.minZ), new THREE.Vector3(b.maxX, (b.offset || 0) + 2, b.maxZ)) });

// true si el relieve tapa toda la lámina vista desde p: se miran el centro y tres anillos de la elipse, y basta con que
// un punto asome para darla por visible. alto(x, z): altura del terreno
export function aguaTapada(b, p, alto) {
  const { min, max } = b.caja, cx = (min.x + max.x) / 2, cz = (min.z + max.z) / 2, rx = (max.x - min.x) / 2, rz = (max.z - min.z) / 2;
  if (((p.x - cx) / rx) ** 2 + ((p.z - cz) / rz) ** 2 < 1.1) return false; // sobre el agua o en la orilla
  const tapa = (x, z) => {
    const d = Math.hypot(x - p.x, z - p.z), n = Math.min(80, Math.max(8, Math.ceil(d / 4))), y = b.y + 0.5;
    for (let k = 1; k < n; k++) {
      const f = k / n, qx = p.x + (x - p.x) * f, qz = p.z + (z - p.z) * f;
      if (alto(qx, qz) > p.y + (y - p.y) * f + 0.6) return true;
    }
    return false;
  };
  if (!tapa(cx, cz)) return false;
  for (const f of [0.95, 0.7, 0.35]) for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2;
    if (!tapa(cx + Math.cos(a) * rx * f, cz + Math.sin(a) * rz * f)) return false;
  }
  return true;
}

// ¿Toca la poza (centro x, z, radio r, nivel y) otra agua: un río que nace en ella, un lago o el mar? Entonces esa agua
// llega hasta la cascada: dos aguas distintas pegadas se verían de dos colores
export function pozaUnida(aguaEn, x, z, r, y) {
  for (const k of [0, 1, 1.6]) for (let a = 0; a < (k ? 12 : 1); a++) {
    const g = a * Math.PI / 6;
    if (Math.abs(aguaEn(x + Math.cos(g) * r * k, z + Math.sin(g) * r * k) - y) < 1.5) return true;
  }
  return false;
}

let _modulo = null, _rapidos = null;
const cargarWatery = () => (_modulo ||= import('./vendor/wateryjs/src/water.js'));
const cargarRapidos = () => (_rapidos ||= Promise.all([import('./vendor/wateryjs/src/rapids.js'), import('./vendor/wateryjs/src/current.js')])
  .then(([r, c]) => ({ createRapids: r.createRapids, currentMap: c.currentMap })));

export function lagoEsRealista(el) {
  const p = el && el.props;
  return !!(el && el.tipo === 'lago' && p && p.realista && !p.congelada && !p.lava);
}

export function rioEsRealista(c) {
  return !!(c && c.realista && c.puntos && c.puntos.length >= 2 && window.Escenario && window.Escenario.esRio(c));
}

export function cascadaEsRealista(el) {
  const p = el && el.props;
  return !!(el && el.tipo === 'cascada' && p && p.realista && !p.lava && p.estiloAgua !== 'lava');
}

// La lámina de WateryJS se calcula en su marco (x de través, z aguas abajo, y arriba). Se coloca con la matriz de la
// cascada y las consultas que WateryJS hace en coordenadas del mundo (cámara bajo el agua, alturas) se traducen.
// La bruma y las burbujas de WateryJS van en cajas alineadas con su marco: se apagan (la cascada del motor ya
// tiene bruma y gotas).
function enMarco(lamina, m) {
  const inv = m.clone().invert(), v = new THREE.Vector3(), e = m.elements;
  const ejeX = [e[0], e[2]], ejeZ = [e[8], e[10]];
  const Y = ['height', 'floor', 'ceiling', 'level', 'top', 'bottom', 'surface'];
  // altura local h en la columna consultada → altura del mundo (el marco puede ir inclinado: rápidos con pendiente)
  const devolver = out => {
    if (!out) return out;
    for (const k of Y) if (typeof out[k] === 'number' && Number.isFinite(out[k])) out[k] = e[1] * v.x + e[5] * out[k] + e[9] * v.z + e[13];
    if (typeof out.vx === 'number' && typeof out.vz === 'number') {
      const vx = out.vx, vz = out.vz;
      out.vx = vx * ejeX[0] + vz * ejeZ[0]; out.vz = vx * ejeX[1] + vz * ejeZ[1];
    }
    return out;
  };
  const columnAt = (x, y, z, t, out = {}) => { v.set(x, y, z).applyMatrix4(inv); return devolver(lamina.columnAt(v.x, v.y, v.z, t, out)); };
  const topAt = lamina.topAt ? (x, z, t, out = {}) => { v.set(x, 0, z).applyMatrix4(inv); return devolver(lamina.topAt(v.x, v.z, t, out)); } : undefined;
  lamina.scene.matrixAutoUpdate = false;
  lamina.scene.matrix.copy(m);
  lamina.scene.matrixWorldNeedsUpdate = true;
  return new Proxy(lamina, {
    get(t, k) {
      if (k === 'columnAt') return columnAt;
      if (k === 'topAt') return topAt;
      if (k === 'plume') return null;
      if (k === 'mist') return false;
      return Reflect.get(t, k);
    }
  });
}

export function wateryDisponible(renderer) {
  try {
    if (!renderer || !renderer.isWebGLRenderer || !renderer.capabilities.isWebGL2) return false;
    if (renderer.capabilities.logarithmicDepthBuffer) return false;
    const ext = renderer.extensions;
    return ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
  } catch (_) { return false; }
}

export class LagosWatery {
  constructor(escena) {
    this.e = escena;
    this.agua = null;
    this.estado = 'inactivo';   // inactivo | cargando | listo | fallido
    this.error = null;
    this.activos = [];          // ids de los lagos que dibuja WateryJS ahora
    this._firma = '';
    this._tAjuste = 99;
    this._tiempo = 0;
    this._ajuste = '';
    this.cascadaActiva = null;  // id de la cascada que dibuja WateryJS ahora
    this.rapidosActivos = null; // { rio, desde, largo }: tramo de río que dibuja WateryJS como rápidos
    this._lamina = null;        // la única lámina de WateryJS: { tipo: 'cascada'|'rapidos', id, firma, lamina, original, cuerpo }
    this._fallidas = new Set();
    this._muRios = new WeakMap();
    this._preparando = null;
  }

  _cascadas() {
    const els = this.e.esc && this.e.esc.elementos;
    return els ? els.filter(cascadaEsRealista) : [];
  }

  // La caída la dibuja siempre el motor (js/geo/agua.js): la lámina de WateryJS es opaca y no se deshace en hilos. De la
  // cascada activa solo se oculta la poza clásica, porque esa agua ya la pone WateryJS
  _mostrarVelos() {
    for (const el of this._cascadas()) {
      const g = this.e.objetos.get(el.id);
      if (g) g.traverse(o => { if (o.userData && o.userData.pozaCascada) o.visible = el.id !== this.cascadaActiva; });
    }
  }

  _datosCascada(el) {
    const g = this.e.objetos.get(el.id);
    let obj = null;
    if (g) g.traverse(o => { if (!obj && o.userData && o.userData.wateryCascada) obj = o; });
    return obj;
  }

  // Centro, radio y nivel de la poza en el mundo
  _circuloPoza(obj) {
    const d = obj.userData.wateryCascada, r = Math.max(d.ancho * 0.92, 3.2);
    obj.updateWorldMatrix(true, false);
    const m = new THREE.Matrix4().extractRotation(obj.matrixWorld).setPosition(new THREE.Vector3().setFromMatrixPosition(obj.matrixWorld));
    const c = new THREE.Vector3(0, 0, d.zPoza + 0.6).applyMatrix4(m);
    return { x: c.x, z: c.z, r, y: m.elements[13] + d.yPoza };
  }

  // Cascadas realistas cuya poza no toca otra agua. Se repasa cada segundo, por si se mueve un río o un lago
  _pozasSolas() {
    const ahora = performance.now(), v = this._solas;
    if (v && v.esc === this.e.esc && ahora - v.t < 1000) return v.lista;
    const E = window.Escenario, esc = this.e.esc;
    const lista = this._cascadas().filter(el => {
      const obj = this._datosCascada(el);
      if (!obj) return false;
      const c = this._circuloPoza(obj);
      return !pozaUnida((x, z) => E.aguaEn(esc, x, z), c.x, c.z, c.r, c.y);
    });
    this._solas = { esc, t: ahora, lista };
    return lista;
  }

  // La poza: un cuerpo de agua de WateryJS alrededor de donde cae el chorro
  async _prepararCascada(el, obj, firma) {
    const c = this._circuloPoza(obj);
    const cuerpo = { id: 'cascada:' + el.id, minX: c.x - c.r, maxX: c.x + c.r, minZ: c.z - c.r, maxZ: c.z + c.r, shape: 'ellipse', offset: c.y };
    return { tipo: 'cascada', id: el.id, firma, lamina: null, original: { dispose() {} }, cuerpo };
  }

  // Ríos con «rápidos realistas»: el tramo más cercano a la cámara (a saltos de PASO_RAPIDOS m)
  _elegirRapidos(camara) {
    const E = window.Escenario, esc = this.e.esc;
    if (!E || !esc || !esc.caminos) return null;
    const cx = camara.position.x, cz = camara.position.z;
    let mejor = null;
    for (const c of esc.caminos) {
      if (!rioEsRealista(c)) continue;
      const firmaRio = JSON.stringify(c.puntos) + c.ancho;
      let cache = this._muRios.get(c);
      if (!cache || cache.firma !== firmaRio) { cache = { firma: firmaRio, mu: E.muestrearCamino(c, 1.5) }; this._muRios.set(c, cache); }
      const mu = cache.mu, total = mu.length ? mu[mu.length - 1].d : 0;
      if (total < 14) continue;
      const pr = E.proyectarEnCamino(c, cx, cz, mu);
      if (!pr || pr.dist > DIST_RAPIDOS || (mejor && pr.dist >= mejor.dist)) continue;
      const L = Math.min(LARGO_RAPIDOS, total);
      const d0 = THREE.MathUtils.clamp(Math.round((pr.d - L * 0.5) / PASO_RAPIDOS) * PASO_RAPIDOS, 0, total - L);
      const grp = this.e.gCaminos && this.e.gCaminos.children.find(o => o.userData && o.userData.caminoId === c.id);
      mejor = { tipo: 'rapidos', c, d0, L, dist: pr.dist, grp, firma: ['rio', c.id, d0.toFixed(1), L.toFixed(1), firmaRio, grp ? grp.uuid : ''].join('|') };
    }
    return mejor;
  }

  _elegirLamina(camara) {
    const cas = this._elegirCascada(camara), rap = this._elegirRapidos(camara);
    // Con un río al pie, los rápidos siempre estarían más cerca: cerca del salto manda la cascada
    if (cas && rap) return cas.dist < CERCA_CASCADA || cas.dist <= rap.dist ? cas : rap;
    return cas || rap;
  }

  _elegirCascada(camara) {
    const cx = camara.position.x, cz = camara.position.z;
    let mejor = null, dm = DIST_CASCADA;
    for (const el of this._pozasSolas()) {
      const d = Math.hypot(el.x - cx, el.z - cz);
      if (d < dm) { dm = d; mejor = el; }
    }
    if (!mejor) return null;
    const obj = this._datosCascada(mejor);
    if (!obj) return null;
    const p = mejor.props;
    const firma = [mejor.id, mejor.x, mejor.z, mejor.y || 0, mejor.rotY || 0, p.ancho, p.alto, p.semilla, obj.uuid].join('|');
    return { tipo: 'cascada', el: mejor, obj, firma, dist: dm };
  }

  _actualizarLamina(camara) {
    const elegida = this._elegirLamina(camara);
    const actual = this._lamina;
    if (!elegida) {
      if (actual) this._quitarLamina();
      return;
    }
    if (actual && actual.firma === elegida.firma) return;
    if (this._preparando === elegida.firma || this._fallidas.has(elegida.firma)) return;
    if (this._preparando) return; // una preparación a la vez
    this._preparando = elegida.firma;
    const e = this.e;
    e._cargando = (e._cargando || 0) + 1;
    const prep = elegida.tipo === 'cascada'
      ? this._prepararCascada(elegida.el, elegida.obj, elegida.firma)
      : this._prepararRapidos(elegida.c, elegida.d0, elegida.L, elegida.grp, elegida.firma);
    prep
      .then(c => {
        if (this._preparando !== c.firma || !this.agua) { try { c.original.dispose(); } catch (_) { /* noop */ } return; }
        const vieja = this._lamina;
        this._ponerLamina(c);
        try { this.agua.set({ sheet: c.lamina }); } catch (err) {
          console.warn('WateryJS: no se pudo poner la lámina realista:', err);
          this._ponerLamina(null);
        }
        if (vieja) { try { vieja.original.dispose(); } catch (_) { /* noop */ } }
        this._firma = '#'; // rehace los cuerpos (la poza de la cascada)
        this._mostrarVelos(); this._mostrarRios();
      })
      .catch(err => {
        this._fallidas.add(elegida.firma); // no reintentar cada fotograma la misma
        console.warn('WateryJS: ' + (elegida.tipo === 'cascada' ? 'cascada' : 'rápidos') + ' realista no disponible:', err && err.message || err);
        if (this._lamina && this._lamina.firma !== elegida.firma && elegida.tipo === this._lamina.tipo) this._quitarLamina();
      })
      .finally(() => { if (this._preparando === elegida.firma) this._preparando = null; e._cargando = Math.max(0, (e._cargando || 1) - 1); });
  }

  _ponerLamina(c) {
    this._lamina = c;
    if (c) c.esfera = this._esferaLamina(c);
    this.cascadaActiva = c && c.tipo === 'cascada' ? c.id : null;
    this.rapidosActivos = c && c.tipo === 'rapidos' ? { rio: c.id, desde: c.d0, largo: c.L } : null;
  }

  // Esfera que encierra la lámina libre (salto o tramo de rápidos), para saber si está en cuadro
  _esferaLamina(c) {
    if (c.tipo === 'rapidos') return new THREE.Sphere(new THREE.Vector3().setFromMatrixPosition(c.inv.clone().invert()), c.L + 20);
    const el = this._cascadas().find(q => q.id === c.id), g = el && this.e.objetos.get(el.id);
    if (!g) return null;
    const s = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere());
    s.radius += 12;
    return s;
  }

  _quitarLamina() {
    const c = this._lamina;
    this._ponerLamina(null); this._preparando = null;
    if (this.agua) { try { this.agua.set({ sheet: null }); } catch (_) { /* noop */ } }
    if (c) { try { c.original.dispose(); } catch (_) { /* noop */ } }
    this._firma = '#';
    this._mostrarVelos(); this._mostrarRios();
  }

  // Agua clásica del río (lámina y estelas): en el tramo de los rápidos se quitan sus triángulos
  _mostrarRios() {
    const c = this._lamina && this._lamina.tipo === 'rapidos' ? this._lamina : null;
    const grupos = this.e.gCaminos ? this.e.gCaminos.children : [];
    for (const g of grupos) {
      g.traverse(o => {
        if (!o.userData || !(o.userData.aguaRio || o.userData.estelaRio) || !o.geometry || !o.geometry.index) return;
        const geo = o.geometry;
        if (!geo.userData.indiceOriginal) geo.userData.indiceOriginal = geo.index.array.slice();
        const orig = geo.userData.indiceOriginal;
        if (!c || g.userData.caminoId !== c.id) {
          if (geo.index.array.length !== orig.length) geo.setIndex(Array.from(orig));
          return;
        }
        const pos = geo.attributes.position, v = new THREE.Vector3(), quedan = [];
        o.updateWorldMatrix(true, false);
        for (let t = 0; t + 2 < orig.length; t += 3) {
          v.set(0, 0, 0);
          for (let q = 0; q < 3; q++) v.x += pos.getX(orig[t + q]) / 3, v.y += pos.getY(orig[t + q]) / 3, v.z += pos.getZ(orig[t + q]) / 3;
          v.applyMatrix4(o.matrixWorld).applyMatrix4(c.inv);
          if (!c.cubre(v.x, v.z)) quedan.push(orig[t], orig[t + 1], orig[t + 2]);
        }
        geo.setIndex(quedan);
      });
    }
  }

  // Rápidos (createRapids): lámina de un tramo de río en un marco que sigue su cuerda (z aguas abajo) inclinado con
  // la pendiente del agua; el campo de corriente rodea las rocas del río (flujo potencial) y deja espuma detrás
  async _prepararRapidos(c, d0, L, grp, firma) {
    const { createRapids, currentMap } = await cargarRapidos();
    const E = window.Escenario, esc = this.e.esc;
    const mu = E.muestrearCamino(c, 1), niv = E.nivelesRio(esc, c, mu);
    // La lámina es plana: el tramo se acorta hasta que el agua del río se separa poco de un plano inclinado
    let tramo = null;
    for (const f of [1, 0.75, 0.5, 0.35]) {
      const l2 = L * f, ini = d0 + (L - l2) * 0.5, t = [];
      for (let k = 0; k < mu.length; k++) if (mu[k].d >= ini - 0.01 && mu[k].d <= ini + l2 + 0.01) t.push({ x: mu[k].x, z: mu[k].z, y: niv[k] });
      if (t.length < 4) break;
      const p = t[0], q = t[t.length - 1], c2 = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 || 1e-6;
      if ((p.y - q.y) / Math.sqrt(c2) > PENDIENTE_MAX) continue;
      if (t.every(o => Math.abs(o.y - p.y - (q.y - p.y) * ((o.x - p.x) * (q.x - p.x) + (o.z - p.z) * (q.z - p.z)) / c2) < DESNIVEL_MAX)) { tramo = t; break; }
    }
    if (!tramo) throw new Error('el río cae aquí a escalones o con demasiada pendiente: se queda el agua clásica');
    const a = tramo[0], b = tramo[tramo.length - 1];
    const dx = b.x - a.x, dz = b.z - a.z, cuerda = Math.hypot(dx, dz);
    if (cuerda < 10) throw new Error('el tramo de río da la vuelta sobre sí mismo');
    const caida = Math.max(0, a.y - b.y), th = Math.atan2(caida, cuerda);
    const m = new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz)).multiply(new THREE.Matrix4().makeRotationX(th));
    m.setPosition(a.x, a.y, a.z);
    const inv = m.clone().invert(), w = new THREE.Vector3();
    const local = (x, y, z) => w.set(x, y, z).applyMatrix4(inv);
    // Eje del río en el marco local: x(z), con z creciente
    const eje = [];
    for (const p of tramo) { const l = local(p.x, p.y, p.z); if (!eje.length || l.z > eje[eje.length - 1].z + 0.05) eje.push({ x: l.x, z: l.z }); }
    const Lz = eje[eje.length - 1].z;
    const center = z => {
      if (z <= eje[0].z) return eje[0].x;
      for (let k = 1; k < eje.length; k++) if (z <= eje[k].z) { const f = (z - eje[k - 1].z) / (eje[k].z - eje[k - 1].z); return eje[k - 1].x + (eje[k].x - eje[k - 1].x) * f; }
      return eje[eje.length - 1].x;
    };
    const ancho = c.ancho * 2.2; // como la cinta clásica (±1,1·ancho): la orilla la marca el terreno
    // Rocas del río (las mismas que chocan): elipsoides; en local, centro y radio
    const rocas = [];
    for (const rk of (grp && grp.userData.rocasRio) || []) {
      const l = local(rk.x, rk.yAgua, rk.z);
      if (l.z < -3 || l.z > Lz + 3) continue;
      rocas.push({ x: l.x, z: l.z, wx: rk.x, wz: rk.z, r: Math.max(rk.rx, rk.rz) * 0.92, cima: rk.yCentro + rk.ry * 0.74, yc: rk.yCentro, ry: rk.ry * 0.74, rx: rk.rx, rz: rk.rz, rot: rk.rotY || 0 });
    }
    const bed = (lx, lz) => {
      w.set(lx, 0, lz).applyMatrix4(m);
      const wx = w.x, wz = w.z;
      let h = E.alturaEn(esc, wx, wz);
      for (const r of rocas) {
        const ux = wx - r.wx, uz = wz - r.wz;
        if (ux * ux + uz * uz > r.r * r.r * 1.6) continue;
        const cs = Math.cos(r.rot), sn = Math.sin(r.rot);
        const px = (ux * cs - uz * sn) / r.rx, pz = (ux * sn + uz * cs) / r.rz;
        const q = px * px + pz * pz;
        if (q < 1) h = Math.max(h, r.yc + r.ry * Math.sqrt(1 - q));
      }
      return local(wx, h, wz).y;
    };
    // Velocidad media: más pendiente, más rápido; el agua se acelera donde el lecho es somero (continuidad)
    const pend = caida / cuerda;
    const U = THREE.MathUtils.clamp(0.9 + pend * 14, 0.9, 2.2);
    let hMed = 0, nMed = 0;
    for (let z = 2; z < Lz - 2; z += 3) { const hh = -bed(center(z), z); if (hh > 0.05) { hMed += hh; nMed++; } }
    hMed = nMed ? hMed / nMed : 0.6;
    const range = 5;
    const field = currentMap({
      minX: Math.min(...eje.map(p => p.x)) - ancho, maxX: Math.max(...eje.map(p => p.x)) + ancho,
      minZ: -4, maxZ: Lz + 4, width: 112, height: Math.max(96, Math.min(256, Math.round((Lz + 8) * 3))), range,
      sample(x, z, out) {
        const prof = -bed(x, z);
        if (prof < 0.03) return out;
        const tz = (center(z + 0.5) - center(z - 0.5)), n = Math.hypot(tz, 1);
        const u = U * THREE.MathUtils.clamp(Math.sqrt(hMed / Math.max(prof, 0.12)), 0.65, 1.7);
        let va = u, vb = 0, espuma = 0;
        for (const r of rocas) {
          const pa = z - r.z, pb = x - r.x, rho2 = pa * pa + pb * pb, r2 = r.r * r.r;
          if (rho2 < r2) { va = 0; vb = 0; espuma = 1; break; }
          if (rho2 > r2 * 49) continue;
          const k = r2 / (rho2 * rho2);
          va -= u * k * (pa * pa - pb * pb);
          vb -= u * k * 2 * pa * pb;
          // estela: espuma aguas abajo de la roca y en sus flancos
          if (pa > -r.r * 0.5) espuma = Math.max(espuma, Math.exp(-Math.max(0, pa) / (r.r * 3.2)) * Math.exp(-(pb * pb) / (r2 * 1.8)) * 0.85);
        }
        // de dirección «a lo largo de z» a la del eje del río
        out.x = (va * tz + vb) / n; out.z = (va - vb * tz) / n;
        const s = Math.hypot(out.x, out.z);
        if (s > range * 0.98) { out.x *= range * 0.98 / s; out.z *= range * 0.98 / s; }
        out.foam = Math.min(1, espuma + THREE.MathUtils.clamp((pend - 0.03) * 1.5, 0, 0.12));
        return out;
      }
    });
    const lamina = createRapids({ field, bed, center, level: 0, width: ancho, columns: 128, rows: Math.max(120, Math.min(300, Math.round(Lz * 4.5))), minZ: 0, maxZ: Lz, skirt: 3 });
    // En los extremos las dos aguas se solapan FUNDIDO metros: la clásica sigue debajo y la de WateryJS aparece poco a poco
    const fundido = Math.min(FUNDIDO, Lz * 0.3);
    const cubre = (lx, lz) => lz > fundido && lz < Lz - fundido && Math.abs(lx - center(lz)) < ancho * 0.5 + 1;
    const enLamina = enMarco(lamina, m), punta = (z, s) => {
      w.set(center(z), 0, z).applyMatrix4(m);
      return [w.x, w.z, s * dx / cuerda, s * dz / cuerda];
    };
    enLamina.melt = { length: fundido, width: ancho * 0.5 + 2, ends: [punta(0, 1), punta(Lz, -1)] };
    return { tipo: 'rapidos', id: c.id, firma, d0, L, lamina: enLamina, original: lamina, cuerpo: null, inv, cubre, stats: lamina.stats };
  }

  _lagos() {
    const els = this.e.esc && this.e.esc.elementos;
    return els ? els.filter(lagoEsRealista) : [];
  }

  _crear() {
    if (this.estado !== 'inactivo') return;
    if (!wateryDisponible(this.e.renderer)) { this.estado = 'fallido'; this.error = 'Sin WebGL2 con búferes en coma flotante'; return; }
    this.estado = 'cargando';
    const e = this.e;
    e._cargando = (e._cargando || 0) + 1;
    e.o.alCargar && e.o.alCargar(e._cargando);
    const fin = () => { e._cargando = Math.max(0, (e._cargando || 1) - 1); e.o.alCargar && e.o.alCargar(e._cargando); };
    cargarWatery()
      .then(({ createWater }) => createWater({
        renderer: e.renderer, seed: 6138, detail: false, backend: 'cpu',
        level: 0, bodies: [], mirror: 0, dynamics: 0, wind: 0.26, caustics: 1.45, shoreFoam: 1, haze: 0.0006
      }))
      .then(agua => { this.agua = agua; this.estado = 'listo'; this._firma = '#'; fin(); })
      .catch(err => {
        console.warn('Agua realista (WateryJS) no disponible, se usa el agua clásica:', err);
        this.estado = 'fallido'; this.error = String(err && err.message || err); this.agua = null; fin();
        this._mostrarClasicos(new Set());
      });
  }

  // Lámina clásica del lago: oculta mientras la dibuja WateryJS
  _mostrarClasicos(activos) {
    for (const el of this._lagos()) {
      const g = this.e.objetos.get(el.id);
      if (!g) continue;
      g.traverse(o => { if (o.userData && o.userData.aguaLago) o.visible = !activos.has(el.id); });
    }
  }

  actualizar(dt, camara) {
    const lagos = this._lagos();
    const hayRios = !!(this.e.esc && (this.e.esc.caminos || []).some(rioEsRealista));
    if (!lagos.length && !hayRios && !this._pozasSolas().length) {
      if (this.activos.length) { this.activos = []; this._firma = ''; }
      if (this._lamina) this._quitarLamina();
      return;
    }
    if (this.estado === 'inactivo') this._crear();
    if (this.estado !== 'listo' || !camara) return;
    this._tiempo += dt;
    this._actualizarLamina(camara);
    const E = window.Escenario, esc = this.e.esc;
    const cx = camara.position.x, cz = camara.position.z;
    const cand = [];
    for (const el of lagos) {
      const r = (el.props.radio || 30) * RADIO_AGUA * (el.escala || 1);
      const d = Math.hypot(el.x - cx, el.z - cz) - r;
      if (d < DIST_MAX) cand.push({ el, r, d });
    }
    cand.sort((a, b) => a.d - b.d);
    const poza = this._lamina && this._lamina.cuerpo;
    const elegidos = cand.slice(0, poza ? MAX_LAGOS - 1 : MAX_LAGOS);
    const bodies = elegidos.map(({ el, r }) => {
      const nivel = (E ? E.alturaEn(esc, el.x, el.z) : 0) + (el.props.nivel || 0) + 0.05;
      return { id: el.id, minX: el.x - r, maxX: el.x + r, minZ: el.z - r, maxZ: el.z + r, shape: 'ellipse', offset: nivel };
    });
    if (poza) bodies.push(poza);
    const firma = bodies.map(b => [b.id, b.minX, b.minZ, b.maxX, b.offset].map(v => typeof v === 'number' ? v.toFixed(2) : v).join(':')).join('|');
    if (firma !== this._firma) {
      this._firma = firma;
      this.activos = bodies.map(b => b.id).filter(id => !String(id).startsWith('cascada:'));
      this._hayCuerpos = bodies.length > 0;
      this._cajas = bodies.map(cajaDe);
      this._tapada = null;
      try { this.agua.set({ bodies }); } catch (err) { console.warn('WateryJS bodies:', err); }
      this._mostrarClasicos(new Set(this.activos)); this._clasicas = false;
    }
    this._tAjuste += dt;
    if (this._tAjuste > 0.5) { this._tAjuste = 0; this._ajustarLuz(elegidos[0] && elegidos[0].el); }
  }

  // Sol, cielo, viento y lluvia del motor → WateryJS (solo si han cambiado)
  _ajustarLuz(lago) {
    const e = this.e, amb = (e.esc && e.esc.ambiente) || {};
    const sol = e.dirSol ? e.dirSol.clone().normalize() : new THREE.Vector3(0.27, 0.62, -0.73);
    if (sol.y < 0.02) sol.y = 0.02;
    const cs = e.sol ? e.sol.color : new THREE.Color(1, 0.91, 0.74);
    const fuerza = THREE.MathUtils.clamp((e._intensidadSol || 2.4) / 2.6, 0.05, 1.6);
    const hor = (e._colorNiebla || (e.scene.fog && e.scene.fog.color) || new THREE.Color(0.7, 0.8, 0.9)).clone();
    const lluvia = /lluvia|tormenta/.test(amb.clima || '') ? THREE.MathUtils.clamp(amb.climaIntensidad ?? 0.55, 0, 1) : 0;
    const viento = THREE.MathUtils.clamp(0.12 + 0.5 * (amb.viento ?? 0.3), 0, 1.2);
    const ajustes = {
      sun: [sol.x, sol.y, sol.z], sunlight: [cs.r, cs.g, cs.b], intensity: fuerza,
      horizon: [hor.r * 1.15 + 0.05, hor.g * 1.15 + 0.05, hor.b * 1.15 + 0.05],
      zenith: [hor.r * 0.35, hor.g * 0.5, hor.b * 0.8 + 0.05],
      wind: viento, rain: lluvia,
      // sin un lago con color propio: en los rápidos, el tono del río clásico con el que se funden; si no, el de WateryJS
      tint: !lago && this.rapidosActivos ? [0.007, 0.048, 0.056] : [0.018, 0.112, 0.087]
    };
    if (lago && lago.props.color) {
      // tono del agua: el color del lago, oscurecido (WateryJS lo usa como color de dispersión en profundidad)
      const c = new THREE.Color(lago.props.color);
      ajustes.tint = [c.r * 0.12, c.g * 0.22, c.b * 0.2];
    }
    const firma = JSON.stringify(ajustes, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v);
    if (firma === this._ajuste) return;
    this._ajuste = firma;
    try { this.agua.set(ajustes); } catch (err) { console.warn('WateryJS ajustes:', err); }
  }

  // ¿Se ve ahora algo del agua realista? Componerla cuesta una pasada cara a pantalla completa, aunque el lago quede
  // detrás de la cámara o al otro lado de un monte. Fuera de cuadro se mira en cada fotograma; tras el relieve, cada
  // 0,25 s y con margen. Por si acaso, mientras está tapada se deja puesta el agua clásica.
  aLaVista(camara) {
    if (camara.parent === null && camara.matrixWorldAutoUpdate) camara.updateMatrixWorld();
    _vista.setFromProjectionMatrix(_m4.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse));
    const l = this._lamina;
    let enCuadro = !!(l && (!l.esfera || _vista.intersectsSphere(l.esfera))), tapada = !enCuadro;
    const cajas = [];
    for (const b of this._cajas || []) if (_vista.intersectsBox(b.caja)) { enCuadro = true; cajas.push(b); }
    if (!enCuadro) return false;
    if (tapada) {
      const p = _v3.setFromMatrixPosition(camara.matrixWorld), t = this._tapada;
      const firma = cajas.map(b => b.id).join('|');
      if (!t || t.firma !== firma || this._tiempo - t.tiempo > 0.25 || t.p.distanceToSquared(p) > 9) {
        const E = window.Escenario, esc = this.e.esc, alto = (x, z) => E.alturaEn(esc, x, z);
        this._tapada = { firma, tiempo: this._tiempo, p: p.clone(), si: cajas.every(b => aguaTapada(b, p, alto)) };
      }
      tapada = this._tapada.si;
    }
    if (tapada !== !!this._clasicas) { this._clasicas = tapada; this._mostrarClasicos(tapada ? new Set() : new Set(this.activos)); }
    return !tapada;
  }

  // Dibuja la escena con el agua compuesta encima. Devuelve false si no toca (el motor dibuja como siempre) y, si no,
  // la profundidad de la escena, que se ha quedado en el búfer de WateryJS (la usa js/oclusion.js).
  dibujar(scene, camara, destino) {
    if (this.estado !== 'listo' || !(this.activos.length || this._lamina) || !camara || !camara.isPerspectiveCamera) return false;
    // Sin efectos (destino nulo) se dibuja siempre: directo a la pantalla, la niebla y los bordes salen algo distintos y
    // se notaría el salto al girar. `siempre` lo pone Escena3D._calentar al preparar la escena
    if (destino && !this.siempre && !this.aLaVista(camara)) return false;
    const info = this.e.renderer.info, auto = info.autoReset, alDibujar = scene.onBeforeRender;
    let profundidad = null;
    try {
      scene.onBeforeRender = function (r, s, cam, destinoR) {
        if (cam === camara && !profundidad && destinoR && destinoR.depthTexture) profundidad = destinoR.depthTexture;
        return alDibujar.apply(this, arguments);
      };
      // cuenta el fotograma entero (escena + pasadas del agua) en renderer.info, no solo la última pasada
      if (auto) info.reset();
      info.autoReset = false;
      this.agua.render(scene, camara, this._tiempo, destino);
      scene.onBeforeRender = alDibujar;
      info.autoReset = auto;
      return profundidad || true;
    } catch (err) {
      scene.onBeforeRender = alDibujar;
      info.autoReset = auto;
      console.warn('WateryJS falló al dibujar; se vuelve al agua clásica:', err);
      this.estado = 'fallido'; this.error = String(err && err.message || err);
      this.activos = []; this._mostrarClasicos(new Set());
      if (this._lamina) { try { this._lamina.original.dispose(); } catch (_) { /* noop */ } }
      this._ponerLamina(null); this._mostrarVelos(); this._mostrarRios();
      try { this.agua.dispose(); } catch (_) { /* noop */ }
      this.agua = null;
      return false;
    }
  }

  // Ondas al entrar o caminar por el agua (x, z en metros del mundo)
  vadear(x, z, fuerza = 0.8) {
    if (this.estado !== 'listo' || !this.activos.length) return;
    try { this.agua.wade(x, z, this._tiempo, fuerza); } catch (_) { /* fuera del agua */ }
  }

  // Golpe en el agua (rueda, objeto que cae): onda de radio r en metros
  salpicar(x, z, fuerza = 1, r = 0.35) {
    if (this.estado !== 'listo' || !this.activos.length) return;
    try { this.agua.disturb(x, z, Math.min(4, fuerza), this._tiempo, { radius: r }); } catch (_) { /* fuera del agua */ }
  }

  dispose() {
    if (this.agua) { try { this.agua.dispose(); } catch (_) { /* noop */ } }
    this.agua = null; this.estado = 'inactivo'; this.activos = []; this._firma = '';
  }
}
