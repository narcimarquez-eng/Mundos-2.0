// Fieras (js/fieras.js) y sus modelos horneados con tools/animales, y los animales pacíficos del Blueprint
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const leer = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const glb = n => { const b = readFileSync(new URL(`../modelos/${n}.glb`, import.meta.url)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };

test('cada animal trae los clips que usa el juego y pesa poco', () => {
  const COMBATE = ['Walk', 'Run', 'Idle', 'Attack', 'Hit', 'Death'], CLIPS = {
    jabali: [...COMBATE, 'Root', 'Stun'], oso: [...COMBATE, 'Bite', 'Roar'], ciervoEspectral: [...COMBATE, 'Roar'] };
  for (const [n, clips] of Object.entries(CLIPS)) {
    const nombres = glb(n).animations.map(a => a.name);
    for (const c of clips) assert.ok(nombres.includes(c), `${n}: falta ${c}`);
    assert.ok(statSync(new URL(`../modelos/${n}.glb`, import.meta.url)).size < 400e3, n);
    assert.match(leer('js/modelos.js'), new RegExp(`  ${n}: \\{ url`));
  }
});

test('en reposo los pies están en el suelo de las animaciones', () => {
  for (const n of ['jabali', 'oso', 'ciervoEspectral']) {
    const g = glb(n), alt = g.nodes.filter(q => /^H\d+$/.test(q.name)).map(q => (q.translation || [0, 0, 0])[1]);
    assert.ok(Math.min(...alt) >= -0.02, `${n}: huesos por debajo del suelo (${Math.min(...alt)})`);
  }
});

test('las fieras están en el mapa, dan ecos y tienen modelo; el ciervo solo sale de noche', () => {
  const av = leer('js/aventura.js'), en = leer('js/enemigos.js'), es = leer('js/estado.js');
  const spawns = av.slice(av.indexOf('const SPAWNS'), av.indexOf('];', av.indexOf('const SPAWNS'))), noche = av.slice(av.indexOf('const NOCHE'), av.indexOf('];', av.indexOf('const NOCHE')));
  assert.ok((spawns.match(/\['jabali'/g) || []).length >= 3); assert.match(spawns, /\['oso',[^\]]*'zarpa'\]/); assert.doesNotMatch(spawns, /\['ciervo'/); assert.match(noche, /\['ciervo'/);
  assert.match(en, /zarpa: \{ nombre/);
  for (const t of ['jabali', 'oso', 'ciervo']) assert.match(es, new RegExp(`\\b${t}: \\d+`));
});

test('la licencia de animaJS acompaña a los modelos', () => {
  const f = new URL('../modelos/LICENCIA-animaJS.txt', import.meta.url);
  assert.ok(existsSync(f)); assert.match(readFileSync(f, 'utf8'), /MIT/);
});

test('los animales pacíficos los pone el Blueprint con el sistema del motor', () => {
  const bp = JSON.parse(leer('mundo/cronicas-umbral-roto.blueprint.json')), E = createRequire(import.meta.url)('../../../js/escenario-core.js');
  const M = bp.pois.filter(p => p.type === 'wildlife' && p.id !== 'aves'); assert.ok(M.length >= 8);
  for (const p of M) { assert.ok(E.ANIMALES.resolver(p.species), p.species); assert.ok(p.pos && p.exact, p.id); }
  assert.match(leer('js/aventura.js'), /espantarAnimales\(this\.jugador/); assert.ok(!existsSync(new URL('../js/fauna.js', import.meta.url)));
});
