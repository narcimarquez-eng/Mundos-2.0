// Saca un vecino del estudio de Armaduras-glb (rama main) con la cara, el pelo y la ropa de vecinos.mjs, en la postura en
// que se ve, y lo guarda en bruto para componer.mjs.
// Uso: node estudio.mjs <carpeta de Armaduras-glb> <carpeta de three 0.186.1> <vecino> <salida.glb>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { VECINOS } from './vecinos.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [repo, three, quien, salida] = process.argv.slice(2).map((a, i) => (i === 2 ? a : path.resolve(a)));
const PAG = 'public/assets/aistudio/Parametric_Character_Outfitter___Wardrobe_Studio__10__fc55dc6c.html';
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
// el estudio no enseña estas funciones hacia fuera
const DENTRO = 'window.__int = { ROSTRO, PERSONAS, ponerPersona, generateVillagerCharacter, buildLightweightExportScene, CABEZA, faltanBlender, updateWardrobePieces };\n';
const srv = http.createServer((q, r) => {
  const f = path.join(repo, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(repo + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let d = fs.readFileSync(f); if (f.endsWith('.html')) d = d.toString().replace('window.__studio = {', DENTRO + 'window.__studio = {');
  r.writeHead(200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream' }); r.end(d);
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 640, height: 480 } });
try {
  await p.route(/^https:/, r => { const m = r.request().url().match(/npm\/three@[\d.]+\/(.*)$/); return r.fulfill(m ? { path: path.join(three, m[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } } : { contentType: 'text/javascript', body: 'window.lucide={createIcons(){}};window.tailwind={};' }); });
  await p.addInitScript(() => { let s = 20261222; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }); // siempre el mismo
  await p.goto(`http://127.0.0.1:${srv.address().port}/${PAG}`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__int && window.__int.CABEZA.datos, null, { timeout: 60000 });
  const r = await p.evaluate(async v => {
    const I = window.__int, E = window.__studio, CH = window.CreadorHumano, espera = ms => new Promise(ok => setTimeout(ok, ms));
    I.PERSONAS.vecino = { q: [v.cuerpo, v.cara, v.piel, v.ojos, v.corte, v.pelo, v.rasgos, v.extra] }; I.ROSTRO.fijo = true;
    I.generateVillagerCharacter({ professionId: v.oficio, gender: v.genero, build: v.talla }); await espera(200);
    const talla = JSON.parse(JSON.stringify({ torso: CH.CONFIG.torso, brazos: CH.CONFIG.brazos, piernas: CH.CONFIG.piernas })), poner = CH.applyArchetype;
    CH.applyArchetype = (a, o) => { poner.call(CH, a, o); for (const k in talla) Object.assign(CH.CONFIG[k], talla[k]); CH.CONFIG.items.outfit = 'shorts'; CH.CONFIG.items.accessory = 'ninguno'; };
    I.ponerPersona('vecino'); CH.applyArchetype = poner; await espera(1500);
    if (v.ropa) { // un oficio de la aldea; las prendas y colores que diga vecinos.mjs cambian los suyos
      const M = window.__motor, F = E.STATE.fit, de = JSON.parse(JSON.stringify(M.FIT_DEFAULTS)), o = M.VILLAGER_PROFESSIONS.find(q => q.id === v.ropa.id);
      for (const k in F) if (!(k in de)) delete F[k]; Object.assign(F, de);
      M.applyVillagerOutfit({ professionId: o.id, professionName: o.name, ...o.outfit, ...v.ropa });
    } else window.__tarjetasConjunto.find(q => q[1].name.includes(v.conjunto))[0].click();
    Object.assign(E.STATE.fit, v.fit); Object.assign(E.STATE.equipment, v.equipo); I.updateWardrobePieces();
    for (let i = 0; i < 60 && (i < 8 || I.faltanBlender()); i++) await espera(500);
    const raiz = E.mannequinRoot, fuera = [];
    // lo que añade el estudio de armadura, y el cuerpo que tapa la ropa
    raiz.traverse(m => { if (!m.isMesh) return; let ruta = ''; for (let q = m; q && q !== raiz; q = q.parent) ruta += q.name + '<';
      if (/Spaulder|SweepWings|Armor_|cornea|Hand_._(Finger|Thumb|Palm)|Foot_[LR]_|PielPie|^<foot_|^<hand_/.test(ruta) ) { m.visible = false; fuera.push(m.name); } });
    const nodos = ['Neck', 'Head', 'UpperArm_L', 'UpperArm_R', 'Forearm_L', 'Forearm_R', 'hand_L', 'hand_R'].concat(v.anda ? ['Thigh_L', 'Thigh_R', 'Shin_L', 'Shin_R'] : []);
    const o = I.buildLightweightExportScene({ maxTex: 1024, simplifyRatio: 1, clips: [{ tracks: nodos.map(n => ({ name: n + '.quaternion' })) }] });
    const glb = await new Promise((ok, no) => new THREE.GLTFExporter().parse(o.scene, ok, no, { binary: true, maxTextureSize: 1024 }));
    const b = new Uint8Array(glb); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
    return { tri: o.triangles, mat: o.materials, fuera: fuera.length, glb: btoa(s) };
  }, VECINOS[quien]);
  fs.writeFileSync(salida, Buffer.from(r.glb, 'base64')); console.log(quien, `${Math.round(r.tri)} triángulos, ${r.mat} materiales, ${r.fuera} piezas fuera, ${(fs.statSync(salida).size / 1e6).toFixed(1)} MB en bruto`);
} finally { await nav.close(); srv.close(); }
