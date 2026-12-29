const test = require('node:test'), assert = require('node:assert');
const cargar = () => import('../js/prueba-grafica.js');

// Un móvil al que tumba lo que diga `cae(ronda)`
async function correr(cae) {
  const { siguienteRonda, resumen } = await cargar(), res = [];
  for (let r; (r = siguienteRonda(res)) && res.length < 30;) res.push({ id: r.id, nombre: r.nombre, ok: !cae(r), texto: '…' });
  return { ids: res.map(r => r.id), ...resumen(res) };
}
test('la prueba quita una cosa cada vez hasta la que lo evita', async () => {
  const a = await correr(r => r.id !== 'relieve');
  assert.deepEqual(a.ids, ['pasos', 'normal', 'lod', 'matas', 'relieve']); assert.equal(a.titulo, 'Aguanta sin relieve en el suelo.');
  assert.match(a.lineas[4], /^✔ sin relieve/);
});
test('si nada lo evita acaba igualmente, y si no se cae no sigue', async () => {
  const { RONDAS } = await cargar(), a = await correr(() => true);
  assert.equal(a.ids.length, RONDAS.length); assert.match(a.titulo, /siempre/);
  assert.deepEqual((await correr(() => false)).ids, ['pasos', 'normal']);
});
test('si cargando despacio aguanta y normal no, lo dice y sigue buscando', async () => {
  const a = await correr(r => r.id !== 'pasos' && r.id !== 'matas');
  assert.deepEqual(a.ids, ['pasos', 'normal', 'lod', 'matas']); assert.match(a.titulo, /Cargando despacio aguanta.*Aguanta sin matas/);
});
test('una prueba vieja o dañada empieza de nuevo', async () => {
  const { leerPrueba, guardarPrueba, CLAVE_PRUEBA } = await cargar(), m = new Map();
  const al = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) };
  assert.equal(leerPrueba(al), null); guardarPrueba({ resultados: [], nivel: 'media' }, al); assert.equal(leerPrueba(al).nivel, 'media');
  m.set(CLAVE_PRUEBA, '{'); assert.equal(leerPrueba(al), null);
  m.set(CLAVE_PRUEBA, JSON.stringify({ resultados: [], cuando: Date.now() - 3600000 })); assert.equal(leerPrueba(al), null);
});
test('lo que aguanta se queda guardado para jugar; «normal» o Baja no dejan ajuste', async () => {
  const { guardarAjuste, leerAjuste, RONDAS } = await cargar(), { AJUSTES } = await import('../../../js/ajustes-grafica.js'), m = new Map();
  const al = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) };
  assert.equal(guardarAjuste([{ id: 'normal', ok: false }, { id: 'relieve', ok: true }], al).id, 'relieve');
  assert.deepEqual(leerAjuste(al).ajustes, { sinRelieve: true });
  for (const fin of [{ id: 'normal', ok: true }, { id: 'baja', ok: true }, { id: 'baja', ok: false }]) { guardarAjuste([fin], al); assert.equal(leerAjuste(al), null); }
  m.set('cronicas-umbral-roto.ajuste', 'inventado'); assert.equal(leerAjuste(al), null);
  for (const r of RONDAS) for (const k in r.ajustes) assert.ok(k in AJUSTES, k);
});
