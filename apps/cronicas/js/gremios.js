// Los tres gremios del Valle: quién los dirige y sus contratos. Lógica pura, probada en test/gremios.test.js.
// En la partida: gremios = { pesada: { hechos: 0–3, activo: bool, n } }. Los contratos se cumplen por orden.
// Contrato nuevo: una entrada más en `contratos`. pide: { tipo, n }: cuántos de ese enemigo del bestiario.
// En la historia (capítulos II y VI): los gremios armaron a los Doce y, por encargo de Osric, al Guardián Colosal. Quien cumple los tres
// contratos de uno se lleva su marca (abre la cúpula de la cumbre: historia.js) y su secreto (SECRETOS).
import { CLASES, alistar, ganarMaterial, claseDe } from './armaduras.js';

export const GREMIOS = {
  pesada: { aldea: 'penahierro', nombre: 'Peñahierro', maestro: { id: 'brunilda', nombre: 'Brunilda, maestra del Yunque', corto: 'Brunilda' }, armero: { id: 'tello', nombre: 'Tello, el armero', corto: 'Tello' },
    saluda: 'Así que has despertado un Sello. Aquí se forjaron las corazas de los Doce, y aquí el hierro se gana. La mina se cerró con gente dentro. Desde que hay grieta, algunos han vuelto a subir. Mal.',
    alista: 'Ponte esto: es de grado D, pero aguanta. Lo que venga después lo forjamos con lo que saques de la mina.',
    contratos: [
      { nombre: 'Los que siguen picando', pide: { tipo: 'gruben', n: 4 }, sitio: 'mina', ecos: 120, piezas: 5, texto: 'Hay mineros sepultados picando junto a la bocamina. Dales descanso a cuatro.', fin: 'Ya no se oyen los picos. Gracias. Tello puede darte algo mejor que esa chapa.' },
      { nombre: 'El caballero sin guerra', pide: { tipo: 'aldric', n: 1 }, sitio: 'paso', ecos: 200, piezas: 7, texto: 'Aldric peleó junto a los Doce y volvió para guardar el paso de la montaña. No sabe que ha muerto. Tiene que caer él: a los demás no los deja pasar.', fin: 'Aldric fue maestro de este gremio, y el único que volvió de aquella guerra. Ahora descansa como tal.' },
      { nombre: 'El corazón de la montaña', pide: { tipo: 'magmor', n: 1 }, sitio: 'crater', ecos: 350, piezas: 12, texto: 'Lo que hundió la mina se llama Magmor. Con su fuego se forjó la coraza del Guardián Colosal, y la grieta lo ha despertado en el cráter. Cuando ruja, busca los círculos del suelo y sal de ellos.', fin: 'La montaña respira tranquila por primera vez en años. Llevas el grado A bien ganado.' }
    ] },
  ligera: { aldea: 'hondarama', nombre: 'Hondarama', maestro: { id: 'leandra', nombre: 'Leandra, ojo del Halcón', corto: 'Leandra' }, armero: { id: 'nuno', nombre: 'Nuño, el curtidor', corto: 'Nuño' },
    saluda: 'Has despertado un Sello, y has hecho ruido desde el cruce. Los Doce también lo hacían, el primer día: aquí aprendieron a cazar. Pero la grieta llegó al bosque, y ya no es el que era.',
    alista: 'Cuero de grado D. No para los golpes: te enseña a no estar donde caen. Tráeme más y Nuño lo mejora.',
    contratos: [
      { nombre: 'Colmillos en la espesura', pide: { tipo: 'velkara', n: 4 }, sitio: 'espesura', ecos: 120, piezas: 5, texto: 'Las velkaras cazan en pareja y se tiran encima. Vigila el círculo rojo: ahí es donde caen. Con cuatro bastará.', fin: 'Limpio y rápido. Pasa por casa de Nuño, que tiene cuero nuevo.' },
      { nombre: 'El que aúlla de pie', pide: { tipo: 'hrodulf', n: 1 }, sitio: 'claro', ecos: 200, piezas: 7, texto: 'Hrodulf era de los nuestros antes de la mordedura. Ronda el claro de las piedras. No le des la espalda.', fin: 'Era mi hermano. Mejor tú que yo. Gracias.' },
      { nombre: 'El laberinto que anda', pide: { tipo: 'asteron', n: 1 }, sitio: 'laberinto', ecos: 350, piezas: 12, texto: 'En su laberinto se entrenaban los Doce. Ahora Asterón se ha hecho una plaza en mitad del bosque y no distingue a un aprendiz de una presa. Embiste recto y no sabe parar: que lo pare una piedra, y entonces pega.', fin: 'Todos los caminos vuelven a llevar a alguna parte. El grado A es tuyo.' }
    ] },
  mago: { aldea: 'torrevela', nombre: 'Torrevela', maestro: { id: 'isaura', nombre: 'Isaura, guarda del Velo', corto: 'Isaura' }, armero: { id: 'fermin', nombre: 'Fermín, el tejedor', corto: 'Fermín' },
    saluda: 'He sentido encenderse uno: aquí se tejieron los tres Sellos. Desde que hay grieta, el lago refleja un cielo que no es el nuestro y nadie duerme. Siéntate si quieres; yo ya no puedo.',
    alista: 'Una túnica de grado D. El hilo lleva éter: notarás que la Lanza pesa menos. Fermín teje mejores si le traes con qué.',
    contratos: [
      { nombre: 'Escarcha en agosto', pide: { tipo: 'nivareth', n: 3 }, sitio: 'orilla', ecos: 120, piezas: 5, texto: 'Las nivareth hielan la orilla. Guardan las distancias, así que acércate tú; y si te apuntan al suelo, sal de ahí. Tres.', fin: 'El agua vuelve a sonar. Fermín ya tiene hilo en el telar.' },
      { nombre: 'Quien enseñó a los muertos', pide: { tipo: 'morgath', n: 1 }, sitio: 'cementerio', ecos: 200, piezas: 7, texto: 'Morgath daba clase aquí. Ahora da clase en el cementerio viejo. Sus orbes se devuelven con un buen tajo.', fin: 'He borrado su nombre de la puerta. Me ha costado más de lo que creía.' },
      { nombre: 'El rey que no se fue', pide: { tipo: 'osric', n: 1 }, sitio: 'salon', ecos: 350, piezas: 12, texto: 'Osric mandó hacer un Guardián que no durmiera nunca. Ahora es él quien no duerme, y reina en las ruinas del salón. Mientras le quede un súbdito en pie, no hay nada que le toque: empieza por ellos.', fin: 'Esta noche dormiremos. El grado A, y mi respeto.' }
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
  sellos: ['', '¡Mírate! La última vez que vi una armadura de gremio, yo llevaba pantalón corto. Ahora sí: Rosario, la del molino, conoce la canción que despierta la cascada.', 'Dos Sellos, y las armaduras de los gremios otra vez en la plaza. El Ermitaño sabe del tercero: está junto al Desfiladero de las Agujas.', 'Los tres Sellos… Ahora escucha al Ermitaño. De Guardianes sabe él más que yo.']
};
export const dichoPuerta = p => { const e = estadoPuerta(p); return e === 'cerrado' ? '' : e === 'hecho' ? DICHOS_PUERTA.sellos[Object.values(p.sellos).filter(Boolean).length] : DICHOS_PUERTA[e]; };

export const contratoDe = (p, c) => GREMIOS[c].contratos[hechos(p, c)] || null;
export const cumplido = (p, c) => { const k = contratoDe(p, c), d = dato(p, c); return !!(k && d.activo && d.n >= k.pide.n); };

// Hablar con quien dirige el gremio: qué pasa y qué dice. Devuelve { que: 'alista'|'contrato'|'espera'|'cobra'|'fin', texto, premio? }
export function hablarMaestro(p, c) {
  const G = GREMIOS[c], d = p.gremios[c];
  if (alistar(p, c)) { const k = contratoDe(p, c); d.activo = true; d.n = 0; return { que: 'alista', texto: `${G.saluda} ${G.alista}`, contrato: k }; }
  const k = contratoDe(p, c);
  if (!k) return { que: 'fin', texto: jefesVencidos(p) >= 3 ? (p.jefeDerrotado ? '' : 'Ve a la cumbre: ya sabes del Guardián Colosal todo lo que sabíamos los tres gremios. ') + 'Los tres señores han caído. Si quieres el grado SR, el armero te espera.' : 'Aquí ya no queda nada que mandarte. ' + (p.jefeDerrotado ? '' : 'La marca abre la cumbre cuando quieras, aunque los otros gremios también saben algo del Guardián Colosal. ') + 'Del grado SR se habla cuando caigan los tres.' };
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
// Lo que hay que hacer ahora en el valle (para la guía): el gremio del héroe manda; luego, los demás
export function pasoValle(p, heroe) {
  const mia = claseDe(heroe), orden = [mia, ...Object.keys(GREMIOS).filter(c => c !== mia)];
  const c = orden.find(q => dato(p, q).activo) || orden.find(q => contratoDe(p, q)) || null;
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
