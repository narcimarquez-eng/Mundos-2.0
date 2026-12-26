// Saca un héroe del estudio de Armaduras-glb con todas sus animaciones y lo guarda en bruto para componer.mjs.
// Uso: node estudio.mjs <carpeta de Armaduras-glb> <carpeta de three 0.186.1> <héroe> <salida.glb>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { HEROES } from './heroes.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [repo, three, quien, salida] = process.argv.slice(2).map((a, i) => (i === 2 ? a : path.resolve(a))), H = HEROES[quien];
const PAG='public/assets/aistudio/Parametric_Character_Outfitter___Wardrobe_Studio__10__fc55dc6c.html';
const TIPO={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const DENTRO='window.__int={ROSTRO,PERSONAS,ponerPersona,buildLightweightExportScene,CABEZA,faltanBlender,updateWardrobePieces,getLightExportClips};\n';
const srv=http.createServer((q,r)=>{const f=path.join(repo,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(repo+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}
 let d=fs.readFileSync(f);if(f.endsWith('.html'))d=d.toString().replace('window.__studio = {',DENTRO+'window.__studio = {');r.writeHead(200,{'Content-Type':TIPO[path.extname(f)]||'application/octet-stream'});r.end(d);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
const nav=await chromium.launch(),p=await nav.newPage({viewport:{width:640,height:480}});
p.on('pageerror',e=>console.log('ERR',String(e).slice(0,200)));
try{
 await p.route(/^https:/,r=>{const m=r.request().url().match(/npm\/three@[\d.]+\/(.*)$/);return r.fulfill(m?{path:path.join(three,m[1]),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}:{contentType:'text/javascript',body:'window.lucide={createIcons(){}};window.tailwind={};'});});
 await p.addInitScript(()=>{let s=20261222;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};});
 await p.goto(`http://127.0.0.1:${srv.address().port}/${PAG}`,{waitUntil:'load'});
 await p.waitForFunction(()=>window.__int&&(window.__int.CABEZA.datos||window.__int.CABEZA.fallo)&&document.querySelectorAll('img[src*="fotos/c_"]').length,null,{timeout:60000});
 const r = await p.evaluate(async H => { const { persona, conjunto } = H; const I = window.__int, E = window.__studio, espera = ms => new Promise(ok => setTimeout(ok, ms)), toca = k => document.querySelector(`img[src*="fotos/${k}.webp"]`).closest('button').click();
  if (H.piel) I.PERSONAS[persona.slice(2)].q[2] = H.piel;
  toca(persona); await espera(2500);
  if (H.viste) { // ropa de aldea en vez de armadura: un oficio del estudio, con las prendas y colores que se cambien, y un arma sencilla
    const M = window.__motor, F = E.STATE.fit, de = JSON.parse(JSON.stringify(M.FIT_DEFAULTS)), o = M.VILLAGER_PROFESSIONS.find(q => q.id === H.viste.id);
    for (const k in F) if (!(k in de)) delete F[k]; Object.assign(F, de);
    M.applyVillagerOutfit({ professionId: o.id, professionName: o.name, ...o.outfit, ...H.viste });
    Object.assign(E.STATE.equipment, { weapon: H.arma || 0, shield: H.escudo || 0 }); I.updateWardrobePieces(); await espera(1500);
  } else { toca(conjunto); await espera(1500);
  { const F = E.STATE.fit, Q = E.STATE.equipment, propio = JSON.parse(JSON.stringify([F, Q])), PARTE = { hombreras: [['blenderShoulders'], ['shoulders']], peto: [['blenderTorso'], ['torso']], arma: [['blenderWeapon', 'blenderShield'], ['weapon']], arco: [['blenderWeapon', 'blenderShield', 'blenderBow', 'blenderQuiver'], ['weapon']] };
    for (const [parte, c] of Object.entries(H.de || {})) { toca(c); await espera(3500); for (let i = 0; i < 40 && I.faltanBlender(); i++) await espera(300); const [f, q] = PARTE[parte]; for (const k of f) propio[0][k] = JSON.parse(JSON.stringify(E.STATE.fit[k] ?? null)); for (const k of q) propio[1][k] = E.STATE.equipment[k]; }
    if (H.de) { toca(conjunto); await espera(3500); }
    if (H.de || H.sin || H.arma) { Object.assign(E.STATE.fit, propio[0]); Object.assign(E.STATE.equipment, propio[1]); for (const k of H.sin || []) E.STATE.fit[k] = null; if (H.arma) { E.STATE.fit.blenderShield = null; E.STATE.equipment.weapon = H.arma; } I.updateWardrobePieces(); await espera(3500); } } }
  for (let i = 0; i < 60 && (i < 8 || I.faltanBlender()); i++) await espera(400);
  if (H.par) { const a = E.armorSockets, w = new THREE.Group(); w.scale.x = -1; w.add(a.weaponR.children[0].clone()); a.shieldL.clear(); a.shieldL.add(w); } // la misma daga en la otra mano
  const clips = I.getLightExportClips(30), o = I.buildLightweightExportScene({ maxTex: 1024, simplifyRatio: 1, clips });
  const glb = await new Promise((ok, no) => new THREE.GLTFExporter().parse(o.scene, ok, no, { binary: true, animations: clips, maxTextureSize: 1024 }));
  const b = new Uint8Array(glb); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return { tri: o.triangles, mat: o.materials, clips: clips.length, lista: clips.map(c => c.name).join(' '), glb: btoa(s) }; }, H);
 if(process.env.FOTO){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:process.env.FOTO});}
 fs.writeFileSync(salida, Buffer.from(r.glb, 'base64')); console.log(quien, process.env.LISTA ? r.lista : '', `${Math.round(r.tri)} triángulos, ${r.mat} materiales, ${r.clips} animaciones, ${(fs.statSync(salida).size / 1e6).toFixed(1)} MB en bruto`);
}finally{await nav.close();srv.close();}
