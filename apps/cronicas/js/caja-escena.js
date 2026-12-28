// La Caja Honda, en la cala de Calallave: la cueva de Varn, el Fiador, que presta oro y se queda en prenda lo que no se puede pagar. Tres
// cerraduras (una por sala, con sus vigilantes dormidos) cierran la caja fuerte de la esquirla: se abren con ganzúa (cerradura.js), y si se
// falla dos veces, despiertan. Varn lleva coraza por delante y es avaro: al volcar una hucha se pone a contar las monedas y da la espalda
// (bestias-ia.js, distraer). En su sala está el arca de las prendas, que devuelve al pueblo lo suyo. Lo común está en mazmorra-natal.js; las
// reglas y la gente, en natal.js; los pasos, en origenes.js. Con las prendas devueltas (o con otro héroe) solo rondan las ratas.
import * as THREE from 'three';
import { E_ } from './mazmorra-escena.js';
import { MazmorraNatal } from './mazmorra-natal.js';
import { CERROJOS, HUCHA, centroDe } from './natal.js';
import { tocarMarca } from './origenes.js';
import { ESCENAS } from './escenas.js';
import { BESTIAS } from './bestiario.js';
import { distraer } from './bestias-ia.js';
import { metal, halo, malla, cadena } from './guardia-escena.js';
import { GANZUA, AroGanzua, cerraduraNueva, girar, empujar, despierta } from './cerradura.js';

const ORO = '#ffd36a';
const DATOS = {
  plano: new URL('../mundo/caja-honda.plano.json', import.meta.url).href, color: '#5ac8e8', polvo: '#9fc8cc', toques: 'cerrojos',
  bajando: 'Entrando en la cueva', falla: 'La marea no te ha dejado entrar: vuelve a intentarlo', salir: 'Salir a la cala', reja: 'Abrir la cámara de las joyas', falta: 'La cámara de las joyas: falta la llave',
  sinLlave: 'Esta sí tiene cerradura, y es de las buenas. La llave está en otra sala', hallada: 'La llave de la cámara', leyenda: '🔒 cerradura · ◈ cofre',
  abre: 'La puerta de hierro no estaba cerrada. Nadie entra aquí sin deber algo', escuchar: 'Escuchar tras la puerta', tapada: 'Una puerta de hierro. Detrás, muy bajito, alguien cuenta. No se equivoca nunca',
  ultimo: 'Duermen de pie, junto a cada cerradura. Que sigan durmiendo', consuelo: 'El Fiador ya no está. Las ratas, sí',
  oleada: '«¡Esa pieza está en prenda!» Vienen a por ti', tras: 'La reja del fondo se levanta. Él también ha oído la caja', fin: ['Deuda saldada', 'Junto a su sillón hay un arca enorme, cerrada con cera'],
  otraVez: 'Has caído. Te han dejado en la entrada: muerta no pagas', despierta: 'Despiertas en la entrada de la cueva', enDuelo: 'De frente no le entra nada: vuélcale una hucha 🪙 y ve por la espalda',
  donde: { sima: ['La Caja Fuerte', 'Lo mejor lo guarda rodeado de agua'], sala: ['El Despacho del Fiador', 'Cada moneda, contada tres veces'] }, calma: 'Lo que Varn no llegó a cobrar', quieta: 'Aquí ya no debe nada nadie'
};

export class Caja extends MazmorraNatal {
  constructor(A, mapa = A.ctx.lugar) { super(A, mapa, DATOS); this.cerrojos = []; this.huchas = []; this.dormidos = []; this.zetas = []; this.ganzua = null; this.aro = null; }
  _crearTapon() { return portalon(3.1, 3.5); }
  _cierre() { return portalon(3, 3.1, true); }
  _agarre() { return cajaFuerte(); }
  // Las cuatro caras se abaten como una flor y la tapa sube
  _aprieta(k, ve) { const g = this.agarre, u = g.userData, b = 1 - k; g.visible = ve; for (const c of u.caras) c.rotation.x = b * 1.5; u.tapa.position.y = 2.32 + b * 4; u.tapa.visible = k > 0.04; }
  _tapada() { this.A.audio.impactoMetal(false); }

  _montarSuyo(maz) {
    const hierro = metal('#5c5a58'), laton = metal('#c89a48', { roughness: 0.38, emissive: '#4a3210' });
    this.cerrojos = this.salas.map((e, n) => {
      const p = maz.punto(centroDe(e)), c = cerrojo(hierro, laton, e.alto), luz = halo(0.6); luz.position.set(0, 1.3, 0.3); c.g.add(luz); c.g.position.copy(p); this._pon(c.g); // de cara a su puerta
      const v = maz.rej.puertas.find(q => (q.lados || []).includes(e.id)); if (v) c.g.rotation.y = Math.atan2(v.x - p.x, v.z - p.z);
      return { n, ...c, luz, x: p.x, y: p.y, z: p.z, sala: e.id, k: 0, p };
    });
    // las huchas, alrededor de su mesa, entre las columnas
    const c = centroDe(this.sala), en = q => { const p = maz.punto(q); p.y = maz.alturaSueloBajo(p.x, p.y + 1.2, p.z, 0.3, 1.2).altura; return p; };
    this.huchas = [[0, -5], [0, 5], [-5.8, 0], [5.8, 0]].map(([dx, dz], n) => {
      const p = en({ ...c, x: c.x + dx, z: c.z + dz }), h = hucha(), luz = halo(0.55); luz.position.y = 1.5; h.g.add(luz); h.g.position.copy(p); this._pon(h.g);
      const o = new THREE.Vector3(p.x, p.y + 0.8, p.z); o.facil = 0.7; return { n, ...h, luz, x: p.x, y: p.y, z: p.z, p: o, que: 'llena', t: 0 };
    });
    const m = en({ ...c, x: c.x - 10, z: c.z - 1.8 }); this.arca = { ...arca(hierro), x: m.x, y: m.y, z: m.z }; this.arca.g.position.copy(m); this.arca.g.rotation.y = Math.PI / 2; this._pon(this.arca.g);
    this.zetas = Array.from({ length: 8 }, () => this._pon(zeta())); this.aro = new AroGanzua(this.A.hud.raiz);
  }
  _solidos() {
    const l = this.cerrojos.map(c => ({ x: c.x, y: c.y, z: c.z, r: 0.75 })); for (const h of this.huchas) if (h.que === 'llena') l.push({ x: h.x, y: h.y, z: h.z, r: HUCHA.radio + 0.32 });
    if (this.arca) l.push({ x: this.arca.x, y: this.arca.y, z: this.arca.z, r: 1.3 }); return l;
  }

  // --- Los que duermen de pie, junto a su cerradura -----------------------------------------
  _alPoblar(l) {
    this._soltarGanzua(); this.dormidos = []; for (const c of this.cerrojos) { c.c = null; c.k = this.x && !this.hechas.includes(c.n) ? 0 : 1; } for (const h of this.huchas) this._llena(h, true);
    const duermen = this.x && !this._pasado('cerrojos');
    for (const q of l) {
      const e = this.G.poner(q.tipo, q, {}); if (!duermen) continue; const c = this.cerrojos[q.n], dx = e.pos.x - c.x, dz = e.pos.z - c.z, d = Math.hypot(dx, dz) || 1;
      if (d < 2.6) { const w = Math.atan2(dx, dz); e.pos.x = c.x + Math.sin(w) * 2.6; e.pos.z = c.z + Math.cos(w) * 2.6; this.G.situar(e, e.pos.clone()); }
      Object.assign(e, { velado: true, firme: true, dormido: true, n: q.n, yaw: Math.atan2(dx, dz) }); this.dormidos.push(e); // mirando a la pared
    }
  }
  _despiertan(n, dicho) {
    const l = this.dormidos.filter(e => e.n === n && e.dormido && !e.muerto); if (!l.length) return; for (const e of l) { e.dormido = e.firme = e.velado = false; if (e.estado === 'patrulla') this.G._levantar(e); }
    this.A.audio.grunido(); if (dicho) this.A.hud.aviso(dicho, 2.6);
  }
  _ponerJefe(c) { const e = this.G.poner('varn', { ...c }); return Object.assign(e, { velado: true, firme: true, invulnerable: true, capitan: 'varn', nombre: 'Varn, el Fiador', yaw: Math.PI / 2 }); }
  _presenta() { return { plano: { alto: 1.9, plano: 0.72, lejos: 0.5 }, escena: ESCENAS.varn, region: ['Varn, el Fiador', BESTIAS.varn.jefe.region], consejo: 'De frente lleva coraza. Vuelca una hucha 🪙: se pondrá a contar y te dará la espalda' }; }
  _diceVelo() { return this.G.duelo ? 'La reja no se levanta hasta que se cierre la cuenta' : this._es('cerrojos') ? 'Una puerta de hierro. Al otro lado, monedas: clin, clin, clin' : 'La puerta de hierro sigue echada'; }

  // --- Las cerraduras --------------------------------------------------------------------------
  _viva(c) { const x = this.x; return !!x && x.tipo === 'cerrojos' && !this.A.partida.prologo.hechas.includes(c.n); }
  _meterGanzua(c) {
    if (this.G.lista.some(e => !e.muerto && !e.dormita && !e.dormido && e.estado !== 'patrulla' && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < 14)) { this.A.audio.error(); this.A.hud.aviso('Con alguien encima no hay quien abra nada', 2); return; }
    c.c = c.c || cerraduraNueva(); this.ganzua = { c, vida: this.A.j.vida }; this.A.audio.ui(); this.aro.di(this._aprendida ? '' : 'Empuja cuando la aguja pase por el hueco dorado. Tres veces, y sin ruido'); this._aprendida = true;
  }
  _soltarGanzua() { this.ganzua = null; if (this.aro) this.aro.ocultar(); }
  _empujar() {
    const A = this.A, { c } = this.ganzua, r = empujar(c.c); if (r === 'bien') { A.audio.cristal(c.c.k); this.aro.di(); this.aro.destello('bien'); c.dial.userData.meta = (c.dial.userData.meta || 0) + 1.6; return; }
    if (r === 'abierta') { this._soltarGanzua(); this._cede(c); return; }
    A.audio.error(); A.audio.impactoMetal(false); this.aro.destello('falla'); if (!this.dormidos.some(e => e.n === c.n && e.dormido && !e.muerto)) return; // no queda nadie a quien despertar
    if (despierta(c.c)) { c.c.fallos = 0; this._soltarGanzua(); this._despiertan(c.n, '¡Te han oído!'); } else this.aro.di('Ha rechinado. Alguien se ha movido en sueños');
  }
  _cede(c) {
    const A = this.A; A.audio.impactoMetal(true); A.camAv.sacudir(0.25); A.vfx.emitir(c.x, c.y + 1.3, c.z, { n: 40, color: ORO, vel: 3.4, subida: 1.4, vida: 0.8, tam: 0.18, gravedad: 5 }); c.dial.userData.meta = (c.dial.userData.meta || 0) + 9;
    this._toque(c.n, CERROJOS[c.n], tocarMarca, 'La caja fuerte se abre');
  }
  _porTocar() { return this.cerrojos.filter(c => this._viva(c)).map(c => new THREE.Vector3(c.x, c.y, c.z)); }

  // --- Las huchas ------------------------------------------------------------------------------
  _lista(h) { return !!this.G.duelo && h.que === 'llena'; }
  objetivosLanza() { const p = this.A.jugador.pos; return this.huchas.filter(h => this._lista(h) && this.G.libre(p, { x: h.x, y: h.y, z: h.z })).map(h => h.p); }
  impactoLanza(q) { const h = this.huchas.find(o => this._lista(o) && Math.hypot(o.x - q.x, o.p.y - q.y, o.z - q.z) < 1.1); if (!h) return false; this._volcar(h); return true; }
  _llena(h, ya) { h.que = 'llena'; h.t = 0; h.jarra.visible = true; h.monton.visible = h.cascos.visible = false; h.jarra.scale.setScalar(ya ? 1 : 0.01); }
  _volcar(h) {
    const A = this.A, j = this.jefe; h.que = 'rota'; h.t = 0; h.jarra.visible = false; h.monton.visible = h.cascos.visible = true; A.audio.impactoMetal(true); A.audio.cristal(4); A.camAv.sacudir(0.2);
    A.vfx.emitir(h.x, h.y + 0.8, h.z, { n: 70, color: ORO, vel: 4.6, subida: 2.6, vida: 0.9, tam: 0.16, gravedad: 10 }); if (!j || j.muerto) return;
    if (!distraer(this.G, j, { x: h.x, z: h.z })) A.hud.aviso(j.estado === 'cuenta' ? 'Ya está contando otras' : 'Ahora no las ha visto. Volverán a llenarla', 2);
  }
  cuenta() { this.A.hud.aviso('«Una, dos, tres…» ¡Por la espalda!', 2.4); }

  // --- Cada fotograma, dentro -----------------------------------------------------------
  _suyo(dt, dtJ) {
    const A = this.A, late = 0.5 + 0.5 * Math.sin(this.t * 3.4), P = A.jugador.pos, w = this.ganzua;
    if (w && A.estado === 'juego') {
      if (Math.hypot(P.x - w.c.x, P.z - w.c.z) > GANZUA.lejos + 0.5 || A.j.vida < w.vida || A.jugador.ataque || !this._viva(w.c)) this._soltarGanzua(); else { girar(w.c.c, dtJ); this.aro.dibujar(w.c.c); w.vida = A.j.vida; }
    }
    for (const c of this.cerrojos) {
      const viva = this._viva(c); if (this.x && !viva && this.hechas.includes(c.n)) c.k = Math.min(1, c.k + dt * 0.8); c.g.visible = this._ve(c.sala); c.arco.position.y = c.arco.userData.y + c.k * 0.16; c.arco.rotation.y = c.k * 0.9;
      const u = c.dial.userData; u.va = (u.va || 0) + ((u.meta || 0) - (u.va || 0)) * Math.min(1, dt * 6); c.dial.rotation.z = u.va; c.luz.visible = viva; if (viva) c.luz.material.opacity = 0.35 + 0.3 * late; if (c.cadena) c.cadena.visible = c.k < 0.5;
    }
    const ve = this._ve(this.sala.id), duelo = !!this.G.duelo;
    for (const h of this.huchas) {
      h.t += dtJ; if (h.que === 'rota' && h.t > HUCHA.llena) { this._llena(h); if (duelo) A.audio.cristal(1); } const s = h.jarra.scale.x; if (s < 1) h.jarra.scale.setScalar(Math.min(1, s + dt * 2)); if (h.que === 'rota') h.monton.scale.setScalar(Math.max(0.01, Math.min(1, h.t * 5) * Math.min(1, Math.max(0, (HUCHA.llena - h.t) / 2))));
      h.g.visible = ve; h.luz.visible = duelo && h.que === 'llena'; if (h.luz.visible) h.luz.material.opacity = 0.35 + 0.35 * late;
    }
    // las zetas de los que duermen
    let k = 0; for (const e of this.dormidos) {
      if (!e.dormido || e.muerto) continue; if (e.estado !== 'patrulla' || e.vida < e.vidaMax) { this._despiertan(e.n, '¡Se han despertado!'); continue; } const z = this.zetas[k++]; if (!z) break;
      const u = (this.t * 0.45 + k * 0.37) % 1; z.visible = e.modelo.visible; z.position.set(e.pos.x + Math.sin(u * 5 + k) * 0.16, e.pos.y + e.modelo.userData.altura + 0.15 + u * 0.75, e.pos.z); z.scale.setScalar(0.2 + u * 0.22); z.material.opacity = Math.sin(u * Math.PI) * 0.85;
    }
    for (; k < this.zetas.length; k++) this.zetas[k].visible = false;
    if (this.jefe && this.jefe.firme && !this.jefe.velado) this.jefe.firme = false;
    const b = this.arca; b.g.visible = ve; b.luz.visible = this._es('prendas'); if (b.luz.visible) b.luz.material.opacity = 0.4 + 0.35 * late;
  }

  // --- Lo que se puede tocar --------------------------------------------------------------
  _cerca(p) {
    if (this.ganzua) return { tipo: 'cripta', que: 'empujar', texto: E_ + 'Empujar' }; const en = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r && Math.abs(q.y - p.y) < 2.5;
    const c = this.cerrojos.find(q => this._viva(q) && en(q, GANZUA.lejos)); if (c) return { tipo: 'cripta', que: 'ganzua', c, texto: E_ + 'Forzar la cerradura' };
    const h = this.huchas.find(q => this._lista(q) && en(q, 2.2)); if (h) return { tipo: 'cripta', que: 'hucha', h, texto: E_ + 'Volcar la hucha' };
    if (this._es('prendas') && en(this.arca, 2.8)) return { tipo: 'cripta', que: 'arca', texto: E_ + 'Abrir el arca de las prendas' };
    return super._cerca(p);
  }
  usar(o) {
    if (o.que === 'ganzua') this._meterGanzua(o.c); else if (o.que === 'empujar') this._empujar(); else if (o.que === 'hucha') this._volcar(o.h);
    else if (o.que === 'arca') {
      const A = this.A, b = this.arca; b.tapa.rotation.x = -1.9; A.audio.sello(); A.audio.cristal(2); ['#ffd36a', '#7ad8ff', '#ff9ac0', '#a8f0a0'].forEach(color => A.vfx.emitir(b.x, b.y + 1.1, b.z, { n: 34, color, vel: 1.8, subida: 3.4, vida: 2.6, tam: 0.26 })); this._enPaz();
    } else super.usar(o);
  }
  _dejar() { this._soltarGanzua(); super._dejar(); }
  _metaSuya(x) { return x.tipo === 'prendas' ? { icono: x.icono, p: new THREE.Vector3(this.arca.x + 1.7, this.arca.y, this.arca.z) } : null; }
  _marcas(add) { if (this.G.duelo) for (const h of this.huchas) if (h.que === 'llena') add('h-' + h.n, '🪙', h.x, h.z); }
  _iconos(pon, loc, piso, ha) {
    for (const c of this.cerrojos) if (ha(c.sala) && this.x) pon('🔒', loc(c.p), this.hechas.includes(c.n)); if (this._es('prendas') && ha(this.sala.id)) pon('🏺', loc(this.arca.g.position)); super._iconos(pon, loc, piso, ha);
  }
  _desmontarCosas() { this._soltarGanzua(); if (this.aro) this.aro.destruir(); this.aro = null; this.cerrojos = []; this.huchas = []; this.dormidos = []; this.zetas = []; super._desmontarCosas(); this.arca = null; }
}

// ---- Piezas ----
const barro = (c = '#7a4226') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, emissive: '#1a0c06', emissiveIntensity: 0.5, side: THREE.DoubleSide });
const oro = () => new THREE.MeshStandardMaterial({ color: '#f0b840', metalness: 0.75, roughness: 0.32, emissive: '#7a4c10', emissiveIntensity: 0.75 });
// Un montón de monedas. n: cuántas; r y h: su tamaño
function monedas(n, r, h) { const l = [new THREE.SphereGeometry(r * 0.8, 14, 5, 0, 6.2832, 0, 1.57).scale(1, h / r, 1)]; for (let k = 0; k < n; k++) { const a = k * 2.4, d = r * Math.sqrt((k + 0.5) / n), y = Math.max(0.02, h * 0.8 * (1 - (d / r) ** 2)); l.push(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 9).rotateX(Math.sin(k * 7) * 0.7).rotateZ(Math.cos(k * 5) * 0.7).translate(Math.cos(a) * d, y + 0.02, Math.sin(a) * d)); } return l; }
// Puerta de hierro con remaches y una rueda en medio; con reja, se ve lo de detrás
function portalon(ancho, alto, reja) {
  const l = [], g = new THREE.Group(), n = 9; if (reja) for (let k = 0; k <= n; k++) l.push(new THREE.BoxGeometry(0.09, alto, 0.09).translate((k / n - 0.5) * (ancho - 0.1), alto / 2, 0)); else l.push(new THREE.BoxGeometry(ancho, alto, 0.16).translate(0, alto / 2, 0));
  for (const y of [0.3, alto * 0.5, alto - 0.3]) l.push(new THREE.BoxGeometry(ancho, 0.17, 0.12).translate(0, y, 0.07)); for (let k = 0; k < 8; k++) for (const y of [0.3, alto - 0.3]) l.push(new THREE.SphereGeometry(0.05, 6, 4).translate((k / 7 - 0.5) * (ancho - 0.3), y, 0.14));
  l.push(new THREE.TorusGeometry(0.42, 0.055, 6, 20).translate(0, alto * 0.5, 0.2)); for (let k = 0; k < 3; k++) l.push(new THREE.CylinderGeometry(0.035, 0.035, 0.84, 5).rotateZ(k * Math.PI / 3).translate(0, alto * 0.5, 0.2)); g.add(malla(l, metal('#4c4e50', { roughness: 0.6 }))); return g;
}
// La caja fuerte de la esquirla: cuatro caras con bisagra abajo y una tapa. El origen, en el suelo
function cajaFuerte() {
  const g = new THREE.Group(), m = metal('#565a5e', { roughness: 0.55 }), R = 1.15, H = 2.3, caras = [];
  for (let k = 0; k < 4; k++) {
    const eje = new THREE.Group(), l = [new THREE.BoxGeometry(R * 2, H, 0.1).translate(0, H / 2, 0)]; for (const x of [-1, 1]) l.push(new THREE.BoxGeometry(0.16, H, 0.17).translate(x * (R - 0.08), H / 2, 0)); for (const y of [0.1, H - 0.1]) l.push(new THREE.BoxGeometry(R * 2, 0.18, 0.17).translate(0, y, 0));
    for (let q = 0; q < 6; q++) for (const x of [-1, 1]) l.push(new THREE.SphereGeometry(0.045, 6, 4).translate(x * (R - 0.08), 0.25 + q * 0.36, 0.09)); if (!k) { l.push(new THREE.TorusGeometry(0.36, 0.05, 6, 18).translate(0, H * 0.55, 0.16)); for (let q = 0; q < 3; q++) l.push(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 5).rotateZ(q * 1.047).translate(0, H * 0.55, 0.16)); }
    const giro = new THREE.Group(); giro.rotation.y = k * Math.PI / 2; eje.position.z = R; eje.add(malla(l, m)); giro.add(eje); g.add(giro); caras.push(eje);
  }
  const tapa = new THREE.Group(); tapa.add(malla([new THREE.BoxGeometry(R * 2 + 0.2, 0.14, R * 2 + 0.2), new THREE.BoxGeometry(R * 1.3, 0.12, R * 1.3).translate(0, 0.12, 0)], m)); g.add(tapa); g.userData = { caras, tapa }; return g;
}
// Un bolardo de hierro con su rueda de cerradura, un candado de latón y la cadena que va al techo
function cerrojo(hierro, laton, alto) {
  const g = new THREE.Group(), dial = new THREE.Group(), arco = new THREE.Group();
  g.add(malla([new THREE.CylinderGeometry(0.5, 0.62, 0.22, 10).translate(0, 0.11, 0), new THREE.BoxGeometry(0.62, 1.42, 0.46).translate(0, 0.85, 0), new THREE.BoxGeometry(0.76, 0.12, 0.6).translate(0, 1.6, 0), new THREE.BoxGeometry(0.76, 0.12, 0.6).translate(0, 0.34, 0)], hierro.clone()));
  const d = [new THREE.CylinderGeometry(0.25, 0.27, 0.09, 22).rotateX(Math.PI / 2)]; for (let k = 0; k < 12; k++) d.push(new THREE.BoxGeometry(0.03, 0.09, 0.04).translate(0, 0.27, 0).rotateZ(k * Math.PI / 6)); for (let k = 0; k < 3; k++) d.push(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 5).rotateZ(k * 1.047).translate(0, 0, 0.07)); dial.add(malla(d, laton.clone())); dial.position.set(0, 1.18, 0.26); g.add(dial);
  const ojo = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(ORO).multiplyScalar(1.8), toneMapped: false })); ojo.position.set(0, 0.72, 0.24); g.add(ojo);
  g.add(malla([new THREE.BoxGeometry(0.34, 0.3, 0.16).translate(0, 1.84, 0)], laton.clone())); arco.userData.y = 1.98; arco.position.y = 1.98; arco.add(malla([new THREE.TorusGeometry(0.11, 0.028, 6, 14, Math.PI)], hierro.clone())); g.add(arco);
  const c = cadena(Math.max(0.6, alto - 2), hierro); c.position.y = 2.02; g.add(c); return { g, dial, arco, cadena: c };
}
// Tinaja de barro llena de monedas; al romperse quedan los cascos y el montón
function hucha() {
  const g = new THREE.Group(), jarra = new THREE.Group(), pts = [[0.02, 0], [0.34, 0], [0.56, 0.32], [0.62, 0.66], [0.5, 1.02], [0.33, 1.2], [0.38, 1.35], [0.31, 1.33], [0.27, 1.16]].map(([x, y]) => new THREE.Vector2(x, y));
  jarra.add(malla([new THREE.LatheGeometry(pts, 20)], barro()), malla(monedas(26, 0.3, 0.2).map(q => q.translate(0, 1.16, 0)), oro())); const banda = malla([new THREE.TorusGeometry(0.615, 0.03, 5, 22).rotateX(Math.PI / 2).translate(0, 0.62, 0)], barro('#b8a888')); jarra.add(banda);
  const monton = malla(monedas(80, 0.95, 0.34), oro()), l = []; for (let k = 0; k < 7; k++) l.push(new THREE.SphereGeometry(0.5, 5, 3, k, 0.8, 1, 0.6).rotateX(k * 1.7).translate(Math.cos(k * 0.9) * 0.9, 0.12 + (k % 2) * 0.1, Math.sin(k * 0.9) * 0.9)); const cascos = malla(l, barro()); g.add(jarra, monton, cascos); return { g, jarra, monton, cascos };
}
// El arca de las prendas: madera, flejes y cera. La tapa gira sobre su borde de atrás
function arca(hierro) {
  const g = new THREE.Group(), tapa = new THREE.Group(), madera = new THREE.MeshStandardMaterial({ color: '#4e3422', roughness: 0.8, emissive: '#1c1008', emissiveIntensity: 0.6 }), luz = halo(0.95), W = 2.1, H = 0.95, D = 1.15;
  g.add(malla([new THREE.BoxGeometry(W, H, D).translate(0, H / 2, 0)], madera)); const f = [], t = []; for (const x of [-0.8, 0, 0.8]) { f.push(new THREE.BoxGeometry(0.14, H + 0.02, D + 0.05).translate(x, H / 2, 0)); t.push(new THREE.CylinderGeometry(D / 2 + 0.03, D / 2 + 0.03, 0.14, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(x, 0, D / 2)); } g.add(malla(f, hierro.clone()));
  tapa.position.set(0, H, -D / 2); tapa.add(malla([new THREE.CylinderGeometry(D / 2, D / 2, W, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0, D / 2)], madera.clone()), malla(t, hierro.clone()), malla([new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14).rotateX(Math.PI / 2).translate(0, 0.02, D + 0.02)], new THREE.MeshStandardMaterial({ color: '#a8241c', roughness: 0.5, emissive: '#5a0c08', emissiveIntensity: 0.9 }))); g.add(tapa);
  luz.position.y = 1.3; g.add(luz); return { g, tapa, luz };
}
let _zeta = null;
function zeta() {
  if (!_zeta) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = 'bold 54px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('z', 32, 32); _zeta = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _zeta, color: '#cfeef4', transparent: true, depthWrite: false })); s.visible = false; return s;
}
