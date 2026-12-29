// Qué hace cada botón y cada habilidad, contado al jugador. Lógica pura (sin Three.js ni DOM), probada en test/ayuda.test.js; lo enseña
// aventura.js: el botón ❔, la ficha al aprender una habilidad y «Lo básico» la primera vez.
//
// Los números salen de los datos del juego (habilidades.js, estado.js) y del héroe con lo que lleva puesto: si algo cambia, aquí también.
// Una habilidad nueva necesita su CONSEJO; un efecto nuevo, su línea en `efectos`.
import { AJUSTES, danoGolpe, danoHabilidad, danoLanza } from './estado.js';
import { habilidadesDe, ICONO_ARMA, DURA_QUEMA } from './habilidades.js';

const n1 = v => String(Math.round(v * 10) / 10).replace('.', ',');

// Cuándo conviene cada una
export const CONSEJO = {
  relampago: 'Espera a que se pongan en fila: atraviesa a todos.', asalto: 'Úsala para entrar cuando te están atacando: te libra de los golpes.', celestial: 'Guárdala para los jefes o para un grupo apretado.',
  titanico: 'Métete en medio del grupo y suéltala.', titanio: 'Para los que vienen de frente, antes de que lleguen.', colosal: 'Cuando te rodeen: no hace falta apuntar.',
  glacial: 'Tírala primero: con todos lentos, esquivar y acertar es mucho más fácil.', descarga: 'Acércate: cuanto más cerca, más flechas le dan al mismo.', prisma: 'Para grupos, o cuando un jefe se quede quieto.',
  paso: 'Contra quien se cubre o aguanta mucho de frente.', zigzag: 'Mejor con varios enemigos cerca unos de otros.', rafaga: 'Aguanta hasta tenerlos encima: mientras dura no te tocan.',
  solar: 'Apunta y sigue al enemigo con la cámara: el rayo gira contigo.', meteoros: 'Lánzala donde vayan a estar, no donde están.', supernova: 'Deja que se acerquen y entonces úsala.'
};

// Lo que hace una habilidad, línea a línea: [icono, texto]. j: estado del jugador (estado.js)
export function efectos(h, j) {
  const veces = { haz: h.tics, flechas: h.flechas, lluvia: h.impactos }[h.tipo] || h.golpes.length, d = Math.round(danoHabilidad(j, h.dano)), normal = danoGolpe(j, 0), l = [];
  const como = { haz: `${veces} veces en menos de un segundo`, flechas: `${veces} flechas`, lluvia: `${veces} impactos repartidos por la zona` }[h.tipo] || `${veces} golpes`;
  l.push(['💥', veces > 1 ? `Hace ${d} de daño por golpe: ${como}` : `Hace ${d} de daño, como ${n1(d / normal)} ${j.flechas ? 'flechas' : 'golpes'} normales`]);
  if (h.frio) l.push(['🐌', `Ralentiza ${n1(h.dura)} segundos: se mueven y atacan al ${Math.round((1 - h.frio) * 100)} % de su velocidad. No los deja parados, y a muchos jefes les hace la mitad`]);
  if (h.quema) l.push(['🔥', `Prende fuego: ${DURA_QUEMA} segundos más de daño (un ${Math.round(h.quema * 100)} % extra)`]);
  if (h.esquiva) l.push(['🛡', 'Mientras la haces, nadie te puede dar']);
  l.push(['◎', { onda: `Vuela ${n1(h.alcance)} m en línea recta`, haz: `Llega a ${n1(h.alcance)} m en línea recta`, flechas: `Llega lejos y alcanza a todos a ${n1(h.radio)} m de donde da`, lluvia: `Cubre una zona de ${n1(h.radio)} m a la redonda`,
    golpe: `Alcanza a todos a ${n1(h.radio)} m de donde cae`, nova: `Alcanza a todos a ${n1(h.radio)} m de ti`, sombra: `Busca a un enemigo a menos de ${n1(h.lejos)} m`, zigzag: `Busca enemigos a menos de ${n1(h.lejos)} m`,
    asalto: `Busca a un enemigo a menos de ${n1(h.lejos)} m`, tajo: `Alcanza a los que tengas a ${n1(h.alcance)} m` }[h.tipo]]);
  l.push(['⏳', `Vuelve en ${n1(h.recarga * (j.multRecarga || 1))} segundos y gasta ${h.aliento} de aliento (la barra verde)`]);
  return l;
}

// Cada botón: [icono en pantalla táctil, tecla, nombre, qué hace]. j y arma, los del héroe que se lleva
function golpe(j, arma, tactil) {
  const sigue = tactil ? 'Mantenlo pulsado' : 'Pulsa seguido';
  if (j.flechas) return ['Disparar', `Una flecha de ${danoGolpe(j, 0)} de daño. ${sigue} para tirar tres: la tercera es la que más hace (${danoGolpe(j, 2)}). De cerca, también corta las flechas y devuelve los orbes que te lanzan`];
  return ['Atacar', `${arma === 'hojas' ? 'Una puñalada' : 'Un golpe'} de ${danoGolpe(j, 0)} de daño. ${sigue} para dar tres: el tercero es el que más hace (${danoGolpe(j, 2)}).${j.espalda > 1 ? ` Por la espalda, ×${n1(j.espalda)}.` : ''} También devuelve los orbes que te lanzan`];
}
export function botones(j, tactil) {
  const arma = j.arma, G = golpe(j, arma, tactil), A = AJUSTES;
  return {
    luchar: [
      [ICONO_ARMA[arma], 'Clic izq.', ...G],
      ['💨', 'Alt / Ctrl', 'Esquivar', `Un salto a un lado: durante un instante no te pueden dar. Si lo haces justo cuando te atacan, todos se ralentizan un momento y tu siguiente golpe hace ×${n1(j.multContra)}`],
      ['✦', 'Clic der.', 'Lanza Arcana', `Un proyectil de magia de ${danoLanza(j)} de daño que llega lejos. Sirve también para los cristales y mecanismos de las pruebas.${j.rebotes ? ` Al dar, salta a otros ${j.rebotes} enemigos.` : ''} Gasta aliento`],
      ['◎', 'Tab', 'Fijar objetivo', 'La cámara y tus ataques siguen a un enemigo. Otra vez, y lo sueltas'],
      ['✴', 'Q', 'Sobrecarga Rúnica', `Solo con la barra de esencia llena (se llena luchando). Un estallido de ${A.danoOnda} de daño a tu alrededor y, ${n1(A.duracionSobrecarga * (j.multSobrecargaDura || 1))} segundos, todo tu daño ×${String(A.multSobrecarga).replace(".", ",")}`],
      ['⚗', 'R', 'Vial de Éter', `Te cura ${Math.round(A.curaVial * (j.multCura || 1))} de vida. Llevas ${j.vialesMax}; se rellenan al descansar en una hoguera`]
    ],
    moverse: [
      ['Lado izquierdo', 'W A S D', 'Andar', 'Apoya el dedo y arrastra. Hasta el borde, corres (gasta aliento)', 'Muévete. Con Shift, corres (gasta aliento)'],
      ['Lado derecho', 'Ratón', 'Mirar', 'Arrastra para girar la cámara', 'Mueve el ratón para girar la cámara; la rueda la acerca o la aleja, y V cambia a primera persona'],
      ['⤒', 'Espacio', 'Saltar', 'Un salto'],
      ['✋', 'E', 'Usar', 'Hablar, abrir cofres, descansar en hogueras, cruzar puertas… Brilla cuando hay algo cerca'],
      ['🐴', 'H', 'Poni', 'Lo llama; a su lado, montas y desmontas']
    ],
    pantalla: [
      ['🗺', 'N', 'Mapa', 'Dónde estás y adónde ir. Tócalo para poner una marca'],
      ['Objetivo', 'J', 'Diario', 'Toca el texto de arriba: la historia y lo que toca hacer'],
      ['Barra roja', 'Barra roja', 'Vida', 'A cero, vuelves a la última hoguera'],
      ['Barra verde', 'Barra verde', 'Aliento', 'Lo gastan golpes, esquivas, carreras y habilidades. Vuelve solo si paras un momento'],
      ['Barra azul', 'Barra azul', 'Esencia', 'Se llena luchando. Llena, enciende la Sobrecarga ✴'],
      ['❖', '❖', 'Ecos', 'Lo que sueltan los enemigos. Con ellos mejoras al héroe en las hogueras'],
      ['🪙', '🪙', 'Monedas y piezas', 'Con ellas y una receta, Yago te forja armas en su fragua, junto a la puerta de la Ciudadela. Se ganan en los cotos de caza, donde los enemigos vuelven. Si encadenas varios seguidos, sueltan más monedas']
    ]
  };
}

// ---- HTML ----
const fila = tactil => ([ico, tecla, nombre, que, conTeclas]) => `<li><i${tactil && [...ico].length < 3 ? ' class="av-ic"' : ''}>${tactil ? ico : tecla}</i><span><b>${nombre}</b> ${!tactil && conTeclas ? conTeclas : que}</span></li>`;
export function htmlHabilidad(h, j, i, tactil) {
  return `<article class="av-hb" style="--c:${h.color}"><i>${h.icono}</i><div><h4>${h.nombre}${tactil ? '' : ` <kbd>${i + 1}</kbd>`}</h4><p>${h.texto}.</p><ul>${efectos(h, j).map(([a, t]) => `<li><em>${a}</em>${t}</li>`).join('')}</ul><p class="av-consejo">${CONSEJO[h.id]}</p></div></article>`;
}
// n: habilidades aprendidas; como: cómo se aprenden las demás (COMO_SE_APRENDE, origenes.js)
export function htmlAyuda({ j, tactil, n = 3, como = [] }) {
  const B = botones(j, tactil), f = fila(tactil), H = habilidadesDe(j.arma);
  const lista = (t, l) => `<h4 class="av-sec-t">${t}</h4><ul class="av-botones">${l.map(f).join('')}</ul>`;
  const luchar = lista('Luchar', B.luchar), habs = `<h4 class="av-sec-t">Tus habilidades</h4>${H.map((h, i) => (i < n ? htmlHabilidad(h, j, i, tactil) : `<article class="av-hb av-cerrada" style="--c:#777"><i>🔒</i><div><h4>${['Primera', 'Segunda', 'Tercera'][i]} habilidad</h4><p>${como[i]}.</p></div></article>`)).join('')}`;
  return `<div class="av-ayuda">${n ? habs + luchar : luchar + habs}${lista('Moverse', B.moverse)}${lista('En la pantalla', B.pantalla)}</div>`;
}
// Lo justo para empezar
export function htmlBasico(j, tactil) {
  const B = botones(j, tactil), f = fila(tactil), l = [B.moverse[0], B.moverse[1], B.luchar[0], B.luchar[1], B.moverse[3], B.luchar[5]];
  return `<div class="av-ayuda"><ul class="av-botones">${l.map(f).join('')}</ul><p class="av-consejo">${tactil ? 'Toca ❔, arriba a la derecha,' : 'Pulsa ❔, arriba a la derecha, o la tecla K'} cuando quieras saber qué hace cualquier otro botón.</p></div>`;
}
