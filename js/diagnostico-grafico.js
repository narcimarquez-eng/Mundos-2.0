// ¿Qué pieza del mundo tumba la gráfica de un dispositivo? Algunos móviles la retiran («contexto perdido») al dibujar
// algo concreto, y desde fuera no se sabe el qué. PruebaGrafica parte del mundo ya cargado y va añadiendo, cada pocos
// segundos: nada (por si se cae de lo que hizo la carga), la pantalla vacía, el cielo, el suelo, el resto por grupos y, al
// final, las sombras, el agua realista y los efectos. En cada fotograma espera a que la gráfica acabe: si se cae, el
// último paso es el culpable.
//   const prueba = new PruebaGrafica(mundo, { alPaso({ n, total, grupo }), alAcabar(texto, aguanta, grafica) });
//   mundo.alFotograma(() => prueba.actualizar());   y, en crearMundo({ alPerderGraficos }), prueba.perdido()
// Si se cae antes, durante la carga, TestigoGrafico dice en qué paso: programa, textura o dibujo.
// Ejemplo de las dos: apps/cronicas (?prueba-grafica, js/prueba-grafica.js).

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

// ¿Sigue viva la gráfica? Pinta un punto de un color distinto cada vez y lo lee: obliga a acabar todo lo pedido antes y,
// si se ha caído, lo que vuelve no es ese color (el navegador puede tardar en decir que el contexto se ha perdido)
export class Latido {
  constructor(renderer) { this.renderer = renderer; this.gl = renderer.getContext(); this.n = 0; this.p = new Uint8Array(4); this.programas = 0; }
  vivo() {
    const gl = this.gl;
    if (!gl.readPixels) return true;
    if (gl.isContextLost()) return false;
    // los programas se compilan aparte: preguntar por ellos espera a que terminen
    const lista = (this.renderer.info && this.renderer.info.programs) || [];
    if (lista.length < this.programas) this.programas = 0;
    for (; this.programas < lista.length; this.programas++) gl.getProgramParameter(lista[this.programas].program, gl.LINK_STATUS);
    const dib = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), lee = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
    if (!this.fb) {
      const antes = gl.getParameter(gl.RENDERBUFFER_BINDING), rb = gl.createRenderbuffer(); this.fb = gl.createFramebuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, 1, 1); gl.bindRenderbuffer(gl.RENDERBUFFER, antes);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    const v = 1 + this.n++ % 250, corte = gl.isEnabled(gl.SCISSOR_TEST), mascara = gl.getParameter(gl.COLOR_WRITEMASK);
    if (corte) gl.disable(gl.SCISSOR_TEST);
    gl.colorMask(true, true, true, true);
    gl.clearBufferfv(gl.COLOR, 0, [v / 255, 0, 0, 1]);
    this.p[0] = 0; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.p);
    if (corte) gl.enable(gl.SCISSOR_TEST);
    if (mascara) gl.colorMask(...mascara);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dib); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, lee);
    return this.p[0] === v;
  }
}

// Vigila la carga del mundo paso a paso. Se crea nada más crear el mundo:
//   const testigo = new TestigoGrafico(mundo, { alCaer(donde), alPaso(nombre) });
// Escena3D avisa de cada programa y cada textura (escena.o.testigo) y aquí se vigila cada dibujo. Va mucho más lento que una
// carga normal. Con `fino` a false solo apunta por dónde va.
export class TestigoGrafico {
  constructor(mundo, { alCaer, alPaso } = {}) {
    Object.assign(this, { alCaer, alPaso, fino: true, actual: 'montar el mapa', antes: '', caido: false, pasos: 0 });
    this.latido = new Latido(mundo.renderer);
    const r = mundo.renderer, original = r.renderBufferDirect, yo = this;
    r.renderBufferDirect = function (camara, escena, geometria, material, objeto, grupo) {
      if (yo.fino) yo.paso(`${escena ? 'dibujar' : 'sombra de'} ${nombrar(objeto, material)}`);
      return original.call(r, camara, escena, geometria, material, objeto, grupo);
    };
    mundo.escena.o.testigo = n => this.paso(n);
  }
  // Va a empezar `nombre`: lo anterior tiene que haber acabado bien
  paso(nombre) {
    if (this.caido || !this.fino) return;
    if (!this.latido.vivo()) { this.caer(); return; }
    this.pasos++; if (nombre !== this.actual) { this.antes = this.actual; this.actual = nombre; }
    if (this.alPaso) this.alPaso(nombre);
  }
  caer() {
    if (this.caido) return;
    this.caido = true;
    if (this.alCaer) this.alCaer(`«${this.actual}»${this.antes ? `, después de «${this.antes}»` : ''}`);
  }
}
export function nombrar(o, m) {
  m = [].concat(m || (o && o.material) || [])[0] || {};
  let n = ''; for (let q = o; q && !n; q = q.parent) n = q.name || '';
  return [n, m.name || m.type].filter(Boolean).join(' · ') + (o && o.isInstancedMesh ? ' (repetida)' : '') + (o && o.isSkinnedMesh ? ' (con huesos)' : '');
}

const CARGADO = 'lo que hizo la carga', VACIA = 'la pantalla vacía', SOMBRAS = 'sombras', AGUA = 'agua realista', BLOOM = 'resplandor (bloom)', SSAO = 'oclusión (SSAO)';

export class PruebaGrafica {
  constructor(mundo, { segundos = 2, final = 12, alPaso, alAcabar } = {}) {
    Object.assign(this, { mundo, segundos, final, alPaso, alAcabar });
    this.grafica = nombreGrafica(mundo.renderer);
    this.grupos = new Map();   // nombre → triángulos (recuento)
    this.dentro = null;        // pasos ya añadidos; null, se está contando y no se dibuja nada
    this.orden = []; this.n = 0; this.t = 0; this.tri = 0; this.antes = 0; this.ultimo = null; this.fin = false; this.fotogramas = 0;
    this._tri = this._vistos = 0;
    this._de = new WeakMap(); this._latido = new Latido(mundo.renderer);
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
  _viva() { return this._latido.vivo(); }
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
    if (this.n >= this.orden.length) { this._acabar(`No se ha caído: con todo a la vista aguanta ${millones(this.tri)} de triángulos.`, true); return; }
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
  _acabar(texto, ok = false) {
    if (this.fin) return;
    this.fin = true; this._restaurar();
    if (this.alAcabar) this.alAcabar(texto, ok, this.grafica);
  }
}
