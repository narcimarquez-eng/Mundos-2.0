// Láminas de los arbustos (js/arbustos.js): assets/arboles/arbustos.webp, 3×2 ramas con transparencia.
//   fila de arriba: fresno (avellano), roble (coscoja), pino (enebro) — las fotos de assets/arboles/leaves
//   fila de abajo:  retama, brezo (dibujados aquí) y majuelo (la rama de fresno con ramilletes blancos)
// Uso: node tools/preparar-arbustos.mjs
import sharp from 'sharp';
const L = 384, M = 6, DIR = new URL('../assets/arboles/', import.meta.url).pathname;
let s = 4711; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const de = l => l[Math.floor(r() * l.length)];
const punto = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;

// La foto recortada a su rama, a lo alto de la celda
const foto = async n => sharp(DIR + `leaves/${n}_color.png`).trim({ threshold: 8 }).resize(L - 2 * M, L - 2 * M, { fit: 'fill' }).extend({ top: M, bottom: M, left: M, right: M, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
const svg = c => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${L}">${c}</svg>`);

function retama() {
  let o = '', f = '';
  for (let i = 0; i < 46; i++) {
    const u = r() * 2 - 1, x0 = L / 2 + u * 20, x1 = L / 2 + u * L * 0.44, y1 = 14 + r() * 110 + Math.abs(u) * 70, xm = L / 2 + u * 50, ym = L * 0.55;
    o += `<path d="M${x0} ${L} Q${xm} ${ym} ${x1} ${y1}" fill="none" stroke="${de(['#4f6b2c', '#5d7a33', '#6b8a3c', '#456026'])}" stroke-width="${2.4 + r() * 2}" stroke-linecap="round"/>`;
    for (let k = 0; k < 9; k++) {
      const t = 0.4 + r() * 0.6, x = punto(x0, xm, x1, t), y = punto(L, ym, y1, t);
      if (r() < 0.5) f += `<g transform="translate(${x} ${y}) rotate(${r() * 360})"><ellipse rx="7.5" ry="4.6" fill="${de(['#d3b03a', '#dcbf55', '#c09a2c'])}"/><ellipse cx="3" cy="2" rx="4" ry="2.6" fill="#e6d07c"/></g>`;
      else o += `<ellipse cx="${x}" cy="${y}" rx="7" ry="2.6" transform="rotate(${r() * 180} ${x} ${y})" fill="${de(['#66853a', '#7a9947'])}"/>`;
    }
  }
  return svg(o + f);
}
function brezo() {
  let o = '';
  for (let i = 0; i < 40; i++) {
    const u = r() * 2 - 1, x0 = L / 2 + u * 60, x1 = L / 2 + u * L * 0.45, y1 = 12 + r() * 130 + Math.abs(u) * 50, xm = L / 2 + u * 95, ym = L * 0.6;
    o += `<path d="M${x0} ${L} Q${xm} ${ym} ${x1} ${y1}" fill="none" stroke="${de(['#5a4a34', '#6a573c'])}" stroke-width="2.6"/>`;
    for (let k = 0; k < 42; k++) {
      const t = k / 42, x = punto(x0, xm, x1, t) + (r() - 0.5) * 13, y = punto(L, ym, y1, t), flor = t > 0.5 + r() * 0.12;
      o += `<ellipse cx="${x}" cy="${y}" rx="${flor ? 4.6 : 5.4}" ry="${flor ? 3.6 : 1.9}" transform="rotate(${r() * 180} ${x} ${y})" fill="${flor ? de(['#8a5f80', '#9c7391', '#74506c', '#ab8aa2']) : de(['#4c5f35', '#5b6f3e', '#3f512d'])}"/>`;
    }
  }
  return svg(o);
}
// Ramilletes sobre las hojas de la rama (solo donde la foto tiene hoja)
async function majuelo(base) {
  const { data } = await sharp(base).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let o = '';
  for (let i = 0, n = 0; i < 900 && n < 30; i++) {
    const x = 20 + r() * (L - 40), y = 14 + r() * (L * 0.8); if (data[(Math.round(y) * L + Math.round(x)) * 4 + 3] < 200) continue; n++;
    for (let k = 0; k < 9; k++) { const a = r() * 6.28, d = r() * 15, fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d; o += [0, 1, 2, 3, 4].map(p => `<circle cx="${fx + Math.cos(p * 1.257) * 3.2}" cy="${fy + Math.sin(p * 1.257) * 3.2}" r="2.7" fill="${de(['#f2eee4', '#e6e0d2', '#fbf8f0'])}"/>`).join('') + `<circle cx="${fx}" cy="${fy}" r="1.5" fill="#c9b25a"/>`; }
  }
  return sharp(base).composite([{ input: svg(o) }]).png().toBuffer();
}
const fresno = await foto('ash'), celdas = [fresno, await foto('oak'), await foto('pine'), retama(), brezo(), await majuelo(fresno)];
const img = await sharp({ create: { width: L * 3, height: L * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(celdas.map((input, i) => ({ input, left: (i % 3) * L, top: Math.floor(i / 3) * L }))).raw().toBuffer();
// El color de las hojas se extiende por lo transparente: sin esto, al alejarse, el borde se vuelve negro
const W = L * 3, H = L * 2, N = W * H, lleno = new Uint8Array(N); let cola = [];
for (let i = 0; i < N; i++) if (img[i * 4 + 3] > 100) { lleno[i] = 1; cola.push(i); }
while (cola.length) { const sig = []; for (const i of cola) { const x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !lleno[j]) { lleno[j] = 1; for (let c = 0; c < 3; c++) img[j * 4 + c] = img[i * 4 + c]; sig.push(j); } } cola = sig; }
const i = await sharp(img, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, exact: true }).toFile(DIR + 'arbustos.webp');
console.log('arbustos.webp', i.width + '×' + i.height, Math.round(i.size / 1024) + ' KB');
