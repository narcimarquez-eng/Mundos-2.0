// Construcciones de KonstruktJS (MIT, copia local en js/vendor/konstruktjs/): vallas, muros, puentes, pérgolas, cenadores…
// - Se construyen en el marco local del elemento (eje x = largo, giro rotY) con las alturas reales del terreno y, en los
//   puentes, pasarelas y cenadores, el nivel del agua (los pilotes llegan al fondo y el tablero queda por encima del agua).
// - Acabado 'fotos': las piezas de madera, piedra y tejado se pintan con las fotos del motor (assets/texturas), conservando
//   los colores por pieza de KonstruktJS; 'procedural': las texturas propias de KonstruktJS.
// - Colisiones: cajas de las piezas (postes, barandillas, muros…) y el suelo por el que se camina (tablero, peldaños,
//   suelos) para el Modo Prueba; las registra en escena.construccionesVivas y el SDK las recoge.
// La biblioteca se carga al colocar la primera construcción.
import * as THREE from 'three';
import { E, clamp } from './comun.js';

const DEG = Math.PI / 180;
let _K = null;
export function cargarKonstrukt() {
  if (!_K) _K = import('../vendor/konstruktjs/src/index.js');
  return _K;
}

// Fotos del motor por material de KonstruktJS (con colores por vértice: cada pieza guarda su variación)
const FOTOS = { wood: ['madera/t01', 'madera/t07', 'madera/t03'], stone: ['piedra/t05', 'piedra/t08', 'piedra/t01'], roof: ['tejados/t01', 'tejados/t03', 'tejados/t05'] };
const cacheMat = new Map();
function materialFoto(ctx, tipo, semilla) {
  const lista = FOTOS[tipo];
  if (!lista || !ctx || !ctx.matFoto) return null;
  const id = lista[semilla % lista.length];
  if (cacheMat.has(id)) return cacheMat.get(id);
  const base = ctx.matFoto(id, '#ffffff');
  const m = base.clone();
  m.vertexColors = true;
  m.name = 'konstrukt_' + tipo;
  // un toque más claro: los colores por vértice de KonstruktJS están pensados para sus texturas (casi blancas)
  m.color.setScalar(1.25);
  cacheMat.set(id, m);
  return m;
}
let _acabados = null;

// Partes por las que se camina: no son obstáculos (el suelo lo da la superficie de KonstruktJS)
const PISABLE = /plank|deck|tread|landing|ramp|slab|paving|sett|floor|step|stepping|approach|board|stump|beam-top|ledge/;

// Caja orientada (en el mundo) a partir de la matriz de una pieza (cubo unidad centrado → mundo)
const _v = new THREE.Vector3();
function cajaDeMatriz(m) {
  const e = m.elements;
  const ax = [e[0], e[1], e[2]], ay = [e[4], e[5], e[6]], az = [e[8], e[9], e[10]], c = [e[12], e[13], e[14]];
  // eje horizontal principal: el de mayor componente horizontal (x o z local)
  const hx = Math.hypot(ax[0], ax[2]), hz = Math.hypot(az[0], az[2]);
  const eje = hx >= hz ? ax : az;
  let ux = eje[0], uz = eje[2];
  const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
  let yMin = Infinity, yMax = -Infinity, a = 0, b = 0;
  for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
    const px = sx * ax[0] + sy * ay[0] + sz * az[0], py = sx * ax[1] + sy * ay[1] + sz * az[1], pz = sx * ax[2] + sy * ay[2] + sz * az[2];
    yMin = Math.min(yMin, c[1] + py); yMax = Math.max(yMax, c[1] + py);
    a = Math.max(a, Math.abs(px * ux + pz * uz)); b = Math.max(b, Math.abs(-px * uz + pz * ux));
  }
  // rotY del SDK: lx = dx·cos − dz·sin; con el eje u = (cos, −sin)
  const ang = Math.atan2(-uz, ux);
  return { x: c[0], z: c[2], yMin, yMax, hx: a, hz: b, cos: Math.cos(ang), sin: Math.sin(ang), rotY: ang };
}

// Lee la definición, construye el modelo de KonstruktJS y devuelve { modelo, terreno, kind }
export function construirModelo(K, el, esc, baseY) {
  const p = el.props || {};
  const C = E.CONSTRUCCIONES;
  const { def, largo } = C.resolver(p);
  const ang = (el.rotY || 0) * DEG, cs = Math.cos(ang), sn = Math.sin(ang);
  const aMundo = (lx, lz) => [el.x + lx * cs + lz * sn, el.z - lx * sn + lz * cs];
  const alturaLocal = (lx, lz) => { const [x, z] = aMundo(lx, lz); return E.alturaEn(esc, x, z) - baseY; };
  const terreno = { heightAt: alturaLocal };
  if (def.agua && esc.terreno) {
    terreno.waterAt = (lx, lz) => {
      const [x, z] = aMundo(lx, lz);
      const w = E.aguaEn(esc, x, z);
      return Number.isFinite(w) && w > E.alturaEn(esc, x, z) + 0.02 ? w - baseY : null;
    };
  }
  const semilla = Math.max(1, Math.round(Number(p.semilla) || 1)) >>> 0;
  const op = Object.assign({}, def.op || {}, { seed: semilla });
  if (Number(p.ancho) > 0) op.width = Number(p.ancho);
  if (Number(p.alto) > 0) op.height = Number(p.alto);
  let puntos;
  if (def.modo === 'centro') {
    puntos = [{ x: 0, z: 0 }, { x: 3, z: 0 }];
    if (def.tamano) op[def.tamano] = largo / 2;
  } else {
    const curva = clamp(Number(p.curva) || 0, -largo * 0.45, largo * 0.45);
    puntos = Math.abs(curva) > 0.05 && K.axisLimits(def.kind) === undefined
      ? [{ x: -largo / 2, z: 0 }, { x: 0, z: -curva }, { x: largo / 2, z: 0 }]
      : [{ x: -largo / 2, z: 0 }, { x: largo / 2, z: 0 }];
  }
  // Si lo pedido no cabe (un vano imposible, un ancho fuera de rango…), se reintenta con lo de la estructura y,
  // antes de perder su perfil (p. ej. el de mampostería del puente de piedra), sin agua; lo último, solo la semilla
  const base = Object.assign({}, def.op || {}, { seed: semilla }, def.modo === 'centro' && def.tamano ? { [def.tamano]: op[def.tamano] } : {});
  const seco = { heightAt: alturaLocal };
  const intentos = [[op, terreno], [base, terreno]];
  if (terreno.waterAt) intentos.push([op, seco], [base, seco]);
  intentos.push([{ seed: semilla }, terreno]);
  if (terreno.waterAt) intentos.push([{ seed: semilla }, seco]);
  // El puente colgante apoya en las orillas: la biblioteca deja el tablero a más de un metro del suelo y no se podría subir andando.
  // Se prueba lo más bajo que admitan el agua y el terreno
  if (def.kind === 'suspensionBridge') {
    const w = (op.width || 1.25) / 2, orilla = x => Math.max(...[-w, 0, w].map(z => alturaLocal(x, z)));
    intentos.unshift(...[0.2, 0.32, 0.44].map(d => [{ ...op, startY: orilla(-largo / 2) + d, endY: orilla(largo / 2) + d }, terreno]));
  }
  let ultimoError = null;
  for (const [o, t] of intentos) {
    try { return { modelo: K.buildStructure(def.kind, puntos, o, t), terreno: t, kind: def.kind, opciones: o, seco: t === seco && !!terreno.waterAt }; }
    catch (e) { ultimoError = e; }
  }
  throw ultimoError || new Error('KonstruktJS: no se pudo construir ' + def.kind);
}

// Colisionadores (cajas en el mundo) y superficie pisable de un modelo ya construido
export function fisicaDe(K, el, res, baseY) {
  const ang = (el.rotY || 0) * DEG, cs = Math.cos(ang), sn = Math.sin(ang);
  const mundo = new THREE.Matrix4().makeRotationY(ang).setPosition(el.x, baseY, el.z);
  const desc = K.describePlacement(res.modelo.plan, mundo);
  const colisionadores = [];
  for (const c of desc.colliders || []) {
    if (!c.matrix || PISABLE.test(c.role || '')) continue;
    const s = c.size || {};
    if (Math.max(s.x || 0, s.y || 0, s.z || 0) < 0.12) continue; // tornillos, remates, collarines
    const caja = cajaDeMatriz(c.matrix);
    if (caja.yMin - baseY > 2.3 && caja.yMax - caja.yMin < 1.5) continue; // aleros y tejados altos: no estorban al pasar
    colisionadores.push(Object.assign(caja, { id: el.id + '_k' + colisionadores.length, rol: c.role, material: c.material }));
    if (colisionadores.length >= 500) break;
  }
  let superficie = null;
  let walk = null;
  try { walk = K.createWalkSurface(res.terreno); walk.add('k', res.modelo.plan); } catch (e) { walk = null; }
  if (walk) {
    const b = res.modelo.bounds;
    const cxL = (b.min.x + b.max.x) / 2, czL = (b.min.z + b.max.z) / 2;
    superficie = {
      x: el.x + cxL * cs + czL * sn, z: el.z - cxL * sn + czL * cs,
      hx: (b.max.x - b.min.x) / 2 + 0.3, hz: (b.max.z - b.min.z) / 2 + 0.3,
      cos: cs, sin: sn, rotY: ang, yMin: baseY + b.min.y, yMax: baseY + b.max.y,
      // suelo de la estructura bajo (x, z) para unos pies a yPies (null: fuera de ella o se pisa el terreno)
      muestra(x, z, yPies) {
        const dx = x - el.x, dz = z - el.z;
        const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
        let h;
        try { h = walk.sample(lx, lz, yPies == null ? undefined : yPies - baseY); } catch (e) { return null; }
        if (!h || h.source !== 'structure' || !Number.isFinite(h.floorY)) return null;
        return { y: h.floorY + baseY, rol: h.role, bloqueado: !!h.blocked };
      }
    };
  }
  return { colisionadores, superficie };
}

let _ver = 0;
export function crearConstruccion(el, ctx) {
  const g = new THREE.Group();
  g.name = 'Construccion';
  const interior = new THREE.Group();
  g.add(interior);
  const escena = ctx && ctx.escena;
  const p = el.props || {};
  let modelo = null, firma = null, temporizador = null, vivo = true, pidiendo = 0;

  const quitarModelo = () => {
    if (modelo) { modelo.dispose(); modelo = null; }
  };
  const construir = async () => {
    const esc = ctx && ctx.esc;
    if (!esc || !E || !E.CONSTRUCCIONES) return;
    const pid = ++pidiendo;
    if (escena) escena._cargando = (escena._cargando || 0) + 1;
    try {
      const K = await cargarKonstrukt();
      if (!vivo || pid !== pidiendo) return;
      const baseY = E.alturaEn(esc, el.x, el.z) + (el.y || 0);
      const res = construirModelo(K, el, esc, baseY);
      const acabado = p.acabado === 'procedural' ? 'procedural' : 'fotos';
      const semilla = Math.max(1, Math.round(Number(p.semilla) || 1));
      if (acabado === 'procedural') {
        if (!_acabados) _acabados = K.createFinishes({ size: 512, seed: 7 });
        _acabados.apply(res.modelo.group);
      }
      res.modelo.group.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        if (acabado === 'fotos') {
          const m = materialFoto(ctx, o.material && o.material.name, semilla);
          if (m) o.material = m;
        }
        if (o.geometry) o.geometry.userData.konstrukt = true;
      });
      quitarModelo();
      modelo = res.modelo;
      interior.add(modelo.group);
      g.userData.construccion = { kind: res.kind, opciones: res.opciones, seco: !!res.seco, stats: modelo.stats, plan: modelo.plan };
      if (escena) {
        escena.construccionesVivas = escena.construccionesVivas || new Map();
        const f = fisicaDe(K, el, res, baseY);
        escena.construccionesVivas.set(el.id, Object.assign(f, { _ver: ++_ver, kind: res.kind }));
        if (escena._sombrasSucias !== undefined) escena._sombrasSucias = true;
        if (escena.renderer && escena.renderer.shadowMap) escena.renderer.shadowMap.needsUpdate = true;
      }
    } catch (e) {
      console.warn('[construcciones] ' + (p.estructura || '') + ': ' + (e && e.message ? e.message : e));
      g.userData.construccion = { error: String(e && e.message || e) };
    } finally {
      if (escena) escena._cargando = Math.max(0, (escena._cargando || 1) - 1);
    }
  };

  // Construye al colocarse y se rehace (con un pequeño retardo) al mover o girar el elemento
  g.userData.alColocar = () => {
    const esc = ctx && ctx.esc;
    if (!esc) return;
    const s = el.escala || 1;
    interior.scale.setScalar(1 / s); // las medidas son reales: el tamaño se cambia con largo, ancho y alto
    const nueva = [el.x.toFixed(2), el.z.toFixed(2), (el.rotY || 0).toFixed(1), (el.y || 0).toFixed(2), s].join('|');
    if (nueva === firma) return;
    const primera = firma === null;
    firma = nueva;
    clearTimeout(temporizador);
    if (primera) construir();
    else temporizador = setTimeout(construir, 180);
  };
  g.userData.alQuitar = () => {
    vivo = false;
    clearTimeout(temporizador);
    quitarModelo();
    if (escena && escena.construccionesVivas) escena.construccionesVivas.delete(el.id);
  };
  return g;
}
