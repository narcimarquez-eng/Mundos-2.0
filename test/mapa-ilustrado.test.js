// Mapa ilustrado (js/mapa-ilustrado.js): coordenadas, agua en su sitio y dibujo repetible, con un lienzo de mentira
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');

const lienzos = [];
function lienzo(w, h) {
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createImageData' ? (a, b) => ({ data: new Uint8ClampedArray(a * b * 4) })
    : k === 'putImageData' ? im => { c.puntos = im.data; } : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const c = { width: w, height: h, getContext: () => g };
  lienzos.push(c);
  return c;
}

test('aMapa y aMundo son inversas, el norte queda arriba y el lago se pinta donde está', async () => {
  const { dibujarMapa } = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'mapa-ilustrado.js')).href);
  const esc = E.crearVacio({ tam: 256, res: 129, semilla: 5 });
  esc.elementos.push({ id: 'l', tipo: 'lago', x: 60, z: -60, y: 0, rotY: 0, escala: 1, props: { radio: 24, nivel: 1 } }, { id: 'b', tipo: 'bosque', x: -60, z: 60, y: 0, rotY: 0, escala: 1, props: { radio: 30, semilla: 3 } });
  const m = dibujarMapa(E, esc, { ancho: 128 }, lienzo);
  assert.strictEqual(m.canvas.width, 128);
  assert.deepStrictEqual(m.aMapa(-128, -128), { u: 0, v: 0 });
  const p = m.aMundo(0.75, 0.25), q = m.aMapa(p.x, p.z);
  assert.ok(p.x === 64 && p.z === -64 && q.u === 0.75 && q.v === 0.25);
  const datos = lienzos.find(c => c.puntos).puntos, color = (u, v) => { const k = (Math.floor(v * 128) * 128 + Math.floor(u * 128)) * 4; return [...datos.slice(k, k + 3)]; };
  const [r, , b] = color(0.735, 0.265), [r2, , b2] = color(0.25, 0.25);
  assert.ok(b > r, 'el lago es azulado');
  assert.ok(r2 > b2, 'la tierra es ocre');
  esc.elementos.length = 0; esc.terreno.alturas.fill(20); esc.terreno.alturas[0] = 0; // explanada justo en una cota
  lienzos.length = 0;
  dibujarMapa(E, esc, { ancho: 128 }, lienzo);
  const llano = lienzos.find(c => c.puntos).puntos, brillo = k => llano[k * 4] + llano[k * 4 + 1] + llano[k * 4 + 2];
  assert.ok(brillo(64 * 128 + 64) > 480, 'lo llano no se pinta como curva de nivel');
  lienzos.length = 0;
  dibujarMapa(E, esc, { ancho: 128 }, lienzo);
  assert.deepStrictEqual([...lienzos.find(c => c.puntos).puntos.slice(0, 400)], [...llano.slice(0, 400)], 'mismo mundo, mismo dibujo');
});
