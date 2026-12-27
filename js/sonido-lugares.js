// Sonidos con sitio en el mapa: una fuente, una hoguera, el gentío de un mercado, un martillo, una voz. Se oyen más o menos según
// la distancia y por el lado en que están. Todo se sintetiza en marcha (js/sonidos-sintesis.js, en un worker): sin archivos.
//
//   import { SonidoLugares } from '<ruta-del-motor>/js/sonido-lugares.js';
//   const son = new SonidoLugares(audioCtx, salida, { eco });
//   son.poner({ id: 'fuente', tipo: 'agua', x: 0, z: 150, alcance: 30, volumen: 0.5 });   // 'agua' | 'cascada' | 'fuego' | 'gentio' | 'grillos' | 'pajaros'
//   son.nivel('fuente', 0.5);                       // 0–1, cambia poco a poco (p. ej. el mercado, de noche, 0)
//   son.sonar('martillo', { x, z, alcance: 60, volumen: 0.5, tono: 1 });                    // 'martillo' | 'campana'
//   son.voz('Hola, forastero.', { quien: 'ana', x, z, tono: 200, garganta: 1.15 });         // murmullo; otra de `quien` la corta
//   son.mover('ana', x, z);  son.callar('ana');
//   son.actualizar({ x, z, rumbo });                 // cada fotograma; rumbo: hacia dónde mira la cámara (rad, 0 = +z)
//   son.silenciar();  son.destruir();
// Sin x ni z suena igual en todas partes. Un bucle solo gasta cuando se está dentro de su alcance.
import { SR, sintetizar, sintetizarVoz } from './sonidos-sintesis.js';

const CADA = 0.08, MAX_VOCES = 4;

// Fuerza (0–1), lado (-1 izquierda … 1 derecha) y brillo (Hz: de lejos se pierden los agudos) de un sonido
export function comoSeOye(oyente, x, z, alcance) {
  if (x == null) return { fuerza: 1, lado: 0, brillo: 12000 };
  const dx = x - oyente.x, dz = z - oyente.z, d = Math.hypot(dx, dz), u = Math.min(1, d / alcance);
  const fx = Math.sin(oyente.rumbo || 0), fz = Math.cos(oyente.rumbo || 0); // la derecha de quien mira a (fx, fz) es (-fz, fx)
  return { fuerza: (1 - u) ** 2, lado: d < 0.01 ? 0 : (dx * -fz + dz * fx) / d * Math.min(1, d / 5) * 0.8, brillo: 12000 * (1 - u) ** 2 + 700 };
}

export class SonidoLugares {
  constructor(ctx, salida, { eco = null, volumen = 1 } = {}) {
    this.ctx = ctx; this.eco = eco; this.oyente = { x: 0, z: 0, rumbo: 0 }; this.conVoces = true;
    this.master = ctx.createGain(); this.master.gain.value = volumen; this.master.connect(salida);
    this.lista = new Map(); this.vivos = new Set(); this.voces = new Map(); this._buf = new Map(); this._t = -1; this._id = 0; this._espera = new Map();
    try {
      this.worker = new Worker(new URL('./sonidos-worker.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = e => { const f = this._espera.get(e.data.id); this._espera.delete(e.data.id); if (f) f(e.data.d || null); };
      this.worker.onerror = () => this._sinWorker();
    } catch (e) { this.worker = null; }
  }

  // Si el worker no arranca, se calcula aquí
  _sinWorker() { if (this.worker) this.worker.terminate(); this.worker = null; for (const f of this._espera.values()) f(undefined); this._espera.clear(); }

  async _calcular(tipo, texto, opciones) {
    let d;
    if (this.worker) d = await new Promise(ok => { const id = ++this._id; this._espera.set(id, ok); this.worker.postMessage({ id, tipo, texto, opciones }); });
    if (this.muerto || d === null) return null;
    if (!d) d = tipo === 'voz' ? sintetizarVoz(texto, opciones) : sintetizar(tipo, opciones);
    const b = this.ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0);
    return b;
  }
  // Los bucles y golpes se guardan; las voces, no
  _sonido(tipo) { if (!this._buf.has(tipo)) this._buf.set(tipo, this._calcular(tipo, null, { sr: SR })); return this._buf.get(tipo); }

  // Calcula ya lo que hará falta, para que no llegue tarde
  preparar(tipos) { return Promise.all(tipos.map(t => this._sonido(t))); }

  poner(o) { const s = Object.assign({ alcance: 30, volumen: 0.5, k: 1 }, o); this.quitar(o.id); this.lista.set(o.id, s); return s; }
  quitar(id) { const s = this.lista.get(id); if (!s) return; this.lista.delete(id); if (s.nodo) this._parar(s.nodo); s.fuera = true; }
  nivel(id, k) { const s = this.lista.get(id); if (s) s.k = k; }

  _montar(buffer, o, bucle) {
    const c = this.ctx, f = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null;
    f.buffer = buffer; f.loop = bucle; lp.type = 'lowpass'; g.gain.value = 0; f.connect(lp); lp.connect(g);
    const fin = pan ? (g.connect(pan), pan) : g; fin.connect(this.master);
    const n = { f, lp, g, pan, fin, o }; let ge = null;
    if (o.eco && this.eco) { ge = c.createGain(); ge.gain.value = o.eco; fin.connect(ge); ge.connect(this.eco); }
    f.onended = () => { this.vivos.delete(n); fin.disconnect(); if (ge) ge.disconnect(); if (o.quien && this.voces.get(o.quien) === n) this.voces.delete(o.quien); };
    this.vivos.add(n); this._ajustar(n, bucle ? 0.5 : 0);
    return n;
  }
  _ajustar(n, tau) {
    const q = comoSeOye(this.oyente, n.o.x, n.o.z, n.o.alcance), t = this.ctx.currentTime, v = q.fuerza * n.o.volumen * (n.o.k == null ? 1 : n.o.k);
    const pon = (p, x) => { if (tau) p.setTargetAtTime(x, t, tau); else p.setValueAtTime(x, t); };
    pon(n.g.gain, v); pon(n.lp.frequency, q.brillo); if (n.pan) pon(n.pan.pan, q.lado);
  }
  _parar(n, tau = 0.08) { const t = this.ctx.currentTime; n.parado = true; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, tau); try { n.f.stop(t + tau * 6); } catch (e) { /* ya había acabado */ } }

  async sonar(tipo, o) {
    o = Object.assign({ alcance: 40, volumen: 0.5, tono: 1 }, o);
    if (comoSeOye(this.oyente, o.x, o.z, o.alcance).fuerza <= 0.001) return;
    const b = await this._sonido(tipo); if (!b || this.muerto || this.callado) return;
    const n = this._montar(b, o, false); n.f.playbackRate.value = o.tono; n.f.start();
  }

  // Dice `texto` en murmullos. Devuelve los segundos que dura (0 si no se oye o las voces están quitadas)
  async voz(texto, o) {
    o = Object.assign({ alcance: 16, volumen: 0.5, eco: 0.12 }, o);
    if (o.quien) this.callar(o.quien);
    if (!this.conVoces || comoSeOye(this.oyente, o.x, o.z, o.alcance).fuerza <= 0.003 || (!o.urgente && this.voces.size >= MAX_VOCES)) return 0;
    const turno = o.quien ? ((this._turnos = this._turnos || {})[o.quien] = ++this._id) : 0, { tono = 120, garganta = 1, ritmo = 1, temblor = 0 } = o;
    const b = await this._calcular('voz', texto, { sr: SR, tono, garganta, ritmo, temblor, semilla: o.semilla || 1 + texto.length * 31 });
    if (!b || this.muerto || (o.quien && this._turnos[o.quien] !== turno)) return 0; // entretanto se le ha callado o dice otra cosa
    const n = this._montar(b, o, false); if (o.quien) this.voces.set(o.quien, n); n.f.start();
    return b.duration;
  }
  mover(quien, x, z) { const n = this.voces.get(quien); if (n) { n.o.x = x; n.o.z = z; } }
  callar(quien) { if (this._turnos && this._turnos[quien]) this._turnos[quien] = 0; const n = this.voces.get(quien); if (n) { this.voces.delete(quien); this._parar(n, 0.03); } }

  actualizar(oyente) {
    Object.assign(this.oyente, oyente); this.callado = false;
    if (this.ctx.currentTime - this._t < CADA && this._t >= 0) return;
    this._t = this.ctx.currentTime;
    for (const s of this.lista.values()) {
      const oye = s.k > 0.01 && comoSeOye(this.oyente, s.x, s.z, s.alcance).fuerza > 0;
      if (oye && !s.nodo && !s.pide) {
        s.pide = true;
        this._sonido(s.tipo).then(b => { s.pide = false; if (!b || this.muerto || this.callado || s.fuera || s.nodo) return; s.nodo = this._montar(b, s, true); s.nodo.f.start(0, Math.random() * b.duration); });
      } else if (!oye && s.nodo) { this._parar(s.nodo, 0.4); s.nodo = null; }
    }
    for (const n of this.vivos) if (!n.parado) this._ajustar(n, 0.12);
  }

  // Para todo (al volver al título, por ejemplo); los lugares siguen apuntados y vuelven con actualizar()
  silenciar() { this.callado = true; for (const s of this.lista.values()) s.nodo = null; this.voces.clear(); if (this._turnos) this._turnos = {}; for (const n of this.vivos) if (!n.parado) this._parar(n); }

  destruir() { this.silenciar(); this.muerto = true; this.lista.clear(); if (this.worker) this.worker.terminate(); this.worker = null; for (const f of this._espera.values()) f(null); this._espera.clear(); try { this.master.disconnect(); } catch (e) { /* contexto ya cerrado */ } }
}
