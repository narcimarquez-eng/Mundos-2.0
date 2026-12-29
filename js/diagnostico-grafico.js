// ¿Qué pieza del mundo tumba la gráfica de un dispositivo? Algunos móviles la retiran («contexto perdido») al dibujar
// algo concreto, y desde fuera no se sabe el qué. PruebaGrafica dibuja el mundo ya cargado empezando por el cielo y el
// suelo y añade el resto por grupos, uno cada pocos segundos: si se cae, el último grupo es el sospechoso.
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

const millones = t => (t / 1e6).toFixed(2).replace('.', ',') + ' M';

export class PruebaGrafica {
  constructor(mundo, { segundos = 2.5, final = 15, alPaso, alAcabar } = {}) {
    Object.assign(this, { mundo, segundos, final, alPaso, alAcabar });
    this.grafica = nombreGrafica(mundo.renderer);
    this.grupos = new Map();   // nombre → { tri, malla } del recuento
    this.dentro = null;        // grupos que se dibujan; null, todos (recuento)
    this.orden = []; this.n = 0; this.t = 0; this.tri = 0; this.llamadas = 0; this.ultimo = null; this.fin = false; this.fotogramas = 0;
    this._de = new WeakMap();
    const r = mundo.renderer, original = r.renderBufferDirect, yo = this, info = r.info.render;
    r.renderBufferDirect = function (camara, escena, geometria, material, objeto, grupo) {
      const g = yo.grupoDe(objeto);
      if (g && yo.dentro && !yo.dentro.has(g)) return;
      const antes = info.triangles;
      original.call(r, camara, escena, geometria, material, objeto, grupo);
      const t = Math.max(0, info.triangles - antes); yo._tri += t; yo._llamadas++;
      if (g && !yo.dentro) yo.grupos.set(g, (yo.grupos.get(g) || 0) + t);
    };
    this._tri = this._llamadas = this._vistos = 0;
    this._restaurar = () => { r.renderBufferDirect = original; };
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
  // Cada fotograma. Cuenta tiempo de reloj: el dt de los juegos va recortado y aquí importa el de verdad
  actualizar() {
    if (this.fin) return;
    const ahora = performance.now(), dt = this._reloj ? (ahora - this._reloj) / 1000 : 0; this._reloj = ahora;
    this.tri = this._tri; this.llamadas = this._llamadas; this._tri = this._llamadas = 0; this.t += dt; this.fotogramas++; this._vistos++;
    if (!this.dentro) {
      // el recuento: dos fotogramas con todo, para saber qué hay
      if (this.fotogramas < 3) return;
      this.orden = [...this.grupos].sort((a, b) => (a[0] === 'cielo' ? -2 : a[0] === 'suelo' ? -1 : 0) - (b[0] === 'cielo' ? -2 : b[0] === 'suelo' ? -1 : 0) || a[1] - b[1]).map(q => q[0]);
      this.dentro = new Set(); this._siguiente(); return;
    }
    if (this._vistos > 2 && this.t >= (this.n < this.orden.length ? this.segundos : this.final)) this._siguiente();
  }
  _siguiente() {
    if (this.n >= this.orden.length) { this._acabar(`No se ha caído: con todo a la vista aguanta ${millones(this.tri)} de triángulos.`); return; }
    this.ultimo = this.orden[this.n++]; this.antes = this.tri; this.dentro.add(this.ultimo); this.t = 0; this._vistos = 0;
    if (this.alPaso) this.alPaso({ n: this.n, total: this.orden.length, grupo: this.ultimo });
  }
  // La gráfica se ha caído
  perdido() {
    if (!this.dentro) this._acabar('Se cayó con todo a la vista, antes de empezar a separar por partes.');
    else this._acabar(`Se cayó ${this.t.toFixed(1).replace('.', ',')} s después de añadir «${this.ultimo}» (paso ${this.n} de ${this.orden.length}). Había ${millones(this.tri)} de triángulos; antes de añadirlo, ${millones(this.antes)}.` +
      (this.n > 1 ? ` Justo antes: ${this.orden.slice(Math.max(0, this.n - 4), this.n - 1).join(', ')}.` : ''));
  }
  _acabar(texto) {
    if (this.fin) return;
    this.fin = true; this._restaurar();
    if (this.alAcabar) this.alAcabar(`${texto} Gráfica: ${this.grafica}.`);
  }
}
