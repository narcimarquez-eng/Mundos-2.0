// Recorte lejano (js/recorte-lejano.js) y turnos de las sombras en cascada (js/fotorrealismo.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

async function montar() {
  const THREE = await import('three');
  const { RecorteLejano } = await js('recorte-lejano.js');
  const scene = new THREE.Scene(), raiz = new THREE.Group(); scene.add(raiz);
  const caja = (t, z, padre = raiz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(t, t, t), new THREE.MeshBasicMaterial()); m.position.z = z; padre.add(m); return m; };
  const cam = new THREE.PerspectiveCamera(60, 2, 0.1, 5000);
  return { THREE, scene, raiz, caja, cam, rec: new RecorteLejano(scene, raiz) };
}
const visto = m => m.layers.mask !== 0;

test('oculta las piezas diminutas por la distancia y las devuelve al acercarse, sin tocar visible', async () => {
  const { scene, caja, cam, rec } = await montar();
  const cerca = caja(0.5, -10), lejos = caja(0.5, -400), torre = caja(20, -400);
  scene.updateMatrixWorld(true);
  rec.actualizar(cam, 'cinematografico', 0);
  assert.deepStrictEqual([cerca, lejos, torre].map(visto), [true, false, true]);
  assert.strictEqual(lejos.visible, true);
  cam.position.z = -380;
  rec.actualizar(cam, 'cinematografico', 0.01);
  assert.strictEqual(visto(lejos), true);
  assert.strictEqual(lejos.layers.mask, 1);
});

test('no toca instanciadas, mallas marcadas ni lo que está fuera de los elementos', async () => {
  const { THREE, scene, raiz, caja, cam, rec } = await montar();
  const marcada = caja(0.2, -900); marcada.userData.sinRecorte = true;
  const fuera = caja(0.2, -900, scene);
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial(), 2); inst.position.z = -900; raiz.add(inst);
  scene.updateMatrixWorld(true);
  rec.actualizar(cam, 'movil', 0);
  assert.deepStrictEqual([marcada, fuera, inst].map(visto), [true, true, true]);
});

test('un personaje con userData.recorte se oculta entero lejos o a la espalda, y no si está al lado', async () => {
  const { THREE, scene, caja, cam, rec } = await montar();
  const g = new THREE.Group(); g.userData.recorte = { radio: 2, distancia: { movil: 100, equilibrado: 130, cinematografico: 160 } }; scene.add(g);
  const a = caja(1, 0, g), b = caja(0.1, 0, g);
  let t = 0;
  const en = (z, perfil = 'cinematografico') => { g.position.z = z; scene.updateMatrixWorld(true); rec.actualizar(cam, perfil, t += 0.02); assert.strictEqual(visto(a), visto(b)); return visto(a); };
  assert.strictEqual(en(-120), true);
  assert.strictEqual(en(-120, 'movil'), false);
  assert.strictEqual(en(-200), false);
  assert.strictEqual(en(-150), false, 'holgura: no parpadea en el límite');
  assert.strictEqual(en(-130), true);
  assert.strictEqual(en(80), false, 'detrás de la cámara');
  assert.strictEqual(en(8), true, 'detrás pero cerca: su sombra puede entrar en cuadro');
  rec.actualizar(cam, 'cinematografico', t += 0.02); en(-500); rec.restaurar();
  assert.strictEqual(visto(a), true);
});

test('la sombra de un personaje se quita antes que él y vuelve al acercarse', async () => {
  const { THREE, scene, caja, cam, rec } = await montar();
  const g = new THREE.Group(); g.userData.recorte = { radio: 1.2, distancia: 140 }; scene.add(g);
  const a = caja(1, 0, g), b = caja(0.4, 0, g); a.castShadow = true; b.castShadow = false;
  let t = 0;
  const en = z => { g.position.z = z; scene.updateMatrixWorld(true); rec.actualizar(cam, 'cinematografico', t += 0.02); assert.strictEqual(b.castShadow, false, 'la que no daba sombra sigue sin darla'); return [visto(a), a.castShadow]; };
  assert.deepStrictEqual(en(-30), [true, true]);
  assert.deepStrictEqual(en(-90), [true, false]);
  rec.invalidar(); t += 3; // al volver a buscar mallas no se pierde
  assert.deepStrictEqual(en(-90), [true, false]);
  assert.deepStrictEqual(en(-20), [true, true]);
  en(-90); rec.restaurar();
  assert.strictEqual(a.castShadow, true);
});

test('cascadas: la cercana siempre, la media 1 de 3, la lejana 1 de 9, y todas tras un salto de cámara', async () => {
  const THREE = await import('three');
  const { SistemaSombrasCascada } = await js('fotorrealismo.js');
  const scene = new THREE.Scene(), sol = new THREE.DirectionalLight('#fff', 2); scene.add(sol, sol.target);
  const csm = new SistemaSombrasCascada(scene, sol, {});
  csm.configurar({ activo: true, sombras: true, perfil: 'cinematografico', calidad: 'media' });
  const cam = new THREE.PerspectiveCamera(); cam.updateMatrixWorld();
  for (const l of csm.luces) l.shadow.map = { dispose() {} }; // como si ya se hubieran dibujado
  const turno = todas => { csm.luces.forEach(l => { l.shadow.needsUpdate = false; }); csm.turnoSombras(cam, todas); return csm.luces.map(l => +l.shadow.needsUpdate); };
  assert.deepStrictEqual(turno(), [1, 1, 1], 'la primera vez, todas');
  const suma = [0, 0, 0]; let max = 0;
  for (let i = 0; i < 18; i++) { const r = turno(); r.forEach((v, k) => { suma[k] += v; }); max = Math.max(max, r[1] + r[2]); }
  assert.deepStrictEqual(suma, [18, 6, 2]);
  assert.strictEqual(max, 1, 'media y lejana no coinciden');
  cam.position.x = 50; cam.updateMatrixWorld();
  assert.deepStrictEqual(turno(), [1, 1, 1]);
  assert.deepStrictEqual(turno(true), [1, 1, 1]);
  csm.configurar({ activo: true, sombras: false, perfil: 'movil', calidad: 'baja' });
  assert.deepStrictEqual(csm.luces.map(l => l.visible), [true, false, false], 'sin cascadas, sus luces no cuentan');
});
