// Prepara un aldeano de Salón 3D (unas 36 piezas sueltas de color liso, sin esqueleto) para el juego: cuatro mallas con
// el color por vértice y un solo material. Los nodos Cuerpo, Cabeza, BrazoD y BrazoI tienen el origen en su articulación,
// para animarlos por código (js/vecinos.js). Añade una oclusión suave hacia abajo y hacia dentro de los pliegues.
// Uso (con las dependencias de ../comprimir-modelo.mjs): node unir.mjs entrada.glb salida.glb
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [entrada, salida] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(entrada);
const CABEZA = /Cabeza|Oreja|Ojo|Nariz|Bigote|Patilla|Pelo|Sombrero|Mono|Panuelo|Ceja|Barba/;
const piezas = doc.getRoot().listNodes().filter(n => n.getMesh()).map(n => ({ n, nombre: n.getName(), m: n.getWorldMatrix() }));
const centro = p => [p.m[12], p.m[13], p.m[14]];
const hombro = [0, 1].map(k => centro(piezas.find(p => p.nombre.endsWith('_Hombro_' + k))));
// lo que lleva en la mano va con el brazo de su lado
const grupoDe = p => {
  if (CABEZA.test(p.nombre)) return 'Cabeza';
  const b = /_(Hombro|Brazo|Manga|Antebrazo|Mano)_([01])$/.exec(p.nombre);
  let k = b ? +b[2] : -1;
  if (/Vara|Baston|Cometa/.test(p.nombre)) { const x = piezas.find(q => /Vara$|Baston$|Cometa_Cana_L$/.test(q.nombre)).m[12]; k = Math.abs(x - hombro[0][0]) < Math.abs(x - hombro[1][0]) ? 0 : 1; }
  return k < 0 ? 'Cuerpo' : hombro[k][0] > 0 ? 'BrazoI' : 'BrazoD'; // mira a +Z: su izquierda es +X
};
const cuello = centro(piezas.find(p => p.nombre.endsWith('_Cuello')));
const pivote = { Cuerpo: [0, 0, 0], Cabeza: cuello, BrazoI: hombro.find(h => h[0] > 0), BrazoD: hombro.find(h => h[0] < 0) };
const out = new Document(), buf = out.createBuffer(), esc = out.createScene('Aldeano');
const mat = out.createMaterial('Aldeano').setRoughnessFactor(0.86).setMetallicFactor(0);
for (const g of Object.keys(pivote)) {
  const P = [], N = [], C = [], I = [], o = pivote[g];
  for (const p of piezas.filter(q => grupoDe(q) === g)) for (const pr of p.n.getMesh().listPrimitives()) {
    const pos = pr.getAttribute('POSITION'), nor = pr.getAttribute('NORMAL'), f = pr.getMaterial().getBaseColorFactor(), b0 = P.length / 3, m = p.m, v = [], n = [];
    const det = [[0, 1, 2], [4, 5, 6], [8, 9, 10]].map(c => c.reduce((s, k) => s + m[k] * m[k], 0));
    for (let i = 0; i < pos.getCount(); i++) {
      pos.getElement(i, v); nor.getElement(i, n);
      const w = [0, 1, 2].map(k => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k]);
      const q = [0, 1, 2].map(k => m[k] * n[0] / det[0] + m[4 + k] * n[1] / det[1] + m[8 + k] * n[2] / det[2]), l = Math.hypot(...q) || 1;
      P.push(w[0] - o[0], w[1] - o[1], w[2] - o[2]); N.push(q[0] / l, q[1] / l, q[2] / l);
      const ao = /Ojo/.test(p.nombre) ? 1 : (0.72 + 0.28 * Math.min(1, w[1] / 0.7)) * (q[1] / l < -0.3 ? 0.72 : 1);
      C.push(f[0] * ao, f[1] * ao, f[2] * ao);
    }
    for (const k of pr.getIndices().getArray()) I.push(b0 + k);
  }
  const at = (t, a) => out.createAccessor().setType(t).setArray(a).setBuffer(buf);
  const prim = out.createPrimitive().setMaterial(mat).setAttribute('POSITION', at('VEC3', new Float32Array(P))).setAttribute('NORMAL', at('VEC3', new Float32Array(N))).setAttribute('COLOR_0', at('VEC3', new Float32Array(C))).setIndices(at('SCALAR', new Uint16Array(I)));
  // la malla, en un nodo hijo: al cuantizar se le añade escala y desplazamiento, y el origen de la articulación no debe moverse
  esc.addChild(out.createNode(g).setTranslation(o).addChild(out.createNode(g + '_malla').setMesh(out.createMesh(g).addPrimitive(prim))));
  console.log(g, I.length / 3, 'triángulos', o.map(x => +x.toFixed(2)));
}
await io.write(salida, out);
