// Reduce los triángulos de un .glb sin tocar materiales ni texturas, con el simplificador de meshoptimizer que trae three.
// Uso: node tools/aligerar-glb.mjs <archivo.glb> <triángulos por pieza> [salida.glb]
// Hazlo con todo modelo que se repita mucho (farolas, vallas…): cada copia dibuja sus triángulos otra vez, y otra en las sombras.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

const TIPO = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

// glb: Buffer. Las piezas con menos de `tope` triángulos se quedan igual. Devuelve { glb, piezas: [{ antes, ahora, error }] } (error: metros)
export async function aligerarGLB(glb, tope) {
  await MeshoptSimplifier.ready;
  const n = glb.readUInt32LE(12), json = JSON.parse(glb.subarray(20, 20 + n)), bin = glb.subarray(28 + n);
  if (json.buffers.length !== 1 || (json.extensionsUsed || []).some(e => /meshopt|draco/i.test(e))) throw new Error('Solo .glb sin comprimir y con un buffer');
  const trozo = v => bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), usos = new Map(), nuevos = new Map(), piezas = [];
  const leer = i => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], C = TIPO[a.componentType], k = N[a.type], paso = v.byteStride || k * C.BYTES_PER_ELEMENT;
    if (paso !== k * C.BYTES_PER_ELEMENT) throw new Error('Atributos entrelazados: no compatible');
    const b = trozo(v), o = b.byteOffset + (a.byteOffset || 0);
    return new C(b.buffer.slice(o, o + a.count * paso));
  };
  for (const p of json.meshes.flatMap(m => m.primitives)) for (const i of [p.indices, ...Object.values(p.attributes)]) usos.set(i, (usos.get(i) || 0) + 1);
  for (const p of json.meshes.flatMap(m => m.primitives)) {
    const antes = p.indices == null ? 0 : json.accessors[p.indices].count / 3;
    if (antes <= tope) continue;
    if (p.targets || [p.indices, ...Object.values(p.attributes)].some(i => usos.get(i) > 1)) throw new Error('Piezas con datos compartidos o deformables: no compatible');
    const ind = Uint32Array.from(leer(p.indices)), pos = leer(p.attributes.POSITION), nor = p.attributes.NORMAL != null && leer(p.attributes.NORMAL), uv = p.attributes.TEXCOORD_0 != null && leer(p.attributes.TEXCOORD_0);
    const k = (nor ? 3 : 0) + (uv ? 2 : 0), extra = new Float32Array(pos.length / 3 * k);
    for (let i = 0; i < pos.length / 3; i++) { if (nor) extra.set(nor.subarray(i * 3, i * 3 + 3), i * k); if (uv) extra.set(uv.subarray(i * 2, i * 2 + 2), i * k + (nor ? 3 : 0)); }
    const pesos = [...(nor ? [0.3, 0.3, 0.3] : []), ...(uv ? [0.5, 0.5] : [])];
    const [r, error] = MeshoptSimplifier.simplifyWithAttributes(ind, pos, 3, extra, k, pesos, null, Math.floor(tope) * 3, 1, ['Prune']);
    const [mapa, vertices] = MeshoptSimplifier.compactMesh(r); // r queda renumerado
    nuevos.set(p.indices, vertices < 65536 ? Uint16Array.from(r) : r);
    for (const i of Object.values(p.attributes)) {
      const a = leer(i), c = N[json.accessors[i].type], s = new a.constructor(vertices * c);
      mapa.forEach((v, d) => { if (v < vertices) s.set(a.subarray(d * c, d * c + c), v * c); });
      nuevos.set(i, s);
    }
    piezas.push({ antes, ahora: r.length / 3, error: error * MeshoptSimplifier.getScale(pos, 3) });
  }
  if (!piezas.length) return { glb, piezas };
  // Cada dato, en su propio trozo de un buffer nuevo
  const partes = [], vistas = []; let largo = 0;
  const poner = (b, target) => { const h = (4 - largo % 4) % 4; partes.push(Buffer.alloc(h), b); largo += h; vistas.push({ buffer: 0, byteOffset: largo, byteLength: b.length, ...(target ? { target } : {}) }); largo += b.length; return vistas.length - 1; };
  const indices = new Set(json.meshes.flatMap(m => m.primitives.map(p => p.indices)));
  json.accessors.forEach((a, i) => {
    const d = nuevos.get(i) || leer(i), c = N[a.type];
    a.bufferView = poner(Buffer.from(d.buffer, d.byteOffset, d.byteLength), indices.has(i) ? 34963 : 34962); delete a.byteOffset; a.count = d.length / c;
    if (indices.has(i)) a.componentType = d instanceof Uint32Array ? 5125 : d instanceof Uint16Array ? 5123 : 5121;
    if (a.min) for (let q = 0; q < c; q++) { let x = Infinity, y = -Infinity; for (let j = q; j < d.length; j += c) { x = Math.min(x, d[j]); y = Math.max(y, d[j]); } a.min[q] = x; a.max[q] = y; }
  });
  for (const img of json.images || []) if (img.bufferView != null) img.bufferView = poner(Buffer.from(trozo(json.bufferViews[img.bufferView])));
  json.bufferViews = vistas; json.buffers = [{ byteLength: largo }];
  const rell = (b, c) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)]), u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32LE(x, i * 4)); return b; };
  const J = rell(Buffer.from(JSON.stringify(json)), 0x20), B = rell(Buffer.concat(partes), 0);
  return { glb: Buffer.concat([u32(0x46546C67, 2, 28 + J.length + B.length), u32(J.length, 0x4E4F534A), J, u32(B.length, 0x004E4942), B]), piezas };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , entrada, tope, salida = entrada] = process.argv, r = await aligerarGLB(fs.readFileSync(entrada), Number(tope));
  fs.writeFileSync(salida, r.glb);
  for (const p of r.piezas) console.log(`${p.antes} → ${p.ahora} triángulos, desvío ${(p.error * 1000).toFixed(1)} mm`);
  console.log(salida, (r.glb.length / 1024).toFixed(0), 'KB');
}
