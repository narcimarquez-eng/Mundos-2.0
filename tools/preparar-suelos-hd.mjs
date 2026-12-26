// Descarga de Poly Haven (CC0) las fotos de hierba seca, tierra y grava del suelo y las deja listas en
// assets/texturas/terreno_hd/ (512 px, foto + mapa normal). Uso: node tools/preparar-suelos-hd.mjs [nombre…]
// Las `camino_*` son solo de los caminos (js/suelos.js, CAPAS 12, 13 y 15).
// La hierba verde sigue con su foto: las de Poly Haven (grass_ground, leafy_grass…) se ven borrosas de cerca.
//   media:    color medio final. js/suelos.js y js/pradera.js cuentan con él: si lo cambias, compara capturas.
//   tinte:    0 = colores de la foto, 1 = un solo tono
//   aplanar:  cuánto se quitan las manchas grandes, que son lo que delata la repetición
//   contraste: del detalle fino
import sharp from 'sharp';
const N = 512, DIR = 'assets/texturas/terreno_hd/';
const FOTOS = {
  hierba_seca: { id: 'withered_grass',   media: [124, 118, 74],  tinte: 0.35, aplanar: 0.8, contraste: 1.1 },
  tierra:      { id: 'brown_mud_dry',    media: [106, 82, 58],   tinte: 0.1,  aplanar: 0.7, contraste: 1.0 },
  grava:       { id: 'floor_pebbles_01', media: [112, 105, 93],  tinte: 0.3,  aplanar: 0.7, contraste: 1.0 },
  camino_adoquin: { id: 'cobblestone_floor_08', media: [116, 108, 95], tinte: 0.35, aplanar: 0.6, contraste: 1.0 },
  camino_losas:   { id: 'grey_stone_path',      media: [118, 109, 95], tinte: 0.2,  aplanar: 0.6, contraste: 1.1 },
  camino_grava:   { id: 'dry_river_pebbles',    media: [120, 111, 96], tinte: 0.55, aplanar: 0.8, contraste: 0.8 },
  hojarasca:   { id: 'forest_leaves_03', media: [104, 84, 56],   tinte: 0.25, aplanar: 0.7, contraste: 0.9 } // bajo los árboles (js/detalle-suelo.js)
};
const solo = process.argv.slice(2);
const bajar = async (id, mapa) => {
  const r = await fetch(`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${id}/${id}_${mapa}_1k.jpg`);
  if (!r.ok) throw new Error(`${id} ${mapa}: HTTP ${r.status}`);
  return sharp(Buffer.from(await r.arrayBuffer())).removeAlpha().toColourspace('srgb').resize(N, N, { kernel: 'lanczos3' });
};
const lum = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114;
// Media en un cuadrado que da la vuelta por los bordes: la textura sigue repitiéndose sin costura
function suavizar(a, radio) {
  const eje = (src, paso, salto) => {
    const o = new Float32Array(N * N), n = 2 * radio + 1;
    for (let f = 0; f < N; f++) {
      const en = i => src[f * salto + ((i + N) % N) * paso]; let s = 0;
      for (let i = -radio; i <= radio; i++) s += en(i);
      for (let i = 0; i < N; i++) { o[f * salto + i * paso] = s / n; s += en(i + radio + 1) - en(i - radio); }
    }
    return o;
  };
  for (let k = 0; k < 2; k++) a = eje(eje(a, 1, N), N, 1);
  return a;
}
for (const [nombre, f] of Object.entries(FOTOS)) {
  if (solo.length && !solo.includes(nombre)) continue;
  const px = await (await bajar(f.id, 'diff')).raw().toBuffer(), n = N * N;
  const l = new Float32Array(n), m = [0, 0, 0];
  for (let k = 0; k < n; k++) { l[k] = lum(px[k * 3], px[k * 3 + 1], px[k * 3 + 2]); for (let c = 0; c < 3; c++) m[c] += px[k * 3 + c] / n; }
  const lm = lum(...m), grande = suavizar(l, 40), sale = new Float32Array(n * 3), ms = [0, 0, 0];
  for (let k = 0; k < n; k++) {
    const nivel = grande[k] ** f.aplanar * lm ** (1 - f.aplanar), base = lm * (grande[k] / nivel);
    const q = Math.max(0.05, (base + (l[k] - grande[k]) * (lm / nivel) * f.contraste) / lm); // luz relativa a la media
    for (let c = 0; c < 3; c++) {
      const foto = px[k * 3 + c] / Math.max(4, l[k]) * lm / m[c]; // tono del píxel respecto al tono medio
      ms[c] += (sale[k * 3 + c] = f.media[c] * q * (f.tinte + (1 - f.tinte) * foto)) / n;
    }
  }
  const b = Buffer.alloc(n * 3);
  for (let k = 0; k < n * 3; k++) b[k] = Math.max(0, Math.min(255, Math.round(sale[k] * f.media[k % 3] / ms[k % 3])));
  const a = await sharp(b, { raw: { width: N, height: N, channels: 3 } }).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toFile(DIR + nombre + '.jpg');
  const z = await (await bajar(f.id, 'nor_gl')).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toFile(DIR + nombre + '_n.jpg');
  console.log(nombre, f.id, a.size, z.size);
}
