// Los árboles lejanos y las capturas (js/vegetacion.js) y el tono de las copas (js/arboles-ez.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('ninguna especie multiplica verdes oscuros hasta quedarse negra', async () => {
  const THREE = await import('three');
  const { PRESETS_EZ_TREE } = await cargar('arboles-ez.js');
  const verde = l => l.reduce((a, h) => a + new THREE.Color(h).g, 0) / l.length;
  for (const [id, p] of Object.entries(PRESETS_EZ_TREE)) {
    if (id === 'arce_rojo') continue; // rojo a propósito
    const k = new THREE.Color(p.leaves.tint == null ? 0xffffff : p.leaves.tint).g * verde(p.tinteRango || ['#ffffff']) * verde(p.clusterColors || ['#ffffff']);
    assert.ok(k > 0.2, id + ': el verde de la foto se queda en el ' + Math.round(k * 100) + ' %');
  }
});

test('los árboles de la sierra solo se dibujan con la sierra a la vista, y una captura usa su propia cámara', async () => {
  const THREE = await import('three');
  const { Vegetacion } = await cargar('vegetacion.js');
  const v = new Vegetacion({ calidad: 'media', especies: {} }), malla = () => [new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial()];
  const esp = { alto: 10, ancho: 0.8, cerca: [malla(), malla()], medio: [malla(), malla()], impostor: { geo: malla()[0], mat: malla()[1] } };
  v.especies.set('x', Promise.resolve(esp));
  v.registrar('sierra', [{ e: 'x', x: 0, y: 0, z: -300, alto: 10, fondo: true }]);
  v.registrar('bosque', [{ e: 'x', x: 0, y: 0, z: -200, alto: 10 }, { e: 'x', x: 0, y: 0, z: 200, alto: 10 }]);
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
  cam.position.set(0, 5, 0); cam.updateMatrixWorld(true);
  await v.alDia(cam);
  assert.equal(v.resumen().lejos, 1, 'sin sierra: solo el del bosque');
  v.borde.value.set(100, 100); await v.alDia(cam);
  assert.equal(v.resumen().lejos, 2);
  cam.rotation.y = Math.PI; cam.updateMatrixWorld(true); await v.alDia(cam);
  assert.equal(v.resumen().lejos, 1, 'al girar, el de detrás');
});
