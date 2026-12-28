// Lo que window.WorldAPI le cuenta a una IA sobre cada POI y cómo le corrige lo que escribe mal. Sale del catálogo del
// motor (Escenario.TIPOS), así que un campo nuevo del editor aparece solo. Sin Three.js; tests en test/ia-conoce.test.js.

// Nombre en inglés → propiedad del motor
export const ALIAS = {
  style: 'estilo', realistic: 'realista', waterDepth: 'hondo', keepCliffs: 'respetaParedes', width: 'ancho', height: 'alto', depth: 'fondo',
  length: 'largo', radius: 'radio', span: 'vano', thickness: 'grosor', moss: 'musgo', ivy: 'hiedra', rubble: 'escombros', light: 'luz',
  channel: 'canal', speed: 'velocidad', density: 'densidad', species: 'especie', seed: 'semilla', stone: 'piedra', rock: 'roca', flow: 'caudal',
  pool: 'poza', size: 'tam', color: 'color', open: 'abierta', torches: 'antorchas', smoke: 'humo', count: 'cantidad', shadows: 'sombras',
  maturity: 'madurez', wind: 'viento', orientation: 'orientacion', roadGates: 'puertasCaminos',
  undergrowth: 'sotobosque', undergrowthDensity: 'densidadSoto', treeSize: 'tamano', minHeight: 'altoMin', maxHeight: 'altoMax',
  variation: 'variacion', model: 'modelo', shape: 'forma', roof: 'tejado', wood: 'madera', loot: 'botin', stripes: 'franja', lit: 'encendido', ruined: 'rota', pattern: 'dibujo'
};
const INGLES = {}; for (const [en, es] of Object.entries(ALIAS)) if (!INGLES[es]) INGLES[es] = en;

// Valores en inglés → los del motor (el primero que admita el campo)
const VALORES = {
  oak: 'roble_real roble', pine: 'pino_mediterraneo pino', stone_pine: 'pino_pinonero', umbrella_pine: 'pino_pinonero', cliff_pine: 'pino_acantilado', fir: 'pinsapo', spruce: 'pinsapo', birch: 'abedul_real',
  cherry: 'cerezo', cherry_blossom: 'cerezo', sakura: 'cerezo', almond: 'almendro', willow: 'sauce_lloron', weeping_willow: 'sauce_lloron', maple: 'arce_rojo', red_maple: 'arce_rojo', japanese_maple: 'ptt_arce_japones',
  sweetgum: 'liquidambar', olive: 'olivo', cypress: 'cipres', palm: 'palmera_datilera', date_palm: 'palmera_datilera', coconut_palm: 'ptt_cocotero', cactus: 'cactus', dead: 'seco', dead_tree: 'seco', mixed: 'mixto',
  jacaranda: 'ptt_jacaranda', baobab: 'ptt_baobab', sequoia: 'ptt_secuoya', redwood: 'ptt_secuoya', acacia: 'ptt_acacia', cedar: 'ptt_cedro_atlas', ginkgo: 'ptt_ginkgo', banyan: 'ptt_baniano', flame_tree: 'ptt_flamboyan',
  blue_spruce: 'ptt_picea_azul', araucaria: 'ptt_araucaria', joshua_tree: 'ptt_josue', mangrove: 'ptt_manglar', tree_fern: 'ptt_helecho_arboreo', rainbow_eucalyptus: 'ptt_eucalipto_arcoiris', eucalyptus: 'ptt_eucalipto_arcoiris', beech: 'ptt_haya',
  broken_arch: 'arco_roto', arch: 'arco_roto', tower: 'torre_vigia', watchtower: 'torre_vigia', wall: 'muralla pared', temple: 'templo_ruinas templo', camp: 'campamento', brazier: 'brasero_piedra', pyre: 'gran_pira', great_pyre: 'gran_pira',
  dwarven: 'enana runico_enano enano piedra_enana', elven: 'durin feerico', fortress: 'fortaleza', wooden: 'madera madera_cabana', wood: 'madera madera_cabana', stone: 'piedra piedra_enana piedra_aldeana', rope: 'cuerda', iron: 'hierro',
  arcane: 'arcano', fairy: 'feerico', runic: 'runico_enano obelisco_runico', royal: 'real', pirate: 'pirata', gold: 'oro', gems: 'gemas', relic: 'reliquia', obelisk: 'obelisco_runico', guardian: 'estatua_guardian',
  statue: 'estatua_guardian', circle: 'menhir_circulo', druid: 'menhir_circulo', menhir: 'menhir_circulo', mithril: 'mithril', amethyst: 'amatista', emerald: 'esmeralda', amber: 'ambar', ruby: 'rubi', manual: 'manual', automatic: 'automatica', closed: 'cerrada',
  natural: 'natural', grass: 'hierba', tall_grass: 'hierbaAlta', flowers: 'flores', meadow: 'prado', none: 'nada ninguna ninguno', granite: 'granito', grey: 'gris', gray: 'gris', mossy: 'musgo', stratified: 'estratos', limestone: 'estratos caliza',
  sandstone: 'ocre arenisca', ochre: 'ocre', dark: 'oscura', slate: 'oscura', basalt: 'oscura', snowy: 'nevada', mixed_stone: 'mezcla', varied: 'variada', boulder: 'canto', slab: 'losa', block: 'bloque', needle: 'aguja', split: 'partida',
  half_timbered: 'casa_entramado', timber_frame: 'casa_entramado', cabin: 'cabana', log_cabin: 'madera_cabana', rustic: 'casa_rustica', two_story: 'casa_dos_plantas', andalusian: 'casa_andaluza_5v', hut: 'madera_choza', workshop: 'madera_taller',
  stone_house: 'piedra_aldeana', manor: 'piedra_senorial', tower_house: 'piedra_torre', organic: 'organica', crystal: 'cristalina', clear: 'cristalina', foamy: 'espumosa', rose: 'roseton', rose_window: 'roseton', facade: 'roseton', cathedral: 'roseton', lancet: 'ojival', gothic: 'ojival', window: 'ojival', three: 'triple', rowboat: 'remos', rowing: 'remos', dinghy: 'remos', sailboat: 'vela', sailing: 'vela', furled: 'recogida', moored: 'recogida', blue: 'azul', red: 'roja', green: 'verde', white: 'blanca', yellow: 'amarilla', black: 'negra', unpainted: 'madera', turquoise: 'turquesa', thermal: 'termal', ice: 'hielo', lava: 'lava'
};
const norma = v => String(v).trim().toLowerCase().replace(/[\s-]+/g, '_').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const opciones = c => (c.op || []).map(o => Array.isArray(o) ? o[0] : o);
const campos = (E, tipo) => (E.TIPOS && E.TIPOS[tipo] && E.TIPOS[tipo].campos || []).filter(c => !c.k.includes('.'));

// Propiedades que se pueden escribir en el propio POI, sin meterlas en props
const RESERVADAS = new Set(['id', 'type', 'name', 'pos', 'position', 'zone', 'props', 'rotation', 'scale', 'seed', 'semilla', 'nombre', 'escala', 'y', 'source']);
const DE_MAZMORRA = ['rooms', 'floors', 'level', 'plan', 'roomSize', 'ceilingHeight', 'cathedrals', 'wall', 'floor', 'ceiling', 'corridorWall', 'corridorFloor', 'corridorCeiling', 'fire', 'roomTypes'];
export function propsDirectas(E, tipo, dePueblo) {
  const l = new Set();
  for (const c of campos(E, tipo)) for (const k of [c.k, ...Object.keys(ALIAS).filter(a => ALIAS[a] === c.k)]) if (!RESERVADAS.has(k)) l.add(k);
  if (tipo === 'mazmorra') DE_MAZMORRA.forEach(k => l.add(k));
  if (tipo === 'afloramiento') ['form', 'rubble', 'sink'].forEach(k => l.add(k));
  if (tipo === 'pueblo') { (dePueblo || []).forEach(k => RESERVADAS.has(k) || l.add(k)); l.add('roadGates'); }
  return [...l];
}

// Corrige en `props` los valores que el motor no conoce: traduce los que están en inglés y, si no hay forma, deja el de
// `base` y lo cuenta. Devuelve los avisos
const VALIDAR = new Set(['especie', 'estilo', 'piedra', 'forma', 'sotobosque', 'modelo', 'color', 'botin', 'modoApertura', 'roca', 'estiloAgua', 'suelo', 'columnas', 'franja']);
export function corregirValores(E, tipo, props, base, quien) {
  const avisos = [];
  for (const c of campos(E, tipo)) {
    const v = props[c.k], op = opciones(c);
    if (!VALIDAR.has(c.k) || !op.length || typeof v !== 'string' || op.includes(v)) continue;
    if (c.k === 'especie' && (/^pt:/.test(v) || (E.ARBOLES_GLB && E.ARBOLES_GLB[v]) || (E.ESPECIES || []).some(e => e[0] === v))) continue;
    if (c.k === 'color' && v[0] === '#') continue;
    const n = norma(v), bueno = op.find(o => norma(o) === n) ?? (VALORES[n] || '').split(' ').find(o => op.includes(o));
    if (bueno) { props[c.k] = bueno; continue; }
    const def = base && op.includes(base[c.k]) ? base[c.k] : E.TIPOS[tipo].props && E.TIPOS[tipo].props[c.k];
    if (def == null) delete props[c.k]; else props[c.k] = def;
    if ((n === 'mossy' || n === 'musgo') && campos(E, tipo).some(q => q.k === 'musgo')) { props.musgo = Math.max(Number(props.musgo) || 0, 1); continue; } // «mossy» es cubrirlo de musgo
    avisos.push(`${quien}: ${INGLES[c.k] || c.k} "${v}" no existe; se usa "${def ?? 'el normal'}". Valores: ${op.filter(Boolean).join(' | ')}.`);
  }
  return avisos;
}

// Formas de un outcrop en inglés → las del motor (AFLORAMIENTOS en js/escenario-core.js)
export const FORMAS_ROCA = {
  wall: 'pared', cliff: 'pared', shelf: 'repisa', ledge: 'repisa', pillar: 'pilar', alcove: 'abrigo', overhang: 'abrigo',
  sea_stack: 'farallon', seastack: 'farallon', stack: 'farallon', tor: 'torre', granite_tor: 'torre', columns: 'columnas', basalt_columns: 'columnas', organ: 'columnas', organ_pipes: 'columnas',
  causeway: 'calzada', giants_causeway: 'calzada', mesa: 'mesa', butte: 'mesa'
};
for (const f of new Set(Object.values(FORMAS_ROCA))) FORMAS_ROCA[f] = f;
export const esForma = (q, forma) => !!q && [q, q.props || {}].some(o => [o.form, o.forma, o.shape].some(f => typeof f === 'string' && FORMAS_ROCA[norma(f)] === forma));
// Una forma nueva manda sobre la roca: si no se dijo roca, toma la suya; si se dijo una que no la tiene, se cambia y se avisa
export function ajustarRoca(E, props, pedido, quien) {
  const A = E.AFLORAMIENTOS, avisos = [];
  if (!A || !A.rocas[props.roca]) return avisos;
  const dicha = !!pedido && ['style', 'estilo', 'roca', 'rock'].some(k => pedido[k] != null), conForma = !!pedido && ['form', 'forma', 'shape'].some(k => pedido[k] != null);
  if (props.forma === 'farallon' && conForma && !dicha) props.roca = 'basalto';
  if (A.nuevas[props.forma] && !A.validas[props.roca].includes(props.forma)) {
    const valen = Object.keys(A.validas).filter(r => A.validas[r].includes(props.forma)), antes = props.roca;
    props.roca = props.forma === 'farallon' ? 'basalto' : valen[0];
    if (dicha) avisos.push(`${quien}: la forma "${props.forma}" no existe en ${antes}; se usa ${props.roca}. Rocas que la tienen: ${valen.map(r => A.rocas[r]).join(' | ')}.`);
  } else if (props.roca === 'basalto' && !A.validas.basalto.includes(props.forma)) props.forma = 'columnas';
  return avisos;
}

// Ayuda de cada tipo de POI: { stone_arch: 'span 4..60 (16) · …', … }
export function ayudaPois(E, specs, tipos, fuera) {
  const sal = {};
  for (const t of tipos) {
    const s = specs[t]; if (!s || fuera.has(t)) continue;
    const def = Object.assign({}, E.TIPOS[s.nativeType] && E.TIPOS[s.nativeType].props, s.defaults ? s.defaults(1) : {});
    const l = campos(E, s.nativeType).filter(c => !['semilla', 'nombre', 'piedraPolyHaven', 'tejadoPolyHaven'].includes(c.k)
      && !(c.k === 'estilo' && s.nativeType === 'monolito' && t !== 'totem') && !(c.k === 'estilo' && (s.nativeType === 'molino' || t === 'watchtower'))).map(c => {
      const op = opciones(c).filter(Boolean), v = def[c.k], n = INGLES[c.k] || c.k;
      if (c.k === 'especie') return `${n} (${v}): ver treeSpecies`;
      if (t === 'forest' && c.k === 'densidad') return 'density 0..1 (0.62; de ralo a tupido)';
      const que = op.length ? ' ' + op.join('|') : c.min != null && c.max != null ? ` ${c.min}..${c.max}` : typeof v === 'boolean' ? ' bool' : '';
      return n + que + (v != null && v !== '' && typeof v !== 'object' && typeof v !== 'boolean' ? ` (${v})` : '');
    });
    if (l.length) sal[t] = l.join(' · ');
  }
  return sal;
}
