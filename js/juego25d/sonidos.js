// Efectos de sonido sintetizados con Web Audio (sin archivos): salto, moneda, pisotón, golpe, chapuzón, gema, control, meta,
// lava, doble salto, tirolina, pluma, cofre…
import { MusicaGenerativa } from '../musica-generativa.js';

export class Sonidos {
  constructor() { this.ctx = null; this.activo = true; this.volumen = 0.35; this.musica = null; this.conMusica = true; this.clima = null; }

  // El navegador solo deja sonar tras un gesto del usuario
  despertar() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.salida = this.ctx.createGain(); this.salida.gain.value = this.volumen; this.salida.connect(this.ctx.destination);
      // la música (js/musica-generativa.js) va por su propia ganancia: se puede apagar sin quitar los efectos
      this.musica = new MusicaGenerativa(this.ctx, this.ctx.destination, { semilla: (Math.random() * 1e9) | 0, volumen: this._volMusica() });
      if (this.clima) this.musica.poner(this.clima);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  setActivo(v) { this.activo = v; if (this.salida) this.salida.gain.value = v ? this.volumen : 0; if (this.musica) this.musica.ponerVolumen(this._volMusica()); }
  _volMusica() { return this.activo && this.conMusica ? 0.34 : 0; }
  // Clima de la música ('aventura', 'noche', 'jefe', 'calma' o null) y su paso de cada fotograma
  ponerMusica(clima) { if (clima !== this.clima) { this.clima = clima; if (this.musica) this.musica.poner(clima); } if (this.musica) this.musica.actualizar(); }

  // Un tono con barrido de frecuencia y envolvente
  tono(f0, f1, dur, tipo, vol, retardo) {
    if (!this.ctx || !this.activo) return;
    const t0 = this.ctx.currentTime + (retardo || 0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = tipo || 'square';
    o.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.salida);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  ruido(dur, vol, filtro, retardo) {
    if (!this.ctx || !this.activo) return;
    const t0 = this.ctx.currentTime + (retardo || 0), n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = filtro || 1200; g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(this.salida); s.start(t0);
  }

  salto() { this.tono(260, 620, 0.16, 'square', 0.16); }
  // con la racha, la moneda sube de tono por la escala
  moneda(racha) {
    const k = Math.pow(2, [0, 0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][Math.min(12, racha || 0)] / 12);
    this.tono(880 * k, 880 * k, 0.07, 'square', 0.12); this.tono(1175 * k, 1175 * k, 0.2, 'square', 0.12, 0.07);
  }
  impulso() { this.ruido(0.22, 0.24, 5200); this.tono(340, 1250, 0.17, 'sawtooth', 0.08); }
  escudo() { [659, 880, 1319].forEach((f, k) => this.tono(f, f * 1.02, 0.3, 'sine', 0.2, k * 0.07)); }
  escudoRoto() { this.ruido(0.3, 0.28, 5200); this.tono(1500, 300, 0.32, 'triangle', 0.18); }
  alerta() { this.tono(620, 620, 0.06, 'square', 0.12); this.tono(930, 930, 0.12, 'square', 0.12, 0.08); }
  grunido() { this.tono(150, 70, 0.35, 'sawtooth', 0.16); this.ruido(0.3, 0.12, 500); }
  aleteo() { this.ruido(0.2, 0.14, 420); }
  rugido() { this.tono(190, 60, 1.3, 'sawtooth', 0.3); this.tono(133, 48, 1.4, 'square', 0.14, 0.05); this.ruido(1.2, 0.3, 900); }
  escupe() { this.ruido(0.25, 0.2, 2600); this.tono(700, 260, 0.22, 'triangle', 0.16); }
  devuelve() { this.tono(520, 1560, 0.14, 'square', 0.16); this.ruido(0.08, 0.2, 5000); }
  golpeJefe() { this.tono(200, 50, 0.45, 'sine', 0.6); this.tono(900, 180, 0.3, 'sawtooth', 0.16); this.ruido(0.3, 0.35, 1800); }
  estrella(k) { const f = [784, 988, 1319][k % 3]; this.tono(f, f, 0.32, 'triangle', 0.26); this.tono(f * 2, f * 2, 0.4, 'sine', 0.1, 0.05); }
  cohete() { this.ruido(0.5, 0.16, 1500); this.tono(1200, 200, 0.3, 'sine', 0.05); }
  pisoton() { this.tono(420, 90, 0.16, 'triangle', 0.4); this.ruido(0.1, 0.2, 900); }
  rebote() { this.tono(180, 720, 0.25, 'triangle', 0.3); }
  cabezazo() { this.tono(140, 90, 0.1, 'square', 0.2); this.ruido(0.06, 0.15, 600); }
  dano() { this.tono(520, 120, 0.4, 'sawtooth', 0.22); }
  perderMonedas() { for (let k = 0; k < 6; k++) this.tono(1400 - k * 120, 1300 - k * 120, 0.08, 'square', 0.08, k * 0.04); }
  caida() { this.tono(700, 70, 0.7, 'triangle', 0.3); this.ruido(0.5, 0.25, 700, 0.35); }
  ataque() { this.ruido(0.18, 0.18, 2600); this.tono(300, 900, 0.18, 'sawtooth', 0.06); }
  picado() { this.tono(900, 200, 0.22, 'sawtooth', 0.12); }
  golpe() { this.tono(120, 40, 0.35, 'sine', 0.6); this.ruido(0.3, 0.35, 500); }
  chapuzon(f) { const k = f == null ? 1 : f; this.ruido(0.35 + 0.25 * k, 0.32 * k, 900); this.tono(320, 90, 0.25, 'sine', 0.22 * k); }
  brazada() { this.ruido(0.16, 0.12, 1400); this.tono(180, 260, 0.12, 'sine', 0.05); }
  geiser() { this.ruido(0.7, 0.3, 1800); this.tono(200, 500, 0.5, 'sine', 0.15); }
  gema() { [784, 988, 1175, 1568].forEach((f, k) => this.tono(f, f, 0.18, 'triangle', 0.22, k * 0.08)); }
  control() { [523, 659, 784].forEach((f, k) => this.tono(f, f, 0.16, 'square', 0.12, k * 0.09)); }
  vida() { [659, 784, 1319, 1047, 1175, 1568].forEach((f, k) => this.tono(f, f, 0.12, 'square', 0.12, k * 0.08)); }
  meta() { [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, k) => this.tono(f, f, 0.2, 'square', 0.14, k * 0.13)); }
  quemadura() { this.ruido(0.9, 0.35, 2400); this.tono(500, 80, 0.6, 'sawtooth', 0.14); }
  dobleSalto() { this.tono(520, 1180, 0.18, 'triangle', 0.22); this.ruido(0.12, 0.1, 3800); }
  tirolina() { this.tono(1800, 1500, 0.08, 'square', 0.08); this.ruido(1.4, 0.12, 3200, 0.05); this.tono(220, 330, 1.4, 'sawtooth', 0.04, 0.05); }
  soltar() { this.tono(900, 700, 0.07, 'square', 0.07); }
  potenciador() { [523, 784, 1047, 1568].forEach((f, k) => this.tono(f, f * 1.01, 0.14, 'triangle', 0.18, k * 0.06)); }
  cofre() { this.tono(160, 120, 0.25, 'square', 0.12); [659, 831, 988, 1319, 1661].forEach((f, k) => this.tono(f, f, 0.16, 'triangle', 0.16, 0.2 + k * 0.07)); }
  // hielo: la placa cruje (chasquidos agudos), se rompe y cae; el agua helada congela al robot
  cruje() { for (let k = 0; k < 4; k++) { this.ruido(0.04, 0.16, 4200 - k * 500, k * 0.09); this.tono(2400 - k * 300, 1700 - k * 300, 0.05, 'square', 0.04, k * 0.09); } }
  hieloRoto() { this.ruido(0.45, 0.32, 3000); this.tono(1600, 300, 0.3, 'triangle', 0.12); this.tono(140, 60, 0.4, 'sine', 0.3, 0.05); }
  congelado() { this.ruido(0.3, 0.25, 900); this.tono(1900, 2600, 0.6, 'sine', 0.07, 0.1); [1568, 1319, 1047].forEach((f, k) => this.tono(f, f, 0.22, 'triangle', 0.09, 0.25 + k * 0.12)); }
  finPartida() { [392, 370, 349, 330, 262].forEach((f, k) => this.tono(f, f * 0.98, 0.3, 'triangle', 0.25, k * 0.25)); }
}
