// Driver mínimo de window.salon3d (equivalente a scripts/salon3d_cli.py) para Node + Playwright.
// Uso: node salon.js plan.json   — plan: [{op:'human', params}, {op:'script', file}, {op:'glb', file}, {op:'animate', tipo},
//                                  {op:'views', prefix, views:[...], anim:'Walk:0.3'}, {op:'export', file, preset}, {op:'eval', code}]
const { chromium } = require('playwright');
const fs = require('fs');
const VIEW = { overview: [0.75, 0.4, 1.0], front: [0, 0.08, 1], side: [1, 0.08, 0], back: [-0.7, 0.4, -1] };
(async () => {
  const plan = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await p.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => Boolean(window.salon3d && window.salon3d.runScript), null, { timeout: 120000 });
  const resumen = r => JSON.stringify(r, (k, v) => (k === 'dataUrl' || k === 'base64' ? '…' : v)).slice(0, 1500);
  for (const paso of plan) {
    const t0 = Date.now();
    let r;
    if (paso.op === 'human') r = await p.evaluate(async params => await window.salon3d.createHuman(params), paso.params);
    else if (paso.op === 'script') r = await p.evaluate(async ({ code, label, runtime }) => await window.salon3d.runScript(code, { coordMode: 'auto', runtime: runtime || 'auto', label, modelName: label, frame: true, syncEditor: false, append: true }), { code: fs.readFileSync(paso.file, 'utf8'), label: paso.label || 'script', runtime: paso.runtime });
    else if (paso.op === 'glb') r = await p.evaluate(async ({ b64, name }) => await window.salon3d.loadGlb(b64, name), { b64: fs.readFileSync(paso.file).toString('base64'), name: paso.file.split('/').pop() });
    else if (paso.op === 'animate') r = await p.evaluate(async ({ tipo, opts }) => await window.salon3d.animate(tipo, opts || { facing: 0, skinMethod: 'voxel_heat' }), { tipo: paso.tipo, opts: paso.opts });
    else if (paso.op === 'eval') r = await p.evaluate(new Function('return (async () => {' + paso.code + '})()'));
    else if (paso.op === 'views') {
      const specs = (paso.views || ['overview', 'front', 'side', 'back']).map(v => ({ name: v, dir: VIEW[v], margin: 1.08 }));
      for (const a of (paso.anim || '').split(',').filter(Boolean)) { const [clip, t] = a.split(':'); specs.push({ name: clip + '_' + t, dir: [0.65, 0.3, 1.0], margin: 1.15, animation: { name: clip, normalizedTime: +t } }); }
      r = await p.evaluate(({ specs }) => window.salon3d.renderViews(specs, { width: 512, height: 512 }), { specs });
      for (const it of r) fs.writeFileSync(`${paso.prefix}_${it.name}.png`, Buffer.from(it.dataUrl.split(',')[1], 'base64'));
    } else if (paso.op === 'export') {
      r = await p.evaluate(async opts => await window.salon3d.exportGLB(opts), Object.assign({ preset: paso.preset || 'juego', draco: false, modelName: paso.name }, paso.opts || {}));
      fs.writeFileSync(paso.file, Buffer.from(r.base64, 'base64'));
      r = r.report;
    } else if (paso.op === 'inspect') r = await p.evaluate(() => window.salon3d.inspectScene());
    console.log(`[${paso.op}] ${((Date.now() - t0) / 1000).toFixed(1)}s`, resumen(r));
  }
  if (errs.length) console.log('ERRORES:', errs.slice(0, 10).join('\n'));
  await b.close();
})().catch(e => { console.log('FALLO', e.message.split('\n').slice(0, 3).join(' | ')); process.exit(1); });
