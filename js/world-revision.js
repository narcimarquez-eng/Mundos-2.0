// Revisión del mundo para WorldAPI.getSceneReport() (js/world-api.js): caminos imposibles o cortados por el agua, objetos
// en medio del paso, bases en el aire, puentes sin agua o cortos, cascadas sin pared, cámaras enterradas y salidas
// bloqueadas. Cada aviso dice dónde (`at`) y, si tiene arreglo automático, cómo: `fix` se pasa tal cual a patch().
import { medidorAgua, buscarSitios } from './world-medicion.js';
import { pendienteCamino, rodeo } from './world-rutas.js';

const RAD = Math.PI / 180, GR = 180 / Math.PI;
const r1 = v => Math.round(v * 10) / 10;
const idDe = el => String((el.props && el.props._bpId) || el.id);
const grupoDe = el => (el.props && el.props._bpCfg && el.props._bpCfg.group) || null;
const NO_ESTORBA = new Set(['bosque', 'plantio', 'lago', 'agua', 'fauna', 'animales', 'camara', 'viento', 'inicio', 'meta', 'checkpoint', 'plataforma', 'trampolin', 'anillo', 'pueblo', 'puente', 'puente_colgante', 'arco_roca', 'puerta_monumental', 'cascada', 'cueva', 'rampa']);
const EDIFICIOS = new Set(['casa_pueblo', 'ruina', 'molino', 'faro', 'vidriera', 'puerta_monumental', 'portal_magico', 'monolito']);

export function revisar(E, esc, bases) {
  const out = [], els = esc.elementos || [], agua = medidorAgua(E, esc), y = (x, z) => E.alturaEn(esc, x, z), mitad = esc.terreno.tam / 2;
  const hondo = (x, z) => { const w = agua(x, z); return Number.isFinite(w) ? w - y(x, z) : -Infinity; };
  const pend = (x, z, e = 1.5) => Math.atan(Math.hypot(y(x + e, z) - y(x - e, z), y(x, z + e) - y(x, z - e)) / (2 * e)) * GR;
  const obra = el => { if (el.tipo !== 'construccion') return null; const c = E.CONSTRUCCIONES.resolver(el.props); return Object.assign({ puente: c.def.g === 'Puentes' }, c); };
  const caminos = (esc.caminos || []).filter(c => c && c.puntos && c.puntos.length >= 2).map(c => ({ c, rio: E.esRio(c), S: E.muestrearCamino(c, 2) }));
  const radio = el => Math.max(E.radioElemento(el) || 1, el.tipo === 'casa_pueblo' ? 4.5 : 0);

  // Hueco libre más cercano: seco, llano, lejos de otros objetos y de los caminos
  const hueco = (el, maxD = 60) => {
    const R = Math.max(2, radio(el));
    for (let k = 1; k <= 260; k++) {
      const d = maxD * Math.sqrt(k / 260), a = k * 2.3999632, x = el.x + Math.cos(a) * d, z = el.z + Math.sin(a) * d;
      if (Math.abs(x) > mitad - R - 4 || Math.abs(z) > mitad - R - 4 || hondo(x, z) > -0.4 || pend(x, z, Math.max(2, R * 0.6)) > 14) continue;
      if (els.some(o => o !== el && !['bosque', 'plantio', 'fauna', 'animales', 'inicio'].includes(o.tipo) && Math.hypot(o.x - x, o.z - z) < R + radio(o) + 3.6)) continue;
      if (caminos.some(q => q.S.some(s => Math.hypot(s.x - x, s.z - z) < q.c.ancho / 2 + R + 0.5))) continue;
      return { x: r1(x), z: r1(z) };
    }
    return null;
  };
  const mover = el => { const pos = hueco(el); return pos ? { pois: [{ id: idDe(el), pos, exact: true }] } : null; };
  const aviso = (code, severity, message, x, z, mas) => { const w = Object.assign({ code, severity, message, at: [r1(x), r1(z)] }, mas); if (!w.fix) delete w.fix; out.push(w); };

  // Rampa que sigue el camino: alarga el tramo por los dos lados hasta que su pendiente media baja a 15°
  const rampa = (c, S, i) => {
    let a = i, b = i; const cota = S.map(s => y(s.x, s.z)), ok = () => b - a > 4 && Math.abs(cota[b] - cota[a]) <= Math.tan(15 * RAD) * (S[b].d - S[a].d);
    while (!ok()) { if (a > 0) a--; if (b < S.length - 1) b++; if (a === 0 && b === S.length - 1) break; }
    if (!ok() || S[b].d - S[a].d > 160) return null;
    const ks = [a]; while (ks[ks.length - 1] < b) ks.push(Math.min(b, ks[ks.length - 1] + 5));
    const h = k => r1(cota[a] + (cota[b] - cota[a]) * (S[k].d - S[a].d) / (S[b].d - S[a].d)), pt = k => ({ x: r1(S[k].x), z: r1(S[k].z) });
    return { terrainZones: ks.slice(1).map((k, n) => ({ mode: 'ramp', pos: pt(ks[n]), to: pt(k), width: r1(c.ancho + 3), fromHeight: h(ks[n]), toHeight: h(k) })) };
  };

  // --- Caminos
  const puentes = els.filter(el => el.tipo === 'puente' || el.tipo === 'puente_colgante' || (obra(el) || {}).puente)
    .map(el => ({ x: el.x, z: el.z, r: Math.max(6, radio(el)) + 3 }));
  const enPuente = (x, z) => puentes.some(p => Math.hypot(p.x - x, p.z - z) < p.r);
  // También cuenta el cauce de un río que el propio camino haya rellenado al allanarse (lo tapona)
  const rios = caminos.filter(q => q.rio), moja = (x, z) => hondo(x, z) > 0.25 || rios.some(q => q.S.some(s => Math.hypot(s.x - x, s.z - z) < q.c.ancho / 2 + 0.5));
  for (const { c, rio, S } of caminos) {
    const nom = c.nombre || c.id;
    if (rio) {
      // El cauce ya está excavado: se compara la orilla en el nacimiento y en la desembocadura
      const orilla = (q, s) => { const l = Math.hypot(s.x - q.x, s.z - q.z) || 1, nx = -(s.z - q.z) / l, nz = (s.x - q.x) / l, d = c.ancho * 1.6; return (y(q.x + nx * d, q.z + nz * d) + y(q.x - nx * d, q.z - nz * d)) / 2; };
      const n = S.length, sube = orilla(S[n - 1], S[n - 2]) - orilla(S[0], S[1]);
      if (sube > 2) aviso('RIVER_UPHILL', 'warning', `El río «${nom}» va cuesta arriba (${r1(sube)} m más alto al final). El agua corre del primer punto al último: invierte el orden de points.`, S[n - 1].x, S[n - 1].z, { path: c.id, value: r1(sube) });
      continue;
    }
    const { peor, en, largo } = pendienteCamino(E, esc, S, enPuente);
    if (peor > 24) {
      const cuesta = rampa(c, S, en), rutaNueva = !cuesta && !c.cerrado && rodeo(E, esc, c, S, en, { bases });
      const fix = cuesta || (rutaNueva ? { updatePaths: [{ id: c.id, points: rutaNueva }] } : null);
      aviso('PATH_STEEP', peor > 38 ? 'error' : 'warning', `El camino «${nom}» tiene un tramo de ${Math.round(peor)}° (${largo} m por encima de 20°). ${cuesta ? 'El arreglo lo convierte en una rampa suave.' : fix ? 'El arreglo da un rodeo por donde el terreno es suave.' : 'No hay rampa ni rodeo suave posible: cambia sus extremos o allana la ladera.'}`, S[en].x, S[en].z, { path: c.id, value: r1(peor), fix });
    }
    // Tramos bajo el agua sin puente
    for (let i = 0; i < S.length; i++) {
      if (!moja(S[i].x, S[i].z) || enPuente(S[i].x, S[i].z)) continue;
      let k = i; while (k + 1 < S.length && moja(S[k + 1].x, S[k + 1].z)) k++;
      const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, k + 1)], L = Math.hypot(b.x - a.x, b.z - a.z), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
      const cruza = i > 0 && k < S.length - 1;
      if (L > 2.5) aviso('PATH_IN_WATER', 'error', `El camino «${nom}» ${cruza ? 'cruza' : 'acaba en'} ${Math.round(L)} m de agua sin puente.`, x, z, { path: c.id, value: r1(L),
        fix: cruza && L <= 54 ? { pois: [{ type: 'structure', kind: L <= 36 ? 'puente_piedra' : 'puente_colgante_tablas', pos: { x: r1(x), z: r1(z) }, rotation: Math.round((Math.atan2(-(b.z - a.z), b.x - a.x) * GR + 360) % 360), length: Math.ceil(L + 4), width: Math.max(2.5, c.ancho), exact: true }] } : null });
      i = k + 1;
    }
  }

  // --- Objetos
  const vistos = new Map(); // de una hilera o un conjunto, como mucho 3 avisos iguales
  const cabe = (code, el) => { const g = grupoDe(el); if (!g) return true; const k = code + g, n = (vistos.get(k) || 0) + 1; vistos.set(k, n); return n <= 3; };
  for (const el of els) {
    const id = idDe(el), nom = `${el.nombre || id} (${id})`, ob = obra(el), R = radio(el);
    // En medio del paso
    if (!NO_ESTORBA.has(el.tipo) && !(ob && (ob.puente || ob.id === 'portada_verja' || ob.id === 'escalinata'))) {
      const pts = [[el.x, el.z]];
      if (ob && ob.def.modo === 'tramo') for (let t = -0.5; t <= 0.51; t += 0.125) pts.push([el.x + Math.cos(el.rotY * RAD) * ob.largo * t, el.z - Math.sin(el.rotY * RAD) * ob.largo * t]);
      const q = caminos.find(q => !q.rio && q.S.some(s => pts.some(p => Math.hypot(s.x - p[0], s.z - p[1]) < q.c.ancho / 2 - 0.2 + (ob ? 0 : Math.min(R, 3) * 0.35))));
      // Un camino con from/to o que muere en el objeto llega hasta él a propósito
      const llega = q && [q.S[0], q.S[q.S.length - 1]].some(s => Math.hypot(s.x - el.x, s.z - el.z) < R + 3);
      if (q && !llega && cabe('POI_ON_PATH', el)) aviso('POI_ON_PATH', 'warning', `${nom} corta el camino «${q.c.nombre || q.c.id}».`, el.x, el.z, { poiId: id, path: q.c.id, fix: mover(el) });
    }
    // Un canal en un terreno de malla gruesa: los muelles salen anchos y torcidos
    const malla = esc.terreno.tam / (esc.terreno.res - 1), cfg = el.tipo === 'pueblo' && el.props && el.props.cfg;
    if (cfg && cfg.trazado === 'villa' && cfg.arroyo === 'canal' && malla > 2.8) aviso('CANAL_COARSE', 'warning', `${nom} lleva un canal y el terreno de este mapa es basto (un punto cada ${r1(malla)} m): sus muelles quedarán torcidos. Pon un arroyo (stream: "brook") o sube res (detalle del terreno).`, el.x, el.z, { poiId: id, value: r1(malla), fix: { updatePois: [{ id, props: { stream: 'brook' } }] } });
    // Una esquina en el aire
    if (EDIFICIOS.has(el.tipo) && !(el.y > 0.35)) {
      let mn = Infinity, mx = -Infinity; const d = Math.min(R, 9) * 0.7;
      for (let k = 0; k < 8; k++) { const h = y(el.x + Math.cos(k * Math.PI / 4) * d, el.z + Math.sin(k * Math.PI / 4) * d); mn = Math.min(mn, h); mx = Math.max(mx, h); }
      if (mx - mn > 1.2 && cabe('UNEVEN_BASE', el)) aviso('UNEVEN_BASE', 'warning', `${nom} está sobre un suelo con ${r1(mx - mn)} m de desnivel: un lado queda en el aire o enterrado.`, el.x, el.z, { poiId: id, value: r1(mx - mn), fix: { terrainZones: [{ mode: 'flatten', pos: { x: r1(el.x), z: r1(el.z) }, radius: Math.max(8, r1(R * 1.3 / 0.72)), targetHeight: r1(y(el.x, el.z)) }] } });
    }
    // Puentes que no cruzan nada o no llegan a la otra orilla
    if ((ob && ob.puente && ob.id !== 'pasarela' && ob.id !== 'pasaderas') || el.tipo === 'puente_colgante') {
      const L = (ob ? ob.largo : Number(el.props.largo) || 22) * (el.escala || 1), eje = t => [el.x + Math.cos(el.rotY * RAD) * L * t, el.z - Math.sin(el.rotY * RAD) * L * t];
      const [ax, az] = eje(-0.5), [bx, bz] = eje(0.5), borde = Math.min(y(ax, az), y(bx, bz));
      let salva = false;
      for (let t = -0.45; t <= 0.46; t += 0.05) { const [x, z] = eje(t); if (hondo(x, z) > 0.05 || y(x, z) < borde - 1) salva = true; }
      const mojado = [[ax, az], [bx, bz]].filter(p => hondo(p[0], p[1]) > 0.3);
      if (!salva) aviso('BRIDGE_OVER_NOTHING', 'warning', `${nom} no cruza agua ni un hueco. Revisa pos y rotation (su largo va a lo largo de su eje izquierda-derecha).`, el.x, el.z, { poiId: id });
      else if (mojado.length) aviso('BRIDGE_SHORT', 'warning', `${nom} se queda corto: ${mojado.length === 2 ? 'los dos extremos caen' : 'un extremo cae'} en el agua.`, mojado[0][0], mojado[0][1], { poiId: id, fix: ob && L * 1.5 <= ob.def.largo[2] ? { pois: [{ id, length: Math.ceil(L * 1.5) }] } : null });
    }
    // Cascadas que no caen de ninguna pared
    if (el.tipo === 'cascada') {
      const fx = Math.sin(el.rotY * RAD), fz = Math.cos(el.rotY * RAD), alto = (Number(el.props.alto) || 16) * (el.escala || 1), y0 = y(el.x, el.z);
      let arriba = -Infinity; for (let d = 1; d <= 16; d += 1) arriba = Math.max(arriba, y(el.x - fx * d, el.z - fz * d));
      if (arriba - y0 < Math.min(4, alto * 0.4)) {
        // La pared más cercana que valga; primero alrededor y, si no hay, en todo el mapa
        const pared = mas => buscarSitios(E, esc, Object.assign({ kind: 'cliff', minHeight: Math.max(4, alto * 0.6), count: 30 }, mas)).sort((a, b) => Math.hypot(a.x - el.x, a.z - el.z) - Math.hypot(b.x - el.x, b.z - el.z))[0];
        const p = pared({ near: [el.x, el.z] }) || pared();
        aviso('WATERFALL_NO_WALL', 'warning', `${nom} no tiene pared detrás: el terreno solo sube ${r1(Math.max(0, arriba - y0))} m y el salto mide ${r1(alto)} m.`, el.x, el.z, { poiId: id, value: r1(arriba - y0), fix: p ? { pois: [{ id, pos: { x: p.x, z: p.z }, rotation: p.rotation, snapToCliff: false }] } : null });
      }
    }
    // Salida del jugador
    if (el.tipo === 'inicio') {
      const tapa = els.find(o => o !== el && !NO_ESTORBA.has(o.tipo) && !obra(o) && Math.hypot(o.x - el.x, o.z - el.z) < Math.max(1.2, radio(o) * 0.75));
      const mal = hondo(el.x, el.z) > 0.8 ? 'está bajo el agua' : pend(el.x, el.z) > 32 ? 'está en una pendiente donde el jugador resbala' : tapa ? `está dentro de ${tapa.nombre || idDe(tapa)}` : '';
      if (mal) aviso('SPAWN_BLOCKED', 'error', `El punto de salida (${id}) ${mal}.`, el.x, el.z, { poiId: id, fix: mover(el) });
    }
  }

  // --- Cámaras del Blueprint
  for (const [k, c] of Object.entries(esc._bpCameras || {})) {
    const p = c && (c.pos || c.position), v = Array.isArray(p) ? p.map(Number) : p ? [Number(p.x), Number(p.y), Number(p.z)] : null;
    if (!v || v.length < 3 || v.some(n => !Number.isFinite(n)) || c.relativeToGround) continue;
    const w = agua(v[0], v[2]), suelo = Math.max(y(v[0], v[2]), Number.isFinite(w) ? w : -Infinity);
    if (v[1] < suelo + 0.4) aviso('CAMERA_BURIED', 'warning', `La cámara «${k}» queda bajo el suelo o el agua (y ${r1(v[1])}, el suelo está a ${r1(suelo)}).`, v[0], v[2], { camera: k, fix: { cameras: { [k]: Object.assign({}, c, { pos: [v[0], r1(suelo + 2.5), v[2]] }) } } });
  }
  return { avisos: out, mover, el: id => els.find(e => idDe(e) === id) };
}
