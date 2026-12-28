// Escenas: el comienzo de cada capítulo y el final en la plaza. Solo datos y cuentas (sin Three.js ni DOM), probado en
// test/escenas.test.js. Las monta aventura.js (`_escena`) con la cámara de jugador.js (`iniciarEscena`).
// Cada plano: { de, a, mira, miraA, quien, texto }. Los puntos son [x, z, metros sobre el suelo]; `a` y `miraA` son
// adonde llegan la cámara y la mirada (sin ellos, se quedan). `quien` es un vecino de encargos.js; sin él, la voz que narra.
import { ORIGENES } from './origenes.js';
import { GENTE_VALLE } from './valle.js';

export const ESCENAS = {
  // I · El pan del valle (partida nueva; el héroe está en el camino del sur, ante la puerta)
  0: [
    { de: [46, -118, 34], a: [26, -142, 24], mira: [0, -212, 16], texto: 'Hace siglos, los Guardianes cerraron con tres Sellos la grieta de la cumbre.' },
    { de: [-112, -106, 20], a: [-124, -118, 13], mira: [-160, -150, 6], texto: 'Uno de ellos rompió su juramento, y lo que había al otro lado empezó a bajar al valle.' },
    { de: [15, 238, 10], a: [5, 226, 2.6], mira: [0, 190, 7], miraA: [0, 200, 3], texto: 'A la Ciudadela ya no llegan caravanas. Hoy, por fin, ha llegado alguien.' }
  ],
  // II · La puerta de piedra (se enciende en el segundo plano)
  1: [
    { de: [-146, 62, 26], a: [-156, 50, 18], mira: [-182, 18, 12], texto: 'El bosque respira otra vez, y su luz llega hasta la cumbre.' },
    { de: [-9, 219, 7], a: [1, 210.5, 3], mira: [15, 206, 4], miraA: [15, 206, 3], texto: 'También ha llegado a una puerta de piedra, junto a la muralla, que llevaba años apagada.' },
    { de: [-1.5, 184, 2.6], a: [-4.2, 179.6, 1.75], mira: [-6, 176, 1.5], quien: 'curro', texto: '«¡La puerta de los gremios! Por ahí venían los que armaron a los Doce. Ven, que te lo cuento».' }
  ],
  // III · La canción del agua (se ve al volver del valle)
  2: [
    { de: [1, 210.5, 3], a: [-5, 215, 5.5], mira: [15, 206, 3], miraA: [8, 200, 3.5], texto: 'Hacía siglos que nadie volvía por esa puerta con la armadura de un gremio.' },
    { de: [118, 2, 16], a: [134, -14, 9], mira: [179, -63, 12], texto: 'La cascada sigue muda: sus cristales han olvidado la canción.' },
    { de: [39.5, 178, 2.8], a: [43.9, 172.3, 1.75], mira: [47, 169, 2.4], miraA: [46.3, 169.7, 1.5], quien: 'rosario', texto: '«Mi abuela me la enseñó. Si hay alguien ahí fuera que quiera oírla… que venga al molino».' }
  ],
  // IV · El invierno de los Doce. quien: 'maestro' es quien dirige el gremio del héroe (escenaDe)
  3: [
    { de: [118, 2, 16], a: [134, -14, 9], mira: [179, -63, 12], texto: 'La cascada canta otra vez. Pero esta vez ha faltado poco.' },
    { de: [-86, -76, 5], a: [-94, -80, 2.2], mira: [-124, -112, 5], miraA: [-120, -107, 3.5], texto: 'Lo que ronda el tercer Sello no se para con cuero ni con chapa.' },
    { de: [-9, 219, 7], a: [1, 210.5, 3], mira: [15, 206, 4], miraA: [15, 206, 3], quien: 'maestro', texto: '«Así no vas a durar. Vuelve al valle: a los Doce los hizo un invierno, y te falta el tuyo».' }
  ],
  // V · El fuego del juramento
  4: [
    { de: [-86, -76, 5], a: [-94, -80, 2.2], mira: [-124, -112, 5], miraA: [-120, -107, 3.5], texto: 'Queda un Sello, el que Vharek juró guardar. Sus braseros se apagaron con su palabra.' },
    { de: [198, 209, 8], a: [187, 198, 2.8], mira: [178, 188, 2.2], texto: 'Solo prenden con fuego de dragón. Y dragones, en todo el reino, queda una.' },
    { de: [101.5, 128.5, 3], a: [105.8, 121.9, 1.75], mira: [108, 120, 1.5], quien: 'ermitano', texto: '«Yo también fui Guardián. Ven a mi hoguera: hay un nombre que tengo que contarte».' }
  ],
  // VI · Los que no volvieron
  5: [
    { de: [-157, -153, 6], a: [-162.5, -163, 2.8], mira: [-170, -175, 2], texto: 'Con Gromak ha caído otro velo: el de la cripta donde duermen los Doce. Y no todos duermen.' },
    { de: [-9, 219, 7], a: [1, 210.5, 3], mira: [15, 206, 4], miraA: [15, 206, 3], quien: 'maestro', texto: '«Ahí abajo se entra con el grado B, o no se sale. Ven: tengo un trabajo que hasta hoy no te habría dado».' }
  ],
  // VII · El último velador
  6: [
    { de: [30, -10, 20], a: [20, -28, 13], mira: [0, -86, 14], texto: 'El Arco de los Titanes está abierto. Pero la guardia de los Doce aún no ha terminado.' },
    { de: [-157, -153, 6], a: [-162.5, -163, 2.8], mira: [-170, -175, 2], texto: 'Bajo el Bastión, alguien sigue haciendo la ronda entre doce tumbas.' },
    { de: [101.5, 128.5, 3], a: [105.8, 121.9, 1.75], mira: [108, 120, 1.5], quien: 'ermitano', texto: '«Antes de subir, ven a verme. Ahí abajo hay alguien esperando un relevo que nunca llegó».' }
  ],
  // VIII · Lo que callan los gremios
  7: [
    { de: [46, -118, 34], a: [30, -124, 27], mira: [0, -195, 14], texto: 'Orvan descansa al fin. De toda la guardia, solo queda uno en su puesto, y una cúpula lo encierra.' },
    { de: [101.5, 128.5, 3], a: [105.8, 121.9, 1.75], mira: [108, 120, 1.5], quien: 'ermitano', texto: '«Esa cúpula, su coraza, su mirada… Las hicieron los gremios. Pregúntales por qué no lo cuentan».' },
    { de: [-9, 219, 7], a: [1, 210.5, 3], mira: [15, 206, 4], miraA: [15, 206, 3], texto: 'Al otro lado de la puerta de piedra guardan ese secreto. Sin él, nadie subirá a la cumbre.' }
  ],
  // IX · Los doce votos (se cuenta al volver al reino antes de tener el grado SR; la cúpula se deshace en el primer plano)
  8: [
    { de: [46, -118, 34], a: [30, -124, 27], mira: [0, -195, 14], texto: 'La cúpula ha reconocido la marca de un gremio. De quienes subieron sin preguntar no ha bajado nadie.' },
    { de: [101.5, 128.5, 3], a: [105.8, 121.9, 1.75], mira: [108, 120, 1.5], quien: 'ermitano', texto: '«Antes de mandar a alguien ahí arriba, votábamos. Los doce. Yo ya he votado, pero me faltan once».' },
    { de: [-9, 219, 7], a: [1, 210.5, 3], mira: [15, 206, 4], miraA: [15, 206, 3], texto: 'En el valle hay una puerta violeta que acaba de encenderse.' }
  ],
  // X · El Umbral Roto (la cúpula se deshace en el primer plano, si no lo hizo en la anterior)
  9: [
    { de: [46, -118, 34], a: [30, -124, 27], mira: [0, -195, 14], texto: 'Un gremio ha recordado lo que hizo, y ya nada cierra la cumbre.' },
    { de: [22, -156, 7], a: [10, -167, 3.5], mira: [0, -188, 8], miraA: [0, -188, 6], texto: 'Al otro lado del Arco aguarda el Guardián Colosal. Cerraba el paso, hasta que la grieta lo volvió loco.' },
    { de: [-15, -171, 3], a: [-7.5, -177, 2], mira: [0, -188, 7], miraA: [0, -188, 8.5], quien: 'ermitano', texto: '«No es malo. Le pedimos que no durmiera nunca. Darle descanso es un favor, y solo puedes hacérselo tú».' }
  ],
  // El duelo del Corro (corro-escena.js)
  reflejo: [
    { de: [4.5, -9, 1.6], a: [2.2, -13, 1.7], mira: [0, -20, 2.2], texto: 'El espejo no devuelve lo que tiene delante. Devuelve a quien ha llegado hasta aquí.' },
    { de: [-5, -15.5, 1.5], a: [-3.4, -14, 1.6], mira: [0, -17.5, 1.3], texto: 'Tu armadura. Tu arma. Todo lo que has aprendido. Y ninguna de las razones.' }
  ],
  // El tercer Sello: las barreras del Arco se deshacen. Va delante de la escena del capítulo que empiece
  arco: [{ de: [30, -10, 20], a: [20, -28, 13], mira: [0, -86, 14], texto: 'Los tres Sellos brillan. El Arco de los Titanes vuelve a abrirse.' }],
  // Los jefes de los Sellos, al resolver su prueba (jefes.js). `jefe`: el plano se encuadra donde esté
  raigon: [
    { de: [-202, 44, 9], a: [-198, 38, 6], mira: [-182, 18, 6], texto: 'El haz llega al santuario. Y algo que dormía debajo lo ha sentido.' },
    { jefe: true, texto: 'Raigón, el Primer Roble. Guardó esta arboleda hasta que la grieta le secó la savia.' }
  ],
  ondina: [
    { de: [126, -4, 7], a: [131, -8, 5], mira: [158, -38, 3], texto: 'Los cristales repiten la canción… y desde el fondo del lago, alguien contesta.' },
    { jefe: true, texto: 'Ondina, la sierpe del lago. La grieta le robó la voz, y ya no reconoce a nadie.' }
  ],
  gromak: [
    { de: [-186, -118, 11], a: [-181, -122, 7], mira: [-162, -134, 2], texto: 'Los tres braseros arden, y su luz se ve desde todo el valle. También la ha visto quien los apagó.' },
    { jefe: true, texto: 'Gromak, caudillo de los orcos del Umbral. A Vharek le prometió poder si rompía su juramento.' }
  ],
  // La Cripta de los Doce (cripta-escena.js): los dos planos se encuadran donde esté Orvan
  velador: [
    { jefe: true, lejos: true, texto: 'Doce tumbas y ningún nombre en la decimotercera. Alguien las ha velado todos estos siglos.' },
    { jefe: true, texto: 'Orvan juró guardar a los Doce. Nadie vino a relevarlo, y nadie se acordó de él.' }
  ],
  // Silvan, en Las Raíces Hondas (raices-escena.js)
  silvan: [
    { jefe: true, lejos: true, texto: 'Tocaba sin mirar a nadie. A sus pies, un chico con los bolsillos llenos de plumas.' },
    { jefe: true, texto: 'Silvan guardó este bosque mil años, y nadie le dio las gracias. Ahora todos se paran a oírlo.' }
  ],
  // Malrec, en La Guardia Baja (guardia-escena.js)
  malrec: [
    { jefe: true, lejos: true, texto: 'Doscientos años de pie, delante de un libro abierto. No preguntó quién era: preguntó de quién.' },
    { jefe: true, texto: 'Vharek les había dicho que volvería. Quien llevara su sangre tendría que demostrarlo.' }
  ],
  // Nerthul, en La Catedral Hundida (catedral-escena.js)
  nerthul: [
    { jefe: true, lejos: true, texto: 'En la nave no había más luz que la suya. Colgaba de una caña, y cambiaba de color.' },
    { jefe: true, texto: 'Un día fue el pez de la vidriera. Después alguien quitó el centro del rosetón, y se quedó a oscuras.' }
  ],
  // Varn, en La Caja Honda (caja-escena.js)
  varn: [
    { jefe: true, lejos: true, texto: 'Contaba monedas sin mirarlas. Sabía cuántas eran. Lo que le gustaba era contarlas.' },
    { jefe: true, texto: 'Varn no robaba nunca: prestaba. Era mucho peor, porque después tenía razón.' }
  ],
  // Los cuatro, por primera vez juntos en la hoguera del Ermitaño (companeros.js; los suyos salen de ORIGENES[…].junto)
  cuatro: [
    { de: [90, 134, 9], a: [96, 131, 5], mira: [105, 124, 1.2], texto: 'Cuatro caminos distintos, y los cuatro han acabado en la misma hoguera.' },
    { de: [101.5, 128.5, 3], a: [105.8, 121.9, 1.75], mira: [108, 120, 1.5], quien: 'ermitano', texto: '«Cuando se abrió la grieta, el Sello Mayor saltó en cuatro pedazos. Llevo siglos buscándolos».' },
    { de: [101.5, 128.5, 3], a: [105.8, 121.9, 1.75], mira: [108, 120, 1.5], quien: 'ermitano', texto: '«No los encontrasteis: os encontraron ellos. Con uno solo no se cierra el Umbral. Con cuatro, sí».' }
  ],
  // El Glaciar, al acercarse a Cryon (nieve-escena.js)
  cryon: [
    { de: [92, -196, 11], a: [84, -204, 7], mira: [60, -240, 3], texto: 'Los Doce lo tallaron en el hielo para medirse con él. Era el último examen, y nunca hizo daño a nadie.' },
    { de: [66, -222, 2.4], a: [64, -226, 1.8], mira: [60, -240, 3.2], texto: 'Cryon. La grieta le ha quitado la medida.' }
  ],
  // La Tumba de Nahir, al acercarse a Nekhemet (desierto-escena.js)
  nekhemet: [
    { de: [246, -184, 12], a: [238, -192, 8], mira: [215, -224, 3], texto: 'Cuarenta vinieron a encerrarlo. Veintiocho siguen aquí, debajo de esta arena.' },
    { de: [221, -206, 2.4], a: [219, -210, 1.8], mira: [215, -224, 3.2], texto: 'Nekhemet, faraón de Nahir. La arena es suya. La piedra, no.' }
  ],
  // La caldera, al acercarse a Brontes (volcan-escena.js)
  brontes: [
    { de: [230, -166, 13], a: [222, -174, 9], mira: [200, -204, 3], texto: 'Le mandaron hacer una coraza. Nadie le dijo que con una bastaba.' },
    { de: [206, -186, 2.4], a: [204, -190, 1.8], mira: [200, -204, 3.4], texto: 'Brontes, el forjador. Mira el agua, y espera a que se apague.' }
  ],
  // Las doce hogueras encendidas (de noche; doce.js)
  doce: [
    { de: [-34, 244, 34], a: [-16, 236, 46], mira: [10, 60, 30], texto: 'Aquella noche, por primera vez en siglos, ardieron las doce.' },
    { de: [101.5, 128.5, 3], a: [105.8, 121.9, 1.75], mira: [108, 120, 1.5], quien: 'ermitano', texto: '«Una por cada uno de nosotros. Y la del Arco, por ti… Guardián».' },
    { de: [18, -140, 22], a: [4, -128, 40], mira: [0, 90, 30], texto: 'Desde entonces, dicen, nadie ha vuelto a perderse en el valle.' }
  ],
  // Final, en la plaza (reunidos en PLAZA)
  final: [
    { de: [-8, 224, 20], a: [4, 200, 21], mira: [6, 150, 4], miraA: [9, 147, 2], texto: 'La noticia bajó de la cumbre más deprisa que el amanecer.' },
    { de: [11.6, 154.2, 2.1], a: [9.6, 152.6, 1.75], mira: [7.6, 149, 1.45], quien: 'curro', texto: '«¡Han vuelto las caravanas! Y todas traen la misma pregunta: ¿quién ha sido?».' },
    { de: [8.6, 154.2, 2.1], a: [10.5, 152.7, 1.75], mira: [12.4, 149.2, 1.45], quien: 'rosario', texto: '«Escucha… Es la cascada. Vuelve a cantar, como cuando yo era niña».' },
    { de: [17, 150.6, 2], a: [15.9, 149, 1.75], mira: [12.6, 146.2, 1.45], quien: 'ermitano', texto: '«Esta noche nadie hace guardia. Hacía siglos que no podíamos decirlo».' },
    { de: [10, 154.5, 2.4], a: [14, 156, 7.5], mira: [10, 147, 1.5], miraA: [6.5, 140, 2.6], texto: 'Así se cerró el Umbral Roto. Y así empezó a contarse, en esta misma plaza, su crónica.' }
  ]
};

// La escena de un capítulo, con la voz de quien dirige el gremio del héroe donde ponga 'maestro'
export const escenaDe = (n, clase) => ESCENAS[n].map(q => (q.quien === 'maestro' ? { ...q, quien: GREMIO_DE[clase] || GREMIO_DE.pesada } : q));
const GREMIO_DE = Object.fromEntries(GENTE_VALLE.filter(h => h.oficio === 'maestro').map(h => [h.aldea, h.id]));

// Quienes dirigen los gremios que han dado su marca también bajan a la plaza: dónde se ponen y el plano de cada uno
export const MAESTROS_FINAL = {
  pesada: { x: 6.2, z: 146, yaw: 0.5, plano: { de: [9.4, 149.9, 2], a: [8.3, 148.4, 1.7], mira: [6.2, 146, 1.5], quien: 'brunilda', texto: '«Esa coraza salió de mi fragua. Nunca me alegré tanto de ver rota una pieza nuestra».' } },
  ligera: { x: 9.2, z: 144.4, yaw: 0.1, plano: { de: [7.4, 148.9, 2], a: [8, 147.6, 1.7], mira: [9.2, 144.4, 1.5], quien: 'leandra', texto: '«Le enseñamos a no cerrar nunca los ojos. Gracias por enseñarle a descansar».' } },
  mago: { x: 15.4, z: 147.6, yaw: -0.2, plano: { de: [14.6, 152.2, 2], a: [15, 150.8, 1.7], mira: [15.4, 147.6, 1.5], quien: 'isaura', texto: '«Tejimos un escudo para que nadie entrara. Nadie pensó en quien se quedaba dentro».' } }
};
// Los cuatro en la hoguera del Ermitaño: dónde se pone cada uno (mirándose) y la escena entera, con lo que dice cada cual
export const RONDA = { draconico: { x: 105, z: 123.4 }, arquera: { x: 99.6, z: 133.6 }, sombra: { x: 97, z: 128.4 }, vitral: { x: 98.2, z: 123.6 } };
export const escenaCuatro = () => { const [a, b, c] = ESCENAS.cuatro; return [a, b, ...Object.keys(ORIGENES).map(k => ({ en: k, cuadro: 'cara', quien: k, texto: ORIGENES[k].junto })), c]; };
// Los que te han acompañado, en la plaza del final
export const COMPAS_FINAL = { sitios: [{ x: 7.7, z: 147.1 }, { x: 8.8, z: 146.2 }, { x: 11.4, z: 146.2 }], plano: { de: [10.2, 153.6, 2.5], a: [9.8, 151.6, 2.1], mira: [9.5, 146, 1.25], texto: 'Cuatro esquirlas, un solo Sello. Y cuatro nombres que el valle ya no olvidará.' } };
// El final con los maestros que hayan venido (clases), antes del último plano
export const escenaFinal = (clases, compas) => [...ESCENAS.final.slice(0, -1), ...(compas ? [COMPAS_FINAL.plano] : []), ...clases.map(c => MAESTROS_FINAL[c].plano), ESCENAS.final[ESCENAS.final.length - 1]];

// La primera vez que se entra en otro mapa (regiones.js). En el Valle, después llama quien dirige el gremio del héroe
export const LLEGADAS = {
  claraluz: [
    { de: [60, 30, 22], a: [40, 52, 15], mira: [122, 72, 13], texto: 'Claraluz, el pueblo de los vidrieros. Aquí se tiñe la luz que entra por las ventanas del reino.' },
    { de: [96, 60, 10], a: [104, 66, 10], mira: [122, 72, 15], texto: 'Su catedral se hundió en el lago una noche. Queda la fachada, y alguien que ya no teme a lo oscuro.' }
  ],
  calallave: [ // para quien no nació aquí, o vuelve de visita
    { de: [40, 150, 34], a: [4, 132, 24], mira: [-84, 6, 10], texto: 'Calallave, el pueblo de los cerrajeros. Hace las llaves de todo el reino y no cierra una puerta.' },
    { de: [-146, 138, 26], a: [-158, 132, 24], mira: [-192, 118, 12], texto: 'Su faro vuelve a girar cada noche. Durante un año lo tuvo guardado un prestamista.' }
  ],
  altaguarda: [ // para quien no nació aquí, o vuelve de visita
    { de: [120, 150, 40], a: [70, 132, 30], mira: [-60, 60, 8], texto: 'Altaguarda, al pie de su fortaleza. Durante siglos nadie quiso decir quién la dejó sola.' },
    { de: [70, -84, 26], a: [50, -104, 18], mira: [30, -170, 6], texto: 'De noche ya no hay luces arriba. La guardia de Vharek duerme, por fin.' }
  ],
  cantalba: [ // para quien no nació aquí, o vuelve de visita
    { de: [214, 128, 46], a: [150, 122, 34], mira: [-60, 40, 6], texto: 'Cantalba, donde acaba el bosque del reino. Aquí cada familia cuida un pájaro.' },
    { de: [30, -120, 30], a: [14, -140, 20], mira: [-20, -206, 12], texto: 'Bajo el Árbol Madre están Las Raíces Hondas. Ahora los niños vuelven a jugar cerca.' }
  ],
  corro: [
    { de: [20, 64, 22], a: [13, 46, 15], mira: [0, -20, 4], texto: 'Doce piedras en corro, sobre todas las nubes. Aquí se sentaban a decidir quién subía.' },
    { de: [5, -4, 3], a: [2.5, -9, 2.2], mira: [0, -20, 2.2], texto: 'En medio dejaron un espejo. Decían que era el único que nunca votaba que sí.' },
    { de: [3.5, 81.5, 2.4], a: [6.3, 78.3, 1.75], mira: [9.6, 74.2, 1.5], quien: 'ermitano', texto: '«Tú arriba, y yo aquí sentado. Hacía mucho que no se llenaba esto. Ven, que te explico».' }
  ],
  gremios: [
    { de: [34, 96, 26], a: [18, 80, 14], mira: [0, 48, 4], texto: 'Al otro lado no está el reino: es el valle donde se armó a los Doce Guardianes.' },
    { de: [-196, -140, 30], a: [-208, -152, 20], mira: [-245, -190, 6], texto: 'El Yunque forjó las corazas. El Halcón enseñó a mirar. El Velo tejió los Sellos.' },
    { de: [76, -314, 12], a: [67, -324, 6], mira: [55, -340, 3], texto: 'La grieta ha despertado aquí lo que enterraron.' }
  ],
  nieve: [
    { de: [34, 262, 30], a: [20, 244, 18], mira: [0, 120, 4], texto: 'Sierra Callada. Aquí pasaron los Doce su primer invierno, cuando aún no eran nadie.' },
    { de: [60, -138, 22], a: [60, -152, 14], mira: [60, -236, 4], texto: 'Tres almenaras marcaban la senda hasta el Glaciar. Se apagaron la noche de la grieta.' },
    { de: [9.5, 183, 3.4], a: [8, 174.6, 1.75], mira: [7.2, 170, 1.5], quien: 'sabina', texto: '«Quien se para, se hiela. Ven al fuego, y te cuento lo que has venido a aprender».' }
  ],
  desierto: [
    { de: [-236, 60, 26], a: [-214, 54, 15], mira: [-120, 40, 4], texto: 'Las Arenas de Nahir. Los gremios mandaron aquí a cuarenta. Volvieron doce.' },
    { de: [70, 160, 20], a: [84, 172, 12], mira: [115, 205, 5], texto: 'Tres relojes de sol contaban sus guardias. Se pararon la noche de la grieta.' },
    { de: [-150.6, 35.2, 3], a: [-147.6, 42, 1.75], mira: [-143.4, 45.6, 1.5], quien: 'zulema', texto: '«Otro par de botas en mi arena. Bebe algo, y te cuento cómo se queda uno quieto».' }
  ],
  volcan: [
    { de: [-236, 64, 28], a: [-214, 58, 16], mira: [-60, 30, 6], texto: 'La Fragua Honda. Aquí forjaron los tres gremios la coraza del Guardián Colosal.' },
    { de: [-14, 74, 16], a: [0, 60, 10], mira: [40, 20, 1], texto: 'Cuando acabaron, apagaron y se fueron. Alguien no se enteró.' },
    { de: [-160.6, 35.2, 3], a: [-157.6, 42, 1.75], mira: [-153.6, 45.4, 1.5], quien: 'candela', texto: '«Pisa donde piso yo. Ven al fuego, que este es de los buenos, y te cuento».' }
  ]
};

const LLAMADA = {
  pesada: '«¿Un Sello, encendido? Ven a Peñahierro: con esa ropa no llegas al segundo».',
  ligera: '«Has encendido un Sello. Ven a Hondarama: te enseñaré a llegar al segundo».',
  mago: '«Un Sello vuelve a brillar. Ven a Torrevela: el segundo pide otra ropa».'
};
export function escenaLlegada(mapa, clase) {
  const l = LLEGADAS[mapa], h = LLAMADA[clase] && GENTE_VALLE.find(q => q.aldea === clase && q.oficio === 'maestro'); if (!h || mapa !== 'gremios') return l;
  const dx = h.mira[0] - h.x, dz = h.mira[1] - h.z, n = Math.hypot(dx, dz), en = (d, s, alto) => [h.x + (dx * d - dz * s) / n, h.z + (dz * d + dx * s) / n, alto];
  return [...l, { de: en(6, 1.6, 2.4), a: en(3.1, 0.9, 1.75), mira: [h.x, h.z, 1.5], quien: h.id, texto: LLAMADA[clase] }];
}

// Dónde se coloca cada uno para el final: entre la fuente y la hoguera de la aldea, dentro de la muralla. El héroe mira al sur
export const PLAZA = { heroe: { x: 10, z: 147, yaw: 0 }, curro: { x: 7.3, z: 149.1 }, rosario: { x: 12.7, z: 149.3 }, ermitano: { x: 13.1, z: 146.1 } };

// Lo que dura un plano: el tiempo de leerlo sin prisa
export const duracion = texto => Math.max(4.2, 1.6 + texto.split(/\s+/).length * 0.33);
