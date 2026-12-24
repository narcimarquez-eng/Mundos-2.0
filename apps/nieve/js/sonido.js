// El sonido de la excursión, con el roce de la tabla en la nieve y los golpes de los trucos.
import { Sonido } from '../../excursion/js/sonido.js';
import { META, enPista } from './pista.js';

export class SonidoNieve extends Sonido {
  constructor() { super(); this.clima = 'aventura'; }
  poblar() {
    const p = enPista(META + 24, 13); this.lugares.poner({ id: 'hoguera', tipo: 'fuego', x: p.x, z: p.z, alcance: 18, volumen: 0.5 });
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const r = c.createBufferSource(); r.buffer = b; r.loop = true; this.filtro = c.createBiquadFilter(); this.filtro.type = 'bandpass'; this.filtro.Q.value = 0.6; this.roce = c.createGain(); this.roce.gain.value = 0;
    r.connect(this.filtro).connect(this.roce).connect(this.salida); r.start();
  }
  deslizar(vel, aire, baranda) {
    if (!this.roce) return; const t = this.ctx.currentTime;
    this.roce.gain.setTargetAtTime(aire ? 0.012 : Math.min(1, vel / 14) * 0.07, t, 0.06); this.filtro.frequency.setTargetAtTime(baranda ? 3200 : 500 + vel * 45, t, 0.05);
  }
  salto() { this._tono('sine', 260, 620, 0, 0.2, 0.14); }
  caer() { this._tono('sine', 130, 50, 0, 0.16, 0.3, 400); }
  hueso(n) { const f = 660 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12); this._tono('triangle', f, f, 0, 0.14, 0.13); this._tono('triangle', f * 1.5, f * 1.5, 0.07, 0.2, 0.1); }
  puf() { this._tono('triangle', 300, 70, 0, 0.25, 0.25, 900); }
  truco() { this._tono('triangle', 500, 1200, 0, 0.3, 0.1); }
}
