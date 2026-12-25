// Trae enemigos del kit (repositorio Enemigos-juveniles-, carpeta kit-web) al motor: comprime su modelo y apunta su ficha.
//   node tools/enemigos/traer.mjs <carpeta kit-web> gruben velkara …     (sin ids: rehace los que ya hay)
// Escribe assets/models/enemigos/<id>.glb (texturas WebP, malla y animaciones con meshopt; sin los clips que no se usan)
// y js/enemigos-kit-datos.js (nombre, medidas y su habilidad: no se edita a mano).
// Dependencias, en una carpeta aparte con una copia de este archivo si no están en el proyecto:
//   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, resample, textureCompress, meshopt, unpartition } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = process.env.MUNDOS || path.resolve(import.meta.dirname, '../..');
const DATOS = path.join(RAIZ, 'js/enemigos-kit-datos.js'), SALIDA = path.join(RAIZ, 'assets/models/enemigos');
const [kit, ...pedidos] = process.argv.slice(2);
const CLIPS = new Set(['Idle', 'Walk', 'Run', 'Attack', 'Hit', 'Death', 'SpecialSkill', 'JumpBite', 'Whirlwind']);
const fichas = JSON.parse(fs.readFileSync(path.join(kit, 'catalogo.json'), 'utf8')).enemigos;
const previos = fs.existsSync(DATOS) ? (await import('file://' + DATOS)).KIT : {};
const ids = pedidos.length ? pedidos : Object.keys(previos);

await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
fs.mkdirSync(SALIDA, { recursive: true });
for (const id of ids) {
  const f = fichas.find(x => x.id === id);
  if (!f) throw new Error(`El kit no tiene «${id}»`);
  const doc = await io.read(path.join(kit, f.archivos.medio)), raiz = doc.getRoot(), dura = {};
  for (const a of raiz.listAnimations()) {
    if (!CLIPS.has(a.getName())) { a.dispose(); continue; }
    dura[a.getName()] = Math.round(100 * Math.max(...a.listSamplers().map(s => s.getInput().getMax([])[0]))) / 100;
  }
  await doc.transform(prune(), dedup(), weld(), resample({ tolerance: 1e-4 }), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82, resize: [1024, 1024] }), unpartition(),
    meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
  const glb = await io.writeBinary(doc);
  fs.writeFileSync(path.join(SALIDA, id + '.glb'), glb);
  const h = f.habilidad;
  previos[id] = { nombre: f.nombre, titulo: f.titulo, rango: f.rango, elemento: f.elemento, alto: f.medidasM.alto, ancho: f.medidasM.ancho, clips: dura,
    habilidad: { nombre: h.nombre, dura: h.segundos, alcance: h.alcanceVisualM, origen: h.origen, escala: h.escala, capas: h.capas } };
  console.log(id, Math.round(glb.length / 1024) + ' KB', f.archivos.triangulos[0] + ' triángulos');
}
const lineas = Object.entries(previos).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
fs.writeFileSync(DATOS, `// Fichas de los enemigos del kit que ya están en el motor. Las escribe tools/enemigos/traer.mjs: no se editan a mano.\n// clips: segundos de cada animación. habilidad: su SpecialSkill; el golpe cae al 42 % (js/enemigos-kit.js).\nexport const KIT = {\n${lineas.join(',\n')}\n};\n`);
