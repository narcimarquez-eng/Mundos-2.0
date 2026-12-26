// Plantas silvestres mezcladas con la hierba (js/pradera.js): qué planta sale depende del lugar.
//   bosque  → helechos, ajo de oso, anémonas, zarzas y ortigas       orilla → lirios, calta, juncos y helecho real
//   pradera → gramíneas con espiga, tréboles, margaritas, amapolas…  camino → llantén, diente de león y trébol blanco
//   calva   → guijarros, ramitas y alguna mata seca (js/detalle-suelo.js y js/piezas-suelo.js)
//   seco    → lastón, festuca, tallos secos, cardos y gordolobos
// La geometría es la de WeedsJS (la misma de los plantíos, js/geo/plantas-weeds.js) y las gramíneas, de js/gramineas.js. Se siembran por teselas, con
// azar fijo (siempre salen en el mismo sitio), y solo se dibujan hasta RADIO metros: una orden de dibujo por especie,
// y otra más para las de menos de CERCA metros, que llevan más detalle. No chocan ni salen en el editor como elementos.
// Cantidad: terreno.plantasSilvestres (0–1; sin definir = POR_DEFECTO; 0 = sin plantas). Sin hierba automática no hay.
import * as THREE from 'three';
import { geoPlanta as geoWeeds, materialPlanta } from './geo/plantas-weeds.js';
import { GRAMINEAS, geoGraminea } from './gramineas.js';
import { PIEZAS_SUELO, geoPiezaSuelo } from './piezas-suelo.js';
import { calva } from './detalle-suelo.js';

const E = window.Escenario;
const geoPlanta = (sp, nivel, ...r) => PIEZAS_SUELO.has(sp) ? geoPiezaSuelo(sp, nivel) : GRAMINEAS[sp] ? geoGraminea(sp, nivel) : geoWeeds(sp, nivel, ...r);
export const POR_DEFECTO = 0.6;
const RADIO = { baja: 18, media: 30, alta: 44 };
const CERCA = { baja: 0, media: 9, alta: 14 };
const PASO = 0.9;            // una posible planta cada PASO metros
const TOPE = 14;             // de las especies pesadas, como mucho estas a la vez (las más cercanas)

// [especie, peso]; las pesadas pasan de 2000 triángulos
const PESADAS = new Set(['ostrichFern', 'bracken', 'royalFern']);
export const LUGARES = {
  bosque: [['ramitas', 4], ['woodFern', 6], ['wildGarlic', 5], ['woodAnemone', 3], ['bramble', 1.4], ['nettle', 1], ['hartsTongue', 0.4], ['ostrichFern', 0.35], ['bracken', 0.35]],
  orilla: [['yellowIris', 4], ['marshMarigold', 3], ['sedge', 3], ['rush', 3], ['molinia', 1.2], ['royalFern', 0.3]],
  pradera: [['dactilo', 4], ['festuca', 2.5], ['oxeyeDaisy', 3], ['whiteClover', 2], ['cornflower', 2], ['poppy', 1.6], ['chamomile', 1.4], ['daisy', 1.2], ['molinia', 1], ['redClover', 1], ['brownKnapweed', 1], ['bugloss', 0.5], ['thistle', 0.4], ['yarrow', 0.4]],
  seco: [['laston', 4], ['festuca', 2.5], ['molinia', 1.5], ['dryStems', 1.2], ['yarrow', 1.2], ['wildCarrot', 1.2], ['poppy', 1.2], ['mullein', 0.5], ['teasel', 0.4], ['thistle', 0.5], ['chicory', 0.6]],
  calva: [['guijarros', 5], ['ramitas', 1], ['laston', 1.2], ['festuca', 1], ['dandelion', 0.6]],
  camino: [['guijarros', 2.5], ['plantain', 3], ['dandelion', 2.5], ['whiteClover', 1.5], ['daisy', 1.2], ['laston', 1.2], ['chicory', 1], ['nettle', 0.6], ['yarrow', 0.5]]
};
const CON_FLOR = new Set(['redClover', 'oxeyeDaisy', 'poppy', 'cornflower', 'yarrow', 'wildCarrot', 'chicory', 'dandelion', 'marshMarigold', 'yellowIris', 'woodAnemone', 'whiteClover', 'chamomile', 'daisy', 'brownKnapweed', 'bugloss', 'thistle', 'mullein', 'teasel']);
// Parte de los puntos posibles que llevan planta en el centro de una mancha
const TUPIDO = { bosque: 1.1, orilla: 0.8, pradera: 0.95, seco: 0.5, camino: 0.6, calva: 0.7 };

export function elegirEspecie(lista, u) {
  let total = 0; for (const [, p] of lista) total += p;
  for (const [sp, p] of lista) { u -= p / total; if (u <= 0) return sp; }
  return lista[lista.length - 1][0];
}

// Matrices de las plantas de una tesela: se calculan una vez y al girar la cámara solo se copian
const MATRICES = new WeakMap(), ARRIBA = new THREE.Vector3(0, 1, 0), nor = new THREE.Vector3(), q2 = new THREE.Quaternion();
function matricesDe(l, alto) { // alto(x, z): solo para lo que está tumbado en el suelo, que sigue la cuesta
  let r = MATRICES.get(l);
  if (r) return r;
  r = new Float32Array(l.length / 5 * 16);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0, o = 0; i < l.length; i += 5, o += 16) {
    const g = l[i + 3];
    eu.set(Math.sin(g * 3) * 0.09, g, Math.cos(g * 5) * 0.09);
    q.setFromEuler(eu);
    if (alto) { nor.set(alto(l[i] - 0.4, l[i + 2]) - alto(l[i] + 0.4, l[i + 2]), 0.8, alto(l[i], l[i + 2] - 0.4) - alto(l[i], l[i + 2] + 0.4)).normalize(); eu.set(0, g, 0); q.setFromUnitVectors(ARRIBA, nor).multiply(q2.setFromEuler(eu)); }
    m4.compose(v.set(l[i], l[i + 1], l[i + 2]), q, s.setScalar(l[i + 4])).toArray(r, o);
  }
  MATRICES.set(l, r);
  return r;
}

export class PlantasSilvestres {
  constructor({ calidad, uTiempo }) {
    const c = RADIO[calidad] ? calidad : 'media';
    this.radio = RADIO[c]; this.dCerca = CERCA[c]; this.mult = c === 'baja' ? 0.5 : 1;
    this.uTiempo = uTiempo;
    this.grupo = new THREE.Group(); this.grupo.name = 'plantas-silvestres';
    this.mallas = new Map();
    this.n = 0;
  }
  densidad(esc) {
    const t = esc.terreno, d = t.plantasSilvestres == null ? POR_DEFECTO : Number(t.plantasSilvestres) || 0;
    return t.hierbaAuto > 0 ? Math.max(0, Math.min(1, d)) : 0;
  }

  // Plantas de una tesela: { especie: [x, y, z, giro, tamaño, …] }. p: la Pradera; azar(ix, iz, k) → 0–1
  sembrar(p, tx, tz, lado, azar) {
    const esc = p.esc, dens = this.densidad(esc), N = p._N, sal = {};
    this.esc = esc;
    if (!dens || !N) return sal;
    const auto = p._autoCfg(), n = Math.round(lado / PASO), paso = lado / n;
    const edificios = this._edificios(esc);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const ix = tx * n + a, iz = tz * n + b, r = azar(ix, iz, 101);
      if (r > dens) continue; // lo más barato primero: el resto de comprobaciones solo para los candidatos
      const x = (ix + azar(ix, iz, 102)) * paso, z = (iz + azar(ix, iz, 103)) * paso;
      if (!E.dentro(esc, x, z)) continue;
      const y = E.alturaEn(esc, x, z), veg = E.vegetacionEn(esc, x, z);
      if (veg && veg.pintado && veg.tipo !== 'flores') continue; // lo pintado a mano manda
      let lugar = null, suelo = veg ? veg.suelo : 0;
      const bq = !(veg && veg.pintado) && p._bosqueEn(x, z);
      if (!veg && !bq && !p._orillaJuncos(x, z, y)) continue;
      const borde = p._bordeCamino(x, z);
      const junco = !(veg && veg.pintado) && p._orillaJuncos(x, z, y);
      if (junco) lugar = 'orilla';
      else if (borde > 0.3 && borde < 1.7) lugar = 'camino';
      else if (bq && bq.t <= 1) {
        const m = bq.el.props.sotobosque || 'natural';
        if (m === 'nada' || bq.el.props.especie === 'cactus') continue;
        if (m === 'natural' || m === 'hierba') lugar = 'bosque';
        if (!veg && y < this._agua(esc) + 0.4) continue;
      }
      if (!lugar) { if (!veg || veg.tipo === 'trigo' || veg.tipo === 'bambu') continue; lugar = p._detalle && !veg.pintado && calva(x, z, p._detalle, E.paso(esc)) > 0.35 ? 'calva' : suelo === 2 ? 'seco' : 'pradera'; }
      // Manchas: tupidas en el centro, nada entre unas y otras
      const mancha = N.fbm(x / 7.5 - 61.3, z / 7.5 + 44.9, 2) * 0.5 + 0.5;
      const u = lugar === 'calva' ? 1 : Math.max(0, Math.min(1, (mancha - (lugar === 'pradera' || lugar === 'seco' ? 0.42 : 0.26)) / 0.22));
      if (azar(ix, iz, 104) > TUPIDO[lugar] * u * u * (3 - 2 * u) * this.mult) continue;
      const kAlto = E.altoHierbaEn(esc, x, z);
      if (kAlto < 0.6 && lugar !== 'camino') continue; // césped segado
      if (E.pendienteEn(esc, x, z, 0) > 0.7 || !p._libre(x, z, !!junco, y) || (p._villas && p._villas.length && p._enPueblo(x, z) < 1)) continue;
      if (edificios.some(e => Math.hypot(e.x - x, e.z - z) < e.r)) continue;
      // Cada mancha tiene su especie; una de cada cuatro plantas va suelta
      const s = 4.5, jx = N.ruido(x / 5, z / 5) * 1.6, ci = Math.floor((x + jx) / s), cj = Math.floor((z - jx) / s);
      const sp = elegirEspecie(LUGARES[lugar], azar(ix, iz, 105) < 0.25 ? azar(ix, iz, 106) : azar(ci, cj, 107));
      if (PESADAS.has(sp) && azar(ix, iz, 108) > 0.22) continue; // son grandes: pocas y separadas
      if (junco && junco.enAgua && sp !== 'yellowIris' && sp !== 'sedge' && sp !== 'rush') continue; // con los pies en el agua, solo lirios, juncias y juncos
      if (!auto.flores && CON_FLOR.has(sp)) continue;
      const tam = (0.68 + azar(ix, iz, 109) * 0.62) * Math.min(1.25, 0.6 + 0.4 * kAlto) * (PESADAS.has(sp) ? 0.8 : sp === 'yarrow' ? 0.72 : 1);
      (sal[sp] || (sal[sp] = [])).push(x, y - 0.02, z, azar(ix, iz, 110) * Math.PI * 2, tam);
    }
    return sal;
  }
  _agua(esc) { const a = esc.terreno.agua; return a && a.activa ? a.nivel : -Infinity; }
  // Casas y construcciones: ahí dentro no crece nada
  _edificios(esc) {
    return esc.elementos.filter(e => e.tipo === 'casa_pueblo' || e.tipo === 'construccion' || e.tipo === 'molino' || e.tipo === 'ruina')
      .map(e => ({ x: e.x, z: e.z, r: e.tipo === 'casa_pueblo' ? 4.5 * (e.escala || 1) : Math.min(8, E.radioElemento(e) * 0.8) }));
  }

  // Construye de antemano las geometrías de todas las especies: en marcha, cada una que aparece cuesta un tirón
  async preparar(ceder) {
    for (const sp of new Set(Object.values(LUGARES).flatMap(l => l.map(e => Array.isArray(e) ? e[0] : e)))) {
      for (const nivel of PESADAS.has(sp) ? ['far'] : ['mid', 'far']) { geoPlanta(sp, nivel, 0, 0.5); await ceder(); }
    }
  }

  _malla(sp, nivel, n) {
    const k = sp + '|' + nivel; let m = this.mallas.get(k);
    if (m && m.instanceMatrix.count >= n) return m;
    if (m) { this.grupo.remove(m); m.dispose(); }
    const geo = geoPlanta(sp, nivel, 0, 0.5);
    m = new THREE.InstancedMesh(geo, materialPlanta((geo.userData.material && geo.userData.material.roughness) || 0.85, 0.6, this.uTiempo, false, sp, this.radio), Math.ceil(n * 1.3 / 16) * 16);
    m.name = 'Silvestre_' + k; m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.boundingSphere = new THREE.Sphere();
    this.mallas.set(k, m); this.grupo.add(m);
    return m;
  }
  // Teselas cercanas: [{ especie: [...] }, …]. Se reparten en mallas en el siguiente actualizar()
  juntar(teselas) { this.teselas = teselas; this._mira = null; }
  // Solo van a la gráfica las plantas que la cámara tiene delante (con margen): se rehace al girar o al cambiar de teselas
  actualizar(camara) {
    if (!this.teselas) return;
    const d = camara.getWorldDirection(this._dir || (this._dir = new THREE.Vector3())), h = Math.hypot(d.x, d.z);
    const total = !camara.isPerspectiveCamera || h < 0.6; // muy inclinada: se ve alrededor
    const ang = total ? null : Math.atan2(d.z, d.x), m = this._mira;
    if (m && m.total === total && (total || Math.abs(Math.atan2(Math.sin(ang - m.ang), Math.cos(ang - m.ang))) < 0.2)) return;
    this._mira = { total, ang };
    const medio = total ? Math.PI : Math.atan(Math.tan(camara.fov * Math.PI / 360) * camara.aspect / Math.max(0.35, h)) + 0.35;
    this._repartir(camara.position.x, camara.position.z, medio >= Math.PI / 2 ? null : { x: d.x / h, z: d.z / h, cos: Math.cos(medio) });
  }
  _repartir(cx, cz, cono) {
    const R = this.radio + 5, por = new Map(), teselas = this.teselas;
    for (const t of teselas) for (const sp in t) {
      const l = t[sp];
      let listaMid = null, listaFar = null;
      for (let i = 0; i < l.length; i += 5) {
        const d = Math.hypot(l[i] - cx, l[i + 2] - cz);
        if (d > R) continue;
        // 5 m de más a cada lado: la cámara avanza hasta 4 m antes de que se vuelva a repartir
        if (cono && d > 5 && (l[i] - cx + cono.x * 5) * cono.x + (l[i + 2] - cz + cono.z * 5) * cono.z < cono.cos * Math.hypot(l[i] - cx + cono.x * 5, l[i + 2] - cz + cono.z * 5)) continue;
        const cerca = d < this.dCerca && !PESADAS.has(sp);
        if (cerca) { if (!listaMid) por.set(sp + '|mid', listaMid = por.get(sp + '|mid') || []); listaMid.push([d, l, i / 5]); }
        else { if (!listaFar) por.set(sp + '|far', listaFar = por.get(sp + '|far') || []); listaFar.push([d, l, i / 5]); }
      }
    }
    for (const [k, m] of this.mallas) if (!por.has(k)) { m.visible = false; m.count = 0; }
    this.n = 0;
    const v = new THREE.Vector3(), caja = new THREE.Box3();
    for (let [k, lista] of por) {
      const [sp, nivel] = k.split('|');
      if (PESADAS.has(sp) && lista.length > TOPE) lista = lista.sort((a, b) => a[0] - b[0]).slice(0, TOPE);
      const m = this._malla(sp, nivel, lista.length);
      caja.makeEmpty();
      const arr = m.instanceMatrix.array;
      for (let j = 0; j < lista.length; j++) {
        const l = lista[j][1], o = lista[j][2] * 16, mats = matricesDe(l, PIEZAS_SUELO.has(sp) ? (x, z) => E.alturaEn(this.esc, x, z) : null);
        for (let e = 0; e < 16; e++) arr[j * 16 + e] = mats[o + e];
        caja.expandByPoint(v.set(mats[o + 12], mats[o + 13], mats[o + 14]));
      }
      m.count = lista.length; m.visible = true; m.instanceMatrix.needsUpdate = true;
      caja.getBoundingSphere(m.boundingSphere); m.boundingSphere.radius += 2.5;
      this.n += lista.length;
    }
  }
}
