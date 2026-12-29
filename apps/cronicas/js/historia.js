// La historia, paso a paso: diez capítulos en orden que enlazan los encargos de los vecinos con los tres Sellos, el
// entrenamiento de los gremios y el Guardián. Entre prueba y prueba hay un capítulo de `entreno`, que da el grado de armadura que pide la
// siguiente (nivel.js). Se puede saltar (partida.entreno: { C: 'va' | 'salta' }), y entonces lo que viene es mucho más duro. Lógica pura (sin Three.js ni DOM), probada en test/historia.test.js.
// Nada de esto se guarda: el capítulo y el paso se deducen de la partida, así que las partidas antiguas siguen valiendo
// (un capítulo cuyo Sello ya brilla cuenta como hecho, y sus encargos quedan como opcionales).
import { ENCARGOS, corto } from './encargos.js';
import { objetivoDoce } from './doce.js';
import { diarioFavores } from './favores.js';
import { diarioCripta, puertaAlta, LAMPARAS } from './cripta.js';
import { JEFES, pruebaHecha } from './jefes.js';
import { RUNAS, FRASCOS_MAX, nivelRuna } from './comercio.js';
import { habilidadesDe } from './habilidades.js';
import { armaDe, GRADOS } from './armaduras.js';
import { capituloPrologo, ORIGENES } from './origenes.js';
import { nivelHeroe } from './nivel.js';
import { estadoNieve, PASOS as NIEVE } from './nieve.js';
import { estadoDesierto, PASOS as DESIERTO } from './desierto.js';
import { estadoVolcan, PASOS as VOLCAN } from './volcan.js';
import { estadoCorro, PASOS as CORRO } from './corro.js';
import { armaDeGrado, resumenArsenal } from './arsenal.js';
import { GREMIOS, SECRETOS, hechos, jefesVencidos, secretos, deGremio, cruzada, conGremio, puertaAbierta } from './gremios.js';

const cobrado = (p, k) => p.encargos[k].estado === 'cobrado';
const sellos = p => ['bosque', 'cascada', 'bastion'].filter(s => p.sellos[s]).length;

// Los tres pasos de un encargo: que te lo pidan, hacerlo y volver a contarlo.
// destino: { tipo, id }: lo convierte en un sitio aventura.js (_destino)
const encargo = (k, pedir) => {
  const d = ENCARGOS[k], quien = corto(d.vecino);
  return [
    { texto: () => pedir, destino: { tipo: 'vecino', id: d.vecino }, hecho: p => p.encargos[k].estado !== 'disponible' },
    { texto: p => d.hacer + (d.total > 1 ? ` (${p.encargos[k].n}/${d.total})` : ''), destino: { tipo: 'encargo', id: k }, hecho: p => cobrado(p, k) || p.encargos[k].n >= d.total },
    { texto: () => `Vuelve con ${quien}: ${d.premio ? 'te dará ' + d.premio.nombre : 'tiene algo más que pedirte'}`, destino: { tipo: 'vecino', id: d.vecino }, hecho: p => cobrado(p, k) }
  ];
};
// La prueba de un Sello y, donde lo hay (jefes.js), el jefe que despierta: al vencerlo brilla el Sello
const sello = (s, texto) => [
  { texto, destino: { tipo: 'sello', id: s }, hecho: p => !!p.sellos[s] || pruebaHecha(p, s) },
  ...(JEFES[s] ? [{ texto: () => JEFES[s].texto, destino: { tipo: 'guardian', id: s }, hecho: p => !!p.sellos[s] }] : [])
];

// Lo que pasa en el valle se ve desde el reino como un solo sitio: su puerta. previo: solo sale si falta (quien no pasó por el capítulo II)
const valle = (texto, hecho, previo) => ({ texto: typeof texto === 'function' ? texto : () => texto, destino: { tipo: 'puerta', id: 'gremios' }, hecho, previo });
const PREVIOS = [
  valle('Cruza la puerta de piedra, junto a la muralla: lleva al Valle de los Gremios', cruzada, true),
  valle('Alístate en un gremio del valle', deGremio, true),
  valle('Cumple el primer contrato de tu gremio', p => tope(p) >= 1, true)
];
const tope = p => Math.max(...Object.keys(GREMIOS).map(c => hechos(p, c)));
const grado = (p, g) => nivelHeroe(p) > GRADOS.indexOf(g);
const salta = (p, g) => !!p.entreno && p.entreno[g] === 'salta';
// Antes de cada armadura, un arma a su altura (arsenal.js): con la armadura puesta ya no se pide
const arma = g => valle(`Consigue un arma de grado ${g}: fórjala con trofeos en el valle, a piezas con Yago, o quítasela a un coloso`, p => armaDeGrado(p, g) || grado(p, g));
const forja = g => valle(`Forja el grado ${g} con quien arma a tu gremio`, p => grado(p, g));

export const CAPITULOS = [
  {
    num: 'I', nombre: 'El pan del valle', sello: 'bosque', encargos: ['curro'],
    intro: 'La grieta de la cumbre ha dejado al valle sin caravanas y sin pan. Los tótems del bosque duermen, y el alcalde guarda la runa que los despierta.',
    pasos: [
      ...encargo('curro', 'Busca a Curro, el alcalde, junto a la puerta de la Ciudadela'),
      { texto: () => 'Gasta tus ecos en la Forja rúnica de una hoguera', destino: { tipo: 'forja' }, hecho: p => Object.values(p.mejoras).some(n => n > 0) },
      ...sello('bosque', () => 'Gira los tótems del bosque: el haz debe pasar por los tres y llegar al santuario')
    ]
  },
  {
    num: 'II', nombre: 'La puerta de piedra', encargos: [], gremios: true, listo: conGremio, // en el valle, la guía detalla el gremio del héroe (gremios.js, pasoValle)
    intro: 'El primer Sello ha encendido la puerta de piedra que hay junto a la Ciudadela. Al otro lado está el valle de los gremios, donde se armó a los Doce Guardianes. Quien quiera despertar los otros dos Sellos necesita algo mejor que ropa de viaje.',
    pasos: [
      { texto: () => 'Pregunta a Curro, el alcalde, por la puerta de piedra', destino: { tipo: 'vecino', id: 'curro' }, hecho: p => !!p.puertaPedida || cruzada(p) },
      { texto: () => 'Cruza la puerta de piedra, junto a la muralla: lleva al Valle de los Gremios', destino: { tipo: 'puerta', id: 'gremios' }, hecho: cruzada },
      { texto: () => 'Alístate en un gremio del valle: te darán tu primera armadura', destino: { tipo: 'puerta', id: 'gremios' }, hecho: deGremio },
      { texto: () => 'Gánate la armadura: cumple el primer contrato de tu gremio', destino: { tipo: 'puerta', id: 'gremios' }, hecho: conGremio }
    ]
  },
  {
    num: 'III', pide: 1, nombre: 'La canción del agua', sello: 'cascada', encargos: ['rosario', 'ovejas'],
    intro: 'Con la armadura de un gremio ya se puede ir más lejos. La cascada sigue muda: solo la familia de la molinera conoce la canción que la despierta.',
    pasos: [
      ...encargo('rosario', 'Habla con Rosario, la molinera'),
      ...encargo('ovejas', 'Rosario necesita otra cosa: habla con ella'),
      ...sello('cascada', p => (p.resonancia.activo ? `Dispara a los cristales en orden (${p.resonancia.progreso}/3) · ${Math.ceil(p.resonancia.tiempo)} s` : 'Toca el pedestal del lago y repite la melodía con la Lanza Arcana'))
    ]
  },
  {
    num: 'IV', nombre: 'El invierno de los Doce', encargos: [], gremios: true, entreno: 'C',
    listo: p => p.encargos.ermitano.estado !== 'disponible' || !!p.sellos.bastion,
    intro: 'La cascada canta otra vez, y el lago casi puede contigo. Lo que guarda el tercer Sello es peor. Los gremios aún tienen algo que enseñarte: el invierno que hizo a los Doce.',
    pasos: [...PREVIOS,
      valle('Vuelve al Valle de los Gremios: quien dirige el tuyo te espera', p => estadoNieve(p) !== 'pedir' && estadoNieve(p) !== 'cerrado'),
      ...NIEVE.map((x, i) => valle(p => (i ? '' : 'Cruza la puerta blanca del valle, sube a Sierra Callada y habla con Sabina') || x.texto(p.nieve), p => x.hecho(p.nieve))),
      arma('C'), forja('C')
    ]
  },
  {
    num: 'V', pide: 2, nombre: 'El fuego del juramento', sello: 'bastion', encargos: ['ermitano'],
    intro: 'Queda un Sello, el que Vharek juró guardar. Sus braseros no prenden con fuego corriente, y el último Guardián vivo sabe por qué.',
    pasos: [
      ...encargo('ermitano', 'Visita al Ermitaño, junto al Desfiladero de las Agujas'),
      ...sello('bastion', p => `Enciende los Braseros del Juramento (${p.braseros.encendidos.filter(Boolean).length}/3)`)
    ]
  },
  {
    num: 'VI', nombre: 'Los que no volvieron', encargos: [], gremios: true, entreno: 'B',
    listo: p => p.cripta.pedida || p.cripta.visitada || p.cripta.jefe || !!p.jefeDerrotado,
    intro: 'Tres Sellos encendidos, y bajo el Bastión se ha abierto la Cripta de los Doce. Nadie baja ahí con cualquier cosa. Cada gremio perdió a los suyos: unos siguen en el valle, sin saber que la guerra ha terminado; otros se quedaron en las arenas de Nahir.',
    pasos: [...PREVIOS,
      valle('Vuelve al Valle de los Gremios: hay un trabajo que hasta hoy no te habrían dado', p => tope(p) >= 2 || Object.keys(GREMIOS).some(c => hechos(p, c) === 1 && p.gremios[c].activo)),
      valle('Cumple el segundo contrato de tu gremio: da descanso a quien no volvió', p => tope(p) >= 2),
      valle('Habla otra vez con quien dirige tu gremio: queda la lección de los cuarenta', p => !['pedir', 'cerrado'].includes(estadoDesierto(p))),
      ...DESIERTO.map((x, i) => valle(p => (i ? '' : 'Cruza la puerta dorada del valle, a las Arenas de Nahir, y habla con Zulema') || x.texto(p.desierto), p => x.hecho(p.desierto))),
      arma('B'), forja('B')
    ]
  },
  {
    num: 'VII', pide: 3, nombre: 'El último velador', encargos: [], cripta: true, aparte: true, // aparte: si la historia acabó sin él, espera en el diario
    intro: 'Los tres Sellos brillan. Con Gromak ha caído también el velo de la Cripta de los Doce, y el Ermitaño sabe quién sigue de guardia ahí abajo.',
    pasos: [ // el Arco ya está abierto: quien suba antes a la cumbre no se queda atascado, y esto lo espera en el diario
      { texto: () => 'Habla con el Ermitaño: sabe qué hay bajo el Bastión', destino: { tipo: 'vecino', id: 'ermitano' }, hecho: p => p.cripta.pedida || p.cripta.visitada || p.cripta.jefe || !!p.jefeDerrotado },
      { texto: () => 'Baja a la Cripta de los Doce, junto a las ruinas del Bastión', destino: { tipo: 'cripta' }, hecho: p => p.cripta.visitada || p.cripta.jefe },
      { texto: p => `Enciende las lámparas votivas de la Cripta (${p.cripta.lamparas.length}/${LAMPARAS.length})`, destino: { tipo: 'cripta' }, hecho: p => puertaAlta(p.cripta) },
      { texto: () => 'Da descanso a Orvan, el Velador, en la catedral de la Cripta', destino: { tipo: 'cripta' }, hecho: p => p.cripta.jefe },
      { texto: () => 'Cuéntale al Ermitaño que Orvan ya descansa', destino: { tipo: 'vecino', id: 'ermitano' }, hecho: p => p.cripta.contada }
    ]
  },
  {
    num: 'VIII', nombre: 'Lo que callan los gremios', encargos: [], aparte: true, gremios: true, entreno: 'A', marca: true, // sin la marca de un gremio no se sube: solo se puede saltar la forja
    intro: 'Orvan descansa. Al último Guardián lo cierra una cúpula, y esa cúpula, su coraza y su mirada las hicieron los gremios. Te dieron una armadura, pero eso no te lo contaron. Hay que volver al valle, vencer lo que enterraron y ganarse la marca que abre la cúpula. Y donde forjaron la coraza, alguien sigue dando martillazos.',
    pasos: [...PREVIOS,
      valle(p => `Vuelve al valle: cumple los tres contratos de un gremio y vence a su señor (${tope(p)}/3)`, p => jefesVencidos(p) >= 1),
      valle('Habla otra vez con quien dirige tu gremio: queda la lección del fuego', p => !['pedir', 'cerrado'].includes(estadoVolcan(p)) || grado(p, 'A')),
      ...VOLCAN.map((x, i) => valle(p => (i ? '' : 'Cruza la puerta roja del valle, a la Fragua Honda, y habla con Candela') || x.texto(p.volcan), p => x.hecho(p.volcan) || grado(p, 'A'))),
      arma('A'), forja('A')
    ]
  },
  {
    num: 'IX', nombre: 'Los doce votos', encargos: [], gremios: true, entreno: 'SR', tras: 'A', listo: p => !!p.jefeDerrotado, // quien no quiso el grado A tampoco oye hablar del SR
    intro: 'La marca abre la cúpula, y ya podrías subir. Vharek también pudo, y subió sin preguntar a nadie. Los Doce tenían una costumbre: antes de mandar a alguien a la cumbre se sentaban en corro y votaban. El Corro sigue en pie, y el Ermitaño ha subido a esperarte.',
    pasos: [
      valle('Vuelve al valle: a quien dirige tu gremio le queda una última cosa que decirte', p => !['pedir', 'cerrado'].includes(estadoCorro(p)) || grado(p, 'SR')),
      ...CORRO.map((x, i) => valle(p => (i ? '' : 'Cruza la puerta violeta del valle, al Corro de los Doce. ') + x.texto(p.corro), p => x.hecho(p.corro) || grado(p, 'SR'))),
      forja('SR')
    ]
  },
  {
    num: 'X', pide: 5, nombre: 'El Umbral Roto', encargos: [],
    intro: 'Con la marca de un gremio, la cúpula de la cumbre se abre. Arriba espera el Guardián Colosal: darle descanso es cerrar la grieta.',
    pasos: [
      { texto: () => 'Cruza el Arco de los Titanes y sube a la cumbre', destino: { tipo: 'cumbre' }, hecho: p => !!p.jefeDerrotado || sellos(p) === 3 && p.regiones.includes('cumbre') },
      { texto: () => 'Derrota al Guardián Colosal del Umbral', destino: { tipo: 'jefe' }, hecho: p => !!p.jefeDerrotado }
    ]
  }
];

// Lo que se dice al tocar una prueba que aún duerme
export const DORMIDO = {
  bosque: 'Los tótems duermen. Curro, el alcalde, guarda la runa que los despierta',
  cascada: 'El pedestal está mudo. Rosario, la molinera, conoce su canción',
  bastion: 'El brasero no prende con fuego corriente. El Ermitaño sabe cuál le hace falta',
  puerta: 'La puerta de piedra está apagada. Solo la luz de un Sello puede encenderla',
  cumbre: 'La cúpula solo se abre con la marca de un gremio. Ve al valle, por la puerta de piedra'
};

// ¿Deja pasar la cúpula de la cumbre? Con los tres Sellos y la marca de un gremio
export const cimaAbierta = p => !!p.jefeDerrotado || (sellos(p) === 3 && jefesVencidos(p) >= 1);

const sinAntes = (p, c) => !!c.tras && !grado(p, c.tras) && salta(p, c.tras); // no se llega a ofrecer: se saltó el grado anterior
const capHecho = (p, c) => sinAntes(p, c) || (c.entreno ? (!c.marca || jefesVencidos(p) >= 1) && (grado(p, c.entreno) || salta(p, c.entreno)) || !!(c.listo && !(p.entreno && p.entreno[c.entreno]) && c.listo(p)) || (c.marca && !!p.jefeDerrotado && jefesVencidos(p) >= 1) : c.listo ? c.listo(p) : c.sello ? !!p.sellos[c.sello] : c.pasos.every(x => x.hecho(p)));

// ¿Toca elegir entre entrenar y seguir con lo puesto? Devuelve el grado del capítulo en curso, si aún no se ha contestado
export function hayQueDecidir(p) {
  const a = !p.libre && pasoActual(p), g = a && a.cap.entreno;
  return g && !(p.entreno && p.entreno[g]) && (!a.cap.marca || jefesVencidos(p) >= 1) ? g : null;
}
export function decidir(p, g, que) { p.entreno = { ...p.entreno, [g]: que === 'salta' ? 'salta' : 'va' }; }
// Aceptar lo siguiente sin haber entrenado también es una respuesta
export function seguirSinEntrenar(p) { const a = pasoActual(p); if (a && a.cap.entreno && !a.cap.marca && nivelHeroe(p) <= GRADOS.indexOf(a.cap.entreno)) decidir(p, a.cap.entreno, 'salta'); }
// El entrenamiento que se dejó pasar y aún se puede retomar: { grado, cap } o null
export const saltado = p => { const c = CAPITULOS.find(q => q.entreno && salta(p, q.entreno) && !grado(p, q.entreno)); return c && !p.jefeDerrotado ? { grado: c.entreno, cap: c } : null; };

// ¿Se puede ya resolver la prueba de este Sello? Cuando sus encargos están cobrados
export function selloAbierto(p, s) {
  if (p.sellos[s] || (s === 'bastion' && p.braseros.encendidos.some(Boolean))) return true; // braseros ya empezados en una partida antigua
  return CAPITULOS.find(c => c.sello === s).encargos.every(k => cobrado(p, k));
}

const prologo = p => capituloPrologo(p, habilidadesDe(armaDe(p, p.heroe))[0].nombre);
export const rotulo = cap => (cap.prologo ? cap.num : 'Capítulo ' + cap.num);

// Dónde va la historia: { cap, n (índice del capítulo; -1 en el prólogo del héroe), paso }, o null si ya ha terminado
export function pasoActual(p) {
  if (p.jefeDerrotado) return null;
  if (p.prologo) { const cap = prologo(p); return { cap, n: -1, paso: cap.pasos.find(x => !x.hecho(p)) }; }
  const n = CAPITULOS.findIndex(c => !capHecho(p, c)), cap = CAPITULOS[n];
  return { cap, n, paso: cap.pasos.find(x => !x.hecho(p)) };
}

// Encargos en marcha que no son el paso actual (los de capítulos ya hechos en una partida antigua)
export function encargosAparte(p) {
  const a = pasoActual(p), suyos = a ? a.cap.encargos : [];
  return Object.keys(ENCARGOS).filter(k => p.encargos[k].estado === 'activo' && !suyos.includes(k));
}

// Lo que espera después de un capítulo de entrenamiento: el siguiente que pide un grado
export const trasEntreno = cap => CAPITULOS.slice(CAPITULOS.indexOf(cap) + 1).find(c => c.pide);
const ULTIMO = `${CAPITULOS[CAPITULOS.length - 1].num} · ${CAPITULOS[CAPITULOS.length - 1].nombre}`;
// Texto para el HUD: { capitulo, texto }
export function objetivo(p, fase) {
  if (fase === 'jefe2') return { capitulo: ULTIMO, texto: 'Destruye los Cristales de Enlace para romper el escudo' };
  if (fase === 'jefe') return { capitulo: ULTIMO, texto: 'Derrota al Guardián Colosal del Umbral' };
  const a = pasoActual(p);
  if (!a) return objetivoDoce(p);
  return { capitulo: `${a.cap.num} · ${a.cap.nombre}`, texto: a.paso.texto(p) };
}

// Páginas del diario: [{ num, nombre, estado: 'hecho' | 'actual' | 'oculto', intro, pasos: [{ texto, hecho, actual }] }]
// De lo que está por venir solo se ve que existe; del capítulo en curso, hasta el paso actual.
export function diario(p) {
  const a = pasoActual(p), pr = ORIGENES[p.heroe] && !p.libre && prologo(p), tp = p.prologo ? p.prologo.paso : 99;
  const antes = pr ? [{ num: pr.num, nombre: pr.nombre, prologo: true, estado: p.prologo ? 'actual' : 'hecho', intro: pr.intro, pasos: pr.pasos.slice(0, tp + 1).map((x, k) => ({ texto: x.texto(p), hecho: x.hecho(p), actual: k === tp })) }] : [];
  return antes.concat(CAPITULOS.map((c, i) => {
    const estado = capHecho(p, c) ? 'hecho' : (a ? i === a.n : c.aparte) ? 'actual' : 'oculto'; // sin historia pendiente, lo que se dejó atrás
    const salto = estado === 'hecho' && c.entreno && (salta(p, c.entreno) || sinAntes(p, c)) && !grado(p, c.entreno), que = { num: c.num, gremios: !!c.gremios, cripta: !!c.cripta, estado };
    if (estado === 'oculto') return { ...que, nombre: '¿?', intro: '', pasos: [] };
    if (salto) return { ...que, nombre: c.nombre, intro: '', pasos: [], saltado: true };
    const tope = estado === 'actual' ? c.pasos.findIndex(x => !x.hecho(p)) : c.pasos.length;
    return { ...que, nombre: c.nombre, intro: c.intro, pasos: c.pasos.slice(0, tope + 1).map((x, k) => ({ texto: x.texto(p), hecho: x.hecho(p), actual: k === tope, previo: x.previo })).filter(x => !(x.previo && x.hecho)).map(({ previo, ...x }) => x) };
  }));
}

// Lo que queda fuera de la historia: [{ icono, texto, hecho }]
export function opcionales(p, totalCampeones = 0) {
  const cripta = !diario(p).some(c => c.cripta && c.estado === 'actual') && diarioCripta(p), n = sellos(p), runas = Object.keys(RUNAS).filter(k => nivelRuna(p, k)).length, contratos = Object.keys(GREMIOS).reduce((s, c) => s + hechos(p, c), 0);
  return [
    ...diarioFavores(p),
    ...(cripta ? [cripta] : []),
    ...(n >= 1 ? [{ icono: '🏺', texto: `Frascos del puesto de Samir, en la plaza: +1 vial cada uno (${p.frascos}/${FRASCOS_MAX})`, hecho: p.frascos >= FRASCOS_MAX }] : []),
    ...(n >= 2 ? [{ icono: '⚒️', texto: `Runas grabadas por Bruno, el herrero, con los trofeos de los campeones (${runas}/${Object.keys(RUNAS).length})`, hecho: runas >= Object.keys(RUNAS).length }] : []),
    ...(puertaAbierta(p) ? [{ icono: '⛩', texto: `Valle de los Gremios, por la puerta de piedra: armaduras por grado, contratos (${contratos}/9)${p.jefeDerrotado || !p.cripta.jefe ? '' : ` y secretos del Guardián Colosal (${secretos(p).length}/${Object.keys(SECRETOS).length})`}`, hecho: contratos >= 9 }] : []),
    ...(['volver', 'ir'].includes(estadoNieve(p)) && !(pasoActual(p) || { cap: {} }).cap.entreno ? [{ icono: '❄️', texto: `Sierra Callada, por la puerta blanca del valle: el invierno de los Doce (almenaras ${p.nieve.almenaras.length}/3)`, hecho: false }] : []),
    ...(['volver', 'ir'].includes(estadoDesierto(p)) && !(pasoActual(p) || { cap: {} }).cap.entreno ? [{ icono: '⌛', texto: `Arenas de Nahir, por la puerta dorada del valle: los cuarenta (relojes ${p.desierto.relojes.length}/3)`, hecho: false }] : []),
    ...(['volver', 'ir'].includes(estadoVolcan(p)) && !(pasoActual(p) || { cap: {} }).cap.entreno ? [{ icono: '🔥', texto: `Fragua Honda, por la puerta roja del valle: lo que no dejó de arder (fraguas ${p.volcan.fraguas.length}/3)`, hecho: false }] : []),
    ...(['volver', 'ir'].includes(estadoCorro(p)) && !(pasoActual(p) || { cap: {} }).cap.entreno ? [{ icono: '✦', texto: `Corro de los Doce, por la puerta violeta del valle: los doce votos (rondas ${p.corro.rondas.length}/3)`, hecho: false }] : []),
    ...(cruzada(p) ? [{ icono: '🗿', texto: `Los cuatro Ensayos: colosos dormidos en el valle, la nieve, la arena y el fuego, cada uno con un arma clavada en el lomo (${resumenArsenal(p).colosos}/4)`, hecho: resumenArsenal(p).colosos >= 4 }] : []),
    ...(cruzada(p) ? [{ icono: '⚔️', texto: `Armas forjadas (${resumenArsenal(p).tiene}/${resumenArsenal(p).total})`, hecho: resumenArsenal(p).tiene >= resumenArsenal(p).total }] : []),
    { icono: '🌀', texto: 'Antorchas del Viento, en el Desfiladero de las Agujas: abren un cofre con +1 vial', hecho: p.agujas.resuelto && p.cofres.includes('cofre_agujas') },
    { icono: '◈', texto: `Cofres con reliquias (${p.cofres.length}/4)`, hecho: p.cofres.length >= 4 },
    { icono: '☠', texto: `Campeones derrotados (${p.campeones.length}/${totalCampeones})`, hecho: p.campeones.length >= totalCampeones }
  ];
}
