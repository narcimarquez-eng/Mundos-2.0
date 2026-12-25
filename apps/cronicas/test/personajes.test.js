// Pruebas de los personajes jugables (apps/cronicas/js/personajes.js): preferencia guardada y modelos presentes.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const cargar = () => import(pathToFileURL(path.join(__dirname, '..', 'js', 'personajes.js')).href);
const almacen = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('por defecto Darian; la elección se guarda y un valor inválido vuelve al defecto', async () => {
  const P = await cargar();
  const a = almacen();
  assert.strictEqual(P.leerPersonaje(a), 'draconico');
  P.guardarPersonaje('sombra', a);
  assert.strictEqual(P.leerPersonaje(a), 'sombra');
  P.guardarPersonaje('dragon', a);
  assert.strictEqual(P.leerPersonaje(a), 'draconico');
  assert.strictEqual(P.leerPersonaje({ getItem: () => { throw new Error('sin almacén'); } }), 'draconico');
});

test('quien jugaba con un héroe de antes sigue con el de su gremio, con su grado y lo que llevaba puesto', async () => {
  const P = await cargar(), A = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'armaduras.js')).href), a = almacen();
  for (const [viejo, nuevo] of Object.entries(P.RELEVO)) { a.setItem('cronicas-umbral-roto.personaje', viejo); assert.strictEqual(P.leerPersonaje(a), nuevo); assert.ok(P.PERSONAJES[nuevo] && !P.PERSONAJES[viejo]); }
  const p = A.sanearArmaduras({ armaduras: { pesada: 4, mago: 2 }, viste: { caballero: 'fenix', elfo: 'escriba', leon: 'centinela' } });
  assert.deepStrictEqual([p.armaduras.pesada, p.armaduras.mago, p.viste.draconico, p.viste.vitral], [4, 2, 'fenix', 'escriba']);
  assert.strictEqual(A.sanearArmaduras({ armaduras: { pesada: 4 }, viste: { caballero: 'fenix', draconico: 'centinela' } }).viste.draconico, 'centinela', 'lo suyo manda');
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
