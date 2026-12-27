// Los enemigos de la Cripta: el mismo gestor de siempre (enemigos.js) pisando una mazmorra del motor en vez del relieve.
// Cambia dónde está el suelo, qué tapa, por dónde se anda (Mazmorra.ruta) y quién está despierto: cada uno espera en su
// sala hasta que te ve, y al perderte vuelve. Los que no están a la vista ni persiguiéndote no se calculan ni se dibujan.
import { GestorEnemigos } from './enemigos.js';

const VISTA = 17, OLVIDO = 34, GRUPO = 9; // m: a los que te ven, a los que te pierden, y hasta dónde avisan a los de su sala
const FINO = 0.35;                        // m por paso al moverlos: que nadie salte un muro de un fotograma a otro

export class GestorCripta extends GestorEnemigos {
  constructor(o) {
    super(o);
    this.maz = o.maz; this._jp = null; this._ref = null; this._o = { x: 0, y: 0, z: 0 }; this._d = { x: 0, y: 0, z: 0 };
    this.grupo.name = 'aventura-enemigos-cripta';
    this.nav = { guiar: (e, p, d) => this._guiar(e, p, d) };
  }

  // Coloca a uno en un punto del plano ({ x, z, piso, y })
  poner(tipo, q, opts) {
    const p = this.maz.punto(q), e = this.crear(tipo, p.x, p.z, opts);
    return this.situar(e, p);
  }
  situar(e, p) {
    e.pos.copy(p); e.home.copy(p); e.modelo.position.copy(p); e.ySuelo = p.y; e._antes = { x: p.x, y: p.y, z: p.z }; e.esp = this._espacio(p); e.sala = e.esp; e.dormita = !e.def.sello; e._tMira = Math.random() * 0.3; e._tGuia = 0;
    return e;
  }
  _espacio(p) { const l = this.maz.alLocal(p), c = this.maz.rej.celda(l.x, l.y + 0.3, l.z); return c ? c.e.id : -1; }
  _sueloEn(x, y, z) { const s = this.maz.alturaSueloBajo(x, y + 0.7, z, 0.3, 0.8); return s.espacio ? s.altura : null; }

  alturaEn(x, z) { // a la altura de quien esté actuando (o del héroe)
    const y = this._ref != null ? this._ref : this._jp ? this._jp.y : 0, h = this.maz ? this._sueloEn(x, y, z) : null;
    return h == null ? y : h;
  }
  // ¿Se ven? De ojos a ojos, con las puertas cerradas como muro
  libre(a, b) {
    const o = this._o, d = this._d; o.x = a.x; o.y = a.y + 1.45; o.z = a.z; d.x = b.x - a.x; d.y = b.y - a.y; d.z = b.z - a.z;
    const l = Math.hypot(d.x, d.y, d.z); if (l < 0.9) return true;
    const r = this.maz.raycast(o, d, l - 0.3); return !r || r.distancia >= l - 0.35;
  }
  _tapado(e, jp) { if (!(this._reloj < e._tTapado)) { e._tTapado = this._reloj + 0.25; e._tapado = !this.libre(e.pos, jp); } return e._tapado; }
  _tiroLibre(e, jp) { return this.libre(e.pos, jp); }
  _pisable(e, x, z) { const y = e.ySuelo ?? e.pos.y, h = this._sueloEn(x, y, z); return h != null && Math.abs(h - y) < 0.9 && this.libre({ x: e.pos.x, y, z: e.pos.z }, { x, y: h, z }); }
  _suelo(e) { const y = e.ySuelo ?? e.pos.y, h = this._sueloEn(e.pos.x, y, e.pos.z); return h == null || Math.abs(h - y) > 2 ? y : (e.ySuelo = h); } // `ySuelo`: lo que pisa, aunque esté saltando

  _golpeZona(e, jugador, ...o) { if (Math.abs(jugador.pos.y - (e.ySuelo ?? e.pos.y)) < 2.6) super._golpeZona(e, jugador, ...o); }

  // Punto al que ir ahora para llegar a d: recto si no hay nada en medio; si no, por la ruta de la mazmorra
  _guiar(e, p, d) {
    const jp = this._jp, y = jp && Math.hypot(d.x - jp.x, d.z - jp.z) < 0.6 ? jp.y : p.y, r = e._ruta || (e._ruta = { t: -9, l: null, i: 0, x: 1e9, z: 1e9 });
    if (this._reloj > r.t || Math.hypot(d.x - r.x, d.z - r.z) > 2) {
      r.t = this._reloj + 0.55 + Math.random() * 0.35; r.x = d.x; r.z = d.z; r.i = 0;
      const recto = Math.abs(y - p.y) < 0.6 && this._recto(e, p, d);
      r.l = recto ? null : this.maz.ruta(p, { x: d.x, y, z: d.z }, { abrePuertas: q => q.abierta || (q.tipo === 'hoja' && !q.velada) });
      if (!recto && !r.l) r.l = [{ x: p.x, y: p.y, z: p.z }]; // no hay camino: se queda
    }
    if (!r.l) return d;
    while (r.i < r.l.length - 1 && Math.hypot(r.l[r.i].x - p.x, r.l[r.i].z - p.z) < 0.45) r.i++;
    return r.l[r.i];
  }
  _recto(e, p, d) {
    const dx = d.x - p.x, dz = d.z - p.z, l = Math.hypot(dx, dz); if (l < 0.4) return true;
    const q = Math.min(0.55, e.radio * 0.7), nx = -dz / l * q, nz = dx / l * q;
    for (const s of [-1, 1]) if (this.maz.raycast({ x: p.x + nx * s, y: p.y + 0.6, z: p.z + nz * s }, { x: dx, y: 0, z: dz }, l)) return false;
    for (let k = 1.5; k < l; k += 1.5) { const h = this._sueloEn(p.x + dx / l * k, p.y, p.z + dz / l * k); if (h == null || Math.abs(h - p.y) > 0.9) return false; } // un pozo de por medio
    return true;
  }

  // Tras moverlo: fuera de muros y muebles, sin caer en un pozo ni de la tribuna
  _sujetar(e) {
    const a = e._antes, l = Math.hypot(e.pos.x - a.x, e.pos.z - a.z);
    if (l > 1e-4) {
      const n = Math.min(24, Math.ceil(l / FINO)), dx = (e.pos.x - a.x) / n, dz = (e.pos.z - a.z) / n, p = this._o, o = { radio: Math.min(0.85, e.radio * 0.75), alto: 1.7, pasoAlto: 0.65 };
      p.x = a.x; p.y = a.y; p.z = a.z;
      for (let k = 0; k < n; k++) {
        const x = p.x, y = p.y, z = p.z; p.x += dx; p.z += dz; this.maz.resolverCapsula(p, null, o);
        const h = this._sueloEn(p.x, y, p.z);
        if (h == null || y - h > 1.3) { p.x = x; p.y = y; p.z = z; break; }
        p.y = h;
      }
      e.pos.x = p.x; e.pos.z = p.z; e.ySuelo = p.y;
      e.modelo.position.x = p.x; e.modelo.position.z = p.z; a.x = p.x; a.y = p.y; a.z = p.z; e.esp = this._espacio(p);
    }
  }

  _despertar(e, dt, jp) {
    if (e.velado) return; // espera a que lo presenten
    if (!e.dormita) { // te ha perdido: vuelve a su sitio
      const d = Math.hypot(jp.x - e.pos.x, jp.z - e.pos.z);
      if (!e.secuaz && e.estado === 'persigue' && (d > OLVIDO || Math.abs(jp.y - e.pos.y) > 8)) { e.dormita = true; e.estado = 'patrulla'; e.tEstado = 0; this._cancelarTelegrafo(e); }
      else if (e.estado === 'patrulla') e.dormita = true;
      return;
    }
    if (e.estado !== 'patrulla') { this._levantar(e); return; } // le han dado
    if ((e._tMira -= dt) > 0) return; e._tMira = 0.25;
    const d = Math.hypot(jp.x - e.pos.x, jp.z - e.pos.z);
    if (d < Math.min(VISTA, e.def.aggro) && Math.abs(jp.y - e.pos.y) < 4 && this.activo !== false && this.libre(e.pos, jp)) this._levantar(e);
  }
  _levantar(e) {
    e.dormita = false; if (e.estado === 'patrulla') { e.estado = 'persigue'; e.tEstado = 0; e.espera = 0.6 + Math.random(); }
    for (const q of this.lista) if (q.dormita && !q.muerto && q.sala === e.sala && Math.hypot(q.pos.x - e.pos.x, q.pos.z - e.pos.z) < GRUPO) { q.dormita = false; q.estado = 'persigue'; q.tEstado = -Math.random() * 0.7; q.espera = 0.8 + Math.random(); }
  }
  // De guardia: unos quietos y otros dando paseos cortos alrededor de su puesto
  _guardia(e, dt) {
    if (e.firme) { this._posar(e, dt, 0); return; } // en formación, sin moverse (guardia-escena.js)
    let v = 0; const lejos = Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z);
    if (!e._ronda || (e._tRonda -= dt) <= 0) { const a = Math.random() * 6.28, r = 1 + Math.random() * 2; e._ronda = { x: e.home.x + Math.cos(a) * r, z: e.home.z + Math.sin(a) * r }; e._tRonda = 4 + Math.random() * 6; if (!this._pisable(e, e._ronda.x, e._ronda.z)) e._ronda = { x: e.home.x, z: e.home.z }; }
    if (lejos > 4 || e._tRonda > 4) { const q = lejos > 4 ? e.home : e._ronda; if (this._mover(e, dt, q.x, q.z, e.def.vel * 0.7) > 0.3) v = 1; }
    this._posar(e, dt, v);
  }

  actualizar(dt, jugador, cam) {
    const todos = this.lista, jp = this._jp = jugador.pos, vistas = this.maz.vistas, en = this.maz.salaJugador, activos = [], ve = e => !vistas || vistas.has(e.esp) || e.esp === en;
    for (const e of todos) {
      if (e.def.sello) { activos.push(e); continue; }
      if (e.muerto) { if (e.tMuerto < 3.4) activos.push(e); continue; }
      this._despertar(e, dt, jp);
      const v = e.modelo.visible = ve(e);
      if (!e.dormita) activos.push(e);
      else { const b = this._barras.get(e); if (b) b.g.visible = false; if (v) { this._ref = e.pos.y; e.t += dt; this._guardia(e, dt); this._sujetar(e); this._ref = null; } }
    }
    this._puertas(activos); this._parar(this.orbes, dt);
    this.lista = activos; super.actualizar(dt, jugador, cam);
    const nuevos = this.lista.filter(e => !activos.includes(e) || !todos.includes(e)); this.lista = todos; for (const e of nuevos) if (!todos.includes(e)) todos.push(e);
    for (const e of activos) if (!e.muerto && !e.def.sello && !ve(e)) { e.modelo.visible = false; const b = this._barras.get(e); if (b) b.g.visible = false; }
  }
  // Quien te persigue también abre las puertas de madera; se cierran cuando ha pasado
  _puertas(l) {
    for (const p of this.maz.rej.puertas) {
      if (p.tipo !== 'hoja' || p.velada) continue;
      const y = p.y + this.maz.origen.y, x = p.x + this.maz.origen.x, z = p.z + this.maz.origen.z, e = l.find(q => !q.muerto && Math.abs(q.pos.y - y) < 2 && Math.hypot(q.pos.x - x, q.pos.z - z) < 2);
      if (e) { if (!p.abierta) { p.abierta = true; p.sentido = (p.eje === 'x' ? x - e.pos.x : z - e.pos.z) > 0 ? 1 : -1; } p.fija = p.deEnemigo = true; }
      else if (p.deEnemigo) p.fija = p.deEnemigo = false;
    }
  }
  // Los orbes se deshacen contra los muros
  _parar(l, dt) {
    for (const o of l) { const v = o.vel, s = v.length() * dt; if (s > 0 && this.maz.raycast(o.m.position, v, s + 0.2)) o.vida = Math.min(o.vida, dt * 0.5); }
  }
}
