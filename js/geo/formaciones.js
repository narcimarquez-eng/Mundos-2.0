// Formaciones de GeoloJS 0.9 para el tipo 'afloramiento': farallón de mar, torre de granito, columnas y calzada de basalto y
// mesa (AFLORAMIENTOS.nuevas en js/escenario-core.js). Aquí se piden al worker y se registran sus choques; el dibujo, las
// piedras del pie y el asiento en el terreno están en js/geo/afloramientos.js.
import * as THREE from 'three';
import { mallaFormacion } from './formaciones-malla.js';

let _worker = null, _sinWorker = false, _n = 0, _ver = 0;
const _pedidos = new Map(), _mallas = new Map(); // clave → Promise<{ geo, cajas }>

function calcular(plan) {
  if (_sinWorker || typeof Worker === 'undefined') return Promise.resolve().then(() => mallaFormacion(plan));
  if (!_worker) {
    _worker = new Worker(new URL('./formaciones-worker.js', import.meta.url), { type: 'module' });
    _worker.onmessage = ({ data }) => {
      const q = _pedidos.get(data.n);
      if (!q) return;
      _pedidos.delete(data.n);
      if (data.error) q.mal(new Error(data.error)); else q.bien(data.m);
    };
    _worker.onerror = e => { // sin worker se calcula aquí mismo: son unas decenas de milisegundos
      console.warn('[formaciones] El worker falló; se calcula en el hilo principal.', e && e.message);
      _sinWorker = true;
      for (const q of _pedidos.values()) Promise.resolve().then(() => mallaFormacion(q.plan)).then(q.bien, q.mal);
      _pedidos.clear();
    };
  }
  return new Promise((bien, mal) => { const n = ++_n; _pedidos.set(n, { bien, mal, plan }); _worker.postMessage({ n, plan }); });
}

export function pedirFormacion(def, semilla, lod, raiz, alTerminar) {
  const k = [def.kind, def.form, semilla, lod, raiz].join('|');
  if (!_mallas.has(k)) {
    const p = calcular({ kind: def.kind, form: def.form, semilla, lod, raiz, cajas: lod !== 'far' }).then(m => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(m.colors, 3));
      geo.setIndex(new THREE.BufferAttribute(m.indices, 1));
      alTerminar(geo);
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      geo.userData.compartida = true; // la comparten las formaciones iguales
      return { geo, cajas: m.cajas };
    });
    p.catch(() => _mallas.delete(k));
    _mallas.set(k, p);
  }
  return _mallas.get(k);
}

// Choques: una caja por escalón de la silueta. El SDK las recoge de escena.construccionesVivas, como las de KonstruktJS
export function registrarChoques(escena, el, cajas, asiento, k) {
  const a = (el.rotY || 0) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
  escena.construccionesVivas = escena.construccionesVivas || new Map();
  escena.construccionesVivas.set(el.id, {
    tipo: 'afloramiento', _ver: 'f' + (++_ver),
    colisionadores: cajas.map(([x, z, hx, hz, y], i) => ({
      id: el.id + '_f' + i, material: 'stone', x: el.x + (x * cos + z * sin) * k, z: el.z + (-x * sin + z * cos) * k,
      hx: hx * k, hz: hz * k, yMin: asiento.suelo - 1, yMax: asiento.y + y * k, cos, sin, rotY: a
    }))
  });
}
