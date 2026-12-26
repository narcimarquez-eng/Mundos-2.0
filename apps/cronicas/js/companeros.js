// Los otros tres héroes en el reino: dónde aparecen al recuperar un Sello, cómo esperan en la plaza y la escena en la que se
// juntan los cuatro. Quién es quién y qué dicen, en origenes.js. G: el juego (ModoAventura).
import { cargarModelo, ModeloAnimado } from './modelos.js';
import { piezas } from './arsenal.js';
import { traerPiezas, Manos } from './arsenal-escena.js';
import { modeloDe } from './armaduras.js';
import { unidos, dichoCompanero, NOMBRE, VOZ_HEROE, ORIGENES, encuentroPendiente, contarEncuentro } from './origenes.js';
import { RONDA, COMPAS_FINAL, escenaCuatro } from './escenas.js';

// En la plaza, cerca de la hoguera de la aldea: { x, z, mira }
export const PUESTO = { draconico: { x: 26.8, z: 150, mira: [21, 152] }, arquera: { x: 25.6, z: 155.2, mira: [21, 152] }, sombra: { x: 16.4, z: 155, mira: [21, 152] }, vitral: { x: 16.6, z: 148.6, mira: [21, 152] } };
const RECORTE = { radio: 1.4, alto: 1.2, distancia: { movil: 70, equilibrado: 90, cinematografico: 120 } }, E_ = '<span class="av-tecla">E</span> ';
const hacia = (x, z, [a, b]) => Math.atan2(a - x, b - z);

export class Companeros {
  constructor(G) { this.G = G; this.lista = []; this._cola = Promise.resolve(); }

  // Deja en el mundo a los que se han unido y no se manejan. Los modelos llegan de uno en uno, con el juego en marcha
  sincronizar() {
    const G = this.G, p = G.partida; if (!p) return;
    const quieren = unidos(p).filter(k => k !== G.personaje); for (const c of this.lista) this._armar(c);
    for (const c of [...this.lista]) if (!quieren.includes(c.id) || c.clave !== modeloDe(p, c.id)) this._quitar(c);
    for (const k of quieren) this._cola = this._cola.then(async () => { const d = await this.traer(k); if (d && !this.lista.some(c => c.id === k) && G.partida === p && G.personaje !== k && unidos(p).includes(k)) { const s = PUESTO[k]; this.poner(k, s.x, s.z, hacia(s.x, s.z, s.mira), d); } }).catch(() => {});
  }
  // Descarga el modelo y sube sus texturas poco a poco
  async traer(k) {
    const G = this.G, d = await cargarModelo(modeloDe(G.partida, k)).catch(() => null); if (!d || !G.activo) return null;
    if (!d._subido) { d._subido = true; const t = new Set(); d.scene.traverse(o => { if (o.material) for (const q of Object.values(o.material)) if (q && q.isTexture) t.add(q); }); for (const q of t) { G.renderer.initTexture(q); await new Promise(r => setTimeout(r, 30)); if (!G.activo) return null; } }
    return d;
  }
  poner(id, x, z, yaw, datos) {
    const G = this.G, clave = modeloDe(G.partida, id); this._quitar(this.lista.find(c => c.id === id));
    const m = new ModeloAnimado(datos), y = G.E.alturaEn(G.esc, x, z);
    m.raiz.position.set(x, y, z); m.raiz.rotation.y = yaw; m.raiz.userData.recorte = RECORTE; m.reproducir('Idle'); m.actualizar(Math.random() * 3); G.scene.add(m.raiz);
    const c = { id, clave, x, z, y, yaw, yaw0: yaw, m, manos: null }; this.lista.push(c); this._armar(c); return c;
  }
  // El arma que se le haya elegido en el arsenal
  _armar(c) {
    const pz = piezas(this.G.partida, c.id), k = pz ? pz.t + pz.tipo : ''; if ((c.arma || '') === k) return; c.arma = k;
    traerPiezas(pz).then(d => { if (c.arma !== k || !this.lista.includes(c)) return; if (c.manos) c.manos.quitar(); c.manos = d ? new Manos(c.m, d) : null; });
  }
  _quitar(c) { if (!c) return; if (c.manos) c.manos.quitar(); this.G.scene.remove(c.m.raiz); c.m.destruir(); this.lista.splice(this.lista.indexOf(c), 1); }
  quitarTodos() { this.enMarcha = false; while (this.lista.length) this._quitar(this.lista[0]); }
  _mover(c, x, z, yaw) { c.x = x; c.z = z; c.y = this.G.E.alturaEn(this.G.esc, x, z); c.yaw = c.yaw0 = yaw; c.m.raiz.position.set(x, c.y, z); c.m.raiz.rotation.y = yaw; }

  cerca(pos) { return this.lista.find(c => Math.hypot(pos.x - c.x, pos.z - c.z) < 3 && Math.abs(pos.y - c.y) < 3) || null; }
  interactuable(pos) { const c = this.cerca(pos); return c ? { tipo: 'companero', c, texto: `${E_}Hablar con ${NOMBRE[c.id]}` } : null; }
  // Se habla con alguien del grupo: cómo ve las cosas y, si se quiere, el relevo
  usar({ c }) {
    const G = this.G, txt = dichoCompanero(G.partida, c.id); G._desmontar(); G.estado = 'pausa'; G._soltarPuntero(); G.audio.ui(); G.audio.voz('vecino', txt, VOZ_HEROE[c.id], { urgente: true });
    G.hud.panel(NOMBRE[c.id], `<p class="av-dicho">«${txt}»</p>`, [
      { texto: `Que siga ${NOMBRE[c.id]}`, accion: () => { G.hud.cerrarPanel(); G.relevar(c.id).then(ok => { if (ok) G.hud.aviso(`Ahora llevas a ${NOMBRE[c.id]}`, 2.4); G.reanudar(); }); } },
      { texto: 'Hasta luego', secundario: true, accion: () => G.reanudar() }
    ], 'av-vitrina');
  }

  actualizar(dt) {
    const J = this.G.jugador.pos, cine = this.G.estado === 'cine';
    for (const c of this.lista) {
      const dx = J.x - c.x, dz = J.z - c.z, d = Math.hypot(dx, dz), s = PUESTO[c.id];
      if (d > 75 && !cine && (c.x !== s.x || c.z !== s.z)) this._mover(c, s.x, s.z, hacia(s.x, s.z, s.mira)); // cuando nadie mira, vuelve a la plaza
      if (d > 130 && !cine) continue;
      const g = (d < 6 && !cine ? Math.atan2(dx, dz) : c.yaw0) - c.yaw; c.yaw += Math.atan2(Math.sin(g), Math.cos(g)) * (1 - Math.exp(-4 * dt)); c.m.raiz.rotation.y = c.yaw; c.m.actualizar(dt); if (c.manos) c.manos.actualizar(dt);
      if (d < 0.75 && Math.abs(J.y - c.y) < 2) { const k = 0.75 / (d || 1); J.x = c.x + (d ? dx * k : 0.75); J.z = c.z + dz * k; }
    }
  }

  // Al despertar el jefe de un Sello: quien aparecerá después se va descargando ya
  prever(sello) { const p = this.G.partida, k = encuentroPendiente({ ...p, sellos: { ...p.sellos, [sello]: true } }, sello); return k ? this.traer(k) : null; }
  // Al recuperar un Sello: si toca que aparezca alguien, su escena junto al héroe. alFin se llama siempre
  async encuentro(sello, alFin) {
    const G = this.G, p = G.partida, k = encuentroPendiente(p, sello); if (!k || G.personaje === k) { if (k) contarEncuentro(p, sello); alFin(); return; }
    this.enMarcha = true; const datos = await Promise.race([this.traer(k), new Promise(r => setTimeout(() => r(null), 8000))]);
    if (!G.activo || G.partida !== p) return;
    contarEncuentro(p, sello); G.guardar();
    const fin = () => { this.enMarcha = false; G.hud.region(`${NOMBRE[k]} se une a ti`, 'Espera en la plaza · Pausa › Personaje'); G.audio.sello(); G.hud.destelloObjetivo(); alFin(); };
    if (!datos) { fin(); return; } // sin su modelo no hay escena, pero se une igual
    const J = G.jugador.pos, q = this._hueco(J, 4.2), yaw = Math.atan2(J.x - q.x, J.z - q.z);
    this.poner(k, q.x, q.z, yaw, datos); G.jugador.colocar(J.x, J.z, yaw + Math.PI);
    G._escena(ORIGENES[k].encuentro, fin);
  }
  // Un sitio llano, seco y a la vista a unos metros
  _hueco(J, r) {
    const G = this.G; let mejor = null;
    for (let i = 0; i < 16; i++) {
      const a = G.jugador.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = J.x + Math.sin(a) * r, z = J.z + Math.cos(a) * r, y = G.E.alturaEn(G.esc, x, z), w = G.E.aguaEn(G.esc, x, z);
      let n = Math.abs(y - J.y) + (Number.isFinite(w) && w > y - 0.05 ? 9 : 0) + i * 0.02;
      if (G.nav && G.nav.lista) { const c = G.nav.puntoCerca(x, z); if (!c || Math.hypot(c.x - x, c.z - z) > 0.6) n += 5; }
      if (!mejor || n < mejor.n) mejor = { n, x, z };
    }
    return mejor;
  }

  // Los cuatro juntos en la hoguera del Ermitaño. false si falta alguien por cargar
  async cuatro(alFin) {
    const G = this.G, p = G.partida, otros = unidos(p).filter(k => k !== G.personaje), l = await Promise.all(otros.map(k => this.traer(k)));
    if (!G.activo || G.partida !== p) return;
    if (l.some(d => !d)) { alFin(); return; }
    const mira = [101, 127]; otros.forEach((k, i) => this.poner(k, RONDA[k].x, RONDA[k].z, hacia(RONDA[k].x, RONDA[k].z, mira), l[i]));
    const h = RONDA[G.personaje]; G.jugador.colocar(h.x, h.z, hacia(h.x, h.z, mira)); G._escena(escenaCuatro(), alFin);
  }

  // En la plaza del final. Devuelve si están los tres
  plaza() { this.lista.forEach((c, i) => { const s = COMPAS_FINAL.sitios[i]; if (s) this._mover(c, s.x, s.z, hacia(s.x, s.z, [10, 149])); }); return this.lista.length === 3; }
}
