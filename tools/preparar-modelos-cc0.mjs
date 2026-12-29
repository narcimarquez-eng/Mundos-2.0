// Copia local de los modelos de Poly Haven (CC0) del catálogo curado: así se ven sin conexión y sin depender de su
// servidor. Descarga cada modelo a 1K y lo guarda en un solo archivo, assets/models/cc0/<id>.glb, con las texturas en WebP.
// Uso: node tools/preparar-modelos-cc0.mjs [carpeta de descargas]   (repítelo si añades un modelo a CURATED_CC0_CATALOG)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { aligerarGLB, anadirSombra } from './aligerar-glb.mjs';

// Modelos que se repiten decenas de veces en un mapa: triángulos por pieza
const LIGEROS = { street_lamp_01: 5000, boulder_01: 8000, namaqualand_boulder_02: 8000, rock_moss_set_01: 4000, rock_moss_set_02: 4000,
  wine_barrel_01: 3200, wooden_crate_01: 1800, wooden_lantern_01: 3000, wooden_picnic_table: 2500 };
// Y de estos, cuántos lleva la versión que solo se usa para su sombra
const SOMBRA = { street_lamp_01: 400, wine_barrel_01: 350, wooden_crate_01: 250, wooden_lantern_01: 300, painted_wooden_bench: 300, wooden_picnic_table: 400 };

const fuente = fs.readFileSync('js/asset-registry.js', 'utf8');
const lista = fuente.match(/MODELOS_LOCALES = new Set\(\[([\s\S]*?)\]\)/)[1];
const ids = [...lista.matchAll(/'([\w-]+)'/g)].map(m => m[1]);
const tmp = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'cc0-'));
const bajar = (url, f) => { // curl respeta el proxy del sistema
  if (!fs.existsSync(f)) { fs.mkdirSync(path.dirname(f), { recursive: true }); execFileSync('curl', ['-sfL', '-m', '90', '-A', 'Mozilla/5.0', '-o', f, url]); }
  return fs.readFileSync(f);
};
fs.mkdirSync('assets/models/cc0', { recursive: true });
let total = 0;
for (const id of ids) {
  const dir = path.join(tmp, id), g = JSON.parse(bajar(`https://api.polyhaven.com/files/${id}`, path.join(dir, 'files.json'))).gltf['1k'].gltf;
  const json = JSON.parse(bajar(g.url, path.join(dir, 'm.gltf')));
  const pieza = uri => { const inc = g.include[decodeURIComponent(uri)]; if (!inc || uri.includes('..')) throw new Error(`${id}: falta ${uri}`); return bajar(inc.url, path.join(dir, decodeURIComponent(uri))); };
  if (json.buffers.length !== 1) throw new Error(`${id}: se esperaba un solo buffer`);
  const trozos = [pieza(json.buffers[0].uri)];
  let largo = trozos[0].length;
  const anadir = b => { const hueco = (4 - largo % 4) % 4; trozos.push(Buffer.alloc(hueco), b); largo += hueco; json.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: b.length }); largo += b.length; return json.bufferViews.length - 1; };
  // Los mapas de relieve aguantan peor la compresión que el color
  const relieve = new Set((json.materials || []).filter(m => m.normalTexture).map(m => json.textures[m.normalTexture.index].source));
  for (const [i, img] of (json.images || []).entries()) {
    const bufferView = anadir(await sharp(pieza(img.uri)).webp({ quality: relieve.has(i) ? 92 : 84, effort: 6 }).toBuffer());
    json.images[i] = { name: img.name, mimeType: 'image/webp', bufferView };
  }
  for (const t of json.textures || []) { t.extensions = { EXT_texture_webp: { source: t.source } }; delete t.source; }
  if (json.textures) for (const k of ['extensionsUsed', 'extensionsRequired']) json[k] = [...new Set([...(json[k] || []), 'EXT_texture_webp'])];
  json.asset.copyright = `Poly Haven, CC0 (https://polyhaven.com/a/${id})`;
  json.buffers = [{ byteLength: largo }];
  const rell = (b, c) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)]);
  const J = rell(Buffer.from(JSON.stringify(json)), 0x20), B = rell(Buffer.concat(trozos), 0), u32 = (...n) => { const b = Buffer.alloc(n.length * 4); n.forEach((v, k) => b.writeUInt32LE(v, k * 4)); return b; };
  let glb = Buffer.concat([u32(0x46546C67, 2, 28 + J.length + B.length), u32(J.length, 0x4E4F534A), J, u32(B.length, 0x004E4942), B]);
  if (LIGEROS[id]) glb = (await aligerarGLB(glb, LIGEROS[id])).glb;
  if (SOMBRA[id]) glb = await anadirSombra(glb, SOMBRA[id]);
  fs.writeFileSync(`assets/models/cc0/${id}.glb`, glb); total += glb.length;
  console.log(`${id}.glb`, (glb.length / 1024).toFixed(0), 'KB');
}
console.log('Total', (total / 1048576).toFixed(1), 'MB');
