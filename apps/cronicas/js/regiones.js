// Mapas del juego y lo que hay en cada uno: solo datos y lógica pura (sin Three.js ni DOM), probado en test/gremios.test.js.
// Se viaja por puertas; cada mapa es una carga nueva (en una tableta, dos mundos a la vez no caben en memoria) y conserva
// lo suyo en partida.sitios: dónde estabas, las hogueras, la marca y las zonas vistas.
// Mapa nuevo: su Blueprint en mundo/, una entrada aquí y la puerta que lleva a él. Lo enseña js/expedicion.js.
//   zonas: la primera que contenga el punto manda. aire: partículas del ambiente (vfx.js), como las de esa región del reino
//   hogueras: [id del Blueprint, nombre]. puertas: { poi: id del Blueprint, a: mapa, texto, abierta?(partida), dormida? } (lo que dice cerrada)
//   bestias: [tipo del bestiario, x, z, cuántos]; los jefes, uno, y no vuelven cuando su contrato está cumplido
//   cierre: { x, z, r, alto, color, abierto(partida), dice(partida) }: un recinto tras una cortina hasta que se gana el paso
//   cofres: { id, x, z, ecos, material, n }. gente: ver js/habitantes.js; aldea dice de qué gremio habla
import { GENTE_VALLE } from './valle.js';
import { GENTE_NIEVE, puertaNieve, ALMENARAS, GLACIAR, glaciarAbierto } from './nieve.js';
import { GENTE_VOLCAN, puertaVolcan, FRAGUAS, CALDERA, calderaAbierta } from './volcan.js';
import { GENTE_CORRO, CORRO, puertaCorro } from './corro.js';
import { GENTE_CANTALBA, GENTE_ALTAGUARDA, GENTE_CALALLAVE, GENTE_CLARALUZ, puertaNatal, puertaSalida } from './natal.js';
import { GENTE_DESIERTO, puertaDesierto, RELOJES, TUMBA, tumbaAbierta } from './desierto.js';

export const MAPAS = {
  reino: { nombre: 'El reino del Umbral', puertas: [{ poi: 'puerta_gremios', a: 'gremios', texto: 'Cruzar la puerta de piedra, al Valle de los Gremios' },
    { poi: 'puerta_cantalba', a: 'cantalba', texto: 'Cruzar el arco de ramas, a Cantalba', nombre: 'Arco de ramas', abierta: puertaNatal('cantalba'), dormida: 'Un arco de ramas trenzadas, dormido. Se abrirá para quien venga de su bosque, o vaya con quien nació en él' },
    { poi: 'puerta_altaguarda', a: 'altaguarda', texto: 'Cruzar el arco de la linde, a Altaguarda', nombre: 'Arco de la linde', abierta: puertaNatal('altaguarda'), dormida: 'Un arco sin escudo: alguien lo ha borrado a golpes. Se abrirá para quien lleve esa sangre, o vaya con quien la lleva' },
    { poi: 'puerta_calallave', a: 'calallave', texto: 'Cruzar el arco del Bastión, a Calallave', nombre: 'Arco sin cerradura', abierta: puertaNatal('calallave'), dormida: 'Un arco con cien llaves talladas y ninguna cerradura. Se abrirá para quien sepa por qué, o vaya con quien lo sabe' },
    { poi: 'puerta_claraluz', a: 'claraluz', texto: 'Cruzar el arco de la vega, a Claraluz', nombre: 'Arco de los colores', abierta: puertaNatal('claraluz'), dormida: 'Un arco de vidrio, transparente del todo. Se teñirá para quien sepa mirar, o vaya con quien sabe' }] },
  gremios: {
    nombre: 'Valle de los Gremios', sub: 'Tres aldeas, tres maneras de pelear', blueprint: '../mundo/valle-de-los-gremios.blueprint.json', nivel: 'Armaduras y contratos',
    llega: 'Tres caminos salen del cruce: el Yunque, el Halcón y el Velo', centro: [0, 40], vista: { x: 0, z: 20, r: 190, alto: 62 },
    puertas: [{ poi: 'puerta_reino', a: 'reino', texto: 'Volver al reino, a la Ciudadela' }, { poi: 'puerta_nieve', a: 'nieve', texto: 'Cruzar la puerta blanca, a Sierra Callada', nombre: 'Puerta blanca', abierta: puertaNieve, dormida: 'La puerta blanca está helada. Solo se abre para quien envía un gremio' },
      { poi: 'puerta_arena', a: 'desierto', texto: 'Cruzar la puerta dorada, a las Arenas de Nahir', nombre: 'Puerta dorada', abierta: puertaDesierto, dormida: 'La puerta dorada está cegada de arena. Solo se abre para quien envía un gremio' },
      { poi: 'puerta_fuego', a: 'volcan', texto: 'Cruzar la puerta roja, a la Fragua Honda', nombre: 'Puerta roja', abierta: puertaVolcan, dormida: 'La puerta roja quema. Solo se abre para quien envía un gremio' },
      { poi: 'puerta_doce', a: 'corro', texto: 'Cruzar la puerta violeta, al Corro de los Doce', nombre: 'Puerta violeta', abierta: puertaCorro, dormida: 'La puerta violeta no se abre para cualquiera. Los Doce solo reciben a quien ya lleva el grado A' }],
    hogueras: [['hoguera_cruce', 'Hoguera del Cruce'], ['hoguera_mina', 'Hoguera de la Bocamina'], ['hoguera_crater', 'Hoguera del Cráter'], ['hoguera_bosque', 'Hoguera del Bosque'], ['hoguera_salon', 'Hoguera del Salón']],
    zonas: [
      { id: 'g_ensayo', nombre: 'El Robledal Mudo', sub: 'Aquí no anidan los pájaros', x: 64, z: 208, r: 34, aire: 'bosque' },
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
    sitios: { mina: [-76, -108], paso: [-58, -242], crater: [55, -338], espesura: [-70, 190], claro: [-46, 262], laberinto: [60, 330], orilla: [196, 224], cementerio: [156, -190], salon: [300, -290], g_huesos: [-76, -108], g_colmillos: [-70, 190], g_umbral: [196, 224] },
    bestias: [
      ['gruben', -76, -108, 3], ['gruben', -106, -76, 2], ['cerbax', -124, -150, 2], ['cerbax', 14, -196, 2], ['gruben', 32, -246, 1], ['aldric', -60, -243, 1], ['magmor', 55, -340, 1],
      ['velkara', -88, 172, 2], ['velkara', -48, 212, 2], ['velkara', 26, 196, 2], ['sporul', -112, 208, 1], ['sporul', -84, 312, 1], ['hrodulf', -46, 262, 1], ['asteron', 60, 330, 1],
      ['nivareth', 190, 216, 2], ['nivareth', 268, 306, 1], ['sorrel', 206, 156, 2], ['sorrel', 122, -164, 2], ['sorrel', 216, -246, 2], ['morgath', 158, -190, 1], ['osric', 300, -294, 1], ['oldrun', 64, 208, 1]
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
      { id: 'n_ensayo', nombre: 'La Loma de la Silla', sub: 'Un cerro que respira', x: 232, z: -136, r: 36, aire: 'nieve' },
      { id: 'n_glaciar', nombre: 'El Glaciar', sub: 'El último examen de los Doce', x: 60, z: -236, r: 56, aire: 'nieve' },
      { id: 'n_puerto', nombre: 'El Puerto', sub: ALMENARAS[2].dicho, x: -165, z: -158, r: 58, aire: 'nieve' },
      { id: 'n_dientes', nombre: 'Los Dientes', sub: ALMENARAS[1].dicho, x: 202, z: 6, r: 62, aire: 'nieve' },
      { id: 'n_mudo', nombre: 'El Bosque Mudo', sub: ALMENARAS[0].dicho, x: -196, z: 66, r: 66, aire: 'nieve' },
      { id: 'n_huellas', nombre: 'Las Doce Huellas', sub: 'Doce piedras y doce manos', x: -92, z: 96, r: 24, aire: 'nieve' },
      { id: 'n_espejo', nombre: 'El Espejo', sub: 'El lago que no se mueve', x: -10, z: 28, r: 74, aire: 'nieve' },
      { id: 'n_refugio', nombre: 'El Refugio', sub: 'Aquí no se apaga la lumbre', x: 0, z: 184, r: 60, aire: 'nieve' }
    ],
    sitios: { glaciar: [60, -214] },
    cierre: { ...GLACIAR, alto: 26, color: '#dff4ff', abierto: p => glaciarAbierto(p.nieve), dice: p => `El Glaciar está cerrado: enciende las tres almenaras (${p.nieve.almenaras.length}/3)` },
    bestias: [
      ['sabrak', -206, 82, 2], ['sabrak', -184, 52, 1], ['bjornheim', -140, 60, 1], ['umgorr', 204, -8, 1], ['hollow', 190, 26, 1], ['sabrak', 128, 44, 2],
      ['bjornheim', -150, -148, 1], ['umgorr', -172, -172, 1], ['hollow', -96, -62, 1], ['sabrak', 20, -84, 2], ['bjornheim', 100, -118, 1], ['cryon', 60, -240, 1], ['mammorak', 232, -136, 1]
    ],
    cofres: [
      { id: 'n_cofre_huellas', x: -92, z: 92, material: 'propio', n: 3, ecos: 60 }, { id: 'n_cofre_dientes', x: 222, z: 6, material: 'propio', n: 4, ecos: 70 },
      { id: 'n_cofre_puerto', x: -186, z: -146, material: 'propio', n: 4, ecos: 70 }, { id: 'n_cofre_glaciar', x: 90, z: -246, material: 'propio', n: 4, ecos: 80 }
    ],
    poni: { x: 9, z: 188 }, gente: GENTE_NIEVE
  },
  // La lección del grado B (desierto.js; la enseña js/desierto-escena.js). Los de los relojes salen aparte, al tocarlos
  desierto: {
    nombre: 'Arenas de Nahir', sub: 'Fueron cuarenta. Volvieron doce', blueprint: '../mundo/arenas-de-nahir.blueprint.json', nivel: 'La lección de la arena',
    llega: 'Sigue la calzada hasta el Pozo', centro: [-150, 40], vista: { x: 0, z: 10, r: 180, alto: 60 },
    puertas: [{ poi: 'puerta_valle', a: 'gremios', texto: 'Volver al Valle de los Gremios' }],
    hogueras: [['hoguera_pozo', 'Hoguera del Pozo'], ['hoguera_garganta', 'Hoguera de la Garganta'], ['hoguera_colosos', 'Hoguera de los Colosos'], ['hoguera_nahir', 'Hoguera de Nahir'], ['hoguera_tumba', 'Hoguera de la Tumba']],
    zonas: [
      { id: 'd_ensayo', nombre: 'El Mar que Fue', sub: 'Se fue el agua. Se quedó lo que vivía en ella', x: -32, z: 256, r: 38, aire: 'arena' },
      { id: 'd_tumba', nombre: 'La Tumba de Nekhemet', sub: 'No quiso morirse, y no lo ha hecho', x: 215, z: -216, r: 62, aire: 'arena' },
      { id: 'd_garganta', nombre: 'La Garganta', sub: RELOJES[1].dicho, x: -70, z: -190, r: 66, aire: 'arena' },
      { id: 'd_colosos', nombre: 'Los Colosos', sub: RELOJES[2].dicho, x: 115, z: 202, r: 58, aire: 'arena' },
      { id: 'd_nahir', nombre: 'Nahir', sub: 'La ciudad que se bebió el desierto', x: 184, z: 20, r: 54, aire: 'arena' },
      { id: 'd_dunas', nombre: 'El Mar de Dunas', sub: RELOJES[0].dicho, x: 0, z: 30, r: 78, aire: 'arena' },
      { id: 'd_pozo', nombre: 'El Pozo', sub: 'Aquí nunca ha faltado el agua', x: -152, z: 56, r: 66, aire: 'arena' }
    ],
    sitios: { tumba: [215, -192] },
    cierre: { ...TUMBA, alto: 24, color: '#ffd98a', abierto: p => tumbaAbierta(p.desierto), dice: p => `La tumba está sellada: despierta los tres relojes de sol (${p.desierto.relojes.length}/3)` },
    bestias: [
      ['ankrath', -62, 64, 2], ['zahrakan', -60, -20, 1], ['ankrath', -92, -140, 1], ['horakh', -52, -152, 1], ['zahrakan', 78, 8, 2], ['ankrath', 52, 112, 2],
      ['horakh', 160, 44, 1], ['anhur', 196, 34, 1], ['zahrakan', 206, -6, 1], ['anhur', 150, 158, 1], ['ankrath', 186, -76, 2], ['horakh', 236, -110, 1], ['nekhemet', 215, -224, 1], ['karkinos', -32, 256, 1]
    ],
    cofres: [
      { id: 'd_cofre_garganta', x: -46, z: -226, material: 'propio', n: 4, ecos: 80 }, { id: 'd_cofre_colosos', x: 115, z: 236, material: 'propio', n: 5, ecos: 90 },
      { id: 'd_cofre_nahir', x: 212, z: 34, material: 'propio', n: 4, ecos: 80 }, { id: 'd_cofre_tumba', x: 243, z: -232, material: 'propio', n: 5, ecos: 100 }
    ],
    poni: { x: -160, z: 30 }, gente: GENTE_DESIERTO
  },

  // La lección del grado A (volcan.js; la enseña js/volcan-escena.js)
  volcan: {
    nombre: 'La Fragua Honda', sub: 'Se fueron todos, menos uno', blueprint: '../mundo/la-fragua-honda.blueprint.json', nivel: 'La lección del fuego',
    llega: 'Sigue la calzada hasta el Yunque Frío', centro: [-160, 40], vista: { x: 20, z: 0, r: 180, alto: 60 },
    puertas: [{ poi: 'puerta_valle', a: 'gremios', texto: 'Volver al Valle de los Gremios' }],
    hogueras: [['hoguera_yunque', 'Hoguera del Yunque Frío'], ['hoguera_fuelle', 'Hoguera del Fuelle'], ['hoguera_ciega', 'Hoguera de la Garganta'], ['hoguera_colada', 'Hoguera de la Colada'], ['hoguera_naves', 'Hoguera de las Naves'], ['hoguera_caldera', 'Hoguera de la Caldera']],
    zonas: [
      { id: 'v_ensayo', nombre: 'La Explanada del Ensayo', sub: 'Algo respira hierro aquí debajo', x: -176, z: -150, r: 40, aire: 'arena' },
      { id: 'v_caldera', nombre: 'La Caldera', sub: 'Un martillo, y nadie que lo pare', x: 200, z: -196, r: 62, aire: 'arena' },
      { id: 'v_ciega', nombre: 'La Fragua Ciega', sub: FRAGUAS[1].dicho, x: -60, z: -176, r: 56, aire: 'arena' },
      { id: 'v_fuelle', nombre: 'La Fragua del Fuelle', sub: FRAGUAS[0].dicho, x: -40, z: 168, r: 50, aire: 'arena' },
      { id: 'v_colada', nombre: 'La Fragua de la Colada', sub: FRAGUAS[2].dicho, x: 170, z: 128, r: 50, aire: 'arena' },
      { id: 'v_naves', nombre: 'Las Naves', sub: 'Aquí guardaban los moldes', x: 172, z: 20, r: 50, aire: 'arena' },
      { id: 'v_rio', nombre: 'El Río de Fuego', sub: 'No se nada', x: 32, z: 40, r: 74, aire: 'arena' },
      { id: 'v_yunque', nombre: 'El Yunque Frío', sub: 'Lo único que se apagó', x: -160, z: 44, r: 66, aire: 'arena' }
    ],
    sitios: { caldera: [200, -176] },
    cierre: { ...CALDERA, alto: 24, color: '#ff8a4a', abierto: p => calderaAbierta(p.volcan), dice: p => `La caldera arde demasiado: forja los tres eslabones para cerrar el fuelle (${p.volcan.fraguas.length}/3)` },
    bestias: [
      ['demonio_lagarto', -96, 104, 2], ['demonio_salamandra', -20, 128, 2], ['durgrim', -40, 156, 1], ['demonio_salamandra', -92, -72, 2], ['demonio_lagarto', -58, -142, 1], ['durgrim', -60, -164, 1],
      ['demonio_lagarto', 0, -10, 2], ['demonio_salamandra', 92, 40, 2], ['demonio_toro', 118, -10, 1], ['demonio_lagarto', 186, 46, 1], ['demonio_salamandra', 176, 92, 1], ['durgrim', 170, 116, 1], ['demonio_toro', 214, 100, 1],
      ['demonio_toro', 176, -66, 1], ['demonio_lagarto', 214, -84, 2], ['brontes', 200, -204, 1], ['ferrum', -176, -150, 1]
    ],
    cofres: [
      { id: 'v_cofre_fuelle', x: -58, z: 194, material: 'propio', n: 5, ecos: 100 }, { id: 'v_cofre_ciega', x: -44, z: -210, material: 'propio', n: 5, ecos: 100 },
      { id: 'v_cofre_naves', x: 190, z: 12, material: 'propio', n: 5, ecos: 110 }, { id: 'v_cofre_caldera', x: 226, z: -214, material: 'propio', n: 6, ecos: 140 }
    ],
    poni: { x: -170, z: 30 }, gente: GENTE_VOLCAN
  },

  // El examen del grado SR (corro.js; lo enseña js/corro-escena.js). Aquí no ronda nadie: los enemigos los trae cada ronda
  corro: {
    nombre: 'El Corro de los Doce', sub: 'Aquí votaban quién subía', blueprint: '../mundo/el-corro-de-los-doce.blueprint.json', nivel: 'Los doce votos',
    llega: 'El Ermitaño te espera junto a la hoguera', centro: [0, 110], vista: { x: 0, z: 0, r: 96, alto: 34 },
    puertas: [{ poi: 'puerta_valle', a: 'gremios', texto: 'Volver al Valle de los Gremios' }],
    hogueras: [['hoguera_corro', 'Hoguera del Corro']],
    zonas: [
      { id: 'k_corro', nombre: 'El Corro', sub: 'Doce piedras, doce votos', x: CORRO.x, z: CORRO.z, r: 44, aire: 'cumbre' },
      { id: 'k_prado', nombre: 'El Prado de la Espera', sub: 'Aquí se sentaban los que aún no habían subido', x: 0, z: 80, r: 62, aire: 'valle' }
    ],
    sitios: { corro: [CORRO.x, CORRO.z], espejo: [CORRO.x, CORRO.z] },
    bestias: [], cofres: [{ id: 'k_cofre_ruina', x: 60, z: 101, material: 'propio', n: 4, ecos: 90 }, { id: 'k_cofre_pinos', x: -61, z: 66, material: 'propio', n: 4, ecos: 90 }],
    poni: { x: -9, z: 112 }, gente: GENTE_CORRO
  },

  // El pueblo de Aelis (natal.js; lo enseña js/natal-escena.js): aquí empieza su historia. La mazmorra es de js/raices-escena.js
  cantalba: {
    nombre: 'Cantalba', sub: 'El pueblo de los pájaros', blueprint: '../mundo/cantalba.blueprint.json', nivel: 'Donde nació Aelis',
    llega: 'El Camino del Este baja hasta el pueblo', centro: [-131, 96], vista: { x: -110, z: 84, r: 132, alto: 42 },
    puertas: [{ poi: 'puerta_reino', a: 'reino', texto: 'Cruzar el arco del este, al reino del Umbral', nombre: 'Arco del este', abierta: puertaSalida('cantalba'), dormida: 'Al otro lado está el reino. Pero Ivo sigue ahí abajo: no te vas sin él' }],
    hogueras: [['hoguera_vado', 'Hoguera del Vado'], ['hoguera_arbol', 'Hoguera del Árbol Madre']],
    zonas: [
      { id: 'c_arbol', nombre: 'El Árbol Madre', sub: 'De una rama suya nació el pueblo', x: -16, z: -198, r: 36, aire: 'bosque' },
      { id: 'c_monolitos', nombre: 'Las Piedras de Escuchar', sub: 'Quien se sienta en medio oye el doble', x: -74, z: -50, r: 24, aire: 'bosque' },
      { id: 'c_torre', nombre: 'La Atalaya Caída', sub: 'Vigilaba el arco', x: 176, z: -52, r: 34, aire: 'bosque' },
      { id: 'c_arco', nombre: 'El Arco del Este', sub: 'Al otro lado, el reino', x: 262, z: 92, r: 34, aire: 'valle' },
      { id: 'c_vado', nombre: 'El Vado del Callado', sub: 'Un río que no hace ruido', x: 60, z: 92, r: 48, aire: 'valle' },
      { id: 'cantalba', nombre: 'Cantalba', sub: 'El pueblo de los pájaros', x: -146, z: 116, r: 82, aire: 'bosque' },
      { id: 'c_senda', nombre: 'La Senda de los Nidales', sub: 'Un nido en cada árbol', x: -20, z: -84, r: 84, aire: 'bosque' }
    ],
    sitios: {},
    bestias: [['sporul', -120, -150, 1], ['velkara', 176, -78, 2], ['dionae', 96, -120, 2], ['sthenos', 130, 176, 1], ['velkara', -190, -70, 2]],
    cofres: [{ id: 'c_cofre_torre', x: 186, z: -62, material: 'propio', n: 2, ecos: 40 }, { id: 'c_cofre_ruina', x: -126, z: -184, material: 'propio', n: 2, ecos: 40 }],
    poni: { x: 14, z: 112 }, gente: GENTE_CANTALBA
  },

  // El pueblo de Darian (natal.js; js/natal-escena.js): el paso que guardaba la fortaleza de Vharek. La mazmorra es de js/guardia-escena.js
  altaguarda: {
    nombre: 'Altaguarda', sub: 'El pueblo que no mira arriba', blueprint: '../mundo/altaguarda.blueprint.json', nivel: 'Donde nació Darian',
    llega: 'El Camino del Paso lleva hasta el pueblo', centro: [-124, 150], vista: { x: -90, z: 118, r: 128, alto: 42 },
    puertas: [{ poi: 'puerta_reino', a: 'reino', texto: 'Cruzar el arco del paso, al reino del Umbral', nombre: 'Arco del paso', abierta: puertaSalida('altaguarda'), dormida: 'Al otro lado está el reino. Pero la guardia sigue esperando: aún no puedes irte' }],
    hogueras: [['hoguera_puente', 'Hoguera del Puente'], ['hoguera_patio', 'Hoguera del Patio de Armas']],
    zonas: [
      { id: 'a_guarda', nombre: 'La Guarda', sub: 'Vharek la dejó llena y no volvió', x: 30, z: -176, r: 52, aire: 'bastion' },
      { id: 'a_familia', nombre: 'Las Tumbas de los Sin Nombre', sub: 'La familia que vive fuera', x: -13, z: 95, r: 20, aire: 'valle' },
      { id: 'a_puente', nombre: 'El Puente del Foso', sub: 'Nadie lo cruza de noche', x: 14, z: 24, r: 32, aire: 'cascada' },
      { id: 'a_subida', nombre: 'La Subida de la Guardia', sub: 'Doscientos años sin un relevo', x: 38, z: -72, r: 52, aire: 'bastion' },
      { id: 'a_arco', nombre: 'El Arco del Paso', sub: 'Al otro lado, el reino', x: 252, z: 196, r: 32, aire: 'valle' },
      { id: 'altaguarda', nombre: 'Altaguarda', sub: 'El pueblo que no mira arriba', x: -124, z: 150, r: 78, aire: 'valle' }
    ],
    sitios: {},
    bestias: [['mordek', 104, -94, 2], ['mordek', -92, -120, 1], ['sthenos', 176, 96, 1], ['velkara', -214, 24, 2], ['velkara', 140, 238, 2]],
    cofres: [{ id: 'a_cofre_atalaya', x: 210, z: 54, material: 'propio', n: 2, ecos: 40 }, { id: 'a_cofre_ruina', x: -190, z: -62, material: 'propio', n: 2, ecos: 40 }],
    poni: { x: -38, z: 112 }, gente: GENTE_ALTAGUARDA
  },

  // El pueblo de Zuri (natal.js; js/natal-escena.js): el de los cerrajeros, junto al mar. La mazmorra es de js/caja-escena.js
  calallave: {
    nombre: 'Calallave', sub: 'Hace las llaves del reino y no cierra una puerta', blueprint: '../mundo/calallave.blueprint.json', nivel: 'Donde nació Zuri',
    llega: 'El Camino de los Molinos baja hasta el mar', centro: [-84, -34], vista: { x: -60, z: 10, r: 132, alto: 40 },
    puertas: [{ poi: 'puerta_reino', a: 'reino', texto: 'Cruzar el arco de los molinos, al reino del Umbral', nombre: 'Arco de los molinos', abierta: puertaSalida('calallave'), dormida: 'Al otro lado está el reino. Pero la deuda vence esta noche: aún no puedes irte' }],
    hogueras: [['hoguera_playa', 'Hoguera de la Playa'], ['hoguera_cala', 'Hoguera de la Cala']],
    zonas: [
      { id: 'c_cala', nombre: 'La Cala del Fiador', sub: 'Nadie viene aquí por gusto', x: 200, z: 64, r: 42, aire: 'cascada' },
      { id: 'c_faro', nombre: 'El Cabo del Farero', sub: 'Un cristal limpio, cada noche', x: -190, z: 106, r: 40, aire: 'cascada' },
      { id: 'c_casa', nombre: 'La Cerrajería', sub: 'La puerta está abierta', x: -14, z: 58, r: 24, aire: 'valle' },
      { id: 'c_puerto', nombre: 'El Embarcadero', sub: 'Sin faro, nadie sale de noche', x: -74, z: 80, r: 36, aire: 'cascada' },
      { id: 'c_torre', nombre: 'La Torre de la Marea', sub: 'Desde aquí se veía entrar a las barcas', x: 112, z: 102, r: 32, aire: 'cascada' },
      { id: 'c_molinos', nombre: 'Los Molinos', sub: 'Viento gratis, el único que no se fía', x: 48, z: -146, r: 40, aire: 'valle' },
      { id: 'c_arco', nombre: 'El Arco de los Molinos', sub: 'Al otro lado, el reino', x: 250, z: -168, r: 32, aire: 'valle' },
      { id: 'calallave', nombre: 'Calallave', sub: 'Hace las llaves del reino y no cierra una puerta', x: -84, z: -34, r: 74, aire: 'valle' }
    ],
    sitios: {},
    bestias: [['sthenos', 132, -40, 2], ['velkara', -226, -76, 2], ['strigor', -160, -176, 2], ['sthenos', 262, -92, 1], ['velkara', 110, -186, 2]],
    cofres: [{ id: 'c_cofre_torre', x: 124, z: 104, material: 'propio', n: 2, ecos: 40 }, { id: 'c_cofre_arco', x: -200, z: -112, material: 'propio', n: 2, ecos: 40 }],
    poni: { x: 2, z: 52 }, gente: GENTE_CALALLAVE
  },

  // El pueblo de Lyra (natal.js; js/natal-escena.js): el de los vidrieros, junto al lago. La mazmorra es de js/catedral-escena.js
  claraluz: {
    nombre: 'Claraluz', sub: 'Donde se tiñe la luz del reino', blueprint: '../mundo/claraluz.blueprint.json', nivel: 'Donde nació Lyra',
    llega: 'El paseo huele a flores recién abiertas', centro: [-92, -32], vista: { x: 20, z: 40, r: 128, alto: 40 },
    puertas: [{ poi: 'puerta_reino', a: 'reino', texto: 'Cruzar el arco del paseo, al reino del Umbral', nombre: 'Arco del paseo', abierta: puertaSalida('claraluz'), dormida: 'Al otro lado está el reino. Pero aquí todo se está apagando: aún no puedes irte' }],
    hogueras: [['horno', 'El Horno de Violante'], ['hoguera_lago', 'Hoguera del Lago']],
    zonas: [
      { id: 'l_isla', nombre: 'La Isla de la Catedral', sub: 'Lo que queda fuera del agua', x: 132, z: 73, r: 34, aire: 'cascada' },
      { id: 'l_taller', nombre: 'El Taller de Violante', sub: 'Aquí se cocina el color', x: -4, z: 42, r: 26, aire: 'valle' },
      { id: 'l_jardines', nombre: 'Los Jardines de Florián', sub: 'Una flor de cada', x: -54, z: 96, r: 30, aire: 'valle' },
      { id: 'l_paseo', nombre: 'El Paseo de los Siete Colores', sub: 'Un árbol para cada uno', x: 8, z: 108, r: 32, aire: 'valle' },
      { id: 'l_muelle', nombre: 'El Muelle del Barquero', sub: 'De noche hay una luz debajo', x: 48, z: 46, r: 24, aire: 'cascada' },
      { id: 'l_salto', nombre: 'El Salto del Vidrio', sub: 'Se oye antes de verse', x: 162, z: -56, r: 36, aire: 'cascada' },
      { id: 'claraluz', nombre: 'Claraluz', sub: 'Donde se tiñe la luz del reino', x: -92, z: -32, r: 74, aire: 'valle' }
    ],
    sitios: {},
    bestias: [['demonio_almizclera', 70, -96, 2], ['demonio_lince', -196, 24, 2], ['strigor', 176, 150, 2], ['demonio_lince', -110, 166, 1], ['sthenos', -30, -150, 2]],
    cofres: [{ id: 'l_cofre_isla', x: 158, z: 70, material: 'propio', n: 2, ecos: 40 }, { id: 'l_cofre_tor', x: -146, z: 140, material: 'propio', n: 2, ecos: 40 }],
    poni: { x: 24, z: 60 }, gente: GENTE_CLARALUZ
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
