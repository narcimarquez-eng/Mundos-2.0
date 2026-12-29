// Sube las texturas a la gráfica sin parar la página: las fotos se descomprimen antes, varias a la vez y fuera del hilo
// principal (createImageBitmap). Si se deja a Three.js, cada JPG o WebP se descomprime al subirlo, uno detrás de otro.
//   const cola = new ColaTexturas(texturas);   empieza ya a descomprimir (mientras se compilan los programas, por ejemplo)
//   await cola.subir(renderer, ceder);
// La textura se queda con su imagen original; el mapa de bits solo vive hasta que se sube.
import { limiteTexturas, medidaFoto } from './memoria-grafica.js';

const A_LA_VEZ = 10; // descomprimidas y sin subir: 4 MB por cada foto de 1024 × 1024

const lista = t => !(t.isRenderTargetTexture || t.isVideoTexture || t.isDepthTexture || !t.version || !t.image || Array.isArray(t.image) || t.image.complete === false || !(t.image.width > 0));
// Solo fotos propias o incrustadas: las de otra web podrían descargarse dos veces
export function adelantable(t, origen) {
  const im = t.image, src = im && im.tagName === 'IMG' && (im.currentSrc || im.src);
  if (!src || t.premultiplyAlpha || im.width * im.height < 65536 || im.width > 4096 || im.height > 4096) return null;
  return /^(data:image\/(jpeg|png|webp)|blob:)/.test(src) || src.startsWith(origen + '/') && !/\.svg(\?|$)/i.test(src) ? src : null;
}

export class ColaTexturas {
  // renderer: para respetar su límite de tamaño (limitarTexturas), si lo tiene
  constructor(texturas, renderer) {
    const lim = renderer ? limiteTexturas(renderer) : 0;
    const puede = typeof createImageBitmap === 'function' && typeof fetch === 'function';
    this.trabajos = [...texturas].filter(lista).map(t => ({ t, src: puede ? adelantable(t, location.origin) : null, mapa: null }));
    for (const j of this.trabajos) {
      const im = j.t.image; j.bits = typeof ImageBitmap === 'function' && im instanceof ImageBitmap; // los .glb traen las suyas ya descomprimidas
      if (j.src || j.bits) j.medida = medidaFoto(j.t, im.width, im.height, lim);
    }
    // la misma foto en varias texturas se sube una sola vez: basta con descomprimirla para la primera
    const vistas = new Set();
    for (const j of this.trabajos) { const k = j.t.source.uuid + (j.t.flipY ? 'v' : ''); if (vistas.has(k)) j.src = null; vistas.add(k); }
    this.siguiente = 0; this.vivos = 0;
    this._llenar();
  }
  _llenar() {
    while (this.vivos < A_LA_VEZ && this.siguiente < this.trabajos.length) {
      const j = this.trabajos[this.siguiente++];
      if (j.bits && j.medida) {
        this.vivos++;
        j.mapa = createImageBitmap(j.t.image, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: j.medida.ancho, resizeHeight: j.medida.alto, resizeQuality: 'medium' }).catch(() => null);
      }
      if (!j.src) continue;
      this.vivos++;
      j.mapa = fetch(j.src, { cache: 'force-cache' }).then(r => (r.ok ? r.blob() : Promise.reject(new Error(r.status))))
        .then(b => createImageBitmap(b, Object.assign({ imageOrientation: j.t.flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' },
          j.medida && { resizeWidth: j.medida.ancho, resizeHeight: j.medida.alto, resizeQuality: 'medium' })))
        .catch(() => null); // se sube como siempre
    }
  }
  // testigo(nombre): se le avisa antes de cada una (js/diagnostico-grafico.js)
  async subir(renderer, ceder, testigo) {
    let t0 = performance.now();
    for (const j of this.trabajos) {
      const m = j.mapa && await j.mapa, fuente = j.t.source, original = fuente.data, d = j.medida || { ancho: original && original.width, alto: original && original.height };
      if (m && m.width === d.ancho && m.height === d.alto) fuente.data = m;
      if (testigo) testigo(`textura ${d.ancho}×${d.alto} ${j.t.name || String((original && original.src) || '').slice(-40)}`);
      try { renderer.initTexture(j.t); } finally { fuente.data = original; }
      if (m) m.close();
      if (j.mapa) { j.mapa = null; this.vivos--; }
      this._llenar();
      if (performance.now() - t0 > 12) { await ceder(); t0 = performance.now(); }
    }
  }
}
