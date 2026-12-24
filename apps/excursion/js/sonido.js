// Ladridos, premios, voz del narrador, música y el río. Todo se sintetiza: no hay archivos.
import { MusicaGenerativa } from '../../../js/musica-generativa.js';
import { SonidoLugares } from '../../../js/sonido-lugares.js';

export class Sonido {
  constructor() { this.on = true; try { this.on = localStorage.getItem('excursion-drako-sonido') !== 'no'; } catch (e) { /* sin guardar */ } }
  // Tras el primer toque: antes, el navegador no deja sonar nada
  arrancar() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.salida = this.ctx.createGain(); this.salida.gain.value = this.on ? 1 : 0; this.salida.connect(this.ctx.destination);
      this.musica = new MusicaGenerativa(this.ctx, this.salida); this.musica.poner(this.clima || 'calma');
      this.lugares = new SonidoLugares(this.ctx, this.salida);
      this.poblar();
    } catch (e) { console.warn('Sin sonido', e); this.ctx = null; }
  }
  // Lo que suena en cada sitio del valle
  poblar() {
    this.lugares.poner({ id: 'salto', tipo: 'cascada', x: 0, z: -58, alcance: 80, volumen: 0.5 });
    for (const [x, z] of [[-2, 0], [-2, 42], [3, 84]]) this.lugares.poner({ id: 'rio' + z, tipo: 'agua', x, z, alcance: 28, volumen: 0.35 });
    this.lugares.poner({ id: 'hoguera', tipo: 'fuego', x: 22, z: 88, alcance: 16, volumen: 0.5 });
  }
  alternar() { this.on = !this.on; if (this.ctx) this.salida.gain.setTargetAtTime(this.on ? 1 : 0, this.ctx.currentTime, 0.05); if (!this.on && window.speechSynthesis) speechSynthesis.cancel(); try { localStorage.setItem('excursion-drako-sonido', this.on ? 'si' : 'no'); } catch (e) { /* sin guardar */ } return this.on; }
  actualizar(oyente) { if (!this.ctx) return; this.musica.actualizar(); this.lugares.actualizar(oyente); }

  _tono(tipo, f0, f1, t, dura, vol, corte) {
    if (!this.ctx) return; const c = this.ctx, a = c.currentTime + t, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = tipo; o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(f1, a + dura); f.type = 'lowpass'; f.frequency.value = corte || 6000;
    g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(vol, a + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, a + dura); o.connect(f).connect(g).connect(this.salida); o.start(a); o.stop(a + dura + 0.02);
  }
  ladrar() { this._tono('sawtooth', 560, 240, 0, 0.15, 0.3, 1600); this._tono('sawtooth', 560, 240, 0.2, 0.15, 0.3, 1600); }
  balar() { for (let i = 0; i < 7; i++) this._tono('sawtooth', 430 + (i % 2) * 45, 400, i * 0.07, 0.08, 0.09, 1500); }
  oler() { for (let i = 0; i < 3; i++) this._tono('triangle', 900, 1500, i * 0.16, 0.09, 0.05); }
  cavar() { for (let i = 0; i < 6; i++) this._tono('square', 130, 70, i * 0.17, 0.09, 0.1, 500); }
  premio() { [523, 659, 784, 1047].forEach((f, i) => this._tono('triangle', f, f, i * 0.1, i === 3 ? 0.5 : 0.16, 0.14)); }
  cohete() { this._tono('sawtooth', 160, 40, 0, 0.5, 0.13, 420); }
  decir(texto) {
    if (!this.on || !window.speechSynthesis) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(texto); u.lang = 'es-ES'; u.rate = 0.95; u.pitch = 1.1; speechSynthesis.speak(u); } catch (e) { /* sin voz */ }
  }
}
