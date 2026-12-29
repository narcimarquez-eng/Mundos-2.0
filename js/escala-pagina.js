// Cuánto encoge el navegador la página para que quepa en la pantalla.
//
// Con «Sitio de ordenador» (o «Versión para ordenador») un móvil ignora el ancho que pide la página, finge uno de unos
// 980 píxeles y la enseña reducida. Una resolución calculada sobre ese ancho pide unas cinco veces más píxeles de los que
// se van a ver, y con varios búferes a ese tamaño la gráfica del móvil se para. Todo lo que fije un pixelRatio debe
// multiplicarlo por escalaPagina() (lo hacen resolverPixelRatio y crearMundo).

// ancho: el de la página; escala: visualViewport.scale; pantalla: { width, height } en píxeles CSS, solo en táctiles
export function calcularEscala({ ancho, alto, escala = 1, pantalla = null }) {
  let f = Math.min(1, escala || 1);
  if (pantalla && ancho > 0) {
    const largo = Math.max(pantalla.width, pantalla.height), corto = Math.min(pantalla.width, pantalla.height);
    const cabe = ancho > alto ? largo : corto;
    if (cabe > 0) f = Math.min(f, cabe / ancho);
  }
  return f > 0.97 ? 1 : Math.max(0.2, Math.round(f * 100) / 100); // un par de puntos son redondeos
}

let clave = '', valor = 1;
// Se queda con la menor escala vista en cada tamaño de página: ampliar con dos dedos no debe cambiar la resolución
export function escalaPagina() {
  if (typeof window === 'undefined' || !window.document || !window.document.documentElement) return 1;
  const d = window.document.documentElement, v = window.visualViewport, ancho = d.clientWidth, alto = d.clientHeight;
  const tactil = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const f = calcularEscala({ ancho, alto, escala: v ? v.scale : 1, pantalla: tactil ? window.screen : null });
  const k = ancho + 'x' + alto;
  valor = k === clave ? Math.min(valor, f) : f; clave = k;
  return valor;
}
