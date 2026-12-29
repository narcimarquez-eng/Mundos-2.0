// ¿Qué pieza del mundo tumba la gráfica de un dispositivo? Algunos móviles la retiran («contexto perdido») al dibujar
// algo concreto, y desde fuera no se sabe el qué. PruebaGrafica parte del mundo ya cargado y va añadiendo, cada pocos
// segundos: nada (por si se cae de lo que hizo la carga), la pantalla vacía, el cielo, el suelo, el resto por grupos y, al
// final, las sombras, el agua realista y los efectos. En cada fotograma espera a que la gráfica acabe: si se cae, el
// último paso es el culpable.
//   const prueba = new PruebaGrafica(mundo, { alPaso({ n, total, grupo }), alAcabar(texto) });
//   mundo.alFotograma(() => prueba.actualizar());   y, en crearMundo({ alPerderGraficos }), prueba.perdido()
// Ejemplo: apps/cronicas (?prueba-grafica).

// Nombre de la gráfica. Hay que pedirlo antes de perderla
export function nombreGrafica(renderer) {
  try {
    const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '¿?').replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 90);
  } catch (e) { return '¿?'; }
}

function triangulosDe(g, o) {
  const n = g.index ? g.index.count : g.attributes && g.attributes.position ? g.attributes.position.count : 0;
  return Math.min(n, g.drawRange ? g.drawRange.count : Infinity) / 3 * (o.isInstancedMesh ? o.count : 1);
}
const millones = t => (t / 1e6).toFixed(2).replace('.', ',') + ' M';

const CARGADO = 'lo que hizo la carga', VACIA = 'la pantalla vacía', SOMBRAS = 'sombras', AGUA = 'agua realista', BLOOM = 'resplandor (bloom)', SSAO = 'oclusión (SSAO)';

export class PruebaGrafica {
  constructor(mundo, { segundos = 2, final = 12, alPaso, alAcabar } = {}) {
    Object.assign(this, { mundo, segundos, final, alPaso, alAcabar });
    this.grafica = nombreGrafica(mundo.renderer);
    this.grupos = new Map();   // nombre → triángulos (recuento)
    this.dentro = null;        // pasos ya añadidos; null, se está contando y no se dibuja nada
    this.orden = []; this.n = 0; this.t = 0; this.tri = 0; this.antes = 0; this.ultimo = null; this.fin = false; this.fotogramas = 0;
    this._tri = this._vistos = 0;
    this._de = new WeakMap(); this._pixel = new Uint8Array(4);
    const r = mundo.renderer, original = r.renderBufferDirect, yo = this, info = r.info.render, E = mundo.escena;
    r.renderBufferDirect = function (camara, escena, geometria, material, objeto, grupo) {
      const g = yo.grupoDe(objeto), sombra = !escena; // en los mapas de sombra Three.js no pasa la escena
      if (!yo.dentro) {
        if (g && !sombra) yo.grupos.set(g, (yo.grupos.get(g) || 0) + triangulosDe(geometria, objeto));
        return;
      }
      if (sombra && !yo.dentro.has(SOMBRAS)) return;
      if (g && !yo.dentro.has(g)) return;
      const antes = info.triangles;
      original.call(r, camara, escena, geometria, material, objeto, grupo);
      yo._tri += Math.max(0, info.triangles - antes);
    };
    // Efectos y agua: quietos hasta que les toque
    const post = E.post || {}, agua = E.lagosWatery, extras = this.extras = [[SOMBRAS, () => {}]];
    const deshacer = [];
    if (agua && agua.dibujar) { const d = agua.dibujar, volver = () => { agua.dibujar = d; }; agua.dibujar = () => false; extras.push([AGUA, volver]); deshacer.push(volver); }
    for (const [pasada, nombre] of [[post.bloomPass, BLOOM], [post.ssaoPass, SSAO]]) if (pasada && pasada.enabled) {
      const volver = () => { pasada.enabled = true; }; pasada.enabled = false; extras.push([nombre, volver]); deshacer.push(volver);
    }
    this._restaurar = () => { r.renderBufferDirect = original; for (const f of deshacer) f(); mundo.dibujar = true; };
  }
  // A qué grupo pertenece una malla; '' si no es del mundo (los efectos de pantalla se dibujan siempre)
  grupoDe(o) {
    let g = this._de.get(o);
    if (g === undefined) this._de.set(o, g = this._buscar(o));
    return g;
  }
  _buscar(o) {
    const E = this.mundo.escena;
    if (!this._tipos) { this._tipos = new Map(); for (const el of E.esc.elementos) { const m = E.objetos.get(el.id); if (m) this._tipos.set(m, el.tipo); } }
    let nombre = '', raiz = null;
    for (let q = o; q; q = q.parent) {
      if (this._tipos.has(q)) return this._tipos.get(q);
      if (q === E.gTerreno) return 'suelo';
      if (q === E.gCaminos) return 'caminos y ríos';
      if (q.name) nombre = q.name;
      raiz = q;
    }
    if (raiz !== this.mundo.scene) return '';
    if (o.renderOrder <= -500) return 'cielo';
    const m = [].concat(o.material)[0] || {};
    return nombre || (o.isSkinnedMesh ? 'personajes' : (o.isInstancedMesh ? 'repetidas ' : 'sueltas ') + (m.name || m.type || ''));
  }
  // Espera a que la gráfica termine lo pedido y dice si sigue viva: así una caída se ve en su paso y no varios después
  _viva() {
    const gl = this.mundo.renderer.getContext();
    if (!gl.readPixels) return true;
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this._pixel);
    return !gl.isContextLost();
  }
  // Cada fotograma, antes de dibujar. Cuenta tiempo de reloj: el dt de los juegos va recortado y aquí importa el de verdad
  actualizar() {
    if (this.fin) return;
    if (!this._viva()) { this.perdido(); return; }
    const ahora = performance.now(), dt = this._reloj ? (ahora - this._reloj) / 1000 : 0; this._reloj = ahora;
    this.tri = this._tri; this._tri = 0; this.t += dt; this.fotogramas++; this._vistos++;
    if (!this.dentro) {
      if (this.fotogramas < 3) return; // dos fotogramas de recuento
      const primero = g => (g === 'cielo' ? 0 : g === 'suelo' ? 1 : 2);
      const grupos = [...this.grupos].sort((a, b) => primero(a[0]) - primero(b[0]) || a[1] - b[1]).map(q => q[0]);
      this.orden = [CARGADO, VACIA, ...grupos, ...this.extras.map(q => q[0])];
      this.dentro = new Set(); this._siguiente(); return;
    }
    if (this._vistos > 2 && this.t >= (this.n < this.orden.length ? this.segundos : this.final)) this._siguiente();
  }
  _siguiente() {
    if (this.n >= this.orden.length) { this._acabar(`No se ha caído: con todo a la vista aguanta ${millones(this.tri)} de triángulos.`); return; }
    this.ultimo = this.orden[this.n++]; this.antes = this.tri; this.dentro.add(this.ultimo); this.t = 0; this._vistos = 0;
    this.mundo.dibujar = this.ultimo !== CARGADO;
    const extra = this.extras.find(q => q[0] === this.ultimo); if (extra) extra[1]();
    if (this.alPaso) this.alPaso({ n: this.n, total: this.orden.length, grupo: this.ultimo });
  }
  // La gráfica se ha caído
  perdido() {
    if (!this.dentro || this.ultimo === CARGADO) this._acabar('Se cayó por lo que hizo la carga, antes de dibujar el mapa.');
    else this._acabar(`Se cayó ${this.t.toFixed(1).replace('.', ',')} s después de añadir «${this.ultimo}» (paso ${this.n} de ${this.orden.length}). Había ${millones(this.tri || this._tri)} de triángulos; antes de añadirlo, ${millones(this.antes)}.` +
      (this.n > 1 ? ` Justo antes: ${this.orden.slice(Math.max(0, this.n - 4), this.n - 1).join(', ')}.` : ''));
  }
  _acabar(texto) {
    if (this.fin) return;
    this.fin = true; this._restaurar();
    if (this.alAcabar) this.alAcabar(`${texto} Gráfica: ${this.grafica}.`);
  }
}
