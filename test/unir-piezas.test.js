// Unión de piezas (js/unir-piezas.js) y reparto de briznas de la pradera (js/pradera.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const cargar = async () => ({ THREE: await import('three'), ...(await import(pathToFileURL(path.join(__dirname, '..', 'js', 'unir-piezas.js')).href)) });

// Área, volumen con signo y centro: iguales antes y después si no se pierde, mueve ni da la vuelta ninguna cara
function medidas(THREE, raiz) {
  raiz.updateMatrixWorld(true);
  const r = { mallas: 0, area: 0, vol: 0, c: new THREE.Vector3() };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3();
  raiz.traverse(o => {
    if (!o.isMesh) return;
    r.mallas++;
    const p = o.geometry.attributes.position, i = o.geometry.index, m = i ? i.count : p.count, espejo = o.matrixWorld.determinant() < 0;
    for (let k = 0; k < m; k += 3) {
      const v = [0, 1, 2].map(j => (i ? i.getX(k + j) : k + j));
      a.fromBufferAttribute(p, v[0]).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, v[1]).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(p, v[2]).applyMatrix4(o.matrixWorld);
      n.subVectors(b, a).cross(t.subVectors(c, a));
      const s = n.length() / 2;
      r.area += s; r.vol += (espejo ? -1 : 1) * a.dot(t.crossVectors(b, c)) / 6; r.c.addScaledVector(a.add(b).add(c), s / 3);
    }
  });
  return r;
}
function iguales(x, y) {
  const cerca = (p, q, q2) => assert.ok(Math.abs(p - q) < 1e-3 * Math.max(1, Math.abs(p)), `${q2}: ${p} ≠ ${q}`);
  cerca(x.area, y.area, 'área'); cerca(x.vol, y.vol, 'volumen'); for (const k of 'xyz') cerca(x.c[k], y.c[k], 'centro ' + k);
}

test('une las mallas con el mismo material y conserva la forma', async () => {
  const { THREE, unirPiezas } = await cargar();
  const raiz = new THREE.Group(), g = new THREE.Group(), m1 = new THREE.MeshStandardMaterial(), m2 = new THREE.MeshStandardMaterial();
  raiz.add(g); g.position.set(3, 1, -2); g.rotation.set(0.3, 1.1, 0.2);
  const pon = (geo, mat, x, esc = [1, 1, 1]) => { const m = new THREE.Mesh(geo, mat); m.position.x = x; m.rotation.y = x; m.scale.set(...esc); g.add(m); return m; };
  pon(new THREE.BoxGeometry(1, 2, 1), m1, 0); pon(new THREE.BoxGeometry(1, 2, 1).toNonIndexed(), m1, 2, [1, 3, 0.5]);
  pon(new THREE.CylinderGeometry(1, 1, 2, 8), m1, 5, [-1, 1, 1]); // reflejada: hay que dar la vuelta a las caras
  pon(new THREE.BoxGeometry(1, 1, 1), m2, 7);
  const antes = medidas(THREE, raiz), r = unirPiezas(raiz), despues = medidas(THREE, raiz);
  assert.deepStrictEqual(r, { antes: 3, despues: 1 });
  assert.strictEqual(antes.mallas, 4); assert.strictEqual(despues.mallas, 2);
  iguales(antes, despues);
});

test('lo móvil se une en su propio espacio y sigue moviéndose', async () => {
  const { THREE, unirPiezas } = await cargar();
  const crear = () => {
    const raiz = new THREE.Group(), hoja = new THREE.Group(), mat = new THREE.MeshStandardMaterial(), geo = new THREE.BoxGeometry(1, 1, 1);
    hoja.userData.movil = true; hoja.position.x = 2;
    for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(geo, mat); a.position.y = i; raiz.add(a); const b = new THREE.Mesh(geo, mat); b.position.y = i * 2; hoja.add(b); }
    raiz.add(hoja);
    return { raiz, hoja };
  };
  const A = crear(), B = crear();
  unirPiezas(B.raiz);
  assert.strictEqual(B.raiz.children.length, 2); assert.strictEqual(B.hoja.children.length, 1);
  for (const x of [A, B]) { x.hoja.rotation.z = 1.2; x.hoja.position.y = 4; }
  iguales(medidas(THREE, A.raiz), medidas(THREE, B.raiz));
});

test('no toca transparentes, sombras distintas, shaders propios, ocultas ni mallas con datos', async () => {
  const { THREE, unirPiezas } = await cargar();
  const raiz = new THREE.Group(), geo = new THREE.BoxGeometry(1, 1, 1);
  const par = (mat, f) => { for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(geo, mat); raiz.add(m); if (f) f(m, i); } };
  par(new THREE.MeshStandardMaterial({ transparent: true }));
  par(new THREE.MeshStandardMaterial(), (m, i) => { m.castShadow = !!i; });
  const propio = new THREE.MeshStandardMaterial(); propio.onBeforeCompile = () => {}; par(propio);
  par(new THREE.MeshStandardMaterial(), m => { m.visible = false; });
  par(new THREE.MeshStandardMaterial(), m => { m.userData.esTrigger = true; });
  par(new THREE.MeshStandardMaterial(), m => { m.userData.movil = true; });
  assert.deepStrictEqual(unirPiezas(raiz), { antes: 0, despues: 0 });
  assert.strictEqual(raiz.children.length, 12);
  propio.userData.unible = true;
  assert.deepStrictEqual(unirPiezas(raiz), { antes: 2, despues: 1 });
});

test('la mata se parte en base y detalle sin perder ni repetir triángulos, con flores enteras', async () => {
  global.window = { Escenario: global.Escenario || require('../js/escenario-core.js'), PraderaAtlasLib: null };
  const THREE = await import('three');
  const { partirMata } = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'pradera.js')).href);
  const g = new THREE.BufferGeometry(), fases = [];
  for (let brizna = 0; brizna < 6; brizna++) for (let v = 0; v < 6; v++) fases.push(v === 5 ? 1 : 0, brizna * 0.7);
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(36 * 3), 3));
  g.setAttribute('aBlade', new THREE.Float32BufferAttribute(fases, 2));
  g.setIndex([...Array(36).keys()]);
  const [base, detalle] = partirMata(g);
  assert.strictEqual(base.userData.nCompleta + detalle.userData.nCompleta, 36);
  assert.strictEqual(base.userData.nSencilla, 9); // un triángulo por brizna
  assert.strictEqual(base.drawRange.count, base.userData.nCompleta);
  const de = x => new Set(Array.from(x.index.array, i => Math.floor(i / 6)));
  assert.deepStrictEqual([...de(base)], [0, 2, 4]); assert.deepStrictEqual([...de(detalle)], [1, 3, 5]);
});
