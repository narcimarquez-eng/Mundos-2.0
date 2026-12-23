// Espacios interiores (mazmorras) que viven bajo el mapa, aparte del terreno. Mientras la cámara está dentro de uno,
// Escena3D no calcula ni dibuja el mundo de fuera, y MundoSDK usa los choques del interior.
//
//   const e = await escena.entrarMazmorra(idElemento | { semilla, salas, pisos, estilo, tamano, catedrales… }, { alAvanzar: f => … });
//   personaje.pos.copy(e.pos); personaje.rumbo = e.rumbo;      // y la cámara con él: el cambio es inmediato
//   const s = escena.salirMazmorra(e.mazmorra);                // { pos, rumbo } delante de la entrada
//   escena.interiorEn(pos)                                     // el interior que contiene un punto, o null
//
// Un interior es cualquier objeto con: grupo, contiene(pos), actualizar(dt, camara, jugador), luzEn(pos), estilo,
// resolverCapsula, alturaSueloBajo, raycast y destruir. La primera clase es js/mazmorras/mazmorra.js.
import * as THREE from 'three';
import { OPCIONES as PROPS } from './mazmorras/plano.js';

const PROFUNDIDAD = 45; // metros entre el punto más bajo del terreno (o de otro interior) y el techo de la mazmorra

export class Interiores {
  constructor(escena) { this.escena = escena; this.lista = []; this.porId = new Map(); this.jugador = null; this._v = new THREE.Vector3(); this._s = null; }
  en(p) { for (const i of this.lista) if (i.contiene(p)) return i; return null; }

  // Crea la mazmorra de un elemento «mazmorra» del mapa (o de unas opciones sueltas) y la deja lista para entrar sin tirones
  abrir(cual, o = {}) {
    const esc = this.escena.esc, el = typeof cual === 'string' ? esc.elementos.find(e => e.id === cual) : cual && cual.tipo === 'mazmorra' ? cual : null;
    if (typeof cual === 'string' && !el) return Promise.reject(new Error('No hay ninguna mazmorra con el id ' + cual));
    const id = el ? el.id : 'suelta-' + JSON.stringify(cual);
    const p = (el && el.props) || cual, firma = JSON.stringify([p.plano, ...PROPS.map(k => p[k])]), hecha = this.porId.get(id);
    if (hecha && hecha.firma === firma) return hecha.promesa;
    if (hecha) hecha.promesa.then(m => this.cerrar(m));
    const promesa = this._crear(el, p, o).then(m => { m.idElemento = el ? el.id : null; m.idInterior = id; return m; });
    promesa.catch(() => this.porId.delete(id));
    this.porId.set(id, { firma, promesa }); return promesa;
  }
  async _crear(el, p, o) {
    const { Mazmorra } = await import('./mazmorras/mazmorra.js'), e = this.escena;
    let suelo = Infinity; for (const h of e.esc.terreno.alturas) if (h < suelo) suelo = h;
    for (const i of this.lista) suelo = Math.min(suelo, i.min.y);
    const cx = el ? el.x : 0, cz = el ? el.z : 0, def = p.plano || Object.fromEntries(PROPS.filter(k => p[k] != null && p[k] !== '').map(k => [k, p[k]]));
    const m = await Mazmorra.crear(def, { calidad: e.o.calidad, alAvanzar: o.alAvanzar, origen: { x: cx, y: suelo - PROFUNDIDAD, z: cz }, centrar: true });
    m.grupo.userData.interior = true; m.grupo.visible = false; this.lista.push(m); e.scene.add(m.grupo); m.grupo.updateMatrixWorld(true);
    await m.fotosListas();
    if (e.renderer.compileAsync) { m.grupo.visible = true; try { await e.renderer.compileAsync(m.grupo, e._ultimaCamara || new THREE.PerspectiveCamera(), e.scene); } catch (err) { /* se compilará al dibujar */ } m.grupo.visible = false; }
    for (const t of m.texturas()) e.renderer.initTexture(t);
    return m;
  }
  cerrar(m) { const i = this.lista.indexOf(m); if (i >= 0) this.lista.splice(i, 1); if (m.idInterior) this.porId.delete(m.idInterior); m.destruir(); }
  vaciar() { for (const m of this.lista.slice()) this.cerrar(m); for (const h of this.porId.values()) h.promesa.then(m => this.cerrar(m), () => {}); this.porId.clear(); }

  // Dibuja solo el interior y lo que la aplicación tenga en la escena. No se oculta el mundo entero: sus luces puntuales
  // siguen contando (lejos, sin efecto) para que los materiales de los personajes no se tengan que volver a compilar.
  dibujar(m, camara, pintar) {
    const e = this.escena, sc = e.scene, s = { fondo: sc.background, entorno: sc.environmentIntensity, hijos: e.raiz.children, ocultos: [] };
    const visible = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const fuera = new Set([e.cielo, e.cieloDinamico.malla, e.cieloFoto.malla, e.cieloIslas.malla, e.atmosferaVol, e.clima && e.clima.puntosClima, e.clima && e.clima.puntosEstela]);
    for (const h of sc.children) if (h.visible && (fuera.has(h) || /AllWeatherJS|^Precipitation/.test(h.name) || (h.userData.interior && h !== m.grupo))) { h.visible = false; s.ocultos.push(h); }
    const pl = e._lucesPuntuales || [], sp = e._lucesSpot || [], deRaiz = o => { while (o.parent && o.parent !== sc) o = o.parent; return o === e.raiz; };
    e.raiz.children = pl.concat(sp).filter(l => visible(l) && deRaiz(l));
    m.grupo.visible = true;
    // Los personajes usan materiales normales: el sol se apaga y las dos luces de relleno hacen de antorcha y de ambiente
    const luces = [e.hemi, e.luzPlana, e.luzRebote, ...(e.csm ? e.csm.luces : []), e.sol].filter(Boolean), antes = luces.map(l => [l, l.intensity]);
    for (const l of luces) l.intensity = 0;
    const L = m.luzEn(this._v.copy(this.jugador || camara.position).setY((this.jugador ? this.jugador.y + 1.3 : camara.position.y))), h = e.hemi, r = e.luzRebote, cH = h.color.getHex(), cG = h.groundColor.getHex(), cR = r.color.getHex(), pR = r.position.clone(), tR = r.target.position.clone();
    h.color.copy(L.ambiente); h.groundColor.copy(L.ambiente).multiplyScalar(0.55); h.intensity = Math.PI * 1.5;
    r.color.copy(L.color); r.intensity = Math.PI; r.target.position.copy(this._v); r.position.copy(this._v).addScaledVector(L.dir, 10); r.updateMatrixWorld(); r.target.updateMatrixWorld();
    const [nr, ng, nb] = m.estilo.niebla; sc.background = (this._fondo || (this._fondo = new THREE.Color())).setRGB(nr, ng, nb); sc.environmentIntensity = 0.04;
    const f = sc.fog, cF = f && f.color.getHex(), dF = f && f.density; if (f) { f.color.setRGB(nr, ng, nb); if (f.isFogExp2) f.density = m.densidad ?? m.estilo.densidad; }
    try { pintar(); } finally {
      e.raiz.children = s.hijos; for (const o of s.ocultos) o.visible = true; m.grupo.visible = false;
      for (const [l, i] of antes) l.intensity = i; h.color.setHex(cH); h.groundColor.setHex(cG); r.color.setHex(cR); r.position.copy(pR); r.target.position.copy(tR); r.updateMatrixWorld(); r.target.updateMatrixWorld();
      sc.background = s.fondo; sc.environmentIntensity = s.entorno; if (f) { f.color.setHex(cF); if (f.isFogExp2) f.density = dF; }
    }
  }
}

// Sitio de delante de la entrada de una mazmorra del mapa
export function delanteDe(el, E, esc, metros = 3.4) {
  const a = (el.rotY || 0) * Math.PI / 180, x = el.x + Math.sin(a) * metros * (el.escala || 1), z = el.z + Math.cos(a) * metros * (el.escala || 1);
  return { pos: new THREE.Vector3(x, E.alturaEn(esc, x, z), z), rumbo: a };
}
