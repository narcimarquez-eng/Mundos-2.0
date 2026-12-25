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
// Los planos con `en` se encuadran donde esté ese héroe (encuadre); con `quien`, habla él
const GOLPEA = 'Defiéndete con tu nueva habilidad: ';
export const PUERTA = { x: 1, z: 212, r: 17 };
const LLEGAR = { tipo: 'llegar', icono: '🏰', texto: 'Sigue la esquirla hasta la Ciudadela' };
export const ORIGENES = {
  draconico: {
    titulo: 'La última guardia', hora: 15, inicio: { x: -170, z: 208, yaw: 1.9 },
    resumen: 'Desciende del Guardián que rompió el juramento. Empieza en la Linde del Sur, entre las tumbas de su familia.',
    intro: 'La familia de Vharek vive donde acaban los caminos, y nadie pronuncia su nombre. Darian ha decidido dejar de esconderse.',
    pasos: [
      { tipo: 'marcas', clase: 'estela', icono: '🪦', accion: 'Leer la estela', texto: 'Lee las estelas de tu familia', sitios: [[-161, 214], [-150, 209], [-156, 197]],
        dichos: ['«Vharek, Guardián. Juró, y no cumplió»', '«Su hijo, que cambió de nombre y no de sangre»', 'La última no tiene nombre. Alguien ha cavado debajo'] },
      { tipo: 'pelea', texto: 'Echa a los saqueadores de las tumbas', dicho: '¡Orcos! Vienen a por lo que hay enterrado', en: [-150, 202], enemigos: [['centinela', 4, 5, 'orco'], ['centinela', 6, -4, 'orco']] },
      { tipo: 'esquirla', icono: '✧', accion: 'Recoger la esquirla', texto: 'Mira qué brilla bajo la última estela', sitios: [[-154.4, 197.6]] },
      { tipo: 'pelea', texto: GOLPEA, usa: true, dicho: 'El brillo ha atraído a más', en: [-148, 200], enemigos: [['centinela', 6, 3, 'orco'], ['centinela', 5, -3, 'orco'], ['centinela', 8, 0, 'orco']] },
      LLEGAR
    ],
    decorado: [['tumba', -166, 215, 0.2], ['tumba', -157, 209, -0.3], ['tumba', -164, 203, 0.5], ['tumba', -151, 214, 0.1], ['tumba', -145, 205, -0.4], ['tumba', -150, 198, 0.3], ['tumba', -160, 194, -0.2], ['tumba', -147, 194, 0.6]],
    inicioEscena: [
      { en: 'draconico', cuadro: 'lejos', texto: 'Al sur del reino, donde acaban los caminos, vive la familia de un traidor.' },
      { en: 'draconico', cuadro: 'espalda', texto: 'Hace siglos, Vharek rompió su juramento y la grieta se abrió. Darian lleva su sangre.' },
      { en: 'draconico', cuadro: 'cara', quien: 'draconico', texto: '«Mi padre decía que no era culpa nuestra. Pero nunca se atrevía a mirar a la cumbre».' }
    ],
    esquirla: [
      { en: 'draconico', cuadro: 'lejos', texto: 'Bajo la estela ardía un trozo de cristal, como si alguien lo hubiera guardado para él.' },
      { en: 'draconico', cuadro: 'cara', quien: 'draconico', texto: '«Está caliente. Y late… ¿Qué escondías aquí, Vharek?».' }
    ],
    encuentro: [
      { en: 'draconico', cuadro: 'lejos', texto: 'Alguien más ha seguido la luz hasta aquí, con una camisa remendada y la espada de su padre.' },
      { en: 'draconico', cuadro: 'cara', quien: 'draconico', texto: '«Soy Darian. Un antepasado mío abrió esa grieta, y yo vengo a cerrarla».' },
      { en: 'draconico', cuadro: 'perfil', quien: 'draconico', texto: '«Mi esquirla late igual que la tuya. Te espero en la Ciudadela: si me necesitas, iré yo».' }
    ],
    junto: '«Uno estaba bajo la tumba de mi familia. Vharek lo escondió para que alguien lo devolviera».',
    dichos: ['La gente me mira la cara, y luego mira al suelo. Ya se acostumbrarán.', 'Cuando subamos, déjame ir delante. Es lo único que pido.', 'Orvan se quedó cuando todos se fueron. Ojalá Vharek lo hubiera tenido más cerca.', 'Mi padre ha vuelto a mirar a la cumbre. Dice que es bonita.']
  },
  arquera: {
    titulo: 'El bosque callado', hora: 8, inicio: { x: -212, z: 76, yaw: 0.9 },
    resumen: 'Elfa del Bosque de los Monolitos, donde los pájaros han dejado de cantar. Empieza siguiendo un rastro al oeste del reino.',
    intro: 'Hace tres lunas que en el Bosque de los Monolitos no canta un pájaro. Aelis es la única que ha salido a preguntar por qué.',
    pasos: [
      { tipo: 'marcas', clase: 'huella', icono: '👣', accion: 'Examinar el rastro', texto: 'Sigue el rastro por la linde del bosque', orden: true, sitios: [[-203, 84], [-194, 95], [-186, 106]],
        dichos: ['Botas con clavos. Orcos, y no eran pocos', 'Sangre de ciervo. Cazan por cazar', 'Aquí se pararon a cavar. Buscaban algo'] },
      { tipo: 'pelea', texto: 'Detén a los cazadores', dicho: '¡Te han visto! Mantén la distancia y dispara', en: [-180, 114], enemigos: [['centinela', 6, 4, 'orco'], ['centinela', 8, -3, 'orco']] },
      { tipo: 'esquirla', icono: '✧', accion: 'Recoger la esquirla', texto: 'Algo brilla donde estaban cavando', sitios: [[-181, 113]] },
      { tipo: 'pelea', texto: GOLPEA, usa: true, dicho: 'Los demás han oído la pelea', en: [-172, 114], enemigos: [['centinela', 8, 3, 'orco'], ['centinela', 10, -2, 'orco'], ['centinela', 12, 1, 'orco']] },
      LLEGAR
    ],
    inicioEscena: [
      { en: 'arquera', cuadro: 'lejos', texto: 'En el Bosque de los Monolitos, los elfos cuentan las estaciones por el canto de los pájaros.' },
      { en: 'arquera', cuadro: 'espalda', texto: 'Hace tres lunas que no canta ninguno. Aelis es la única que ha salido a preguntar por qué.' },
      { en: 'arquera', cuadro: 'cara', quien: 'arquera', texto: '«Un bosque no se calla porque sí. Algo lo ha asustado… y ha dejado huellas».' }
    ],
    esquirla: [
      { en: 'arquera', cuadro: 'lejos', texto: 'Habían cavado entre las raíces. Lo que buscaban seguía allí, brillando muy bajito.' },
      { en: 'arquera', cuadro: 'cara', quien: 'arquera', texto: '«Canta. Es lo único que canta en todo el bosque».' }
    ],
    encuentro: [
      { en: 'arquera', cuadro: 'lejos', texto: 'Una arquera baja el arco. Llevaba un buen rato apuntando, y no era a ti.' },
      { en: 'arquera', cuadro: 'cara', quien: 'arquera', texto: '«Me llamo Aelis, y este bosque es mi casa. Hoy ha vuelto a cantar un pájaro. Gracias».' },
      { en: 'arquera', cuadro: 'perfil', quien: 'arquera', texto: '«Esa esquirla que llevas… yo tengo otra. Estaré en la Ciudadela: cuenta con mi arco».' }
    ],
    junto: '«Otro, entre las raíces más viejas del bosque. Los pájaros callaron para escucharlo».',
    dichos: ['Demasiada piedra y pocos árboles. Pero las golondrinas de la torre son simpáticas.', 'El viento de la cumbre huele a tormenta parada. No me gusta.', 'Una flecha por cada uno de los Doce. Las he dejado en la puerta de la cripta.', '¿Los oyes? Esta mañana me han despertado ellos.']
  },
  sombra: {
    titulo: 'El último encargo', hora: 17.6, inicio: { x: -114, z: -51, yaw: 1.0 },
    resumen: 'Ladrona a sueldo de los orcos, hasta que le tocó cobrar. Empieza en una emboscada, al pie del Bastión.',
    intro: 'Zuri ha robado mapas, llaves y secretos para los orcos del Bastión. Hoy venía a cobrar el último encargo.',
    pasos: [
      { tipo: 'pelea', texto: 'Una trampa: acércate por la espalda y acaba con los centinelas', dicho: 'No te han visto. Por la espalda, tus dagas hacen mucho más daño', sigilo: true, en: [-96, -38], enemigos: [['centinela', 0, 0, 'orco'], ['centinela', 7, 6, 'orco']] },
      { tipo: 'marcas', clase: 'bulto', icono: '📦', accion: 'Registrar', texto: 'Registra lo que guardaban', sitios: [[-88, -32], [-81, -39], [-93, -46]],
        dichos: ['Mapas de la Ciudadela, con las casas marcadas una a una', 'Cadenas. Muchas más de las que hacen falta para un preso', 'Tu contrato. Por detrás, en orco: «que no vuelva»'] },
      { tipo: 'esquirla', icono: '✧', accion: 'Llevártela otra vez', texto: 'Lo que robaste para Gromak sigue aquí', sitios: [[-85, -45]] },
      { tipo: 'pelea', texto: GOLPEA, usa: true, dicho: '¡La alarma! Ábrete paso', en: [-82, -36], enemigos: [['centinela', 8, 5, 'orco'], ['centinela', 10, 0, 'orco'], ['centinela', 8, -5, 'orco']] },
      LLEGAR
    ],
    decorado: [['tienda', -84, -34, 0.6], ['tienda', -90, -49, 2.2], ['tienda', -80, -44, -0.8], ['estaca', -98, -34, 0.3], ['estaca', -99, -42, 1.2], ['estaca', -88, -29, 2]],
    inicioEscena: [
      { en: 'sombra', cuadro: 'lejos', texto: 'Al pie del Bastión, los orcos pagan bien a quien sabe entrar donde ellos no caben.' },
      { en: 'sombra', cuadro: 'espalda', texto: 'Zuri les ha robado mapas, llaves y secretos. Hoy venía a cobrar el último encargo.' },
      { en: 'sombra', cuadro: 'cara', quien: 'sombra', texto: '«Dos centinelas donde no debía haber ninguno. Así que este era el pago…».' }
    ],
    esquirla: [
      { en: 'sombra', cuadro: 'lejos', texto: 'Envuelta en trapos, dormía la última pieza que Zuri había robado para ellos.' },
      { en: 'sombra', cuadro: 'cara', quien: 'sombra', texto: '«Me la llevé sin preguntar qué era. Vale más que todo lo que me deben».' }
    ],
    encuentro: [
      { en: 'sombra', cuadro: 'lejos', texto: 'Una sombra se separa de la pared. Ha visto caer a Gromak, y no parece que le dé pena.' },
      { en: 'sombra', cuadro: 'cara', quien: 'sombra', texto: '«Zuri. Trabajaba para él, hasta que leí lo que pensaba hacer con vuestro pueblo».' },
      { en: 'sombra', cuadro: 'perfil', quien: 'sombra', texto: '«No pido perdón: pido sitio. Y llevo una esquirla como la tuya. Algo querrá decir».' }
    ],
    junto: '«El mío lo robé. Gromak lo pagó sin saber que compraba su final».',
    dichos: ['He contado las cerraduras de la plaza. Por costumbre. No he abierto ninguna.', 'Hay tres maneras de entrar en la cumbre sin que te vean. Ninguna nos sirve.', 'Siglos de guardia sin cobrar. Yo no habría aguantado ni una noche.', 'Casilda me ha fiado el pan. Fiado. A mí.']
  },
  vitral: {
    titulo: 'El color que falta', hora: 11, inicio: { x: 230, z: 12, yaw: -1.7 },
    resumen: 'Teje vidrieras con la luz, y una se le ha apagado sola. Empieza en la Vega de Levante, buscando el color que falta.',
    intro: 'Lyra teje vidrieras con la luz de la Vega de Levante. La última se apagó sola, y el hilo la ha traído hasta aquí.',
    pasos: [
      { tipo: 'marcas', clase: 'luz', icono: '💠', accion: 'Tejer la luz', texto: 'Recoge los colores perdidos en la vega', colores: ['#5ab8ff', '#ffb04a', '#7ae08a'], sitios: [[222, 6], [214, 12], [220, 20]],
        dichos: ['Un azul frío: viene del fondo del lago', 'Un ámbar que quema. Es fuego, y muy viejo', 'Un verde que huele a savia. Cada color tiene un dueño'] },
      { tipo: 'pelea', texto: 'Los acólitos quieren esa luz: detenlos', dicho: '¡Acólitos! Esquiva sus orbes y no dejes de atacar', en: [212, 16], enemigos: [['acolito', -6, 5], ['centinela', -8, -3, 'orco']] },
      { tipo: 'esquirla', icono: '✧', accion: 'Tocar la esquirla', texto: 'Los tres colores rodean algo', sitios: [[218, 12]] },
      { tipo: 'pelea', texto: GOLPEA, usa: true, dicho: 'La luz se ve desde lejos. Vienen más', en: [208, 12], enemigos: [['centinela', -7, 4, 'orco'], ['centinela', -9, -3, 'orco']] },
      LLEGAR
    ],
    inicioEscena: [
      { en: 'vitral', cuadro: 'lejos', texto: 'En la Vega de Levante, el sol cruza la bruma del lago y cae al suelo hecho pedazos de colores.' },
      { en: 'vitral', cuadro: 'espalda', texto: 'Lyra teje vidrieras con ellos. La última se apagó sola, y el hilo la ha traído hasta aquí.' },
      { en: 'vitral', cuadro: 'cara', quien: 'vitral', texto: '«Falta un color. No es el rojo, ni el azul… Falta el que los une a todos».' }
    ],
    esquirla: [
      { en: 'vitral', cuadro: 'lejos', texto: 'Al juntar los tres colores, en el aire quedó un hueco. Y en el hueco, una esquirla.' },
      { en: 'vitral', cuadro: 'cara', quien: 'vitral', texto: '«Este es el color que faltaba. Y no está entero: es la cuarta parte de algo».' }
    ],
    encuentro: [
      { en: 'vitral', cuadro: 'lejos', texto: 'El lago ha callado, pero alguien sigue mirando el agua, con los ojos llenos de colores.' },
      { en: 'vitral', cuadro: 'cara', quien: 'vitral', texto: '«Soy Lyra. Ondina no era un monstruo: había olvidado su canción. Gracias por devolvérsela».' },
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
  const x = pasoPrologo(p), P = p.prologo; if (!x || !x.sitios || !marcasVivas(p).includes(i)) return false;
  P.hechas.push(i); if (P.hechas.length < x.sitios.length) return false;
  return avanzarPrologo(p);
}
// Las que se pueden tocar ahora (con `orden`, solo la siguiente)
export function marcasVivas(p) {
  const x = pasoPrologo(p); if (!x || !x.sitios) return [];
  const l = x.sitios.map((_, i) => i).filter(i => !p.prologo.hechas.includes(i)); return x.orden ? l.slice(0, 1) : l;
}
export function avanzarPrologo(p) {
  if (!p.prologo) return false;
  if (++p.prologo.paso >= ORIGENES[p.heroe].pasos.length) p.prologo = null; else p.prologo.hechas = [];
  return true;
}
// Mientras dura un prólogo, las fieras y patrullas de siempre no salen cerca de sus sitios: quien empieza aún no puede con ellas
export function despejado(p, x, z) {
  const o = p.prologo && ORIGENES[p.heroe]; if (!o) return false;
  const l = [[o.inicio.x, o.inicio.z]]; for (const q of o.pasos) l.push(...(q.sitios || (q.en ? [q.en] : [])));
  return l.some(s => Math.hypot(s[0] - x, s[1] - z) < 45);
}
// Quien se va por su cuenta (habla con un vecino, cruza una puerta) sigue con la historia sin quedarse atascado
export function cerrarPrologo(p) { const habia = !!p.prologo; p.prologo = null; return habia; }

// El prólogo con la forma de un capítulo (historia.js). hab: nombre de su primera habilidad
export function capituloPrologo(p, hab) {
  const O = ORIGENES[p.heroe], n = p.prologo ? p.prologo.paso : O.pasos.length;
  return {
    num: 'Prólogo', nombre: O.titulo, intro: O.intro, encargos: [], prologo: true,
    pasos: O.pasos.map((x, i) => ({
      texto: () => x.texto + (x.usa ? hab || 'pruébala' : '') + (x.tipo === 'marcas' ? ` (${i === n && p.prologo ? p.prologo.hechas.length : x.sitios.length}/${x.sitios.length})` : ''),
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
// Lo mismo, girando la cámara alrededor si caería dentro de un árbol. arboles: [{ x, z }]; LIBRE: metros que deja hasta el tronco
export const LIBRE = 4.5;
const GIROS = { lejos: [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6], otro: [0, 0.35, -0.35, 0.7, -0.7] };
export function encuadreLibre(cuadro, q, arboles) {
  const cerca = arboles.filter(t => Math.hypot(t.x - q.x, t.z - q.z) < 18);
  const hueco = p => Math.min(LIBRE, ...cerca.flatMap(t => [p.de, p.a].map(v => Math.hypot(t.x - v[0], t.z - v[1]))));
  let mejor = null, m = -1;
  for (const g of GIROS[cuadro] || GIROS.otro) { const p = encuadre(cuadro, { ...q, yaw: q.yaw + g }), h = hueco(p); if (h > m + 0.01) { mejor = p; m = h; } if (h >= LIBRE) break; }
  return mejor;
}
