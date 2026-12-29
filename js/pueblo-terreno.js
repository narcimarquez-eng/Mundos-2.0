/**
 * El terreno que piden el castillo y el foso de un pueblo «villa»: explana el solar del castillo y cava el foso alrededor
 * de la muralla. Se llama después de E.prepararPueblo y E.conectarCaminosPueblo (las puertas salen de los caminos), y otra
 * vez cuando el pueblo se mueve o cambia: antes de cavar rellena lo que cavó la última vez.
 *
 * Lo que decide queda en el.props.defensas, que se guarda con el escenario: así la muralla que se levanta (js/pueblos3d.js)
 * es la misma alrededor de la que se cavó, y E.aguaEn sabe dónde hay agua.
 */
import { planificarPueblo, opcionesPlano } from './pueblo-plano.js';
import { taparFoso, cavarFoso, muroDe, medidasPueblo, esFortaleza, fueraDe, CASTILLOS } from './pueblo-defensas.js';
import { ARROYOS, cavarArroyo, taparArroyo } from './pueblo-arroyo.js';
import { reservasDePueblo } from './pueblos3d.js';

const CLAVES = ['style', 'size', 'seed', 'forma', 'roadWidth', 'curve', 'houseDensity', 'specialCount', 'hasWalls', 'hasGardens', 'hasProps', 'plaza', 'muralla', 'foso', 'castillo', 'rotation'];
/** Firma de lo que cambia el trazado: si no coincide, lo apuntado en el.props.defensas ya no vale. */
const NUEVAS = ['arroyo', 'iglesia', 'paseo']; // solo cuentan si se usan: la firma de un pueblo guardado antes no cambia
export const firmaDefensas = (el, cfg = el.props.cfg) => CLAVES.map(k => cfg[k]).concat(NUEVAS.filter(k => cfg[k] && cfg[k] !== 'ninguno').map(k => k + ':' + cfg[k]), (cfg.exits || []).map(e => Math.round(e.angle)), Math.round(el.x), Math.round(el.z)).join('|');
/** Lo que el generador necesita saber del terreno ya preparado: { anguloCastillo, trazaMuralla } */
export function defensasDe(el) {
  const d = el.props.defensas; if (!d || d.firma !== firmaDefensas(el)) return null;
  return Object.assign({}, d.castillo != null ? { anguloCastillo: d.castillo } : null, d.lados ? { trazaMuralla: d.lados } : null, d.arroyo ? { trazaArroyo: d.arroyo } : null);
}

const conArroyo = cfg => cfg.trazado === 'villa' && !esFortaleza(cfg) && ARROYOS.indexOf(cfg.arroyo) > 0 && !(cfg.foso && muroDe(cfg));
const quiere = cfg => cfg && cfg.trazado === 'villa' && (esFortaleza(cfg) || conArroyo(cfg) || (cfg.foso && muroDe(cfg)) || CASTILLOS.indexOf(cfg.castillo) > 0);
/** Lo mismo, solo si algo ha cambiado desde la última vez. Devuelve si ha tocado el terreno. */
export function asentarSiCambia(E, esc, el) {
  const d = el.props.defensas; if (!quiere(el.props.cfg) && !d) return false;
  return quiere(el.props.cfg) && d && d.firma === firmaDefensas(el) ? false : asentarDefensas(E, esc, el);
}

export function asentarDefensas(E, esc, el) {
  const cfg = el && el.tipo === 'pueblo' && el.props.cfg; if (!cfg) return false;
  const habia = taparTodo(E, esc, el), riega = conArroyo(cfg), villa = cfg.trazado === 'villa', foso = villa && cfg.foso && muroDe(cfg), sola = esFortaleza(cfg), cast = villa && !sola && CASTILLOS.indexOf(cfg.castillo) > 0;
  delete el.props.defensas;
  if (!foso && !cast && !sola && !riega) return habia;
  const r = (cfg.rotation || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), mundo = (x, z) => ({ x: el.x + x * c - z * s, z: el.z + x * s + z * c }), h0 = E.alturaEn(esc, el.x, el.z);
  const altura = (x, z) => { const m = mundo(x, z); return E.alturaEn(esc, m.x, m.z) - h0; };
  const pols = reservasDePueblo(esc, el, E.dentroTerrenoPueblo).pols.map(p => p.map(q => { const dx = q.x - el.x, dz = q.z - el.z; return { x: dx * c + dz * s, z: -dx * s + dz * c }; }));
  // Los caminos del mapa, fuera del pueblo: el arroyo no puede nacer ni acabar encima de uno (dentro ya los cruzan sus puentes)
  const { R } = medidasPueblo(cfg), sendas = !riega ? [] : (esc.caminos || []).filter(k => k && k.tipo !== 'riachuelo' && k.puntos && k.puntos.length > 1).flatMap(k => k.puntos.slice(1).map((b, i) => { const l = q => { const dx = q.x - el.x, dz = q.z - el.z; return { x: dx * c + dz * s, z: -dx * s + dz * c }; }; return { a: l(k.puntos[i]), b: l(b), w: (k.ancho || 4) / 2 }; }))
    .filter(q => Math.min(Math.hypot(q.a.x, q.a.z), Math.hypot(q.b.x, q.b.z)) < R + 60);
  const enSenda = (x, z, m) => Math.hypot(x, z) > R - 4 && sendas.some(({ a, b, w }) => { const vx = b.x - a.x, vz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(x - a.x - vx * t, z - a.z - vz * t) < m + w + 2; });
  const vetado = (x, z, m, que) => (que === 'arroyo' && enSenda(x, z, m)) || pols.some(P => {
    let dentro = false, d = Infinity;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i], b = P[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) dentro = !dentro;
      const vx = b.x - a.x, vz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(x - a.x - vx * t, z - a.z - vz * t));
    }
    return dentro || d < m;
  });
  const planear = mas => planificarPueblo(opcionesPlano(cfg, Object.assign({ altura, vetado, celda: esc.terreno.tam / (esc.terreno.res - 1) }, mas)));
  let plano = planear({ anguloCastillo: null, trazaMuralla: null, trazaArroyo: null });
  const d = el.props.defensas = { firma: firmaDefensas(el) };
  if (plano.castillo) {
    d.castillo = plano.castillo.a; explanar(E, esc, plano.castillo, mundo);
    const m = mundo(plano.castillo.x, plano.castillo.z); d.solar = { x: Math.round(m.x * 10) / 10, z: Math.round(m.z * 10) / 10, r: Math.round(Math.hypot(plano.castillo.hx, plano.castillo.hz)) + 6 };
    if (foso || riega) plano = planear({ anguloCastillo: d.castillo, trazaMuralla: null, trazaArroyo: null });
  }
  if (sola) { // el recinto entero, llano
    d.lados = plano.muralla.lados; d.solar = { x: el.x, z: el.z, r: plano.R + 8 }; explanarRecinto(E, esc, el, d.lados, c, s);
    const F = plano.fortaleza; d.obra = [F.torre && { x: F.torre.x, z: F.torre.z, w: F.torre.r * 2, d: F.torre.r * 2, h: F.torre.alto, rot: F.torre.rot }, ...[F.palacio, F.cuartel].map(q => q && { x: q.x, z: q.z, w: q.w, d: q.d, h: q.h + 2, rot: q.rot })].filter(Boolean); // para la maqueta de lejos
  }
  if (foso) { d.lados = plano.muralla.lados; cavarFoso(E, esc, el, plano.muralla); }
  if (plano.arroyo) { // otra vez con el trazo ya fijo: así saldrá el mismo plano cuando el cauce esté cavado
    plano = planear({ anguloCastillo: d.castillo != null ? d.castillo : null, trazaMuralla: null, trazaArroyo: plano.arroyo }); cavarArroyo(E, esc, el, plano.arroyo);
  }
  if (E.olvidarRango) E.olvidarRango(esc);
  return true;
}

/** Rellena lo que se cavó para el pueblo la última vez (foso y arroyo). */
export function taparTodo(E, esc, el) { const a = taparFoso(E, esc, el), b = taparArroyo(E, esc, el); return a || b; }

// Llana lo que queda dentro de la muralla, más cerca de lo alto que de lo bajo (domina el terreno), con un talud alrededor
function explanarRecinto(E, esc, el, lados, c, s) {
  const t = esc.terreno, n = t.res, p = t.tam / (n - 1), B = 12, R = Math.max(...lados.map(l => l.h)) * 1.3 + B, dentro = [], borde = [], lim = v => Math.max(0, Math.min(n - 1, v)), I = v => (v + t.tam / 2) / p;
  for (let j = lim(Math.floor(I(el.z - R))); j <= lim(Math.ceil(I(el.z + R))); j++) for (let i = lim(Math.floor(I(el.x - R))); i <= lim(Math.ceil(I(el.x + R))); i++) {
    const x = i * p - t.tam / 2 - el.x, z = j * p - t.tam / 2 - el.z, d = fueraDe(lados, x * c + z * s, -x * s + z * c).d - 3; if (d < 0) dentro.push(j * n + i); else if (d < B) borde.push([j * n + i, d / B]);
  }
  if (!dentro.length) return;
  const y = dentro.map(k => t.alturas[k]).sort((a, b) => a - b)[Math.floor(dentro.length * 0.7)];
  dentro.forEach(k => { t.alturas[k] = y; }); borde.forEach(([k, u]) => { t.alturas[k] = y + (t.alturas[k] - y) * u * u * (3 - 2 * u); });
}

// Llana el solar del castillo a la altura de su puerta y del centro, con un talud corto alrededor
function explanar(E, esc, k, mundo) {
  const t = esc.terreno, n = t.res, p = t.tam / (n - 1), m = mundo(k.x, k.z), a = mundo(k.puerta.x, k.puerta.z), y = E.alturaEn(esc, a.x, a.z) * 0.6 + E.alturaEn(esc, m.x, m.z) * 0.4;
  const q = mundo(k.x + Math.sin(k.rot), k.z + Math.cos(k.rot)), fx = q.x - m.x, fz = q.z - m.z, B = 7, R = Math.hypot(k.hx, k.hz) + B + p, nuevo = [];
  const lim = v => Math.max(0, Math.min(n - 1, v)), I = v => (v + t.tam / 2) / p;
  for (let j = lim(Math.floor(I(m.z - R))); j <= lim(Math.ceil(I(m.z + R))); j++) for (let i = lim(Math.floor(I(m.x - R))); i <= lim(Math.ceil(I(m.x + R))); i++) {
    const dx = i * p - t.tam / 2 - m.x, dz = j * p - t.tam / 2 - m.z, u = Math.abs(dx * fz - dz * fx) - k.hx - 1, v = Math.abs(dx * fx + dz * fz) - k.hz - 1, d = Math.hypot(Math.max(0, u), Math.max(0, v)); if (d >= B) continue;
    const w = 1 - d / B, h = t.alturas[j * n + i]; nuevo.push([j * n + i, h + (y - h) * w * w * (3 - 2 * w)]);
  }
  nuevo.forEach(([q, h]) => { t.alturas[q] = h; });
}
