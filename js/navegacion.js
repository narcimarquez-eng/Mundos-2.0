// Navegación: personajes que encuentran solos el camino. Rodean casas, muros, rocas y agua profunda, cruzan puentes y
// construcciones, entran en las cuevas y no se amontonan. Usa navcat (js/vendor/navcat/, MIT); no depende de WebGL.
//
//   import { Navegacion } from '<ruta-del-motor>/js/navegacion.js';
//   const nav = new Navegacion(mundo.sdk);
//   await nav.construir({ centro: jugador.pos });          // en un worker: el juego sigue mientras tanto
//   const r = nav.ruta(desde, hasta);                      // { completa, puntos: [{ x, y, z }], largo } o null
//   const a = nav.agente({ x, z, velocidad: 3 });          // un personaje del grupo
//   a.irA(x, z);  a.parar();  a.quitar();
//   nav.actualizar(dt);                                    // cada fotograma; luego: a.pos, a.vel, a.llego
//
// Si el juego ya mueve a sus personajes, no hacen falta agentes:
//   const p = nav.guiar(enemigo, enemigo.pos, jugador.pos); // punto al que ir AHORA (o el propio destino, si está despejado)
//   nav.sujetar(enemigo.pos, antes);                        // tras moverlo: no lo deja meterse en muros ni en el agua
//   nav.rehacer();                                         // tras abrir una puerta o quitar un obstáculo
import { MundoSDK } from './mundo-sdk.js';
import { medidorAgua } from './world-medicion.js';
import { CONFIG, medidas, crearMalla, construirLoseta, apagarIslas } from './navegacion-malla.js';
import * as N from './vendor/navcat/navcat.js';

const C = N.crowd, FILTRO = N.DEFAULT_QUERY_FILTER;
const CERCA = [1.5, 4, 1.5], AMPLIA = [6, 14, 6]; // cuánto se busca alrededor de un punto que cae fuera de la malla

const obstaculosDe = sdk => sdk.colisionadores.filter(c => !c.desactivado && (c.forma === 'obb' || c.forma === 'cilindro')).map(c => (
  c.forma === 'obb' ? { x: c.x, z: c.z, hx: c.hx, hz: c.hz, cos: c.cos, sin: c.sin, r: Math.hypot(c.hx, c.hz), yMin: c.yMin, yMax: c.yMax, pisa: !!c.transitable }
    : { x: c.x, z: c.z, r: c.radio, yMin: c.yMin, yMax: c.yMax, pisa: !!c.transitable }));

// Suelos que no son el relieve, medidos en la rejilla de celdas de la malla
function parchesDe(sdk, cfg) {
  const { E, esc } = sdk, medio = esc.terreno.tam / 2, celda = cfg.celda, tope = Math.ceil(esc.terreno.tam / celda), salida = [];
  const medir = (x, z, r, grueso, fn, conTecho) => {
    const i0 = Math.max(0, Math.floor((x - r + medio) / celda)), j0 = Math.max(0, Math.floor((z - r + medio) / celda));
    const w = Math.min(tope, Math.ceil((x + r + medio) / celda)) - i0, h = Math.min(tope, Math.ceil((z + r + medio) / celda)) - j0;
    if (w <= 0 || h <= 0) return;
    const y = new Float32Array(w * h).fill(NaN), techo = conTecho ? new Float32Array(w * h) : null;
    let hay = false;
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
      const q = fn((u + i0 + 0.5) * celda - medio, (v + j0 + 0.5) * celda - medio);
      if (q == null) continue;
      hay = true;
      if (conTecho) { y[v * w + u] = q[0]; techo[v * w + u] = q[1]; } else y[v * w + u] = q;
    }
    if (hay) salida.push({ i0, j0, w, h, y, techo, grueso });
  };
  for (const c of sdk.colisionadores) {
    if (c.desactivado || !['rampa', 'arco', 'puente_colgante', 'superficie'].includes(c.forma)) continue;
    const alto = c.forma === 'rampa' ? c.alto + 1 : 0.4;
    medir(c.x, c.z, Math.hypot(c.hx, c.hz) + celda, alto, (x, z) => MundoSDK.alturaSobre(c, x, z));
  }
  for (const cv of sdk.cuevas) medir(cv.cx, cv.cz, cv.rMax + 3, 0, (x, z) => sdk.sueloCueva(cv, x, z), true);
  // Puentes de los caminos: la calzada va por encima del relieve
  for (const cam of esc.caminos || []) {
    if (E.esRio(cam) || !cam.puntos || cam.puntos.length < 2) continue;
    const mu = E.muestrearCamino(cam, 2);
    for (const b of E.puentesDeCamino(esc, cam)) {
      const l = mu.filter(q => q.d >= b.d0 - b.rampa && q.d <= b.d1 + b.rampa);
      if (!l.length) continue;
      const xs = l.map(q => q.x), zs = l.map(q => q.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      medir((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + cam.ancho, 0.5, (x, z) => {
        if (!l.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < (cam.ancho / 2 + 1.5) ** 2)) return null;
        const q = E.alturaCalzadaEn(esc, x, z);
        return q.camino && q.y > E.alturaEn(esc, x, z) + 0.05 ? q.y : null;
      });
    }
  }
  return salida;
}

// Todo lo que necesita js/navegacion-malla.js, en datos planos
export function datosNavegacion(sdk, opciones) {
  const { E, esc } = sdk, t = esc.terreno, cfg = Object.assign({}, CONFIG, opciones);
  sdk.sincronizarPueblosVivos();
  const alturas = Float32Array.from(t.alturas), obstaculos = obstaculosDe(sdk), parches = parchesDe(sdk, cfg);
  const paso = Math.max(2, t.tam / 512), n = Math.floor(t.tam / paso) + 1, hayAgua = (t.agua && t.agua.activa) || esc.elementos.some(e => e.tipo === 'lago') || (esc.caminos || []).some(c => E.esRio(c));
  let agua = null;
  if (hayAgua) {
    const medir = medidorAgua(E, esc), v = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) v[j * n + i] = Math.max(-1e6, medir(i * paso - t.tam / 2, j * paso - t.tam / 2));
    agua = { n, paso, v };
  }
  let y0 = Infinity, y1 = -Infinity;
  for (const h of alturas) { if (h < y0) y0 = h; if (h > y1) y1 = h; }
  for (const p of parches) for (const h of p.y) { if (h < y0) y0 = h; if (h > y1) y1 = h; }
  for (const o of obstaculos) if (o.yMax > y1) y1 = o.yMax;
  return { tam: t.tam, res: t.res, alturas, agua, obstaculos, parches, y0: y0 - 1, y1: y1 + 3, cfg };
}

export class Navegacion {
  // opciones: { radio, alto, paso, pendiente, vado } del personaje más grande que vaya a usarla (ver CONFIG)
  constructor(sdk, opciones) {
    this.sdk = sdk; this.opciones = opciones || {};
    this.malla = null; this.grupo = null; this.agentes = new Set();
    this.lista = false; this._tanda = 0; this._pendientes = new Map(); this._worker = null;
    this._guias = new WeakMap(); this._ultimaRuta = -1; this.reloj = () => performance.now();
  }

  // Calcula la malla del mundo, empezando por lo más cercano a `centro`. alProgreso(0…1)
  async construir({ centro, alProgreso } = {}) {
    this._soltarWorker();
    this.lista = false;
    this.datos = datosNavegacion(this.sdk, this.opciones);
    this.malla = crearMalla(this.datos);
    this._firmas = this._firmar();
    this.grupo = C.create(Math.max(1, this.datos.cfg.radio * 2));
    this.agentes.clear();
    const { lado, n } = medidas(this.datos), cx = centro ? centro.x : 0, cz = centro ? centro.z : 0, l = [];
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) l.push([x, z, Math.hypot((x + 0.5) * lado - this.datos.tam / 2 - cx, (z + 0.5) * lado - this.datos.tam / 2 - cz)]);
    l.sort((a, b) => a[2] - b[2]);
    if (typeof Worker === 'function') {
      this._worker = new Worker(new URL('./navegacion-worker.js', import.meta.url), { type: 'module' });
      this._worker.onmessage = ev => this._recibir(ev.data);
      this._worker.onerror = e => { for (const p of this._pendientes.values()) p.mal(new Error('Navegación: ' + (e.message || 'ha fallado el worker'))); this._pendientes.clear(); };
      this._worker.postMessage({ datos: this.datos });
    }
    await this._pedir(l.map(q => [q[0], q[1]]), alProgreso);
    apagarIslas(this.malla, this.datos.cfg.isla);
    this.lista = true;
    return this;
  }

  // Vuelve a calcular solo las losetas donde ha cambiado algo que choca o se pisa (una puerta, un pueblo que se acaba de
  // construir…). Los pueblos y las construcciones los detecta `actualizar`; lo demás, llámalo tú.
  async rehacer() {
    if (!this.datos) return 0;
    const sdk = this.sdk, antes = this._firmas;
    sdk.sincronizarPueblosVivos();
    const cambio = { obstaculos: obstaculosDe(sdk), parches: parchesDe(sdk, this.datos.cfg) };
    Object.assign(this.datos, cambio);
    this._firmas = this._firmar();
    const l = [];
    for (let k = 0; k < antes.length; k++) if (antes[k] !== this._firmas[k]) l.push([k % this._n, Math.floor(k / this._n)]);
    if (this._worker) this._worker.postMessage({ datos: cambio });
    await this._pedir(l);
    if (l.length) apagarIslas(this.malla, this.datos.cfg.isla);
    if (l.length) for (const a of this.agentes) if (a.destino) a.irA(a.destino.x, a.destino.z, a.destino.y);
    return l.length;
  }

  _firmaDe() { const s = this.sdk; return s._firmaPueblos + '#' + s._firmaConstrucciones + '#' + s._firmaTroncos; }

  // Un número por loseta que cambia si cambia algo de lo que contiene
  _firmar() {
    const { lado, n } = medidas(this.datos), m = this.datos.tam / 2, celda = this.datos.cfg.celda, f = new Float64Array(n * n), g = 2.5;
    this._n = n; this._firmaSdk = this._firmaDe();
    const sumar = (x0, z0, x1, z1, v) => {
      for (let j = Math.max(0, Math.floor((z0 - g + m) / lado)); j <= Math.min(n - 1, Math.floor((z1 + g + m) / lado)); j++)
        for (let i = Math.max(0, Math.floor((x0 - g + m) / lado)); i <= Math.min(n - 1, Math.floor((x1 + g + m) / lado)); i++) f[j * n + i] += v;
    };
    const mezcla = (...v) => { let h = 17; for (const q of v) h = (h * 31 + Math.round((q || 0) * 100)) % 1000003; return h + 1000003; };
    for (const o of this.datos.obstaculos) sumar(o.x - o.r, o.z - o.r, o.x + o.r, o.z + o.r, mezcla(o.x, o.z, o.r, o.hx, o.cos, o.yMin, o.yMax, o.pisa ? 1 : 0));
    for (const p of this.datos.parches) {
      let suma = 0; for (const y of p.y) if (y === y) suma = (suma + y * 7) % 1000003;
      sumar(p.i0 * celda - m, p.j0 * celda - m, (p.i0 + p.w) * celda - m, (p.j0 + p.h) * celda - m, mezcla(p.i0, p.j0, p.w, p.h, suma));
    }
    return f;
  }

  _pedir(losetas, alProgreso) {
    const tanda = ++this._tanda;
    if (!losetas.length) return Promise.resolve();
    return new Promise((ok, mal) => {
      this._pendientes.set(tanda, { quedan: losetas.length, total: losetas.length, ok, mal, alProgreso });
      if (this._worker) this._worker.postMessage({ losetas, tanda });
      else for (const [x, z] of losetas) this._recibir({ x, z, loseta: construirLoseta(this.datos, x, z), tanda });
    });
  }

  _recibir({ x, z, loseta, error, tanda }) {
    const p = this._pendientes.get(tanda);
    if (!p) return;
    if (error) console.warn(`[navegación] loseta ${x},${z}: ${error}`);
    N.removeTile(this.malla, x, z, 0);
    if (loseta) N.addTile(this.malla, loseta);
    p.quedan--;
    if (p.alProgreso) p.alProgreso(1 - p.quedan / p.total);
    if (!p.quedan) { this._pendientes.delete(tanda); p.ok(); }
  }

  _y(x, z, y) { return Number.isFinite(y) ? y : this.sdk.alturaSueloBajo(x, this.sdk.E.alturaEn(this.sdk.esc, x, z) + 0.5, z).altura; }

  _poli(x, y, z, extra = AMPLIA) {
    for (const e of extra === CERCA ? [CERCA] : [CERCA, extra]) {
      const r = N.findNearestPoly(N.createFindNearestPolyResult(), this.malla, [x, y, z], e, FILTRO);
      if (r.success) return r;
    }
    return null;
  }

  // Sitio pisable más cercano (hasta unos 6 m), o null
  puntoCerca(x, z, y) {
    const r = this.malla && this._poli(x, this._y(x, z, y), z);
    return r ? { x: r.position[0], y: r.position[1], z: r.position[2] } : null;
  }

  // Ruta entre dos puntos { x, z, y? } (y: altura en el mundo, solo si hay varios pisos; no la `y` de un elemento). completa: false si no se puede llegar (lleva a lo más cerca posible)
  ruta(desde, hasta) {
    if (!this.malla) return null;
    const a = [desde.x, this._y(desde.x, desde.z, desde.y), desde.z], b = [hasta.x, this._y(hasta.x, hasta.z, hasta.y), hasta.z];
    const pa = this._poli(...a), pb = this._poli(...b);
    if (!pa || !pb) return null;
    // sin `raycastDistance`: en navcat 0.4.1 ese atajo corta las rutas largas a medio camino
    const r = N.findPath(this.malla, pa.position, pb.position, CERCA, FILTRO);
    if (!r.success || !r.path.length) return null;
    const puntos = r.path.map(q => ({ x: q.position[0], y: q.position[1], z: q.position[2] }));
    let largo = 0;
    for (let i = 1; i < puntos.length; i++) largo += Math.hypot(puntos[i].x - puntos[i - 1].x, puntos[i].z - puntos[i - 1].z);
    return { completa: !!(r.flags & N.FindPathResultFlags.COMPLETE_PATH) && !(r.flags & N.FindPathResultFlags.PARTIAL_PATH), puntos, largo };
  }

  // Para juegos que mueven ellos a sus personajes: hacia dónde debe ir ahora `quien` (cualquier objeto; recuerda su ruta)
  // para llegar a destino { x, z }. Si va despejado devuelve el propio destino; si ya no puede acercarse más, su posición.
  // Las rutas se reparten: como mucho una cada 6 ms entre todos
  guiar(quien, pos, destino) {
    if (!this.lista) return destino;
    const a = this._poli(pos.x, pos.y, pos.z);
    if (!a) return destino;
    const desde = a.position, fuera = Math.hypot(desde[0] - pos.x, desde[2] - pos.z) > 0.6;
    const libre = p => N.raycast(this.malla, a.nodeRef, desde, [p.x, desde[1], p.z], FILTRO).t >= 1;
    if (fuera) return { x: desde[0], z: desde[2] };
    if (libre(destino)) { this._guias.delete(quien); return destino; }
    const t = this.reloj();
    let g = this._guias.get(quien);
    const lejos = Math.hypot(destino.x - pos.x, destino.z - pos.z);
    if (!g || t > g.hasta || Math.hypot(destino.x - g.x, destino.z - g.z) > Math.max(1.5, lejos * 0.15)) {
      if (t - this._ultimaRuta >= 6 || t < this._ultimaRuta) {
        this._ultimaRuta = t;
        const r = this.ruta({ x: desde[0], y: desde[1], z: desde[2] }, { x: destino.x, z: destino.z });
        g = { puntos: r ? r.puntos : [], i: 1, x: destino.x, z: destino.z, hasta: t + 1500 + Math.random() * 500 };
        this._guias.set(quien, g);
      } else if (!g) return { x: pos.x, z: pos.z };
    }
    const l = g.puntos;
    while (g.i < l.length - 1 && (Math.hypot(l[g.i].x - pos.x, l[g.i].z - pos.z) < 0.06 || libre(l[g.i + 1]))) g.i++; // no antes: el borde frenaría el giro
    const p = l[g.i];
    return p && (g.i < l.length - 1 || Math.hypot(p.x - pos.x, p.z - pos.z) > 0.4) ? { x: p.x, z: p.z } : { x: pos.x, z: pos.z };
  }

  // Corrige `pos` si al moverse desde `antes` se ha salido de lo pisable: resbala por el borde en vez de atravesarlo.
  // No sujeta a quien ya estaba fuera (así puede volver). Devuelve la altura del suelo ahí (puentes y cuevas incluidos), o null
  sujetar(pos, antes) {
    if (!this.lista) return null;
    const a = N.findNearestPoly(N.createFindNearestPolyResult(), this.malla, [antes.x, antes.y, antes.z], [0.3, 2.5, 0.3], FILTRO);
    if (!a.success) return null;
    const m = N.moveAlongSurface(this.malla, a.nodeRef, a.position, [pos.x, pos.y, pos.z], FILTRO);
    if (!m.success) return null;
    if (Math.hypot(m.position[0] - pos.x, m.position[2] - pos.z) > 0.02) { pos.x = m.position[0]; pos.z = m.position[2]; }
    return m.position[1];
  }

  // Personaje que anda por la malla con los demás. null si no hay sitio pisable cerca
  agente({ x, z, y, velocidad = 3, radio = 0.45, aceleracion } = {}) {
    const p = this.malla && this._poli(x, this._y(x, z, y), z);
    if (!p) return null;
    const nav = this, F = C.CrowdUpdateFlags;
    const id = C.addAgent(this.grupo, this.malla, p.position, {
      radius: radio, height: this.datos.cfg.alto, maxAcceleration: aceleracion || velocidad * 4, maxSpeed: velocidad,
      collisionQueryRange: radio * 10, separationWeight: 1.5, queryFilter: FILTRO,
      updateFlags: F.ANTICIPATE_TURNS | F.OBSTACLE_AVOIDANCE | F.SEPARATION | F.OPTIMIZE_VIS | F.OPTIMIZE_TOPO
    });
    const a = {
      id, destino: null, pos: { x: p.position[0], y: p.position[1], z: p.position[2] }, vel: { x: 0, z: 0 },
      get llego() { return !!a.destino && Math.hypot(a.pos.x - a.destino.fin[0], a.pos.z - a.destino.fin[2]) < radio + 0.35; },
      set velocidad(v) { const g = nav.grupo.agents[id]; g.maxSpeed = v; g.maxAcceleration = aceleracion || v * 4; },
      irA(tx, tz, ty) {
        const q = nav._poli(tx, nav._y(tx, tz, ty), tz);
        a.destino = q ? { x: tx, z: tz, y: ty, fin: q.position.slice() } : null;
        return !!q && C.requestMoveTarget(nav.grupo, id, q.nodeRef, q.position);
      },
      parar() { a.destino = null; C.resetMoveTarget(nav.grupo, id); },
      quitar() { nav.agentes.delete(a); C.removeAgent(nav.grupo, id); }
    };
    this.agentes.add(a);
    return a;
  }

  actualizar(dt) {
    if (this.lista && this._firmaDe() !== this._firmaSdk) this.rehacer();
    if (!this.agentes.size || !(dt > 0)) return;
    C.update(this.grupo, this.malla, Math.min(dt, 0.1));
    for (const a of this.agentes) {
      const g = this.grupo.agents[a.id];
      a.pos.x = g.position[0]; a.pos.z = g.position[2];
      a.pos.y = this.sdk.alturaSueloBajo(a.pos.x, g.position[1] + 0.3, a.pos.z).altura;
      a.vel.x = g.velocity[0]; a.vel.z = g.velocity[2];
    }
  }

  // Triángulos de la malla para dibujarla: Float32Array de posiciones
  triangulos(subir = 0.12) {
    const s = [];
    for (const t of Object.values(this.malla ? this.malla.tiles : {})) t.polys.forEach((p, i) => {
      if (!this.malla.nodes[t.polyNodes[i]].flags) return;
      for (let k = 2; k < p.vertices.length; k++)
        for (const v of [p.vertices[0], p.vertices[k - 1], p.vertices[k]]) s.push(t.vertices[v * 3], t.vertices[v * 3 + 1] + subir, t.vertices[v * 3 + 2]);
    });
    return new Float32Array(s);
  }

  _soltarWorker() { if (this._worker) this._worker.terminate(); this._worker = null; this._pendientes.clear(); }
  destruir() { this._soltarWorker(); this.agentes.clear(); this.malla = null; this.lista = false; }
}
