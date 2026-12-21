// Comprime un .glb con esqueleto sin tocar su forma: no simplifica ni quita clips o huesos. Texturas a WebP y geometría
// y animaciones cuantizadas con meshopt (modelos.js ya usa MeshoptDecoder).
// Uso: npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp (en una
// carpeta aparte) y node comprimir-modelo.mjs entrada.glb salida.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, resample, textureCompress, quantize, meshopt, unpartition } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [entrada, salida] = process.argv.slice(2);
const doc = await io.read(entrada);
await doc.transform(
  dedup(), weld(), resample({ tolerance: 1e-5 }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 88 }),
  unpartition(),
  quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }),
  meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 })
);
await io.write(salida, doc);
