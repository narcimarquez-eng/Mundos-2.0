// Prepara para el juego las armas por grados de Armaduras-glb (piezas/weapon/121…280 y piezas/shield/53…91): menos triángulos, texturas en WebP y meshopt.
// Uso: con las dependencias de ../heroes (README), node hornear.mjs <Armaduras-glb> <carpeta de salida> [tema …]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'; import { dedup, prune, weld, simplifyPrimitive, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path'; // las fotos del menú: fotos.mjs
// los 20 temas, en el orden del estudio (cuatro por grado: D, C, B, A y SR). Los mismos nombres que TEMAS en js/arsenal.js
const TEMAS = ['recluta', 'hueso', 'bronce', 'norte', 'lobo', 'dunas', 'cruzado', 'vibora', 'leon', 'carmesi', 'jade', 'glaciar', 'dragon', 'cristal', 'tormenta', 'fenix', 'serafin', 'abismo', 'vacio', 'soberano'];
const TIPOS = { espada: k => ['weapon', 121 + k * 8], mandoble: k => ['weapon', 122 + k * 8], hojas: k => ['weapon', 123 + k * 8], baston: k => ['weapon', 127 + k * 8], arco: k => ['weapon', 128 + k * 8], escudo: k => ['shield', 53 + k * 2] };
const TOPE = 4200; // triángulos como mucho: se ven a tres metros
const [repo, salida, ...quieren] = process.argv.slice(2); fs.mkdirSync(salida, { recursive: true });
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
let total = 0;
for (const [k, tema] of TEMAS.entries()) if (!quieren.length || quieren.includes(tema)) for (const [tipo, cual] of Object.entries(TIPOS)) {
  const [carpeta, n] = cual(k), doc = await io.read(path.join(repo, 'piezas', carpeta, n + '.glb')), raiz = doc.getRoot(); doc.createExtension(EXTTextureWebP).setRequired(true);
  await doc.transform(weld());
  const prims = raiz.listMeshes().flatMap(m => m.listPrimitives()), tri = () => prims.reduce((s, p) => s + p.getIndices().getCount() / 3, 0), antes = tri();
  if (antes > TOPE) for (const p of prims) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: TOPE / antes, error: 0.012, lockBorder: false });
  for (const m of raiz.listMaterials()) for (const [t, lado, q] of [[m.getBaseColorTexture(), 512, 80], [m.getNormalTexture(), 256, 76], [m.getMetallicRoughnessTexture(), 256, 70], [m.getEmissiveTexture(), 256, 74]]) if (t && t.getMimeType() !== 'image/webp') t.setImage(await sharp(Buffer.from(t.getImage())).resize(lado, lado, { fit: 'inside', withoutEnlargement: true }).webp({ quality: q }).toBuffer()).setMimeType('image/webp');
  const quedan = Math.round(tri()); await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const b = await io.writeBinary(doc), f = path.join(salida, `${tema}-${tipo}.glb`); fs.writeFileSync(f, b); total += b.length;
  console.log(tema, tipo, antes, '->', quedan, Math.round(b.length / 1024) + ' KB');
}
console.log('total', (total / 1e6).toFixed(1), 'MB');
