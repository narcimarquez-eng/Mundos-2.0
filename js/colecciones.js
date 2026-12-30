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
  },
  {
    id: 'cruce_umbral', nombre: 'El cruce de caminos: la Escalera y La Cumbre', icono: '🌀', carpeta: 'glb/umbral/',
    modelos: [
      { id: 'cruce_peldanos', archivo: 'peldanos', nombre: 'Tramo de escalera de 4 m', alto: 2.63, hunde: 0.27, radio: 3.2, tags: ['stairs', 'steps', 'stone', 'ruins'] },
      { id: 'cruce_pretil', archivo: 'pretil', nombre: 'Antepecho de piedra', alto: 1.44, hunde: 0.36, radio: 2, tags: ['parapet', 'railing', 'stone', 'wall', 'ruins'] },
      { id: 'cruce_muro', archivo: 'muro', nombre: 'Muro en ruinas con arco ciego', alto: 5.63, hunde: 0.4, radio: 2, tags: ['wall', 'ruins', 'arch', 'stone'] },
      { id: 'cruce_columna', archivo: 'columna', nombre: 'Columna con capitel', alto: 7.25, hunde: 0.4, radio: 0.8, tags: ['column', 'pillar', 'ruins', 'stone'] },
      { id: 'cruce_columna_rota', archivo: 'columna_rota', nombre: 'Columna rota', alto: 3.12, hunde: 0.4, radio: 1.6, tags: ['column', 'broken', 'ruins', 'stone'] },
      { id: 'cruce_silla', archivo: 'silla', nombre: 'Trono de piedra', alto: 3.21, hunde: 0.11, radio: 0.8, tags: ['throne', 'chair', 'seat', 'stone', 'runes'] },
      { id: 'cruce_rosa', archivo: 'rosa', nombre: 'Medallón de los Doce', alto: 0.26, hunde: 0.2, radio: 4.6, tags: ['medallion', 'floor', 'circle', 'runes', 'plaza'] },
      { id: 'cruce_portal', archivo: 'portal', nombre: 'Portal de cuatro cerrojos', alto: 8.61, hunde: 0.5, radio: 3.4, tags: ['gate', 'portal', 'door', 'runes', 'dungeon'] },
      { id: 'cruce_portal_hoja', archivo: 'portal_hoja', nombre: 'Hoja del portal', alto: 7.07, hunde: 0, radio: 2, tags: ['door', 'gate', 'leaf', 'wood', 'iron'] },
      { id: 'cruce_prisma', archivo: 'prisma', nombre: 'Cristal oscuro en su pedestal', alto: 2.6, hunde: 0.3, radio: 0.7, tags: ['crystal', 'prism', 'dark', 'magic'] },
      { id: 'cruce_losa_hora', archivo: 'losa_hora', nombre: 'Losa de reloj flotante', alto: 0.94, hunde: 0.92, radio: 1.3, tags: ['slab', 'clock', 'platform', 'floating'] },
      { id: 'cruce_isla_1', archivo: 'isla_1', nombre: 'Isla flotante ancha', alto: 10.48, hunde: 9.72, radio: 5.9, tags: ['island', 'floating', 'rock', 'sky'] },
      { id: 'cruce_isla_2', archivo: 'isla_2', nombre: 'Isla flotante alta', alto: 15.65, hunde: 14.68, radio: 5.2, tags: ['island', 'floating', 'rock', 'sky'] },
      { id: 'cruce_peana', archivo: 'peana', nombre: 'Peana con runas', alto: 1.02, hunde: 0.3, radio: 1.2, tags: ['pedestal', 'plinth', 'runes', 'stone'] },
      { id: 'cruce_quicio', archivo: 'quicio', nombre: 'Rocas de una grieta', alto: 6.86, hunde: 0.86, radio: 3.7, tags: ['rift', 'portal', 'rocks', 'floating', 'magic'] },
      { id: 'cruce_huella_losa', archivo: 'huella_losa', nombre: 'Losa con huellas de bota', alto: 0.90, hunde: 0.88, radio: 1.4, tags: ['slab', 'footprint', 'floor', 'floating', 'puzzle'] },
      { id: 'cruce_giro_centro', archivo: 'giro_centro', nombre: 'Cruce flotante con torno', alto: 7.57, hunde: 6.39, radio: 3.2, tags: ['platform', 'turntable', 'winch', 'floating', 'puzzle'] },
      { id: 'cruce_giro_brazo', archivo: 'giro_brazo', nombre: 'Brazo de puente para el cruce', alto: 2.08, hunde: 1.20, radio: 8.6, tags: ['bridge', 'arm', 'chain', 'modular', 'puzzle'] },
      { id: 'cruce_piedra_flota', archivo: 'piedra_flota', nombre: 'Piedra flotante para saltar', alto: 3.36, hunde: 3.33, radio: 2, tags: ['rock', 'floating', 'platform', 'jump', 'runes'] },
      { id: 'cruce_petate', archivo: 'petate', nombre: 'Petate de viajero', alto: 0.42, hunde: 0.04, radio: 1.2, tags: ['bedroll', 'camp', 'blanket', 'travel'] },
      { id: 'cruce_escudo_roto', archivo: 'escudo_roto', nombre: 'Escudo partido en dos', alto: 1.55, hunde: 0.34, radio: 1.4, tags: ['shield', 'broken', 'metal', 'weapon'] },
      { id: 'cruce_rayas', archivo: 'rayas', nombre: 'Losa con días contados', alto: 1.97, hunde: 0.15, radio: 1.2, tags: ['slab', 'tally', 'stone', 'prison'] },
      { id: 'cruce_ventana_umbral', archivo: 'ventana_umbral', nombre: 'Ventana mágica de arco apuntado', alto: 4.71, hunde: 0.01, radio: 2.1, tags: ['window', 'portal', 'arch', 'magic', 'stone'] },
      { id: 'cruce_abrigo', archivo: 'abrigo', nombre: 'Losa para resguardarse', alto: 2.97, hunde: 0.21, radio: 1.9, tags: ['shelter', 'slab', 'wall', 'cover', 'stone'] },
      { id: 'cruce_nudo', archivo: 'nudo', nombre: 'Piedra con ojal', alto: 0.37, hunde: 0.30, radio: 1.2, tags: ['disc', 'runes', 'floor', 'puzzle', 'magic'] },
      { id: 'cruce_caracola', archivo: 'caracola', nombre: 'Caracola', alto: 0.54, hunde: 0.00, radio: 0.5, tags: ['shell', 'conch', 'sea', 'beach'] },
      { id: 'cruce_nidito', archivo: 'nidito', nombre: 'Nido con tres huevos', alto: 0.20, hunde: 0.00, radio: 0.3, tags: ['nest', 'eggs', 'bird', 'forest'] },
      { id: 'cruce_pincel', archivo: 'pincel', nombre: 'Pincel cargado de pintura', alto: 0.69, hunde: 0.00, radio: 0.1, tags: ['brush', 'paint', 'tool', 'art'] },
      { id: 'cruce_relicario', archivo: 'relicario', nombre: 'Estante de piedra con cosas guardadas', alto: 5.17, hunde: 0.3, radio: 1.8, tags: ['shelf', 'stone', 'storage', 'relic'] },
      { id: 'cruce_monton', archivo: 'monton', nombre: 'Montón de trastos', alto: 2.71, hunde: 0.15, radio: 2.2, tags: ['pile', 'junk', 'heap', 'treasure'] },
      { id: 'cruce_puente', archivo: 'puente', nombre: 'Puente de piedra de 12 m', alto: 2.77, hunde: 1.49, radio: 6.2, tags: ['bridge', 'stone'] },
      { id: 'cruce_balanza', archivo: 'balanza', nombre: 'Balanza gigante', alto: 5.8, hunde: 0.3, radio: 3.4, tags: ['scale', 'balance', 'bronze', 'puzzle'] },
      { id: 'cruce_pesa', archivo: 'pesa', nombre: 'Pesa de bronce con runa', alto: 0.83, hunde: 0, radio: 0.3, tags: ['weight', 'bronze', 'runes', 'puzzle'] },
      { id: 'cruce_prision', archivo: 'prision', nombre: 'Cárcel de cristal', alto: 2.89, hunde: 0.12, radio: 1.4, tags: ['crystal', 'prison', 'cage', 'dark', 'magic'] },
      { id: 'cruce_aro_sello', archivo: 'aro_sello', nombre: 'Trozo de un aro de doce sellos', alto: 3.47, hunde: 0, radio: 5.6, tags: ['ring', 'arch', 'segment', 'runes', 'stone'] },
      { id: 'cruce_coloso', archivo: 'coloso', nombre: 'El Guardián Colosal (animado)', alto: 9.66, hunde: 0.01, radio: 3, tags: ['colossus', 'golem', 'giant', 'boss', 'animated', 'guardian'] }
    ].map(m => Object.assign(m, { ruta: `glb/umbral/${m.archivo}.glb`, mini: `glb/umbral/mini/${m.archivo}.webp` }))
  },
  {
    id: 'cruce_pueblos', nombre: 'El cruce de caminos: el cruce, Altaguarda, Cantalba, Claraluz y el Valle Quieto', icono: '🐦', carpeta: 'glb/cruce/',
    modelos: [
      { id: 'cruce_barrera', archivo: 'barrera', nombre: 'Puesto de guardia con barrera', alto: 7.07, hunde: 0.02, radio: 5.6, tags: ['guard', 'gate', 'barrier', 'checkpoint', 'stone'] },
      { id: 'cruce_cuartel', archivo: 'cuartel', nombre: 'Cuartel en ruinas', alto: 4.74, hunde: 0.22, radio: 9.7, tags: ['barracks', 'ruins', 'fort', 'stone'] },
      { id: 'cruce_almenara', archivo: 'almenara', nombre: 'Almenara', alto: 2.30, hunde: 0.13, radio: 2.4, tags: ['beacon', 'brazier', 'signal', 'stone'] },
      { id: 'cruce_antorcha', archivo: 'antorcha', nombre: 'Antorcha', alto: 0.80, hunde: 0.28, radio: 0.1, tags: ['torch', 'light', 'handheld'] },
      { id: 'cruce_espada_1', archivo: 'espada_1', nombre: 'Espada clavada con cinta azul', alto: 2.01, hunde: 0.28, radio: 0.5, tags: ['sword', 'memorial', 'grave', 'weapon'] },
      { id: 'cruce_espada_2', archivo: 'espada_2', nombre: 'Espada clavada con cinta roja', alto: 2.01, hunde: 0.28, radio: 0.5, tags: ['sword', 'memorial', 'grave', 'weapon'] },
      { id: 'cruce_lapida_1', archivo: 'lapida_1', nombre: 'Lápida entera', alto: 1.97, hunde: 0.30, radio: 1.7, tags: ['grave', 'tombstone', 'cemetery', 'stone'] },
      { id: 'cruce_lapida_2', archivo: 'lapida_2', nombre: 'Lápida desgastada', alto: 1.78, hunde: 0.30, radio: 1.7, tags: ['grave', 'tombstone', 'cemetery', 'stone'] },
      { id: 'cruce_lapida_3', archivo: 'lapida_3', nombre: 'Lápida rota', alto: 1.75, hunde: 0.30, radio: 1.7, tags: ['grave', 'tombstone', 'cemetery', 'stone'] },
      { id: 'cruce_corro', archivo: 'corro', nombre: 'Corro de los músicos', alto: 6.03, hunde: 0.57, radio: 6.7, tags: ['stone', 'circle', 'arch', 'music', 'ruins'] },
      { id: 'cruce_atril', archivo: 'atril', nombre: 'Atril de piedra', alto: 1.30, hunde: 0.06, radio: 0.5, tags: ['lectern', 'stone', 'music'] },
      { id: 'cruce_nido', archivo: 'nido', nombre: 'Árbol seco con el nido de la urraca', alto: 8.53, hunde: 0.45, radio: 3.5, tags: ['dead', 'tree', 'nest', 'magpie'] },
      { id: 'cruce_cesta', archivo: 'cesta', nombre: 'Cesta boca abajo', alto: 0.56, hunde: 0.01, radio: 0.5, tags: ['basket', 'wicker'] },
      { id: 'cruce_horca', archivo: 'horca', nombre: 'Jaula colgada de un poste', alto: 5.25, hunde: 0.41, radio: 1.9, tags: ['birdcage', 'cage', 'hanging', 'bird'] },
      { id: 'cruce_polluelo', archivo: 'polluelo', nombre: 'Polluelo', alto: 0.51, hunde: 0.00, radio: 0.2, tags: ['chick', 'bird', 'animal'] },
      { id: 'cruce_urraca', archivo: 'urraca', nombre: 'Urraca con collar', alto: 0.67, hunde: 0.00, radio: 0.7, tags: ['magpie', 'bird', 'animal'] },
      { id: 'cruce_tocon', archivo: 'tocon', nombre: 'Tocón con raíces', alto: 0.85, hunde: 0.20, radio: 1.1, tags: ['stump', 'tree', 'wood'] },
      { id: 'cruce_tina', archivo: 'tina', nombre: 'Tina de teñir', alto: 1.58, hunde: 0.00, radio: 0.9, tags: ['dye', 'vat', 'barrel', 'wood', 'craft'] },
      { id: 'cruce_cobertizo', archivo: 'cobertizo', nombre: 'Tintorería abierta', alto: 4.16, hunde: 0.30, radio: 4.7, tags: ['shed', 'dyer', 'workshop', 'wool', 'shelter'] },
      { id: 'cruce_pano', archivo: 'pano', nombre: 'Tela tendida', alto: 1.75, hunde: 1.70, radio: 0.8, tags: ['cloth', 'laundry', 'fabric', 'hanging'] },
      { id: 'cruce_hoja_gigante', archivo: 'hoja_gigante', nombre: 'Nenúfar gigante', alto: 1.83, hunde: 1.60, radio: 1.3, tags: ['lily', 'pad', 'water', 'platform', 'plant'] },
      { id: 'cruce_boya', archivo: 'boya', nombre: 'Farol del agua', alto: 2.00, hunde: 0.11, radio: 0.9, tags: ['buoy', 'lantern', 'raft', 'water', 'light'] },
      { id: 'cruce_fanal', archivo: 'fanal', nombre: 'Fanal viejo', alto: 5.94, hunde: 0.16, radio: 2.9, tags: ['lighthouse', 'tower', 'beacon', 'stone', 'ruins'] },
      { id: 'cruce_frasco', archivo: 'frasco', nombre: 'Frasco con luz', alto: 0.34, hunde: 0.00, radio: 0.1, tags: ['jar', 'bottle', 'glass', 'light'] },
      { id: 'cruce_cana_vidrio', archivo: 'cana_vidrio', nombre: 'Banco del vidriero', alto: 1.19, hunde: 0.01, radio: 1.3, tags: ['glassblower', 'bench', 'table', 'craft'] },
      { id: 'cruce_remos', archivo: 'remos', nombre: 'Dos remos', alto: 0.51, hunde: 0.00, radio: 2.7, tags: ['oars', 'boat', 'rowing'] },
      { id: 'cruce_rueda_hora', archivo: 'rueda_hora', nombre: 'Rueda de la hora', alto: 2.99, hunde: 0.08, radio: 1.3, tags: ['clock', 'sundial', 'bronze', 'puzzle'] },
      { id: 'cruce_puente_losa', archivo: 'puente_losa', nombre: 'Trozo de puente de piedra', alto: 1.07, hunde: 0.73, radio: 1.65, tags: ['bridge', 'stone', 'modular'] },
      { id: 'cruce_estribo', archivo: 'estribo', nombre: 'Arranque de puente', alto: 5.52, hunde: 3.77, radio: 2.9, tags: ['bridge', 'stone', 'pillar', 'modular'] },
      { id: 'cruce_farol_alto', archivo: 'farol_alto', nombre: 'Farol alto de hierro', alto: 3.78, hunde: 0.20, radio: 0.5, tags: ['lamp', 'lantern', 'street', 'iron', 'light'] },
      { id: 'cruce_cometa', archivo: 'cometa', nombre: 'Cometa', alto: 2.08, hunde: 1.13, radio: 0.4, tags: ['kite', 'toy', 'cloth'] },
      { id: 'cruce_hogaza', archivo: 'hogaza', nombre: 'Hogaza de pan', alto: 0.25, hunde: 0.02, radio: 0.3, tags: ['bread', 'food', 'loaf'] },
      { id: 'cruce_sombrero', archivo: 'sombrero', nombre: 'Sombrero de paja', alto: 0.17, hunde: 0.00, radio: 0.3, tags: ['hat', 'straw', 'clothes'] },
      { id: 'cruce_campanilla', archivo: 'campanilla', nombre: 'Campanilla de mano', alto: 0.34, hunde: 0.01, radio: 0.12, tags: ['bell', 'bronze', 'handheld'] },
      { id: 'cruce_troncos', archivo: 'troncos', nombre: 'Pila de troncos atada', alto: 2.02, hunde: 0.41, radio: 2.4, tags: ['logs', 'pile', 'timber', 'wood', 'trap'] },
      { id: 'cruce_tronco', archivo: 'tronco', nombre: 'Tronco cortado', alto: 0.81, hunde: 0.37, radio: 2.3, tags: ['log', 'timber', 'wood'] },
      { id: 'cruce_totem', archivo: 'totem', nombre: 'Tótem con runas', alto: 3.50, hunde: 0.30, radio: 0.8, tags: ['totem', 'shaman', 'runes', 'magic', 'wood'] },
      { id: 'cruce_garita', archivo: 'garita', nombre: 'Garita de guardia', alto: 3.48, hunde: 0.30, radio: 1.4, tags: ['guard', 'hut', 'sentry', 'wood', 'shelter'] },
      { id: 'cruce_carreta', archivo: 'carreta', nombre: 'Carreta cargada', alto: 1.71, hunde: 0.06, radio: 2.8, tags: ['cart', 'wagon', 'cargo', 'wood', 'market'] },
      { id: 'cruce_almiar', archivo: 'almiar', nombre: 'Almiar', alto: 3.78, hunde: 0.48, radio: 1.6, tags: ['haystack', 'straw', 'farm', 'field'] },
      { id: 'cruce_espantapajaros', archivo: 'espantapajaros', nombre: 'Espantapájaros', alto: 2.66, hunde: 0.40, radio: 1.1, tags: ['scarecrow', 'farm', 'field', 'straw'] },
      { id: 'cruce_cancela', archivo: 'cancela', nombre: 'Cancela de madera', alto: 1.55, hunde: 0.10, radio: 2.45, tags: ['gate', 'fence', 'farm', 'wood'] }
    ].map(m => Object.assign(m, { ruta: `glb/cruce/${m.archivo}.glb`, mini: `glb/cruce/mini/${m.archivo}.webp` }))
  }
];
export const MODELOS_COLECCION = COLECCIONES.flatMap(c => c.modelos.map(m => Object.assign(m, { coleccion: c.nombre })));
const POR_CLAVE = new Map(MODELOS_COLECCION.flatMap(m => [[m.id, m], [m.ruta, m]]));
/** Modelo de una colección por su id o por su ruta; undefined si no es de ninguna */
export const modeloDeColeccion = clave => POR_CLAVE.get(clave);
/** Los que puede colocar la IA o un juego como «asset» */
export const ASSETS_COLECCION = MODELOS_COLECCION.filter(m => !m.flota);
