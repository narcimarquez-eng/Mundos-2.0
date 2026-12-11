#!/usr/bin/env node
// Descarga y optimiza localmente los sets PBR CC0 de Poly Haven usados por el motor en assets/texturas/pbr/<id>/
// y genera el índice estático js/pbr-locales.js para cargarlos sin depender de servicios externos.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR_OUT = path.join(RAIZ, 'assets', 'texturas', 'pbr');
const INDICE_JS = path.join(RAIZ, 'js', 'pbr-locales.js');

// Recopilar todos los IDs de SETS_PBR_BIOMA y POLYHAVEN_CURADOS en js/fotorrealismo.js
function recopilarIds() {
  const src = fs.readFileSync(path.join(RAIZ, 'js', 'fotorrealismo.js'), 'utf8');
  const ids = new Set();
  const mSets = src.match(/SETS_PBR_BIOMA\s*=\s*\{[\s\S]*?\n\};/);
  if (mSets) {
    for (const m of mSets[0].matchAll(/(?:roca|piedra|madera|ladrillo|baldosas|suelo|tejado|hierba):\s*'([a-z0-9_]+)'/g)) {
      ids.add(m[1]);
    }
  }
  const idxCur = src.indexOf('export const POLYHAVEN_CURADOS');
  if (idxCur !== -1) {
    const segCur = src.slice(idxCur, src.indexOf('];', idxCur));
    for (const m of segCur.matchAll(/id:\s*'([a-z0-9_]+)'/g)) ids.add(m[1]);
  }
  for (const extra of process.argv.slice(2)) {
    if (/^[a-z0-9_]+$/i.test(extra)) ids.add(extra);
  }
  return [...ids].sort();
}

function elegirUrl(bloque) {
  if (!bloque || typeof bloque !== 'object') return null;
  for (const res of ['1k', '2k']) {
    const r = bloque[res];
    if (!r) continue;
    for (const ext of ['jpg', 'png']) {
      if (r[ext] && r[ext].url) return r[ext].url;
    }
  }
  return null;
}

async function descargarYOptimizar(url, destino, tam, calidad) {
  const tmp = destino + '.tmp';
  const r = await fetch(url, { signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
  const buf = Buffer.from(await r.arrayBuffer());
  fs.writeFileSync(tmp, buf);
  try {
    execFileSync('convert', [
      tmp,
      '-strip',
      '-resize', `${tam}x${tam}>`,
      '-sampling-factor', '4:2:0',
      '-interlace', 'Plane',
      '-quality', String(calidad),
      destino
    ], { stdio: 'ignore' });
    fs.unlinkSync(tmp);
  } catch {
    fs.renameSync(tmp, destino);
  }
}

const ALIAS_DESCARGA = {
  burned_wood: 'dark_wood',
  limestone_rock: 'cliff_side',
  square_floor_paving: 'square_floor',
  terracotta_tiles_02: 'terracotta_floor_tiles',
  volcanic_rock: 'dark_rock'
};

async function procesarId(id) {
  const dir = path.join(DIR_OUT, id);
  fs.mkdirSync(dir, { recursive: true });
  const yaDiff = fs.existsSync(path.join(dir, 'diff.jpg'));
  const yaNor = fs.existsSync(path.join(dir, 'nor.jpg'));
  const yaArm = fs.existsSync(path.join(dir, 'arm.jpg'));
  const yaRough = fs.existsSync(path.join(dir, 'rough.jpg'));
  const yaAo = fs.existsSync(path.join(dir, 'ao.jpg'));
  if (yaDiff && yaNor && (yaArm || yaRough)) {
    return { id, maps: { diff: 1, nor: 1, ...(yaArm ? { arm: 1 } : {}), ...(yaRough ? { rough: 1 } : {}), ...(yaAo ? { ao: 1 } : {}) }, cached: true };
  }

  const phSlug = ALIAS_DESCARGA[id] || id;
  const resp = await fetch(`https://api.polyhaven.com/files/${encodeURIComponent(phSlug)}`, { signal: AbortSignal.timeout(20000) });
  if (!resp.ok) throw new Error(`API ${resp.status} para ${id} (${phSlug})`);
  const json = await resp.json();

  const uDiff = elegirUrl(json.Diffuse || json.diff);
  const uNor = elegirUrl(json.nor_gl || json.Normal);
  const uArm = elegirUrl(json.arm);
  const uRough = uArm ? null : elegirUrl(json.Rough || json.rough);
  const uAo = uArm ? null : elegirUrl(json.AO || json.ao);

  const maps = {};
  const tareas = [];
  if (uDiff) {
    tareas.push(descargarYOptimizar(uDiff, path.join(dir, 'diff.jpg'), 1024, 82).then(() => { maps.diff = 1; }));
  }
  if (uNor) {
    tareas.push(descargarYOptimizar(uNor, path.join(dir, 'nor.jpg'), 1024, 84).then(() => { maps.nor = 1; }));
  }
  if (uArm) {
    tareas.push(descargarYOptimizar(uArm, path.join(dir, 'arm.jpg'), 512, 80).then(() => { maps.arm = 1; }));
  } else {
    if (uRough) tareas.push(descargarYOptimizar(uRough, path.join(dir, 'rough.jpg'), 512, 80).then(() => { maps.rough = 1; }));
    if (uAo) tareas.push(descargarYOptimizar(uAo, path.join(dir, 'ao.jpg'), 512, 80).then(() => { maps.ao = 1; }));
  }
  await Promise.all(tareas);
  return { id, maps, cached: false };
}

async function main() {
  fs.mkdirSync(DIR_OUT, { recursive: true });
  const ids = recopilarIds();
  console.log(`Sincronizando ${ids.length} sets PBR locales en assets/texturas/pbr/...`);
  const indice = {};
  const fallos = [];
  const CONCURRENCIA = 6;
  let pos = 0;

  async function worker() {
    while (pos < ids.length) {
      const id = ids[pos++];
      try {
        const res = await procesarId(id);
        if (res.maps.diff || res.maps.nor) {
          indice[id] = res.maps;
          process.stdout.write(res.cached ? '.' : '+');
        } else {
          fallos.push(id + ' (sin mapas)');
          process.stdout.write('!');
        }
      } catch (e) {
        fallos.push(`${id}: ${e.message}`);
        process.stdout.write('x');
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCIA }, () => worker()));
  console.log('');

  // Ordenar claves y emitir js/pbr-locales.js
  const ordenado = {};
  for (const k of Object.keys(indice).sort()) ordenado[k] = indice[k];
  const js = [
    '// Índice generado por tools/descargar-texturas-pbr.mjs con las texturas PBR empaquetadas en assets/texturas/pbr/.',
    '// Permite cargar materiales PBR 100% en local sin depender de servicios externos.',
    'export const PBR_LOCALES = ' + JSON.stringify(ordenado, null, 2) + ';',
    ''
  ].join('\n');
  fs.writeFileSync(INDICE_JS, js);

  console.log(`Completado: ${Object.keys(ordenado).length}/${ids.length} sets PBR guardados localmente.`);
  if (fallos.length) console.error('Fallos:', fallos);
}

main().catch(e => { console.error(e); process.exit(1); });
