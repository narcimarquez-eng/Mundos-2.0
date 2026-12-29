// Los cotos en el juego (cotos.js, datos; oficio.js, lo que se gana): puebla el que se pisa, hace volver sus campamentos, lleva la racha
// y saca al cabecilla. Los modelos que solo salen aquí se traen al acercarse y se dejan preparados antes de que asome ninguno.
import * as THREE from 'three';
import { COTOS, VUELVE, ENTRA, TRAE, cotoEn, partes } from './cotos.js';
import { CABECILLA, RACHA, PIEZAS, multRacha, ganarMonedas, botinCoto, avanzarTarea, tareaLista, textoTarea, iconoTarea } from './oficio.js';
import { FAMILIAS } from './arsenal.js';
import { GRADOS } from './armaduras.js';
import { MODELOS, cargarModelos } from './modelos.js';
import { efectosBestias } from './enemigos.js';

export class Cotos {
  constructor(A) { this.A = A; this.id = null; this.grupos = []; this.racha = 0; this.tRacha = 0; this.pedidos = {}; this._t = 0; this.aqui = A._lugar() === 'reino'; } // en los demás mapas solo se ganan monedas

  // Se han quitado todos los enemigos (al descansar, al caer…): se vuelve a poblar en cuanto toque
  olvidar() { this.id = null; this.grupos = []; this.racha = 0; }
  vaciar() { const A = this.A; A.enemigos.retirar(e => { if (e.coto && A.fijado === e) A.fijado = null; return !!e.coto; }); this.olvidar(); }

  // Trae lo que solo sale en este coto. Mientras no esté, no se puebla
  _traer(id) {
    const C = COTOS[id], A = this.A; if (!C.carga) return true;
    if (!this.pedidos[id]) this.pedidos[id] = 'viene', cargarModelos(null, C.carga.filter(k => MODELOS[k]), false).then(async m => {
      const g = new THREE.Group(), l = C.carga.filter(k => m[k]); if (!A.activo) return;
      for (const k of l) { const o = m[k].scene.clone(); o.position.set(0, -500, 0); g.add(o); }
      const H = efectosBestias(A.enemigos); g.add(H.muestra(l)); A.scene.add(g);
      try { await A.renderer.compileAsync(g, A.camara, A.scene); for (const k of l) await this._subir(m[k].scene); } finally { A.scene.remove(g); H.recoger(); }
      for (const k of l) A.enemigos.modelos[k] = m[k];
      this.pedidos[id] = l.length === C.carga.length ? 'listo' : 'falta';
    }).catch(() => { this.pedidos[id] = 'falta'; });
    return this.pedidos[id] !== 'viene';
  }
  // Las texturas, de una en una por fotograma, para que no dé tirones
  async _subir(raiz) {
    const l = new Set(); raiz.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) if (m[k]) l.add(m[k]); });
    for (const t of l) { if (!this.A.activo) return; this.A.renderer.initTexture(t); await new Promise(r => requestAnimationFrame(r)); }
  }

  _crear(s, x, z, C, extra) {
    const A = this.A, { tipo, modelo } = partes(s); if (C.carga && C.carga.includes(tipo) && !A.enemigos.modelos[tipo]) return null;
    const e = A.enemigos.crear(tipo, x, z, { modelo, ...extra });
    e.coto = this.id; if (!extra.cabecilla) { e.def = { ...e.def, dano: Math.round((e.def.dano || 18) * C.dano) }; e.vidaMax = e.vida = Math.round(e.vidaMax * C.vida); }
    return e;
  }
  _levantar(g, aparece) {
    const C = COTOS[this.id], [x, z, l] = C.grupos[g.i], lobos = l.every(s => s === 'lobo'); g.lista = []; g.t = 0;
    l.forEach((s, k) => { const a = k / l.length * Math.PI * 2 + g.i, r = l.length > 1 ? 3 : 0, e = this._crear(s, x + Math.cos(a) * r, z + Math.sin(a) * r, C, { manada: lobos ? 60 + g.i : undefined }); if (e) { g.lista.push(e); if (lobos) e.home.set(x, 0, z); } });
    if (aparece) this.A.vfx.emitir(x, this.A.E.alturaEn(this.A.esc, x, z) + 0.6, z, { n: 40, color: C.jefe.color, vel: 3, subida: 2, vida: 1.1, tam: 0.35 });
  }
  _poblar(id) {
    this.vaciar(); this.id = id; this.grupos = COTOS[id].grupos.map((_, i) => ({ i, lista: [], t: 0 }));
    const p = this.A.jugador.pos; for (const g of this.grupos) { const [x, z] = COTOS[id].grupos[g.i]; if (Math.hypot(x - p.x, z - p.z) > VUELVE.lejos) this._levantar(g); }
    this.cabecilla = null; this.tJefe = this.toca() ? 3 : 0;
  }
  toca() { return (this.A.partida.oficio.caza[this.id] || 0) >= CABECILLA; }
  _sacarCabecilla() {
    const A = this.A, C = COTOS[this.id], J = C.jefe, p = A.jugador.pos;
    // en su sitio o, si se está encima, en el campamento más alejado
    const s = [[J.x, J.z], ...C.grupos].find(([x, z]) => Math.hypot(x - p.x, z - p.z) > 14) || [J.x, J.z];
    this.cabecilla = this._crear(J.tipo + (J.modelo ? ':' + J.modelo : ''), s[0], s[1], C, { cabecilla: J }); if (!this.cabecilla) return;
    A.hud.region(J.nombre, 'Has hecho demasiado ruido'); A.audio.grunido(); A.vfx.emitir(s[0], A.E.alturaEn(A.esc, s[0], s[1]) + 1, s[1], { n: 90, color: J.color, vel: 5, subida: 3, vida: 1.4, tam: 0.45 });
  }

  actualizar(dt) {
    const A = this.A, p = A.jugador.pos;
    if (this.racha && (this.tRacha -= dt) <= 0) { if (this.racha >= 5) A.hud.aviso(`Racha de ${this.racha}: se acabó`, 1.8); this.racha = 0; }
    if ((this._t -= dt) > 0) return; const q = 0.5; this._t = q;
    if (!this.aqui || A.cripta.dentro || A.fase || A.partida.prologo) return;
    if (this.id) { const C = COTOS[this.id]; if (Math.hypot(C.x - p.x, C.z - p.z) > C.r + ENTRA + 25) { this.vaciar(); return; } }
    if (!this.id) { const cerca = cotoEn(p.x, p.z, TRAE); if (cerca && this._traer(cerca)) { const id = cotoEn(p.x, p.z, ENTRA); if (id) this._poblar(id); } return; }
    for (const g of this.grupos) {
      if (g.lista.some(e => !e.muerto)) continue;
      const [x, z] = COTOS[this.id].grupos[g.i]; g.t += q; if (g.t >= (g.lista.length ? VUELVE.t : 0) && Math.hypot(x - p.x, z - p.z) > VUELVE.lejos) this._levantar(g, true);
    }
    if (this.tJefe > 0 && (this.tJefe -= q) <= 0 && cotoEn(p.x, p.z, 6) !== this.id) this.tJefe = q; // espera a que se entre
    else if (this.tJefe <= 0 && this.toca() && (!this.cabecilla || this.cabecilla.muerto)) this._sacarCabecilla();
  }

  // Ha caído un enemigo, de un coto o de fuera: monedas y, si es de aquí, lo demás
  alMorir(e, pide) {
    const A = this.A, p = A.partida; if (e.secuaz) return;
    const id = e.coto, jefe = !!(e.campeon || e.capitan || e.sello), g = id && COTOS[id].grado;
    if (id) { this.racha++; this.tRacha = RACHA.t; }
    const m = ganarMonedas(p, id ? GRADOS.indexOf(g) : Math.max(0, pide - 1), { jefe, racha: id ? this.racha : 0 }), alto = k => ({ ...e, pos: new THREE.Vector3().copy(e.pos).setY(e.pos.y + k) });
    A._numero(alto(-0.5), `+${m} 🪙`, 'av-eco'); if (!id) return;
    const b = botinCoto(p, id, g, { cabecilla: jefe }), di = (t, s, d = 0) => setTimeout(() => { if (A.activo) A.hud.aviso(t, s); }, d);
    if (b.piezas) { A._numero(alto(0.6), `+${b.piezas} ${PIEZAS[g].icono}`, 'av-eco'); if (!p.oficio.visto) { p.oficio.visto = true; di(`${PIEZAS[g].icono} ${PIEZAS[g].nombre}: Yago, el forjador, hace armas con ellas. Está en el camino, a las puertas de la Ciudadela`, 5.5, 900); } }
    if (jefe) { A.audio.sello(); A.hitStop = 0.16; this.cabecilla = null; A.hud.region('Cabecilla vencido', e.nombre); }
    if (b.receta) { A.audio.cristal(3); di(`📜 Receta: las armas ${FAMILIAS[b.receta].de} (${g}). Yago ya puede forjarlas`, 5, jefe ? 3600 : 500); }
    if (b.llama) { this.tJefe = 2.5; }
    const paso = RACHA.pasos.find(([k]) => k === this.racha); if (paso) { A.audio.cristal(2); di(`🔥 ${this.racha} seguidos: monedas ×${String(paso[1]).replace('.', ',')}`, 2.4); }
    const t = avanzarTarea(p, id, { cabecilla: jefe, racha: this.racha });
    if (t && tareaLista(p)) { A.audio.cristal(4); di('📜 Tarea cumplida: vuelve con Yago a cobrarla', 4, jefe ? 9200 : 1200); }
    if (jefe || b.receta || tareaLista(p)) A.guardar();
  }

  // Bajo el objetivo: la tarea de Yago y, en un coto, cuánto falta para el cabecilla y la racha
  texto() {
    if (!this.aqui) return ''; const p = this.A.partida, t = p.oficio.tarea, l = [];
    if (t) l.push(tareaLista(p) ? '📜 Vuelve con Yago a cobrar su tarea' : `${iconoTarea(t)} ${textoTarea(t, COTOS)}${t.pide > 1 ? ` (${t.n}/${t.pide})` : ''}`);
    if (this.id && cotoEn(this.A.jugador.pos.x, this.A.jugador.pos.z, 6) === this.id) {
      const vivo = this.cabecilla && !this.cabecilla.muerto, k = multRacha(this.racha);
      l.push(`👑 ${vivo ? this.cabecilla.nombre + ' anda por aquí' : `Para que salga quien manda: ${Math.min(CABECILLA, p.oficio.caza[this.id] || 0)}/${CABECILLA}`}${this.racha > 1 ? ` · 🔥 ${this.racha}${k > 1 ? ` (monedas ×${String(k).replace('.', ',')})` : ''}` : ''}`);
    }
    return l.join('\n');
  }
  // En la brújula: el cabecilla, el coto de la tarea y Yago, si espera
  marcas(add) {
    const p = this.A.partida, t = p.oficio.tarea, c = this.cabecilla;
    if (c && !c.muerto) add('cab', '👑', c.pos.x, c.pos.z);
    if (t && !tareaLista(p) && this.id !== t.coto) add('coto', iconoTarea(t), COTOS[t.coto].x, COTOS[t.coto].z);
  }
}
