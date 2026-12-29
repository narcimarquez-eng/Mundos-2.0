// Lomas suaves en los mapas del juego: donde hay un pueblo, una prueba o un jefe, el suelo sigue llano
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const dir = path.join(__dirname, '..', 'mundo'), mapas = fs.readdirSync(dir).filter(f => f.endsWith('.blueprint.json')).map(f => [f.replace('.blueprint.json', ''), JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))]);
const calmo = (b, x, z, r) => b.terrain.undulation.calm.some(c => Math.hypot(c.pos.x - x, c.pos.z - z) + r <= c.radius);

test('todos los mapas de exploración tienen lomas', () => {
  for (const [n, b] of mapas) if (n !== 'el-corro-de-los-doce') { const u = b.terrain.undulation; assert.ok(u && u.amount >= 1 && u.amount <= 2 && u.size >= 40, n); }
});
test('los pueblos no se mueven: la calma cubre su casco', () => {
  for (const [n, b] of mapas) if (b.terrain.undulation && n !== 'cronicas-umbral-roto') for (const p of b.pois) if (p.type === 'village_cluster') assert.ok(calmo(b, p.pos.x, p.pos.z, p.id === 'la_guarda' ? 60 : 100), n + ' ' + p.id);
});
test('las pruebas y los colosos tienen su sitio llano', async () => {
  const D = Object.fromEntries(mapas), I = f => import('../js/' + f), { TUMBA } = await I('desierto.js'), { CALDERA } = await I('volcan.js'), { GLACIAR } = await I('nieve.js'), { COLOSOS } = await I('colosos.js');
  const fichas = { gremios: 'valle-de-los-gremios', nieve: 'sierra-callada', desierto: 'arenas-de-nahir', volcan: 'la-fragua-honda' };
  for (const [m, q] of [['desierto', TUMBA], ['volcan', CALDERA], ['nieve', GLACIAR]]) assert.ok(calmo(D[fichas[m]], q.x, q.z, q.r), m);
  for (const c of Object.values(COLOSOS)) if (fichas[c.mapa]) assert.ok(calmo(D[fichas[c.mapa]], c.x, c.z, 12), c.nombre);
});
