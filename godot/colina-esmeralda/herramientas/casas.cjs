// Saca casas del creador de pueblos. Muestrario: node casas.cjs foto lista.json salida.png [columnas] · Modelos: node casas.cjs saca lista.json carpeta
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '../../..'), T = { '.js': 'text/javascript', '.html': 'text/html', '.jpg': 'image/jpeg', '.json': 'application/json' };
(async () => {
  const s = http.createServer((q, r) => { const p = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(RAIZ) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1');
  await new Promise(r => s.on('listening', r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), g = await b.newPage({ viewport: { width: 1500, height: 1100 } });
  g.on('pageerror', e => console.log('ERROR', e.message)); g.on('console', m => m.type() === 'error' && console.log(m.text()));
  await g.goto('http://127.0.0.1:' + s.address().port + '/godot/colina-esmeralda/herramientas/casas.html'); await g.waitForFunction('window.listo', null, { timeout: 30000 });
  const [, , que, lista, sal, cols] = process.argv, L = JSON.parse(fs.readFileSync(lista));
  if (que === 'puerto') { fs.mkdirSync(sal, { recursive: true }); for (const o of L) { const [d, ...f] = await g.evaluate(o => puerto(o.tipo, o.props), o); fs.writeFileSync(path.join(sal, o.nombre + '.glb'), Buffer.from(d, 'base64')); console.log(o.nombre, JSON.stringify(f)); } }
  else if (que === 'foto') { await g.evaluate(([l, c]) => muestra(l, c), [L, +cols || 4]); await g.screenshot({ path: sal }); }
  else { fs.mkdirSync(sal, { recursive: true }); for (const o of L) { fs.writeFileSync(path.join(sal, o.nombre + '.glb'), Buffer.from(await g.evaluate(o => exporta(o), o), 'base64')); console.log(o.nombre, JSON.stringify(await g.evaluate(o => ficha(o), o))); }
    const z = await g.evaluate(e => lienzos(e), L[0].estilo); for (const k in z) fs.writeFileSync(path.join(sal, k + '.png'), Buffer.from(z[k].split(',')[1], 'base64')); }
  await b.close(); s.close();
})();
