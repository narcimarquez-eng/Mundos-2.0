// La física de la tabla. Pensada para que un niño no pueda caerse ni salirse: baja sola y la pista la recoge en los bordes.
import { ALTO_BARANDA, ANCHO, BARANDAS, HUESOS, META, MUNECOS, RAMPAS, enPista } from './pista.js';

const G = 14, DURA_TRUCO = 0.62;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), acercar = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const TRUCOS = [{ id: 'tabla', n: '¡Voltereta de tabla!' }, { id: 'giro', n: '¡Giro completo!' }, { id: 'mortal', n: '¡Mortal!' }];

export class Bajada {
  // altura(x, z): cota del terreno
  constructor(altura) { this.altura = altura; this.reiniciar(); }
  reiniciar() {
    Object.assign(this, { s: 8, u: 0, v: 0, lado: 0, vy: 0, aire: false, tAire: 0, baranda: null, truco: null, sig: 0, impulso: 0, hechos: 0, frena: 0, llego: false, cogidos: new Set(), rotos: new Set(), usadas: new Set() });
    this.y = this.suelo(this.s, this.u);
  }
  // Lo que pisa la tabla: la nieve y, si la hay, la rampa
  suelo(s, u) {
    const p = enPista(s, u); let y = this.altura(p.x, p.z);
    for (const r of RAMPAS) if (s >= r.s && s <= r.s + r.largo && Math.abs(u - r.u) <= r.ancho / 2) y += r.alto * ((s - r.s) / r.largo) ** 1.5;
    return y;
  }
  sobreBaranda(b, s) { const p = enPista(s, b.u); return this.altura(p.x, p.z) + ALTO_BARANDA; }
  get resultado() { return { huesos: this.cogidos.size, trucos: this.hechos, munecos: this.rotos.size }; }

  saltar() { if (this.aire || this.llego) return false; this.vy = Math.max(0, this.vy) + 6.4; this.aire = true; this.tAire = 0; this.baranda = null; this._salto = true; return true; }
  // En el aire, un truco (los va turnando); en el suelo, un empujón
  hacerTruco() {
    if (this.llego) return null;
    if (!this.aire) { this.impulso = 1.4; return null; }
    if (this.truco) return null;
    const t = TRUCOS[this.sig++ % TRUCOS.length]; this.truco = { ...t, t: 0 }; this.hechos++; return this.truco;
  }

  // mando: { x: -1..1 a la derecha, y: -1..1 adelante }. Devuelve lo que ha pasado: [{ tipo, … }]
  paso(dt, mando) { const res = []; for (let q = dt; q > 1e-6; q -= 1 / 90) this._paso(Math.min(q, 1 / 90), mando, res); return res; }
  _paso(dt, { x = 0, y = 0 }, res) {
    if (this._salto) { this._salto = false; res.push({ tipo: 'salta' }); }
    this.impulso = Math.max(0, this.impulso - dt); this.frena = Math.max(0, this.frena - dt);
    const tope = this.llego ? 0 : 12.5 + (y > 0 ? y * 2.5 : y * 6) + (this.impulso > 0 ? 4 : 0) - (this.frena > 0 ? 4 : 0);
    this.v = acercar(this.v, tope, this.llego ? 1.1 : 1.4, dt);
    this.lado = acercar(this.lado, this.baranda ? 0 : x * 7.5 * Math.min(1, this.v / 6), this.aire ? 3 : 7, dt);
    const sAntes = this.s, yAntes = this.y; this.s += this.v * dt; this.u += this.lado * dt;
    const borde = ANCHO - 0.6; if (Math.abs(this.u) > borde) { this.u = clamp(this.u, -borde, borde); this.lado = 0; }
    if (this.truco && (this.truco.t += dt / DURA_TRUCO * (this.aire ? 1 : 2.5)) >= 1) this.truco = null;

    if (this.baranda) {
      const b = this.baranda; this.u = acercar(this.u, b.u, 14, dt); this.y = this.sobreBaranda(b, this.s); this.vy = 0;
      if (this.s > b.s + b.largo) { this.baranda = null; this.aire = true; this.tAire = 0; this.vy = 3.4; res.push({ tipo: 'finBaranda' }); }
    } else if (this.aire) {
      this.tAire += dt; this.vy -= G * dt; this.y += this.vy * dt;
      const g = this.suelo(this.s, this.u);
      if (this.vy < 2 && this._subirBaranda(res)) { /* se queda en ella */ } else if (this.y <= g) { this.y = g; this.aire = false; this.vy = 0; res.push({ tipo: 'cae', aire: this.tAire }); }
    } else {
      const g = this.suelo(this.s, this.u), r = RAMPAS.find(q => sAntes <= q.s + q.largo && this.s > q.s + q.largo && Math.abs(this.u - q.u) <= q.ancho / 2 + 0.1);
      if (r) { this.y = yAntes; this.vy = r.imp; this.aire = true; this.tAire = 0; res.push({ tipo: 'rampa' }); }
      // al entrar en una rampa por el lado se sube con suavidad; al salirse de ella, se baja igual
      else { this.y = Math.abs(g - this.y) > 0.25 ? acercar(this.y, g, 16, dt) : g; this.vy = 0; this._subirBaranda(res); }
    }
    this._tocar(res);
    if (!this.llego && this.s >= META) { this.llego = true; res.push({ tipo: 'meta' }); }
  }
  _subirBaranda(res) {
    for (const b of BARANDAS) {
      if (this.s < b.s || this.s > b.s + (this.aire ? b.largo - 3 : 1.2) || Math.abs(this.u - b.u) > 1.3) continue;
      const alto = this.sobreBaranda(b, this.s); if (this.aire && this.y > alto + 0.15) continue;
      this.baranda = b; this.aire = false; this.y = alto; if (!this.usadas.has(b)) { this.usadas.add(b); this.hechos++; } res.push({ tipo: 'baranda' }); return true;
    }
    return false;
  }
  _tocar(res) {
    const g = this.y;
    HUESOS.forEach((h, i) => {
      if (this.cogidos.has(i) || Math.abs(h.s - this.s) > 1.1 || Math.abs(h.u - this.u) > 1.5) return;
      const p = enPista(h.s, h.u), alto = this.altura(p.x, p.z) + h.alt; if (Math.abs(alto - (g + 0.6)) < 1.7) { this.cogidos.add(i); res.push({ tipo: 'hueso', i }); }
    });
    MUNECOS.forEach((m, i) => {
      if (this.rotos.has(i) || Math.abs(m.s - this.s) > 0.9 || Math.abs(m.u - this.u) > 1.1) return;
      const p = enPista(m.s, m.u); if (g - this.altura(p.x, p.z) < 1.5) { this.rotos.add(i); this.frena = 0.5; res.push({ tipo: 'muneco', i }); }
    });
  }
}
