// Una geometría con dos versiones en el mismo índice: la completa y otra sencilla para lo que no se distingue (las sombras,
// las matas lejanas). No gasta piezas ni órdenes de dibujo: se dibuja un tramo u otro del índice.
//   anexarSencilla(geo, indices)  añade los triángulos sencillos (usan los mismos vértices)
//   usarTramo(geo, sencilla)      elige qué tramo se dibuja
//   sombraSencilla(malla)         la malla proyecta su sombra con la versión sencilla
// Un .glb la trae hecha si en sus piezas hay extras.sombra (tools/aligerar-glb.mjs, tercer número).
export function anexarSencilla(geo, indices) {
  const n = geo.index.count, i = Array.from(geo.index.array).concat(Array.from(indices));
  geo.setIndex(i);
  geo.userData = Object.assign({}, geo.userData, { nCompleta: n, nSencilla: indices.length });
  geo.setDrawRange(0, n);
  return geo;
}
export function usarTramo(geo, sencilla) {
  const n = geo.userData.nCompleta;
  if (n) geo.setDrawRange(sencilla ? n : 0, sencilla ? geo.userData.nSencilla : n);
}
function antes(_r, o) { usarTramo(o.geometry, true); }
function despues(_r, o) { usarTramo(o.geometry, false); }
export function sombraSencilla(malla) {
  if (malla.geometry && malla.geometry.userData.nCompleta) { malla.onBeforeShadow = antes; malla.onAfterShadow = despues; }
  return malla;
}
