// Cofres, tablones y herrajes tallados en Blender (tools/blender/carpinteria.py). `Carpinteria` va poniendo piezas y al final
// da una malla por material, con la foto en metros de verdad: la fibra de la madera no se estira por larga que sea la tabla.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CARPINTERIA } from '../esculturas/carpinteria-datos.js';
import { leerEscultura } from '../esculturas/leer.js';
import { crearMaterialPolyHaven } from '../fotorrealismo.js';

const LEIDAS = {};
const leer = clave => LEIDAS[clave] || (LEIDAS[clave] = leerEscultura(CARPINTERIA[clave]));

// La foto (sin juntas: cada tabla es de la talla) es caoba: el tinte, en lineal, la lleva a roble viejo
export const ROBLE = new THREE.Color(0.72, 1.45, 1.6);
export const materialMadera = (color = ROBLE, id = 'dark_wood') => crearMaterialPolyHaven(id, {
  vertexColors: true, color, roughness: 0.86, normalScale: 1.3, fallbackCategoria: 'madera'
});

const _o = new THREE.Object3D();
export class Carpinteria {
  constructor(rnd) { this.rnd = rnd; this.partes = {}; }

  // `material`: la clave que luego se pasa a `mallas`. `veta`: eje de la fibra ('x' o 'y'). Una escala negativa la hace en espejo.
  poner(material, clave, { x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0, veta = 'x', tono = 1, foto = 1.1 } = {}) {
    const { geo: base, sombra } = leer(clave), geo = base.clone();
    _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz); _o.scale.set(w, h, d); _o.updateMatrix();
    geo.applyMatrix4(_o.matrix);
    if (w * h * d < 0) { const i = geo.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } }
    const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3);
    const du = this.rnd(), dv = this.rnd(), k = tono * (0.86 + this.rnd() * 0.24);
    for (let i = 0; i < p.count; i++) {
      const P = [p.getX(i), p.getY(i), p.getZ(i)], N = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
      // en la cara que mira a la fibra (la testa) manda el eje que quede
      let a = veta === 'y' ? 1 : 0;
      if (N[a] > 0.75) a = a === 0 ? 2 : 0;
      const resto = [0, 1, 2].filter(e => e !== a), b = N[resto[0]] < N[resto[1]] ? resto[0] : resto[1];
      uv[i * 2] = P[a] / foto + du; uv[i * 2 + 1] = P[b] / foto + dv;
      const c = k * (0.3 + 0.74 * sombra[i]);
      col[i * 3] = c; col[i * 3 + 1] = c * 0.985; col[i * 3 + 2] = c * 0.96;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('uv2', new THREE.BufferAttribute(uv.slice(), 2));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    (this.partes[material] || (this.partes[material] = [])).push(geo);
  }

  // materiales: { clave: material }
  mallas(materiales) {
    return Object.entries(this.partes).map(([clave, geos]) => {
      const m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], materiales[clave]);
      m.name = clave; m.castShadow = m.receiveShadow = true;
      return m;
    });
  }
}
