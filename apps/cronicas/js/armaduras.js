// Armaduras por grado (D → C → B → A → SR) de los tres gremios. Lógica pura (sin Three.js ni DOM), probada en
// test/gremios.test.js. El grado es lo que protege y lo tiene cada gremio (partida.armaduras); el aspecto se elige aparte
// (partida.viste): cualquier conjunto del gremio del héroe hasta su grado, o la ropa con la que salió de casa (ROPA). El conjunto trae su arma, y con
// ella su manera de pelear (ARMAS).
// Conjunto nuevo: se exporta con herramientas/heroes/, va a modelos/conjuntos/<id>.glb y se añade a CONJUNTOS.
import { RELEVO } from './personajes.js';

export const GRADOS = ['D', 'C', 'B', 'A', 'SR'];
export const COLOR_GRADO = { D: '#b9b2a3', C: '#7ed08a', B: '#6cb4ff', A: '#c79aff', SR: '#ffcf5a' };

export const MATERIALES = {
  hierro: { nombre: 'Hierro negro', icono: '⛓', clase: 'pesada' },
  cuero: { nombre: 'Cuero curtido', icono: '🦴', clase: 'ligera' },
  eter: { nombre: 'Éter cuajado', icono: '🔮', clase: 'mago' }
};

// bonos: uno por grado. armadura: parte del daño que quita; el resto se suma (vida, aliento) o multiplica (1 + x)
export const CLASES = {
  pesada: { nombre: 'Gremio del Yunque', arma: 'Armadura pesada', material: 'hierro', heroes: ['draconico'],
    bonos: { armadura: [0.04, 0.08, 0.12, 0.16, 0.22], vida: [5, 10, 20, 30, 45] } },
  ligera: { nombre: 'Gremio del Halcón', arma: 'Armadura ligera', material: 'cuero', heroes: ['arquera', 'sombra'],
    bonos: { espada: [0.04, 0.08, 0.13, 0.19, 0.26], aliento: [8, 14, 20, 28, 40], armadura: [0.02, 0.04, 0.06, 0.09, 0.12] } },
  mago: { nombre: 'Gremio del Velo', arma: 'Túnicas', material: 'eter', heroes: ['vitral'],
    bonos: { lanza: [0.06, 0.12, 0.2, 0.29, 0.4], costeLanza: [0.04, 0.08, 0.12, 0.16, 0.22], vida: [5, 10, 15, 22, 30] } }
};
export const claseDe = heroe => Object.keys(CLASES).find(c => CLASES[c].heroes.includes(heroe)) || 'pesada';

// Lo que cambia al llevar el arma de un conjunto en vez de la propia: sustituye a lo mismo de ESTILOS (estado.js)
export const ARMAS = {
  espada: { nombre: 'espada', texto: 'Espada: equilibrada', perfil: {} },
  mandoble: { nombre: 'mandoble', texto: 'Mandoble: +40 % y más alcance, pero lento; el tercer golpe quema', perfil: { espada: 1.4, costeGolpe: 1.25, ritmo: 0.82, alcance: 0.8, remate: 0.5 } },
  arco: { nombre: 'arco', texto: 'Arco: el ataque normal dispara flechas (−30 %)', perfil: { espada: 0.7, flechas: true } },
  hojas: { nombre: 'hojas gemelas', texto: 'Hojas gemelas: un 40 % más rápidas y ×1,8 por la espalda; cada tajo, −28 %', perfil: { espada: 0.72, costeGolpe: 0.7, ritmo: 1.4, alcance: -0.3, espalda: 1.8 } },
  baston: { nombre: 'bastón', texto: 'Bastón: golpes flojos (−15 %); lo tuyo es la Lanza Arcana', perfil: { espada: 0.85 } }
};
// Las que sabe manejar cada héroe: solo se pone conjuntos con una de ellas, y así conserva siempre su cara y sus habilidades
export const ARMAS_DE = { draconico: ['espada', 'mandoble'], arquera: ['arco'], sombra: ['hojas'], vitral: ['baston'] };
const DE_ARMA = { espada: 1, costeGolpe: 1, ritmo: 1, alcance: 0, remate: 0, espalda: 1, flechas: false };

// Con lo que empieza cada uno: ropa de aldea y un arma vieja. Todo lo que dan los gremios tiene que lucir más
export const ROPA = {
  draconico: { arma: 'espada', nombre: 'Camisa remendada', foto: 'darian' }, arquera: { arma: 'arco', nombre: 'Ropa de caza', foto: 'aelis' },
  sombra: { arma: 'hojas', nombre: 'Chaleco viejo', foto: 'zuri' }, vitral: { arma: 'baston', nombre: 'Vestido de telar', foto: 'lyra' }
};

// de: la armadura de leyenda de un héroe, la que se le enseña al elegirlo; glb: su archivo, si no es modelos/conjuntos/<id>.glb
export const CONJUNTOS = {
  centinela: { clase: 'pesada', grado: 'D', arma: 'espada', nombre: 'Centinela de Hierro', aura: '#9fb4c8' },
  legionario: { clase: 'pesada', grado: 'C', arma: 'espada', nombre: 'Legionario de Bronce', aura: '#e0a050' },
  leon: { clase: 'pesada', grado: 'B', arma: 'espada', nombre: 'Guardia del León', aura: '#ffb02e' },
  fenix: { clase: 'pesada', grado: 'A', arma: 'mandoble', nombre: 'Señor del Fénix', aura: '#ff6a24' },
  abisal: { clase: 'pesada', grado: 'SR', arma: 'mandoble', nombre: 'Coloso Abisal', aura: '#4ad0ff' },
  dragon: { clase: 'pesada', grado: 'SR', arma: 'mandoble', nombre: 'Placas de Dragón', aura: '#ff4a14', de: 'draconico', glb: '../caballero_dragon' },
  lobo: { clase: 'ligera', grado: 'D', arma: 'arco', nombre: 'Rastreador del Lobo', aura: '#b8c8a0' },
  corsario: { clase: 'ligera', grado: 'D', arma: 'hojas', nombre: 'Corsario', aura: '#d0a070' },
  vibora: { clase: 'ligera', grado: 'C', arma: 'arco', nombre: 'Víbora', aura: '#7ee06a' },
  escorpion: { clase: 'ligera', grado: 'C', arma: 'hojas', nombre: 'Escorpión', aura: '#ffb040' },
  halcon: { clase: 'ligera', grado: 'B', arma: 'arco', nombre: 'Halcón Real', aura: '#ffe08a' },
  kitsune: { clase: 'ligera', grado: 'B', arma: 'hojas', nombre: 'Kitsune', aura: '#ff7a4a' },
  alba: { clase: 'ligera', grado: 'A', arma: 'arco', nombre: 'Alba Dorada', aura: '#ffd45a', de: 'arquera', glb: '../arquera_alba' },
  jade: { clase: 'ligera', grado: 'A', arma: 'hojas', nombre: 'Tigre de Jade', aura: '#4affb0' },
  vacio: { clase: 'ligera', grado: 'SR', arma: 'hojas', nombre: 'Filo del Vacío', aura: '#a46aff' },
  estelar: { clase: 'ligera', grado: 'SR', arma: 'arco', nombre: 'Arco del Vacío', aura: '#a46aff' },
  carmesi: { clase: 'ligera', grado: 'SR', arma: 'hojas', nombre: 'Sombra Carmesí', aura: '#ff2a3a', de: 'sombra', glb: '../sombra_carmesi' },
  herbolario: { clase: 'mago', grado: 'D', arma: 'baston', nombre: 'Herbolario', aura: '#a0d880' },
  escriba: { clase: 'mago', grado: 'C', arma: 'baston', nombre: 'Escriba Rúnico', aura: '#8fb8ff' },
  cerezo: { clase: 'mago', grado: 'B', arma: 'baston', nombre: 'Flor de Cerezo', aura: '#ff9ac8' },
  vidriera: { clase: 'mago', grado: 'B', arma: 'baston', nombre: 'Vitral', aura: '#7a5cff', de: 'vitral', glb: '../maga_vitral' },
  escarcha: { clase: 'mago', grado: 'A', arma: 'baston', nombre: 'Corona de Escarcha', aura: '#8fe8ff' },
  eclipse: { clase: 'mago', grado: 'SR', arma: 'baston', nombre: 'Eclipse', aura: '#c060ff' },
  serafin: { clase: 'mago', grado: 'SR', arma: 'baston', nombre: 'Serafín', aura: '#fff0a0' }
};

// Lo que cuesta forjar cada grado. contrato: cuántos contratos del gremio hay que haber cumplido; jefes: jefes de gremio vencidos
// El grado C pide además el invierno de Sierra Callada (nieve.js), el B, las arenas de Nahir (desierto.js), el A, la Fragua Honda (volcan.js), y el SR, el examen de los Doce (corro.js)
export const FORJA = {
  D: { ecos: 0, piezas: 0, contrato: 0 },
  C: { ecos: 150, piezas: 6, contrato: 1 },
  B: { ecos: 350, piezas: 12, contrato: 2 },
  A: { ecos: 700, piezas: 20, contrato: 3 },
  SR: { ecos: 1000, piezas: 24, contrato: 3 }
};

const ent = (v, max = 1e6) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
export const nivelGrado = (p, clase) => ent(p.armaduras && p.armaduras[clase], GRADOS.length); // 0: sin alistar
export const gradoDe = (p, clase) => GRADOS[nivelGrado(p, clase) - 1] || null;
export const siguienteGrado = (p, clase) => GRADOS[nivelGrado(p, clase)] || null;

export function bonos(p, heroe) {
  const c = claseDe(heroe), n = nivelGrado(p, c), b = {};
  if (n) for (const [k, l] of Object.entries(CLASES[c].bonos)) b[k] = l[n - 1];
  return b;
}

// Conjunto que lleva puesto un héroe, si aún puede: { id, ...CONJUNTOS[id] } o null (la ropa con la que empezó)
export function vestido(p, heroe) { const id = p.viste && p.viste[heroe]; return id && puedeVestir(p, heroe, id) ? { id, ...CONJUNTOS[id] } : null; }
export const puedeVestir = (p, heroe, id) => { const c = CONJUNTOS[id]; return conjuntoPara(heroe, id) && GRADOS.indexOf(c.grado) < nivelGrado(p, c.clase); };
// ¿Es de su gremio y con un arma suya?
export const conjuntoPara = (heroe, id) => { const c = CONJUNTOS[id]; return !!c && c.clase === claseDe(heroe) && (ARMAS_DE[heroe] || []).includes(c.arma); };
export const conjuntosDe = heroe => Object.keys(CONJUNTOS).filter(id => conjuntoPara(heroe, id)).sort((a, b) => GRADOS.indexOf(CONJUNTOS[a].grado) - GRADOS.indexOf(CONJUNTOS[b].grado));
// El arma que lleva en la mano: la del conjunto o la que trajo de casa
export function armaDe(p, heroe) { const v = p && vestido(p, heroe); return v ? v.arma : (ROPA[heroe] || ROPA.draconico).arma; }
export const leyendaDe = heroe => Object.keys(CONJUNTOS).find(id => CONJUNTOS[id].de === heroe) || null;
export function vestir(p, heroe, id) {
  if (id && !puedeVestir(p, heroe, id)) return false;
  p.viste = { ...p.viste }; if (id) p.viste[heroe] = id; else delete p.viste[heroe];
  return true;
}
// Clave en MODELOS (modelos.js) de lo que se ve
export const claveModelo = id => 'conjunto_' + id;
export function modeloDe(p, heroe) { const v = p && vestido(p, heroe); return v ? claveModelo(v.id) : heroe; }

// Estilo del héroe con lo que cambian su armadura y su arma
export function estiloVestido(estilo, p, heroe) {
  const b = bonos(p, heroe), v = vestido(p, heroe), e = v ? { ...estilo, ...DE_ARMA, ...ARMAS[v.arma].perfil } : { ...estilo };
  e.vida = (e.vida || 0) + (b.vida || 0); e.estamina = (e.estamina || 0) + (b.aliento || 0);
  e.espada = (e.espada || 1) * (1 + (b.espada || 0)); e.lanza = (e.lanza || 1) * (1 + (b.lanza || 0));
  e.armadura = (e.armadura || 1) * (1 - (b.armadura || 0)); e.costeLanza = (e.costeLanza || 1) * (1 - (b.costeLanza || 0));
  return e;
}

const pct = v => Math.round(v * 100) + ' %';
export function textoBonos(clase, grado) {
  const i = GRADOS.indexOf(grado), b = CLASES[clase].bonos, v = k => b[k] && b[k][i];
  return [v('armadura') && `−${pct(v('armadura'))} de daño recibido`, v('vida') && `+${v('vida')} de vida`, v('aliento') && `+${v('aliento')} de aliento`, v('espada') && `+${pct(v('espada'))} de daño con el arma`,
    v('lanza') && `+${pct(v('lanza'))} de Lanza Arcana`, v('costeLanza') && `la Lanza cuesta un ${pct(v('costeLanza'))} menos`].filter(Boolean).join(' · ');
}

// Qué falta para forjar el siguiente grado: null si se puede; si no, un texto
export function faltaForja(p, clase, hechos, jefes) {
  const g = siguienteGrado(p, clase); if (!g) return 'No hay nada mejor que forjar';
  const f = FORJA[g], m = CLASES[clase].material, t = ent(p.materiales && p.materiales[m]);
  if (!nivelGrado(p, clase)) return 'Alístate primero con quien dirige el gremio';
  if (g === 'C' && hechos < 2 && !(p.nieve && p.nieve.jefe)) return 'El grado C se templa con frío: supera antes el invierno de Sierra Callada';
  if (hechos < f.contrato) return `Cumple antes el contrato ${['', 'primero', 'segundo', 'tercero'][f.contrato]} del gremio`;
  if (g === 'B' && hechos < 3 && !(p.desierto && p.desierto.jefe)) return 'El grado B se gana aguantando: supera antes las Arenas de Nahir';
  if (g === 'A' && !p.jefeDerrotado && !(p.volcan && p.volcan.jefe)) return 'El grado A pide fuego de verdad: supera antes la Fragua Honda';
  if (g === 'SR' && !(p.corro && p.corro.jefe) && !(p.jefeDerrotado && jefes >= 3)) return 'El grado SR lo dan los Doce: supera antes su examen, en el Corro';
  if (t < f.piezas) return `Te faltan ${f.piezas - t} de ${MATERIALES[m].nombre.toLowerCase()}`;
  if (!(p.ecos >= f.ecos)) return `Te faltan ${f.ecos - (p.ecos || 0)} ecos`;
  return null;
}
export function forjar(p, clase, hechos, jefes) {
  if (faltaForja(p, clase, hechos, jefes)) return null;
  const g = siguienteGrado(p, clase), f = FORJA[g];
  p.ecos -= f.ecos; p.materiales[CLASES[clase].material] -= f.piezas; p.armaduras[clase] = nivelGrado(p, clase) + 1;
  for (const h of CLASES[clase].heroes) mejorar(p, h, g);
  return g;
}
// Al alistarse, todos los héroes de ese gremio se ponen su primera armadura
export function alistar(p, clase) { if (nivelGrado(p, clase)) return false; p.armaduras[clase] = 1; estrenar(p, CLASES[clase].heroes); return true; }
function estrenar(p, heroes) { for (const h of heroes) if (!vestido(p, h)) vestir(p, h, conjuntosDe(h)[0]); }
// Recién forjado se lleva puesto: el de su arma de siempre (o su armadura de leyenda), si lo que llevaba era de un grado menor
export function mejorar(p, h, g) {
  const v = vestido(p, h); if (v && GRADOS.indexOf(v.grado) >= GRADOS.indexOf(g)) return;
  const l = conjuntosDe(h).filter(id => CONJUNTOS[id].grado === g), arma = armaDe(p, h), id = l.find(q => CONJUNTOS[q].de === h) || l.find(q => CONJUNTOS[q].arma === arma) || l[0];
  if (id) vestir(p, h, id);
}
export function ganarMaterial(p, id, n) { p.materiales[id] = ent(p.materiales[id] + n, 9999); return p.materiales[id]; }

// Entradas para MODELOS (modelos.js). Los golpes, medidos en cada clip (igual que los de los héroes del mismo estudio)
const g = (a, b, c, u = 0.17) => [{ clip: 'golpe1', impacto: a, adelanto: 0.13 }, { clip: 'golpe2', impacto: b, adelanto: 0.13 }, { clip: 'golpe3', impacto: c, adelanto: u }];
const LANZAR = { clip: 'ElementalShot', desde: 1, velocidad: 1.6 };
export const ANIMACION = {
  espada: { golpes: g(0.26, 0.45, 0.82), lanzar: LANZAR }, mandoble: { golpes: g(1.06, 0.45, 0.82, 0.2), lanzar: LANZAR }, hojas: { golpes: g(0.24, 0.58, 1.53), lanzar: LANZAR }, baston: { golpes: g(0.26, 0.45, 0.82), lanzar: LANZAR },
  arco: { golpes: [{ clip: 'tiro', impacto: 2.35, adelanto: 0.12, velocidad: 4 }], lanzar: { clip: 'tiro', desde: 2.1, velocidad: 1.6 } }
};
// Los clips de los conjuntos dan pasos más cortos que los de los héroes: con esto los pies no patinan (jugador.js)
export const MARCHA = { andar: 1.2, topeAndar: 2.4, correr: 5.6, topeCorrer: 1.9, corre: 2.9 };
export function modelosConjuntos() {
  const base = new URL('../modelos/conjuntos/', import.meta.url).href;
  return Object.fromEntries(Object.entries(CONJUNTOS).map(([id, c]) => ['conjunto_' + id, {
    url: new URL((c.glb || id) + '.glb', base).href, altura: c.clase === 'pesada' ? 1.86 : 1.76, mide: 2.05, centrarCadera: true, aparte: true, capa: false, aura: c.aura, nombre: c.nombre, arma: c.arma, animacion: c.glb ? ANIMACION[c.arma] : { ...ANIMACION[c.arma], marcha: MARCHA }
  }]));
}
export const fotoConjunto = id => new URL(`../modelos/conjuntos/${id}.webp`, import.meta.url).href; // o la de una ropa: ROPA[…].foto

// ---- Guardado ----
export const armadurasNuevas = () => ({ armaduras: { pesada: 0, ligera: 0, mago: 0 }, materiales: { hierro: 0, cuero: 0, eter: 0 }, viste: {}, ropa: 1 });
export function sanearArmaduras(o) {
  const p = armadurasNuevas();
  for (const c of Object.keys(CLASES)) p.armaduras[c] = nivelGrado(o, c);
  for (const m of Object.keys(MATERIALES)) p.materiales[m] = ent(o.materiales && o.materiales[m], 9999);
  const puesto = Object.entries((o.viste && typeof o.viste === 'object' && o.viste) || {}).sort((a, b) => (RELEVO[a[0]] ? 1 : 0) - (RELEVO[b[0]] ? 1 : 0)); // lo suyo manda sobre lo heredado
  for (const [k, id] of puesto) { const h = RELEVO[k] || k; if (!p.viste[h] && puedeVestir(p, h, id)) p.viste[h] = id; }
  // Antes de `ropa`, no llevar conjunto era ir de gala: quien ya tiene grado sigue con su armadura de leyenda o con la primera del gremio
  if (o.ropa !== 1) for (const h of Object.keys(ROPA)) if (!p.viste[h] && nivelGrado(p, claseDe(h))) vestir(p, h, puedeVestir(p, h, leyendaDe(h)) ? leyendaDe(h) : conjuntosDe(h)[0]);
  return p;
}
