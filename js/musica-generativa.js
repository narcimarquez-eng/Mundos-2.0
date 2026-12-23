// Música que se compone sola mientras se juega (Web Audio, sin archivos ni servicios). Cinco climas: 'calma', 'aventura',
// 'noche', 'combate' y 'jefe', con el mismo motivo melódico en todos para que suenen a la misma historia.
//   const m = new MusicaGenerativa(audioCtx, salida, { eco, volumen, semilla });
//   m.poner('calma');  m.actualizar(); // cada fotograma: programa las notas de los próximos 0,4 s
// componerCompas() es pura (devuelve las notas de un compás) y se prueba en test/musica-generativa.test.js.

export const CLIMAS = {
  calma: { tempo: 74, acordes: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], entrada: 2.5, salida: 1.4 },
  aventura: { tempo: 116, acordes: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], entrada: 1.2, salida: 1.2 },
  noche: { tempo: 58, acordes: [[57, 60, 64], [50, 53, 57], [57, 60, 64], [52, 55, 59]], entrada: 3, salida: 1.6 },
  combate: { tempo: 134, acordes: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]], entrada: 0.25, salida: 0.9 },
  jefe: { tempo: 146, acordes: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]], entrada: 0.15, salida: 0.8 }
};

// Motivo de cuatro compases: [tiempo, duración, grado de la escala menor desde la fundamental del clima]
const MOTIVO = [[[0, 1.5, 4], [1.5, 0.5, 3], [2, 2, 2]], [[0, 1, 2], [1, 1, 3], [2, 2, 0]], [[0, 1.5, 4], [1.5, 0.5, 5], [2, 1, 4], [3, 1, 2]], [[0, 3, 1]]];
const MENOR = [0, 2, 3, 5, 7, 8, 10];
const grado = (base, g) => base + MENOR[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7);

export function azarDe(semilla) { let s = (semilla >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Notas del compás n: [{ t, d (en negras), n (nota MIDI; en la percusión, 0), v (fuerza 0–1), i (instrumento) }]
export function componerCompas(clima, n, azar) {
  const C = CLIMAS[clima], ac = C.acordes[n % 4], vuelta = Math.floor(n / 4), l = [], mel = MOTIVO[n % 4];
  const nota = (t, d, m, v, i) => l.push({ t, d, n: m, v, i });
  if (clima === 'calma') {
    for (const a of ac) nota(0, 4.2, a, 0.3, 'cuerda');
    nota(0, 3.5, ac[0] - 12, 0.5, 'bajo');
    const orden = [0, 1, 2, 3, 2, 1, 2, 1], notas = [...ac, ac[0] + 12];
    // cada tres vueltas el arpa descansa y se oye el paisaje
    if (vuelta % 3 !== 2) orden.forEach((o, k) => { if (k === 0 || azar() < 0.72) nota(k * 0.5, 0.9, notas[o] + 12, 0.32 + azar() * 0.16, 'arpa'); });
    if (vuelta % 3 === 1) for (const [t, d, g] of mel) nota(t, d, grado(69, g), 0.5, 'flauta');
  } else if (clima === 'aventura') { // saltarina y luminosa: bajo a contratiempo, arpa en corcheas y flauta una vuelta sí y otra no
    for (const a of ac) nota(0, 3.9, a, 0.2, 'cuerda');
    for (const [t, d, s] of [[0, 0.9, 0], [1.5, 0.4, 0], [2, 0.9, 7], [3.5, 0.4, 0]]) nota(t, d, ac[0] - 12 + s, 0.42, 'bajo');
    const notas = [ac[0], ac[1], ac[2], ac[0] + 12, ac[2], ac[1], ac[2], ac[0] + 12];
    notas.forEach((m, k) => { if (k % 2 === 0 || azar() < 0.7) nota(k * 0.5, 0.45, m + 12, 0.26 + (k % 4 === 0 ? 0.12 : 0) + azar() * 0.06, 'arpa'); });
    if (vuelta > 0) for (const [t, v] of [[1, 0.26], [3, 0.3]]) nota(t, 0.2, 0, v, 'caja');
    if (vuelta % 4 === 3) for (let k = 0; k < 8; k++) if (k % 2) nota(k * 0.5, 0.15, 0, 0.12, 'caja');
    if (vuelta % 2 === 1) for (const [t, d, g] of mel) nota(t, d * 0.9, grado(69, g + (vuelta % 4 === 3 ? 2 : 0)), 0.4, 'flauta');
    if (n % 8 === 7) nota(3, 1.5, ac[2] + 24, 0.3, 'campana');
  } else if (clima === 'noche') {
    for (const a of ac) nota(0, 4.4, a, 0.24, 'cuerda');
    nota(0, 4, ac[0] - 12, 0.4, 'bajo');
    for (let k = 0; k < 3; k++) if (azar() < 0.4) nota(Math.floor(azar() * 8) * 0.5, 2, ac[Math.floor(azar() * 3)] + 24, 0.2 + azar() * 0.12, 'campana');
    if (vuelta % 4 === 2) for (const [t, d, g] of mel) nota(t, d, grado(69, g), 0.28, 'flauta');
  } else {
    const jefe = clima === 'jefe', bajo = ac[0] - 12;
    const pat = jefe ? [0, 0, 12, 0, 7, 0, 12, 7] : [0, 0, 7, 0, 0, 12, 7, 3];
    pat.forEach((s, k) => nota(k * 0.5, 0.42, bajo + (s === 3 ? ac[1] - ac[0] : s), k % 4 === 0 ? 0.62 : 0.42, 'ostinato'));
    nota(0, 1, 0, 0.9, 'timbal'); nota(2, 1, 0, 0.7, 'timbal');
    if (jefe) { nota(1.5, 1, 0, 0.55, 'timbal'); nota(3.5, 1, 0, 0.6, 'timbal'); }
    for (let k = 0; k < 8; k++) if (k % 4 === 2 || azar() < (jefe ? 0.6 : 0.4)) nota(k * 0.5, 0.2, 0, k % 4 === 2 ? 0.5 : 0.2, 'caja');
    for (const a of ac) nota(0, 3.8, a + 12, jefe ? 0.3 : 0.2, 'cuerda');
    if (vuelta % 2 === 1 || jefe) for (const [t, d, g] of mel) nota(t, d * 0.95, grado(jefe ? 62 : 69, g), 0.42, 'metal');
    if (n % 4 === 3) for (let k = 0; k < 4; k++) nota(3 + k * 0.25, 0.3, 0, 0.35 + k * 0.12, 'timbal');
  }
  return l.sort((a, b) => a.t - b.t);
}

const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export class MusicaGenerativa {
  constructor(ctx, destino, o = {}) {
    this.ctx = ctx; this.eco = o.eco || null; this.azar = azarDe(o.semilla || 7);
    this.salida = ctx.createGain(); this.volumen = o.volumen == null ? 0.5 : o.volumen; this.salida.gain.value = this.volumen;
    this.salida.connect(destino);
    if (this.eco) this.salida.connect(this.eco);
    const n = Math.floor(ctx.sampleRate * 0.4), b = this._ruido = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = this.azar() * 2 - 1;
    this.clima = null; this.bus = null; this._cola = [];
  }

  ponerVolumen(v) { this.volumen = v; this.salida.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2); }

  // Cambia de clima con un fundido; null la apaga
  poner(clima) {
    if (clima === this.clima) return;
    const t = this.ctx.currentTime, viejo = this.bus, dur = this.clima ? CLIMAS[this.clima].salida : 0;
    if (viejo) { viejo.gain.cancelScheduledValues(t); viejo.gain.setTargetAtTime(0, t, dur / 3); setTimeout(() => viejo.disconnect(), dur * 1000 + 1500); }
    this.clima = CLIMAS[clima] ? clima : null; this.bus = null; this._cola = []; this._compas = 0;
    if (!this.clima) return;
    this.bus = this.ctx.createGain(); this.bus.gain.value = 0.0001; this.bus.connect(this.salida);
    this.bus.gain.setTargetAtTime(1, t, CLIMAS[clima].entrada / 2);
    this._t0 = t + 0.08;
  }

  actualizar() {
    if (!this.clima || this.ctx.state !== 'running') return;
    const ahora = this.ctx.currentTime, negra = 60 / CLIMAS[this.clima].tempo, hasta = ahora + 0.4;
    if (this._t0 < ahora - 1) { this._t0 = ahora + 0.05; this._cola = []; } // la pestaña ha estado parada: retoma desde aquí
    for (;;) {
      if (!this._cola.length) {
        if (this._t0 > hasta) return;
        this._cola = componerCompas(this.clima, this._compas++, this.azar).map(x => ({ ...x, a: this._t0 + x.t * negra, s: x.d * negra }));
        this._t0 += 4 * negra;
      }
      if (this._cola[0].a > hasta) return;
      const x = this._cola.shift();
      if (x.a > ahora - 0.05) this._tocar(x);
    }
  }

  _osc(tipo, f, t, fin, dest, desafina) { const o = this.ctx.createOscillator(); o.type = tipo; o.frequency.value = f; if (desafina) o.detune.value = desafina; o.connect(dest); o.start(t); o.stop(fin); return o; }

  _tocar({ a: t0, s, n, v, i }) {
    const c = this.ctx, t = Math.max(t0, c.currentTime), g = c.createGain(), f = hz(n);
    // ataque y caída de cada instrumento, en segundos
    const sobre = (at, caida, pico, sosten) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pico, t + at); if (sosten) g.gain.setValueAtTime(pico * 0.85, t + Math.max(at, s - caida * 0.4)); g.gain.exponentialRampToValueAtTime(0.0001, t + (sosten ? s : at) + caida); return t + (sosten ? s : at) + caida + 0.05; };
    const filtro = (tipo, frec, q) => { const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = frec; if (q) b.Q.value = q; b.connect(g); return b; };
    g.connect(this.bus);
    if (i === 'arpa') { const fin = sobre(0.006, 1.3, v * 0.22); this._osc('triangle', f, t, fin, g); this._osc('sine', f * 2, t, fin, g, 3); }
    else if (i === 'campana') { const fin = sobre(0.01, 2.6, v * 0.16); this._osc('sine', f, t, fin, g); this._osc('sine', f * 2.76, t, fin, g); }
    else if (i === 'flauta') {
      const fin = sobre(0.09, 0.35, v * 0.17, true), o = this._osc('sine', f, t, fin, g), vib = c.createGain(); vib.gain.value = f * 0.006; vib.connect(o.frequency);
      this._osc('sine', 5.2, t + 0.2, fin, vib); this._osc('triangle', f, t, fin, g, 4);
    } else if (i === 'cuerda') { const fin = sobre(Math.min(0.9, s * 0.3), 0.9, v * 0.09, true), lp = filtro('lowpass', 900); this._osc('sawtooth', f, t, fin, lp, -6); this._osc('sawtooth', f, t, fin, lp, 7); }
    else if (i === 'bajo') { const fin = sobre(0.05, 0.6, v * 0.26, true); this._osc('sine', f, t, fin, g); }
    else if (i === 'ostinato') { const fin = sobre(0.012, 0.14, v * 0.2, true), lp = filtro('lowpass', 1100, 1); this._osc('sawtooth', f, t, fin, lp); this._osc('sawtooth', f * 2, t, fin, lp, 5); }
    else if (i === 'metal') { const fin = sobre(0.06, 0.2, v * 0.13, true), lp = filtro('lowpass', 700, 1); lp.frequency.linearRampToValueAtTime(2200, t + 0.14); this._osc('sawtooth', f, t, fin, lp); this._osc('sawtooth', f, t, fin, lp, 9); }
    else if (i === 'timbal') { const fin = sobre(0.004, 0.42, v * 0.6), o = this._osc('sine', 118, t, fin, g); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.22); }
    else if (i === 'caja') { sobre(0.002, 0.11, v * 0.2); const b = c.createBufferSource(); b.buffer = this._ruido; b.connect(filtro('bandpass', 2400, 0.7)); b.start(t, 0, 0.15); }
  }

  detener() { this.poner(null); }
}
