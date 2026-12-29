// El arsenal: armas por grado (D → SR), que se forjan con trofeos de los monstruos o se le arrancan a un coloso (colosos.js). Lógica
// pura (sin Three.js ni DOM), probada en test/arsenal.test.js. Se consiguen familias («las armas del Lobo»): cada héroe lleva de ella
// la pieza que sabe manejar (espada, mandoble, hojas, bastón o arco; la espada, con su escudo). El grado de la armadura es aparte.
// En la partida: arsenal = { trofeos: { huesos… }, tiene: [familias], lleva: { heroe: familia, o '' la de su ropa }, colosos: [vencidos] }
// Familia nueva: se hornea con herramientas/armas/ (modelos/armas/<id>-<tipo>.glb y su foto) y se añade a FAMILIAS.
import { GRADOS, CLASES, nivelGrado, armaDe } from './armaduras.js';

export const TROFEOS = {
  huesos: { nombre: 'Huesos viejos', icono: '🦴', de: 'esqueletos, mineros sepultados y soldados del cementerio', caza: 'g_huesos' },
  colmillos: { nombre: 'Colmillos', icono: '🐾', de: 'lobos y fieras, de la Espesura o de la nieve', caza: 'g_colmillos' },
  umbral: { nombre: 'Esquirlas del Umbral', icono: '🔺', de: 'orcos del reino y brujas del lago', caza: 'g_umbral' },
  escarcha: { nombre: 'Escarcha viva', icono: '❄️', de: 'lo que ronda Sierra Callada', caza: 'nieve' },
  arena: { nombre: 'Vidrio de arena', icono: '⌛', de: 'los guardianes de Nahir', caza: 'desierto' },
  ascua: { nombre: 'Ascuas', icono: '🔥', de: 'lo que arde en la Fragua Honda', caza: 'volcan' }
};
// Quién suelta qué: tipo de enemigo (o el modelo que lleva, en el reino) → [trofeo, cuántos]
export const SUELTA = {
  esqueleto: ['huesos', 1], esqueletoArquero: ['huesos', 1], orco: ['umbral', 1], orcoArquero: ['umbral', 1], chaman: ['umbral', 2], bestia: ['colmillos', 2],
  centinela: ['huesos', 1], arquero: ['huesos', 1], acolito: ['umbral', 1], lobo: ['colmillos', 1], jabali: ['colmillos', 2], oso: ['colmillos', 4], ciervo: ['colmillos', 3], dragon: ['ascua', 8],
  raigon: ['colmillos', 5], ondina: ['escarcha', 5], gromak: ['umbral', 8], velador: ['huesos', 8],
  gruben: ['huesos', 1], sorrel: ['huesos', 1], aldric: ['huesos', 4], morgath: ['huesos', 4], osric: ['huesos', 8],
  cerbax: ['colmillos', 1], velkara: ['colmillos', 1], hrodulf: ['colmillos', 4], asteron: ['colmillos', 8],
  dionae: ['colmillos', 1], sthenos: ['colmillos', 1], strigor: ['colmillos', 1], silvan: ['umbral', 4],
  mordek: ['huesos', 1], leonid: ['huesos', 1], demonio_labrador: ['colmillos', 1], sir_malrec: ['huesos', 4],
  skrit: ['colmillos', 1], brack: ['huesos', 1], demonio_nutria: ['colmillos', 1], varn: ['huesos', 4],
  selenyx: ['umbral', 1], demonio_lince: ['colmillos', 1], demonio_almizclera: ['colmillos', 1], nerthul: ['umbral', 4],
  sporul: ['umbral', 2], nivareth: ['umbral', 2], magmor: ['ascua', 6],
  sabrak: ['colmillos', 1], bjornheim: ['escarcha', 2], umgorr: ['escarcha', 3], hollow: ['escarcha', 2], cryon: ['escarcha', 8],
  ankrath: ['arena', 1], zahrakan: ['arena', 1], horakh: ['arena', 2], anhur: ['arena', 3], nekhemet: ['arena', 8],
  demonio_lagarto: ['ascua', 1], demonio_salamandra: ['ascua', 1], durgrim: ['ascua', 2], demonio_toro: ['ascua', 3], ferrum: ['ascua', 4], brontes: ['ascua', 8]
};

// de: cómo se llama el juego («Espada del Lobo»). pide: la receta; sin ella: regalo (al alistarse), coloso (se le quita), colosos (los que
// hay que haber vencido) o cofre (la cámara del tesoro de la Cripta de los Doce, cripta-escena.js). rasgo: lo que añade además del daño de su grado (DANO): ver aplicarArma
export const FAMILIAS = {
  recluta: { grado: 'D', de: 'del Recluta', color: '#b9b2a3', regalo: true, rasgo: {}, dice: 'La primera de todos. Nadie la echa de menos, nadie la olvida.' },
  hueso: { grado: 'D', de: 'de Hueso', color: '#e8dfc8', pide: { huesos: 10 }, ecos: 40, rasgo: { contra: 0.2 }, dice: 'Hecha con quien ya no la necesita.' },
  bronce: { grado: 'D', de: 'de Bronce', color: '#d09a4a', pide: { umbral: 10 }, ecos: 40, rasgo: { vida: 10 }, dice: 'Se dobla, pero no se parte.' },
  norte: { grado: 'D', de: 'del Norte', color: '#9ab4c8', pide: { colmillos: 10 }, ecos: 40, rasgo: { golpe: -0.12 }, dice: 'Ligera, para días cortos.' },
  lobo: { grado: 'C', de: 'del Lobo', color: '#a8b8c8', pide: { colmillos: 22 }, ecos: 120, rasgo: { espalda: 0.25 }, dice: 'No ataca de frente quien tiene hambre.' },
  vibora: { grado: 'C', de: 'de la Víbora', color: '#7ee06a', pide: { umbral: 16, escarcha: 6 }, ecos: 120, rasgo: { remate: 0.15 }, dice: 'El golpe se acaba. Lo que deja, no.' },
  dunas: { grado: 'C', de: 'de las Dunas', color: '#e8c070', pide: { huesos: 14, arena: 8 }, ecos: 120, rasgo: { lanzaCoste: -0.12 }, dice: 'La arena no se cansa.' },
  cruzado: { grado: 'C', de: 'del Cruzado', color: '#ffe9a0', coloso: 'oldrun', rasgo: { armadura: -0.06 }, dice: 'La llevaba quien durmió al Ensayo del bosque.' },
  leon: { grado: 'B', de: 'del León Real', color: '#ffb02e', pide: { colmillos: 30, huesos: 16 }, ecos: 260, rasgo: { vida: 25 }, dice: 'Pesa como una corona.' },
  carmesi: { grado: 'B', de: 'Carmesí', color: '#ff3a4a', pide: { umbral: 34, colmillos: 10 }, ecos: 260, rasgo: { botin: 8 }, dice: 'Bebe, y te deja un trago.' },
  jade: { grado: 'B', de: 'de Jade', color: '#4affb0', pide: { arena: 26 }, ecos: 260, rasgo: { cura: 0.2 }, dice: 'La enterraron con quien la talló.' },
  glaciar: { grado: 'B', de: 'del Glaciar', color: '#8fe8ff', coloso: 'mammorak', rasgo: { recarga: -0.1 }, dice: 'Estuvo cien inviernos clavada en un lomo.' },
  dragon: { grado: 'A', de: 'del Dragón', color: '#ff6a24', pide: { ascua: 34 }, ecos: 500, rasgo: { remate: 0.3 }, dice: 'No se ha enfriado nunca.' },
  cristal: { grado: 'A', de: 'de Cristal Nocturno', color: '#b07aff', cofre: true, rasgo: { lanza: 0.12 }, dice: 'Los Doce la encerraron con llave. Mírala poco rato.' },
  fenix: { grado: 'A', de: 'del Fénix', color: '#ffb04a', pide: { ascua: 20, arena: 24 }, ecos: 500, rasgo: { sobrecarga: 0.25 }, dice: 'La apagaron una vez.' },
  tormenta: { grado: 'A', de: 'de la Tormenta', color: '#7ab8ff', coloso: 'karkinos', rasgo: { rebotes: 1 }, dice: 'El desierto le tenía miedo al cielo. Con razón.' },
  serafin: { grado: 'SR', de: 'del Serafín', color: '#fff0a0', pide: { huesos: 60, escarcha: 40 }, ecos: 900, rasgo: { cura: 0.25, armadura: -0.08 }, dice: 'Quien la mira baja la voz.' },
  abismo: { grado: 'SR', de: 'del Abismo', color: '#4ad0ff', pide: { umbral: 60, arena: 40 }, ecos: 900, rasgo: { botin: 14 }, dice: 'Lo que hay abajo también mira.' },
  vacio: { grado: 'SR', de: 'del Vacío', color: '#a46aff', colosos: 4, rasgo: { espalda: 0.4, recarga: -0.15 }, dice: 'Cuatro armas la guardaban. Ya no.' },
  soberano: { grado: 'SR', de: 'del Dragón Soberano', color: '#ff4a14', coloso: 'ferrum', rasgo: { remate: 0.35, vida: 30 }, dice: 'Con ella se templó la coraza del Guardián Colosal.' }
};
// Daño de más por grado, con el arma y con sus habilidades (y con la Lanza, para quien lleva bastón)
export const DANO = { D: 0.05, C: 0.1, B: 0.16, A: 0.22, SR: 0.3 };
export const TEMPLA = 0.04; // lo que añade cada temple de Yago (oficio.js), en partes del daño
export const NOMBRE_TIPO = { espada: 'Espada', mandoble: 'Mandoble', hojas: 'Hojas', baston: 'Bastón', arco: 'Arco' };
export const nombreArma = (t, tipo) => `${NOMBRE_TIPO[tipo] || 'Armas'} ${FAMILIAS[t].de}`;

const ent = (v, max = 9999) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
const nivel = t => GRADOS.indexOf(FAMILIAS[t].grado) + 1;
const alto = p => Math.max(0, ...Object.keys(CLASES).map(c => nivelGrado(p, c)));
const de = p => p.arsenal || arsenalNuevo();
export const tieneArma = (p, t) => de(p).tiene.includes(t);
export const colosoVencido = (p, id) => de(p).colosos.includes(id);
// El mejor grado de arma que se tiene (0: ninguna)
export const nivelArma = p => Math.max(0, ...de(p).tiene.map(nivel));

// La familia que lleva en la mano un héroe, o null si es la de su ropa. Sin elegir, la mejor (y de las iguales, la última que se consiguió)
export function armaPuesta(p, heroe) {
  const a = de(p), l = a.lleva[heroe]; if (l === '') return null;
  if (l && a.tiene.includes(l)) return l;
  return a.tiene.reduce((m, t) => (!m || nivel(t) >= nivel(m) ? t : m), null);
}
export function empunar(p, heroe, t) { if (t && !tieneArma(p, t)) return false; p.arsenal.lleva[heroe] = t || ''; return true; }
// Lo que hay que poner en las manos: { t, tipo, escudo } o null. escudo: solo quien va con espada (y si su ropa lo trae: arsenal-escena.js)
export function piezas(p, heroe) { const t = p && armaPuesta(p, heroe); if (!t) return null; const tipo = armaDe(p, heroe); return { t, tipo, escudo: tipo === 'espada' }; }

// Lo que cambia el arma forjada en el estado del jugador (estado.js)
export function aplicarArma(j, p, heroe) {
  const t = armaPuesta(p, heroe); if (!t) return j;
  const r = FAMILIAS[t].rasgo, d = 1 + DANO[FAMILIAS[t].grado] + TEMPLA * ((p.oficio && p.oficio.temple[t]) || 0);
  j.multEspada *= d; j.multHabilidad *= d; if (j.arma === 'baston') j.multLanza *= d;
  j.vidaMax += r.vida || 0; j.vida += r.vida || 0;
  j.multContra += r.contra || 0; j.remate += r.remate || 0; j.espalda += r.espalda || 0; j.rebotes += r.rebotes || 0;
  j.multLanza *= 1 + (r.lanza || 0); j.costeGolpe *= 1 + (r.golpe || 0); j.costeLanza *= 1 + (r.lanzaCoste || 0);
  j.armadura *= 1 + (r.armadura || 0); j.multCura *= 1 + (r.cura || 0); j.multRecarga *= 1 + (r.recarga || 0); j.multSobrecargaDura *= 1 + (r.sobrecarga || 0);
  j.botin = r.botin || 0;
  return j;
}
const pct = v => Math.round(Math.abs(v) * 100) + ' %';
const RASGO = {
  vida: v => `+${v} de vida`, contra: v => `el contraataque pega un ${pct(v)} más`, golpe: v => `los golpes cansan un ${pct(v)} menos`, espalda: v => `+${pct(v)} por la espalda`, remate: v => `el tercer golpe quema (${pct(v)})`,
  lanzaCoste: v => `la Lanza cuesta un ${pct(v)} menos`, armadura: v => `−${pct(v)} de daño recibido`, botin: v => `cada enemigo que cae te devuelve ${v} de vida`, cura: v => `los viales curan un ${pct(v)} más`,
  recarga: v => `las habilidades vuelven un ${pct(v)} antes`, lanza: v => `+${pct(v)} de Lanza Arcana`, rebotes: v => `la Lanza salta a ${v} enemigo más`, sobrecarga: v => `la Sobrecarga dura un ${pct(v)} más`
};
export const textoArma = t => [`+${pct(DANO[FAMILIAS[t].grado])} de daño`, ...Object.entries(FAMILIAS[t].rasgo).map(([k, v]) => RASGO[k](v))].join(' · ');

// ---- Trofeos ----
// Ha caído un enemigo (tipo; modelo: el que llevaba, en el reino). Devuelve { id, n, lista: familias que ya se pueden forjar y antes no } o null
export function ganarTrofeo(p, tipo, modelo) {
  const s = SUELTA[modelo] || SUELTA[tipo]; if (!s) return null;
  const antes = forjables(p), T = p.arsenal.trofeos; T[s[0]] = ent(T[s[0]] + s[1]);
  return { id: s[0], n: s[1], lista: forjables(p).filter(t => !antes.includes(t)) };
}
// Los que se han visto ya, para no enseñar de golpe seis cuentas a cero
export const textoTrofeos = p => Object.entries(TROFEOS).filter(([k]) => de(p).trofeos[k]).map(([k, t]) => `${t.icono} ${de(p).trofeos[k]}`).join(' · ');
export const textoReceta = (t, p) => { const F = FAMILIAS[t]; return [...Object.entries(F.pide || {}).map(([k, n]) => `${TROFEOS[k].icono} ${p ? `${Math.min(n, de(p).trofeos[k])}/` : ''}${n}`), ...(F.ecos ? [`${F.ecos} ❖`] : [])].join(' · '); };

// Un arma va, como mucho, un grado por delante de la armadura: quien la forja no se fía de menos
export function faltaArma(p, t) {
  const F = FAMILIAS[t]; if (tieneArma(p, t)) return 'Ya es tuya';
  if (F.regalo) return 'Te la dan al alistarte en un gremio';
  if (F.coloso) return 'La lleva clavada un coloso';
  if (F.cofre) return 'En la Cripta de los Doce, en la cámara del tesoro';
  if (F.colosos) { const n = de(p).colosos.length; return n < F.colosos ? `Vence a los cuatro colosos (${n}/${F.colosos})` : null; }
  if (!alto(p)) return 'Alístate primero en un gremio';
  if (nivel(t) > alto(p) + 1) return `Pide armadura de grado ${GRADOS[nivel(t) - 2]}`;
  for (const [k, n] of Object.entries(F.pide)) if (de(p).trofeos[k] < n) return `Te faltan ${n - de(p).trofeos[k]} de ${TROFEOS[k].nombre.toLowerCase()}: ${TROFEOS[k].de}`;
  return p.ecos >= F.ecos ? null : `Te faltan ${F.ecos - (p.ecos || 0)} ecos`;
}
const forjables = p => Object.keys(FAMILIAS).filter(t => FAMILIAS[t].pide && !tieneArma(p, t) && !faltaArma({ ...p, ecos: 1e9 }, t));
// Deja la familia en el arsenal. Quien llevaba una peor pasa a esta (salvo que haya elegido ir con la de su ropa)
export function conseguir(p, t) {
  if (!FAMILIAS[t] || tieneArma(p, t)) return false;
  const a = p.arsenal; a.tiene.push(t);
  for (const [h, l] of Object.entries(a.lleva)) if (l && nivel(l) < nivel(t)) delete a.lleva[h];
  return true;
}
export function forjarArma(p, t) {
  if (faltaArma(p, t)) return false; const F = FAMILIAS[t];
  for (const [k, n] of Object.entries(F.pide || {})) p.arsenal.trofeos[k] -= n;
  p.ecos -= F.ecos || 0; return conseguir(p, t);
}
// Cae un coloso: su arma, y con los cuatro, la del Vacío. Devuelve las que se consiguen
export function caeColoso(p, id) {
  const a = p.arsenal; if (a.colosos.includes(id)) return [];
  a.colosos.push(id); return Object.keys(FAMILIAS).filter(t => (FAMILIAS[t].coloso === id || (FAMILIAS[t].colosos && a.colosos.length >= FAMILIAS[t].colosos)) && conseguir(p, t));
}

// Las de la Cripta: la que llevaba Urzog, y la de la cámara del tesoro. Las que tocan según su partida (cripta.js) y aún no se tienen
export const ARMA_URZOG = 'carmesi', ARMA_CRIPTA = 'cristal';
export const debeCripta = (p, tesoro) => [p.cripta.urzog && ARMA_URZOG, tesoro && ARMA_CRIPTA].filter(t => t && !tieneArma(p, t));

// ---- En la historia ----
// ¿Tiene ya un arma a la altura de este grado?
export const armaDeGrado = (p, g) => nivelArma(p) > GRADOS.indexOf(g);
// La receta de ese grado que se tiene más cerca: { t, falta (texto o null), caza (el trofeo que falta) }
export function mejorReceta(p, g) {
  const T = de(p).trofeos, hecho = t => { const l = Object.entries(FAMILIAS[t].pide); return l.reduce((s, [k, n]) => s + Math.min(1, T[k] / n), 0) / l.length; };
  const t = Object.keys(FAMILIAS).filter(q => FAMILIAS[q].grado === g && FAMILIAS[q].pide && !tieneArma(p, q)).sort((a, b) => hecho(b) - hecho(a))[0]; if (!t) return null;
  const caza = Object.entries(FAMILIAS[t].pide).find(([k, n]) => T[k] < n);
  return { t, falta: faltaArma(p, t), caza: caza ? caza[0] : null };
}
export const resumenArsenal = p => ({ tiene: de(p).tiene.length, total: Object.keys(FAMILIAS).length, colosos: de(p).colosos.length });

// ---- Guardado ----
const HEROES = Object.values(CLASES).flatMap(c => c.heroes);
export const arsenalNuevo = () => ({ trofeos: Object.fromEntries(Object.keys(TROFEOS).map(k => [k, 0])), tiene: [], lleva: {}, colosos: [] });
// p: la partida ya saneada, con sus armaduras: quien se alistó antes de que hubiera arsenal se lleva la del recluta
export function sanearArsenal(o, p) {
  const a = arsenalNuevo(), q = (o && typeof o === 'object' && o) || {}, IDS = Object.values(FAMILIAS).map(f => f.coloso).filter(Boolean);
  for (const k of Object.keys(TROFEOS)) a.trofeos[k] = ent(q.trofeos && q.trofeos[k]);
  if (Array.isArray(q.tiene)) a.tiene = [...new Set(q.tiene.filter(t => Object.hasOwn(FAMILIAS, t)))];
  if (Array.isArray(q.colosos)) a.colosos = [...new Set(q.colosos.filter(t => IDS.includes(t)))];
  if (alto(p) && !a.tiene.includes('recluta')) a.tiene.unshift('recluta');
  for (const h of HEROES) { const l = q.lleva && q.lleva[h]; if (l === '' || a.tiene.includes(l)) a.lleva[h] = l; }
  return a;
}
export const urlArma = (t, tipo) => new URL(`../modelos/armas/${t}-${tipo}.glb`, import.meta.url).href;
export const fotoArma = (t, tipo) => new URL(`../modelos/armas/${t}-${tipo}.webp`, import.meta.url).href;
