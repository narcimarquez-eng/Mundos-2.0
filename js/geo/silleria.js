// Sillería: levanta muros, arcos y columnas piedra a piedra con las piezas talladas en Blender (tools/blender/ruinas.py).
// Cada clase de pieza es un InstancedMesh, así que un muro de cientos de sillares son pocas órdenes de dibujo.
import * as THREE from 'three';
import { RUINAS } from '../esculturas/ruinas-datos.js';
import { leerEscultura } from '../esculturas/leer.js';
import { crearMaterialPolyHaven } from '../fotorrealismo.js';
import { materialRoca } from '../rocas.js';
import { RepartoLejano } from '../reparto-lejano.js';
import { prepararGeoDetalle } from './comun.js';

// Las fotos de mampostería ya traen sus juntas: sobre una piedra suelta se verían muros en miniatura. Con ellas se usa roca
// maciza del mismo tono. [foto de js/rocas.js, tinte]
const TONO = {
  medieval_blocks_05: ['gris', '#e6c898'], stone_wall: ['gris', '#d9c19a'],
  rock_wall_04: ['granito', '#cdb691'], rustic_stone_wall_02: ['granito', '#d8bd90'], castle_brick_02_red: ['ocre', '#b8674c']
};
export function materialPiedraTallada(idPiedra, metros, relieve) {
  const t = TONO[idPiedra];
  return t ? materialRoca(t[0], metros || 1.6, new THREE.Color(t[1]), relieve == null ? 0.4 : relieve)
    : crearMaterialPolyHaven(idPiedra, { vertexColors: true, roughness: 0.9, normalScale: 1.2, fallbackCategoria: 'piedra' });
}

const GEOS = {};
function geoPieza(clave) {
  if (GEOS[clave]) return GEOS[clave];
  const { geo, sombra } = leerEscultura(RUINAS[clave]), col = new Float32Array(sombra.length * 3);
  const p = geo.attributes.position, junta = /^(sillar|dovela)/.test(clave);
  for (let i = 0; i < sombra.length; i++) {
    let c = 0.36 + 0.7 * sombra[i];
    if (junta && (Math.abs(p.getX(i)) > 0.43) + (Math.abs(p.getY(i)) > 0.43) + (Math.abs(p.getZ(i)) > 0.43) > 1) c *= 0.55; // tierra en las juntas
    col[i * 3] = c; col[i * 3 + 1] = c * 0.99; col[i * 3 + 2] = c * 0.97;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  prepararGeoDetalle(geo, 1.5);
  geo.computeBoundingSphere();
  geo.userData.compartida = true;
  return (GEOS[clave] = geo);
}

// De lejos, un sillar es una caja (algo menor: el relleno oscuro hace de junta) y un tambor un cilindro
const LEJOS = 45; // m
let caja = null, rollo = null;
function geoLejos(clave) {
  const pinta = g => { prepararGeoDetalle(g, 1.5, 0.93); g.userData.compartida = true; return g; };
  if (/^(sillar|dovela)/.test(clave)) return caja || (caja = pinta(new THREE.BoxGeometry(0.955, 0.93, 0.96)));
  return clave === 'tambor' ? rollo || (rollo = pinta(new THREE.CylinderGeometry(0.95, 0.95, 1, 10))) : null;
}

const _o = new THREE.Object3D(), _p = new THREE.Vector3(), _c = new THREE.Color();
export class Silleria {
  constructor(rnd) { this.rnd = rnd; this.piezas = {}; this.cimas = []; } // cimas: piedras sin nada encima (ahí crece el musgo)

  // Una pieza de w × h × d metros centrada en (x, y, z)
  poner(clave, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, tono = 1) {
    _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz); _o.scale.set(w, h, d); _o.updateMatrix();
    const k = tono * (0.84 + this.rnd() * 0.3), v = (this.rnd() - 0.5) * 0.07; // cada piedra, de su veta
    (this.piezas[clave] || (this.piezas[clave] = [])).push([_o.matrix.clone(), k + v, k, k - v]);
  }
  sillar(w, h, d, x, y, z, rx, ry, rz, tono) {
    const media = Math.floor(this.rnd() * 4), vuelta = this.rnd() < 0.5 ? Math.PI : 0; // la misma piedra, del derecho o del revés
    this.poner('sillar' + media, w, h, d, x, y, z, rx, (ry || 0) + vuelta, vuelta ? -(rz || 0) : rz, tono);
  }

  // Muro de hiladas con las juntas alternadas. `cima(u)` da su altura en cada punto (u, de −ancho/2 a ancho/2): donde baja,
  // faltan piedras. Las cajas de choque de js/mundo-sdk.js son lisas: el muro no debe salirse de ancho × fondo más que unos cm.
  muro({ x = 0, z = 0, ang = 0, ancho, fondo, y0, cima, hilada = 0.6, mella = 0.5, tono = 1 }) {
    const { rnd } = this, c = Math.cos(ang), s = Math.sin(ang), alMundo = (u, w) => [x + c * u + s * w, z - s * u + c * w];
    let techo = -Infinity;
    for (let u = -0.5; u <= 0.5; u += 0.05) techo = Math.max(techo, cima(u * ancho));
    const n = Math.max(1, Math.round((techo - y0) / hilada)), h = (techo - y0) / n;
    let abajo = null;
    for (let f = 0; f < n; f++) {
      const y = y0 + (f + 0.5) * h, fila = [];
      // reparto de la hilada: piedras desiguales, con la primera a medias en las filas pares
      const cortes = [-ancho / 2], paso = Math.min(ancho, h * 1.9);
      let u = -ancho / 2 + paso * (f % 2 ? 0.55 : 1) * (0.85 + rnd() * 0.3);
      while (u < ancho / 2 - paso * 0.45) { cortes.push(u); u += paso * (0.75 + rnd() * 0.55); }
      cortes.push(ancho / 2);
      for (let k = 0; k + 1 < cortes.length; k++) {
        const w = cortes[k + 1] - cortes[k], um = (cortes[k] + cortes[k + 1]) / 2, falta = cima(um) - (y + h / 2);
        if (falta < -h * 0.5 - rnd() * mella * 0.2 || (f > 1 && falta < mella && rnd() < 0.42 * (1 - falta / mella))) continue;
        // nada se sostiene en el aire: al menos tres cuartos de la piedra, apoyados
        if (abajo && abajo.reduce((t, q) => t + Math.max(0, Math.min(q.b, cortes[k + 1]) - Math.max(q.a, cortes[k])), 0) < w * 0.74) continue;
        const d = fondo * (0.97 + rnd() * 0.05), suelta = falta < h ? 0.05 : 0.008, [px, pz] = alMundo(um, (rnd() - 0.5) * 0.05);
        this.sillar(w * 1.01, h * 1.015, d, px, y, pz, (rnd() - 0.5) * suelta, ang + (rnd() - 0.5) * suelta, (rnd() - 0.5) * suelta, tono);
        fila.push({ a: cortes[k], b: cortes[k + 1], x: px, y: y + h / 2, z: pz, w, d, ang, cubierta: 0 });
      }
      if (abajo) for (const q of abajo) if (!fila.some(p => Math.min(p.b, q.b) - Math.max(p.a, q.a) > (q.b - q.a) * 0.4)) this.cimas.push(q);
      if (!fila.length) { abajo = null; break; }
      abajo = fila;
    }
    if (abajo) this.cimas.push(...abajo);
  }

  // Columna acanalada de tambores, con basa y, si está entera, capitel. Mide `alto` sin contar basa ni capitel.
  columna(r, alto, x, y, z, entera) {
    this.poner('basa', r, 0.5, r, x, y - 0.02, z, 0, 0, 0, 0.95);
    const n = Math.max(1, Math.round(alto / (r * 2.3))), h = alto / n;
    for (let k = 0; k < n; k++) {
      const e = 1 - 0.12 * (k + 0.5) / n, ultimo = k === n - 1 && !entera; // éntasis
      this.poner(ultimo ? 'tambor_roto' : 'tambor', r * e, h * 1.01, r * e, x + (this.rnd() - 0.5) * 0.03, y + 0.22 + h * (k + 0.5), z + (this.rnd() - 0.5) * 0.03, 0, this.rnd() * 6.28, 0);
    }
    if (entera) this.poner('capitel', r * 0.92, 0.5, r * 0.92, x, y + 0.22 + alto + 0.24, z);
  }

  // Un grupo con todo. Cada fotograma cambia por piezas simples las que quedan lejos de la cámara
  grupo(mat) {
    const g = new THREE.Group(), repartos = [];
    for (const [clave, lista] of Object.entries(this.piezas)) {
      const im = new THREE.InstancedMesh(geoPieza(clave), mat, lista.length), lejos = geoLejos(clave);
      lista.forEach(([m, r, g, b], i) => { im.setMatrixAt(i, m); im.setColorAt(i, _c.setRGB(r, g, b)); });
      im.castShadow = im.receiveShadow = true;
      im.computeBoundingSphere();
      g.add(im);
      if (lejos) { const r = new RepartoLejano(THREE, im, { distancia: LEJOS, lejos }); repartos.push(r); g.add(r.lejana); }
    }
    g.userData.animar = (_t, _dt, camara) => {
      if (!camara) return;
      g.worldToLocal(_p.copy(camara.position));
      for (const r of repartos) r.actualizar(_p);
    };
    return g;
  }
}
