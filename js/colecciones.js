// Colecciones: listas de modelos hechos para un juego concreto. Salen en «Elegir modelo → Colecciones» del editor, en la
// búsqueda de la biblioteca y, con su `id`, en AssetRegistry (WorldAPI: { type: 'asset', assetId: 'cruce_…' }).
// Para añadir un modelo: el .glb en glb/<carpeta>/, su miniatura en glb/<carpeta>/mini/<archivo>.webp y una línea aquí.
// `node tools/miniaturas-coleccion.mjs` hace las miniaturas que falten; test/colecciones.test.js comprueba la lista.
//   alto: metros de punta a punta · hunde: metros que van bajo tierra (patas y postes) · radio: de su choque como «asset»
//   flota: se posa sobre el agua en vez de en el fondo (solo desde el editor: no se ofrece a la IA)
export const COLECCIONES = [
  {
    id: 'cruce', nombre: 'El cruce de caminos', icono: '⚔️', carpeta: 'glb/lago/',
    modelos: [
      { id: 'cruce_tendedero_telas', archivo: 'tendedero_telas', nombre: 'Tendedero de telas teñidas', alto: 3.22, hunde: 0.35, radio: 0.45, tags: ['cloth', 'dye', 'clothesline', 'fabric', 'village', 'medieval'] },
      { id: 'cruce_estante_frascos', archivo: 'estante_frascos', nombre: 'Estante de frascos de colores', alto: 2.27, hunde: 0.2, radio: 0.8, tags: ['bottles', 'potions', 'shelf', 'glass', 'alchemy', 'medieval'] },
      { id: 'cruce_vidriera_rota', archivo: 'vidriera_rota', nombre: 'Trozo de vidriera rota', alto: 0.81, hunde: 0.12, radio: 0.45, tags: ['stained glass', 'shards', 'ruin', 'church'] },
      { id: 'cruce_espejo_giratorio', archivo: 'espejo_giratorio', nombre: 'Espejo giratorio de bronce', alto: 2.43, hunde: 0.28, radio: 0.5, tags: ['mirror', 'bronze', 'puzzle', 'light', 'temple'] },
      { id: 'cruce_lente_tripode', archivo: 'lente_tripode', nombre: 'Lente grande con trípode', alto: 2.31, hunde: 0.28, radio: 0.6, tags: ['lens', 'tripod', 'puzzle', 'light', 'observatory'] },
      { id: 'cruce_nenufar', archivo: 'nenufar', nombre: 'Nenúfar', alto: 0.14, flota: true, tags: ['water lily', 'lake', 'pond', 'plant'] }
    ].map(m => Object.assign(m, { ruta: `glb/lago/${m.archivo}.glb`, mini: `glb/lago/mini/${m.archivo}.webp` }))
  },
  {
    id: 'cruce_valle', nombre: 'El cruce de caminos: Valle Quieto', icono: '⏳', carpeta: 'glb/valle/',
    modelos: [
      { id: 'cruce_arco', archivo: 'arco', nombre: 'Arco de runas', alto: 5.15, hunde: 0.5, radio: 3, tags: ['arch', 'portal', 'gate', 'runes', 'magic'] },
      { id: 'cruce_sello', archivo: 'sello', nombre: 'Sello de piedra con cuatro anillos', alto: 3.5, hunde: 0.4, radio: 1.5, tags: ['seal', 'rune', 'stone', 'magic', 'puzzle'] },
      { id: 'cruce_compuerta', archivo: 'compuerta', nombre: 'Compuerta de canal con volante', alto: 4.27, hunde: 1, radio: 1.9, tags: ['sluice', 'gate', 'canal', 'water', 'wood', 'wheel'] },
      { id: 'cruce_torre_reloj', archivo: 'torre_reloj', nombre: 'Torre del reloj', alto: 30, hunde: 1.5, radio: 4.4, tags: ['tower', 'clock', 'lighthouse', 'stone', 'medieval', 'building'] },
      { id: 'cruce_losa_ola', archivo: 'losa_ola', nombre: 'Losa tallada: la ola', alto: 0.42, hunde: 0.3, tags: ['slab', 'carved', 'wave', 'plaza', 'puzzle'] },
      { id: 'cruce_losa_hoja', archivo: 'losa_hoja', nombre: 'Losa tallada: la hoja', alto: 0.42, hunde: 0.3, tags: ['slab', 'carved', 'leaf', 'plaza', 'puzzle'] },
      { id: 'cruce_losa_muralla', archivo: 'losa_muralla', nombre: 'Losa tallada: la muralla', alto: 0.42, hunde: 0.3, tags: ['slab', 'carved', 'wall', 'plaza', 'puzzle'] },
      { id: 'cruce_losa_vidriera', archivo: 'losa_vidriera', nombre: 'Losa tallada: la vidriera', alto: 0.42, hunde: 0.3, tags: ['slab', 'carved', 'glass', 'plaza', 'puzzle'] },
      { id: 'cruce_quemado_1', archivo: 'quemado_1', nombre: 'Árbol quemado alto', alto: 8.65, hunde: 0.39, radio: 0.45, tags: ['burnt', 'tree', 'dead', 'charred', 'forest'] },
      { id: 'cruce_quemado_2', archivo: 'quemado_2', nombre: 'Árbol quemado partido', alto: 5.89, hunde: 0.39, radio: 0.45, tags: ['burnt', 'tree', 'broken', 'charred', 'forest'] },
      { id: 'cruce_quemado_3', archivo: 'quemado_3', nombre: 'Tocón quemado', alto: 3.48, hunde: 0.41, radio: 0.45, tags: ['burnt', 'stump', 'charred', 'forest'] },
      { id: 'cruce_olla', archivo: 'olla', nombre: 'Olla de sopa al fuego', alto: 1.88, hunde: 0.11, radio: 0.8, tags: ['cauldron', 'pot', 'soup', 'campfire', 'cooking'] }
    ].map(m => Object.assign(m, { ruta: `glb/valle/${m.archivo}.glb`, mini: `glb/valle/mini/${m.archivo}.webp` }))
  }
];
export const MODELOS_COLECCION = COLECCIONES.flatMap(c => c.modelos.map(m => Object.assign(m, { coleccion: c.nombre })));
const POR_CLAVE = new Map(MODELOS_COLECCION.flatMap(m => [[m.id, m], [m.ruta, m]]));
/** Modelo de una colección por su id o por su ruta; undefined si no es de ninguna */
export const modeloDeColeccion = clave => POR_CLAVE.get(clave);
/** Los que puede colocar la IA o un juego como «asset» */
export const ASSETS_COLECCION = MODELOS_COLECCION.filter(m => !m.flota);
