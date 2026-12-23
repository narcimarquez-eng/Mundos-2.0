// La dragona de hielo que guarda la puerta del nivel 4: lógica pura (sin Three.js ni DOM), probada en
// test/juego25d-jefe.test.js. El juego la dibuja con js/criaturas.js.
//
// Ciclo: vuela y escupe bolas de hielo → avisa y cruza la arena a ras de suelo → se posa, cansada (ahí se le pega) → otra vez,
// algo más deprisa. Una bola devuelta con el giro o el impulso alado la derriba antes de tiempo.
export const JEFE = {
  vida: 3, alto: 2.6, radio: 1.5, altoVuelo: 5,
  tDespierta: 1.7, tEntreBolas: 1.05, tAviso: 1.0, vPasada: 15, tPosada: 3.4, tDerribada: 4.2, tGolpeada: 1.1, tMuere: 2.6,
  bolas: [3, 4, 5], gBola: 11, rBola: 0.42, vDevuelta: 24
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hacia = (v, obj, paso) => v < obj ? Math.min(obj, v + paso) : Math.max(obj, v - paso);

export class Jefe {
  // arena: { x0, x1, y (suelo), xEspera }
  constructor(arena, ajustes) { this.arena = arena; this.J = Object.assign({}, JEFE, ajustes || {}); this.reiniciar(); }
  reiniciar() {
    const A = this.arena;
    this.x = A.xEspera == null ? A.x1 - 6 : A.xEspera; this.y = A.y; this.dir = -1;
    this.vida = this.J.vida; this.estado = 'duerme'; this.t = 0; this.fase = 0; this.bolas = []; this.quedan = 0; this.tBola = 0; this.id = 0;
    return this;
  }
  _pasar(e) { this.estado = e; this.t = 0; }
  get activa() { return this.estado !== 'duerme' && this.estado !== 'vencida'; }
  get enSuelo() { return this.estado === 'posada'; }
  // Se la puede golpear posada, o pisándola desde arriba cuando pasa rasante
  golpeable(desdeArriba) { return this.estado === 'posada' || (this.estado === 'pasada' && !!desdeArriba); }
  get peligrosa() { return this.estado === 'pasada'; }
  get velocidad() { return 1 + this.fase * 0.14; }

  despertar() { if (this.estado === 'duerme') { this._pasar('despierta'); return true; } return false; }

  // Avanza dt. j: { x, y } pies del jugador (o null). Sucesos: { tipo: 'vuela' | 'escupe' | 'aviso' | 'pasada' | 'posa' | 'rompe' | 'derribada' | 'vencida', x, y }
  avanzar(dt, j) {
    const ev = [], K = this.J, A = this.arena, xj = j ? j.x : (A.x0 + A.x1) / 2;
    this.t += dt;
    const yVuelo = A.y + K.altoVuelo + Math.sin(this.t * 2.1) * 0.35;
    switch (this.estado) {
      case 'despierta':
        this.dir = Math.sign(xj - this.x) || -1;
        if (this.t > K.tDespierta * 0.5) this.y = hacia(this.y, A.y + K.altoVuelo, 9 * dt);
        if (this.t >= K.tDespierta) this._empezarVuelo(ev);
        break;
      case 'vuelo': {
        // se queda al otro lado del jugador, sin salirse de la arena
        const lado = xj < (A.x0 + A.x1) / 2 ? A.x1 - 4 : A.x0 + 4;
        this.x = hacia(this.x, lado, 9 * this.velocidad * dt); this.y = hacia(this.y, yVuelo, 9 * dt);
        this.dir = Math.sign(xj - this.x) || this.dir;
        this.tBola -= dt * this.velocidad;
        if (this.tBola <= 0 && this.quedan > 0) { this.quedan--; this.tBola = K.tEntreBolas; this._escupir(xj, j ? j.y : A.y, ev); }
        else if (this.tBola <= 0) { this.ladoPasada = Math.abs(this.x - A.x0) < Math.abs(this.x - A.x1) ? -1 : 1; this._pasar('aviso'); ev.push({ tipo: 'aviso', x: this.x, y: this.y }); }
        break;
      }
      case 'aviso': { // baja a un lado y toma carrerilla: hay un segundo para prepararse
        const xl = this.ladoPasada < 0 ? A.x0 + 1.8 : A.x1 - 1.8;
        this.x = hacia(this.x, xl, 12 * dt); this.y = hacia(this.y, A.y + 0.45, 11 * dt); this.dir = -this.ladoPasada;
        if (this.t >= K.tAviso && this.y <= A.y + 0.5) { this._pasar('pasada'); ev.push({ tipo: 'pasada', x: this.x, y: this.y }); }
        break;
      }
      case 'pasada': {
        this.x += this.dir * K.vPasada * this.velocidad * dt; this.y = A.y + 0.45;
        const fin = this.dir > 0 ? this.x >= A.x1 - 5 : this.x <= A.x0 + 5;
        if (fin) this._posar(K.tPosada, ev);
        break;
      }
      case 'posada':
        this.y = hacia(this.y, A.y, 16 * dt);
        if (this.t >= this.tSuelo) this._empezarVuelo(ev);
        break;
      case 'golpeada':
        this.y = hacia(this.y, A.y + K.altoVuelo * (this.t > 0.5 ? 1 : 0), 12 * dt);
        if (this.t >= K.tGolpeada) this._empezarVuelo(ev);
        break;
      case 'muere':
        this.y = hacia(this.y, A.y, 12 * dt);
        if (this.t >= K.tMuere) { this._pasar('vencida'); ev.push({ tipo: 'vencida', x: this.x, y: this.y }); }
        break;
      default: break;
    }
    this._moverBolas(dt, ev);
    return ev;
  }
  _empezarVuelo(ev) { this._pasar('vuelo'); this.quedan = this.J.bolas[Math.min(this.fase, this.J.bolas.length - 1)]; this.tBola = 0.9; ev.push({ tipo: 'vuela', x: this.x, y: this.y }); }
  _posar(seg, ev, tipo) { this._pasar('posada'); this.tSuelo = seg; ev.push({ tipo: tipo || 'posa', x: this.x, y: this.y }); }
  // Una bola en parábola que cae donde está el jugador
  _escupir(xj, yj, ev) {
    const K = this.J, x = this.x + this.dir * 1.8, y = this.y + 1.6, T = 1.15 / Math.sqrt(this.velocidad), y1 = yj + 0.8;
    this.bolas.push({ id: ++this.id, x, y, vx: clamp((xj - x) / T, -26, 26), vy: (y1 - y) / T + 0.5 * K.gBola * T, t: 0, devuelta: false });
    ev.push({ tipo: 'escupe', x, y });
  }
  _moverBolas(dt, ev) {
    const K = this.J, A = this.arena;
    for (const b of this.bolas) {
      b.t += dt;
      if (b.devuelta) { // vuelve derecha a la dragona
        const dx = this.x - b.x, dy = this.y + 1.4 - b.y, d = Math.hypot(dx, dy) || 1;
        b.x += dx / d * K.vDevuelta * dt; b.y += dy / d * K.vDevuelta * dt;
        if (d < K.radio + 0.3) {
          b.rota = true; ev.push({ tipo: 'rompe', x: b.x, y: b.y });
          if (this.estado === 'vuelo' || this.estado === 'aviso' || this.estado === 'pasada') this._posar(K.tDerribada, ev, 'derribada');
        }
      } else {
        b.vy -= K.gBola * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y < A.y + K.rBola) { b.rota = true; ev.push({ tipo: 'rompe', x: b.x, y: A.y }); }
      }
      if (b.t > 6) b.rota = true;
    }
    if (this.bolas.some(b => b.rota)) this.bolas = this.bolas.filter(b => !b.rota);
  }
  devolver(b) { if (b.devuelta) return false; b.devuelta = true; b.t = 0; return true; }

  // Un golpe del jugador. Devuelve 'golpeada', 'muere' o null si no se le puede dar
  golpear(desdeArriba) {
    if (!this.golpeable(desdeArriba)) return null;
    this.vida--; this.fase++; this.bolas = [];
    this._pasar(this.vida > 0 ? 'golpeada' : 'muere');
    return this.estado;
  }
}
