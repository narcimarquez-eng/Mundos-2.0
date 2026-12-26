// Las armas del arsenal (arsenal.js) en las manos de un héroe: esconde la que trae su ropa (materiales «Arma» y «Escudo» del modelo) y le
// pone la de la familia elegida. Los modelos salen de herramientas/armas/; sus agarres, medidos en el estudio de los héroes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { urlArma } from './arsenal.js';

const R = [Math.SQRT1_2, 0, 0, Math.SQRT1_2]; // en la muñeca, un cuarto de vuelta
const AGARRE = { espada: { p: [0.049, -0.0999, 0.0029], s: 1.16 }, mandoble: { p: [0.049, -0.0999, 0.0029], s: 1.157 }, hojas: { p: [0.0432, -0.0881, 0.0026], s: 1.112 }, baston: { p: [0.0448, -0.0881, 0.0026], s: 1.109 }, escudo: { p: [-0.048, -0.1763, 0.0029], s: 1.16 } };
const NUDO = 0.468, PANZA = -0.134; // dónde se ata la cuerda en cada pala del arco
const cache = new Map(); let loader = null;

// Un arma suelta: { escena } o null. t: familia (arsenal.js); tipo: espada, mandoble, hojas, baston, arco o escudo
export function traerArma(t, tipo) {
  const url = urlArma(t, tipo); if (!loader) loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url).then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.compartido = true; if (o.material.map) o.material.map.anisotropy = 4; } }); return g.scene; },
    err => { cache.delete(url); console.warn('[Crónicas] sin el arma', t, tipo, err); return null; }));
  return cache.get(url);
}
// pz: lo que da piezas() de arsenal.js. Devuelve lo que pide Manos, o null (se queda con la suya)
export async function traerPiezas(pz) {
  if (!pz) return null;
  const [arma, escudo] = await Promise.all([traerArma(pz.t, pz.tipo), pz.escudo ? traerArma(pz.t, 'escudo') : null]);
  return arma ? { ...pz, arma, broquel: escudo } : null;
}

export class Manos {
  constructor(anim, d) {
    this.d = d; this.ocultas = []; this.puestas = []; this.mov = []; this.t = Math.random() * 3; this.cuerda = null;
    let conEscudo = false; const H = anim.huesos;
    anim.obj.traverse(o => { if (o.isMesh && o.material && /^(Arma|Escudo)$/.test(o.material.name)) { const e = o.material.name === 'Escudo'; if (e && !['arco', 'espada'].includes(d.tipo)) return; if (e) conEscudo = d.tipo === 'espada'; this.ocultas.push(o); } });
    if (d.tipo === 'arco') this._arco(H, d.arma);
    else {
      this._en(H.RightHand, d.arma, AGARRE[d.tipo]); if (d.tipo === 'hojas') this._en(H.LeftHand, d.arma, AGARRE.hojas, true);
      if (conEscudo) { if (d.broquel) this._en(H.LeftHand, d.broquel, AGARRE.escudo); else this.ocultas = this.ocultas.filter(o => o.material.name !== 'Escudo'); }
    }
    for (const o of this.ocultas) o.visible = false;
  }
  _en(hueso, escena, g, izq) {
    if (!hueso) return; const o = escena.clone(); o.position.set(izq ? -g.p[0] : g.p[0], g.p[1], g.p[2]); o.quaternion.fromArray(R); o.scale.set(izq ? -g.s : g.s, g.s, g.s); this._pon(hueso, o);
  }
  _pon(padre, o) { padre.add(o); this.puestas.push(o); o.traverse(q => { if (q.userData.mov) this.mov.push({ q, m: q.userData, p: q.position.clone(), s: q.scale.clone() }); }); }
  // La empuñadura va con la mano y cada pala con su hueso, que se dobla al tensar. La cuerda se tiende aquí: la del modelo es de otro arco
  _arco(H, escena) {
    const arriba = H.BowLimbUpper, abajo = H.BowLimbLower, grupo = arriba && arriba.parent; if (!grupo || !abajo) return;
    const o = escena.clone(), de = n => o.getObjectByName(n), baja = (n, padre, y) => { const q = de(n); if (!q) return; q.position.y = y; this._pon(padre, q); };
    baja('ArcoArriba', arriba, -0.115); baja('ArcoAbajo', abajo, 0.115); baja('ArcoCentro', grupo, 0);
    const mat = new THREE.MeshStandardMaterial({ color: '#d8ccb0', roughness: 0.9 }), geo = new THREE.CylinderGeometry(0.0035, 0.0035, 1, 5).translate(0, 0.5, 0);
    this.cuerda = { arriba, abajo, mano: H.BowServing, mat, geo, hilos: [0, 1].map(() => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; this._pon(grupo, m); return m; }) }; this._tender();
  }
  _tender() {
    const c = this.cuerda, n = _n.set(0, 0, PANZA); if (c.mano) n.copy(c.mano.position); if (n.z > PANZA) n.z = PANZA; // en reposo, recta de pala a pala
    [c.arriba, c.abajo].forEach((h, i) => { h.updateMatrix(); const p = _p.set(0, i ? -NUDO : NUDO, PANZA).applyMatrix4(h.matrix), m = c.hilos[i]; m.position.copy(n); _d.subVectors(p, n); const l = _d.length(); m.scale.y = l; m.quaternion.setFromUnitVectors(ARRIBA, _d.multiplyScalar(1 / (l || 1))); });
  }
  actualizar(dt) {
    this.t += dt; if (this.cuerda) this._tender();
    for (const { q, m, p, s } of this.mov) { // las de grado SR llevan piezas que flotan, giran o laten
      const f = this.t / 3.2;
      if (m.mov === 'z' || m.mov === 'y') q.rotation[m.mov] = (m.giro || 1) * f * Math.PI * 2 / (m.n || 1);
      if (m.mov === 'y' || m.mov === 'sube') q.position.y = p.y + Math.sin((f + (m.f || 0)) * Math.PI * 2) * 0.012;
      if (m.mov === 'latido') q.scale.copy(s).multiplyScalar(1 + 0.13 * (0.5 - 0.5 * Math.cos(f * Math.PI * 2)) ** 2);
      if (m.mov === 'destello' && m.camino) { const k = f % 1, x = k * (m.camino.length - 1), i = Math.min(m.camino.length - 2, Math.floor(x)), a = m.camino[i], b = m.camino[i + 1]; q.position.set(a[0] + (b[0] - a[0]) * (x - i), a[1] + (b[1] - a[1]) * (x - i), p.z); q.scale.copy(s).multiplyScalar(Math.max(0.01, Math.sin(k * Math.PI))); }
    }
  }
  quitar() { for (const o of this.puestas) o.removeFromParent(); for (const o of this.ocultas) o.visible = true; if (this.cuerda) { this.cuerda.mat.dispose(); this.cuerda.geo.dispose(); } this.puestas.length = this.ocultas.length = 0; }
}
const _n = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), ARRIBA = new THREE.Vector3(0, 1, 0);
