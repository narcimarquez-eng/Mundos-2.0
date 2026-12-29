// Dureza por grado: qué armadura pide cada zona y cuánto peor lo pasa quien va con menos. Lógica pura (sin Three.js ni DOM),
// probada en test/nivel.test.js. Cuenta el grado más alto que se haya ganado en cualquier gremio (armaduras.js), no lo que se vista.
// Nada está cerrado: quien quiera seguir con lo puesto puede, pero los enemigos aguantan más y pegan mucho más fuerte.
import { CLASES, GRADOS, nivelGrado } from './armaduras.js';

// 0: ropa de viaje; 1–5: D, C, B, A, SR. Zonas de mundo.js (REGIONES) y de regiones.js. Lo que no sale aquí no pide nada
export const PIDE = {
  reino: { barbechos: 0, encinar: 1, cantera: 2, tumulos: 3, herida: 4, cascada: 1, levante: 1, agujas: 1, cubil: 2, bastion: 2, piedras: 2, canada: 2, brecha: 2, cumbre: 5, cripta: 3 },
  gremios: { g_ensayo: 1, g_mina: 1, g_espesura: 1, g_orilla: 1, g_paso: 2, g_claro: 2, g_cementerio: 2, g_crater: 3, g_laberinto: 3, g_salon: 3 },
  nieve: { n_ensayo: 2, n_dientes: 1, n_mudo: 1, n_puerto: 1, n_glaciar: 1, n_espejo: 1 },
  desierto: { d_ensayo: 3, d_dunas: 2, d_garganta: 2, d_colosos: 2, d_nahir: 2, d_tumba: 2 },
  volcan: { v_ensayo: 4, v_caldera: 3, v_fuelle: 3, v_ciega: 3, v_colada: 3, v_naves: 3, v_rio: 3 },
  corro: { k_corro: 4, k_prado: 0 }, cantalba: {}, altaguarda: {}, calallave: {}, claraluz: {} // en casa se empieza con lo puesto
};
export const pideEn = (lugar, zona) => (PIDE[lugar] && PIDE[lugar][zona]) || 0;
export const nivelHeroe = p => Math.max(0, ...Object.keys(CLASES).map(c => nivelGrado(p, c)));

const ESCALA = [{ dano: 1, vida: 1 }, { dano: 1.9, vida: 1.6 }, { dano: 3, vida: 2.2 }, { dano: 4.5, vida: 3 }];
// { dano, vida, falta }: lo que multiplica el golpe y el aguante de los enemigos, y cuántos grados faltan. El grado SR solo lo pide el Guardián Colosal: con él vencido, basta el A
export function dureza(p, pide) { const falta = p.libre ? 0 : Math.max(0, (p.jefeDerrotado ? Math.min(4, pide) : pide) - nivelHeroe(p)); return { ...ESCALA[Math.min(falta, ESCALA.length - 1)], falta }; }

const llevas = p => { const n = nivelHeroe(p); return n ? 'llevas el ' + GRADOS[n - 1] : 'vas sin armadura'; };
// El aviso, si se va corto: '' cuando no hace falta
export const avisoGrado = (p, pide) => { const f = dureza(p, pide).falta; return f ? `${'☠'.repeat(Math.min(3, f))} Pide armadura de grado ${GRADOS[pide - 1]}, y ${llevas(p)}` : ''; };
export const consejoCaida = (p, pide) => (dureza(p, pide).falta ? `Con armadura de grado ${GRADOS[pide - 1]} esto cambia mucho. Vuelve al valle a entrenar` : '');

// Lo contestado al volver a entrenar (historia.js, hayQueDecidir): { C: 'va' | 'salta', B, A, SR }
export const sanearEntreno = o => Object.fromEntries(['C', 'B', 'A', 'SR'].filter(g => o && ['va', 'salta'].includes(o[g])).map(g => [g, o[g]]));
