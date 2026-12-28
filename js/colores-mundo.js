// Cuánto color tiene el mundo. `base` es la del mapa (ambiente.color; WorldAPI atmosphere.color: 0 blanco y negro, 1 normal, hasta 1.5
// más vivo). Encima, un juego puede apagar y encender cada familia de tonos por separado, poco a poco:
//   escena.setColores({ azul: 0, ambar: 0.3, verde: 1, violeta: 1 }, 2)   → en 2 s; lo que no se diga se queda como estaba
//   escena.setColores(null)                                              → todo como siempre
// ambar: rojos, naranjas, amarillos y piel. Lo pinta la última pasada del postprocesado (js/postprocesado.js). Sin efectos
// (calidad baja) no hay tal pasada: un filtro del lienzo hace la media de los cuatro.
export const TONOS = ['azul', 'ambar', 'verde', 'violeta'];
const limite = (v, a) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(1.5, Number(v))) : a);

export class ColoresMundo {
  constructor() { this.base = 1; this.k = [1, 1, 1, 1]; this.meta = [1, 1, 1, 1]; this.vel = 0; this._css = ''; }
  poner(c, seg = 0) {
    this.meta = TONOS.map((t, i) => (c ? limite(c[t], this.meta[i]) : 1)); if (!(seg > 0)) { this.k = [...this.meta]; this.vel = 0; return; }
    this.vel = Math.max(...this.meta.map((m, i) => Math.abs(m - this.k[i]))) / seg;
  }
  ponerBase(v) { this.base = limite(v, 1); }
  avanzar(dt) { if (this.vel > 0) this.k = this.k.map((v, i) => { const d = this.meta[i] - v, p = this.vel * dt; return Math.abs(d) <= p ? this.meta[i] : v + Math.sign(d) * p; }); }
  get normal() { return this.base === 1 && this.k.every(v => v === 1); }
  get media() { return this.base * (this.k[0] + this.k[1] + this.k[2] + this.k[3]) / 4; }
  // Deja el filtro del lienzo como toca: solo cuando no hay pasada que lo haga
  lienzo(canvas, conPasada) {
    const m = this.media, f = conPasada || Math.abs(m - 1) < 0.004 ? '' : `saturate(${m.toFixed(2)})`; if (f === this._css || !canvas || !canvas.style) return; this._css = f; canvas.style.filter = f;
  }
}

// GLSL: la saturación que toca a un color según su tono. uTonos = azul, ámbar, verde y violeta
export const GLSL_COLORES = /* glsl */`
    uniform vec4 uTonos;
    float saturacionDeTono(vec3 c) {
      float M = max(c.r, max(c.g, c.b)), m = min(c.r, min(c.g, c.b)), d = max(M - m, 1e-4);
      float h = M == c.r ? (c.g - c.b) / d : M == c.g ? 2.0 + (c.b - c.r) / d : 4.0 + (c.r - c.g) / d; // en sextos: rojo 0, verde 2, azul 4
      h = mod(h, 6.0);
      float ambar = 1.0 - smoothstep(0.98, 1.3, h) + smoothstep(5.45, 5.75, h);
      float verde = smoothstep(0.98, 1.3, h) - smoothstep(2.6, 3.0, h);
      float azul = smoothstep(2.6, 3.0, h) - smoothstep(4.25, 4.5, h);
      float violeta = smoothstep(4.25, 4.5, h) - smoothstep(5.45, 5.75, h);
      return dot(uTonos, vec4(azul, ambar, verde, violeta));
    }`;
