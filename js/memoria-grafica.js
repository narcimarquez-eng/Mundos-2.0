// Memoria de la gráfica: gastar menos en los móviles y no quedarse en blanco cuando se acaba.
// Un mapa grande pide del orden de 1 GB y el teléfono puede retirarle la gráfica a la página («contexto perdido»): el
// lienzo se queda en blanco para siempre. Tres remedios:
//  · limitarTexturas(renderer, 512): las fotos que se repiten (suelos, muros, ropa…) se suben a 512 px como mucho y las
//    demás (láminas de hojas, cielos) al doble. Con 512, la cuarta parte de memoria que con 1024.
//  · soltarGraficos(renderer): devuelve toda la memoria YA. Hay que llamarlo antes de recargar la página o irse a otra:
//    si no, el mundo viejo sigue ocupando la suya mientras se carga el nuevo.
//  · crearMundo({ alPerderGraficos }) avisa a la aplicación para que guarde y vuelva a empezar (js/runtime.js), y
//    trasPerder() decide con qué ajustes.

const LIMITES = new WeakMap();   // renderer → límite de las fotos que se repiten
const soltados = new WeakSet();

// 0 o nada: sin límite
export function limitarTexturas(renderer, lim) {
  if (!(lim > 0) || !renderer.capabilities) return;
  LIMITES.set(renderer, lim);
  // Three.js reduce él solo lo que pase de aquí al subirlo
  renderer.capabilities.maxTextureSize = Math.min(renderer.capabilities.maxTextureSize, lim * 2);
}
export const limiteTexturas = renderer => LIMITES.get(renderer) || 0;

// Medidas con las que se sube una foto, o null si cabe tal cual. REPITE: THREE.RepeatWrapping y MirroredRepeatWrapping
const REPITE = [1000, 1002];
export function medidaFoto(t, ancho, alto, lim) {
  if (!(lim > 0)) return null;
  const tope = REPITE.includes(t.wrapS) && REPITE.includes(t.wrapT) ? lim : lim * 2, mayor = Math.max(ancho, alto);
  if (mayor <= tope) return null;
  return { ancho: Math.max(1, Math.round(ancho * tope / mayor)), alto: Math.max(1, Math.round(alto * tope / mayor)) };
}

export function soltarGraficos(renderer) {
  if (!renderer || soltados.has(renderer)) return;
  soltados.add(renderer); // la pérdida que viene ahora es la nuestra: no hay que avisar
  try { renderer.forceContextLoss(); } catch (e) { /* ya estaba perdido */ }
}
export const graficosSoltados = renderer => soltados.has(renderer);

// Qué hacer tras quedarse sin gráfica. antes: { n, cuando } de la vez anterior (o null). oculta: la página estaba en
// segundo plano, donde el sistema la retira aunque sobre memoria.
//  → { n, cuando, que: 'repetir' | 'ligero' | 'baja' | 'parar' }
export const PLAZO = 10 * 60 * 1000; // pérdidas más separadas que esto no tienen que ver
export function trasPerder(antes, ahora, oculta) {
  const n = antes && ahora - antes.cuando < PLAZO ? antes.n : 0;
  if (oculta) return { n, cuando: ahora, que: 'repetir' };
  return { n: n + 1, cuando: ahora, que: ['ligero', 'baja'][n] || 'parar' };
}
