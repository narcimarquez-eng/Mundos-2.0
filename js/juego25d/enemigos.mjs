// Conducta de los enemigos del juego 2.5D (peligros 'patrulla' con props.criatura). Lógica pura, sin Three.js ni DOM: la
// usan el juego (js/juego25d/juego.js) y los tests (test/juego25d-enemigos.test.js).
//
// props.conducta:
//   'patrulla'  va y viene entre a y b (la de siempre)
//   'embiste'   ronda; si ve al jugador a su altura, avisa (0,6 s) y carga hacia él sin salir de su zona; al acabar se queda
//               sin aliento: en ese rato no hace daño y es fácil pisarlo
//   'vuela'     planea entre a y b a la altura `vuelo` sobre el suelo; si el jugador pasa por debajo, avisa y se lanza en
//               picado en una curva que vuelve a subir
// props.vida (1): golpes que aguanta. Entre golpe y golpe retrocede y no se le puede dar.
export const CONDUCTAS = ['patrulla', 'embiste', 'vuela'];
export const TIEMPOS = { alerta: 0.6, embiste: 1.5, cansado: 1.3, golpeado: 0.5, muere: 1.1, picado: 1.5, reposo: 1.4 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export class Enemigo {
  // sueloEn(x): altura del terreno, para los que caminan por cuestas (si no, siempre a la altura p.suelo)
  constructor(el, sueloEn) {
    const p = el.props;
    this.p = p; this.conducta = CONDUCTAS.includes(p.conducta) ? p.conducta : 'patrulla';
    this.a = Math.min(p.a.x, p.b.x); this.b = Math.max(p.a.x, p.b.x);
    this.vel = p.vel || 2.2; this.velCarga = p.velCarga || 9.5; this.vista = p.vista || 11;
    this.ySuelo = p.suelo; this.sueloEn = sueloEn; this.vuelo = p.vuelo || 0;
    this.reiniciar();
  }
  reiniciar() {
    const u = (((this.p.fase || 0) * 2) % 2 + 2) % 2; // la fase reparte por dónde empiezan
    this.x = this.a + (this.b - this.a) * (u <= 1 ? u : 2 - u);
    this.dir = u <= 1 ? 1 : -1;
    this.estado = 'ronda'; this.t = 0; this.reposo = 0; this.vida = Math.max(1, this.p.vida || 1);
    this.fuera = false; this.tVuelo = (this.p.fase || 0) * 6; this.y = this._yRonda(); this.v = 0;
    return this;
  }
  _yRonda() { return this.conducta === 'vuela' ? this.ySuelo + this.vuelo + Math.sin(this.tVuelo * 1.7) * 0.35 : this._piso(); }
  // El terreno bajo sus pies; si se aleja mucho de su altura (una cueva bajo el monte), manda p.suelo
  _piso() { const h = this.sueloEn ? this.sueloEn(this.x) : this.ySuelo; return Math.abs(h - this.ySuelo) < 4 ? h : this.ySuelo; }
  _pasar(estado) { this.estado = estado; this.t = 0; }
  // Centro del cuerpo (como E.estadoPeligro)
  get centro() { return this.y + this.p.alto / 2; }
  get vivo() { return this.estado !== 'muere' && !this.fuera; }
  // ¿Hace daño al tocarlo de lado? Ni sin aliento, ni recién golpeado, ni muriendo
  get peligroso() { return this.vivo && this.estado !== 'cansado' && this.estado !== 'golpeado'; }
  get golpeable() { return this.vivo && this.estado !== 'golpeado'; }

  // Avanza dt segundos. j: { x, y } pies del jugador (null si está muerto). Devuelve los sucesos: 'alerta', 'carga', 'cansado', 'picado'
  avanzar(dt, j) {
    const ev = [];
    if (this.fuera) return ev;
    this.t += dt; this.tVuelo += dt; this.reposo = Math.max(0, this.reposo - dt); this.v = 0;
    switch (this.estado) {
      case 'ronda': {
        this.v = this.vel;
        this.x += this.dir * this.vel * dt;
        if (this.x >= this.b) { this.x = this.b; this.dir = -1; } else if (this.x <= this.a) { this.x = this.a; this.dir = 1; }
        this.y = this._yRonda();
        if (j && this.reposo <= 0 && this._ve(j)) { this.dir = Math.sign(j.x - this.x) || this.dir; this._pasar('alerta'); ev.push('alerta'); }
        break;
      }
      case 'alerta':
        if (j) this.dir = Math.sign(j.x - this.x) || this.dir;
        if (this.t < TIEMPOS.alerta) break;
        if (this.conducta === 'vuela') {
          // el picado baja hasta los pies del jugador (sin tocar el suelo) y sube al otro lado, siempre dentro de su zona
          const xj = j ? j.x : this.x + this.dir * 4;
          this.x0 = this.x; this.y0 = this.y; this.x1 = clamp(xj + (xj - this.x), this.a - 3, this.b + 3);
          this.yMin = Math.max(this.ySuelo + 0.3, Math.min(j ? j.y + 0.5 : this.ySuelo + 0.5, this.y - 1));
          this._pasar('picado'); ev.push('picado');
        } else { this._pasar('embiste'); ev.push('carga'); }
        break;
      case 'embiste': {
        this.v = this.velCarga * Math.min(1, 0.35 + this.t * 2.2);
        this.x += this.dir * this.v * dt;
        const tope = this.x <= this.a || this.x >= this.b;
        this.x = clamp(this.x, this.a, this.b);
        if (tope || this.t > TIEMPOS.embiste) { this._pasar('cansado'); ev.push('cansado'); }
        break;
      }
      case 'picado': {
        const u = Math.min(1, this.t / TIEMPOS.picado);
        this.x = this.x0 + (this.x1 - this.x0) * u; this.v = Math.abs(this.x1 - this.x0) / TIEMPOS.picado;
        const yAlto = this.ySuelo + this.vuelo, y = u < 0.5 ? this.y0 : yAlto;
        this.y = y + (this.yMin - y) * Math.sin(Math.PI * u);
        if (u >= 1) { this.tVuelo = 0; this.y = yAlto; this.reposo = TIEMPOS.reposo; this._pasar('ronda'); this.dir = this.x > (this.a + this.b) / 2 ? -1 : 1; }
        break;
      }
      case 'cansado': if (this.t > TIEMPOS.cansado) { this.reposo = 0.5; this._pasar('ronda'); } break;
      case 'golpeado': {
        this.x = clamp(this.x + this.empuje * 5 * dt * Math.max(0, 1 - this.t / 0.3), this.a, this.b);
        if (this.t > TIEMPOS.golpeado) { this.reposo = 0; this._pasar('alerta'); ev.push('alerta'); }
        break;
      }
      case 'muere':
        if (this.conducta === 'vuela' && this.y > this.ySuelo) this.y = Math.max(this.ySuelo, this.y - (4 + this.t * 16) * dt);
        if (this.t > TIEMPOS.muere) this.fuera = true;
        break;
      default: break;
    }
    if (this.conducta !== 'vuela') this.y = this._piso();
    return ev;
  }
  _ve(j) {
    const dx = Math.abs(j.x - this.x), dy = j.y - (this.conducta === 'vuela' ? this.ySuelo : this.y);
    if (this.conducta === 'embiste') return dx < this.vista && dx > 1.2 && dy > -1.2 && dy < 3.4 && j.x > this.a - 4 && j.x < this.b + 4;
    if (this.conducta === 'vuela') return dx < 7.5 && j.y < this.y + 0.5 && j.y > this.ySuelo - 3;
    return false;
  }
  // Un golpe del jugador desde xj. Devuelve 'muere', 'golpeado' o null (si ahora no se le puede dar)
  golpear(xj) {
    if (!this.golpeable) return null;
    this.vida--; this.empuje = Math.sign(this.x - xj) || 1;
    this._pasar(this.vida > 0 ? 'golpeado' : 'muere');
    return this.estado;
  }
}
