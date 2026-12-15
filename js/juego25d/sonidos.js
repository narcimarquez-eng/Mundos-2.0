// Efectos de sonido sintetizados con Web Audio (sin archivos): salto, moneda, pisotón, golpe, chapuzón, gema, control, meta,
// lava, doble salto, tirolina, pluma, cofre…
export class Sonidos {
  constructor() { this.ctx = null; this.activo = true; this.volumen = 0.35; }

  // El navegador solo deja sonar tras un gesto del usuario
  despertar() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.salida = this.ctx.createGain(); this.salida.gain.value = this.volumen; this.salida.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  setActivo(v) { this.activo = v; if (this.salida) this.salida.gain.value = v ? this.volumen : 0; }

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
  moneda() { this.tono(988, 988, 0.07, 'square', 0.13); this.tono(1319, 1319, 0.22, 'square', 0.13, 0.07); }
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
