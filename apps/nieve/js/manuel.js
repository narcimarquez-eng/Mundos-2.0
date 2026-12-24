// Manuel de pie en la tabla. Su modelo de verdad NO está en ningún repositorio (es público y se basa en un niño real): solo se
// busca al jugar en tu ordenador, en modelos/manuel.glb o en la web de la playa. Si no está, sale el niño de dibujos inventado.
// La postura no usa animaciones: se dice hacia dónde apunta cada hueso, así vale para los dos esqueletos.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';

const DIBUJO = 'apps/nieve/modelos/nino.glb', EN_CASA = ['apps/nieve/modelos/manuel.glb', '../mi-perro/web/nino.glb'];
const local = () => /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(location.hostname);
const HUESOS = { raiz: 'Hips', columna: 'Spine', cabeza: 'Head', brazo_L: 'LeftArm', antebrazo_L: 'LeftForeArm', mano_L: 'LeftHand', brazo_R: 'RightArm', antebrazo_R: 'RightForeArm', mano_R: 'RightHand',
  pierna_L: 'LeftUpLeg', espinilla_L: 'LeftLeg', pie_L: 'LeftFoot', pierna_R: 'RightUpLeg', espinilla_R: 'RightLeg', pie_R: 'RightFoot' };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), ARRIBA = new THREE.Vector3(0, 1, 0);

export class Manuel {
  constructor() { this.grupo = new THREE.Group(); this.grupo.name = 'manuel'; this.t = 0; this.h = {}; this.encoge = 0.35; this.brazos = 0; this.deVerdad = false; }

  async cargar() {
    let g = null; const cargador = new GLTFLoader();
    if (local()) for (const r of EN_CASA) { try { const p = await fetch(r, { method: 'HEAD' }); if (p.ok) { g = await cargador.loadAsync(r); this.deVerdad = true; break; } } catch (e) { /* no está: se prueba el siguiente */ } }
    g = g || await cargador.loadAsync(DIBUJO);
    const m = g.scene, fuera = []; let cuerpo = null;
    m.traverse(o => {
      if (/^Bal[oó]n/i.test(o.name) || /^Casco/.test(o.name)) fuera.push(o);
      if (o.isBone) for (const [k, n] of Object.entries(HUESOS)) if (o.name === k || o.name.replace(/^mixamorig:?/, '') === n) this.h[k] = o;
    });
    for (const o of fuera) o.removeFromParent();
    m.traverse(o => {
      if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; if (o.isSkinnedMesh && !cuerpo) cuerpo = o;
      for (const t of Array.isArray(o.material) ? o.material : [o.material]) { t.metalness = 0; t.metalnessMap = null; if (!this.deVerdad) { if (/^Camiseta/.test(t.name)) t.color.set('#f08a1c'); if (/^Pantalon/.test(t.name)) t.color.set('#2a3550'); } }
    });
    if (!this.deVerdad) this._sinPielTapada(m);
    const falta = Object.keys(HUESOS).filter(k => !this.h[k]); if (falta.length) throw new Error('Al modelo le faltan huesos: ' + falta.join(', '));
    const caja = new THREE.Box3().setFromObject(cuerpo), k = 1.2 / (caja.max.y - caja.min.y); m.scale.multiplyScalar(k); m.position.y = -caja.min.y * k;
    this.modelo = m; this.grupo.add(m); this.grupo.updateMatrixWorld(true); this.base = m.position.y;
    this.reposo = Object.values(this.h).map(b => [b, b.quaternion.clone()]);
    this.tobillo = Math.min(this._y('pie_L'), this._y('pie_R')); this.pies = ['pie_L', 'pie_R'].map(n => [n, this.h[n].getWorldQuaternion(new THREE.Quaternion())]);
  }
  // En el dibujo, la piel del muslo asoma por el pantalón al doblar la rodilla: se quita la que queda debajo de la ropa
  _sinPielTapada(m) {
    let piel = null, ropa = null; m.traverse(o => { if (o.isSkinnedMesh) { if (/^Piel/.test(o.material.name)) piel = o; if (/^Pantalon/.test(o.material.name)) ropa = o; } }); if (!piel || !ropa) return;
    ropa.geometry.computeBoundingBox(); const { min, max } = ropa.geometry.boundingBox, g = piel.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bajo = min.y + (max.y - min.y) * 0.12;
    const tapada = i => { let k = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, k)) k = j; return p.getY(i) > bajo && p.getY(i) < max.y && /^(pierna|espinilla|raiz|columna)/.test(piel.skeleton.bones[si.getComponent(i, k)].name); };
    const q = []; for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map(k => g.index.getX(i + k)); if (!t.every(tapada)) q.push(...t); } g.setIndex(q);
  }
  _y(n) { return this.grupo.worldToLocal(this.h[n].getWorldPosition(v1)).y; }
  // Gira el hueso para que apunte de su articulación a la siguiente en la dirección dada (x izquierda, y arriba, z al frente)
  _apuntar(n, hasta, x, y, z) {
    const b = this.h[n]; b.updateWorldMatrix(true, true); this.h[hasta].getWorldPosition(v2).sub(b.getWorldPosition(v1)).normalize(); v1.set(x, y, z).normalize().applyQuaternion(this.qg);
    this._mundo(b, q1.setFromUnitVectors(v2, v1).multiply(b.getWorldQuaternion(q2)));
  }
  _mundo(b, q) { b.quaternion.copy(b.parent.getWorldQuaternion(q3).invert().multiply(q)); }

  // o: { aire, vel, ladeo, rema, celebra }
  actualizar(dt, o) {
    if (!this.modelo) return; this.t += dt; const { damp } = THREE.MathUtils, h = this.h;
    this.encoge = damp(this.encoge, o.celebra ? 0 : o.aire ? 0.85 : o.golpe ? 1 : 0.4, o.golpe ? 16 : 7, dt); this.brazos = damp(this.brazos, o.celebra ? 1 : o.aire ? 0.45 : 0, 8, dt);
    for (const [b, q] of this.reposo) b.quaternion.copy(q);
    this.grupo.updateWorldMatrix(true, true); this.qg = this.grupo.getWorldQuaternion(this.qg || new THREE.Quaternion());
    const c = this.encoge, vaiven = Math.sin(this.t * 5) * 0.06 * Math.min(1, o.vel / 8), a = this.brazos, salto = o.celebra ? Math.sin(this.t * 9) * 0.12 : 0, rodilla = 0.25 + c * 1.1;
    this._apuntar('columna', 'cabeza', o.ladeo * 0.3 + 0.05, 1, 0.12 + c * 0.5);
    for (const [l, s] of [['L', 1], ['R', -1]]) {
      this._apuntar('pierna_' + l, 'espinilla_' + l, s * 0.62, -1, rodilla); this._apuntar('espinilla_' + l, 'pie_' + l, s * 0.12, -1, -rodilla * 0.72);
      const sube = -0.25 + a * 1.2 + vaiven * s + salto + s * o.ladeo * 0.5;
      this._apuntar('brazo_' + l, 'antebrazo_' + l, s, sube, 0.15); this._apuntar('antebrazo_' + l, 'mano_' + l, s * (1 - a * 0.55), sube + 0.15 + a * 0.5, 0.4 - a * 0.2);
    }
    for (const [n, q] of this.pies) { h[n].parent.updateWorldMatrix(true, false); this._mundo(h[n], q1.copy(this.qg).multiply(q)); }
    // mira hacia donde baja, que es su izquierda; al celebrar, al frente
    h.cabeza.parent.updateWorldMatrix(true, false); q1.copy(this.qg).multiply(q2.setFromAxisAngle(ARRIBA, o.celebra ? 0 : 1.05)); q1.multiply(q2.copy(this.qg).invert()).multiply(h.cabeza.getWorldQuaternion(q3).clone()); this._mundo(h.cabeza, q1);
    // los pies, siempre en la tabla
    this.grupo.updateMatrixWorld(true); this.modelo.position.y += this.tobillo - Math.min(this._y('pie_L'), this._y('pie_R'));
  }
}
