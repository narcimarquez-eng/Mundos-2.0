// Trazado «villa» de los pueblos (js/pueblo-plano.js) y su red de paseo (js/pueblo-vida.js)
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', f)).href);
const base = { style: 'european', houseDensity: 80, specialCount: 6, treeDensity: 70, roadWidth: 7, curve: 5, hasGardens: true, hasProps: true, hasWalls: true };
const esquinas = (o, hx, hz) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: o.x + a * hx * Math.cos(o.rot) + b * hz * Math.sin(o.rot), z: o.z - a * hx * Math.sin(o.rot) + b * hz * Math.cos(o.rot) }));
// ¿Se pisan dos solares? (ejes separadores)
function solapan(A, B) {
  for (const P of [A, B]) for (let i = 0; i < 2; i++) {
    const nx = -(P[i + 1].z - P[i].z), nz = P[i + 1].x - P[i].x, l = Math.hypot(nx, nz), r = Q => { const d = Q.map(p => (p.x * nx + p.z * nz) / l); return [Math.min(...d), Math.max(...d)]; };
    const a = r(A), b = r(B); if (Math.min(a[1], b[1]) - Math.max(a[0], b[0]) < 0.25) return false;
  }
  return true;
}

test('cada tamaño y forma da un pueblo completo, sin solapes y con todo unido por calles', async () => {
  const { planificarPueblo, FORMAS } = await cargar('js/pueblo-plano.js'), { RedCalles, sitiosDePueblo } = await cargar('js/pueblo-vida.js');
  for (const size of [2, 3, 4, 5]) for (const forma of FORMAS) {
    const p = planificarPueblo({ ...base, size, forma, seed: size * 100 + FORMAS.indexOf(forma) }), que = forma + ' ' + size;
    assert.strictEqual(p.forma, forma);
    assert.ok(p.casas.length >= [12, 24, 40, 60][size - 2], que + ': ' + p.casas.length + ' casas');
    for (const t of ['temple', 'tavern', 'blacksmith']) assert.strictEqual(p.edificios.filter(e => e.type === t).length, 1, que + ': ' + t);
    assert.strictEqual(new Set(p.edificios.map(e => e.id)).size, p.edificios.length);
    const solidos = p.casas.map(c => ({ c, q: esquinas(c, c.w / 2, c.d / 2) })).concat(p.edificios.map(c => ({ c, q: esquinas(c, c.hx, c.hz) })));
    for (let i = 0; i < solidos.length; i++) for (let j = i + 1; j < solidos.length; j++) {
      const a = solidos[i], b = solidos[j]; if (a.c.adosada && b.c.adosada || Math.hypot(a.c.x - b.c.x, a.c.z - b.c.z) > 30) continue;
      assert.ok(!solapan(a.q, b.q), que + ': se pisan ' + a.c.id + ' y ' + b.c.id);
    }
    for (const s of solidos) assert.ok(!p.enCalle(s.c.x, s.c.z), que + ': ' + s.c.id + ' está en la calle');
    const red = new RedCalles(p);
    assert.ok(red.alcanzables.size > red.nodos.length * 0.97, que + ': calles sueltas ' + red.alcanzables.size + '/' + red.nodos.length);
    for (const s of sitiosDePueblo(p)) assert.ok(red.ruta(0, 9, s.x, s.z), que + ': no se llega a ' + s.tema);
  }
});

test('la misma semilla da el mismo pueblo y otra semilla, otro', async () => {
  const { planificarPueblo } = await cargar('js/pueblo-plano.js');
  const f = seed => { const p = planificarPueblo({ ...base, size: 3, seed }); return JSON.stringify([p.forma, p.casas, p.calles, p.edificios, p.zonas]); };
  assert.strictEqual(f(7), f(7)); assert.notStrictEqual(f(7), f(8));
});

test('las salidas llegan al borde justo donde empieza el camino del mapa', async () => {
  const { planificarPueblo } = await cargar('js/pueblo-plano.js');
  for (const ang of [10, 135, 260]) {
    const p = planificarPueblo({ ...base, size: 3, seed: 5, exits: [{ angle: ang }, { angle: ang + 160 }] }), c = p.calles.find(q => q.salida === 0), a = ang * Math.PI / 180;
    assert.ok(c, 'hay calle para la salida ' + ang);
    const f = c.pts[c.pts.length - 1], fuera = Math.hypot(f.x, f.z);
    assert.ok(Math.abs(Math.sin(Math.atan2(f.z, f.x) - a)) * fuera < 1.5, 'acaba en la dirección ' + ang);
  }
});

test('un vecino anda por la red hasta su destino', async () => {
  const { planificarPueblo } = await cargar('js/pueblo-plano.js'), { RedCalles, sitiosDePueblo } = await cargar('js/pueblo-vida.js');
  const p = planificarPueblo({ ...base, size: 3, seed: 12 }), red = new RedCalles(p), s = sitiosDePueblo(p), a = red.agente({ x: 0, z: 9.6, velocidad: 1.4 }), d = s[s.length - 1];
  assert.ok(a.irA(d.x, d.z));
  let t = 0; while (!a.llego && t < 400) { red.actualizar(0.1); t += 0.1; }
  assert.ok(a.llego && Math.hypot(a.pos.x - d.x, a.pos.z - d.z) < 0.1, 'llega en ' + t.toFixed(0) + ' s');
});
