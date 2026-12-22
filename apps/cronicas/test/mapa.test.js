// Marcadores del mapa del reino (apps/cronicas/js/mapa.js): qué se ve según lo explorado, y su guardado
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const cargar = n => import(pathToFileURL(path.join(__dirname, '..', 'js', n)).href);

const mundo = {
  altarSellos: { bosque: { x: -180, z: 15 }, cascada: { x: 160, z: -30 }, bastion: { x: -180, z: -160 } }, portal: { x: 0, z: -210 },
  hogueras: [{ id: 'h1', nombre: 'Hoguera 1', x: 0, z: 100 }, { id: 'h2', nombre: 'Hoguera 2', x: -130, z: 0 }], cofres: [{ id: 'c1', x: -190, z: 0 }]
};
const region = x => (x < -100 ? { id: 'bosque' } : { id: 'valle' });
const campeones = [{ id: 'colmillo', nombre: 'Colmillo', x: -196, z: 42 }];

test('los sellos se ven siempre; hogueras, cofres y campeones, al descubrirlos', async () => {
  const { marcadoresMapa } = await cargar('mapa.js'), { crearPartida } = await cargar('estado.js');
  const p = crearPartida(), ids = () => marcadoresMapa(p, mundo, campeones, region).map(m => m.id);
  assert.deepStrictEqual(ids(), ['s-bosque', 's-cascada', 's-bastion']);
  p.hogueras.push('h2'); p.regiones.push('bosque');
  assert.deepStrictEqual(ids(), ['s-bosque', 's-cascada', 's-bastion', 'h2', 'c1', 'colmillo']);
  p.sellos = { bosque: true, cascada: true, bastion: true }; p.campeones.push('colmillo');
  const l = marcadoresMapa(p, mundo, campeones, region);
  assert.ok(l.find(m => m.id === 'portal') && l.find(m => m.id === 'colmillo').hecho && l.find(m => m.id === 's-bosque').hecho);
});

test('regiones y marca se guardan; una partida antigua o una marca rota no estorban', async () => {
  const S = await cargar('estado.js');
  const p = S.crearPartida(); p.regiones.push('valle'); p.marca = { x: 3, z: -4 };
  const q = S.deserializarPartida(S.serializarPartida(p));
  assert.deepStrictEqual([q.regiones, q.marca], [['valle'], { x: 3, z: -4 }]);
  const v = JSON.parse(JSON.stringify(p)); delete v.regiones; v.marca = { x: 'a' };
  const w = S.deserializarPartida(v);
  assert.deepStrictEqual([w.regiones, w.marca], [[], null]);
});
