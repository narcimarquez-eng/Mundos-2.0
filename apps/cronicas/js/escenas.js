// Escenas: el comienzo de cada capítulo y el final en la plaza. Solo datos y cuentas (sin Three.js ni DOM), probado en
// test/escenas.test.js. Las monta aventura.js (`_escena`) con la cámara de jugador.js (`iniciarEscena`).
// Cada plano: { de, a, mira, miraA, quien, texto }. Los puntos son [x, z, metros sobre el suelo]; `a` y `miraA` son
// adonde llegan la cámara y la mirada (sin ellos, se quedan). `quien` es un vecino de encargos.js; sin él, la voz que narra.
export const ESCENAS = {
  // I · El pan del valle (partida nueva; el héroe está en el camino del sur, ante la puerta)
  0: [
    { de: [46, -118, 34], a: [26, -142, 24], mira: [0, -212, 16], texto: 'Hace siglos, los Guardianes cerraron con tres Sellos la grieta de la cumbre.' },
    { de: [-112, -106, 20], a: [-124, -118, 13], mira: [-160, -150, 6], texto: 'Uno de ellos rompió su juramento, y lo que había al otro lado empezó a bajar al valle.' },
    { de: [15, 238, 10], a: [5, 226, 2.6], mira: [0, 190, 7], miraA: [0, 200, 3], texto: 'A la Ciudadela ya no llegan caravanas. Hoy, por fin, ha llegado alguien.' }
  ],
  // II · La canción del agua
  1: [
    { de: [-146, 62, 26], a: [-156, 50, 18], mira: [-182, 18, 12], texto: 'El bosque respira otra vez, y su luz llega hasta la cumbre.' },
    { de: [118, 2, 16], a: [134, -14, 9], mira: [179, -63, 12], texto: 'La cascada sigue muda: sus cristales han olvidado la canción.' },
    { de: [39.5, 178, 2.8], a: [43.9, 172.3, 1.75], mira: [47, 169, 2.4], miraA: [46.3, 169.7, 1.5], quien: 'rosario', texto: '«Mi abuela me la enseñó. Si hay alguien ahí fuera que quiera oírla… que venga al molino».' }
  ],
  // III · El fuego del juramento
  2: [
    { de: [-86, -76, 5], a: [-94, -80, 2.2], mira: [-124, -112, 5], miraA: [-120, -107, 3.5], texto: 'Queda un Sello, el que Vharek juró guardar. Sus braseros se apagaron con su palabra.' },
    { de: [198, 209, 8], a: [187, 198, 2.8], mira: [178, 188, 2.2], texto: 'Solo prenden con fuego de dragón. Y dragones, en todo el reino, queda una.' },
    { de: [101.5, 128.5, 3], a: [105.8, 121.9, 1.75], mira: [108, 120, 1.5], quien: 'ermitano', texto: '«Yo también fui Guardián. Ven a mi hoguera: hay un nombre que tengo que contarte».' }
  ],
  // IV · El último velador (empieza con las barreras del Arco deshaciéndose)
  3: [
    { de: [30, -10, 20], a: [20, -28, 13], mira: [0, -86, 14], texto: 'Los tres Sellos brillan. El Arco de los Titanes vuelve a abrirse.' },
    { de: [-157, -153, 6], a: [-162.5, -163, 2.8], mira: [-170, -175, 2], texto: 'Con Gromak ha caído otro velo: el de la cripta donde duermen los Doce. Y no todos duermen.' },
    { de: [101.5, 128.5, 3], a: [105.8, 121.9, 1.75], mira: [108, 120, 1.5], quien: 'ermitano', texto: '«Antes de subir, ven a verme. Ahí abajo hay alguien esperando un relevo que nunca llegó».' }
  ],
  // V · El Umbral Roto
  4: [
    { de: [8, -52, 10], a: [4, -62, 6], mira: [0, -86, 14], texto: 'Orvan descansa al fin. De toda la guardia del Umbral, solo queda uno en su puesto.' },
    { de: [22, -156, 7], a: [10, -167, 3.5], mira: [0, -188, 8], miraA: [0, -188, 6], texto: 'Al otro lado del Arco aguarda el Guardián Colosal. Cerraba el paso, hasta que la grieta lo volvió loco.' },
    { de: [-15, -171, 3], a: [-7.5, -177, 2], mira: [0, -188, 7], miraA: [0, -188, 8.5], quien: 'ermitano', texto: '«No es malo. Lo hicimos nosotros. Darle descanso es un favor, y solo puedes hacérselo tú».' }
  ],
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

// Dónde se coloca cada uno para el final: entre la fuente y la hoguera de la aldea, dentro de la muralla. El héroe mira al sur
export const PLAZA = { heroe: { x: 10, z: 147, yaw: 0 }, curro: { x: 7.3, z: 149.1 }, rosario: { x: 12.7, z: 149.3 }, ermitano: { x: 13.1, z: 146.1 } };

// Lo que dura un plano: el tiempo de leerlo sin prisa
export const duracion = texto => Math.max(4.2, 1.6 + texto.split(/\s+/).length * 0.33);
