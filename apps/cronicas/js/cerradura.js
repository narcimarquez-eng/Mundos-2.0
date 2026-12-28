// Abrir una cerradura con ganzúa: una aguja da vueltas y hay que empujar cuando pasa por el hueco, tres veces, cada una más deprisa y con
// menos sitio. Reglas (sin DOM: test/natal.test.js) y su dibujo, un aro en mitad de la pantalla. La usa caja-escena.js.
export const GANZUA = { vel: [2.2, 2.8, 3.4], ancho: [1.2, 1.02, 0.86], ruido: 2, lejos: 1.9 }; // rad/s, rad que mide el hueco, fallos que despiertan a la sala, y m a los que se suelta
const VUELTA = Math.PI * 2, giro = a => ((a % VUELTA) + VUELTA) % VUELTA;
// Lo que falta para ir de a hasta b por el lado corto
export const desvio = (a, b) => { const d = giro(b - a); return Math.min(d, VUELTA - d); };

export const cerraduraNueva = (azar = Math.random) => ({ k: 0, a: 0, dir: 1, hueco: giro(1.8 + azar() * 2.6), fallos: 0 });
export function girar(c, dt) { if (c.k < 3) c.a = giro(c.a + c.dir * GANZUA.vel[c.k] * dt); return c.a; }
// 'bien', 'abierta' o 'falla'. Lo ganado no se pierde al fallar
export function empujar(c, azar = Math.random) {
  if (c.k > 2) return 'abierta';
  if (desvio(c.a, c.hueco) > GANZUA.ancho[c.k] / 2) { c.fallos++; return 'falla'; }
  if (++c.k > 2) return 'abierta';
  c.dir = -c.dir; c.hueco = giro(c.a + c.dir * (2.2 + azar() * 2.4)); return 'bien';
}
export const despierta = c => c.fallos >= GANZUA.ruido;

const R = 74, pto = (a, r) => `${(100 + Math.sin(a) * r).toFixed(1)} ${(100 - Math.cos(a) * r).toFixed(1)}`;
export class AroGanzua {
  constructor(raiz) {
    this.el = document.createElement('div'); this.el.className = 'av-ganzua av-oculto';
    this.el.innerHTML = `<svg viewBox="0 0 200 200"><circle class="fondo" cx="100" cy="100" r="92"/><circle class="aro" cx="100" cy="100" r="${R}"/><path class="hueco"/><g class="aguja"><path d="M100 22 L105 92 L95 92 Z"/></g><circle class="ojo" cx="100" cy="93" r="13"/><path class="ojo" d="M94 99 L106 99 L110 124 L90 124 Z"/></svg><p><i></i><i></i><i></i></p><small></small>`;
    raiz.appendChild(this.el); const q = s => this.el.querySelector(s); this.hueco = q('.hueco'); this.aguja = q('.aguja'); this.puntos = [...this.el.querySelectorAll('i')]; this.nota = q('small');
  }
  dibujar(c) {
    this.el.classList.remove('av-oculto'); this.aguja.setAttribute('transform', `rotate(${(c.a * 180 / Math.PI).toFixed(1)} 100 100)`); if (c.k > 2 || (this._h === c.hueco && this._k === c.k)) return;
    this._h = c.hueco; this._k = c.k; const w = GANZUA.ancho[c.k] / 2; this.hueco.setAttribute('d', `M${pto(c.hueco - w, R)} A${R} ${R} 0 0 1 ${pto(c.hueco + w, R)}`); this.puntos.forEach((e, i) => e.classList.toggle('si', i < c.k));
  }
  di(txt = '') { this.nota.textContent = txt; }
  destello(clase) { const e = this.el; e.classList.remove('bien', 'falla'); void e.offsetWidth; e.classList.add(clase); }
  ocultar() { this.el.classList.add('av-oculto'); this._h = null; }
  destruir() { this.el.remove(); }
}
