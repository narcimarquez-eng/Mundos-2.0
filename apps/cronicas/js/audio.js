// Audio procedural del Modo Aventura (Web Audio API, sin archivos): viento y eco místico, pasos, tajos metálicos,
// lanza arcana, cristales, sellos, jefe y UI. Todo se genera con osciladores, ruido y filtros.

import { MusicaGenerativa } from '../../../js/musica-generativa.js';
import { SonidoLugares } from '../../../js/sonido-lugares.js';

const CLAVE_MUSICA = 'cronicas-umbral-roto.musica', CLAVE_VOCES = 'cronicas-umbral-roto.voces';

export class AudioAventura {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.silencio = false;
    this.conMusica = true;
    try { this.conMusica = localStorage.getItem(CLAVE_MUSICA) !== 'no'; } catch (e) { /* sin almacenamiento */ }
    this.conVoces = true;
    try { this.conVoces = localStorage.getItem(CLAVE_VOCES) !== 'no'; } catch (e) { /* sin almacenamiento */ }
    this._visible = () => { if (this.ctx) document.hidden ? this.ctx.suspend() : this.ctx.resume(); }; // al cambiar de aplicación, callado
    this._ruido = null;
    this._amb = null;
    this._zumbido = null;
  }

  // Debe llamarse desde un gesto del usuario (clic en la pantalla de título)
  iniciar() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.silencio ? 0 : 0.8;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(this.ctx.destination);
    // Reverberación barata: dos retardos realimentados filtrados (eco de valle)
    this.rev = this.ctx.createGain(); this.rev.gain.value = 0.28;
    const d1 = this.ctx.createDelay(1), d2 = this.ctx.createDelay(1), fb = this.ctx.createGain(), lp = this.ctx.createBiquadFilter();
    d1.delayTime.value = 0.13; d2.delayTime.value = 0.29; fb.gain.value = 0.42; lp.type = 'lowpass'; lp.frequency.value = 2400;
    this.rev.connect(d1); d1.connect(d2); d2.connect(lp); lp.connect(fb); fb.connect(d1); lp.connect(this.master);
    this._ruido = this._crearBufferRuido(2);
    this._iniciarAmbiente();
    this.musica = new MusicaGenerativa(this.ctx, this.master, { eco: this.rev, semilla: (Math.random() * 1e9) | 0, volumen: this.conMusica ? 0.55 : 0 });
    this.lugares = new SonidoLugares(this.ctx, this.master, { eco: this.rev }); this.lugares.conVoces = this.conVoces;
    document.addEventListener('visibilitychange', this._visible);
  }

  // Murmullo de quien habla. voz: { tono, garganta, ritmo, temblor }; donde: { x, z, alcance, volumen } o nada (de cerca)
  voz(quien, texto, voz, donde) { return this.lugares ? this.lugares.voz(texto, { quien, volumen: 0.5, ...voz, ...donde }).catch(() => 0) : Promise.resolve(0); }
  callarVoz(quien) { if (this.lugares) this.lugares.callar(quien); }
  alternarVoces() {
    this.conVoces = !this.conVoces;
    try { localStorage.setItem(CLAVE_VOCES, this.conVoces ? 'si' : 'no'); } catch (e) { /* sin almacenamiento */ }
    if (this.lugares) { this.lugares.conVoces = this.conVoces; if (!this.conVoces) for (const q of [...this.lugares.voces.keys()]) this.lugares.callar(q); }
  }

  // 'calma' | 'noche' | 'combate' | 'jefe' | null
  ponerMusica(clima) { if (this.musica) { this.musica.poner(this.conMusica ? clima : null); this.musica.actualizar(); } }

  alternarMusica() {
    this.conMusica = !this.conMusica;
    try { localStorage.setItem(CLAVE_MUSICA, this.conMusica ? 'si' : 'no'); } catch (e) { /* sin almacenamiento */ }
    if (this.musica) this.musica.ponerVolumen(this.conMusica ? 0.55 : 0);
    this._padBase();
  }

  // El acorde fijo de fondo solo suena sin música: chocaría con sus acordes
  _padBase() { if (this._amb) this._amb.pad.gain.setTargetAtTime(this.conMusica ? 0 : 0.035, this.ctx.currentTime, 1); }

  setSilencio(v) {
    this.silencio = !!v;
    if (this.master) this.master.gain.setTargetAtTime(this.silencio ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  detener() {
    if (!this.ctx) return;
    document.removeEventListener('visibilitychange', this._visible);
    if (this.lugares) this.lugares.destruir(); this.lugares = null;
    try { this.ctx.close(); } catch (e) { /* nada */ }
    this.ctx = null; this.master = null; this._amb = null; this._zumbido = null; this.musica = null;
  }

  _crearBufferRuido(seg) {
    const n = Math.floor(this.ctx.sampleRate * seg);
    const b = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  _fuenteRuido(loop) {
    const s = this.ctx.createBufferSource();
    s.buffer = this._ruido; s.loop = !!loop;
    return s;
  }

  _env(g, t, a, peak, d) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  _salida(rev) {
    const g = this.ctx.createGain();
    g.connect(this.master);
    if (rev && this.rev) g.connect(this.rev);
    return g;
  }

  // --- Ambiente: viento filtrado con ráfagas + pad místico grave ---
  _iniciarAmbiente() {
    const c = this.ctx, t = c.currentTime;
    const viento = this._fuenteRuido(true);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.6;
    const g = c.createGain(); g.gain.value = 0.05;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = c.createGain(); lfoG.gain.value = 260;
    lfo.connect(lfoG); lfoG.connect(bp.frequency);
    const lfo2 = c.createOscillator(); lfo2.frequency.value = 0.11;
    const lfo2G = c.createGain(); lfo2G.gain.value = 0.03;
    lfo2.connect(lfo2G); lfo2G.connect(g.gain);
    viento.connect(bp); bp.connect(g); g.connect(this.master);
    viento.start(t); lfo.start(t); lfo2.start(t);

    // Pad: acorde menor (La) con osciladores ligeramente desafinados y filtro lento
    const pad = c.createGain(); pad.gain.value = 0.0;
    pad.gain.setTargetAtTime(this.conMusica ? 0 : 0.035, t, 3);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const plfo = c.createOscillator(); plfo.frequency.value = 0.05; const plfoG = c.createGain(); plfoG.gain.value = 300;
    plfo.connect(plfoG); plfoG.connect(lp.frequency); plfo.start(t);
    for (const f of [110, 130.81, 164.81, 220.5]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 1.004;
      o.connect(lp); o2.connect(lp); o.start(t); o2.start(t);
    }
    lp.connect(pad); pad.connect(this.master); pad.connect(this.rev);
    this._amb = { viento: g, pad };

    // Zumbido de cristales (volumen según la distancia al cristal más cercano)
    const z = c.createGain(); z.gain.value = 0;
    for (const f of [523.25, 659.25, 784]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const tr = c.createOscillator(); tr.frequency.value = 4 + f / 400; const trG = c.createGain(); trG.gain.value = f * 0.004;
      tr.connect(trG); trG.connect(o.frequency); tr.start(t);
      o.connect(z); o.start(t);
    }
    z.connect(this.master); z.connect(this.rev);
    this._zumbido = z;
  }

  setAmbiente(opts) {
    if (!this.ctx || !this._amb) return;
    const t = this.ctx.currentTime;
    if (opts.viento != null) this._amb.viento.gain.setTargetAtTime(0.02 + opts.viento * 0.09, t, 0.8);
    if (opts.tension != null && !this.conMusica) this._amb.pad.gain.setTargetAtTime(0.03 + opts.tension * 0.05, t, 1.5);
    if (opts.cristal != null && this._zumbido) this._zumbido.gain.setTargetAtTime(Math.min(0.05, opts.cristal * 0.05), t, 0.3);
  }

  // --- Efectos ---
  paso(superficie) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = this._fuenteRuido(false);
    const f = c.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.value = superficie === 'piedra' ? 1400 + Math.random() * 400 : 700 + Math.random() * 300; f.Q.value = 1.2;
    const g = this._salida(false);
    this._env(g, t, 0.005, superficie === 'agua' ? 0.12 : 0.09, 0.09);
    s.connect(f); f.connect(g); s.start(t, Math.random() * 1.5, 0.15);
  }

  tajo(paso, sobrecarga) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = this._fuenteRuido(false);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.2;
    f.frequency.setValueAtTime(900 + paso * 200, t);
    f.frequency.exponentialRampToValueAtTime(3800 + paso * 600, t + 0.16);
    const g = this._salida(true);
    this._env(g, t, 0.02, 0.22 + paso * 0.04, 0.16);
    s.connect(f); f.connect(g); s.start(t, Math.random(), 0.3);
    if (sobrecarga) {
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.2);
      const g2 = this._salida(true); this._env(g2, t, 0.01, 0.06, 0.25);
      o.connect(g2); o.start(t); o.stop(t + 0.3);
    }
  }

  impactoMetal(fuerte) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const g = this._salida(true);
    this._env(g, t, 0.002, fuerte ? 0.3 : 0.18, fuerte ? 0.5 : 0.3);
    for (const [f, tipo] of [[523, 'square'], [1187, 'triangle'], [2213, 'sine'], [3311, 'sine']]) {
      const o = c.createOscillator(); o.type = tipo; o.frequency.value = f * (0.96 + Math.random() * 0.08);
      const og = c.createGain(); og.gain.value = tipo === 'square' ? 0.12 : 0.3;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + 0.6);
    }
    const s = this._fuenteRuido(false); const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
    const gs = this._salida(false); this._env(gs, t, 0.001, 0.2, 0.06); s.connect(hp); hp.connect(gs); s.start(t, Math.random(), 0.1);
  }

  impactoCarne() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.18);
    const g = this._salida(false); this._env(g, t, 0.003, 0.35, 0.2);
    o.connect(g); o.start(t); o.stop(t + 0.25);
  }

  lanza() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(380, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.22);
    const o2 = c.createOscillator(); o2.type = 'triangle';
    o2.frequency.setValueAtTime(760, t); o2.frequency.exponentialRampToValueAtTime(2900, t + 0.22);
    const g = this._salida(true); this._env(g, t, 0.01, 0.16, 0.35);
    o.connect(g); o2.connect(g); o.start(t); o2.start(t); o.stop(t + 0.4); o2.stop(t + 0.4);
  }

  // Arco que se tensa (crujido grave que sube) y cuerda que suelta la flecha
  tensar() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = this._fuenteRuido(false), f = c.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = 9; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(720, t + 0.9);
    const g = this._salida(false); this._env(g, t, 0.35, 0.2, 0.6);
    s.connect(f); f.connect(g); s.start(t, Math.random(), 1.1);
  }

  flecha() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(95, t + 0.16);
    const g = this._salida(false); this._env(g, t, 0.003, 0.3, 0.16); o.connect(g); o.start(t); o.stop(t + 0.25);
    const s = this._fuenteRuido(false), f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.5;
    f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.3);
    const gs = this._salida(true); this._env(gs, t, 0.01, 0.2, 0.28); s.connect(f); f.connect(gs); s.start(t, Math.random(), 0.4);
  }

  esquiva() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = this._fuenteRuido(false);
    const f = c.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(400, t + 0.25);
    const g = this._salida(false); this._env(g, t, 0.015, 0.18, 0.22);
    s.connect(f); f.connect(g); s.start(t, Math.random(), 0.3);
  }

  sobrecarga() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    for (const [f, d] of [[110, 0], [164.8, 0.04], [220, 0.08], [329.6, 0.12], [440, 0.16]]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.setValueAtTime(300, t + d); lp.frequency.exponentialRampToValueAtTime(4200, t + d + 0.6);
      const g = this._salida(true); this._env(g, t + d, 0.05, 0.07, 1.2);
      o.connect(lp); lp.connect(g); o.start(t + d); o.stop(t + d + 1.4);
    }
  }

  // Descarga de la Runa de Trueno: chasquido agudo y cola grave
  rayo() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    for (const [tipo, f, v, d] of [['highpass', 2600, 0.24, 0.12], ['lowpass', 420, 0.4, 0.55]]) { const s = this._fuenteRuido(false), b = c.createBiquadFilter(), g = this._salida(true); b.type = tipo; b.frequency.value = f; this._env(g, t, 0.003, v, d); s.connect(b); b.connect(g); s.start(t, 0, d + 0.1); }
  }

  onda() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.6);
    const g = this._salida(true); this._env(g, t, 0.005, 0.5, 0.6);
    o.connect(g); o.start(t); o.stop(t + 0.7);
    const s = this._fuenteRuido(false); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
    const gs = this._salida(true); this._env(gs, t, 0.005, 0.3, 0.5); s.connect(lp); lp.connect(gs); s.start(t, 0, 0.6);
  }

  // Una frase de flauta de caña, con su soplo
  flauta(fuerza = 0.3) {
    if (!this.ctx) return;
    const c = this.ctx, F = [[0, 2, 3, 7, 5, 3], [7, 8, 7, 3, 2, 0], [3, 5, 7, 10, 8, 7], [0, 3, 2, -2, 0]][Math.floor(Math.random() * 4)]; let t = c.currentTime + 0.02;
    F.forEach((s, i) => {
      const d = i === F.length - 1 ? 1.25 : [0.24, 0.36, 0.5][Math.floor(Math.random() * 3)], f = 440 * 2 ** (s / 12), o = c.createOscillator(), o2 = c.createOscillator(), vi = c.createOscillator(), vg = c.createGain(), g2 = c.createGain(), g = this._salida(true);
      o.type = 'triangle'; o2.type = 'sine'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); o2.frequency.value = f * 2; g2.gain.value = 0.18; vi.frequency.value = 5.2; vg.gain.value = f * 0.007; vi.connect(vg); vg.connect(o.frequency);
      this._env(g, t, 0.05, fuerza * 0.5, d * 1.05); o.connect(g); o2.connect(g2); g2.connect(g);
      const r = this._fuenteRuido(false), b = c.createBiquadFilter(), gr = this._salida(true); b.type = 'bandpass'; b.frequency.value = f * 2.5; b.Q.value = 2.5; this._env(gr, t, 0.03, fuerza * 0.11, d * 0.7); r.connect(b); b.connect(gr); r.start(t, Math.random(), d);
      for (const q of [o, o2, vi]) { q.start(t); q.stop(t + d * 1.1 + 0.1); } t += d * 0.94;
    });
  }
  // Campana de bronce. tono: 1, la grande
  campanada(tono = 1) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    for (const [r, v, s] of [[0.5, 0.2, 3.4], [1, 0.26, 2.6], [1.19, 0.16, 1.8], [2, 0.18, 1.3], [2.51, 0.08, 0.7], [3.01, 0.07, 0.5]]) { const o = c.createOscillator(), g = this._salida(true); o.frequency.value = 330 * tono * r; this._env(g, t, 0.004, v, s); o.connect(g); o.start(t); o.stop(t + s + 0.1); }
  }

  cristal(nota) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const base = [659.25, 783.99, 987.77, 1318.5][nota % 4];
    for (const m of [1, 2.01, 3.02]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = base * m;
      const g = this._salida(true); this._env(g, t, 0.004, 0.16 / m, 1.6 / m);
      o.connect(g); o.start(t); o.stop(t + 1.8);
    }
  }

  error() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    for (const f of [196, 185]) {
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      const g = this._salida(false); this._env(g, t, 0.01, 0.07, 0.4);
      o.connect(lp); lp.connect(g); o.start(t); o.stop(t + 0.45);
    }
  }

  fuego() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = this._fuenteRuido(false); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.5;
    const g = this._salida(true); this._env(g, t, 0.05, 0.25, 1.2);
    s.connect(bp); bp.connect(g); s.start(t, 0, 1.3);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.4);
    const go = this._salida(false); this._env(go, t, 0.02, 0.2, 0.5); o.connect(go); o.start(t); o.stop(t + 0.6);
  }

  // Acorde épico grave al activar un sello
  sello() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const acordes = [[55, 82.4, 110, 164.8, 220], [65.4, 98, 130.8, 196, 261.6], [73.4, 110, 146.8, 220, 293.7]];
    acordes.forEach((ac, k) => {
      const t0 = t + k * 1.1;
      for (const f of ac) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass';
        lp.frequency.setValueAtTime(250, t0); lp.frequency.exponentialRampToValueAtTime(2600, t0 + 0.9);
        const g = this._salida(true); this._env(g, t0, 0.25, 0.045, k === 2 ? 3.2 : 1.2);
        o.connect(lp); lp.connect(g); o.start(t0); o.stop(t0 + 4);
      }
      // timbal
      const tb = c.createOscillator(); tb.type = 'sine';
      tb.frequency.setValueAtTime(110, t0); tb.frequency.exponentialRampToValueAtTime(42, t0 + 0.5);
      const gt = this._salida(true); this._env(gt, t0, 0.004, 0.5, 0.7); tb.connect(gt); tb.start(t0); tb.stop(t0 + 0.8);
    });
  }

  rugido() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(48, t + 1.8);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    const g = this._salida(true); this._env(g, t, 0.2, 0.35, 1.8);
    o.connect(lp); lp.connect(g); o.start(t); o.stop(t + 2.1);
    const s = this._fuenteRuido(false); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 0.8;
    const gs = this._salida(true); this._env(gs, t, 0.15, 0.3, 1.8); s.connect(bp); bp.connect(gs); s.start(t, 0, 2);
  }

  // gruñido corto de la Bestia Acorazada al morder
  grunido() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.45);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const g = this._salida(true); this._env(g, t, 0.03, 0.22, 0.45);
    o.connect(lp); lp.connect(g); o.start(t); o.stop(t + 0.6);
    const s = this._fuenteRuido(false); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 1.2;
    const gs = this._salida(true); this._env(gs, t, 0.02, 0.18, 0.4); s.connect(bp); bp.connect(gs); s.start(t, Math.random(), 0.5);
  }

  // Aullido lejano de la manada
  aullido() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = this._salida(true); o.type = 'triangle';
    o.frequency.setValueAtTime(290, t); o.frequency.linearRampToValueAtTime(520, t + 0.45); o.frequency.setValueAtTime(520, t + 0.9); o.frequency.linearRampToValueAtTime(330, t + 1.7);
    this._env(g, t, 0.25, 0.13, 1.4); o.connect(g); o.start(t); o.stop(t + 1.75);
  }

  // Bramido del ciervo espectral
  // Ladridos seguidos: un golpe de voz grave que sube y cae, con su aire
  ladrido(n = 2) {
    if (!this.ctx) return;
    const c = this.ctx;
    for (let i = 0; i < n; i++) {
      const t = c.currentTime + i * 0.36 + (i > 1 ? 0.35 : 0) + Math.random() * 0.03, k = 0.94 + Math.random() * 0.12, o = c.createOscillator(), f = c.createBiquadFilter(), g = this._salida(true); o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 1.1;
      o.frequency.setValueAtTime(300 * k, t); o.frequency.linearRampToValueAtTime(560 * k, t + 0.045); o.frequency.exponentialRampToValueAtTime(230 * k, t + 0.16); f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1500, t + 0.05); f.frequency.linearRampToValueAtTime(600, t + 0.17);
      this._env(g, t, 0.012, 0.34, 0.15); o.connect(f); f.connect(g); o.start(t); o.stop(t + 0.2);
      const s = this._fuenteRuido(false), b = c.createBiquadFilter(), gs = this._salida(true); b.type = 'bandpass'; b.frequency.value = 1300; b.Q.value = 0.8; this._env(gs, t, 0.008, 0.1, 0.09); s.connect(b); b.connect(gs); s.start(t, Math.random(), 0.13);
    }
  }

  balido(vol = 1) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, k = 0.9 + Math.random() * 0.25, o = c.createOscillator(), tr = c.createOscillator(), am = c.createGain(), pr = c.createGain(), f = c.createBiquadFilter(), g = this._salida(true); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 1.4;
    o.frequency.setValueAtTime(390 * k, t); o.frequency.linearRampToValueAtTime(430 * k, t + 0.12); o.frequency.linearRampToValueAtTime(345 * k, t + 0.75); tr.frequency.value = 9.5; pr.gain.value = 0.45; am.gain.value = 0.6; tr.connect(pr); pr.connect(am.gain);
    this._env(g, t, 0.05, 0.2 * vol, 0.7); o.connect(f); f.connect(am); am.connect(g); o.start(t); tr.start(t); o.stop(t + 0.82); tr.stop(t + 0.82);
  }

  bramido() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, g = this._salida(true), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1500, t + 0.5); lp.frequency.linearRampToValueAtTime(420, t + 1.5);
    this._env(g, t, 0.12, 0.17, 1.4); lp.connect(g);
    for (const k of [1, 1.504, 2.01]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(105 * k, t); o.frequency.linearRampToValueAtTime(172 * k, t + 0.45); o.frequency.linearRampToValueAtTime(92 * k, t + 1.5); o.connect(lp); o.start(t); o.stop(t + 1.6); }
  }

  silbido() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    for (const [d, a, b] of [[0, 1500, 2300], [0.2, 1900, 1500]]) { const o = c.createOscillator(), g = this._salida(true); o.frequency.setValueAtTime(a, t + d); o.frequency.exponentialRampToValueAtTime(b, t + d + 0.16); this._env(g, t + d, 0.02, 0.12, 0.2); o.connect(g); o.start(t + d); o.stop(t + d + 0.3); }
  }

  relincho() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), tr = c.createOscillator(), k = c.createGain(), g = this._salida(true), lp = c.createBiquadFilter(); o.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 1800;
    o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(980, t + 0.15); o.frequency.exponentialRampToValueAtTime(330, t + 0.8); tr.frequency.value = 17; k.gain.value = 70; tr.connect(k); k.connect(o.frequency);
    this._env(g, t, 0.05, 0.09, 0.75); o.connect(lp); lp.connect(g); o.start(t); tr.start(t); o.stop(t + 0.85); tr.stop(t + 0.85);
  }

  carga() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.8);
    const g = this._salida(false); this._env(g, t, 0.3, 0.06, 0.5);
    o.connect(g); o.start(t); o.stop(t + 0.9);
  }

  ui() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 880;
    const g = this._salida(false); this._env(g, t, 0.005, 0.06, 0.12);
    o.connect(g); o.start(t); o.stop(t + 0.15);
  }

  victoria() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const notas = [261.6, 329.6, 392, 523.3, 659.3, 784, 1046.5];
    notas.forEach((f, i) => {
      const t0 = t + i * 0.18;
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const g = this._salida(true); this._env(g, t0, 0.02, 0.09, 2.5);
      o.connect(g); o.start(t0); o.stop(t0 + 2.7);
    });
    this.sello();
  }
}
