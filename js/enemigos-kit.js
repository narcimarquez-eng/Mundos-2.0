// Enemigos del kit (assets/models/enemigos/): dónde está su modelo, su ficha y sus habilidades con partículas.
// Para traer otro: node tools/enemigos/traer.mjs <kit-web> <id>, que añade su modelo y su ficha a enemigos-kit-datos.js.
//   import { KIT, urlEnemigo, Habilidades, GOLPE } from './js/enemigos-kit.js';
//   const hab = new Habilidades(scene);
//   hab.lanzar('magmor', { x, y, z, yaw });      // las partículas de su habilidad, a la vez que el clip SpecialSkill
//   hab.actualizar(dt);                          // cada fotograma
// Los modelos miran a +Z con los pies en y = 0 y en metros. Clips: Idle, Walk, Attack, Hit, Death, SpecialSkill…
import * as THREE from 'three';
import { SkillFx, SKILL_HIT } from './vendor/kit-enemigos/efectos.js';
import { KIT } from './enemigos-kit-datos.js';

export { KIT };
export const GOLPE = SKILL_HIT; // fracción de la habilidad en la que golpea
export const urlEnemigo = id => new URL(`../assets/models/enemigos/${id}.glb`, import.meta.url).href;

export class Habilidades {
  // maximo: cuántas a la vez; con más, solo se ve el movimiento
  constructor(scene, { maximo = 6 } = {}) {
    this.scene = scene; this.maximo = maximo;
    this.vivas = []; this.libres = new Map(); this.todas = [];
  }

  _crear(id) {
    const h = KIT[id].habilidad, fx = new SkillFx({ layers: h.capas }, new THREE.Vector3(...h.origen));
    this.todas.push(fx);
    return fx;
  }

  // Deja una lista de cada: así aparecen sin tirones. Devuelve un grupo con todo a la vista, para prepararlo con la escena
  muestra(ids) {
    const g = new THREE.Group();
    for (const id of ids) {
      if (!(this.libres.get(id) || []).length) this.libres.set(id, [this._crear(id)]);
      const fx = this.libres.get(id)[0];
      for (const { obj } of fx.steps) obj.visible = true;
      g.add(fx.group);
    }
    return g;
  }
  // Tras preparar: recoge lo que enseñó muestra()
  recoger() { for (const l of this.libres.values()) for (const fx of l) { fx.update(-1); fx.group.removeFromParent(); } }

  // velocidad: la del clip; escala: la del enemigo respecto a su tamaño del kit
  lanzar(id, { x, y, z, yaw = 0, escala = 1, velocidad = 1 }) {
    if (!KIT[id] || this.vivas.length >= this.maximo) return null;
    const l = this.libres.get(id), fx = (l && l.pop()) || this._crear(id), h = KIT[id].habilidad;
    fx.group.position.set(x, y + 0.06, z); fx.group.rotation.y = yaw; fx.group.scale.setScalar(h.escala * escala);
    this.scene.add(fx.group);
    const v = { id, fx, t: 0, dura: h.dura / velocidad };
    this.vivas.push(v);
    return v;
  }

  cortar(v) {
    const i = this.vivas.indexOf(v); if (i < 0) return;
    this.vivas.splice(i, 1); v.fx.update(-1); v.fx.group.removeFromParent();
    if (!this.libres.has(v.id)) this.libres.set(v.id, []);
    this.libres.get(v.id).push(v.fx);
  }

  actualizar(dt) {
    for (let i = this.vivas.length - 1; i >= 0; i--) {
      const v = this.vivas[i]; v.t += dt;
      if (v.t >= v.dura) this.cortar(v); else v.fx.update(v.t / v.dura);
    }
  }

  destruir() { for (const fx of this.todas) fx.dispose(); this.todas.length = this.vivas.length = 0; this.libres.clear(); }
}
