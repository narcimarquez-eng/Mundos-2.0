// Los mapas que no son el reino (regiones.js): mismo juego, otro mundo. ModoRegion hereda de ModoAventura lo que es del héroe
// (moverse, pelear, hogueras, menús) y cambia lo que es del sitio: enemigos, gente, puertas, guía y mapa.
import * as THREE from 'three';
import { ModoAventura } from './aventura.js';
import { MundoAventura } from './mundo.js';
import { MAPAS, zonaDe } from './regiones.js';
import { fraseValle, DICHOS_ARMERO } from './valle.js';
import { MODELOS, cargarModelos, ModeloAnimado } from './modelos.js';
import { efectosBestias } from './enemigos.js';
import { BESTIAS, nombreBestia } from './bestiario.js';
import { GREMIOS, SECRETOS, LECCIONES, hechos, jefesVencidos, cumplido, contratoDe, avanzarContratos, pasoValle } from './gremios.js';
import { CAPITULOS, rotulo, pasoActual, diario } from './historia.js';
import { LLEGADAS, escenaLlegada } from './escenas.js';
import { CLASES, MATERIALES, claseDe, ganarMaterial, nivelGrado, armaDe } from './armaduras.js';
import { panelArmeria, panelMaestro, textoMateriales } from './gremios-escena.js';
import { MapaReino } from './mapa.js';
import { VOCES, tramo } from './ciudadanos.js';
import { DIFICULTADES } from './dificultad.js';
import { avisoGrado } from './nivel.js';
import { COLOSOS, colosoDe } from './colosos.js';
import { traerArma } from './arsenal-escena.js';
import { caeColoso, colosoVencido, nombreArma, resumenArsenal, SUELTA, TROFEOS } from './arsenal.js';

// Lo que solo existe en el reino (la Cripta, los vecinos, los favores…), aquí no hace nada
const inerte = fijos => class { constructor() { return new Proxy({ ...fijos }, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' && k !== 'then' ? () => null : undefined) }); } };
const QUIETOS = {
  Apagadas: inerte({ reto: null, objetivosLanza: () => [], alMorir: () => false, puedeRelevo: () => false, impactoLanza: () => false, texto: () => '' }),
  Vecinos: inerte({ lista: [], reunidos: false, enEscena: false }), Pastoreo: inerte({ perdidas: [], alerta: null }),
  Favores: inerte({ marcas: () => [], texto: () => '' }), Cripta: inerte({ dentro: false, fuego: 0, vencido: false, mult: () => 1 }),
  Prologo: inerte({}), Companeros: inerte({ lista: [], enMarcha: false, plaza: () => false })
};
export const ICONO = { maestro: '📜', armero: '⚒️' }, RECORTE = { radio: 1.4, alto: 1.2, distancia: { movil: 70, equilibrado: 95, cinematografico: 130 } };

export class MundoRegion extends MundoAventura {
  _montar() {
    const M = MAPAS[this.esc._mapaCronicas], p = id => this.poi(id);
    const ini = (this.esc.elementos || []).find(e => e.tipo === 'inicio') || { x: M.centro[0], z: M.centro[1] };
    this.spawn = { x: ini.x, z: ini.z, y: this.alturaEn(ini.x, ini.z) };
    this.hogueras = M.hogueras.map(([id, nombre]) => { const q = p(id); return q && { id, nombre, x: q.x, z: q.z, y: q.y }; }).filter(Boolean);
    this.cortinas = {}; this._puertasVivas = {}; this.cierre = M.cierre || null; this.muro = null;
    this.cimaY = this.spawn.y; this.duelo = null; this.arena = null;
    this.braseros = []; this.antorchas = []; this.pebeteros = []; this.cristales = []; this.nodosTotem = [];
    this._crearCofres(M.cofres.map(c => ({ ...c })));
  }
  sincronizar(p) { for (const c of this.cofres) { c.abierto = p.cofres.includes(c.id); c.tAbrir = c.abierto ? 1 : 0; c.tapaPiv.rotation.x = c.abierto ? -1.9 : 0; } this.sincronizarPuertas(p); this.sincronizarCierre(p); }
  // El recinto que se gana (regiones.js, `cierre`): tras una cortina hasta entonces
  sincronizarCierre(p) {
    const c = this.cierre; if (!c) return;
    if (c.abierto(p)) this.abrirCierre(); else if (!this.muro) this.muro = this.vfx.barreraCilindro(new THREE.Vector3(c.x, this.alturaEn(c.x, c.z) - 3, c.z), c.r, c.alto, c.color);
  }
  abrirCierre(espera = 0) { if (this.muro) { this.vfx.disolverBarrera(this.muro, espera); this.muro = null; } }
  // Las puertas que aún duermen (regiones.js, `abierta`): sin remolino y tras una cortina
  sincronizarPuertas(p) {
    for (const d of MAPAS[this.esc._mapaCronicas].puertas) {
      const q = d.abierta && this.poi(d.poi); if (!q) continue;
      const si = d.abierta(p), v = this.cortinas[d.a];
      if (!si && !v) this.cortinas[d.a] = { b: this.vfx.barreraCilindro(new THREE.Vector3(q.x, q.y - 1.5, q.z), 3.8, 9, '#bfe8ff'), x: q.x, z: q.z, r: 3.8 };
      else if (si && v) { this.vfx.disolverBarrera(v.b); delete this.cortinas[d.a]; }
      if (this._puertasVivas[d.a] !== si) { const portal = this._portal(q); if (portal) { portal(si, this._puertasVivas[d.a] === undefined); this._puertasVivas[d.a] = si; } }
    }
  }
  sincronizarVelos() { return []; }
  abrirUmbral() {} cerrarArena() {} callar() {}
  limitar(pos) {
    let empuje = false;
    for (const v of Object.values(this.cortinas)) { const dx = pos.x - v.x, dz = pos.z - v.z, d = Math.hypot(dx, dz), R = v.r + 0.5; if (d < R) { const k = R / (d || 1); pos.x = v.x + (d ? dx * k : R); pos.z = v.z + dz * k; empuje = true; } }
    if (this.muro) { const c = this.cierre, dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz) || 1, R = c.r + 0.6; if (d < R) { pos.x = c.x + dx / d * R; pos.z = c.z + dz / d * R; empuje = this.tocaMuro = true; } }
    return empuje;
  }
  interactuable(pos) {
    let m = null, bd = 1e9; const E = '<span class="av-tecla">E</span> ', prueba = (q, max, o) => { const d = Math.hypot(q.x - pos.x, q.z - pos.z); if (d < max && d < bd) { bd = d; m = o; } };
    for (const h of this.hogueras) prueba(h, 4.2, { tipo: 'hoguera', h, texto: `${E}Descansar en la ${h.nombre}` });
    for (const c of this.cofres) if (!c.abierto) prueba(c, 2.8, { tipo: 'cofre', c, texto: E + 'Abrir el cofre' });
    return m;
  }
  impactoLanza() { return false; }
  objetivosLanza() { return []; }
  actualizar(dt) { this.t += dt; this._actualizarCofres(dt); }
}

export class ModoRegion extends ModoAventura {
  constructor(ctx) {
    super(ctx);
    document.body.classList.add('en-otro-mapa'); // sin los tres Sellos en pantalla
    this.R = MAPAS[ctx.lugar]; this.maestros = [];
    this._listaTipos = [...new Set(this.R.bestias.map(b => b[0]))];
    for (const h of this.R.gente) if (h.voz) VOCES[h.id] = h.voz; // sus voces, con las de la Ciudadela
  }
  _lugar() { return this.ctx.lugar; }
  _mapa() { return { ruta: new URL(this.R.blueprint, import.meta.url).href, id: 'aventura-cronicas-' + this.ctx.lugar, cargando: this.R.nombre + '…', titulo: this.R.nombre, despierta: 'Despiertas junto a la puerta' }; }
  // solo lo de aquí: el héroe, el poni, sus enemigos y quienes dirigen los gremios
  async _pedirModelos() {
    const c = colosoDe(this.ctx.lugar), [m, arma] = await Promise.all([this._modelosRegion(), c && traerArma(COLOSOS[c].arma, 'mandoble')]); this._armaColoso = arma; return m; // la que lleva clavada, lista desde el principio
  }
  _modelosRegion() { return cargarModelos(null, [this._vestido, 'poni', ...this._listaTipos, ...this.R.gente.filter(h => h.viste).map(h => 'conjunto_' + h.viste)].filter(k => MODELOS[k]), false); }
  _piezas() { this.ctx.getEsc()._mapaCronicas = this.ctx.lugar; return { Mundo: MundoRegion, ...QUIETOS }; }
  _muestras(g) { if (this._armaColoso) { const o = this._armaColoso.clone(); o.position.set(0, -500, 0); g.add(o); } g.add(efectosBestias(this.enemigos).muestra(this._listaTipos)); this._ponerMaestros(); }
  _trasMuestras() { this.enemigos.habilidades.recoger(); }
  _zona(x, z) { return zonaDe(this.ctx.lugar, x, z); }
  _inicioPoni() { return this.R.poni; }
  _vista() { const v = this.R.vista, y = this.mundo.spawn.y; return { ...v, alto: y + v.alto, mira: [v.x, y + 4, v.z] }; }
  _saludo() { this._primera = !this.partida.llegada && !this.partida.jefeDerrotado && !hechos(this.partida, claseDe(this.personaje)); this._capVisto = undefined; setTimeout(() => { if (this.activo && this.estado === 'juego') this.hud.aviso(this.R.llega, 3.4); }, 4600); } // tras el nombre de la zona
  _botin(c) { this._material(c.material, c.n); if (c.ecos) this._ganarEcos(c.ecos); this.hud.aviso(`${MATERIALES[this._cual(c.material)].icono} ${c.n} de ${MATERIALES[this._cual(c.material)].nombre.toLowerCase()} y ${c.ecos} ❖`, 3); }
  _material(id, n) { ganarMaterial(this.partida, this._cual(id), n); }
  _cual(id) { return id === 'propio' ? CLASES[claseDe(this.personaje)].material : id; } // el del gremio del héroe

  _patch() {}       // el cielo del alba y los pilares de los Sellos son del reino
  _crearPilar() {}

  // ---- Enemigos ----
  _poblarEnemigos() {
    this.enemigos.quitarTodos(); this.fijado = null; this.jefe = null;
    for (const [tipo, x, z, n] of this.R.bestias) {
      if (!this.enemigos.modelos[tipo] || (BESTIAS[tipo].jefe && this._yaCayo(tipo))) continue;
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + x, r = n > 1 ? 3.4 : 0; this.enemigos.crear(tipo, x + Math.cos(a) * r, z + Math.sin(a) * r, {}); }
    }
  }
  _yaCayo(tipo) { return BESTIAS[tipo].coloso ? colosoVencido(this.partida, tipo) : this._jefeCaido(tipo); }
  _jefeCaido(tipo) { return Object.keys(GREMIOS).some(c => GREMIOS[c].contratos.some((k, i) => k.pide.tipo === tipo && (hechos(this.partida, c) > i || (contratoDe(this.partida, c) === k && cumplido(this.partida, c))))); }
  _poblarNoche() {}
  _bestiaMuerta(e) {
    const s = e.def.suelta;
    if (s && !e.secuaz) { this._material(s[0], s[1]); const l = this._v1.copy(e.pos); l.y += 0.6; this._numero({ ...e, pos: l }, `+${s[1]} ${MATERIALES[this._cual(s[0])].icono}`, 'av-eco'); }
    if (e.def.jefe) { this.audio.sello(); this.hitStop = 0.2; this.camAv.sacudir(1); this.enemigos.retirar(q => q.secuaz === e); }
    for (const a of avanzarContratos(this.partida, e.tipo)) {
      const G = GREMIOS[a.clase];
      if (!a.listo) { this.hud.aviso(`«${a.contrato.nombre}»: ${a.n} de ${a.contrato.pide.n}`, 2); this.audio.ui(); continue; }
      this.audio.sello(); this.hud.region('Contrato cumplido', a.contrato.nombre); this.hud.destelloObjetivo();
      setTimeout(() => { if (this.activo) this.hud.aviso(`Vuelve con ${G.maestro.corto} a ${G.nombre}`, 3.4); }, 3200);
    }
    if (e.def.coloso) this._colosoCaido(e);
    if (e.def.jefe || e.def.suelta[1] > 1) this.guardar();
  }

  // ---- Colosos (colosos.js) ----
  _sucesoColoso(e, que) {
    const C = COLOSOS[e.tipo], di = (t, d = 3) => this.hud.aviso(t, d);
    if (que === 'despierta') { this.enemigos.duelo = e; this._desmontar(); this.hud.region(C.nombre, C.ruge); this.audio.setAmbiente({ tension: 1 }); const pide = avisoGrado(this.partida, C.pide); setTimeout(() => { if (this.activo && !e.muerto) di(pide || 'De pie es duro como el sitio donde lo enterraron. No pares de darle hasta que doble la rodilla', 4.6); }, 3600); }
    else if (que === 'rodilla') { this.hitStop = 0.14; di('¡Ha doblado la rodilla! Ahora', 2.2); }
    else if (que === 'vuelve') { this.enemigos.duelo = null; this.audio.setAmbiente({ tension: 0 }); this.hud.jefe(null); di(`${C.corto} vuelve a tumbarse`); }
  }
  _colosoCaido(e) {
    const C = COLOSOS[e.tipo], p = this.partida, l = caeColoso(p, e.tipo), r = resumenArsenal(p);
    this.enemigos.duelo = null; this.audio.setAmbiente({ tension: 0 }); this.hud.region(`${C.corto} descansa`, `Le arrancas del lomo ${nombreArma(C.arma, armaDe(p, this.personaje)).replace(/^./, c => c.toLowerCase())}`);
    this._estrenarArmas(l, 4800);
    setTimeout(() => { if (this.activo && r.colosos < 4) this.hud.aviso(`Colosos vencidos: ${r.colosos} de 4`, 3); }, 5000 + l.length * 5400);
  }

  // La cortina del recinto: qué falta para abrirla, y la cámara cuando se abre. dy, dz: desde dónde mira
  _avisarCierre() {
    const M = this.mundo; if (!M.tocaMuro) return;
    M.tocaMuro = false; if (this._tMuro > this.partida.tiempoJuego) return;
    this._tMuro = this.partida.tiempoJuego + 6; this.audio.error(); this.hud.aviso(M.cierre.dice(this.partida), 3.4);
  }
  _verAbrirse(dy, dz) {
    const { x, z } = this.mundo.cierre, y = this.E.alturaEn(this.esc, x, z); this._desmontar(); this.estado = 'cine'; this.fijado = null; this.hud.cine(true); this.j.iframes = 99;
    this.mundo.abrirCierre(1.8); this.camAv.iniciarCinematica(new THREE.Vector3(x + 14, y + dy, z + dz), new THREE.Vector3(x, y + 6, z), 1.6, 3.4);
    this._alFinCine = () => { this._poblarEnemigos(); this.hud.destelloObjetivo(); };
  }

  // ---- Gente ----
  _modelosDeGente() { return new Set(this.R.gente.map(h => h.modelo).filter(Boolean)); }
  _poblarCiudad() {
    this._tramoGente = tramo(this.partida); // aquí la gente no depende de los Sellos
    for (const h of this.R.gente) if (h.modelo && this._modelosGente[h.modelo] && !this.gente.lista.some(q => q.id === h.id)) this.gente.poner({ ...h, datos: this._modelosGente[h.modelo] });
  }
  // Quienes dirigen los gremios: con su armadura, quietos en la plaza
  _ponerMaestros() {
    for (const h of this.R.gente) {
      const datos = h.viste && this.modelos['conjunto_' + h.viste]; if (!datos) continue;
      const m = new ModeloAnimado(datos), y = this.E.alturaEn(this.esc, h.x, h.z), yaw = Math.atan2(h.mira[0] - h.x, h.mira[1] - h.z);
      m.raiz.position.set(h.x, y, h.z); m.raiz.rotation.y = yaw; m.raiz.userData.recorte = RECORTE; m.reproducir('Idle'); m.actualizar(Math.random() * 3);
      this.scene.add(m.raiz); this.maestros.push({ ...h, y, m, yaw, yaw0: yaw });
    }
  }
  _actualizarGente(dt) {
    super._actualizarGente(dt);
    const p = this.jugador.pos;
    for (const h of this.maestros) {
      const d = Math.hypot(h.x - p.x, h.z - p.z); if (d > 130) continue;
      const obj = d < 7 ? Math.atan2(p.x - h.x, p.z - h.z) : h.yaw0, g = Math.atan2(Math.sin(obj - h.yaw), Math.cos(obj - h.yaw));
      h.yaw += g * (1 - Math.exp(-4 * dt)); h.m.raiz.rotation.y = h.yaw; h.m.actualizar(dt);
      if (d < 0.75) { const k = 0.75 / (d || 1); p.x = h.x + (p.x - h.x) * k; p.z = h.z + (p.z - h.z) * k; }
    }
  }
  _decir(h, parar) {
    const s = this._dichos[h.id] || (this._dichos[h.id] = { n: 0 }), t = fraseValle(h, hechos(this.partida, h.aldea), s.n++);
    if (t) this._dice(h, t, parar); else s.t = this.gente.t;
  }
  _interactuable() {
    const p = this.jugador.pos, m = this.mundo.interactuable(p), E = '<span class="av-tecla">E</span> ';
    if (m) return m;
    const pt = this._puerta(p); if (pt) return pt;
    if (!this.jugador.montado) {
      const q = this.maestros.find(h => Math.hypot(h.x - p.x, h.z - p.z) < 3.4); if (q) return { tipo: 'maestro', h: q, texto: `${E}Hablar con ${q.nombre.split(',')[0]}` };
      const a = this.gente.cerca(p, 3.2, h => h.oficio === 'armero'), g = a || this.gente.cerca(p, 2.3);
      if (a) return { tipo: 'armero', h: a, texto: `${E}Forjar con ${a.nombre.split(',')[0]}` };
      if (g && !(this._dicho && this._dicho.h === g) && g.frases) return { tipo: 'gente', h: g, texto: `${E}Hablar con ${g.nombre.split(',')[0]}` };
      if (this.poni && this.poni.distancia(p) < 3.2) return { tipo: 'poni', texto: E + 'Montar' };
    }
    return null;
  }
  _usar() {
    const o = this._interactuable(); if (!o) return;
    if (o.tipo === 'maestro') { panelMaestro(this, o.h); return; }
    if (o.tipo === 'gente') { this._decir(o.h, true); return; }
    if (o.tipo === 'armero') {
      const d = DICHOS_ARMERO[o.h.id], si = nivelGrado(this.partida, o.h.aldea) > 0; this.gente.hablar(o.h, 3, true);
      this.audio.voz('vecino', si ? d.con : d.sin, o.h.voz, { urgente: true });
      panelArmeria(this, () => this.reanudar(), { clase: o.h.aldea, nombre: o.h.nombre, dicho: si ? d.con : d.sin, forja: d.forja }); return;
    }
    super._usar();
  }

  // ---- Guía, mapa y diario ----
  // Lo que toca aquí. Si la historia sigue en el reino, la guía lleva a la puerta, salvo que haya un contrato en marcha
  _paso() {
    const p = this.partida, a = pasoActual(p), g = !p.libre && a && a.cap.entreno, s = pasoValle(p, this.personaje, g), n = jefesVencidos(p);
    if (g && n && a.cap.marca && (!s || s.va === 'maestro') && !Object.values(p.gremios).some(d => d.activo)) return { clase: '', va: 'puerta', cap: a.cap, texto: 'Vuelve al reino por la puerta: con la marca, la cúpula se abrirá', aparte: 'Sin el grado A será durísimo: el diario te deja volver a entrenar' };
    if (g && jefesVencidos(p) && a.cap.marca && s && !Object.values(p.gremios).some(d => d.activo)) return { ...s, cap: a.cap, aparte: 'O vuelve ya al reino: con la marca, la cúpula se abrirá (☠ sin el grado A)' };
    if (!a || p.libre || a.paso.destino.tipo === 'puerta' || Object.values(p.gremios).some(d => d.activo)) return s && { ...s, cap: a && a.cap.gremios && !p.libre ? a.cap : null };
    if (a.n === CAPITULOS.length - 1) return { clase: '', va: 'puerta', cap: a.cap, texto: 'Vuelve al reino por la puerta: la cúpula de la cumbre se abrirá', aparte: n < 3 ? `Si quieres: los otros gremios también saben algo del Guardián Colosal (${n}/3)` : !p.corro.jefe && s && s.va === 'corro' ? `Si quieres: ${s.texto[0].toLowerCase()}${s.texto.slice(1)}` : '' };
    const q = a.paso.texto(p);
    return { clase: '', va: 'puerta', cap: a.cap, texto: `Vuelve al reino por la puerta de piedra. ${q}`, aparte: s ? `Si quieres: ${s.texto[0].toLowerCase()}${s.texto.slice(1)}` : '' };
  }
  // Lo que se caza para un arma (arsenal.js), en los mapas de las lecciones: null si no toca o no está aquí
  _caza() { const p = this.partida, a = pasoActual(p), s = pasoValle(p, this.personaje, !p.libre && a && a.cap.entreno); return s && s.caza && TROFEOS[s.caza].caza === this.ctx.lugar ? { ...s, va: 'caza', cap: null } : null; }
  _destino() {
    const s = this._paso(); if (!s) return null;
    if (s.caza) {
      const J = this.jugador.pos, q = this.R.sitios && this.R.sitios[s.va]; if (s.va === 'caza' || (q && Math.hypot(q[0] - J.x, q[1] - J.z) < 90)) { const e = this.enemigos.masCercano(J, s.va === 'caza' ? 999 : 90, e => (SUELTA[e.tipo] || [])[0] === s.caza && !e.def.coloso); if (e) return { x: e.pos.x, z: e.pos.z, icono: '⚔' }; }
      if (s.va === 'caza') return null; if (q) return { x: q[0], z: q[1], icono: '⚔' };
    }
    if (s.va === 'puerta') { const q = this.mundo.poi(this.R.puertas[0].poi); return q && { x: q.x, z: q.z, icono: '⛩' }; }
    const L = LECCIONES.find(q => q.id === s.va);
    if (L) { const q = this.mundo.poi(this.R.puertas.find(d => d.a === L.id).poi); return q && { x: q.x, z: q.z, icono: L.icono }; }
    if (s.va === 'armero') { const h = this.gente.lista.find(q => q.aldea === s.clase && q.oficio === 'armero') || this.R.gente.find(q => q.aldea === s.clase && q.oficio === 'armero').sitios[0]; return { x: h.x, z: h.z, icono: ICONO.armero }; }
    if (s.va === 'maestro') { const h = this.R.gente.find(q => q.aldea === s.clase && q.oficio === 'maestro'); return { x: h.x, z: h.z, icono: ICONO.maestro }; }
    const k = contratoDe(this.partida, s.clase) || GREMIOS[s.clase].contratos[0], [x, z] = this.R.sitios[s.va], J = this.jugador.pos;
    const e = Math.hypot(x - J.x, z - J.z) < 90 && this.enemigos.masCercano(J, 90, q => (this.partida.gremios[s.clase].activo ? q.tipo === k.pide.tipo : !q.def.jefe)); // cerca, al más próximo
    return e ? { x: e.pos.x, z: e.pos.z, icono: '⚔' } : { x, z, icono: '⚔' };
  }
  _actualizarGuia(dt) {
    this.mundo.sincronizarPuertas(this.partida);
    const s = this._paso(), paso = s ? s.clase + s.va + s.texto : 'fin', a = pasoActual(this.partida), cap = a ? a.n : null;
    if (this.estado === 'juego') {
      if (this._primera && LLEGADAS[this.ctx.lugar]) { this._primera = false; this.partida.llegada = true; this._escena(escenaLlegada(this.ctx.lugar, claseDe(this.personaje)), () => this.hud.destelloObjetivo()); return; }
      // un capítulo que acaba aquí: el siguiente se cuenta al volver al reino (aventura.js, comenzar)
      if (this._capVisto !== undefined && cap !== this._capVisto && a) { this.partida.verCap = cap; this.audio.sello(); this.hud.region(rotulo(a.cap), a.cap.nombre); this.guardar(); }
      this._capVisto = cap;
    }
    if (this.estado === 'juego' && paso !== this._pasoVisto) { if (this._pasoVisto !== undefined) this.hud.destelloObjetivo(); this._pasoVisto = paso; this._tDestino = 0; }
    if ((this._tDestino = (this._tDestino || 0) - dt) <= 0) { this._tDestino = 0.25; const d = this._destino(); this._destinoGuia = d && Object.assign(d, { y: this.E.alturaEn(this.esc, d.x, d.z) }); }
    this.guia.actualizar(dt, this.estado === 'cine' ? null : this._destinoGuia, this.jugador.pos);
  }
  _objetivo() {
    const s = this._paso();
    return [s && s.cap ? `${s.cap.num} · ${s.cap.nombre}` : this.R.nombre, s ? s.texto : 'Los tres gremios están en paz. Vuelve cuando quieras', [s && s.aparte, textoMateriales(this.partida)].filter(Boolean).join('\n')];
  }
  _marcas(add, p, dg) {
    const P = this.partida, cerca = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r;
    if (P.marca) add('marca', '📍', P.marca.x, P.marca.z);
    for (const h of this.mundo.hogueras) if (P.hogueras.includes(h.id)) add('h-' + h.id, '🕯️', h.x, h.z, true);
    for (const c of this.mundo.cofres) if (!c.abierto && cerca(c, 70)) add('c-' + c.id, '◈', c.x, c.z);
    for (const h of this.maestros) if (cerca(h, 130)) add('m-' + h.id, ICONO.maestro, h.x, h.z);
    for (const h of this.gente.lista) if (h.oficio === 'armero' && !h.dentro && cerca(h, 130)) add('a-' + h.id, ICONO.armero, h.x, h.z, true);
    for (const e of this.enemigos.lista) if (e.def.jefe && !e.muerto && cerca(e.pos, 110)) add('j-' + e.tipo, e.def.coloso ? '🗿' : '☠', e.pos.x, e.pos.z);
    for (const q of this.R.puertas) { const s = this.mundo.poi(q.poi); if (s && (!q.abierta || q.abierta(P))) add('p-' + q.a, '⛩', s.x, s.z, true); }
  }
  mostrarMapa(volver, hoguera) {
    this.estado = 'pausa'; this._soltarPuntero();
    if (!this.mapa) this.mapa = new MapaReino(this.E, this.esc, this.R.zonas);
    const p = this.partida, ju = this.jugador, yo = { x: ju.pos.x, z: ju.pos.z, yaw: ju.yaw }, dg = this._destino(), visto = q => { const r = this._zona(q.x, q.z); return !!r && p.regiones.includes(r.id); }, l = [];
    for (const h of this.mundo.hogueras) if (p.hogueras.includes(h.id)) l.push({ id: h.id, tipo: 'hoguera', icono: '🕯️', x: h.x, z: h.z, nombre: h.nombre });
    for (const h of this.R.gente) if (ICONO[h.oficio] && !(dg && Math.hypot((h.x ?? h.sitios[0].x) - dg.x, (h.z ?? h.sitios[0].z) - dg.z) < 3)) l.push({ id: h.id, tipo: 'vecino', icono: ICONO[h.oficio], x: h.x ?? h.sitios[0].x, z: h.z ?? h.sitios[0].z, nombre: h.nombre });
    for (const c of this.mundo.cofres) if (c.abierto || visto(c)) l.push({ id: c.id, tipo: 'cofre', icono: '◈', x: c.x, z: c.z, nombre: 'Cofre', hecho: c.abierto });
    for (const [t, x, z] of this.R.bestias) if (BESTIAS[t].jefe && (visto({ x, z }) || this._yaCayo(t))) l.push({ id: t, tipo: 'campeon', icono: BESTIAS[t].coloso ? '🗿' : '☠', x, z, nombre: COLOSOS[t] ? COLOSOS[t].nombre : nombreBestia(t), hecho: this._yaCayo(t) });
    for (const q of this.R.puertas) { const s = this.mundo.poi(q.poi); if (s) l.push({ id: 'p-' + q.a, tipo: 'saco', icono: '⛩', x: s.x, z: s.z, nombre: q.texto }); }
    if (this.poni && !ju.montado) l.push({ id: 'poni', tipo: 'saco', icono: '🐴', x: this.poni.pos.x, z: this.poni.pos.z, nombre: 'Poni' });
    if (this._enMapa) this._enMapa(l);
    if (dg) l.push({ id: 'destino', tipo: 'destino', icono: dg.icono, x: dg.x, z: dg.z, nombre: this._objetivo()[1] });
    const filas = this._filasMapa ? this._filasMapa() : Object.keys(GREMIOS).map(c => `<li><span>${c === claseDe(this.personaje) ? '★' : '·'}</span> ${GREMIOS[c].nombre} <b>${hechos(p, c)}/${GREMIOS[c].contratos.length}</b></li>`).join('');
    this.hud.panel(this.R.nombre, `<div class="av-m"><div class="av-m-caja"></div><div class="av-m-lado"><p class="av-m-info">${hoguera ? 'Toca una hoguera 🕯️ para viajar.' : 'Toca el mapa para poner una marca 📍 en la brújula; tócala para quitarla.'}</p><ul>${filas}<li><span>🕯️</span> Hogueras <b>${p.hogueras.length}/${this.mundo.hogueras.length}</b></li></ul></div></div>`, [
      { texto: 'Cerrar', accion: volver }, { texto: this.mapa.cerca ? 'Alejar' : 'Acercar', secundario: true, accion: () => { boton.textContent = this.mapa.acercar(caja, yo) ? 'Alejar' : 'Acercar'; } }
    ], 'av-p-mapa');
    const raiz = this.hud.$.caja, caja = raiz.querySelector('.av-m-caja'), info = raiz.querySelector('.av-m-info'), boton = raiz.querySelectorAll('.av-acciones button')[1];
    raiz.querySelector('.av-m-lado').appendChild(raiz.querySelector('.av-acciones'));
    const marcar = q => { p.marca = q; this.audio.ui(); this.guardar(); pintar(); };
    const pintar = () => this.mapa.montar(caja, { partida: p, marcadores: l, jugador: yo,
      alTocar: (x, z) => { if (!hoguera) marcar(p.marca && Math.hypot(p.marca.x - x, p.marca.z - z) < 24 ? null : { x: Math.round(x), z: Math.round(z) }); },
      alMarcador: m => {
        const q = hoguera && m.tipo === 'hoguera' && m.id !== hoguera.id && this.mundo.hogueras.find(h => h.id === m.id);
        if (q) { this._viajar(q); return; }
        info.textContent = m.nombre; if (!hoguera && !m.hecho) marcar({ x: Math.round(m.x), z: Math.round(m.z) });
      } });
    pintar();
  }
  mostrarDiario(volver) {
    this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    const p = this.partida, orden = Object.keys(GREMIOS).sort((a, b) => (b === claseDe(this.personaje)) - (a === claseDe(this.personaje)));
    const html = orden.map(c => {
      const n = hechos(p, c), d = p.gremios[c], G = GREMIOS[c];
      return `<section class="av-actual"><h4>${G.nombre} · ${CLASES[c].nombre}${n >= G.contratos.length ? ' ✓' : ''}</h4><ul>${G.contratos.map((k, i) => i > n || (i === n && !d.activo) ? '' : `<li${i < n ? '' : ' class="av-ahora"'}>${k.nombre}${i < n ? '' : `. ${k.texto} (${Math.min(d.n, k.pide.n)}/${k.pide.n})`}</li>`).join('')}${n < G.contratos.length && !d.activo ? `<li class="av-falta">${G.maestro.nombre}, tiene trabajo para ti</li>` : ''}</ul></section>`;
    }).join('');
    const suyos = diario(p).filter(c => c.gremios && c.estado !== 'oculto'), cap = p.libre ? null : suyos.find(c => c.estado === 'actual') || suyos.at(-1), sabe = p.jefeDerrotado ? [] : Object.keys(SECRETOS).filter(c => hechos(p, c) >= 3); // la historia y lo que se sabe del Guardián
    const historia = (cap ? `<section><h4>Capítulo ${cap.num} · ${cap.nombre}${cap.estado === 'hecho' ? ' ✓' : ''}</h4><p>${cap.intro}</p></section>` : '') + (sabe.length ? `<section><h4>Secretos del Guardián Colosal (${sabe.length}/3)</h4><ul>${sabe.map(c => `<li>${SECRETOS[c].icono} ${SECRETOS[c].nombre}. ${SECRETOS[c].efecto}</li>`).join('')}</ul></section>` : '');
    this.hud.panel('Contratos', `<div class="av-d">${historia}${html}<section><h4>Materiales</h4><p>${Object.entries(MATERIALES).map(([k, m]) => `${m.icono} ${m.nombre}: ${p.materiales[k]}`).join(' · ')}</p></section></div>`, [{ texto: 'Cerrar', accion: volver }, { texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(volver) }], 'av-p-diario');
  }

  _actualizarSonidos(dt) {
    const L = this.audio.lugares; if (!L) return;
    if (this._sonidosDe !== L) {
      this._sonidosDe = L; L.poner({ id: 'grillos', tipo: 'grillos', volumen: 0.16, k: 0 }); L.preparar(['martillo']);
      for (const h of this.mundo.hogueras) L.poner({ id: 'f-' + h.id, tipo: 'fuego', x: h.x, z: h.z, alcance: 17, volumen: 0.5 });
      for (const z of this.R.zonas) if (z.gremio) L.poner({ id: 'gentio_' + z.id, tipo: 'gentio', x: z.x, z: z.z, alcance: 46, volumen: 0.16 });
    }
    if ((this._tSonidos = (this._tSonidos || 0) - dt) <= 0) { this._tSonidos = 0.5; const n = this.ciclo.esNoche, pelea = this._tPelea > 0; L.nivel('grillos', n && !pelea ? 1 : 0); for (const z of this.R.zonas) if (z.gremio) L.nivel('gentio_' + z.id, n || pelea ? 0 : 1); }
    for (const q of L.voces.keys()) { const h = this.gente.lista.find(x => x.id === q); if (h) L.mover(q, h.x, h.z); }
    const v = this.camara.getWorldDirection(this._v2), p = this.jugador.pos;
    L.actualizar({ x: p.x, z: p.z, rumbo: Math.atan2(v.x, v.z) });
  }
  _campanas() {}
  salir() { for (const h of this.maestros) { this.scene.remove(h.m.raiz); h.m.destruir(); } this.maestros.length = 0; super.salir(); }
}
