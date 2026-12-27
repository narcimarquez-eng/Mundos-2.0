// Los tres gremios del Valle: quién los dirige y sus contratos. Lógica pura, probada en test/gremios.test.js.
// En la partida: gremios = { pesada: { hechos: 0–3, activo: bool, n } }. Los contratos se cumplen por orden.
// Contrato nuevo: una entrada más en `contratos`. pide: { tipo, n }: cuántos de ese enemigo del bestiario.
// En la historia, cada grado tiene su capítulo (II, IV, VI y VIII): el primer contrato da el D, la sierra nevada (nieve.js) abre el C, el segundo
// contrato y las arenas de Nahir (desierto.js), el B, y el tercero el A. Quien dirige el gremio no ofrece un contrato hasta que toca (`ofrece`). Los gremios armaron a los Doce y, por encargo de Osric, al Guardián Colosal. Quien cumple los tres
// contratos de uno se lleva su marca (abre la cúpula de la cumbre: historia.js) y su secreto (SECRETOS).
import { CLASES, FORJA, GRADOS, alistar, ganarMaterial, claseDe, nivelGrado, faltaForja } from './armaduras.js';
import { FAMILIAS, TROFEOS, armaDeGrado, conseguir, mejorReceta } from './arsenal.js';
import { estadoNieve, contarNieve } from './nieve.js';
import { estadoDesierto, contarDesierto } from './desierto.js';
import { estadoVolcan, contarVolcan } from './volcan.js';
import { estadoCorro, contarCorro } from './corro.js';

export const GREMIOS = {
  pesada: { aldea: 'penahierro', nombre: 'Peñahierro', maestro: { id: 'brunilda', nombre: 'Brunilda, maestra del Yunque', corto: 'Brunilda' }, armero: { id: 'tello', nombre: 'Tello, el armero', corto: 'Tello' },
    saluda: 'Así que has despertado un Sello. Aquí se forjaron las corazas de los Doce, y aquí el hierro se gana. La mina se cerró con gente dentro. Desde que hay grieta, algunos han vuelto a subir. Mal.',
    alista: 'Ponte esto: es de grado D, pero aguanta. Lo que venga después lo forjamos con lo que saques de la mina.',
    contratos: [
      { nombre: 'Los que siguen picando', pide: { tipo: 'gruben', n: 4 }, sitio: 'mina', ecos: 120, piezas: 5, texto: 'Hay mineros sepultados picando junto a la bocamina. Dales descanso a cuatro.', fin: 'Ya no se oyen los picos. Gracias. Esa chapa ya es tuya de verdad: con ella llegas al segundo Sello. Cuando brille, vuelve, que habrá que templarte.' },
      { nombre: 'El caballero sin guerra', pide: { tipo: 'aldric', n: 1 }, sitio: 'paso', ecos: 260, piezas: 7, texto: 'Aldric peleó junto a los Doce y volvió para guardar el paso de la montaña. No sabe que ha muerto. Tiene que caer él: a los demás no los deja pasar.', fin: 'Aldric fue maestro de este gremio, y el único que volvió de aquella guerra. Ahora descansa como tal. Para el grado B te falta una cosa, la que él hacía mejor que nadie: no ceder el sitio. Pregúntame por ella.' },
      { nombre: 'El corazón de la montaña', pide: { tipo: 'magmor', n: 1 }, sitio: 'crater', ecos: 500, piezas: 12, texto: 'Lo que hundió la mina se llama Magmor. Con su fuego se forjó la coraza del Guardián Colosal, y la grieta lo ha despertado en el cráter. Cuando ruja, busca los círculos del suelo y sal de ellos.', fin: 'La montaña respira tranquila por primera vez en años. Tello ya calienta la fragua: el grado A te lo has ganado.' }
    ] },
  ligera: { aldea: 'hondarama', nombre: 'Hondarama', maestro: { id: 'leandra', nombre: 'Leandra, ojo del Halcón', corto: 'Leandra' }, armero: { id: 'nuno', nombre: 'Nuño, el curtidor', corto: 'Nuño' },
    saluda: 'Has despertado un Sello, y has hecho ruido desde el cruce. Los Doce también lo hacían, el primer día: aquí aprendieron a cazar. Pero la grieta llegó al bosque, y ya no es el que era.',
    alista: 'Cuero de grado D. No para los golpes: te enseña a no estar donde caen. Tráeme más y Nuño lo mejora.',
    contratos: [
      { nombre: 'Colmillos en la espesura', pide: { tipo: 'velkara', n: 4 }, sitio: 'espesura', ecos: 120, piezas: 5, texto: 'Las velkaras cazan en pareja y se tiran encima. Vigila el círculo rojo: ahí es donde caen. Con cuatro bastará.', fin: 'Limpio y rápido. Con eso ya puedes ir a por el segundo Sello. Cuando brille, vuelve: te falta un invierno.' },
      { nombre: 'El que aúlla de pie', pide: { tipo: 'hrodulf', n: 1 }, sitio: 'claro', ecos: 260, piezas: 7, texto: 'Hrodulf era de los nuestros antes de la mordedura. Ronda el claro de las piedras. No le des la espalda.', fin: 'Era mi hermano. Mejor tú que yo. Gracias. Para el grado B te queda una lección, la última que nos dio él. Cuando quieras, pregúntame.' },
      { nombre: 'El laberinto que anda', pide: { tipo: 'asteron', n: 1 }, sitio: 'laberinto', ecos: 500, piezas: 12, texto: 'En su laberinto se entrenaban los Doce. Ahora Asterón se ha hecho una plaza en mitad del bosque y no distingue a un aprendiz de una presa. Embiste recto y no sabe parar: que lo pare una piedra, y entonces pega.', fin: 'Todos los caminos vuelven a llevar a alguna parte. El grado A es tuyo.' }
    ] },
  mago: { aldea: 'torrevela', nombre: 'Torrevela', maestro: { id: 'isaura', nombre: 'Isaura, guarda del Velo', corto: 'Isaura' }, armero: { id: 'fermin', nombre: 'Fermín, el tejedor', corto: 'Fermín' },
    saluda: 'He sentido encenderse uno: aquí se tejieron los tres Sellos. Desde que hay grieta, el lago refleja un cielo que no es el nuestro y nadie duerme. Siéntate si quieres; yo ya no puedo.',
    alista: 'Una túnica de grado D. El hilo lleva éter: notarás que la Lanza pesa menos. Fermín teje mejores si le traes con qué.',
    contratos: [
      { nombre: 'Escarcha en agosto', pide: { tipo: 'nivareth', n: 3 }, sitio: 'orilla', ecos: 120, piezas: 5, texto: 'Las nivareth hielan la orilla. Guardan las distancias, así que acércate tú; y si te apuntan al suelo, sal de ahí. Tres.', fin: 'El agua vuelve a sonar. Ve a despertar el segundo Sello con esa túnica. Cuando brille, vuelve, y hablaremos de la nieve.' },
      { nombre: 'Quien enseñó a los muertos', pide: { tipo: 'morgath', n: 1 }, sitio: 'cementerio', ecos: 260, piezas: 7, texto: 'Morgath daba clase aquí. Ahora da clase en el cementerio viejo. Sus orbes se devuelven con un buen tajo.', fin: 'He borrado su nombre de la puerta. Me ha costado más de lo que creía. Para el grado B queda una lección que él ya no puede dar. Pregúntame por ella.' },
      { nombre: 'El rey que no se fue', pide: { tipo: 'osric', n: 1 }, sitio: 'salon', ecos: 500, piezas: 12, texto: 'Osric mandó hacer un Guardián que no durmiera nunca. Ahora es él quien no duerme, y reina en las ruinas del salón. Mientras le quede un súbdito en pie, no hay nada que le toque: empieza por ellos.', fin: 'Esta noche dormiremos. Fermín tiene el grado A en el telar. Y tú, mi respeto.' }
    ] }
};

// Lo que cada gremio puso en el Guardián Colosal, y en qué ayuda saberlo en el combate final (ayudas)
export const SECRETOS = {
  pesada: { icono: '⚒️', nombre: 'La junta de la coraza', cuenta: 'Y escucha: la coraza del Guardián Colosal salió de esta fragua, y tiene una junta mal cerrada bajo el brazo. Pega ahí.', efecto: 'El Guardián Colosal recibe un 20 % más de daño', corto: 'conoces la junta de su coraza' },
  ligera: { icono: '🦅', nombre: 'La mirada del Halcón', cuenta: 'Y escucha: al Guardián Colosal le enseñamos nosotros a mirar. Antes de cada golpe mira adonde va a pegar. Míralo tú a él.', efecto: 'Ves venir antes los golpes del Guardián Colosal', corto: 'ves venir sus golpes' },
  mago: { icono: '🧵', nombre: 'El hilo del escudo', cuenta: 'Y escucha: el escudo del Guardián Colosal lo tejimos aquí, con tres hilos. De uno sé el nudo: ya te lo he soltado.', efecto: 'Su escudo se sostiene con dos Cristales de Enlace en vez de tres', corto: 'su escudo tiene un hilo menos' }
};

const dato = (p, c) => (p.gremios && p.gremios[c]) || { hechos: 0, activo: false, n: 0 };
export const hechos = (p, c) => dato(p, c).hechos;
export const jefesVencidos = p => Object.keys(GREMIOS).filter(c => hechos(p, c) >= 3).length;
export const secretos = p => Object.keys(SECRETOS).filter(c => hechos(p, c) >= 3);
// Combate final: lo que multiplica el daño que recibe el Guardián, lo que alarga sus avisos y cuántos cristales sostienen su escudo
export const ayudas = p => ({ dano: hechos(p, 'pesada') >= 3 ? 1.2 : 1, aviso: hechos(p, 'ligera') >= 3 ? 1.25 : 1, enlaces: hechos(p, 'mago') >= 3 ? 2 : 3 });
// ---- La puerta de piedra ----
// Duerme hasta que brilla un Sello. Con el primero se enciende, y vestirse en un gremio es el capítulo II (historia.js).
export const deGremio = p => Object.values(p.armaduras || {}).some(n => n > 0) || Object.keys(GREMIOS).some(c => hechos(p, c) > 0); // ya se ha alistado en alguno
export const cruzada = p => p.lugar === 'gremios' || !!(p.sitios && p.sitios.gremios) || deGremio(p);
export const puertaAbierta = p => cruzada(p) || !!p.jefeDerrotado || Object.values(p.sellos).some(Boolean);
// ¿Lleva ya la armadura ganada? Con el primer contrato cumplido, o si la partida iba más allá antes de que esto fuera un capítulo
export const conGremio = p => Object.keys(GREMIOS).some(c => hechos(p, c) > 0) || !!p.jefeDerrotado || !!p.sellos.cascada || !!p.sellos.bastion || p.encargos.rosario.estado !== 'disponible';
// Lo que cuenta Curro de ella: cerrado (aún duerme) → pedir → buscar → hecho
export const estadoPuerta = p => (!p.sellos.bosque || p.jefeDerrotado ? 'cerrado' : conGremio(p) ? 'hecho' : p.puertaPedida || cruzada(p) ? 'buscar' : 'pedir');
export const DICHOS_PUERTA = {
  pedir: '¡El bosque brilla! Y con él se ha encendido la puerta de piedra, la que hay junto a la muralla. Al otro lado está el valle de los gremios: ellos armaron a los Doce Guardianes. Venían cada jueves, hasta que la grieta la apagó. Con esa ropa no llegas al segundo Sello. Crúzala, alístate con los tuyos y vuelve con una armadura de verdad.',
  buscar: 'La puerta está ahí, a la izquierda según sales de la muralla. Los gremios no regalan nada: te pondrán una armadura y te pedirán un trabajo. Hazlo, y vuelve.',
  sellos: ['', '¡Mírate! La última vez que vi una armadura de gremio, yo llevaba pantalón corto. Ahora sí: Rosario, la del molino, conoce la canción que despierta la cascada.', 'Dos Sellos, y las armaduras de los gremios otra vez en la plaza. El Ermitaño sabe del tercero: está junto al Desfiladero de las Agujas.', 'Los tres Sellos… Ahora escucha al Ermitaño. De Guardianes sabe él más que yo.'],
  entrena: { 2: 'Dos Sellos… y vienes como si te hubiera pasado un carro por encima. Lo que guarda el tercero es peor. Vuelve a la puerta de piedra, que tu gremio te termine de enseñar, y luego ya veremos.', 3: '¡Los tres! Pero han llamado a la puerta de piedra desde dentro: tu gremio te busca. Lo que hay debajo del Bastión no se mira con esa armadura.' }
};
export const dichoPuerta = p => { const e = estadoPuerta(p); return e === 'cerrado' ? '' : e === 'hecho' ? dichoSellos(p, Object.values(p.sellos).filter(Boolean).length) : DICHOS_PUERTA[e]; };
const mejor = p => Math.max(...Object.keys(CLASES).map(c => nivelGrado(p, c)));
const dichoSellos = (p, n) => (n >= 2 && mejor(p) < n && !p.cripta.jefe && DICHOS_PUERTA.entrena[n]) || DICHOS_PUERTA.sellos[n];

export const contratoDe = (p, c) => GREMIOS[c].contratos[hechos(p, c)] || null;
export const cumplido = (p, c) => { const k = contratoDe(p, c), d = dato(p, c); return !!(k && d.activo && d.n >= k.pide.n); };

// ¿Le darían ya el contrato que toca? El segundo, con el tercer Sello; el último, cuando Orvan descansa. Uno en marcha no se quita
export function ofrece(p, c) {
  const n = hechos(p, c); if (n >= 3) return false;
  return !n || dato(p, c).activo || !!p.libre || !!p.jefeDerrotado || (n === 1 ? !!p.sellos.bastion : !!p.cripta.jefe);
}
// Las lecciones fuera del valle, en orden: el grado que abren (1: D, 2: C…), a qué puerta llevan (`va` en pasoValle) y sus cuentas en la partida.
// Otra: su mapa y sus reglas (como nieve.js), una entrada aquí y lo que pide su grado en faltaForja (armaduras.js)
export const LECCIONES = [
  { id: 'nieve', grado: 2, contrato: 1, estado: estadoNieve, contar: contarNieve, icono: '❄', nombre: 'El invierno de los Doce', camino: 'Cruza la puerta blanca, al oeste del cruce, y busca a Sabina en Sierra Callada. Con esa lección se forja el grado C',
    ir: 'Cruza la puerta blanca, al oeste del cruce: lleva a Sierra Callada', pasado: 'lo que ha pasado en la nieve' },
  { id: 'desierto', grado: 3, contrato: 2, estado: estadoDesierto, contar: contarDesierto, icono: '⌛', nombre: 'Los cuarenta de Nahir', camino: 'Cruza la puerta dorada, al este del cruce, y busca a Zulema en el Pozo de Nahir. Con esa lección se forja el grado B',
    ir: 'Cruza la puerta dorada, al este del cruce: lleva a las Arenas de Nahir', pasado: 'lo que ha pasado en las arenas' },
  { id: 'volcan', grado: 4, contrato: 3, estado: estadoVolcan, contar: contarVolcan, icono: '🔥', nombre: 'Lo que no dejó de arder', camino: 'Cruza la puerta roja, al sur del cruce, y busca a Candela en el Yunque Frío. Con esa lección se forja el grado A',
    ir: 'Cruza la puerta roja, al sur del cruce: lleva a la Fragua Honda', pasado: 'lo que ha pasado en la fragua' },
  { id: 'corro', grado: 5, contrato: 3, estado: estadoCorro, contar: contarCorro, icono: '✦', nombre: 'Los doce votos', camino: 'Cruza la puerta violeta, al norte del cruce, y busca al Ermitaño junto a la hoguera. Con ese examen se forja el grado SR',
    ir: 'Cruza la puerta violeta, al norte del cruce: lleva al Corro de los Doce', pasado: 'que tienes los doce votos' }
];
// Cómo las manda cada gremio y qué dice al volver
export const LECCION = { nieve: {
  pesada: { manda: 'Dos Sellos, y esa chapa ya pide tierra. El grado C no sale solo del hierro: se templa con frío. Al oeste del cruce hay una puerta blanca que lleva a Sierra Callada, donde los Doce pasaron su primer invierno. Busca a Sabina, haz lo que te diga, y vuelve. Si vuelves, Tello enciende la fragua grande.',
    vuelve: 'Traes escarcha en las cejas y sigues de pie. Así bajaron los Doce. Tello tiene la fragua encendida desde ayer: yo no lo dudaba.' },
  ligera: { manda: 'Dos Sellos. Y aún haces ruido al respirar. Lo que te falta no se aprende en un bosque: se aprende en la nieve, donde cada huella te delata. Al oeste del cruce hay una puerta blanca. Lleva a Sierra Callada. Pregunta por Sabina. Cuando vuelvas, Nuño te tomará medidas del grado C.',
    vuelve: 'No te he oído llegar. Los Doce tardaron un invierno entero en hacer eso. Ve con Nuño: ese cuero ya te queda pequeño.' },
  mago: { manda: 'Dos Sellos, y el éter aún te lleva a ti, en vez de llevarlo tú. En el frío no se puede fingir. Al oeste del cruce hay una puerta blanca: lleva a Sierra Callada, donde los Doce pasaron su primer invierno. Sabina guarda el fuego allí. Vuelve cuando lo entiendas, y Fermín tejerá el grado C.',
    vuelve: 'Has estado a punto de apagarte, y has sabido buscar el fuego. No hay más lección que esa. Fermín ya tiene el hilo del grado C en el telar.' }
}, desierto: {
  pesada: { manda: 'Los Doce no fueron doce. Los gremios mandamos a cuarenta a las arenas de Nahir, y volvieron doce. Eso no sale en las canciones. El frío enseña a no pararse; la arena, a no dar un paso atrás. Al este del cruce está la puerta dorada. Busca a Zulema, en el Pozo, y aprende a quedarte en el sitio. Tello no encenderá la fragua del grado B hasta que vuelvas.',
    vuelve: 'Has vuelto. No sabes cuántas veces se ha quedado esa frase sin decir en esta plaza. Tello, ¡la fragua! El grado B es para quien no cede el sitio.' },
  ligera: { manda: 'Te he enseñado a no estar donde caen los golpes. Ahora olvídalo un rato. De los nuestros, trece fueron a las arenas de Nahir; eran los más rápidos, y corrieron. Volvieron cuatro: los que se quedaron quietos. Al este del cruce está la puerta dorada. Zulema guarda el Pozo. Ve, aprende a aguantar, y Nuño te hará el grado B.',
    vuelve: 'Te has quedado en el sitio con eso saliendo de la arena. Yo no sé si habría podido. Ve con Nuño: el grado B te está esperando.' },
  mago: { manda: 'En la sala de abajo hay cuarenta sillas. Solo usamos doce. Las otras son de quienes no volvieron de Nahir, y nadie las ha quitado. Al este del cruce está la puerta dorada. Zulema te dirá qué hacer con los relojes. Un hechizo que tiembla no sirve: aprende a no temblar. Después, Fermín tejerá el grado B.',
    vuelve: 'He contado las sillas esta mañana. Siguen siendo cuarenta. Pero hoy no me pesan igual. Fermín tiene el grado B en el telar, y es tuyo.' }
}, volcan: {
  pesada: { manda: 'Ya sabes lo que hicimos. Ahora ve a ver dónde. La coraza del Guardián no salió de esta aldea: salió de la Fragua Honda, un volcán que encendimos los tres gremios. Cuando acabamos nos fuimos, y alguien se quedó dentro dando martillazos. Al sur del cruce está la puerta roja. Busca a Candela. Tello no puede hacerte el grado A con este fuego: necesita que aprendas el de allí.',
    vuelve: 'Así que Brontes ha soltado el martillo. Me tocaba a mí haber ido a decírselo, hace veinte años. Gracias. Tello, trae el metal bueno. Y sin prisa.' },
  ligera: { manda: 'Has aprendido a moverte y a quedarte. Te falta lo difícil: elegir cuándo. Los nuestros cosieron las juntas de la coraza en la Fragua Honda, a oscuras, para no ver lo que hacían. Al sur del cruce está la puerta roja. Candela sigue allí. Lo que arde no se toca hasta que deja de arder. Apréndelo, y Nuño te hará el grado A.',
    vuelve: 'Has esperado el momento, y no una vez: todas. Eso no se lo he sabido enseñar a nadie. Nuño ya tiene tus medidas, no te las va a pedir.' },
  mago: { manda: 'La voz del Guardián la echamos en el molde con el metal. La mía iba dentro. Fue en la Fragua Honda, y desde entonces no enciendo una vela sin pensarlo. Al sur del cruce está la puerta roja. Candela te enseñará a leer el color del hierro. Un hechizo a destiempo solo es calor. Cuando lo entiendas, Fermín tejerá el grado A.',
    vuelve: 'Dices que ya no se oye el fuelle. Yo lo he oído cada noche, desde aquí, con la puerta cerrada. Hoy voy a dormir. Fermín tiene el grado A en el telar.' }
}, corro: {
  pesada: { manda: 'Ya llevas lo mejor que sabemos hacer los vivos. Queda lo que llevaban los Doce, y eso no lo decido yo. Al norte del cruce hay una puerta violeta que no se abre desde antes de que yo naciera. Da al Corro, donde se sentaban a votar quién subía. Esta mañana ha amanecido encendida. Sube. Y no vayas a hacerte valer: ve a que te conozcan.',
    vuelve: 'Los doce. ¿Los doce? Espera, que me siento. Tello lleva toda la vida guardando un lingote sin saber para quién. Anda, ve a decírselo tú.' },
  ligera: { manda: 'No me queda nada que enseñarte. Me ha costado decirlo. Pero hay una puerta al norte del cruce, la violeta, y detrás está el Corro de los Doce. Se sentaban allí a decidir quién subía a la cumbre. A quien iba a solas le decían que no. Ha amanecido encendida, y no la ha tocado nadie. Creo que es por ti.',
    vuelve: 'Se han encendido las doce, ¿verdad? Lo he sabido porque los pájaros del bosque han callado a la vez, y luego han cantado a la vez. Ve con Nuño. Él también los ha oído.' },
  mago: { manda: 'Tejí un hilo violeta para una puerta cuando era aprendiz, y me dijeron que no la vería abierta. Está al norte del cruce, y esta noche se ha encendido. Al otro lado está el Corro, donde los Doce votaban. No miran cuánto puedes: miran qué haces cuando a quien tienes al lado le va mal. Sube. Y mírate bien en el espejo.',
    vuelve: 'Entonces ha votado hasta Vharek. Dame un momento. He pasado media vida enfadada con una piedra. Fermín tiene un hilo que no es de este mundo, y ya no hay motivo para guardarlo.' }
} };
const PACIENCIA = p => (p.sellos.bastion ? 'Baja a la Cripta y dale descanso a quien la vela. Cuando vuelvas hablaremos de lo que enterramos aquí. Antes, no.' : p.sellos.cascada ? 'Ya tienes con qué ir a por el tercer Sello. Cuando brille, vuelve: lo que sigue es cosa nuestra, y no es bonita.' : 'Con esa armadura llegas al segundo Sello. Cuando brille, vuelve: te falta lo más importante.');

// La lección que toca con este gremio: contar la que se ha superado, o mandar a la siguiente. null si no hay ninguna
function leccionDe(p, c) {
  const d = p.gremios[c], suyas = LECCIONES.filter(L => d.hechos >= L.contrato), vuelta = suyas.find(L => L.estado(p) === 'volver');
  if (vuelta) return { que: 'aprendido', leccion: vuelta, premio: vuelta.contar(p, c), texto: LECCION[vuelta.id][c].vuelve };
  for (const leccion of suyas.reverse()) { // la última que toca, la primera; las que se dejaron atrás, cuando no hay otra cosa que hacer
    const e = leccion.estado(p), T = LECCION[leccion.id][c];
    if (e === 'pedir' && ((d.hechos === leccion.contrato && nivelGrado(p, c) < leccion.grado) || !ofrece(p, c))) { p[leccion.id].pedida = true; return { que: 'leccion', leccion, texto: T.manda }; }
    if (e === 'ir' && !ofrece(p, c)) return { que: 'leccion', leccion, texto: T.manda };
  }
  return null;
}
// Hablar con quien dirige el gremio: qué pasa y qué dice. Devuelve { que, texto, premio? }; que: 'alista' | 'contrato' | 'espera' | 'cobra' |
// 'leccion' (te manda a una de LECCIONES, en `leccion`) | 'aprendido' (ya has vuelto) | 'paciencia' (aún no toca nada más) | 'fin'
export function hablarMaestro(p, c) {
  const G = GREMIOS[c], d = p.gremios[c];
  if (alistar(p, c)) { const k = contratoDe(p, c); d.activo = true; d.n = 0; conseguir(p, 'recluta'); return { que: 'alista', texto: `${G.saluda} ${G.alista}`, contrato: k }; }
  const k = contratoDe(p, c);
  const lec = !k && leccionDe(p, c); if (lec) return lec;
  if (!k) return { que: 'fin', texto: jefesVencidos(p) >= 3 ? 'Los tres señores han caído. ' + (p.jefeDerrotado ? 'Si quieres el grado SR, el armero te espera.' : 'Ve a la cumbre: ya sabes del Guardián Colosal todo lo que sabíamos los tres gremios.') : 'Aquí ya no queda nada que mandarte. ' + (p.jefeDerrotado ? '' : 'La marca abre la cumbre cuando quieras, aunque los otros gremios también saben algo del Guardián Colosal. ') + (p.corro.jefe || nivelGrado(p, c) > 4 ? '' : 'Del grado SR deciden los Doce, y solo escuchan a quien ya lleva el A.') };
  if (!d.activo) {
    const lec = leccionDe(p, c); if (lec) return lec;
    if (!ofrece(p, c)) return { que: 'paciencia', texto: PACIENCIA(p) };
  }
  if (!d.activo) { d.activo = true; d.n = 0; return { que: 'contrato', texto: k.texto, contrato: k }; }
  if (d.n < k.pide.n) return { que: 'espera', texto: k.texto, contrato: k };
  d.hechos++; d.activo = false; d.n = 0; p.ecos += k.ecos; ganarMaterial(p, CLASES[c].material, k.piezas);
  const S = d.hechos >= 3 && !p.jefeDerrotado ? SECRETOS[c] : null;
  return { que: 'cobra', texto: S ? k.fin + ' ' + S.cuenta : k.fin, premio: k, siguiente: contratoDe(p, c), secreto: S };
}
// Ha caído un enemigo. Devuelve los contratos que avanzan: [{ clase, contrato, n, listo }]
export function avanzarContratos(p, tipo) {
  const l = [];
  for (const c of Object.keys(GREMIOS)) {
    const k = contratoDe(p, c), d = dato(p, c);
    if (!k || !d.activo || k.pide.tipo !== tipo || d.n >= k.pide.n) continue;
    d.n++; l.push({ clase: c, contrato: k, n: d.n, listo: d.n >= k.pide.n });
  }
  return l;
}
// Antes de cada grado de armadura (de C a A), un arma a su altura: se forja con trofeos, o se le quita a un coloso. Qué hacer para la que se
// tiene más cerca, o null si ya hay una
function armaQueToca(p, g) {
  if (g === 'D' || g === 'SR' || armaDeGrado(p, g)) return null; const r = mejorReceta(p, g); if (!r) return null;
  if (!r.caza) return r.falta ? null : { va: 'armero', texto: G => `${G.armero.corto} puede forjarte las armas ${FAMILIAS[r.t].de} con tus trofeos: ve a verlo a ${G.nombre}` };
  const T = TROFEOS[r.caza], n = FAMILIAS[r.t].pide[r.caza], hay = p.arsenal.trofeos[r.caza];
  return { va: T.caza, caza: r.caza, texto: () => `Un arma de grado ${g}, antes que la armadura: reúne ${T.nombre.toLowerCase()} (${hay}/${n}), que sueltan ${T.de}. O quítasela a un coloso 🗿` };
}
// Lo que hay que hacer ahora en el valle, para la guía: { clase, va, texto }. va: 'maestro', 'armero', una de LECCIONES (su puerta) o un sitio
// de regiones.js. grado: el que se está entrenando (historia.js); manda el gremio del héroe, o el que lleve más alto; luego, los demás.
const minus = t => t[0].toLowerCase() + t.slice(1);
export function pasoValle(p, heroe, grado) {
  const mia = claseDe(heroe), alta = Object.keys(GREMIOS).reduce((m, c) => (nivelGrado(p, c) > nivelGrado(p, m) ? c : m), mia), orden = [alta, ...Object.keys(GREMIOS).filter(c => c !== alta)];
  const activo = orden.find(q => dato(p, q).activo), G0 = GREMIOS[alta];
  // quien dijo que no volvía a entrenar (historia.js) va directo a los contratos, hasta que cambie de idea
  const T = p.entreno || {}, entrena = T[grado] === 'va' || T[GRADOS[nivelGrado(p, alta)]] !== 'salta';
  if (!activo) for (const L of LECCIONES) {
    const e = hechos(p, alta) >= L.contrato ? L.estado(p) : 'cerrado';
    if (e === 'volver') return { clase: alta, va: 'maestro', texto: `Cuéntale a ${G0.maestro.corto}, en ${G0.nombre}, ${L.pasado}` };
    // al nivel justo: quien ya puede forjar el grado sin ella (faltaForja) no tiene por qué ir
    if (entrena && nivelGrado(p, alta) === L.grado - 1 && hechos(p, alta) === L.contrato && (e === 'pedir' || e === 'ir')) return e === 'pedir' ? { clase: alta, va: 'maestro', texto: `Vuelve con ${G0.maestro.corto} a ${G0.nombre}: te falta una lección` } : { clase: alta, va: L.id, texto: L.ir };
  }
  if (!activo && entrena && grado && nivelGrado(p, alta) && nivelGrado(p, alta) <= GRADOS.indexOf(grado)) { // hecho el trabajo, a la forja
    const g = GRADOS[nivelGrado(p, alta)], falta = faltaForja(p, alta, hechos(p, alta), jefesVencidos(p));
    const lista = hechos(p, alta) >= FORJA[g].contrato && !LECCIONES.some(L => GRADOS[L.grado - 1] === g && !p[L.id].jefe && hechos(p, alta) === L.contrato), A = lista && armaQueToca(p, g); if (A) return { clase: alta, ...A, texto: A.texto(G0) };
    if (!falta) return { clase: alta, va: 'armero', texto: `${G0.armero.corto} ya puede forjarte el grado ${g}: ve a verlo a ${G0.nombre}` };
    if (lista) return { clase: alta, va: G0.contratos[0].sitio, texto: `Para forjar el grado ${g}: ${minus(falta)}` };
  }
  const c = activo || orden.find(q => contratoDe(p, q) && ofrece(p, q)) || null;
  if (!c) return null;
  const G = GREMIOS[c], k = contratoDe(p, c), d = dato(p, c);
  if (!d.activo) return { clase: c, va: 'maestro', texto: hechos(p, c) ? `Habla con ${G.maestro.corto} en ${G.nombre}: tiene otro contrato` : `Alístate en el ${CLASES[c].nombre}: habla con ${G.maestro.corto} en ${G.nombre}` };
  if (d.n >= k.pide.n) return { clase: c, va: 'maestro', texto: `«${k.nombre}» está hecho: vuelve con ${G.maestro.corto}` };
  return { clase: c, va: k.sitio, texto: `«${k.nombre}»${k.pide.n > 1 ? `: ${d.n} de ${k.pide.n}` : ''}` };
}

export const gremiosNuevos = () => Object.fromEntries(Object.keys(GREMIOS).map(c => [c, { hechos: 0, activo: false, n: 0 }]));
export function sanearGremios(o) {
  const g = gremiosNuevos();
  for (const c of Object.keys(g)) { const q = o && o[c]; if (!q) continue; g[c].hechos = Math.max(0, Math.min(3, Math.floor(Number(q.hechos) || 0))); g[c].activo = !!q.activo && g[c].hechos < 3; g[c].n = Math.max(0, Math.floor(Number(q.n) || 0)); }
  return g;
}
