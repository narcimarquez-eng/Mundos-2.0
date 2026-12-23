// Las puertas de la muralla de un pueblo, donde llegan los caminos del mapa (props.puertasCaminos)
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
test('la planta gira para que ningún camino dé contra una torre', async () => {
  const { giroParaCaminos } = await import(pathToFileURL(path.join(__dirname, '../js/muralla-fortificada.js')).href);
  const n = 14, R = 86, verts = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return { x: Math.cos(a) * R, z: Math.sin(a) * R, r: R, ang: a }; });
  const camino = g => ({ width: 5, pts: [{ x: 0, z: 0 }, { x: Math.cos(g) * 120, z: Math.sin(g) * 120 }] }); // tres justo sobre torres
  const paso = Math.PI * 2 / n, caminos = [camino(0), camino(paso * 3), camino(paso * 7 + 0.05)];
  const cerca = vs => Math.min(...caminos.map(c => Math.min(...vs.map(v => { const l = Math.hypot(c.pts[1].x, c.pts[1].z), t = (v.x * c.pts[1].x + v.z * c.pts[1].z) / l; return t > 0 ? Math.abs(v.x * c.pts[1].z - v.z * c.pts[1].x) / l : 99; }))));
  assert.ok(cerca(verts) < 0.1); const vs = giroParaCaminos(verts, caminos);
  assert.ok(cerca(vs) > 10, 'a ' + cerca(vs).toFixed(1) + ' m de la torre más cercana');
  vs.forEach(v => assert.ok(Math.abs(Math.hypot(v.x, v.z) - R) < 1e-6));
});
