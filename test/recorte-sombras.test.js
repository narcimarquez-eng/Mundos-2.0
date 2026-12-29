import test from 'node:test';
import assert from 'node:assert';
import * as THREE from 'three';
import { aligerarSombras, ajustarRecorte, cajaFuera, indiceBasto, porLosetas, tandas } from '../js/recorte-sombras.js';
import { partirEnLosetas, medirLosetas } from '../js/losetas-terreno.js';
import { unaPasada } from '../js/una-pasada.js';

const ordenados = (ix, pos) => {
  const r = [];
  for (let i = 0; i < ix.length; i += 3) r.push([0, 1, 2].map(k => [pos.getX(ix[i + k]), pos.getY(ix[i + k]), pos.getZ(ix[i + k])].map(v => v.toFixed(3)).join(',')).join('|'));
  return r.sort();
};

test('la versión basta quita triángulos y sigue ocupando lo mismo', () => {
  const g = new THREE.SphereGeometry(3, 64, 48), b = indiceBasto(g, 0.25), p = g.attributes.position;
  assert.ok(b.length > 0 && b.length < g.index.count * 0.8);
  const caja = new THREE.Box3(), v = new THREE.Vector3();
  for (const i of b) caja.expandByPoint(v.fromBufferAttribute(p, i));
  assert.ok(caja.getSize(v).x > 5.5 && v.y > 5.5 && v.z > 5.5);
  assert.strictEqual(indiceBasto(new THREE.BoxGeometry(0.02, 0.02, 0.02).translate(0.1, 0.1, 0.1), 0.25).length, 0);
});

test('las losetas llevan todos los triángulos, una sola vez', () => {
  const g = new THREE.PlaneGeometry(100, 100, 40, 40).rotateX(-Math.PI / 2), l = porLosetas(g, 16);
  assert.ok(l.tramos.length > 30);
  assert.deepStrictEqual(ordenados(l.indice, g.attributes.position), ordenados(Array.from(g.index.array), g.attributes.position));
  assert.strictEqual(l.tramos.reduce((a, t) => a + t.n, 0), g.index.count);
});

test('las tandas cubren lo que cae dentro sin pasar del máximo', () => {
  const tramos = Array.from({ length: 20 }, (_, i) => ({ desde: i * 30, n: 30, caja: i }));
  const dentro = i => i % 3 === 0;
  const r = tandas(tramos, dentro, 4);
  assert.strictEqual(r.length, 4);
  for (const t of tramos) if (dentro(t.caja)) assert.ok(r.some(q => q.desde <= t.desde && q.fin >= t.desde + t.n));
  assert.deepStrictEqual(tandas(tramos, () => false), []);
});

test('una pieza alargada se descarta por su caja aunque su esfera toque el mapa', () => {
  const luz = new THREE.DirectionalLight(); luz.position.set(0, 100, 0.001);
  const c = luz.shadow.camera; c.left = c.bottom = -20; c.right = c.top = 20; c.near = 1; c.far = 300; c.updateProjectionMatrix();
  luz.updateMatrixWorld(); luz.target.updateMatrixWorld(); luz.shadow.updateMatrices(luz);
  const m = new THREE.Mesh(new THREE.BoxGeometry(200, 4, 4)); m.position.set(0, 0, 60); m.updateMatrixWorld();
  const f = luz.shadow.getFrustum();
  assert.strictEqual(m.intersectsFrustum(f), true);
  ajustarRecorte(luz); ajustarRecorte(luz);
  assert.strictEqual(m.intersectsFrustum(f), false);
  m.position.z = 21; m.updateMatrixWorld();
  assert.strictEqual(m.intersectsFrustum(f), true);
  m.position.z = 40; m.rotation.y = Math.PI / 2; m.updateMatrixWorld();
  assert.strictEqual(cajaFuera(f.planes, m.geometry.boundingBox, m.matrixWorld, 4), false);
});

test('cada cascada dibuja su versión y la pieza queda como estaba', () => {
  const g = new THREE.TorusGeometry(40, 1, 48, 1000).rotateX(Math.PI / 2), n = g.index.count;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); m.castShadow = true;
  const raiz = new THREE.Group(); raiz.add(m);
  assert.strictEqual(aligerarSombras(raiz), 1);
  assert.strictEqual(aligerarSombras(raiz), 0);
  assert.strictEqual(g.drawRange.count, n);
  const camara = (medio, nivel) => { const c = new THREE.OrthographicCamera(-medio, medio, medio, -medio, 1, 300); c.position.set(40, 100, 0); c.lookAt(40, 0, 0); c.updateMatrixWorld(); if (nivel) c.userData.sombraBasta = nivel; return c; };
  const dibujado = c => { let t = 0; const r = { renderBufferDirect() { t += g.drawRange.count; } }; m.onBeforeShadow(r, m, null, c, g, null, null); t += Math.max(0, g.drawRange.count); m.onAfterShadow(r, m, null, c, g, null, null); assert.deepStrictEqual(g.drawRange, { start: 0, count: n }); return t; };
  const cerca = dibujado(camara(12)), media = dibujado(camara(120, 1)), lejos = dibujado(camara(300, 2));
  assert.ok(cerca > 0 && cerca < n * 0.6, 'la cercana, solo sus losetas');
  assert.ok(media < n && lejos < media * 0.9);
  const k = g.clone();
  assert.ok(k.userData.sombras && k.drawRange.count === n && k.index.count === g.index.count, 'una copia sigue sirviendo');
  assert.strictEqual(JSON.stringify(g.userData).includes('sombras'), false);
});

test('no toca lo que no debe: hojas con recorte, piezas pequeñas ni las marcadas', () => {
  const raiz = new THREE.Group(), pon = (geo, mat, u) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; Object.assign(m.userData, u); raiz.add(m); };
  pon(new THREE.SphereGeometry(3, 80, 60), new THREE.MeshStandardMaterial({ alphaTest: 0.5 }));
  pon(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  pon(new THREE.SphereGeometry(3, 80, 60), new THREE.MeshStandardMaterial(), { sombraCompleta: true });
  assert.strictEqual(aligerarSombras(raiz), 0);
});

test('lo transparente de dos caras sin profundidad va en una pasada', () => {
  const raiz = new THREE.Group(), mat = o => { const m = new THREE.MeshBasicMaterial(Object.assign({ transparent: true, side: THREE.DoubleSide, depthWrite: false }, o)); raiz.add(new THREE.Mesh(new THREE.PlaneGeometry(), m)); return m; };
  const a = mat(), b = mat({ depthWrite: true }), c = mat(); c.userData.dosPasadas = true;
  assert.strictEqual(unaPasada(raiz), 1);
  assert.deepStrictEqual([a, b, c].map(m => m.forceSinglePass), [true, false, false]);
});

test('el terreno partido solo pide las losetas que ve la cámara, y al cambiar las alturas sus cajas se ponen al día', () => {
  const g = new THREE.PlaneGeometry(768, 768, 96, 96).rotateX(-Math.PI / 2), todo = g.index.count, antes = ordenados(Array.from(g.index.array), g.attributes.position), malla = new THREE.Mesh(g); assert.ok(partirEnLosetas(malla) > 200);
  assert.deepStrictEqual(ordenados(Array.from(g.index.array), g.attributes.position), antes);
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000); cam.position.set(0, 3, 0); cam.updateMatrixWorld(); cam.lookAt(80, 0, -60); cam.updateMatrixWorld(); let n = 0; const suya = new THREE.Matrix3().getNormalMatrix(cam.matrixWorldInverse), r = { renderBufferDirect: () => { n += g.drawRange.count; assert.deepStrictEqual(malla.normalMatrix.elements, suya.elements); } };
  malla.onBeforeRender(r, null, cam, g, null); n += g.drawRange.count; malla.onAfterRender(r, null, cam, g);
  assert.ok(n > todo * 0.1 && n < todo * 0.6, String(n / todo)); assert.strictEqual(g.drawRange.count, Infinity);
  cam.position.set(0, 3, -5000); cam.updateMatrixWorld(); malla.onBeforeRender(r, null, cam, g, null); assert.ok(g.drawRange.count < 0);
  g.attributes.position.setY(0, 90); medirLosetas(malla); assert.ok(malla.userData.losetas.some(t => t.caja.max.y === 90));
});
