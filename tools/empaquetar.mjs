// Prepara la web para publicar: copia el proyecto a una carpeta y ahí junta y comprime el código.
//
//   npm run empaquetar            → _site/
//   npm run empaquetar -- otra/   → otra/
//
// En desarrollo no hace falta: js/ se sirve en módulos sueltos, como siempre. Este paso no toca las fuentes. Hace:
//  1. Cada <script type="module"> de las páginas (y los módulos que el motor inyecta) pasa a paquete/ con esbuild. Las
//     partes comunes (motor, three) quedan en trozos compartidos, con el contenido en el nombre para la caché.
//  2. three sale del propio paquete: ya no se pide a un CDN, y el importmap apunta a la misma copia que usa el motor.
//  3. Los workers se juntan en su mismo sitio (js/vendor/…/worker.js), cada uno en un solo archivo.
//  4. El resto de .js y .css se comprime en su sitio, así que cualquier ruta que no pase por el paquete sigue valiendo.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CARPETAS = ['css', 'js', 'assets', 'glb', 'public', 'mundos', 'apps', 'enemigos-editor'];
const CARPETA_PAQUETE = 'paquete';
const OBJETIVO = 'es2022';
// Variantes WebGPU que las copias locales de js/vendor no traen: solo se importan si hubiera WebGPU, y el motor no lo usa
const AUSENTES = /^\.\/gpu(\.js$|\/)/;

const aPosix = p => p.split(path.sep).join('/');
const leer = f => fs.readFileSync(f, 'utf8');
function archivos(dir, prueba, sal = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) archivos(f, prueba, sal); else if (prueba.test(e.name)) sal.push(f);
  }
  return sal;
}

// Páginas del proyecto: las de la raíz y la de cada app
export function paginas(raiz = RAIZ) {
  const res = fs.readdirSync(raiz).filter(f => f.endsWith('.html'));
  for (const a of fs.readdirSync(path.join(raiz, 'apps'))) if (fs.existsSync(path.join(raiz, 'apps', a, 'index.html'))) res.push(`apps/${a}/index.html`);
  return res;
}

// Módulos que el motor carga en marcha con <script type="module"> (js/pueblos3d.js)
function modulosInyectados() {
  const res = [...leer(path.join(RAIZ, 'js/pueblos3d.js')).matchAll(/\['(js\/[\w-]+\.js)', 'module'\]/g)].map(m => m[1]);
  if (!res.length) throw new Error('No encuentro los módulos que carga js/pueblos3d.js: ¿ha cambiado la lista SCRIPTS?');
  return res;
}

// import.meta.url en un paquete apunta al trozo, no al archivo original: se cambia por la URL del original, que sigue
// existiendo en la web (de ella cuelgan modelos, estilos y workers)
function conservarRutas(destino) {
  return {
    name: 'conservar-rutas',
    setup(b) {
      b.onResolve({ filter: AUSENTES }, a => (fs.existsSync(path.join(a.resolveDir, a.path)) ? null : { path: a.path, external: true }));
      b.onLoad({ filter: /\.m?js$/ }, a => {
        if (a.path.includes('node_modules')) return null;
        let s = leer(a.path);
        // En el navegador todos son módulos ES. Sin esta marca, esbuild toma por CommonJS a los que preguntan por
        // «module» (typeof module !== 'undefined'), les da uno y dejan de publicarse en window
        if (/\bmodule\b/.test(s)) s += '\nexport {};\n';
        else if (!s.includes('import.meta.url')) return null;
        const rel = aPosix(path.relative(path.join(RAIZ, destino), a.path));
        return { contents: s.replaceAll('import.meta.url', `new URL(${JSON.stringify(rel)}, import.meta.url).href`), loader: 'js', resolveDir: path.dirname(a.path) };
      });
    }
  };
}

const COMUN = { bundle: true, format: 'esm', minify: true, target: OBJETIVO, legalComments: 'linked', logLevel: 'warning', logOverride: { 'commonjs-variable-in-esm': 'silent' }, charset: 'utf8', absWorkingDir: RAIZ };
const ETIQUETA_MODULO = /<script\s+type="module"(?:\s+src="([^"]+)")?\s*>([\s\S]*?)<\/script>/g;

export async function empaquetar(salida) {
  const t0 = Date.now(), SITIO = path.resolve(RAIZ, salida);
  if (SITIO === RAIZ || RAIZ.startsWith(SITIO + path.sep)) throw new Error('La salida no puede ser la carpeta del proyecto');
  if (fs.existsSync(SITIO) && !fs.existsSync(path.join(SITIO, CARPETA_PAQUETE)) && fs.readdirSync(SITIO).length) throw new Error(`${SITIO} ya existe y no es una web empaquetada: elige otra carpeta`);
  fs.rmSync(SITIO, { recursive: true, force: true });
  fs.mkdirSync(SITIO, { recursive: true });
  const listaPaginas = paginas();
  for (const p of listaPaginas) if (!p.includes('/')) fs.copyFileSync(path.join(RAIZ, p), path.join(SITIO, p));
  for (const c of CARPETAS) if (fs.existsSync(path.join(RAIZ, c))) fs.cpSync(path.join(RAIZ, c), path.join(SITIO, c), { recursive: true });

  // --- 1. Entradas del paquete ---
  const entradas = new Map(); // nombre → { archivo } o { codigo, dir }
  const porArchivo = new Map(); // 'js/editor.js' → nombre
  const entradaDe = rel => {
    if (!fs.existsSync(path.join(RAIZ, rel))) throw new Error('No existe el módulo ' + rel);
    if (!porArchivo.has(rel)) {
      const nombre = rel.replace(/\.m?js$/, '').replace(/[^\w-]+/g, '-');
      porArchivo.set(rel, nombre); entradas.set(nombre, { archivo: path.join(RAIZ, rel) });
    }
    return porArchivo.get(rel);
  };
  const guiones = new Map(); // página → [nombres], en orden
  for (const p of listaPaginas) {
    const html = leer(path.join(RAIZ, p)), nombres = [];
    // la <base> de la página decide de dónde cuelgan sus rutas relativas
    const base = (html.match(/<base\s+href="([^"]+)"/) || [])[1] || '.';
    const dir = path.join(RAIZ, path.dirname(p), base);
    for (const m of html.matchAll(ETIQUETA_MODULO)) {
      if (m[1]) nombres.push(entradaDe(aPosix(path.relative(RAIZ, path.join(dir, m[1].split('?')[0])))));
      else { const n = 'pagina-' + p.replace(/\.html$/, '').replace(/[^\w-]+/g, '-') + (nombres.length || ''); entradas.set(n, { codigo: m[2], dir }); nombres.push(n); }
    }
    guiones.set(p, nombres);
  }
  const inyectados = modulosInyectados();
  inyectados.forEach(entradaDe);
  // three para los guiones clásicos que lo importan en marcha (import('three/addons/…') en js/casas-glb.js): el
  // importmap los lleva a la misma copia; dos copias de three en la página romperían los instanceof
  const three = new Map([['three', 'three']]);
  for (const f of archivos(path.join(RAIZ, 'js'), /\.js$/)) {
    if (f.includes(`${path.sep}vendor${path.sep}`)) continue;
    for (const m of leer(f).matchAll(/\bimport\('(three\/addons\/[^']+)'\)/g)) three.set(m[1], 'three-' + path.basename(m[1], '.js'));
  }
  for (const [id, n] of three) entradas.set(n, { codigo: `export * from ${JSON.stringify(id)};`, dir: RAIZ });

  // --- 2. Paquete ---
  const virtual = {
    name: 'entradas',
    setup(b) {
      b.onResolve({ filter: /^entrada:/ }, a => { const e = entradas.get(a.path.slice(8)); return e.archivo ? { path: e.archivo } : { path: a.path.slice(8), namespace: 'pagina' }; });
      b.onLoad({ filter: /.*/, namespace: 'pagina' }, a => { const e = entradas.get(a.path); return { contents: e.codigo, loader: 'js', resolveDir: e.dir }; });
    }
  };
  const res = await esbuild.build({
    ...COMUN, splitting: true, metafile: true,
    entryPoints: [...entradas.keys()].map(n => ({ in: 'entrada:' + n, out: n })),
    outdir: path.join(SITIO, CARPETA_PAQUETE), entryNames: '[name]-[hash]', chunkNames: 'comun-[hash]',
    plugins: [virtual, conservarRutas(CARPETA_PAQUETE)]
  });
  const trozos = new Map(); // ruta en la web → { imports estáticos }
  const salidaDe = new Map(); // nombre de entrada → ruta en la web
  for (const [f, m] of Object.entries(res.metafile.outputs)) {
    if (!f.endsWith('.js')) continue;
    const web = aPosix(path.relative(SITIO, path.resolve(RAIZ, f)));
    trozos.set(web, m.imports.filter(i => i.kind === 'import-statement' && !i.external).map(i => aPosix(path.relative(SITIO, path.resolve(RAIZ, i.path)))));
    const nombre = path.basename(web).replace(/-[A-Z0-9]{8}\.js$/, '');
    if (m.entryPoint && entradas.has(nombre)) salidaDe.set(nombre, web);
  }
  for (const n of entradas.keys()) if (!salidaDe.has(n)) throw new Error('Falta en el paquete la entrada ' + n);
  const cierre = (web, visto = new Set()) => { if (!visto.has(web)) { visto.add(web); for (const i of trozos.get(web)) cierre(i, visto); } return visto; };

  // --- 3. Comprimir en su sitio lo que no pasa por el paquete, y workers ---
  const sueltos = [...archivos(path.join(SITIO, 'js'), /\.(m?js|css)$/), ...archivos(path.join(SITIO, 'css'), /\.css$/), ...archivos(path.join(SITIO, 'apps'), /\.(m?js|css)$/)];
  await Promise.all(sueltos.map(async f => {
    const css = f.endsWith('.css');
    const r = await esbuild.transform(leer(f), { loader: css ? 'css' : 'js', minify: true, target: css ? undefined : OBJETIVO, legalComments: 'inline', charset: 'utf8' });
    fs.writeFileSync(f, r.code);
  }));
  const workers = new Set();
  for (const f of archivos(path.join(RAIZ, 'js'), /\.m?js$/)) for (const m of leer(f).matchAll(/new URL\('(\.[^']+\.js)',\s*import\.meta\.url\)/g)) workers.add(aPosix(path.relative(RAIZ, path.resolve(path.dirname(f), m[1]))));
  await Promise.all([...workers].map(w => esbuild.build({
    ...COMUN, legalComments: 'none', entryPoints: [path.join(RAIZ, w)], outfile: path.join(SITIO, w), allowOverwrite: true, plugins: [conservarRutas(path.dirname(w))]
  })));
  // los módulos que se inyectan por su ruta de siempre pasan a ser un enlace al paquete
  for (const rel of inyectados) {
    const web = aPosix(path.relative(path.dirname(rel), salidaDe.get(porArchivo.get(rel))));
    fs.writeFileSync(path.join(SITIO, rel), `export * from ${JSON.stringify(web)};\n`);
  }

  // --- 4. Páginas ---
  const version = JSON.parse(leer(path.join(RAIZ, 'node_modules/three/package.json'))).version;
  const mapa = JSON.stringify({ imports: Object.fromEntries([...three].map(([id, n]) => [id, './' + salidaDe.get(n)])) });
  for (const p of listaPaginas) {
    let html = leer(path.join(RAIZ, p));
    const nombres = guiones.get(p);
    if (!nombres.length) continue;
    const cdn = html.match(/three@([\d.]+)\/build/);
    if (cdn && cdn[1] !== version) throw new Error(`${p} pide three ${cdn[1]} pero en node_modules está ${version}`);
    let i = 0;
    html = html.replace(ETIQUETA_MODULO, () => `<script type="module" src="${salidaDe.get(nombres[i++])}"></script>`);
    // las pistas de precarga del CDN sobran; en su lugar, las de los trozos del paquete (evitan descubrirlos en cadena)
    html = html.replace(/[ \t]*<link rel="(?:modulepreload|preconnect)" href="https:\/\/cdn\.jsdelivr\.net[^>]*>\n?/g, '');
    const pre = new Set(); for (const n of nombres) cierre(salidaDe.get(n), pre);
    const pistas = [...pre].map(w => `<link rel="modulepreload" href="${w}">`).join('');
    if (!/<script type="importmap">/.test(html)) throw new Error(p + ' no tiene importmap');
    html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, () => `<script type="importmap">${mapa}</script>\n  ${pistas}`);
    fs.writeFileSync(path.join(SITIO, p), html);
  }

  // --- 5. Comprobación: todo lo que piden las páginas existe ---
  for (const p of listaPaginas) {
    const html = leer(path.join(SITIO, p)), base = (html.match(/<base\s+href="([^"]+)"/) || [])[1] || '.';
    for (const m of html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)="([^"#?]+)/g)) {
      if (/^([a-z]+:|\/\/)/i.test(m[1])) continue;
      if (!fs.existsSync(path.join(SITIO, path.dirname(p), base, m[1]))) throw new Error(`${p} pide ${m[1]}, que no está en la web`);
    }
    if (guiones.get(p).length && /cdn\.jsdelivr\.net\/npm\/three/.test(html)) throw new Error(p + ' sigue pidiendo three al CDN');
  }
  return { sitio: SITIO, ms: Date.now() - t0, trozos: [...trozos.keys()], paginas: listaPaginas.map(p => ({ p, trozos: [...new Set(guiones.get(p).flatMap(n => [...cierre(salidaDe.get(n))]))] })), workers: [...workers] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { gzipSync } = await import('node:zlib');
  const r = await empaquetar(process.argv[2] || '_site');
  const kb = web => { const b = fs.readFileSync(path.join(r.sitio, web)); return [b.length, gzipSync(b).length]; };
  for (const { p, trozos } of r.paginas) { const s = trozos.map(kb); console.log(p.padEnd(28), String(trozos.length).padStart(3), 'archivos', (s.reduce((a, b) => a + b[0], 0) / 1e3).toFixed(0).padStart(6), 'KB', (s.reduce((a, b) => a + b[1], 0) / 1e3).toFixed(0).padStart(5), 'KB comprimidos'); }
  console.log(`Listo en ${(r.ms / 1000).toFixed(1)} s: ${r.sitio}`);
}
