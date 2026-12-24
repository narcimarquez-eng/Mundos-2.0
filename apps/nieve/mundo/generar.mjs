// Hace montana.blueprint.json a partir de la pista (js/pista.js):  node apps/nieve/mundo/generar.mjs
// Si cambias el trazado o las cotas hay que volver a ejecutarlo: el relieve se levanta alrededor de la pista.
import fs from 'node:fs';
import { LARGO, META, TRAZA, cota, enPista } from '../js/pista.js';

const TAM = 640, N = 161, red = v => Math.round(v * 100) / 100, paso = TAM / (N - 1);
const suave = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lejos = (x, z) => Math.min(...TRAZA.map(([a, b]) => Math.hypot(a - x, b - z)));
const ruido = (x, z) => Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.037) + 0.5 * Math.sin(x * 0.091 - z * 0.083 + 2) + 0.3 * Math.cos(x * 0.17 + z * 0.14);
function altura(x, z) {
  let sw = 0, sh = 0, dm = 1e9;
  for (let s = 0; s <= LARGO; s += 2) { const [a, b] = TRAZA[s], d2 = (a - x) ** 2 + (b - z) ** 2, w = 1 / (d2 + 3) ** 3; sw += w; sh += w * cota(s); dm = Math.min(dm, d2); }
  const d = Math.sqrt(dm);
  return sh / sw + suave(8, 24, d) * 4.5 + suave(12, 60, d) * (3 + 3.5 * ruido(x, z)) + suave(60, 240, d) * 46;
}
const heights = Array.from({ length: N }, (_, j) => Array.from({ length: N }, (_, i) => red(altura(-TAM / 2 + i * paso, -TAM / 2 + j * paso))));

// Bosques a los lados, sin pisar la pista
const pois = []; let n = 0;
for (let s = 40; s < LARGO - 10; s += 46) for (const l of [-1, 1]) {
  const r = 17 + (n * 7) % 8, p = enPista(s, l * (r + 15)), x = red(p.x), z = red(p.z);
  if (lejos(x, z) > r + 11 && Math.abs(x) < 290 && Math.abs(z) < 290 && pois.every(q => Math.hypot(q.pos.x - x, q.pos.z - z) > r + q.radius - 6)) pois.push({ id: 'bosque_' + ++n, type: 'forest', pos: { x, z }, radius: r, density: 0.34 });
}
const junto = (s, u) => { const p = enPista(s, u); return { x: red(p.x), z: red(p.z) }; };
pois.push(
  { id: 'refugio', type: 'house', pos: junto(4, 20), rotation: 90 }, { id: 'cabana', type: 'house', pos: junto(META + 18, -22), rotation: 270 },
  { id: 'hoguera', type: 'campfire', pos: junto(META + 24, 13) },
  { id: 'renos', type: 'wildlife', species: 'reno', count: 4, pos: junto(222, 20), radius: 7, temper: 'tame' },
  { id: 'ibices', type: 'wildlife', species: 'ibice', count: 3, pos: junto(425, -20), radius: 6, temper: 'tame' },
  { id: 'liebres', type: 'wildlife', species: 'liebre', count: 3, pos: junto(META + 10, 16), radius: 5, temper: 'tame' }
);
const m = TAM / 2;
const bp = {
  name: 'Manuel en la nieve', size: TAM, res: 257, biome: 'nevado', skyboxPreset: 'dynamic_day', rockStyle: 'snowy', mapEdge: 'mountains',
  atmosphere: { timeOfDay: 11, sunAzimuth: 60, exposure: 1.12, sunIntensity: 1.35, ambientLight: 1, fogDensity: 0.06, clouds: 0.3, weather: 'clear' },
  terrain: { preset: 'plains', seed: 5, reliefScale: 0.4, zones: [{ mode: 'heightmap', pos: { x: 0, z: 0 }, size: TAM, soft: 0, heights }] },
  pois, paint: [{ material: 'snow', vegetation: 'none', area: [[-m, -m], [m, -m], [m, m], [-m, m]], soft: 0 }],
  grassDensity: 0, wildPlants: 0
};
const { heights: h, ...zona } = bp.terrain.zones[0]; bp.terrain.zones[0] = { ...zona, heights: '@@' };
fs.writeFileSync(new URL('montana.blueprint.json', import.meta.url), JSON.stringify(bp, null, 1).replace('"@@"', '[\n' + h.map(f => JSON.stringify(f)).join(',\n') + ']') + '\n');
console.log('pista', LARGO, 'm; bosques', n);
