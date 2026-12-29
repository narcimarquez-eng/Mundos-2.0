// Miniaturas (160 px, .webp) de los modelos de js/colecciones.js que aún no la tienen; con --todas, las rehace.
// Uso: node tools/miniaturas-coleccion.mjs   (necesita Playwright con Chromium, que no está en package.json)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { MODELOS_COLECCION } from '../js/colecciones.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const faltan = MODELOS_COLECCION.filter(m => process.argv.includes('--todas') || !fs.existsSync(path.join(RAIZ, m.mini)));
if (!faltan.length) { console.log('No falta ninguna miniatura'); process.exit(0); }

const PAGINA = `<!doctype html><body style="margin:0"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(480, 480); r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#4c5a66'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture;
const d = new THREE.DirectionalLight('#ffeecc', 2.5); d.position.set(2, 4, 5); s.add(d);
const o = (await new GLTFLoader().loadAsync(new URLSearchParams(location.search).get('m'))).scene; s.add(o);
const caja = new THREE.Box3().setFromObject(o), c = caja.getCenter(new THREE.Vector3()), t = caja.getSize(new THREE.Vector3());
const cam = new THREE.PerspectiveCamera(28, 1, 0.01, 100), plano = t.y < 0.3 * Math.max(t.x, t.z);
cam.position.copy(new THREE.Vector3(0.45, plano ? 0.9 : 0.22, 1).normalize().multiplyScalar(t.length() * (plano ? 1.6 : 1.85)).add(c)); cam.lookAt(c); r.render(s, cam); document.title = 'listo';
</script>`;
const TIPOS = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, a) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') { a.setHeader('Content-Type', 'text/html'); return a.end(PAGINA); }
  const f = path.join(RAIZ, path.normalize(u));
  if (!fs.existsSync(f)) { a.statusCode = 404; return a.end(); }
  a.setHeader('Content-Type', TIPOS[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(a);
}).listen(0, '127.0.0.1');
await new Promise(ok => srv.once('listening', ok));
const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await nav.newPage({ viewport: { width: 480, height: 480 } });
  for (const m of faltan) {
    await p.goto(`http://127.0.0.1:${srv.address().port}/?m=/${m.ruta}`);
    await p.waitForFunction(() => document.title === 'listo', null, { timeout: 60000 });
    fs.mkdirSync(path.dirname(path.join(RAIZ, m.mini)), { recursive: true });
    await sharp(await p.screenshot()).resize(160).webp({ quality: 82 }).toFile(path.join(RAIZ, m.mini));
    console.log(m.mini);
  }
} finally { await nav.close(); srv.close(); }
