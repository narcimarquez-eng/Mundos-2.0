// Ajustes para gráficas que no pueden con un programa concreto: algunos móviles la retiran al dibujar el suelo con todo el
// detalle y tres mapas de sombra, aunque sobre memoria. Cada uno quita un trozo; sin ninguno, todo sale como siempre.
//   crearMundo({ ajustes: { sinRelieve: true } })   (se ponen antes de crear los materiales y valen para toda la página)
// Cuál necesita un dispositivo lo busca apps/cronicas (?prueba-grafica, js/prueba-grafica.js). Lista ordenada de lo que
// menos se nota a lo que más.
export const AJUSTES = {
  sombraLod: false,      // leer los mapas de sombra con el nivel escrito, sin derivadas (misma imagen)
  sinMatas: false,       // sin las matas pintadas en el suelo lejano
  sinRelieve: false,     // suelo y acantilados sin su foto de relieve
  sinDetalle: false,     // sin ninguna de esas cosas ni el grano de la roca
  unaSombra: false,      // un mapa de sombra en vez de tres: solo hay sombras cerca
  sueloBasico: false,    // el suelo de calidad «baja»
  sueloSinSombra: false  // el suelo no recibe sombras
};
export function ponerAjustes(a) {
  for (const k in AJUSTES) AJUSTES[k] = !!(a && a[k]);
  return AJUSTES;
}
// Gráficas que se sabe que fallan (por su nombre). Escena3D lo aplica solo, en cualquier página del motor
const CONOCIDAS = [
  [/Mali-G925\b/i, { sinMatas: true }] // medido en un móvil: se caía al dibujar el suelo y sin las matas aguanta todo lo demás
];
export function ajustarPorGrafica(nombre) {
  for (const [cual, a] of CONOCIDAS) if (cual.test(nombre || '')) for (const k in a) AJUSTES[k] = a[k];
  return AJUSTES;
}
// Definiciones para los materiales del suelo (js/suelos.js)
export function definicionesSuelo(baja) {
  const a = AJUSTES, d = {};
  if (baja || a.sueloBasico) d.TERRENO_BAJA = 1; else if (!a.sinDetalle) d.DETALLE_ROCA = 1;
  if (d.DETALLE_ROCA && !a.sinRelieve) d.RELIEVE_SUELO = 1;
  if (d.DETALLE_ROCA && !a.sinMatas) d.MATAS_SUELO = 1;
  if (a.sueloSinSombra) d.SUELO_SIN_SOMBRA = 1;
  return d;
}
