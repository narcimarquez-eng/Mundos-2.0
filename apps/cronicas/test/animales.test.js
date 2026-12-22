// Fieras y fauna (js/fieras.js, js/fauna.js) y sus modelos horneados con herramientas/animales
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';

const leer = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const glb = n => { const b = readFileSync(new URL(`../modelos/${n}.glb`, import.meta.url)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };

test('cada animal trae los clips que usa el juego y pesa poco', () => {
  const COMBATE = ['Walk', 'Run', 'Idle', 'Attack', 'Hit', 'Death'], CLIPS = {
    jabali: [...COMBATE, 'Root', 'Stun'], oso: [...COMBATE, 'Bite', 'Roar'], ciervoEspectral: [...COMBATE, 'Roar'],
    cierva: ['Walk', 'Run', 'Idle', 'Graze'], zorro: ['Walk', 'Run', 'Idle', 'Graze'], conejo: ['Walk', 'Run', 'Idle', 'Graze'] };
  for (const [n, clips] of Object.entries(CLIPS)) {
    const nombres = glb(n).animations.map(a => a.name);
    for (const c of clips) assert.ok(nombres.includes(c), `${n}: falta ${c}`);
    assert.ok(statSync(new URL(`../modelos/${n}.glb`, import.meta.url)).size < 400e3, n);
    assert.match(leer('js/modelos.js'), new RegExp(`  ${n}: \\{ url`));
  }
});

test('en reposo los pies están en el suelo de las animaciones', () => {
  for (const n of ['jabali', 'oso', 'ciervoEspectral', 'cierva', 'zorro', 'conejo']) {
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

test('la huida se aleja del peligro y, muy lejos de casa, tira hacia ella', () => {
  // fauna.js importa three por el importmap de la página: se extrae la función, que es pura
  const src = leer('js/fauna.js'), i = src.indexOf('export function rumboHuida'), fn = src.slice(i, src.indexOf('\n}\n', i) + 2).replace('export ', '');
  const rumboHuida = new Function(fn + 'return rumboHuida;')();
  const r = rumboHuida({ x: 0, z: 0, cx: 0, cz: 0 }, { x: 0, z: -10 }); assert.ok(Math.abs(r) < 1e-9); // peligro al norte: huye al sur (+z)
  const lejos = rumboHuida({ x: 0, z: 100, cx: 100, cz: 100 }, { x: 0, z: 90 }); assert.ok(Math.sin(lejos) > 0.3 && Math.cos(lejos) > 0);
});

test('todas las especies tumban la hierba a su paso', () => {
  const src = leer('js/fauna.js'), i = src.indexOf('export const ESPECIES'), fin = src.indexOf('\n};\n', i) + 3;
  const ESPECIES = new Function(src.slice(i, fin).replace('export const ESPECIES =', 'return'))();
  for (const [n, S] of Object.entries(ESPECIES)) assert.ok(S.pisa && S.pisa.radio >= 0.3 && S.pisa.radio < 1, n);
  assert.match(leer('js/aventura.js'), /this\.fauna\.pisar\(/);
});
