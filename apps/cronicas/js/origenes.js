// Las cuatro historias que se unen: de dónde viene cada héroe, su prólogo jugable, dónde se encuentra con los demás y qué va
// aprendiendo. Datos y cuentas (sin Three.js ni DOM), probado en test/origenes.test.js. Las montan prologo.js y companeros.js.
//
// Se elige héroe al empezar. Cada prólogo acaba igual: con una esquirla del Sello Mayor (que despierta su primera habilidad) y
// camino de la Ciudadela, donde empieza el capítulo I para todos. Los otros tres se cruzan al recuperar cada Sello, y con los
// cuatro reunidos el Ermitaño cuenta qué son las esquirlas (escena `cuatro` en escenas.js).
//
// En la partida: `heroe` (el elegido), `lleva` (el que se maneja ahora), `prologo` ({ paso, hechas } o null si ya pasó),
// `encuentros` (Sellos cuyo encuentro ya se ha visto), `juntos`, `habVistas` y `libre` (los enlaces directos: todo abierto).
import { PERSONAJES } from './personajes.js';
import { claseDe } from './armaduras.js';
import { hechos } from './gremios.js';

const ORDEN = Object.keys(PERSONAJES), LUGAR = { bosque: 'arquera', cascada: 'vitral', bastion: 'sombra' }, DE_TODOS = 'draconico';
export const NOMBRE = { draconico: 'Darian', arquera: 'Aelis', sombra: 'Zuri', vitral: 'Lyra' };
export const VOZ_HEROE = { draconico: { tono: 108, ritmo: 0.95 }, arquera: { tono: 208, garganta: 1.16 }, sombra: { tono: 186, garganta: 1.12, ritmo: 1.12 }, vitral: { tono: 226, garganta: 1.18, ritmo: 0.94 } };

// Pasos del prólogo: marcas (sitios que se tocan), pelea (enemigos: [tipo, dx, dz, modelo] alrededor de `en`), esquirla y llegar.
// Quien tiene pueblo natal (natal.js) lleva además: habla (con alguien: `a`), bajar (a su mazmorra), campanas, cadenas, cerrojos o luces, jefe, rescate, relevo, prendas o vidriera, y puerta (al reino).
// Los planos con `en` se encuadran donde esté ese héroe, o ese vecino (encuadre); con `quien`, habla él
const GOLPEA = 'Defiéndete con tu nueva habilidad: ';
export const PUERTA = { x: 1, z: 212, r: 17 };
const LLEGAR = { tipo: 'llegar', icono: '🏰', texto: 'Sigue la esquirla hasta la Ciudadela' };
export const CUANTAS = x => (x ? x.n || (x.sitios ? x.sitios.length : 0) : 0); // lo que hay que tocar en un paso
export const ORIGENES = {
  draconico: {
    // Con pueblo propio (natal.js): su historia pasa en Altaguarda y en La Guardia Baja (guardia-escena.js)
    titulo: 'La última guardia', hora: 15, lugar: 'altaguarda', inicio: { x: -18, z: 101, yaw: 2.4 }, llega: { x: -169.2, z: 209.5, yaw: 1.75 }, despeja: [[-170, 209], [-162, 212], [-158, 202]],
    resumen: 'Nació en Altaguarda, al pie de la fortaleza que su antepasado dejó sola. Empieza en casa, la noche en que alguien llama desde arriba.',
    intro: 'La familia de Vharek vive en las afueras de Altaguarda, y nadie pronuncia su nombre. Arriba, en la fortaleza vacía, de noche se ven luces.',
    pasos: [
      { tipo: 'habla', a: 'rodrigo', icono: '📜', texto: 'Habla con Rodrigo, tu padre', escena: [
        { en: 'rodrigo', cuadro: 'cara', quien: 'rodrigo', texto: '«Anoche volvieron a tocar el cuerno, arriba. Tres veces. Es el toque de relevo, Darian».' },
        { en: 'draconico', cuadro: 'cara', quien: 'draconico', texto: '«En la Guarda no queda nadie, padre. Vharek se los llevó a todos».' },
        { en: 'rodrigo', cuadro: 'perfil', quien: 'rodrigo', texto: '«Eso contamos. Hay tres estelas en la subida, de los nuestros que quisieron ir a ver. Léelas antes de juzgarme».' }] },
      { tipo: 'marcas', clase: 'estela', icono: '🪦', accion: 'Leer la estela', texto: 'Sube a la Guarda leyendo las estelas de tu familia', orden: true, sitios: [[-2, 72], [30, -30], [38, -133]],
        dichos: ['«Vharek, Guardián. Bajó a cerrar la grieta y mandó esperar aquí»', '«Su hijo. Llegó a media cuesta. Oyó pasos y se volvió»', '«Su nieta. Llegó al portón. Dentro formaban, y no se atrevió a hablarles»'] },
      { tipo: 'pelea', texto: 'Las estatuas del patio se mueven: defiéndete', dicho: '¡Gárgolas! La grieta ha despertado hasta la piedra', en: [30, -172], enemigos: [['mordek', -8, -4], ['mordek', 8, -6]] },
      { tipo: 'bajar', icono: '🏰', texto: 'Baja a La Guardia Baja, bajo la fortaleza' },
      { tipo: 'cadenas', dentro: true, n: 3, icono: '⛓', texto: 'Corta las cadenas que sostienen la jaula',
        dichos: ['Llevan el escudo de Vharek. No defienden la cadena: cumplen una orden', 'En la pared han ido apuntando los días. Son más de setenta mil', 'La última. En el foso, la jaula sube, y algo brilla debajo'] },
      { tipo: 'esquirla', dentro: true, icono: '✧', texto: 'Coge lo que guardaba la jaula' },
      { tipo: 'pelea', dentro: true, usa: true, texto: GOLPEA },
      { tipo: 'jefe', dentro: true, icono: '⚔', texto: 'Preséntate ante el capitán de la guardia' },
      { tipo: 'relevo', dentro: true, icono: '📖', texto: 'Firma el relevo en el libro de guardia', escena: [
        { en: 'draconico', cuadro: 'perfil', texto: 'El libro estaba abierto por el día en que Vharek se marchó. Debajo, una sola palabra repetida: «Esperamos».' },
        { en: 'draconico', cuadro: 'cara', quien: 'draconico', texto: '«Darian, de la sangre de Vharek. Relevo hecho. Podéis descansar».' },
        { en: 'draconico', cuadro: 'lejos', texto: 'Se oyó una orden, muy bajo, y luego nada. Una a una, las luces de la Guarda se apagaron.' }] },
      { tipo: 'habla', a: 'rodrigo', icono: '📜', texto: 'Cuéntale a tu padre lo que has visto', escena: [
        { en: 'rodrigo', cuadro: 'lejos', texto: 'Aquella noche no hubo luces arriba. Por la mañana, medio pueblo esperaba a la puerta de los Vharek.' },
        { en: 'rodrigo', cuadro: 'cara', quien: 'rodrigo', texto: '«Doscientos años pensando que se los llevó. Y los dejó cuidando eso que traes».' },
        { en: 'draconico', cuadro: 'cara', quien: 'draconico', texto: '«Es del Sello que él rompió. Vharek no volvió, padre. Voy a ir yo a terminar su guardia».' },
        { en: 'rodrigo', cuadro: 'perfil', quien: 'rodrigo', texto: '«Entonces la espada ya no es prestada: es tuya. Ve por el arco del paso, y mira a la cumbre por mí».' }] },
      { tipo: 'puerta', poi: 'puerta_reino', icono: '⛩', texto: 'Cruza el arco del paso, al reino de la grieta' },
      LLEGAR
    ],
    decorado: [['tumba', -11.1, 89.6, 0.2], ['tumba', -8.5, 88.8, -0.1], ['tumba', -5.9, 89.4, -0.3], ['tumba', -9.9, 86.4, 0.1], ['tumba', -7.1, 86.0, -0.2], ['tumba', -3.9, 87.4, -0.4]],
    inicioEscena: [
      { de: [-20, 66, 34], a: [-46, 84, 26], mira: [-124, 150, 6], texto: 'Altaguarda vive de espaldas a su montaña. A quien pregunta, le hablan del tiempo.' },
      { de: [74, -96, 24], a: [54, -114, 16], mira: [30, -160, 6], texto: 'Hace doscientos años, el Guardián Vharek salió de esa fortaleza. Dejó dicho que volvería.' },
      { en: 'draconico', cuadro: 'cara', quien: 'draconico', texto: '«Mi padre decía que no era culpa nuestra. Pero nunca se atrevía a mirar arriba».' }
    ],
    llegaEscena: [
      { en: 'draconico', cuadro: 'lejos', texto: 'El arco daba a la Linde del Sur, donde acaban los caminos del reino.' },
      { en: 'draconico', cuadro: 'espalda', texto: 'Sobre la cumbre, el cielo seguía abierto. La herida tenía la edad de su apellido.' },
      { en: 'draconico', cuadro: 'cara', quien: 'draconico', texto: '«Ahí la tienes, Vharek. La esquirla tira hacia esas murallas. Vamos a terminar esto».' }
    ],
    esquirla: [
      { en: 'draconico', cuadro: 'perfil', texto: 'Bajo la jaula ardía un trozo de cristal. En el suelo, una orden grabada: «Para uno de mi sangre».' },
      { en: 'draconico', cuadro: 'cara', quien: 'draconico', texto: '«Está caliente. Y late… No los dejaste olvidados, Vharek. Los dejaste guardando esto».' }
    ],
    encuentro: [
      { en: 'draconico', cuadro: 'lejos', texto: 'Alguien más ha seguido la luz hasta aquí, con una camisa remendada y la espada de su padre.' },
      { en: 'draconico', cuadro: 'cara', quien: 'draconico', texto: '«Soy Darian, de Altaguarda. Un antepasado mío abrió esa grieta, y yo vengo a cerrarla».' },
      { en: 'draconico', cuadro: 'perfil', quien: 'draconico', texto: '«Mi esquirla late igual que la tuya. Te espero en la Ciudadela: si me necesitas, iré yo».' }
    ],
    junto: '«Uno lo guardaba la guardia de Vharek. Doscientos años en su puesto, para que alguien lo devolviera».',
    dichos: ['La gente me mira la cara, y luego mira al suelo. Ya se acostumbrarán.', 'Cuando subamos, déjame ir delante. Es lo único que pido.', 'Orvan se quedó cuando todos se fueron. Como los de mi casa. Alguien tenía que ir a decirles que ya estaba.', 'Mi padre ha subido al portón y ha mirado a la cumbre. Dice que es bonita.']
  },
  arquera: {
    // Con pueblo propio (natal.js): su historia pasa en Cantalba y en Las Raíces Hondas. Los pasos con `dentro` son de la mazmorra
    // (raices-escena.js). llega: por dónde entra en el reino. despeja: lo que tiene que estar tranquilo cuando llega
    titulo: 'El bosque callado', hora: 8, lugar: 'cantalba', inicio: { x: -131, z: 90, yaw: -1.03 }, llega: { x: -191.8, z: 110.7, yaw: 1.05 }, despeja: [[-192, 111], [-186, 106], [-180, 114]],
    resumen: 'Nació en Cantalba, el pueblo de los pájaros, donde ya no canta ninguno. Empieza en casa, el día que su hermano sigue una canción bajo tierra.',
    intro: 'En Cantalba cada familia cuida un pájaro. Hace tres lunas callaron todos, y esta noche el hermano de Aelis se ha ido detrás de una canción.',
    pasos: [
      { tipo: 'habla', a: 'oriana', icono: '📜', texto: 'Habla con Oriana, tu abuela', escena: [
        { en: 'oriana', cuadro: 'cara', quien: 'oriana', texto: '«Aelis, hija. Ivo no ha dormido en casa. Anoche decía que oía cantar bajo el Árbol Madre».' },
        { en: 'arquera', cuadro: 'cara', quien: 'arquera', texto: '«Los pájaros bajaron por ahí hace tres lunas, abuela. No ha vuelto ninguno».' },
        { en: 'oriana', cuadro: 'perfil', quien: 'oriana', texto: '«Se llevó plumas de la pajarera en los bolsillos. Habrá ido perdiéndolas. Síguelas, que yo no llego».' }] },
      { tipo: 'marcas', clase: 'pluma', icono: '🪶', accion: 'Recoger la pluma', texto: 'Sigue las plumas de Ivo por la Senda de los Nidales', orden: true, sitios: [[-88, -14], [-20, -56], [19, -118]],
        dichos: ['Una pluma de mirlo. Ivo pasó por la pajarera a despedirse', 'Aquí el rastro es de los dos: unas botas pequeñas y una pezuña hendida', 'Ha dejado de correr. Iba andando, como quien baila despacio'] },
      { tipo: 'pelea', texto: 'Algo ha brotado en la senda: acaba con ello', dicho: '¡Dionaes! Muerden de cerca: apártate y dispara', en: [-6, -152], enemigos: [['dionae', -3, -5], ['dionae', 6, -2]] },
      { tipo: 'bajar', icono: '🌳', texto: 'Baja a Las Raíces Hondas, bajo el Árbol Madre' },
      { tipo: 'campanas', dentro: true, n: 3, icono: '🔔', texto: 'Dispara a las campanas mudas',
        dichos: ['Suena, y las raíces se encogen. No soportan otra música', 'Otra más. Algo ha dejado de tocar un momento, abajo', 'Suenan las tres. En la sima, las raíces sueltan lo que guardaban'] },
      { tipo: 'esquirla', dentro: true, icono: '✧', texto: 'Coge lo que brilla en mitad de la sima' },
      { tipo: 'pelea', dentro: true, usa: true, texto: GOLPEA },
      { tipo: 'jefe', dentro: true, icono: '⚔', texto: 'Encuentra a quien toca la flauta' },
      { tipo: 'rescate', dentro: true, icono: '🪶', texto: 'Despierta a Ivo', escena: [
        { en: 'ivo', cuadro: 'cara', quien: 'ivo', texto: '«¿Aelis? He soñado que era un pájaro. Volaba hacia abajo, y no me daba miedo».' },
        { en: 'arquera', cuadro: 'cara', quien: 'arquera', texto: '«Agárrate a mi mano y no mires atrás. Vamos a casa, que la abuela tiene la cena fría».' },
        { en: 'arquera', cuadro: 'perfil', texto: 'Con la flauta callada, algo se movió en la oscuridad. Eran alas. Cientos.' }] },
      { tipo: 'habla', a: 'oriana', icono: '📜', texto: 'Enséñale la esquirla a Oriana', escena: [
        { en: 'oriana', cuadro: 'lejos', texto: 'Esa mañana, en Cantalba, nadie oyó la campana: cantaban todos a la vez.' },
        { en: 'oriana', cuadro: 'cara', quien: 'oriana', texto: '«Esto no es de aquí. Es del Sello del reino. Si allí se ha roto, lo de Ivo es solo el principio».' },
        { en: 'arquera', cuadro: 'cara', quien: 'arquera', texto: '«Entonces iré a ver qué lo rompió. Si los monstruos salen de allí, es allí donde hay que pararlos».' },
        { en: 'oriana', cuadro: 'perfil', quien: 'oriana', texto: '«El arco viejo, al final del Camino del Este. Cuando tengas dudas, para y escucha. Te lo enseñé yo».' }] },
      { tipo: 'puerta', poi: 'puerta_reino', icono: '⛩', texto: 'Cruza el arco del este, al reino de la grieta' },
      LLEGAR
    ],
    inicioEscena: [
      { de: [-66, 30, 40], a: [-88, 58, 28], mira: [-146, 118, 4], texto: 'En Cantalba, cada casa cuida un pájaro. Se cuentan las estaciones por lo que cantan.' },
      { de: [26, -140, 20], a: [12, -158, 13], mira: [-20, -206, 13], texto: 'Hace tres lunas bajaron todos al Árbol Madre. Desde entonces solo se oyen los pasos.' },
      { en: 'arquera', cuadro: 'cara', quien: 'arquera', texto: '«Un bosque no se calla porque sí. Algo lo está escuchando».' }
    ],
    llegaEscena: [
      { en: 'arquera', cuadro: 'lejos', texto: 'Al otro lado del arco sigue el mismo bosque. Pero aquí el cielo tiene una herida roja.' },
      { en: 'arquera', cuadro: 'espalda', texto: 'La grieta llevaba meses abierta sobre la cumbre. Lo de Cantalba había salido de ella.' },
      { en: 'arquera', cuadro: 'cara', quien: 'arquera', texto: '«La esquirla tira hacia aquellas murallas. Alguien sabrá explicarme qué canta».' }
    ],
    esquirla: [
      { en: 'arquera', cuadro: 'perfil', texto: 'Las raíces la tenían apretada como un puño. Al soltarla, la sima entera empezó a sonar.' },
      { en: 'arquera', cuadro: 'cara', quien: 'arquera', texto: '«Eras tú. No los asustó nada: bajaron a escucharte. Y alguien más aprendió tu canción».' }
    ],
    encuentro: [
      { en: 'arquera', cuadro: 'lejos', texto: 'Una arquera baja el arco. Llevaba un buen rato apuntando, y no era a ti.' },
      { en: 'arquera', cuadro: 'cara', quien: 'arquera', texto: '«Me llamo Aelis. Vengo de Cantalba, donde este mismo bosque acaba. Allí callaron primero».' },
      { en: 'arquera', cuadro: 'perfil', quien: 'arquera', texto: '«Esa esquirla que llevas… yo tengo otra. Estaré en la Ciudadela: cuenta con mi arco».' }
    ],
    junto: '«Otro, entre las raíces más viejas del bosque. Los pájaros callaron para escucharlo».',
    dichos: ['Demasiada piedra y pocos árboles. Pero las golondrinas de la torre son simpáticas.', 'El viento de la cumbre huele a tormenta parada. No me gusta.', 'Una flecha por cada uno de los Doce. Las he dejado en la puerta de la cripta.', '¿Los oyes? Esta mañana me han despertado ellos.']
  },
  sombra: {
    // Con pueblo propio (natal.js): su historia pasa en Calallave y en La Caja Honda (caja-escena.js)
    titulo: 'La deuda', hora: 17.6, lugar: 'calallave', inicio: { x: -5, z: 55.5, yaw: -1.4 }, llega: { x: -111, z: -49.5, yaw: 1.05 }, despeja: [[-114, -51], [-96, -40], [-84, -34], [-66, -22]],
    resumen: 'Nació en Calallave, donde se hacen las llaves de todo el reino. Empieza en casa, con una deuda que vence esta noche.',
    intro: 'En Calallave se hacen las llaves de todo el reino, y nadie cierra una puerta. Pero bajo la cala vive un prestamista que no quiere monedas.',
    pasos: [
      { tipo: 'habla', a: 'marina', icono: '🗝️', texto: 'Habla con Marina, tu madre', escena: [
        { en: 'marina', cuadro: 'cara', texto: 'Marina no dijo nada. Empeñó la voz hace un año, por una deuda que no era suya. Era de Zuri.' },
        { en: 'sombra', cuadro: 'cara', quien: 'sombra', texto: '«He robado para los orcos un año entero, madre. Con esto pagamos. Mañana hablas».' },
        { en: 'marina', cuadro: 'perfil', texto: 'En la pizarra, con letra apretada: «Ha subido el interés. Lee los avisos. Está el pueblo entero».' }] },
      { tipo: 'marcas', clase: 'aviso', icono: '📜', accion: 'Leer el aviso', texto: 'Lee los avisos que ha clavado el Fiador', sitios: [[-72, 48], [-84, -16], [-18, 66], [73, 71]],
        dichos: ['«Telmo, farero. Prenda: la luz del faro. Vencida. No se devuelve»', '«Rocío, panadera. Prenda: su risa. Vencida. No se devuelve»', '«Marina, cerrajera. Prenda: su voz. Interés: la casa. Vence esta noche»', '«Ginés, pescador. Prenda: el nombre de su barca. Vencida. No se devuelve»'] },
      { tipo: 'pelea', texto: 'Las cobradoras vigilan la cala: acércate por la espalda', dicho: 'No te han visto. Por la espalda, tus dagas hacen mucho más daño', sigilo: true, en: [186, 66], enemigos: [['demonio_nutria', 0, 0], ['demonio_nutria', 9, 5]] },
      { tipo: 'bajar', icono: '🗝️', texto: 'Entra en La Caja Honda, la cueva del Fiador' },
      { tipo: 'cerrojos', dentro: true, n: 3, icono: '🔒', texto: 'Abre las tres cerraduras de la caja fuerte',
        dichos: ['Frascos con nombre, hasta el techo. En uno, muy bajito, alguien se ríe', 'El pagaré de Gromak, tachado: «Pagado con una esquirla y un encargo»', 'El encargo eres tú. Tu contrato, por detrás, en orco: «que no vuelva»'] },
      { tipo: 'esquirla', dentro: true, icono: '✧', texto: 'Llévate lo que guardaba la caja fuerte' },
      { tipo: 'pelea', dentro: true, usa: true, texto: GOLPEA },
      { tipo: 'jefe', dentro: true, icono: '⚔', texto: 'Dile al Fiador que no vas a pagar' },
      { tipo: 'prendas', dentro: true, icono: '🏺', texto: 'Abre el arca de las prendas', escena: [
        { en: 'sombra', cuadro: 'espalda', texto: 'No había oro. Había una risa, un perfume de verano, el nombre de un barco. Todo lo que aquí se dio por perdido.' },
        { en: 'sombra', cuadro: 'cara', quien: 'sombra', texto: '«Toda la vida abriendo cosas para otros. Esta la abro para mi casa».' },
        { en: 'sombra', cuadro: 'lejos', texto: 'Quitó la tapa y se apartó. Salieron todas a la vez, hacia arriba, cada una por su camino.' }] },
      { tipo: 'habla', a: 'marina', icono: '🗝️', texto: 'Vuelve con tu madre', escena: [
        { en: 'marina', cuadro: 'lejos', texto: 'Aquella noche el faro volvió a girar. Abajo, en la plaza, alguien se reía y no podía parar.' },
        { en: 'marina', cuadro: 'cara', quien: 'marina', texto: '«Has tardado».' },
        { en: 'sombra', cuadro: 'cara', quien: 'sombra', texto: '«Gromak quiere entrar en la Ciudadela, madre. Tenía mapas, con las casas marcadas. Se los dibujé yo».' },
        { en: 'marina', cuadro: 'perfil', quien: 'marina', texto: '«Entonces ya sabes qué puerta hay que cerrar. Ve por el Camino de los Molinos. Y vuelve de día, para variar».' }] },
      { tipo: 'puerta', poi: 'puerta_reino', icono: '⛩', texto: 'Cruza el arco de los molinos, al reino de la grieta' },
      LLEGAR
    ],
    inicioEscena: [
      { de: [40, 150, 34], a: [4, 132, 24], mira: [-84, 6, 10], texto: 'Calallave hace las llaves de todo el reino. En sus puertas no hay ni una cerradura.' },
      { de: [-146, 138, 26], a: [-158, 132, 24], mira: [-192, 118, 12], texto: 'Pero el faro lleva un año apagado. Lo empeñó quien lo cuidaba, y no es lo único que falta en el pueblo.' },
      { en: 'sombra', cuadro: 'cara', quien: 'sombra', texto: '«Robé para pagar al Fiador, y cuanto más robaba, más debía. Hoy se acaba».' }
    ],
    llegaEscena: [
      { en: 'sombra', cuadro: 'lejos', texto: 'El arco daba al pie del Bastión de los orcos. Zuri conocía bien esa puerta: por ella entraba a cobrar.' },
      { en: 'sombra', cuadro: 'espalda', texto: 'Al este estaba la Ciudadela, con sus casas marcadas una a una en un mapa que llevaba su letra.' },
      { en: 'sombra', cuadro: 'cara', quien: 'sombra', texto: '«Sé por dónde van a entrar. Se lo dije yo. Vamos a llegar antes que ellos».' }
    ],
    esquirla: [
      { en: 'sombra', cuadro: 'lejos', texto: 'Envuelta en su propio contrato, dormía la última pieza que Zuri había robado para Gromak.' },
      { en: 'sombra', cuadro: 'cara', quien: 'sombra', texto: '«Me la llevé sin preguntar qué era, y con ella pagaron mi final. Pues me la llevo otra vez».' }
    ],
    encuentro: [
      { en: 'sombra', cuadro: 'lejos', texto: 'Una sombra se separa de la pared. Ha visto caer a Gromak, y no parece que le dé pena.' },
      { en: 'sombra', cuadro: 'cara', quien: 'sombra', texto: '«Zuri, de Calallave. Trabajaba para él, hasta que leí lo que pensaba hacer con vuestro pueblo».' },
      { en: 'sombra', cuadro: 'perfil', quien: 'sombra', texto: '«No pido perdón: pido sitio. Y llevo una esquirla como la tuya. Algo querrá decir».' }
    ],
    junto: '«El mío lo robé dos veces. La primera, para Gromak. La segunda, para mí».',
    dichos: ['He contado las cerraduras de la plaza. Por costumbre. No he abierto ninguna.', 'Hay tres maneras de entrar en la cumbre sin que te vean. Ninguna nos sirve.', 'Siglos de guardia sin cobrar. Yo no habría aguantado ni una noche.', 'Casilda me ha fiado el pan. Fiado. A mí.']
  },
  vitral: {
    // Con pueblo propio (natal.js): su historia pasa en Claraluz y en La Catedral Hundida (catedral-escena.js)
    titulo: 'El color que falta', hora: 9.6, lugar: 'claraluz', inicio: { x: 0.4, z: 46.2, yaw: 3.4 }, llega: { x: 224.6, z: 12.8, yaw: -1.7 }, despeja: [[230, 12], [214, 12], [198, 14], [182, 16]],
    resumen: 'Teje vidrieras en Claraluz, el pueblo de los vidrieros. Empieza en casa, la mañana en que el mundo pierde el color.',
    intro: 'En Claraluz se tiñe el vidrio de todo el reino. Pero cada mañana amanece un poco más gris, y del fondo del lago sube una luz que no es suya.',
    pasos: [
      { tipo: 'habla', a: 'violante', icono: '💠', texto: 'Habla con Violante, tu abuela', escena: [
        { en: 'violante', cuadro: 'cara', texto: 'Violante levantó el vidrio contra la ventana. Toda la vida había sido rojo. Esa mañana era gris.' },
        { en: 'vitral', cuadro: 'cara', quien: 'vitral', texto: '«No es el vidrio, abuela. Es el pueblo entero. Se nos está yendo el color».' },
        { en: 'violante', cuadro: 'perfil', quien: 'violante', texto: '«Pues recoge lo que quede: en el lago, en el horno y en el jardín. Antes de que lo pesque otro».' }] },
      { tipo: 'marcas', clase: 'luz', icono: '💠', accion: 'Recoger el color', texto: 'Recoge las últimas gotas de color', colores: ['#5ab8ff', '#ffb04a', '#7ae08a'], sitios: [[35, 45], [5.4, 54.4], [-38, 91]],
        dichos: ['El azul se viene contigo. Detrás de ti, el lago se ha quedado de ceniza', 'El último ámbar del horno. El fuego sigue quemando, pero ya no dice de qué color', 'El verde cabe en la palma de la mano. El jardín entero, también'] },
      { tipo: 'pelea', texto: 'Algo ha olido los colores que llevas: defiéndelos', dicho: 'Vienen a por el color. Esquiva y no dejes de atacar', en: [44, 72], enemigos: [['demonio_almizclera', 5, -3], ['demonio_lince', 6, 4]] },
      { tipo: 'bajar', icono: '💠', texto: 'Cruza el puente y baja a La Catedral Hundida' },
      { tipo: 'luces', dentro: true, n: 3, icono: '💠', texto: 'Lleva la luz hasta las tres vidrieras',
        dichos: ['Una mujer pesca estrellas con una caña. Tiene la nariz de tu abuela', 'Abajo hay algo escrito: «Que no le falte luz a lo que duerme en el fondo»', 'El último dibujo es un pez con un farol. A sus pies, gente que le da las gracias'] },
      { tipo: 'esquirla', dentro: true, icono: '✧', texto: 'Coge lo que guardaba la flor de vidrio' },
      { tipo: 'pelea', dentro: true, usa: true, texto: GOLPEA },
      { tipo: 'jefe', dentro: true, icono: '⚔', texto: 'Quítale al Pescador lo que ha pescado' },
      { tipo: 'vidriera', dentro: true, icono: '🌈', texto: 'Teje el centro de la gran vidriera', escena: [
        { en: 'vitral', cuadro: 'espalda', texto: 'Al rosetón le faltaba el centro. Alguien lo había quitado hacía mucho, y lo de abajo se quedó sin luz.' },
        { en: 'vitral', cuadro: 'cara', quien: 'vitral', texto: '«Azul, ámbar, verde. Y en medio, este: el que los une. No tenía hambre. Tenía miedo a la oscuridad».' },
        { en: 'vitral', cuadro: 'lejos', texto: 'La luz entró por el rosetón como si llevara doscientos años esperando en la puerta.' }] },
      { tipo: 'habla', a: 'violante', icono: '💠', texto: 'Vuelve con tu abuela', escena: [
        { en: 'violante', cuadro: 'lejos', texto: 'Aquella mañana, en Claraluz, nadie abrió el taller. Estaban todos en la calle, mirando las cosas.' },
        { en: 'violante', cuadro: 'cara', quien: 'violante', texto: '«El centro lo quitó mi abuela. Dijo que era demasiado bonito para dejarlo bajo el agua. Ya ves».' },
        { en: 'vitral', cuadro: 'cara', quien: 'vitral', texto: '«He tejido otro igual. Este hay que devolverlo entero: es la cuarta parte de algo, y viene del reino».' },
        { en: 'violante', cuadro: 'perfil', quien: 'violante', texto: '«Entonces ve por el arco del paseo. Y fíjate en todo, niña. Alguien tendrá que hacer la vidriera».' }] },
      { tipo: 'puerta', poi: 'puerta_reino', icono: '⛩', texto: 'Cruza el arco del paseo, al reino de la grieta' },
      LLEGAR
    ],
    inicioEscena: [
      { de: [60, 30, 22], a: [40, 52, 15], mira: [122, 72, 13], texto: 'En Claraluz se tiñe el vidrio de todo el reino. Dicen que los colores nacen en su lago.' },
      { de: [-30, -2, 16], a: [-44, -10, 13], mira: [-92, -32, 12], texto: 'Este otoño, las flores amanecen grises. Y quien pierde el color deja de echarlo de menos.' },
      { en: 'vitral', cuadro: 'cara', quien: 'vitral', texto: '«Falta un color. No es el rojo, ni el azul… Falta el que los une a todos».' }
    ],
    llegaEscena: [
      { en: 'vitral', cuadro: 'lejos', texto: 'El arco daba a la Vega de Levante. Allí el sol cae al suelo hecho pedazos, y nadie los recoge.' },
      { en: 'vitral', cuadro: 'espalda', texto: 'Sobre la cumbre, el cielo estaba roto. Por la grieta no salía negro: salía todo lo que falta.' },
      { en: 'vitral', cuadro: 'cara', quien: 'vitral', texto: '«Así que era esto. No se lo estaba bebiendo el pez. Se lo estaba bebiendo el cielo».' }
    ],
    esquirla: [
      { en: 'vitral', cuadro: 'lejos', texto: 'La flor de vidrio se abrió pétalo a pétalo. Dentro no había polen: había una esquirla violeta.' },
      { en: 'vitral', cuadro: 'cara', quien: 'vitral', texto: '«Este es el color que faltaba. Y no está entero: es la cuarta parte de algo».' }
    ],
    encuentro: [
      { en: 'vitral', cuadro: 'lejos', texto: 'El lago ha callado, pero alguien sigue mirando el agua, con los ojos llenos de colores.' },
      { en: 'vitral', cuadro: 'cara', quien: 'vitral', texto: '«Soy Lyra, de Claraluz. Ondina no era un monstruo: había olvidado su canción. Gracias por devolvérsela».' },
      { en: 'vitral', cuadro: 'perfil', quien: 'vitral', texto: '«Tu esquirla y la mía son del mismo cristal. Encajan, pero falta algo. Búscame en la plaza».' }
    ],
    junto: '«Y el mío es el color que une a los otros tres. Mirad: al acercarlos, vuelven a ser uno».',
    dichos: ['A esta hora la fuente hace un violeta que no había visto nunca. Ven, mira.', 'Tres Sellos, tres colores. Desde aquí se ven los tres si entornas los ojos.', 'He soñado con la catedral de la cripta. Sus vidrieras merecen sol.', 'Voy a tejer una vidriera para la plaza. Saldréis todos.']
  }
};

// ---- Quién está con el jugador ----
// Con quién se encuentra al recuperar un Sello. Donde tocaría el héroe elegido, aparece Darian
export const encuentroEn = (heroe, sello) => (LUGAR[sello] === heroe ? DE_TODOS : LUGAR[sello]);
export const SELLO_DE = (heroe, otro) => Object.keys(LUGAR).find(s => encuentroEn(heroe, s) === otro) || null;
// Los que se pueden manejar, en el orden del menú
export function unidos(p) { return p.libre ? [...ORDEN] : ORDEN.filter(k => k === p.heroe || p.encuentros.some(s => encuentroEn(p.heroe, s) === k)); }
// Recuperado ese Sello, ¿quién se une? null si ya se había contado
export function encuentroPendiente(p, sello) { return !p.libre && p.heroe && LUGAR[sello] && p.sellos[sello] && !p.encuentros.includes(sello) ? encuentroEn(p.heroe, sello) : null; }
export function contarEncuentro(p, sello) { if (!p.encuentros.includes(sello)) p.encuentros.push(sello); }
export const puedenReunirse = p => !p.juntos && !p.libre && unidos(p).length === ORDEN.length;
// Cómo va la historia, para lo que dicen en la plaza
export const dichoCompanero = (p, k) => ORIGENES[k].dichos[p.jefeDerrotado ? 3 : p.cripta.jefe ? 2 : Object.values(p.sellos).every(Boolean) ? 1 : 0];
const DONDE = { bosque: 'en el bosque', cascada: 'en el lago', bastion: 'en el Bastión' };
export const pistaDe = (p, k) => `Os cruzaréis ${DONDE[SELLO_DE(p.heroe, k)] || 'más adelante'}`;

// ---- Lo que se aprende ----
const nSellos = p => Object.values(p.sellos).filter(Boolean).length;
// Cuántas habilidades de su arma tiene despiertas: la esquirla da la primera, el primer Sello la segunda y el tercero la última
export function aprendidas(p) {
  if (p.libre) return 3;
  if (p.prologo && p.prologo.paso <= ORIGENES[p.heroe].pasos.findIndex(x => x.tipo === 'esquirla')) return 0;
  const n = nSellos(p); return 1 + (n >= 1 ? 1 : 0) + (n >= 3 ? 1 : 0);
}
export const COMO_SE_APRENDE = ['Aún no conoces ninguna: sigue tu historia', 'Tu esquirla la despertará con el primer Sello', 'Tu esquirla la despertará con el tercer Sello'];
// Con el primer contrato de su gremio, el maestro enseña a dominarlas; con las cuatro esquirlas juntas, vuelven antes
export const MAESTRIA = 1.2, CUATRO = 0.85;
export const domina = (p, heroe) => hechos(p, claseDe(heroe)) >= 1;
export const multMaestria = (p, heroe) => (p.gremios && domina(p, heroe) ? MAESTRIA : 1);
export const multRecarga = p => (p.juntos ? CUATRO : 1);

// ---- El prólogo ----
export const pasoPrologo = p => (p.prologo ? ORIGENES[p.heroe].pasos[p.prologo.paso] : null);
// Tocar la marca i del paso en curso. true si con ella se completa
export function tocarMarca(p, i) {
  const x = pasoPrologo(p), P = p.prologo; if (!marcasVivas(p).includes(i)) return false;
  P.hechas.push(i); if (P.hechas.length < CUANTAS(x)) return false;
  return avanzarPrologo(p);
}
// Las que se pueden tocar ahora (con `orden`, solo la siguiente)
export function marcasVivas(p) {
  const x = pasoPrologo(p), n = CUANTAS(x); if (!n) return [];
  const l = Array.from({ length: n }, (_, i) => i).filter(i => !p.prologo.hechas.includes(i)); return x.orden ? l.slice(0, 1) : l;
}
export function avanzarPrologo(p) {
  if (!p.prologo) return false;
  if (++p.prologo.paso >= ORIGENES[p.heroe].pasos.length) p.prologo = null; else p.prologo.hechas = [];
  return true;
}
// Mientras dura un prólogo, las fieras y patrullas de siempre no salen cerca de sus sitios: quien empieza aún no puede con ellas
export function despejado(p, x, z) {
  const o = p.prologo && ORIGENES[p.heroe]; if (!o) return false;
  const l = o.despeja || [[o.inicio.x, o.inicio.z]]; if (!o.despeja) for (const q of o.pasos) l.push(...(q.sitios || (q.en ? [q.en] : [])));
  return l.some(s => Math.hypot(s[0] - x, s[1] - z) < 45);
}
// Dónde empieza (o se levanta) y con qué escena: en su pueblo, si lo tiene, o al llegar al reino
const enCasa = p => { const O = ORIGENES[p.heroe]; return !O.lugar || p.lugar === O.lugar; };
export const inicioPrologo = p => { const O = ORIGENES[p.heroe]; return enCasa(p) ? O.inicio : O.llega; };
export const escenaPrologo = p => { const O = ORIGENES[p.heroe]; return enCasa(p) ? O.inicioEscena : O.llegaEscena; };
// Las partidas de antes de los pueblos (y cualquiera que esté ya en el reino) siguen desde la llegada
export function situarPrologo(p) {
  const O = p.prologo && ORIGENES[p.heroe]; if (O && O.lugar && p.lugar !== O.lugar) { const n = O.pasos.length - 1; if (p.prologo.paso !== n) p.prologo = { paso: n, hechas: [] }; }
  return p;
}
// Cruzar una puerta en pleno prólogo. true si la historia sigue: del pueblo al reino, o yendo y viniendo mientras se llega a la Ciudadela
export function cruzaPrologo(p, a) {
  const O = p.prologo && ORIGENES[p.heroe], x = pasoPrologo(p); if (!O || !O.lugar) return false;
  if (x.tipo === 'puerta' && a === 'reino') { avanzarPrologo(p); p.verCap = -1; return true; }
  return x.tipo === 'llegar' && (a === 'reino' || a === O.lugar);
}
// Quien se va por su cuenta (habla con un vecino, cruza una puerta) sigue con la historia sin quedarse atascado
export function cerrarPrologo(p) { const habia = !!p.prologo; p.prologo = null; return habia; }

// El prólogo con la forma de un capítulo (historia.js). hab: nombre de su primera habilidad
export function capituloPrologo(p, hab) {
  const O = ORIGENES[p.heroe], n = p.prologo ? p.prologo.paso : O.pasos.length;
  return {
    num: 'Prólogo', nombre: O.titulo, intro: O.intro, encargos: [], prologo: true,
    pasos: O.pasos.map((x, i) => ({
      texto: () => x.texto + (x.usa ? hab || 'pruébala' : '') + (['marcas', 'campanas', 'cadenas', 'cerrojos', 'luces'].includes(x.tipo) ? ` (${i === n && p.prologo ? p.prologo.hechas.length : CUANTAS(x)}/${CUANTAS(x)})` : ''),
      destino: { tipo: 'prologo' }, hecho: () => i < n
    }))
  };
}

// ---- Guardado ----
export const origenNuevo = heroe => ({ heroe: PERSONAJES[heroe] ? heroe : null, lleva: PERSONAJES[heroe] ? heroe : null, prologo: PERSONAJES[heroe] ? { paso: 0, hechas: [] } : null, encuentros: [], juntos: false, habVistas: 0, libre: false });
// Las partidas de antes de las historias no traen `heroe`: se pone al empezar (adoptar) y conservan a quien corresponda a sus Sellos
export function sanearOrigen(o) {
  const v = origenNuevo(o.heroe), ok = k => (PERSONAJES[k] ? k : null), ganados = Object.keys(LUGAR).filter(s => o.sellos && o.sellos[s]);
  v.lleva = ok(o.lleva) || v.heroe; v.libre = !!o.libre; v.juntos = !!o.juntos;
  v.encuentros = Array.isArray(o.encuentros) ? ganados.filter(s => o.encuentros.includes(s)) : ganados;
  const q = o.prologo, n = v.heroe ? ORIGENES[v.heroe].pasos.length : 0;
  v.prologo = v.heroe && q && Number.isInteger(q.paso) && q.paso >= 0 && q.paso < n ? { paso: q.paso, hechas: Array.isArray(q.hechas) ? q.hechas.filter(Number.isInteger) : [] } : null;
  v.habVistas = Number.isInteger(o.habVistas) ? o.habVistas : 1 + (ganados.length >= 1 ? 1 : 0) + (ganados.length >= 3 ? 1 : 0);
  return v;
}
// Al entrar en una partida: quién la lleva. Si es de las antiguas, `preferido` pasa a ser su héroe
export function adoptar(p, preferido) {
  if (!p.heroe) p.heroe = p.lleva = PERSONAJES[preferido] ? preferido : DE_TODOS;
  if (!unidos(p).includes(p.lleva)) p.lleva = p.libre && PERSONAJES[preferido] ? preferido : p.heroe;
  return p.lleva;
}

// ---- Encuadres de las escenas ----
// Cámara y mirada para enseñar a alguien que está en { x, z, yaw }: { de, a, mira, miraA } en [x, z, metros sobre el suelo]
const CUADROS = { cara: [[2.7, 0.9, 1.72], [2.15, 0.55, 1.68], [0, 0, 1.5]], perfil: [[1.7, -2.1, 1.6], [1.9, -1.5, 1.66], [0, 0, 1.5]], lejos: [[9.5, 5, 4.4], [6.6, 3, 2.7], [0, 0, 1.2]], espalda: [[-5.6, 1.9, 2.7], [-4.4, 1.4, 2.2], [9, -0.6, 1.4]] };
export function encuadre(cuadro, q) {
  const s = Math.sin(q.yaw), c = Math.cos(q.yaw), pto = ([d, l, h]) => [q.x + s * d + c * l, q.z + c * d - s * l, h], [de, a, mira] = CUADROS[cuadro];
  return { de: pto(de), a: pto(a), mira: pto(mira) };
}
// Lo mismo, girando la cámara alrededor si caería dentro de un árbol o detrás de una pared. arboles: [{ x, z }]; ve(encuadre): LIBRE
// si no hay nada en medio, y menos cuanto más tapado; LIBRE: metros que deja hasta el tronco
export const LIBRE = 4.5;
const GIROS = { lejos: [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6], otro: [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1] };
export function encuadreLibre(cuadro, q, arboles, ve) {
  const cerca = arboles.filter(t => Math.hypot(t.x - q.x, t.z - q.z) < 18);
  const hueco = p => Math.min(LIBRE, ve ? ve(p) : LIBRE, ...cerca.flatMap(t => [p.de, p.a].map(v => Math.hypot(t.x - v[0], t.z - v[1]))));
  let mejor = null, m = -1;
  for (const g of GIROS[cuadro] || GIROS.otro) { const p = encuadre(cuadro, { ...q, yaw: q.yaw + g }), h = hueco(p); if (h > m + 0.01) { mejor = p; m = h; } if (h >= LIBRE) break; }
  return mejor;
}
