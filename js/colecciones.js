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
  }
];
export const MODELOS_COLECCION = COLECCIONES.flatMap(c => c.modelos.map(m => Object.assign(m, { coleccion: c.nombre })));
const POR_CLAVE = new Map(MODELOS_COLECCION.flatMap(m => [[m.id, m], [m.ruta, m]]));
/** Modelo de una colección por su id o por su ruta; undefined si no es de ninguna */
export const modeloDeColeccion = clave => POR_CLAVE.get(clave);
/** Los que puede colocar la IA o un juego como «asset» */
export const ASSETS_COLECCION = MODELOS_COLECCION.filter(m => !m.flota);
