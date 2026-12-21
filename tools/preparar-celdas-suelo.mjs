// Saca del atlas de ambientCG (assets/terreno/atlas.jpg, 10 × 10 celdas de 256 px) las celdas que usa js/suelos.js,
// cada una en su archivo: así un mundo descarga unos KB del material que tiene y no 1,6 MB de atlas.
// Uso: node tools/preparar-celdas-suelo.mjs   (repítelo si añades otra celda «atlas: n» a CAPAS)
import fs from 'node:fs';
import sharp from 'sharp';
const fuente = fs.readFileSync('js/suelos.js', 'utf8');
const celdas = [...new Set([...fuente.matchAll(/\{ atlas: (\d+) \}/g)].map(m => +m[1]))];
for (const n of celdas) {
  const r = await sharp('assets/terreno/atlas.jpg').extract({ left: (n % 10) * 256, top: Math.floor(n / 10) * 256, width: 256, height: 256 })
    .webp({ lossless: true, effort: 6 }) // sin pérdida: el relieve del suelo se calcula a partir de estos píxeles
    .toFile(`assets/terreno/celda-${n}.webp`);
  console.log(`celda-${n}.webp`, r.size);
}
