// Three.js dibuja dos veces lo transparente de dos caras (primero las de atrás y luego las de delante). Eso son dos
// programas por material, el doble de órdenes de dibujo y recalcular el material en cada fotograma. En lo que no escribe
// profundidad (llamas, cristales finos, láminas de agua, bordes de calle) no se aprecia: aquí se deja en una pasada.
// Un material que sí la necesite: material.userData.dosPasadas = true.
export function unaPasada(raiz) {
  let n = 0;
  raiz.traverse(o => {
    if (!o.isMesh || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m.transparent && m.side === 2 && !m.depthWrite && !m.forceSinglePass && !(m.userData && m.userData.dosPasadas)) { m.forceSinglePass = true; n++; }
    }
  });
  return n;
}
