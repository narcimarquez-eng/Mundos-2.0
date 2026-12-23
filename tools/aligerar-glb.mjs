// Reduce los triángulos de un .glb sin tocar materiales ni texturas, con el simplificador de meshoptimizer que trae three.
// Uso: node tools/aligerar-glb.mjs <archivo.glb> <triángulos por pieza> [salida.glb] [triángulos de su sombra]
// Hazlo con todo modelo que se repita mucho (farolas, vallas…): cada copia dibuja sus triángulos otra vez, y otra en las sombras.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

const TIPO = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function empaquetarGLB(json, partes) {
  const rell = (b, c) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)]), u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32LE(x, i * 4)); return b; };
  const J = rell(Buffer.from(JSON.stringify(json)), 0x20), B = rell(Buffer.concat(partes), 0);
  return Buffer.concat([u32(0x46546C67, 2, 28 + J.length + B.length), u32(J.length, 0x4E4F534A), J, u32(B.length, 0x004E4942), B]);
}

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
    if (p.extras) delete p.extras.sombra; // se refería a los vértices de antes
    const antes = p.indices == null ? 0 : json.accessors[p.indices].count / 3;
    if (antes <= tope) continue;
    if (p.targets || [p.indices, ...Object.values(p.attributes)].some(i => usos.get(i) > 1)) throw new Error('Piezas con datos compartidos o deformables: no compatible');
    const ind = Uint32Array.from(leer(p.indices)), pos = leer(p.attributes.POSITION), nor = p.attributes.NORMAL != null && leer(p.attributes.NORMAL), uv = p.attributes.TEXCOORD_0 != null && leer(p.attributes.TEXCOORD_0);
    const k = (nor ? 3 : 0) + (uv ? 2 : 0), extra = new Float32Array(pos.length / 3 * k);
    for (let i = 0; i < pos.length / 3; i++) { if (nor) extra.set(nor.subarray(i * 3, i * 3 + 3), i * k); if (uv) extra.set(uv.subarray(i * 2, i * 2 + 2), i * k + (nor ? 3 : 0)); }
    const pesos = [...(nor ? [0.3, 0.3, 0.3] : []), ...(uv ? [0.5, 0.5] : [])];
    const meta = Math.floor(tope) * 3, simplificar = modo => MeshoptSimplifier.simplifyWithAttributes(ind, pos, 3, extra, k, pesos, null, meta, 1, modo);
    let [r, error] = simplificar(['Prune']);
    // Texturas a trozos sueltos (boulder_01): sin permiso para cruzar sus costuras no hay forma de simplificar bien
    if (r.length < meta * 0.8 || r.length > meta * 1.1) [r, error] = simplificar(['Permissive']);
    if (r.length < meta * 0.5) throw new Error('El simplificador se come el modelo: prueba con más triángulos');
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
  return { glb: empaquetarGLB(json, partes), piezas };
}

// Añade a cada pieza una versión mínima para su sombra (extras.sombra: el accessor de sus índices; la usa js/pieza-sencilla.js)
export async function anadirSombra(glb, tope) {
  await MeshoptSimplifier.ready;
  const n = glb.readUInt32LE(12), json = JSON.parse(glb.subarray(20, 20 + n)), bin = glb.subarray(28 + n), partes = [bin];
  let largo = bin.length;
  const leer = (i, k) => { const a = json.accessors[i], C = TIPO[a.componentType], o = bin.byteOffset + (json.bufferViews[a.bufferView].byteOffset || 0) + (a.byteOffset || 0); return new C(bin.buffer.slice(o, o + a.count * k * C.BYTES_PER_ELEMENT)); };
  for (const p of json.meshes.flatMap(m => m.primitives)) {
    if (p.indices == null || json.accessors[p.indices].count / 3 < tope * 2 || (p.extras && p.extras.sombra != null)) continue;
    const [r] = MeshoptSimplifier.simplify(Uint32Array.from(leer(p.indices, 1)), leer(p.attributes.POSITION, 3), 3, Math.floor(tope) * 3, 1, ['Permissive']);
    if (r.length < tope) throw new Error('La sombra se queda sin triángulos: pide más');
    const C = json.accessors[p.attributes.POSITION].count < 65536 ? Uint16Array : Uint32Array, d = C.from(r), h = (4 - largo % 4) % 4;
    partes.push(Buffer.alloc(h), Buffer.from(d.buffer)); largo += h;
    json.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: d.byteLength }); largo += d.byteLength;
    json.accessors.push({ bufferView: json.bufferViews.length - 1, componentType: C === Uint16Array ? 5123 : 5125, count: d.length, type: 'SCALAR' });
    p.extras = { ...p.extras, sombra: json.accessors.length - 1 };
  }
  json.buffers = [{ byteLength: largo }];
  return empaquetarGLB(json, partes);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , entrada, tope, salida = entrada, sombra] = process.argv, r = await aligerarGLB(fs.readFileSync(entrada), Number(tope));
  if (Number(sombra)) r.glb = await anadirSombra(r.glb, Number(sombra));
  fs.writeFileSync(salida, r.glb);
  for (const p of r.piezas) console.log(`${p.antes} → ${p.ahora} triángulos, desvío ${(p.error * 1000).toFixed(1)} mm`);
  console.log(salida, (r.glb.length / 1024).toFixed(0), 'KB');
}
