// Pruebas de los personajes jugables (apps/cronicas/js/personajes.js): preferencia guardada y modelos presentes.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const cargar = () => import(pathToFileURL(path.join(__dirname, '..', 'js', 'personajes.js')).href);
const almacen = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('por defecto el Caballero Rúnico; la elección se guarda y un valor inválido vuelve al defecto', async () => {
  const P = await cargar();
  const a = almacen();
  assert.strictEqual(P.leerPersonaje(a), 'caballero');
  P.guardarPersonaje('soldado', a);
  assert.strictEqual(P.leerPersonaje(a), 'soldado');
  P.guardarPersonaje('dragon', a);
  assert.strictEqual(P.leerPersonaje(a), 'caballero');
  assert.strictEqual(P.leerPersonaje({ getItem: () => { throw new Error('sin almacén'); } }), 'caballero');
});

test('cada personaje tiene nombre, descripción, entrada jugable en MODELOS y su .glb', async () => {
  const P = await cargar();
  const fuente = fs.readFileSync(path.join(__dirname, '..', 'js', 'modelos.js'), 'utf8');
  for (const [k, p] of Object.entries(P.PERSONAJES)) {
    assert.ok(p.nombre && p.desc, k);
    const linea = fuente.split('\n').find(l => l.trim().startsWith(k + ':'));
    assert.ok(linea && /jugable: true/.test(linea), `MODELOS.${k} jugable`);
    const glb = /base \+ '([^']+)'/.exec(linea)[1];
    const b = fs.readFileSync(path.join(__dirname, '..', 'modelos', glb));
    assert.strictEqual(b.toString('ascii', 0, 4), 'glTF', glb);
  }
});
