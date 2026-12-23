// El puesto de Samir y la herrería de Bruno: qué venden, cuánto cuesta y qué hace. Lógica pura (sin Three.js ni DOM),
// probada en test/comercio.test.js. Se paga con ecos; las runas piden, además, el trofeo de un campeón.
// En la partida: frascos (0–2), comida ({ id, t } o null), rumores (ids en el mapa), runas ({ id: nivel }) y runa (la puesta).

// ---- Samir ----
export const FRASCOS_MAX = 2;
export const costeFrasco = n => 130 + 130 * n;

export const DURA_COMIDA = 480; // s de juego
export const COMIDAS = {
  hogaza: { nombre: 'Hogaza de Casilda', icono: '🥖', coste: 25, texto: '+30 de aliento', aliento: 30 },
  estofado: { nombre: 'Estofado del carretero', icono: '🍲', coste: 30, texto: '+30 de vida', vida: 30 },
  guindillas: { nombre: 'Guindillas del desierto', icono: '🌶️', coste: 40, texto: '+20 % de daño', dano: 0.2 }
};
export const COSTE_RUMOR = 35;

export const comidaDe = p => (p.comida && p.comida.t > 0 && COMIDAS[p.comida.id]) || null;

function pagar(p, coste) { if (!(p.ecos >= coste)) return false; p.ecos -= coste; return true; }

export function comprarFrasco(p) {
  const n = p.frascos || 0;
  if (n >= FRASCOS_MAX || !pagar(p, costeFrasco(n))) return false;
  p.frascos = n + 1;
  return true;
}
// Se come en el puesto y dura un rato; una comida nueva quita la anterior
export function comprarComida(p, id) {
  if (!COMIDAS[id] || !pagar(p, COMIDAS[id].coste)) return false;
  p.comida = { id, t: DURA_COMIDA };
  return true;
}
// Pasa el tiempo; true si la comida acaba de perder el efecto
export function digerir(p, dt) {
  if (!p.comida) return false;
  p.comida.t -= dt;
  if (p.comida.t > 0) return false;
  p.comida = null;
  return true;
}

// Un rumor marca en el mapa lo más cercano que aún no conoces. sitios: [{ id, tipo: 'cofre' | 'campeon', x, z }]
export function rumorNuevo(p, sitios, conocido, desde = { x: 0, z: 150 }) {
  const l = sitios.filter(s => !p.rumores.includes(s.id) && !conocido(s) && !(s.tipo === 'cofre' ? p.cofres : p.campeones).includes(s.id));
  const d = s => Math.hypot(s.x - desde.x, s.z - desde.z);
  return l.sort((a, b) => d(a) - d(b))[0] || null;
}
export function comprarRumor(p, sitio) {
  if (!sitio || !pagar(p, COSTE_RUMOR)) return false;
  p.rumores.push(sitio.id);
  return true;
}

// ---- Bruno ----
export const NIVEL_RUNA_MAX = 3;
const COSTE_RUNA = [120, 220, 380];
// Una por campeón: su trofeo es lo que pide el grabado. valores: uno por nivel
export const RUNAS = {
  ascua: { nombre: 'Runa de Ascua', icono: '🔥', color: '#ff7a2a', campeon: 'vharek', trofeo: 'el broche de Vharek', donde: 'Vharek guarda el Bastión, al noroeste', valores: [0.25, 0.35, 0.45], texto: v => `Tus tajos prenden: un ${Math.round(v * 100)} % más de daño en 3 s` },
  sangre: { nombre: 'Runa de Sangre', icono: '🩸', color: '#ff3b52', campeon: 'colmillo', trofeo: 'el colmillo gris', donde: 'Colmillo Gris ronda el bosque, al oeste', valores: [0.06, 0.09, 0.12], texto: v => `Recuperas en vida el ${Math.round(v * 100)} % del daño de tus tajos` },
  escarcha: { nombre: 'Runa de Escarcha', icono: '❄️', color: '#8fe0ff', campeon: 'grom', trofeo: 'la escama de Grom', donde: 'Grom vigila la orilla del lago, al este', valores: [0.35, 0.45, 0.55], texto: v => `Tus tajos entumecen: un ${Math.round(v * 100)} % más lentos durante 2,5 s` },
  trueno: { nombre: 'Runa de Trueno', icono: '⚡', color: '#c9a6ff', campeon: 'zarpa', trofeo: 'la garra de Zarpa Negra', donde: 'Zarpa Negra tiene su osera al suroeste, pasado el bosque', valores: [2, 3, 4], texto: v => `Tu tercer tajo descarga un rayo sobre ${v} enemigos cercanos` }
};
export const EFECTO = { quema: 3, frio: 2.5, trueno: 0.6, radioTrueno: 8 }; // segundos, parte del daño y metros

export const nivelRuna = (p, id) => Math.max(0, Math.min(NIVEL_RUNA_MAX, Math.floor(Number(p.runas && p.runas[id]) || 0)));
export const costeRuna = n => COSTE_RUNA[n];
export const tieneTrofeo = (p, id) => p.campeones.includes(RUNAS[id].campeon);

// Graba la runa o la sube de nivel, y la deja puesta
export function grabarRuna(p, id) {
  if (!RUNAS[id]) return false;
  const n = nivelRuna(p, id);
  if (n >= NIVEL_RUNA_MAX || !tieneTrofeo(p, id) || !pagar(p, costeRuna(n))) return false;
  p.runas[id] = n + 1; p.runa = id;
  return true;
}
// Cambiar de runa no cuesta nada
export function ponerRuna(p, id) { if (!nivelRuna(p, id)) return false; p.runa = id; return true; }

// La que lleva el arma: { id, valor, color } o null
export function runaPuesta(p) {
  const n = p.runa && RUNAS[p.runa] ? nivelRuna(p, p.runa) : 0;
  return n ? { id: p.runa, valor: RUNAS[p.runa].valores[n - 1], color: RUNAS[p.runa].color } : null;
}
export const trofeoDe = campeon => Object.values(RUNAS).find(r => r.campeon === campeon) || null;

// ---- Guardado ----
export const comercioNuevo = () => ({ frascos: 0, comida: null, rumores: [], runas: {}, runa: null });
export function sanearComercio(o) {
  const c = comercioNuevo(); if (!o) return c;
  c.frascos = Math.max(0, Math.min(FRASCOS_MAX, Math.floor(Number(o.frascos) || 0)));
  if (o.comida && COMIDAS[o.comida.id] && o.comida.t > 0) c.comida = { id: o.comida.id, t: Math.min(DURA_COMIDA, Number(o.comida.t)) };
  if (Array.isArray(o.rumores)) c.rumores = o.rumores.filter(r => typeof r === 'string');
  for (const k of Object.keys(RUNAS)) { const n = nivelRuna(o, k); if (n) c.runas[k] = n; }
  c.runa = c.runas[o.runa] ? o.runa : null;
  return c;
}
