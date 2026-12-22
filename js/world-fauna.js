// Fauna para window.WorldAPI (js/world-api.js): entiende las especies que pide una IA (`type: "wildlife"` con `species`) y
// reparte animales sola por el mundo según bioma y lugar (`wildlife: true | 0..1 | { density, species }`). El reparto acaba
// en POIs sueltos y normales (marcados con `auto: true`), que se pueden mover, cambiar o quitar uno a uno.
const clave = v => String(v == null ? '' : v).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s-]+/g, '_');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Lo que vuela o nada es el elemento `fauna` de siempre; lo demás, manadas de `animales`
const AMBIENTAL = {
  pajaros: ['birds', 'bird', 'crow', 'crows', 'raven', 'seagull', 'seagulls', 'gull', 'eagle', 'hawk', 'swallow', 'parrot', 'pajaro', 'aves', 'flock'],
  murcielagos: ['bats', 'bat', 'murcielago'], luciernagas: ['fireflies', 'firefly', 'luciernaga', 'butterflies'], peces: ['fish', 'fishes', 'pez', 'koi', 'salmon', 'trout']
};
const AMBIENTE = { pajaros: { cantidad: 14, radio: 28, altura: 18 }, murcielagos: { cantidad: 14, radio: 14, altura: 6.5 }, luciernagas: { cantidad: 20, radio: 16, altura: 3.2 }, peces: { cantidad: 16, radio: 12, altura: 1 } };
export const especieAmbiental = v => { const k = clave(v); return AMBIENTAL[k] ? k : Object.keys(AMBIENTAL).find(id => AMBIENTAL[id].includes(k)) || null; };

export const nombresAnimales = E => Object.keys(E.ANIMALES).map(id => E.ANIMALES[id].en[0]);
const ALIAS_TIPO = new Set(['wildlife', 'animal', 'animals', 'animales', 'herd', 'fauna']);
const deQuien = poi => poi.species ?? poi.especie ?? (poi.props && (poi.props.species ?? poi.props.especie)) ?? null;

/** Radio en el que vive una manada si el Blueprint no lo dice. */
export const radioManada = (C, n) => Math.round(clamp(6 + C.largo * 4 + n * 0.8, 8, 26));

/**
 * Qué animal es un POI: null si no trata de animales; { error } si pide una especie que no hay;
 * { tipo: 'animales' | 'fauna', especie, props } con sus valores por defecto. También vale el animal como tipo: { type: 'deer' }.
 */
export function animalDePoi(E, poi, conocido) {
  const tipo = clave(poi.type), pide = deQuien(poi) ?? (ALIAS_TIPO.has(tipo) || conocido ? null : poi.type);
  if (!ALIAS_TIPO.has(tipo) && (conocido || !(E.ANIMALES.resolver(poi.type) || especieAmbiental(poi.type)))) return null;
  const id = pide == null ? null : E.ANIMALES.resolver(pide);
  if (id) { const C = E.ANIMALES[id], n = Number(poi.count ?? (poi.props && (poi.props.count ?? poi.props.cantidad))) || C.grupo; return { tipo: 'animales', especie: id, props: { especie: id, cantidad: C.grupo, radio: radioManada(C, n), caracter: 'auto', tamano: 1 } }; }
  // Sin especie, los pájaros de siempre… salvo que el tipo pida un animal de tierra
  const amb = pide == null ? (tipo === 'wildlife' || tipo === 'fauna' ? 'pajaros' : null) : especieAmbiental(pide);
  if (amb) return { tipo: 'fauna', especie: amb, props: Object.assign({ especie: amb }, AMBIENTE[amb]) };
  if (pide == null) return { tipo: 'animales', especie: 'cierva', props: { especie: 'cierva', cantidad: 4, radio: 16, caracter: 'auto', tamano: 1 } };
  return { error: `No hay animal "${pide}". Especies: ${nombresAnimales(E).join(', ')}, birds, bats, fireflies, fish.` };
}

/** Props de una manada en español a partir de las de la WorldAPI ya traducidas (temper, size). */
export function ajustarManada(p) {
  const t = clave(p.temper ?? p.caracter); delete p.temper;
  p.caracter = ['tame', 'calm', 'manso', 'friendly'].includes(t) ? 'manso' : ['shy', 'huidizo', 'flee', 'wild'].includes(t) ? 'huidizo' : 'auto';
  if (p.hunt != null) { if (p.hunt === false) p.caza = false; else delete p.caza; delete p.hunt; }
  if (p.tam != null) { p.tamano = Number(p.tam) || 1; delete p.tam; }
  p.cantidad = clamp(Math.round(Number(p.cantidad) || 1), 1, 24); p.radio = clamp(Number(p.radio) || 16, 3, 200);
  return p;
}

/** Lo que guarda el Blueprint de una manada. */
export const manadaABlueprint = (E, p) => ({ type: 'wildlife', species: (E.ANIMALES[p.especie] || E.ANIMALES.cierva).en[0], count: p.cantidad, radius: p.radio, ...(p.caracter && p.caracter !== 'auto' ? { temper: p.caracter === 'manso' ? 'tame' : 'shy' } : {}), ...(p.tamano && p.tamano !== 1 ? { size: p.tamano } : {}), ...(p.caza === false ? { hunt: false } : {}), seed: p.semilla });

const NATURAL = new Set(['bosque', 'plantio', 'rocas', 'riscos', 'roca', 'arbol', 'fauna', 'animales', 'camara', 'viento', 'lago', 'agua', 'zona', 'texto']);

/**
 * Reparte manadas: pradera, bosque, montaña y orilla, cada especie en su sitio y según el bioma; lejos de casas, del punto de
 * partida, de los caminos y entre sí. `pide`: true, 0..1 o { density, species: ['deer', 'wolf'] }. Devuelve { pois, avisos }.
 */
export function repartirAnimales(E, esc, pide, semilla = 1) {
  const o = pide && typeof pide === 'object' ? pide : { density: pide }, den = clamp(o.density === true || o.density == null ? 0.5 : Number(o.density) || 0, 0, 1), avisos = [];
  if (!den) return { pois: [], avisos };
  let pedidas = null;
  if (Array.isArray(o.species) && o.species.length) {
    pedidas = [...new Set(o.species.map(s => { const id = E.ANIMALES.resolver(s); if (!id && !especieAmbiental(s)) avisos.push(animalDePoi(E, { type: 'wildlife', species: s }).error); return id; }).filter(Boolean))];
    if (!pedidas.length && !o.species.some(especieAmbiental)) return { pois: [], avisos };
  }
  const rnd = E.mulberry32((Number(semilla) || 1) * 131 + 7), tam = esc.terreno.tam, mitad = tam / 2 - 14, y = (x, z) => E.alturaEn(esc, x, z), seco = (x, z) => !(E.aguaEn(esc, x, z) > y(x, z) - 0.15);
  const els = esc.elementos || [], caminos = (esc.caminos || []).filter(c => c.puntos && c.puntos.length > 1).map(c => ({ ancho: c.ancho || 4, S: E.muestrearCamino(c, 6) })), bosques = els.filter(e => e.tipo === 'bosque');
  const cuesta = (x, z, e) => Math.hypot(y(x + e, z) - y(x - e, z), y(x, z + e) - y(x, z - e)) / (2 * e);
  const sitios = [];
  for (let i = 1; i <= 420; i++) {
    // Halton: cubre el mapa sin amontonarse
    let u = 0, v = 0; for (let f = 0.5, k = i; k; k = k >> 1, f /= 2) u += f * (k & 1); for (let f = 1 / 3, k = i; k; k = Math.floor(k / 3), f /= 3) v += f * (k % 3);
    const x = (u * 2 - 1) * mitad, z = (v * 2 - 1) * mitad; if (!seco(x, z)) continue;
    const c = cuesta(x, z, 5); if (c > 0.7) continue;
    if (els.some(e => e.tipo === 'inicio' ? Math.hypot(e.x - x, e.z - z) < 24 : e.tipo === 'animales' ? Math.hypot(e.x - x, e.z - z) < 34 : !NATURAL.has(e.tipo) && Math.hypot(e.x - x, e.z - z) < (E.radioElemento(e) || 3) + 16)) continue;
    if (caminos.some(q => q.S.some(s => Math.hypot(s.x - x, s.z - z) < q.ancho / 2 + 9))) continue;
    const orilla = [0, 1, 2, 3, 4, 5].some(k => !seco(x + Math.cos(k * 1.047) * 11, z + Math.sin(k * 1.047) * 11));
    sitios.push({ x, z, y: y(x, z), c, sitio: orilla ? 'orilla' : bosques.some(b => Math.hypot(b.x - x, b.z - z) < (E.radioElemento(b) || 20) + 4) ? 'bosque' : null });
  }
  const alt = sitios.map(s => s.y).sort((a, b) => a - b), alta = alt.length ? Math.max(alt[Math.floor(alt.length * 0.75)], alt[0] + 9) : 0;
  for (const s of sitios) s.sitio = s.sitio || (s.y >= alta || s.c > 0.38 ? 'montana' : 'pradera');
  const bioma = esc.terreno.bioma, posibles = pedidas || Object.keys(E.ANIMALES).filter(id => E.ANIMALES[id].biomas.includes(bioma));
  const cuantas = clamp(Math.round(den * 10 * clamp((tam / 320) ** 2, 0.35, 2)), 1, 18), pois = [], usos = {}; let total = 0;
  const poner = (s, id) => {
    const C = E.ANIMALES[id], n = clamp(Math.round(C.grupo * (0.7 + 0.6 * rnd())), 1, 9); total += n; usos[id] = (usos[id] || 0) + 1;
    pois.push({ id: 'wild_' + (pois.length + 1), type: 'wildlife', species: C.en[0], count: n, radius: radioManada(C, n), pos: { x: Math.round(s.x), z: Math.round(s.z) }, exact: true, auto: true, seed: 1 + Math.floor(rnd() * 9998) });
  };
  while (posibles.length && pois.length < cuantas && total < 48 && sitios.length) {
    const i = Math.floor(rnd() * sitios.length), s = sitios.splice(i, 1)[0];
    if (pois.some(p => Math.hypot(p.pos.x - s.x, p.pos.z - s.z) < 38)) continue;
    const aqui = posibles.filter(id => E.ANIMALES[id].sitio === s.sitio), pool = aqui.length ? aqui : pedidas || posibles.filter(id => E.ANIMALES[id].sitio === 'pradera');
    if (!pool.length) continue;
    const menos = Math.min(...pool.map(id => usos[id] || 0)); if (menos > 2 && !pedidas) continue;
    const op = pool.filter(id => (usos[id] || 0) === menos); poner(s, op[Math.floor(rnd() * op.length)]);
  }
  if (posibles.length && !pois.length) avisos.push('wildlife: no queda sitio seco y despejado para los animales.');
  // Y una bandada, si no hay ya algo que vuele
  if ((!pedidas || o.species.some(s => especieAmbiental(s) === 'pajaros')) && !els.some(e => e.tipo === 'fauna' && (e.props || {}).especie === 'pajaros')) pois.push({ id: 'wild_birds', type: 'wildlife', species: 'birds', count: 12, radius: Math.round(clamp(tam * 0.12, 24, 60)), pos: { x: Math.round((rnd() - 0.5) * tam * 0.3), z: Math.round((rnd() - 0.5) * tam * 0.3) }, exact: true, auto: true });
  return { pois, avisos };
}
