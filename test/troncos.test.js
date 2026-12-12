// Trozos del tronco glb/naturaleza/tronco.glb cortados por donde se quiera (js/troncos.mjs)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// Lee la primera malla de un .glb (posición, normal, uv e índices) sin Three.js
function leerGLB(ruta) {
  const b = fs.readFileSync(ruta);
  const lj = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + lj)), bin = 20 + lj + 8;
  const acc = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], off = bin + (v.byteOffset || 0) + (a.byteOffset || 0);
    const n = a.count * ({ SCALAR: 1, VEC2: 2, VEC3: 3 })[a.type];
    const C = a.componentType === 5126 ? Float32Array : a.componentType === 5125 ? Uint32Array : Uint16Array;
    return new C(b.buffer.slice(b.byteOffset + off, b.byteOffset + off + n * C.BYTES_PER_ELEMENT));
  };
  const pr = j.meshes[0].primitives[0];
  return { pos: acc(pr.attributes.POSITION), nor: acc(pr.attributes.NORMAL), uv: acc(pr.attributes.TEXCOORD_0), idx: Array.from(acc(pr.indices)) };
}
const malla = leerGLB(path.join(__dirname, '..', 'glb', 'naturaleza', 'tronco.glb'));
const T = () => import('../js/troncos.mjs');

// Volumen de una malla cerrada (teorema de la divergencia): si las tapas cierran bien, sale el de un cilindro parecido
function volumen(r) {
  let v = 0;
  for (let i = 0; i < r.pos.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = r.pos.slice(i, i + 9);
    v += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
  }
  return v;
}

test('un trozo del tronco: dentro del corte, centrado, con sus dos tapas y cerrado', async () => {
  const { cortarTronco } = await T();
  const r = cortarTronco(malla, 0.6, 1.8);
  assert.ok(Math.abs(r.largo - 1.2) < 1e-9);
  let yMin = Infinity, yMax = -Infinity;
  for (let i = 1; i < r.pos.length; i += 3) { yMin = Math.min(yMin, r.pos[i]); yMax = Math.max(yMax, r.pos[i]); }
  assert.ok(Math.abs(yMin + 0.6) < 1e-4 && Math.abs(yMax - 0.6) < 1e-4, `de -0,6 a 0,6 (${yMin}, ${yMax})`);
  assert.ok(r.contornos.abajo >= 1 && r.contornos.arriba >= 1, 'tapa los dos cortes');
  assert.ok(r.radio > 0.1 && r.radio < 0.26, `radio de tronco (${r.radio.toFixed(3)})`);
  assert.strictEqual(r.grupos.length, 2);
  assert.strictEqual(r.grupos[0].cuenta + r.grupos[1].cuenta, r.cuenta);
  // cerrado y bien orientado: volumen positivo y del orden de π·r²·largo
  const v = volumen(r), cil = Math.PI * r.radio * r.radio * r.largo;
  assert.ok(v > 0.75 * cil && v < 1.3 * cil, `volumen ${v.toFixed(4)} ~ cilindro ${cil.toFixed(4)}`);
  // las tapas miran hacia fuera
  const t0 = r.grupos[1].inicio;
  let abajo = 0, arriba = 0;
  for (let k = t0; k < r.cuenta; k++) { const ny = r.nor[k * 3 + 1]; if (ny < -0.99) abajo++; else if (ny > 0.99) arriba++; }
  assert.ok(abajo > 0 && arriba > 0);
});

test('cortes por cualquier sitio y tramos por semilla', async () => {
  const { cortarTronco, elegirTramo } = await T();
  for (const [a, b] of [[0.05, 0.4], [1.234, 2.1], [0.3, 2.45], [1.9, 2.0]]) {
    const r = cortarTronco(malla, a, b);
    assert.ok(r.contornos.abajo >= 1 && r.contornos.arriba >= 1, `tapas en ${a}–${b}`);
    assert.ok(volumen(r) > 0, `cerrado en ${a}–${b}`);
  }
  const t1 = elegirTramo(0, 2.5, 1, 7), t2 = elegirTramo(0, 2.5, 1, 7), t3 = elegirTramo(0, 2.5, 1, 8);
  assert.deepStrictEqual(t1, t2, 'misma semilla, mismo trozo');
  assert.notDeepStrictEqual(t1, t3, 'otra semilla, otro trozo');
  assert.ok(t1[0] >= 0 && t1[1] <= 2.5 && Math.abs(t1[1] - t1[0] - 1) < 1e-9);
  const largo = elegirTramo(0, 2.5, 4, 3);
  assert.ok(largo[0] >= 0 && largo[1] <= 2.5, 'si se pide más largo que el modelo, se queda en el modelo entero');
});
