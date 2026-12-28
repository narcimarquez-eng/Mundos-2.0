// El pueblo donde nació un héroe (natal.js: su gente y sus reglas; origenes.js: los pasos de su historia). ModoNatal hereda de ModoRegion
// (expedicion.js) y añade el prólogo, la mazmorra y lo que cambia cuando el pueblo queda en paz (en Cantalba, los pájaros). Un pueblo nuevo:
// sus datos en NATALES, su mapa en regiones.js y la clase de su mazmorra en MAZMORRAS.
import { ModoRegion } from './expedicion.js';
import { Prologo } from './prologo.js';
import { Raices } from './raices-escena.js';
import { Guardia } from './guardia-escena.js';
import { Caja } from './caja-escena.js';
import { Catedral } from './catedral-escena.js';
import { NATALES, pasoNatal, callado, fraseNatal, coloresDe } from './natal.js';
import { inicioPrologo, escenaPrologo } from './origenes.js';
import { pasoActual, diario } from './historia.js';
import { LLEGADAS } from './escenas.js';
import { Bandada } from '../../../js/bandada.js';

const MAZMORRAS = { cantalba: Raices, altaguarda: Guardia, calallave: Caja, claraluz: Catedral };
const VUELOS = { cantalba: [{ x: -146, z: 112, sube: 27, radio: 34, n: 44 }, { x: -20, z: -208, sube: 40, radio: 26, n: 40 }],
  calallave: [{ x: -64, z: 122, sube: 15, radio: 40, n: 22, tam: 1.1, color: '#e4e6e6', siempre: true }, { x: -196, z: 134, sube: 26, radio: 26, n: 14, tam: 1.1, color: '#e4e6e6', siempre: true }] }; // gaviotas
const OLAS = { calallave: [[-64, 92, 120], [-150, 128, 90], [196, 92, 90]], claraluz: [[40, 44, 90], [168, -62, 110]] };

export class ModoNatal extends ModoRegion {
  constructor(ctx) { super(ctx); this.N = NATALES[ctx.lugar]; this._listaTipos = [...new Set([...this._listaTipos, ...this.N.tipos])]; this.bandadas = []; }
  _piezas() { return { ...super._piezas(), Prologo, Cripta: MAZMORRAS[this.ctx.lugar] }; }
  get paso() { return pasoNatal(this.partida, this.ctx.lugar); } // el de su historia aquí, o null
  get callado() { return callado(this.partida, this.ctx.lugar); }

  _muestras(g) {
    super._muestras(g); this.enemigos.al.flauta = (e, empieza) => this.cripta.flauta && this.cripta.flauta(e, empieza); this.enemigos.al.llama = e => { const t = { sir_malrec: '«¡Guardia, a mí!» No se le puede tocar mientras quede uno en pie', varn: '«¡A cobrar!» No se le puede tocar mientras le quede un deudor en pie', nerthul: 'Ha llamado a las ratas del farol. No se le puede tocar mientras quede una en pie' }[e.tipo]; if (t) this.hud.aviso(t, 3); };
    this.enemigos.al.farol = (e, dano) => (this.cripta.daFarol ? this.cripta.daFarol(e, dano) : 0);
    this.enemigos.al.cuenta = e => this.cripta.cuenta && this.cripta.cuenta(e);
    for (const v of VUELOS[this.ctx.lugar] || []) { const b = new Bandada({ ...v, y: this.E.alturaEn(this.esc, v.x, v.z) + v.sube }); b.siempre = !!v.siempre; this.scene.add(b.malla); this.bandadas.push(b); }
  }
  _saludo() {
    this._primera = false; this._capVisto = undefined; for (const b of this.bandadas) if (this.callado && !b.siempre) b.recoger(); else b.posar(); this._faro(true); this.colores(0);
    this._llegada = !this.paso && !this.partida.sitios[this.ctx.lugar] && !this.partida.natal[this.ctx.lugar].llegado; this.partida.natal[this.ctx.lugar].llegado = true;
    if (!this.paso) setTimeout(() => { if (this.activo && this.estado === 'juego') this.hud.aviso(this.R.llega, 3.4); }, 4600);
  }
  _salida() { const x = this.paso; return x && x.tipo !== 'llegar' ? inicioPrologo(this.partida) : this.mundo.spawn; }
  _bestiaMuerta(e) { if (!this.partida.prologo) super._bestiaMuerta(e); }

  // ---- Gente: algunos solo están según cómo vaya la historia ----
  _poblarCiudad() { super._poblarCiudad(); for (const h of this.R.gente) if (h.cuando && !h.cuando(this.partida)) this.gente.quitar(h.id); }
  _decir(h, parar) { const s = this._dichos[h.id] || (this._dichos[h.id] = { n: 0 }), t = fraseNatal(h, this.partida, this.ctx.lugar, s.n++); if (t) this._dice(h, t, parar); else s.t = this.gente.t; }
  // El pueblo, en paz, a la mañana siguiente (en Cantalba, los pájaros salen del Árbol Madre). Devuelve dónde aparece el héroe: junto a los suyos
  enPaz() {
    const hora = this.N.hora || 7.6; this._poblarCiudad(); for (const b of this.bandadas) if (!b.siempre) b.soltar(9); this.ciclo.ponerHora(hora); this.partida.hora = hora; this._nocheAntes = this.ciclo.esNoche; this._faro();
    const o = this.R.gente[0], x = o.x + 2.1, z = o.z - 1.9; return { x, z, yaw: Math.atan2(o.x - x, o.z - z) };
  }

  // Los colores de Claraluz (natal.js): los que faltan, en `seg` segundos. todos: como si ya hubieran vuelto
  colores(seg, todos) { if (this.ctx.lugar !== 'claraluz') return; const q = todos ? null : coloresDe(this.partida), k = JSON.stringify(q); if (seg && k === this._tonos) return; this._tonos = k; this.escena.setColores(q, seg); }
  // El faro de Calallave no se enciende hasta que su luz vuelve
  _faro(ya) { const el = this.esc.elementos.find(e => e.tipo === 'faro'), g = el && this.escena.objetos.get(el.id); if (g) g.traverse(o => { if (o.userData.faro) o.userData.faro.encender(!this.callado, ya); }); }
  _dice(h, texto, parar) { // quien ha perdido la voz escribe: no se le oye
    if (!h.muda || !h.muda(this.partida)) { super._dice(h, texto, parar); return; }
    const s = this._dichos[h.id] || (this._dichos[h.id] = { n: 0 }); s.t = this.gente.t; this._dicho = { h, texto, t: 2.4 + texto.length * 0.05 }; if (parar) this.audio.ui();
  }

  _interactuable() {
    const p = this.jugador.pos; if (this.cripta.dentro) return this.cripta.interactuable(p);
    return (!this.jugador.montado && (this.prologo.interactuable(p) || this.cripta.interactuable(p))) || super._interactuable();
  }

  // ---- Guía, mapa y diario ----
  _paso() {
    const x = this.paso, a = pasoActual(this.partida); if (x) return { clase: '', va: 'historia', cap: a.cap, texto: a.paso.texto(this.partida) };
    return a && !this.partida.libre ? { clase: '', va: 'puerta', cap: a.cap, texto: `Vuelve al reino por el arco. ${a.paso.texto(this.partida)}` } : null;
  }
  _destino() {
    if (this.paso) return this.prologo.destino(this.jugador.pos);
    const q = this._paso() && this.mundo.poi(this.R.puertas[0].poi); return q ? { x: q.x, z: q.z, icono: '⛩' } : null;
  }
  _actualizarGuia(dt) {
    if (this.estado === 'juego' && this._escenaCap) { this._escenaCap = false; if (this.paso && !this.partida.prologo.paso) { this._escena(escenaPrologo(this.partida), () => this.hud.destelloObjetivo()); return; } }
    if (this.estado === 'juego' && this._llegada) { this._llegada = false; this._escena(LLEGADAS[this.ctx.lugar], () => this.hud.destelloObjetivo()); return; }
    super._actualizarGuia(dt);
  }
  _objetivo() {
    const s = this._paso(), M = this.N.mazmorra, n = this.partida.natal[this.ctx.lugar].cofres.length;
    return [s ? `${s.cap.num} · ${s.cap.nombre}` : this.R.nombre, s ? s.texto : `${this.R.nombre} está en paz`, this.paso ? '' : `Si quieres: ${M.nombre}, ${M.aviso}${n ? ` (cofres ${n}/5)` : ''}`];
  }
  _marcas(add, p, dg) { super._marcas(add, p, dg); const c = this.cripta.marca(); if (c && !(dg && Math.hypot(dg.x - c.x, dg.z - c.z) < 6) && Math.hypot(c.x - p.x, c.z - p.z) < 130) add('raices', c.icono, c.x, c.z, true); }
  _enMapa(l) { const c = this.cripta.marca(); if (c) l.push({ ...c, tipo: 'saco' }); }
  _filasMapa() { const n = this.partida.natal[this.ctx.lugar]; return `<li><span>${this.N.mazmorra.icono}</span> ${this.N.mazmorra.nombre} <b>${n.visitada ? `◈ ${n.cofres.length}/5` : 'sin explorar'}</b></li>`; }
  mostrarMapa(volver, hoguera) { if (this.cripta.dentro) this.cripta.plano(volver); else super.mostrarMapa(volver, hoguera); }
  mostrarDiario(volver) {
    this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    const l = diario(this.partida), c = l.find(q => q.estado === 'actual') || l.at(-1), suyo = l[0] && l[0].prologo ? l[0] : null;
    const hoja = q => `<section class="${q.estado === 'actual' ? 'av-actual' : ''}"><h4>${q.prologo ? q.num : 'Capítulo ' + q.num} · ${q.nombre}${q.estado === 'hecho' ? ' ✓' : ''}</h4><p>${q.intro}</p><ul>${q.pasos.map(x => `<li${x.actual ? ' class="av-ahora"' : ''}>${x.texto}${x.hecho ? ' ✓' : ''}</li>`).join('')}</ul></section>`;
    this.hud.panel('Diario', `<div class="av-d">${(this.paso ? [c] : [suyo, c]).filter((q, i, a) => q && q.estado !== 'oculto' && a.indexOf(q) === i).map(hoja).join('')}</div>`, [{ texto: 'Cerrar', accion: volver }, { texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(volver) }], 'av-p-diario');
  }

  _actualizarSonidos(dt) {
    const L = this.audio.lugares, nuevo = L && this._sonidosDe !== L; super._actualizarSonidos(dt); if (!L) return;
    if (nuevo) for (const [i, [x, z, alcance]] of (OLAS[this.ctx.lugar] || []).entries()) L.poner({ id: 'olas_' + i, tipo: 'agua', x, z, alcance, volumen: 0.22 });
    if (nuevo) for (const [i, v] of (VUELOS[this.ctx.lugar] || []).entries()) if (!v.siempre) L.poner({ id: 'pajaros_' + i, tipo: 'pajaros', x: v.x, z: v.z, alcance: 120, volumen: 0.3, k: 0 });
    if (this._cantan !== (this._cantan = !this.callado && !this.ciclo.esNoche) || nuevo) for (const [i, b] of this.bandadas.entries()) if (!b.siempre) L.nivel('pajaros_' + i, this._cantan ? 1 : 0);
  }
  actualizar(dt) { super.actualizar(dt); if (this.activo && this.partida && this.cripta && !this.cripta._tejido) this.colores(2.4); if (this.activo) for (const b of this.bandadas) b.actualizar(Math.min(0.05, dt)); }
  salir() { this.escena.setColores(null); for (const b of this.bandadas) b.destruir(); this.bandadas.length = 0; super.salir(); }
}
