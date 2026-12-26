// Mapas del juego y lo que hay en cada uno: solo datos y lógica pura (sin Three.js ni DOM), probado en test/gremios.test.js.
// Se viaja por puertas; cada mapa es una carga nueva (en una tableta, dos mundos a la vez no caben en memoria) y conserva
// lo suyo en partida.sitios: dónde estabas, las hogueras, la marca y las zonas vistas.
// Mapa nuevo: su Blueprint en mundo/, una entrada aquí y la puerta que lleva a él. Lo enseña js/expedicion.js.
//   zonas: la primera que contenga el punto manda. aire: partículas del ambiente (vfx.js), como las de esa región del reino
//   hogueras: [id del Blueprint, nombre]. puertas: { poi: id del Blueprint, a: mapa, texto, abierta?(partida), dormida? } (lo que dice cerrada)
//   bestias: [tipo del bestiario, x, z, cuántos]; los jefes, uno, y no vuelven cuando su contrato está cumplido
//   cofres: { id, x, z, ecos, material, n }. gente: ver js/habitantes.js; aldea dice de qué gremio habla
import { GENTE_VALLE } from './valle.js';
import { GENTE_NIEVE, puertaNieve, ALMENARAS } from './nieve.js';

export const MAPAS = {
  reino: { nombre: 'El reino del Umbral', puertas: [{ poi: 'puerta_gremios', a: 'gremios', texto: 'Cruzar la puerta de piedra, al Valle de los Gremios' }] },
  gremios: {
    nombre: 'Valle de los Gremios', sub: 'Tres aldeas, tres maneras de pelear', blueprint: '../mundo/valle-de-los-gremios.blueprint.json', nivel: 'Armaduras y contratos',
    llega: 'Tres caminos salen del cruce: el Yunque, el Halcón y el Velo', centro: [0, 40], vista: { x: 0, z: 20, r: 190, alto: 62 },
    puertas: [{ poi: 'puerta_reino', a: 'reino', texto: 'Volver al reino, a la Ciudadela' }, { poi: 'puerta_nieve', a: 'nieve', texto: 'Cruzar la puerta blanca, a Sierra Callada', nombre: 'Puerta blanca', abierta: puertaNieve, dormida: 'La puerta blanca está helada. Solo se abre para quien envía un gremio' }],
    hogueras: [['hoguera_cruce', 'Hoguera del Cruce'], ['hoguera_mina', 'Hoguera de la Bocamina'], ['hoguera_crater', 'Hoguera del Cráter'], ['hoguera_bosque', 'Hoguera del Bosque'], ['hoguera_salon', 'Hoguera del Salón']],
    zonas: [
      { id: 'g_mina', nombre: 'La Bocamina', sub: 'Abajo todavía pican', x: -76, z: -104, r: 40, aire: 'bastion' },
      { id: 'g_paso', nombre: 'El Paso de Aldric', sub: 'Aquí no pasa nadie', x: -58, z: -242, r: 42, aire: 'bastion' },
      { id: 'g_crater', nombre: 'El Cráter', sub: 'La montaña tiene fiebre', x: 55, z: -338, r: 62, aire: 'cumbre' },
      { id: 'g_claro', nombre: 'El Claro de las Piedras', sub: 'Alguien aúlla de pie', x: -46, z: 262, r: 34, aire: 'bosque' },
      { id: 'g_laberinto', nombre: 'La Plaza de Asterón', sub: 'Todos los caminos acaban en él', x: 60, z: 330, r: 48, aire: 'bosque' },
      { id: 'g_espesura', nombre: 'La Espesura', sub: 'Te han visto primero', x: -70, z: 190, r: 58, aire: 'bosque' },
      { id: 'g_orilla', nombre: 'El Lago del Velo', sub: 'Refleja otro cielo', x: 250, z: 228, r: 92, aire: 'cascada' },
      { id: 'g_cementerio', nombre: 'El Cementerio Viejo', sub: 'La lección no ha terminado', x: 156, z: -196, r: 50, aire: 'cascada' },
      { id: 'g_salon', nombre: 'El Salón de Osric', sub: 'Un rey sin nadie que se vaya', x: 300, z: -294, r: 62, aire: 'cascada' },
      { id: 'penahierro', nombre: 'Peñahierro', sub: 'Aldea del Gremio del Yunque', x: -245, z: -190, r: 112, gremio: 'pesada' },
      { id: 'hondarama', nombre: 'Hondarama', sub: 'Aldea del Gremio del Halcón', x: -245, z: 235, r: 105, gremio: 'ligera', aire: 'bosque' },
      { id: 'torrevela', nombre: 'Torrevela', sub: 'Aldea del Gremio del Velo', x: 255, z: 5, r: 105, gremio: 'mago', aire: 'cascada' },
      { id: 'g_cruce', nombre: 'El Cruce de los Gremios', sub: 'Tres caminos y una hoguera', x: 0, z: 52, r: 58 }
    ],
    sitios: { mina: [-76, -108], paso: [-58, -242], crater: [55, -338], espesura: [-70, 190], claro: [-46, 262], laberinto: [60, 330], orilla: [196, 224], cementerio: [156, -190], salon: [300, -290] },
    bestias: [
      ['gruben', -76, -108, 3], ['gruben', -106, -76, 2], ['cerbax', -124, -150, 2], ['cerbax', 14, -196, 2], ['gruben', 32, -246, 1], ['aldric', -60, -243, 1], ['magmor', 55, -340, 1],
      ['velkara', -88, 172, 2], ['velkara', -48, 212, 2], ['velkara', 26, 196, 2], ['sporul', -112, 208, 1], ['sporul', -84, 312, 1], ['hrodulf', -46, 262, 1], ['asteron', 60, 330, 1],
      ['nivareth', 190, 216, 2], ['nivareth', 268, 306, 1], ['sorrel', 206, 156, 2], ['sorrel', 122, -164, 2], ['sorrel', 216, -246, 2], ['morgath', 158, -190, 1], ['osric', 300, -294, 1]
    ],
    cofres: [
      { id: 'g_cofre_mina', x: -104, z: -122, material: 'hierro', n: 4, ecos: 60 }, { id: 'g_cofre_paso', x: -84, z: -278, material: 'hierro', n: 5, ecos: 80 },
      { id: 'g_cofre_bosque', x: -104, z: 356, material: 'cuero', n: 5, ecos: 80 }, { id: 'g_cofre_ruina', x: -98, z: 142, material: 'cuero', n: 4, ecos: 60 },
      { id: 'g_cofre_lago', x: 322, z: 262, material: 'eter', n: 5, ecos: 80 }, { id: 'g_cofre_tumbas', x: 146, z: -212, material: 'eter', n: 4, ecos: 60 }
    ],
    poni: { x: 8, z: 60 }, gente: GENTE_VALLE
  },
  // La lección del grado C (nieve.js; la enseña js/nieve-escena.js). El botín de material 'propio' es del gremio del héroe
  nieve: {
    nombre: 'Sierra Callada', sub: 'El primer invierno de los Doce', blueprint: '../mundo/sierra-callada.blueprint.json', nivel: 'La lección del frío',
    llega: 'El frío muerde. Ve de fuego en fuego', centro: [0, 176], vista: { x: 0, z: 30, r: 170, alto: 58 },
    puertas: [{ poi: 'puerta_valle', a: 'gremios', texto: 'Volver al Valle de los Gremios' }],
    hogueras: [['hoguera_refugio', 'Hoguera del Refugio'], ['hoguera_espejo', 'Hoguera del Espejo'], ['hoguera_puerto', 'Hoguera del Puerto'], ['hoguera_glaciar', 'Hoguera del Glaciar']],
    zonas: [
      { id: 'n_glaciar', nombre: 'El Glaciar', sub: 'El último examen de los Doce', x: 60, z: -236, r: 56, aire: 'nieve' },
      { id: 'n_puerto', nombre: 'El Puerto', sub: ALMENARAS[2].dicho, x: -165, z: -158, r: 58, aire: 'nieve' },
      { id: 'n_dientes', nombre: 'Los Dientes', sub: ALMENARAS[1].dicho, x: 202, z: 6, r: 62, aire: 'nieve' },
      { id: 'n_mudo', nombre: 'El Bosque Mudo', sub: ALMENARAS[0].dicho, x: -196, z: 66, r: 66, aire: 'nieve' },
      { id: 'n_huellas', nombre: 'Las Doce Huellas', sub: 'Doce piedras y doce manos', x: -92, z: 96, r: 24, aire: 'nieve' },
      { id: 'n_espejo', nombre: 'El Espejo', sub: 'El lago que no se mueve', x: -10, z: 28, r: 74, aire: 'nieve' },
      { id: 'n_refugio', nombre: 'El Refugio', sub: 'Aquí no se apaga la lumbre', x: 0, z: 184, r: 60, aire: 'nieve' }
    ],
    sitios: { glaciar: [60, -214] },
    bestias: [
      ['sabrak', -206, 82, 2], ['sabrak', -184, 52, 1], ['bjornheim', -140, 60, 1], ['umgorr', 204, -8, 1], ['hollow', 190, 26, 1], ['sabrak', 128, 44, 2],
      ['bjornheim', -150, -148, 1], ['umgorr', -172, -172, 1], ['hollow', -96, -62, 1], ['sabrak', 20, -84, 2], ['bjornheim', 100, -118, 1], ['cryon', 60, -240, 1]
    ],
    cofres: [
      { id: 'n_cofre_huellas', x: -92, z: 92, material: 'propio', n: 3, ecos: 60 }, { id: 'n_cofre_dientes', x: 222, z: 6, material: 'propio', n: 4, ecos: 70 },
      { id: 'n_cofre_puerto', x: -186, z: -146, material: 'propio', n: 4, ecos: 70 }, { id: 'n_cofre_glaciar', x: 90, z: -246, material: 'propio', n: 4, ecos: 80 }
    ],
    poni: { x: 9, z: 188 }, gente: GENTE_NIEVE
  }
};

export const zonaDe = (mapa, x, z) => (MAPAS[mapa].zonas || []).find(r => Math.hypot(x - r.x, z - r.z) < r.r) || null;

// Lo que cada mapa guarda aparte
const nuevo = () => ({ pos: null, hogueras: [], ultimaHoguera: null, marca: null, regiones: [] });
const punto = q => (q && Number.isFinite(q.x) && Number.isFinite(q.z) ? { x: q.x, z: q.z } : null), textos = l => (Array.isArray(l) ? l.filter(t => typeof t === 'string') : []);

// Pasa la partida a otro mapa: guarda lo de este y saca lo del otro. pos: dónde estabas (la puerta), para volver a ella
export function cambiarMundo(p, a, pos) {
  if (!MAPAS[a] || a === p.lugar) return false;
  p.sitios = { ...p.sitios, [p.lugar]: { pos: punto(pos) || punto(p.pos), hogueras: p.hogueras, ultimaHoguera: p.ultimaHoguera || null, marca: p.marca || null, regiones: p.regiones } };
  const q = p.sitios[a] || nuevo(); delete p.sitios[a];
  Object.assign(p, { lugar: a, pos: q.pos, hogueras: q.hogueras, ultimaHoguera: q.ultimaHoguera, marca: q.marca, regiones: q.regiones });
  return true;
}
// Una partida guardada (o): las de antes de los mapas están en el reino
export function sanearLugar(p, o) {
  p.lugar = MAPAS[o.lugar] ? o.lugar : 'reino'; p.sitios = {};
  for (const [id, q] of Object.entries((o.sitios && typeof o.sitios === 'object' && o.sitios) || {})) {
    if (!MAPAS[id] || id === p.lugar || !q) continue;
    p.sitios[id] = { pos: punto(q.pos), hogueras: textos(q.hogueras), ultimaHoguera: typeof q.ultimaHoguera === 'string' ? q.ultimaHoguera : null, marca: punto(q.marca), regiones: textos(q.regiones) };
  }
  return p;
}
