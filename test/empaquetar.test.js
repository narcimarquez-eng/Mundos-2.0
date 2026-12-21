// Web empaquetada para publicar (tools/empaquetar.mjs)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const RAIZ = path.join(__dirname, '..');

test('empaqueta todas las páginas y no deja módulos sueltos ni rutas rotas', async () => {
  const { empaquetar } = await import(pathToFileURL(path.join(RAIZ, 'tools', 'empaquetar.mjs')).href);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mundos-paquete-'));
  try {
    const r = await empaquetar(tmp); // falla por sí solo si una página pide algo que no existe
    const leer = f => fs.readFileSync(path.join(tmp, f), 'utf8');
    const js = r.trozos.map(t => [t, leer(t)]);

    for (const { p, trozos } of r.paginas) {
      if (p === 'index.html') continue;
      assert.ok(trozos.length > 0 && trozos.length < 20, `${p}: ${trozos.length} archivos`);
      assert.ok(!/cdn\.jsdelivr\.net/.test(leer(p)), `${p} pide código a un CDN`);
    }
    // una sola copia de three: con dos, los instanceof entre motor y pueblos fallarían
    assert.strictEqual(js.filter(([, s]) => /["'`]__THREE__["'`]|\.__THREE__\s*=/.test(s)).length, 1);
    // los archivos con salida doble (Node y navegador) deben publicarse en window, no en un «module» inventado
    for (const nombre of ['js-character', 'js-pueblo-edits']) {
      const s = js.find(([t]) => t.includes(nombre))[1];
      assert.ok(!/=\w+\(\((\w+),(\w+)\)=>\{/.test(s.slice(0, 400)), `${nombre} se ha tomado por CommonJS`);
    }
    // import.meta.url solo se usa para volver a la ruta del archivo original, y esa ruta existe
    let rutas = 0;
    for (const [t, s] of js) for (const m of s.matchAll(/new URL\("([^"]+)",import\.meta\.url\)/g)) {
      if (m[1].startsWith('../libs/draco/')) continue; // ruta por defecto de three: el motor siempre llama a setDecoderPath()
      rutas++; assert.ok(fs.existsSync(path.join(tmp, path.dirname(t), m[1])), `${t}: falta ${m[1]}`);
    }
    assert.ok(rutas >= 4);
    // cada worker es un solo archivo
    assert.ok(r.workers.length >= 3);
    for (const w of r.workers) assert.ok(!/(^|[;}\s])import\s*(?:[\w{*$][^()]*?from\s*)?["']\.{1,2}\//.test(leer(w)), `${w} sigue importando archivos sueltos`);
    // lo inyectado por su ruta de siempre lleva al paquete
    assert.match(leer('js/village-core.js'), /^export \* from "\.\.\/paquete\/js-village-core-/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
