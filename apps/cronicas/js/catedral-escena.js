// La Catedral Hundida, en la isla de Claraluz: la de los antiguos vidrieros, que se fue al fondo del lago una noche. En tres salas hay una
// vidriera apagada, un foco y sus cristales (js/espejos.js): girándolos, la luz llega hasta ella y el mundo recupera un color de verdad
// (coloresDe, natal.js). En la nave espera Nerthul, el Pescador de Colores: solo se le hace daño desde el charco de luz del color que lleva en
// el farol (bestias-ia.js, filtroCoraza → farol). Vencido, Lyra teje el centro del rosetón y vuelve la luz. Lo común está en
// mazmorra-natal.js; las reglas y la gente, en natal.js; los pasos, en origenes.js. En paz, solo rondan las ratas del farol.
import * as THREE from 'three';
import { E_ } from './mazmorra-escena.js';
import { MazmorraNatal } from './mazmorra-natal.js';
import { VIDRIOS, COLORES, CHARCO, charcos, centroDe } from './natal.js';
import { tocarMarca } from './origenes.js';
import { ESCENAS } from './escenas.js';
import { BESTIAS } from './bestiario.js';
import { marear } from './bestias-ia.js';
import { metal, halo, malla } from './guardia-escena.js';
import { tender, trazar, girar } from '../../../js/espejos.js';
import { HazLuz } from '../../../js/haz-luz.js';
import { crearVidriera } from '../../../js/geo/vidriera.js';

const VIOLETA = '#b48cff', ALTO = 1.32, FIRME = 0.55; // m a los que va la luz, y s que ha de quedarse quieta en la vidriera
const DATOS = {
  plano: new URL('../mundo/catedral-hundida.plano.json', import.meta.url).href, color: VIOLETA, polvo: '#a8b8d8', toques: 'luces',
  bajando: 'Bajando a la catedral', falla: 'El agua no te ha dejado bajar: vuelve a intentarlo', salir: 'Salir a la isla', reja: 'Abrir la sacristía', falta: 'La sacristía: falta la llave',
  sinLlave: 'La sacristía está cerrada. La llave está en otra sala', hallada: 'La llave de la sacristía', leyenda: '💠 vidriera · ◈ cofre',
  abre: 'Los vidrios de la puerta se tiñen un instante, y se abre sola', escuchar: 'Escuchar tras el vidrio', tapada: 'Una puerta de vidrios grises. Detrás se oye agua, y algo grande que respira',
  ultimo: 'Aquí abajo aún queda luz, pero perdida. Hay que llevarla a donde hace falta', consuelo: 'La nave está encendida. Solo quedan las ratas del farol',
  oleada: 'Han visto el violeta. Vienen todas a la vez', tras: 'La nave se ha abierto. Al fondo, muy arriba, una luz cambia de color', fin: ['El farol se apaga', 'No huye. Se queda mirando el rosetón, como quien espera'],
  otraVez: 'Has caído. El agua te ha dejado en la entrada', despierta: 'Despiertas en la entrada de la catedral', enDuelo: 'Ponte en el charco de luz del color de su farol: desde ahí sí le duele',
  donde: { sima: ['La Flor de Vidrio', 'Se cerró para que nadie se llevara lo de dentro'], sala: ['La Nave', 'Aquí cabía el pueblo entero'] }, calma: 'Lo que el agua no se llevó', quieta: 'Todo está en su sitio, y encendido'
};

export class Catedral extends MazmorraNatal {
  constructor(A, mapa = A.ctx.lugar) { super(A, mapa, DATOS); this.juegos = []; this.luces = []; this.telar = null; this.luzNave = null; this.farol = null; }
  _crearTapon() { return emplomado(3.1, 3.5); }
  _cierre() { return emplomado(3, 3.1, true); }
  _agarre() { return florDeVidrio(); }
  _aprieta(k, ve) { const g = this.agarre; g.visible = ve; for (const p of g.userData.petalos) p.rotation.x = 0.1 + (1 - k) * 1.25; }
  _tapada() { this.A.audio.cristal(0); }

  _montarSuyo(maz) {
    // la pelea y la guía, en mitad de la nave, donde no hay columnas
    const c = centroDe(this.sala); this.mitad = { ...c, z: c.z - 11 }; this.centroSala = this._enSuelo(this.mitad);
    const ini = maz.punto(maz.plano.puntos.inicio), orden = this.salas.map((e, i) => { const r = maz.ruta(ini, maz.punto(centroDe(e))) || []; let l = 0; for (let k = 1; k < r.length; k++) l += Math.hypot(r[k].x - r[k - 1].x, r[k].z - r[k - 1].z); return { i, l }; }).sort((a, b) => a.l - b.l).map(q => q.i);
    const bronce = metal('#a88a52', { roughness: 0.45, emissive: '#3a2a12' }), piedra = new THREE.MeshStandardMaterial({ color: '#57524c', roughness: 0.95, emissive: '#14120f', emissiveIntensity: 0.6 });
    this.juegos = this.salas.map((e, n) => this._montarJuego(maz, e, n, orden.indexOf(n) + 1, bronce, piedra));
    this.luces = COLORES.map(q => { const l = charco(q.color); this._pon(l.g); l.g.visible = false; return l; }); this.farol = this._pon(halo(1.15)); this.farol.visible = false;
    const t = this._enSuelo({ ...c, z: c.z - 24 }); this.telar = { ...telar(bronce, piedra), x: t.x, y: t.y, z: t.z }; this.telar.g.position.copy(t); this._pon(this.telar.g); this.luzNave = null;
  }
  _enSuelo(q) { const p = this.maz.punto(q); p.y = this.maz.alturaSueloBajo(p.x, p.y + 1.4, p.z, 0.3, 1.4).altura; return p; }

  // Foco, cristales y vidriera de una sala. n: qué sala (y qué color); cuantos: cristales, uno más en cada sala según se va llegando
  _montarJuego(maz, e, n, cuantos, bronce, piedra) {
    const O = maz.origen, y = maz.punto(centroDe(e)).y, h = y - O.y + ALTO, R = maz.rej, r = e.rects[0], puertas = R.puertas.filter(q => (q.lados || []).includes(e.id));
    const libre = (a, b) => R.libre(a.x, h, a.z, b.x, h, b.z), vale = (x, z) => {
      const p = { x, y: y - O.y, z }; if (R.resolver(p, null, { radio: 0.85 }).choco || puertas.some(q => Math.hypot(q.x - x, q.z - z) < 2.6) || maz.plano.puntos.cofres.some(q => q.e === e.id && Math.hypot(q.x - x, q.z - z) < 2.4)) return false;
      const s = R.suelo(x, y - O.y, z); return !!s && s.espacio === e && Math.abs(s.altura - (y - O.y)) < 0.05;
    };
    let j = null; for (let k = cuantos; k > 0 && !j; k--) for (let s = 1; s < 5 && !j; s++) j = tender(r, k, { semilla: 90 + n * 17 + s * 101, libre, vale, max: 9.5 });
    const L = { n, sala: e.id, y, color: COLORES[n].color, t: 0, k: 0, visto: '', j, sucio: true };
    L.reglas = { libre, tope: (p, dx, dz) => { const g = R.rayo(p.x, h, p.z, dx, 0, dz, 24); return g ? Math.max(0.6, g.t - 0.05) : 24; } };
    const en = (g, q) => { g.position.set(q.x + O.x, y, q.z + O.z); this._pon(g); return g; };
    const f = foco(bronce, piedra, L.color); en(f.g, j.foco); f.g.rotation.y = j.foco.rumbo * Math.PI / 4; L.foco = f;
    L.cristales = j.cristales.map(c => { const p = prisma(bronce, piedra, L.color); en(p.g, c); p.gira.rotation.y = c.rumbo * Math.PI / 4; return Object.assign(p, { c, de: c.rumbo, meta: c.rumbo * Math.PI / 4, x: c.x + O.x, y, z: c.z + O.z }); });
    const u = j.cristales.at(-1), g = crearVidriera({ id: 'v' + n, x: 0, z: 0, props: { estilo: 'ojival', alto: Math.min(4.4, e.alto - 0.9), dibujo: n, piedra: 'granito', encendido: false, semilla: 5 + n } }, {}); en(g, j.meta); g.rotation.y = u.bien * Math.PI / 4;
    g.traverse(o => { if (o.isMesh && o.material.name !== 'vidriera') { o.material = o.material.clone(); o.material.color.multiplyScalar(0.5); } }); L.vidriera = { g, x: j.meta.x + O.x, y, z: j.meta.z + O.z };
    L.haz = new HazLuz({ color: L.color, tramos: cuantos + 1 }); this._pon(L.haz.malla); L.brillo = halo(0.8); L.brillo.material.color.set(L.color); this._pon(L.brillo); return L;
  }
  _solidos() {
    const l = []; for (const q of this.juegos) { for (const c of q.cristales) l.push({ x: c.x, y: q.y, z: c.z, r: 0.6 }); l.push({ x: q.foco.g.position.x, y: q.y, z: q.foco.g.position.z, r: 0.65 }); const v = q.vidriera, a = v.g.rotation.y; for (const s of [-0.65, 0, 0.65]) l.push({ x: v.x + Math.cos(a) * s, y: q.y, z: v.z - Math.sin(a) * s, r: 0.55 }); }
    if (this.telar) l.push({ x: this.telar.x, y: this.telar.y, z: this.telar.z, r: 0.95 }); return l;
  }

  _alEntrar() { this.luzNave = this._pasado('vidriera') ? 1 : 0.1; if (this.maz.vidrieras) this.maz.vidrieras.brillo(this.luzNave); }
  _alPoblar(l) {
    super._alPoblar(l); for (const L of this.juegos) { const ya = !this.x || this.hechas.includes(L.n); L.t = 0; L.hecha = ya; L.sucio = true; if (ya) for (const q of L.cristales) this._apunta(q, q.c.bien, true); else if (L.cristales.every(q => q.c.rumbo === q.c.bien)) for (const q of L.cristales) this._apunta(q, q.de, true); }
    this._cambia = 0; this._t0 = 0; this._pega = 0;
  }
  _apunta(q, rumbo, ya) { const d = ((rumbo - q.c.rumbo) % 8 + 8) % 8; q.c.rumbo = rumbo; q.meta += d * Math.PI / 4; if (ya) q.gira.rotation.y = q.meta; }

  // --- Los cristales -------------------------------------------------------------------------
  _viva(L) { const x = this.x; return !!x && x.tipo === 'luces' && !L.hecha; }
  _girar(L, q) { girar(q.c); q.meta += Math.PI / 4; L.sucio = true; L.t = 0; this.A.audio.cristal(q.c.rumbo % 5); this.A.vfx.emitir(q.x, L.y + ALTO, q.z, { n: 14, color: L.color, vel: 1.4, subida: 1, vida: 0.6, tam: 0.12 }); }
  _porTocar() { return this.juegos.filter(L => this._viva(L)).map(L => new THREE.Vector3(L.cristales[0].x, L.y, L.cristales[0].z)); }
  _enciende(L) {
    const A = this.A, v = L.vidriera; L.hecha = true; A.audio.cristal(4); A.audio.sello(); A.camAv.sacudir(0.15); A.vfx.emitir(v.x, L.y + 2, v.z, { n: 80, color: L.color, vel: 3, subida: 2, vida: 1.5, tam: 0.24 });
    this._toque(L.n, VIDRIOS[L.n], tocarMarca, 'La flor de vidrio se abre'); A.colores(2.4);
  }

  // --- El Pescador -------------------------------------------------------------------------------
  _ponerJefe() { const p = { ...this.mitad, z: this.mitad.z - 3 }, e = this.G.poner('nerthul', p); this._color = 0; return Object.assign(e, { velado: true, firme: true, invulnerable: true, capitan: 'nerthul', nombre: 'Nerthul, el Pescador de Colores', yaw: 0 }); }
  _presenta() { return { plano: { alto: 2.1, plano: 0.78, lejos: 0.4 }, escena: ESCENAS.nerthul, region: ['Nerthul, el Pescador de Colores', BESTIAS.nerthul.jefe.region], consejo: 'Mira el color de su farol y ponte en el charco de luz de ese color: desde ahí sí le duele' }; }
  _diceVelo() { return this.G.duelo ? 'Los vidrios se han cerrado. No hay más luz que la suya' : this._es('luces') ? 'Una puerta de vidrios grises. Le falta luz para abrirse' : 'La nave sigue cerrada'; }
  get _girando() { const e = this.jefe; return !!e && e.vida < e.vidaMax * 0.5; }
  // ¿Está el héroe en el charco que toca? Lo pregunta filtroCoraza en cada golpe: devuelve por cuánto se multiplica
  daFarol(e, dano) {
    const p = this.A.jugador.pos, c = (this._charcos || [])[this._color]; if (e !== this.jefe || !c) return 0;
    if (Math.hypot(p.x - c.x, p.z - c.z) > CHARCO.radio + 0.35) { if (this.t - (this._avisa || -9) > 6) { this._avisa = this.t; this.A.hud.aviso(`Su farol es ${COLORES[this._color].nombre}: pégale desde esa luz`, 2); } return 0; }
    this._pega += dano * CHARCO.k; if (this._pega > e.vidaMax * CHARCO.rompe) this._romper = true; return CHARCO.k;
  }
  _otroColor(roto) {
    const A = this.A, e = this.jefe, antes = this._color; this._color = (this._color + 1 + (this._girando && Math.random() < 0.5 ? 1 : 0)) % 3; this._cambia = 0; this._pega = 0; this._romper = false; if (!roto) { A.audio.cristal(this._color); return; }
    marear(this.G, e); A.audio.cristal(4); A.audio.impactoMetal(true); A.camAv.sacudir(0.35); A.vfx.emitir(this.farol.position.x, this.farol.position.y, this.farol.position.z, { n: 60, color: COLORES[antes].color, vel: 4, subida: 1.6, vida: 1, tam: 0.24 }); A.hud.aviso(`¡Se le ha roto el ${COLORES[antes].nombre}! Ahora le duele todo`, 2.4);
  }
  _duelo(dt, dtJ) {
    const e = this.jefe, duelo = this.G.duelo === e && e && !e.muerto, C = this.centroSala, on = !!duelo; if (duelo) { this._cambia += dtJ; if (this._girando) this._t0 += dtJ; if (this._romper) this._otroColor(true); else if (this._cambia > CHARCO.cambia && e.estado !== 'mareado') this._otroColor(false); }
    this._charcos = charcos(C, this._t0 || 0, true); const P = this.A.jugador.pos;
    this.luces.forEach((l, i) => { const c = this._charcos[i], suyo = i === this._color, dentro = Math.hypot(P.x - c.x, P.z - c.z) < CHARCO.radio; l.k += ((on ? (suyo ? 1 : 0.42) : 0) - l.k) * Math.min(1, dt * 3); l.g.visible = l.k > 0.02; if (!l.g.visible) return; l.g.position.set(c.x, C.y + 0.05, c.z); l.u.uK.value = l.k * (suyo && dentro ? 1.5 : 1); l.u.uT.value += dt; });
    const f = this.farol; f.visible = !!e && !e.muerto && e.modelo.visible; if (!f.visible) return; const a = e.modelo.userData.altura, late = 0.8 + 0.2 * Math.sin(this.t * 7), w = e.modelo.rotation.y; f.position.set(e.pos.x + Math.sin(w) * a * 0.42, e.pos.y + a * 0.86, e.pos.z + Math.cos(w) * a * 0.42);
    f.material.color.set(COLORES[this._color].color); f.material.opacity = (e.estado === 'mareado' ? 0.12 : 0.95) * late; if (on && Math.random() < dt * 7) this.A.vfx.emitir(f.position.x, f.position.y, f.position.z, { color: COLORES[this._color].color, vel: 0.4, subida: -0.6, vida: 0.9, tam: 0.12, dispersion: 0.2 });
  }

  // --- Cada fotograma, dentro -----------------------------------------------------------
  _suyo(dt, dtJ) {
    const A = this.A, late = 0.5 + 0.5 * Math.sin(this.t * 3.2);
    for (const L of this.juegos) {
      const ve = this._ve(L.sala), viva = this._viva(L); for (const o of [L.foco.g, L.vidriera.g, ...L.cristales.map(q => q.g)]) o.visible = ve;
      for (const q of L.cristales) { q.gira.rotation.y += (q.meta - q.gira.rotation.y) * Math.min(1, dt * 9); q.piedra.rotation.y += dt * 0.5; }
      if (L.sucio) { L.sucio = false; const r = L.traza = trazar(L.j, L.reglas), O = this.maz.origen; L.haz.poner(r.puntos.map(p => ({ x: p.x + O.x, y: L.y + ALTO, z: p.z + O.z }))); L.cristales.forEach(q => { q.con = r.tocados.includes(q.c); }); }
      L.haz.malla.visible = ve; if (ve) { L.haz.actualizar(dt); L.haz.fuerza(L.hecha ? 0.75 : 0.85 + 0.15 * late); }
      for (const q of L.cristales) q.luz.material.opacity = q.con ? 0.55 + 0.15 * late : viva ? 0.16 + 0.12 * late : 0.05;
      L.k += ((L.hecha ? 1 : L.traza.llega ? 0.5 : 0) - L.k) * Math.min(1, dt * 2.4); if (ve) L.vidriera.g.userData.actualizarLuzDia({ dia: 0.05 + L.k * 0.75 }); L.brillo.visible = ve && L.k > 0.03; if (L.brillo.visible) { L.brillo.position.set(L.vidriera.x, L.y + 2.1, L.vidriera.z); L.brillo.scale.setScalar(5.4); L.brillo.material.opacity = L.k * 0.3; }
      if (viva && L.traza.llega && A.estado === 'juego') { L.t += dt; if (L.t > FIRME) this._enciende(L); }
    }
    this._duelo(dt, dtJ); if (this.jefe && this.jefe.firme && !this.jefe.velado) this.jefe.firme = false;
    const T = this.telar, listo = this._es('vidriera'); T.g.visible = this._ve(this.sala.id); T.luz.visible = listo || this._tejido; if (T.luz.visible) T.luz.material.opacity = 0.45 + 0.35 * late; T.gema.visible = !!this._tejido || !this.x; if (T.gema.visible) T.gema.rotation.y += dt;
    const quiere = this._pasado('vidriera') || this._tejido ? (this._tejido ? 1.35 : 1) : 0.1; if (Math.abs(quiere - this.luzNave) > 0.003 && this.maz.vidrieras) { this.luzNave += (quiere - this.luzNave) * Math.min(1, dt * 0.9); this.maz.vidrieras.brillo(this.luzNave); }
  }

  // --- Lo que se puede tocar --------------------------------------------------------------
  _cerca(p) {
    const en = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r && Math.abs(q.y - p.y) < 2.5; let m = null, d = 2.1;
    for (const L of this.juegos) if (this._viva(L)) for (const q of L.cristales) { const l = Math.hypot(q.x - p.x, q.z - p.z); if (l < d && Math.abs(L.y - p.y) < 2) { d = l; m = { L, q }; } }
    if (m) return { tipo: 'cripta', que: 'cristal', ...m, texto: E_ + 'Girar el cristal' };
    if (this._es('vidriera') && !this._tejido && en(this.telar, 2.9)) return { tipo: 'cripta', que: 'telar', texto: E_ + 'Tejer el centro de la vidriera' };
    return super._cerca(p);
  }
  usar(o) {
    if (o.que === 'cristal') this._girar(o.L, o.q);
    else if (o.que === 'telar') {
      const A = this.A, T = this.telar; this._tejido = true; A.audio.sello(); A.audio.cristal(3); for (const color of [...COLORES.map(q => q.color), VIOLETA]) A.vfx.emitir(T.x, T.y + 1.5, T.z, { n: 40, color, vel: 1.6, subida: 4.2, vida: 2.8, tam: 0.24 }); A.colores(3, true); this._enPaz(this._escenaLuz());
    } else super.usar(o);
  }
  // El último plano mira al rosetón del altar mientras se enciende
  _escenaLuz() {
    const m = this.maz, T = this.telar, r = m.plano.objetos.filter(o => o.t === 'roseton' && o.e === this.sala.id).sort((a, b) => a.z - b.z)[0], l = this.x.escena; if (!r) return l;
    const x = r.x + m.origen.x, z = r.z + m.origen.z, h = r.y - 0.5; return [...l.slice(0, -1), { de: [T.x + 1.6, T.z + 11, 1.5], a: [T.x + 0.4, T.z + 7, 2.6], mira: [x, z, h - 9], miraA: [x, z, h - 1.5], texto: l.at(-1).texto }];
  }
  _dejar() { this._tejido = false; super._dejar(); }
  _metaSuya(x) { return x.tipo === 'vidriera' ? { icono: x.icono, p: new THREE.Vector3(this.telar.x, this.telar.y, this.telar.z + 1.9) } : null; }
  _marcas(add) { if (this.G.duelo && this._charcos) { const c = this._charcos[this._color]; add('charco', '🔆', c.x, c.z); } }
  _iconos(pon, loc, piso, ha) {
    for (const L of this.juegos) if (ha(L.sala) && this.x) pon('💠', loc(L.vidriera.g.position), L.hecha); if (this._es('vidriera') && ha(this.sala.id)) pon('🌈', loc(this.telar.g.position)); super._iconos(pon, loc, piso, ha);
  }
  _desmontarCosas() { for (const L of this.juegos) L.haz.destruir(); super._desmontarCosas(); this.juegos = []; this.luces = []; this.telar = null; this.farol = null; }
}

// ---- Piezas ----
const vidrio = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.12, metalness: 0, emissive: c, emissiveIntensity: 0.55, transparent: true, opacity: 0.72, side: THREE.DoubleSide, ...o });
const plomo = () => metal('#4a4c54', { roughness: 0.6 });
// Hoja de vidrios grises emplomados en rombos; con `luz`, los vidrios se dejan ver a través
function emplomado(ancho, alto, luz) {
  const g = new THREE.Group(), l = [], v = [], nx = 5, ny = 7, w = ancho / nx, h = alto / ny, tonos = ['#6f7688', '#7d7490', '#66808a'];
  for (const x of [-ancho / 2, ancho / 2]) l.push(new THREE.BoxGeometry(0.16, alto, 0.16).translate(x, alto / 2, 0)); for (const y of [0.08, alto - 0.08]) l.push(new THREE.BoxGeometry(ancho, 0.16, 0.16).translate(0, y, 0));
  const largo = Math.hypot(w, h), a = Math.atan2(h, w); for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) { const x = (i + 0.5) * w - ancho / 2, y = (k + 0.5) * h; l.push(new THREE.BoxGeometry(largo, 0.045, 0.05).rotateZ((i + k) % 2 ? a : -a).translate(x, y, 0)); }
  g.add(malla(l, plomo())); for (let q = 0; q < 3; q++) { v.length = 0; for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) if ((i * 2 + k) % 3 === q) v.push(new THREE.BoxGeometry(w, h, 0.02).translate((i + 0.5) * w - ancho / 2, (k + 0.5) * h, 0)); const m = malla(v, vidrio(tonos[q], { opacity: luz ? 0.4 : 0.92, emissiveIntensity: 0.25 })); m.castShadow = false; g.add(m); }
  return g;
}
// La flor de vidrio que guarda la esquirla: ocho pétalos con la bisagra abajo. El origen, en el suelo
function florDeVidrio() {
  const g = new THREE.Group(), petalos = [], tonos = ['#6a86c8', '#8a6ac8', '#c88a6a', '#6ac89a'], s = new THREE.Shape(); s.moveTo(-0.24, 0); s.quadraticCurveTo(-0.72, 1.15, 0, 2.35); s.quadraticCurveTo(0.72, 1.15, 0.24, 0); s.closePath();
  const pts = s.getPoints(12).map(p => new THREE.Vector3(p.x, p.y, 0)); for (let k = 0; k < 8; k++) {
    const giro = new THREE.Group(), eje = new THREE.Group(); giro.rotation.y = k * Math.PI / 4; eje.position.set(0, 0.22, 0.82); const hoja = new THREE.Mesh(new THREE.ShapeGeometry(s, 10), vidrio(tonos[k % 4])), l = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 40, 0.032, 5, true)];
    for (const [x0, y0, x1, y1] of [[0, 0, 0, 2.3], [0, 0.7, -0.38, 1.25], [0, 0.7, 0.38, 1.25]]) { const d = Math.hypot(x1 - x0, y1 - y0); l.push(new THREE.CylinderGeometry(0.022, 0.022, d, 5).rotateZ(Math.atan2(x0 - x1, y1 - y0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0)); }
    const dobla = new THREE.Group(); dobla.rotation.x = -0.42; dobla.add(hoja, malla(l, plomo())); eje.add(dobla); giro.add(eje); g.add(giro); petalos.push(eje);
  }
  g.add(malla([new THREE.CylinderGeometry(0.95, 1.1, 0.22, 16).translate(0, 0.11, 0)], plomo())); g.userData.petalos = petalos; return g;
}
const pie = (l, r = 0.3, h = ALTO - 0.42) => l.push(new THREE.CylinderGeometry(r * 1.55, r * 1.75, 0.16, 8).translate(0, 0.08, 0), new THREE.CylinderGeometry(r * 0.8, r, h - 0.3, 8).translate(0, 0.16 + (h - 0.3) / 2, 0), new THREE.CylinderGeometry(r * 1.4, r * 1.0, 0.14, 8).translate(0, h - 0.07, 0));
// De donde sale la luz: una linterna de bronce con su lente. Mira hacia +z
function foco(bronce, piedra, color) {
  const g = new THREE.Group(), l = [], b = []; pie(l, 0.34); g.add(malla(l, piedra.clone())); b.push(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 14).rotateX(Math.PI / 2).translate(0, ALTO, -0.05), new THREE.TorusGeometry(0.31, 0.05, 6, 18).translate(0, ALTO, 0.26), new THREE.ConeGeometry(0.3, 0.3, 14).rotateX(-Math.PI / 2).translate(0, ALTO, -0.5), new THREE.BoxGeometry(0.14, 0.24, 0.3).translate(0, ALTO - 0.38, 0)); g.add(malla(b, bronce.clone()));
  const lente = new THREE.Mesh(new THREE.CircleGeometry(0.27, 18).translate(0, ALTO, 0.27), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), toneMapped: false })), luz = halo(0.5); luz.material.color.set(color); luz.material.opacity = 0.6; luz.position.set(0, ALTO, 0.35); g.add(lente, luz); return { g, luz };
}
// Un cristal en su pedestal: el aro y la flecha giran con él, para que se vea hacia dónde suelta la luz
function prisma(bronce, piedraMat, color) {
  const g = new THREE.Group(), gira = new THREE.Group(), l = [], luz = halo(0.42); pie(l, 0.27); g.add(malla(l, piedraMat.clone()));
  const piedra = new THREE.Mesh(new THREE.OctahedronGeometry(0.27, 0).scale(0.85, 1.25, 0.85), vidrio('#dfeaff', { emissive: color, emissiveIntensity: 0.6, opacity: 0.86 })); piedra.position.y = ALTO;
  gira.add(malla([new THREE.TorusGeometry(0.42, 0.03, 6, 26).rotateX(Math.PI / 2).translate(0, ALTO - 0.36, 0), new THREE.ConeGeometry(0.13, 0.36, 4).rotateX(Math.PI / 2).translate(0, ALTO - 0.36, 0.6), new THREE.BoxGeometry(0.05, 0.05, 0.4).translate(0, ALTO - 0.36, 0.32), new THREE.TorusGeometry(0.33, 0.022, 5, 22).translate(0, ALTO, 0)], bronce.clone()));
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 4).rotateX(Math.PI / 2).translate(0, ALTO - 0.36, 0.84), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), toneMapped: false })); gira.add(punta); luz.material.color.set(color); luz.position.y = ALTO; g.add(gira, piedra, luz); return { g, gira, piedra, luz };
}
// Un charco de luz de color en el suelo, con el haz que lo hace
function charco(color) {
  const g = new THREE.Group(), u = { uColor: { value: new THREE.Color(color) }, uK: { value: 0 }, uT: { value: 0 } }, R = CHARCO.radio, base = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: u };
  const s = new THREE.Mesh(new THREE.CircleGeometry(R * 1.12, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...base, name: 'charco-luz', vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uColor; uniform float uK, uT; varying vec2 vU; void main() { float r = length(vU) * 1.12, a = atan(vU.y, vU.x) + uT * 0.12; float borde = smoothstep(1.02, 0.96, r), aro = smoothstep(0.07, 0.0, abs(r - 0.96)); float petalo = 0.5 + 0.5 * cos(a * 8.0), plomo = smoothstep(0.02, 0.06, abs(r - 0.34)) * smoothstep(0.02, 0.06, abs(r - 0.68)) * smoothstep(0.0, 0.12, abs(sin(a * 4.0)) * r + 0.02); gl_FragColor = vec4(uColor * uK * (borde * (0.3 + 0.28 * petalo) * plomo + aro * 0.9), 1.0); }' }));
  const h = 9, c = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.5, R, h, 28, 1, true).translate(0, h / 2, 0), new THREE.ShaderMaterial({ ...base, name: 'charco-haz', vertexShader: 'varying float vY; varying vec3 vN, vV; void main() { vY = uv.y; vec4 v = modelViewMatrix * vec4(position, 1.0); vV = v.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform vec3 uColor; uniform float uK, uT; varying float vY; varying vec3 vN, vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uColor * uK * 0.14 * f * f * (1.0 - vY) * (0.85 + 0.15 * sin(uT * 1.7 + vY * 9.0)), 1.0); }' }));
  s.renderOrder = 2; c.renderOrder = 3; g.add(s, c); return { g, u, k: 0 };
}
// El telar de luz, ante el altar: un aro de bronce de pie, con el hueco del centro del rosetón
function telar(bronce, piedra) {
  const g = new THREE.Group(), l = [], b = [new THREE.TorusGeometry(0.78, 0.07, 8, 34).translate(0, 1.95, 0), new THREE.TorusGeometry(0.26, 0.045, 6, 20).translate(0, 1.95, 0)]; for (let k = 0; k < 8; k++) b.push(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5).translate(0, 0.52, 0).rotateZ(k * Math.PI / 4).translate(0, 1.95, 0));
  l.push(new THREE.CylinderGeometry(0.85, 1, 0.2, 10).translate(0, 0.1, 0), new THREE.CylinderGeometry(0.34, 0.5, 0.95, 8).translate(0, 0.66, 0)); g.add(malla(l, piedra.clone()), malla(b, bronce.clone()));
  const gema = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0).scale(0.7, 1.3, 0.7), new THREE.MeshStandardMaterial({ color: VIOLETA, emissive: VIOLETA, emissiveIntensity: 1.6, roughness: 0.15 })), luz = halo(0.9); gema.position.y = luz.position.y = 1.95; luz.material.color.set(VIOLETA); gema.visible = false; g.add(gema, luz); return { g, gema, luz };
}
