// Abre un mapa de Mundos 2.0 en su propio editor y lo saca listo para Godot: node mapas/saca.cjs MAPA.json CARPETA ["Nombre del camino"]
// Vale lo que exporta el editor (.escenario.json) y un .blueprint.json. Deja mapa.json (relieve, agua, camino y sitios) y mapa.glb (casas y piezas).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '../../..'), [, , MAPA, SALE, CAMINO = ''] = process.argv;
const T = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' };

function enPagina([texto, camino]) { return (async () => {
  const E = window.Escenario, ed = window.__editor, THREE = ed.THREE, dato = JSON.parse(texto);
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const t0 = performance.now(), dice = q => console.log('PASO ' + q + ' ' + Math.round(performance.now() - t0) + ' ms'); Object.getPrototypeOf(ed.escena).render = () => {}; dice('editor abierto');   // nadie mira: que no dibuje
  if (dato.format === E.FORMATO) {
    const { escenario, modelos } = E.deserializar(texto);
    for (const [id, b] of Object.entries(modelos)) await window.Almacen.guardarModelo(id, (escenario.glbs[id] || {}).nombre || id, E.base64ABytes(b).buffer);
    ed.abrir(escenario);
  } else { const r = window.WorldAPI.loadBlueprint(dato); if (!r.ok) throw new Error(JSON.stringify(r.errors || r.error)); }
  dice('cargado');
  const esc = ed.esc, tam = esc.terreno.tam, avisos = [];
  // espera a que dejen de llegar piezas
  let antes = -1, igual = 0; const cuenta = () => { let n = 0; ed.escena.gElementos.traverse(o => { if (o.isMesh) n++; }); return n; };
  for (let i = 0; i < 40 && igual < 6; i++) { await new Promise(r => setTimeout(r, 500)); const n = cuenta(); igual = n === antes ? igual + 1 : 0; antes = n; }
  await Promise.race([ed.escena._assetsSyncPromise, new Promise(r => setTimeout(r, 12000))]);
  window.requestAnimationFrame = () => 0; dice('mapa construido');   // ya no hace falta que el editor siga dibujando
  // el camino: el que se pide, uno que se llame Miko o el más largo; se gira el mapa para recorrerlo hacia +x, con lo más vistoso al fondo
  const largo = c => { const m = E.muestrearCamino(c, 2); return m[m.length - 1].d; }, l = esc.caminos.filter(c => c.tipo !== 'riachuelo' && c.puntos.length > 1);
  if (!l.length) throw new Error('El mapa no tiene ningún camino: dibuja uno, que es por donde irá Miko');
  const cam = l.find(c => camino && c.nombre === camino) || l.find(c => /miko/i.test(c.nombre || '')) || l.sort((a, b) => largo(b) - largo(a))[0];
  let mu = E.muestrearCamino(cam, .5); if (cam.cerrado) { mu = mu.slice(0, mu.length >> 1); avisos.push('el camino es un circuito: se usa la primera mitad'); }
  const verde = ['arbol', 'bosque'], marcas = ['inicio', 'meta', 'checkpoint', 'moneda', 'gema', 'enemigo', 'peligro', 'camara', 'luz', 'zona', 'zona_deslizar', 'viento', 'solar', 'cartel', 'pueblo_marca'];
  const giro = m => { const a = m[0], b = m[m.length - 1], t = Math.atan2(b.z - a.z, b.x - a.x); return { c: Math.cos(t), s: Math.sin(t), x: a.x, z: a.z }; };
  const al = (g, x, z) => [(x - g.x) * g.c + (z - g.z) * g.s, -(x - g.x) * g.s + (z - g.z) * g.c];
  const vale = m => { const g = giro(m); let s = 0; for (const e of esc.elementos) if (!marcas.includes(e.tipo)) { const z = al(g, e.x, e.z)[1]; s += z < -2 ? 1 : z > 2 ? -1 : 0; } for (const q of m) { const f = (d) => E.alturaEn(esc, q.x + d * g.s, q.z - d * g.c); s += (f(30) - f(-30)) * .004; } return s; };
  const otro = mu.slice().reverse(); if (vale(otro) > vale(mu)) mu = otro;
  const g = giro(mu), pts = mu.map(q => al(g, q.x, q.z)), eje = [[0, pts[0][1]]]; let doblez = 0;
  for (const p of pts) { const u = eje[eje.length - 1]; if (p[0] > u[0] + .05) eje.push(p); else doblez = Math.max(doblez, u[0] - p[0]); }
  const corta = eje.findIndex(p => p[0] > 320); if (corta > 0) { avisos.push('el camino mide ' + eje[eje.length - 1][0].toFixed(0) + ' m: se usan los primeros 320, lo que dura un nivel'); eje.length = corta; }
  if (doblez > 2) avisos.push('el camino vuelve sobre sí mismo ' + doblez.toFixed(0) + ' m: ese trozo se salta');
  const L = eje[eje.length - 1][0], lento = x => { if (x <= 0) return eje[0][1]; for (let i = 1; i < eje.length; i++) if (eje[i][0] >= x) { const a = eje[i - 1], b = eje[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return eje[eje.length - 1][1]; }, tabla = Array.from({ length: Math.ceil(L * 4) + 2 }, (_, i) => lento(i / 4)), carril = x => { const u = Math.max(0, Math.min(tabla.length - 1.001, x * 4)), i = Math.floor(u); return tabla[i] + (tabla[i + 1] - tabla[i]) * (u - i); };
  const mundo = (x, z) => [g.x + x * g.c - z * g.s, g.z + x * g.s + z * g.c], r2 = v => Math.round(v * 1000) / 1000;
  // relieve, material y agua en una rejilla
  const paso = .5, X0 = -24, X1 = Math.ceil(L + 24), Z0 = -132, Z1 = 14, nx = Math.round((X1 - X0) / paso) + 1, nz = Math.round((Z1 - Z0) / paso) + 1;
  const alt = new Float32Array(nx * nz), agua = new Float32Array(nx * nz), mat = new Uint8Array(nx * nz), res = esc.terreno.res, pt = tam / (res - 1), ra = E.rangoAlturas(esc), lim = tam / 2 - .01, cl = v => Math.max(-lim, Math.min(lim, v));
  const ultimo = esc.elementos.length ? E.aguaEn : E.aguaEn;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    let [x, z] = mundo(X0 + i * paso, Z0 + j * paso); x = cl(x); z = cl(z); const k = j * nx + i; alt[k] = E.alturaEn(esc, x, z);
    mat[k] = E.materialEn(esc, Math.round((x + tam / 2) / pt), Math.round((z + tam / 2) / pt), ra);
    if (i % 2 === 0 && j % 2 === 0) { const w = ultimo(esc, x, z), v = isFinite(w) ? w : -999; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (i + a < nx && j + b < nz) agua[(j + b) * nx + i + a] = v; }
  }
  dice('relieve');
  // piezas: todo lo que no sea árbol, cocido por material en coordenadas del juego
  const M = new THREE.Matrix4().set(g.c, 0, g.s, -(g.x * g.c + g.z * g.s), 0, 1, 0, 0, -g.s, 0, g.c, g.x * g.s - g.z * g.c, 0, 0, 0, 1);
  const montones = new Map(), sitios = [], quitados = []; ed.escena.raiz.updateMatrixWorld(true);
  const v = new THREE.Vector3(), nn = new THREE.Vector3(), col = new THREE.Color();
  const lista = esc.elementos.map(e => ({ e, o: ed.escena.objetos.get(e.id), solo: -1 }));   // y los adornos repetidos, uno a uno
  for (const o of ed.escena.gAssetsInstanciados.children) if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const q = new THREE.Matrix4(); o.getMatrixAt(i, q); lista.push({ e: { tipo: 'adorno_suelto', nombre: o.name.replace('inst_', ''), x: q.elements[12], z: q.elements[14] }, o, solo: i }); }
  let sueltos = 0; for (const { e, o, solo } of lista) {
    const [x, z] = al(g, e.x, e.z), y = E.alturaEn(esc, e.x, e.z) + (e.y || 0), p = e.props || {}; if (x < -30 || x > L + 30 || z < -100) continue;
    sitios.push({ tipo: e.tipo, x: r2(x), y: r2(y), z: r2(z), radio: p.radio, densidad: p.densidad, especie: p.especie, alto: p.alto, ancho: p.ancho, modelo: p.modelo, fondo: p.fondo, grosor: p.grosor, orden: p.orden });
    if (verde.includes(e.tipo) || marcas.includes(e.tipo) || e.tipo === 'lago') continue;
    if (!o) continue;
    const trozos = [], caja = new THREE.Box3(); let tri = 0, tapa = false;
    const baja = (n) => {
      if (n.visible === false) return;
      if (n.isLOD) { if (n.levels.length) baja(n.levels[0].object); return; }
      if (n.isMesh && n.geometry.attributes.position && n.geometry.attributes.normal) {
        const ge = n.geometry, ms = [].concat(n.material), gr = ge.groups.length && Array.isArray(n.material) ? ge.groups : [{ start: 0, count: Infinity, materialIndex: 0 }], P = ge.attributes, ix = ge.index, tot = Math.min(ix ? ix.count : P.position.count, isFinite(ge.drawRange.count) ? ge.drawRange.count : Infinity);
        for (const q of gr) { const m = ms[q.materialIndex || 0]; if (!m || !m.color || m.isShaderMaterial || m.visible === false || (m.isMeshBasicMaterial && m.transparent) || (m.transparent && m.opacity < .15)) continue;
          const fin = Math.min(tot, q.start + q.count), cuantos = n.isInstancedMesh ? n.count : 1, liga = ge.userData.nCompleta && gr.length === 1 ? ge.userData.nCompleta : 0;   // la versión ligera, si la trae
          for (let c = solo < 0 ? 0 : solo; c < (solo < 0 ? cuantos : solo + 1); c++) { const X = new THREE.Matrix4(); if (n.isInstancedMesh) { n.getMatrixAt(c, X); X.premultiply(n.matrixWorld); } else X.copy(n.matrixWorld); X.premultiply(M);
            const N = new THREE.Matrix3().getNormalMatrix(X), neg = X.determinant() < 0, t = { m, p: [], n: [], u: [], c: [], ix: [] }, ya = new Map(); col.setRGB(1, 1, 1); if (n.isInstancedMesh && n.instanceColor) n.getColorAt(c, col);
            for (let k = liga || q.start; k + 2 < (liga ? ix.count : fin); k += 3) for (const h of neg ? [0, 2, 1] : [0, 1, 2]) { const s = ix ? ix.getX(k + h) : k + h; let d = ya.get(s);
              if (d === undefined) { d = ya.size; ya.set(s, d); v.fromBufferAttribute(P.position, s).applyMatrix4(X); caja.expandByPoint(v); t.p.push(v.x, v.y, v.z); nn.fromBufferAttribute(P.normal, s).applyMatrix3(N).normalize(); t.n.push(nn.x, nn.y, nn.z); t.u.push(P.uv ? P.uv.getX(s) : 0, P.uv ? P.uv.getY(s) : 0); const cc = P.color && m.vertexColors; t.c.push(col.r * (cc ? P.color.getX(s) : 1), col.g * (cc ? P.color.getY(s) : 1), col.b * (cc ? P.color.getZ(s) : 1)); }
              t.ix.push(d); }
            for (let k = 0; k < t.p.length && !tapa; k += 3) { const px = t.p[k], s = t.p[k + 2] - carril(px), py = t.p[k + 1]; if (px < 0 || px > L || s < -1.1 || s > 14) continue; const w = mundo(px, carril(px)), su = E.alturaEn(esc, cl(w[0]), cl(w[1])); if ((Math.abs(s) < 1.1 && py > su + .35 && py < su + 5) || (s >= 1.1 && s < 14 && py > su + .9 - Math.min(s, 6) * .1)) tapa = true; }
            tri += t.ix.length / 3; trozos.push(t); } } }
      for (const h of n.children) baja(h); };
    baja(o); if (!tri) { if (e.tipo === 'asset_cc0' && ![...ed.escena.gAssetsInstanciados.children].some(a => a.isInstancedMesh && a.name === 'inst_' + (e.props || {}).assetId)) sueltos++; continue; }
    if (tapa && !['plataforma', 'puente'].includes(e.tipo)) { quitados.push(e.nombre || e.tipo); continue; }
    if (tri > 60000) { quitados.push((e.nombre || e.tipo) + ' (' + Math.round(tri / 1000) + ' mil triángulos)'); continue; }
    sitios[sitios.length - 1].caja = [caja.min.x, caja.min.z, caja.max.x, caja.max.z].map(r2); sitios[sitios.length - 1].tri = tri;
    const losa = Math.floor((caja.min.x + caja.max.x) / 2 / 28);
    for (const t of trozos) { const m = t.m, k = losa + '|' + (m.map ? m.map.source.uuid + m.map.repeat.x : '') + m.color.getHexString() + (m.side === 2) + (m.alphaTest > 0) + (m.transparent && m.opacity < 1 ? m.opacity : '') + (m.emissive && m.emissiveIntensity > 0 ? m.emissive.getHexString() : ''); if (!montones.has(k)) montones.set(k, []); montones.get(k).push(t); }
  }
  if (sueltos) avisos.push(sueltos + ' adornos se descargan de internet y no están en el repositorio: no se ponen');
  dice('piezas');
  const sale = new THREE.Group(); let tris = 0;
  for (const [k, l] of montones) {
    let nv = 0, ni = 0; for (const t of l) { nv += t.p.length / 3; ni += t.ix.length; } const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), u = new Float32Array(nv * 2), c = new Float32Array(nv * 3), ix = new Uint32Array(ni); let a = 0, b = 0;
    const m = l[0].m; for (const t of l) { p.set(t.p, a * 3); n.set(t.n, a * 3); u.set(t.u, a * 2); c.set(t.c, a * 3); for (let i = 0; i < t.ix.length; i++) ix[b + i] = t.ix[i] + a; a += t.p.length / 3; b += t.ix.length; }
    if (m.map) { m.map.updateMatrix(); const w = new THREE.Vector2(); for (let i = 0; i < nv; i++) { w.set(u[i * 2], u[i * 2 + 1]).applyMatrix3(m.map.matrix); u[i * 2] = w.x; u[i * 2 + 1] = w.y; } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(p, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(n, 3)); ge.setAttribute('uv', new THREE.BufferAttribute(u, 2)); ge.setAttribute('color', new THREE.BufferAttribute(c, 3)); ge.setIndex(new THREE.BufferAttribute(ix, 1));
    let mapa = null; if (m.map && m.map.image) { mapa = m.map.clone(); mapa.repeat.set(1, 1); mapa.offset.set(0, 0); mapa.rotation = 0; mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping; }
    const x = new THREE.MeshStandardMaterial({ name: 'm' + sale.children.length, map: mapa, color: m.color.clone(), roughness: m.roughness ?? .9, metalness: Math.min(m.metalness ?? 0, .5), side: m.side, alphaTest: m.alphaTest, transparent: m.transparent && m.opacity < 1, opacity: m.opacity, vertexColors: true });
    if (m.emissive) { x.emissive.copy(m.emissive); x.emissiveIntensity = Math.min(m.emissiveIntensity, 1); } const o = new THREE.Mesh(ge, x); o.name = 'pieza' + sale.children.length; sale.add(o); tris += ni / 3;
  }
  const b64 = async b => { const f = new FileReader(); return new Promise(r => { f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(new Blob([b])); }); };
  const glb = sale.children.length ? await new GLTFExporter().parseAsync(sale, { binary: true, maxTextureSize: 512 }) : null;
  dice('glb');
  const ho = v => Math.round(v * 100) / 100, junto = []; for (let x = 0; x <= L; x += .25) { const w = mundo(x, carril(x)); junto.push([x, r2(carril(x)), ho(E.alturaEn(esc, w[0], w[1])), ho(Math.max(-999, E.aguaEn(esc, w[0], w[1])))]); }
  return { info: { nombre: esc.nombre, mar: esc.terreno.agua && esc.terreno.agua.activa ? esc.terreno.agua.nivel : null, bioma: esc.terreno.bioma, hora: (esc.ambiente || {}).hora, camino: cam.nombre, ancho: cam.ancho, largo: L, x0: X0, z0: Z0, paso, nx, nz, junto, sitios, avisos, quitados, triangulos: tris, piezas: sale.children.length }, alt: await b64(alt.buffer), agua: await b64(agua.buffer), mat: await b64(mat.buffer), glb: glb && await b64(glb) };
})(); }

(async () => {
  const t0 = Date.now(), s = http.createServer((q, r) => { const p = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(R) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1');
  await new Promise(r => s.on('listening', r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let mal = 0; try {
    const g = await b.newPage({ viewport: { width: 320, height: 180 } }); g.on('pageerror', e => console.log('  aviso del editor:', e.message.slice(0, 160)));
    g.on('console', m => m.text().startsWith('PASO') && console.log('  ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s', m.text().slice(5))); if (process.env.DETALLE) g.on('requestfailed', r => console.log('  sin red:', r.url().slice(0, 120))); g.on('crash', () => console.log('  el navegador se ha quedado sin memoria'));
    const loc = path.join(R, 'node_modules/three'); if (fs.existsSync(loc)) await g.route(/three@[\d.]+\//, r => r.fulfill({ path: path.join(loc, r.request().url().match(/three@[\d.]+\/([^?]*)/)[1]), contentType: 'text/javascript' }));
    await g.goto('http://127.0.0.1:' + s.address().port + '/editor.html?plantilla=vacio', { waitUntil: 'commit' }); await g.waitForFunction('window.__editor && window.WorldAPI && window.WorldAPI.loadBlueprint && window.__editor.esc', null, { timeout: 60000, polling: 250 });
    const o = await g.evaluate(enPagina, [fs.readFileSync(MAPA, 'utf8'), CAMINO]); fs.mkdirSync(SALE, { recursive: true });
    fs.writeFileSync(path.join(SALE, 'mapa.json'), JSON.stringify(o)); const a = path.join(SALE, 'mapa.glb'); if (o.glb) fs.writeFileSync(a, Buffer.from(o.glb, 'base64')); else fs.rmSync(a, { force: true });
    const i = o.info; console.log(`mapa: ${i.nombre} · camino «${i.camino}» de ${i.largo.toFixed(0)} m · ${i.piezas} piezas, ${Math.round(i.triangulos / 1000)} mil triángulos · ${((Date.now() - t0) / 1000).toFixed(0)} s`); for (const x of i.avisos) console.log('  ojo:', x); if (i.quitados.length) console.log('  no se ponen (tapan el paso o pesan demasiado):', i.quitados.join(', '));
  } catch (e) { mal = 1; console.log('FALLA', e.message.slice(0, 600)); }
  await b.close(); s.close(); process.exit(mal);
})();
