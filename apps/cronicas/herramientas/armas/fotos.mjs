// Fotos de las armas para el menú: 192 × 192 con fondo transparente, sacadas de los .glb del juego.
// three sale de node_modules, sin red; las que ya están no se repiten. Uso: con el servidor de desarrollo en marcha, node fotos.mjs <carpeta de salida> [http://localhost:3000]
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import sharp from 'sharp';
const { chromium } = createRequire(import.meta.url)('playwright'), [salida, web = 'http://localhost:3000'] = process.argv.slice(2);
const raiz = path.resolve(import.meta.dirname, '../../../..');
const nav = await chromium.launch(), p = await nav.newPage(); p.on('pageerror', e => console.log('ERR', String(e))); await p.route(/npm\/three@/, r => r.fulfill({ path: path.join(raiz, 'node_modules/three', r.request().url().match(/three@[\d.]+\/(.*)$/)[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
await p.goto(web + '/apps/cronicas/index.html?nada', { waitUntil: 'domcontentloaded' });
const nombres = fs.readdirSync(salida).filter(f => /\.glb$/.test(f) && !/-escudo/.test(f)).map(f => f.slice(0, -4)).filter(n => !fs.existsSync(path.join(salida, n + '.webp')));
await p.evaluate(async () => { const THREE = await import('three'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js'), { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const c = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(256, 256); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  const s = new THREE.Scene(); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture; const l = new THREE.DirectionalLight('#fff0d8', 3.2); l.position.set(2, 3, 4); s.add(l); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -5, 5), L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  window.foto = async u => { const g = (await L.loadAsync(u)).scene, eje = new THREE.Group(); if (/-arco/.test(u)) g.rotation.y = Math.PI / 2; eje.add(g); eje.rotation.z = -Math.PI / 4; s.add(eje); eje.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), m = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3()), k = Math.max(t.x, t.y) / 2 * 1.06;
    Object.assign(cam, { left: m.x - k, right: m.x + k, top: m.y + k, bottom: m.y - k }); cam.position.set(0, 0, 2); cam.updateProjectionMatrix(); r.render(s, cam); s.remove(eje); return c.toDataURL('image/png').split(',')[1]; }; });
const base = '/' + path.relative(raiz, path.resolve(salida)); // la carpeta tiene que estar dentro del proyecto
for (const n of nombres) { const b = Buffer.from(await p.evaluate(u => window.foto(u), `${web}${base}/${n}.glb`), 'base64'); await sharp(b).resize(192, 192).webp({ quality: 80 }).toFile(path.join(salida, n + '.webp')); }
console.log(nombres.length, 'fotos'); await nav.close();
