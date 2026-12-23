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
 const r = await p.evaluate(async ([persona, conjunto]) => { const I = window.__int, E = window.__studio, espera = ms => new Promise(ok => setTimeout(ok, ms)), toca = k => document.querySelector(`img[src*="fotos/${k}.webp"]`).closest('button').click();
  toca(persona); await espera(2500); toca(conjunto); await espera(1500);
  for (let i = 0; i < 60 && (i < 8 || I.faltanBlender()); i++) await espera(400);
  const clips = I.getLightExportClips(30), o = I.buildLightweightExportScene({ maxTex: 1024, simplifyRatio: 1, clips });
  const glb = await new Promise((ok, no) => new THREE.GLTFExporter().parse(o.scene, ok, no, { binary: true, animations: clips, maxTextureSize: 1024 }));
  const b = new Uint8Array(glb); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return { tri: o.triangles, mat: o.materials, clips: clips.length, glb: btoa(s) }; }, [H.persona, H.conjunto]);
 fs.writeFileSync(salida, Buffer.from(r.glb, 'base64')); console.log(quien, `${Math.round(r.tri)} triángulos, ${r.mat} materiales, ${r.clips} animaciones, ${(fs.statSync(salida).size / 1e6).toFixed(1)} MB en bruto`);
}finally{await nav.close();srv.close();}
