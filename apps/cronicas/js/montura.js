// El poni: espera en la plaza, acude al silbido y lleva al jinete al trote o al galope. El movimiento con colisiones es
// el del jugador (jugador.js, `montado`); aquí están el modelo, su animación, la llamada y la postura del jinete.
import * as THREE from 'three';
import { ModeloAnimado } from './modelos.js';

export const PONI = { x: 14, z: 172, paso: 7.5, galope: 15.5, asiento: 0.62, atras: 0.22, cerca: 3.2 };
const RECORTE = { radio: 1.8, alto: 1, distancia: { movil: 110, equilibrado: 130, cinematografico: 160 } };

export class Montura {
  constructor({ scene, datos, alturaEn, sueloEn }) {
    this.scene = scene; this.alturaEn = alturaEn; this.sueloEn = sueloEn || alturaEn;
    this.anim = new ModeloAnimado(datos);
    this.raiz = this.anim.raiz; this.raiz.userData.recorte = RECORTE;
    this.pos = new THREE.Vector3(); this.yaw = 0; this.estado = 'quieto'; this.vel = 0;
    scene.add(this.raiz);
    this.colocar(PONI.x, PONI.z, 2.2);
    this.anim.reproducir('Idle', { fundido: 0 });
  }

  colocar(x, z, yaw) { this.pos.set(x, this.sueloEn(x, z), z); if (yaw != null) this.yaw = yaw; this.estado = 'quieto'; this._posar(); }
  distancia(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }

  // Silbido: aparece a la espalda del jugador (fuera de cuadro si estaba lejos) y viene al galope
  llamar(p, yawCamara) {
    if (this.distancia(p) > 26) {
      for (const [d, a] of [[18, 0], [18, 0.6], [18, -0.6], [11, 0], [7, 0]]) {
        const x = p.x - Math.sin(yawCamara + a) * d, z = p.z - Math.cos(yawCamara + a) * d;
        if (d > 7 && Math.abs(this.alturaEn(x, z) - p.y) > d * 0.35) continue;
        this.colocar(x, z, yawCamara); break;
      }
    }
    this.estado = 'viene'; this._tViene = 0;
  }

  // montado: { pos, yaw, velH } del jugador, o null
  actualizar(dt, p, jinete) {
    if (jinete) { this.estado = 'montado'; this.pos.copy(jinete.pos); this.yaw = jinete.yaw; this.vel = jinete.velH; }
    else if (this.estado === 'montado') { this.estado = 'quieto'; this.vel = 0; }
    else if (this.estado === 'viene') {
      const d = this.distancia(p); this._tViene += dt;
      const v = d > 2.4 ? Math.min(13, 3 + d * 1.6) : 0; this.vel += (v - this.vel) * Math.min(1, dt * 5);
      const obj = Math.atan2(p.x - this.pos.x, p.z - this.pos.z), g = Math.atan2(Math.sin(obj - this.yaw), Math.cos(obj - this.yaw));
      this.yaw += g * (1 - Math.exp(-7 * dt));
      this.pos.x += Math.sin(obj) * Math.min(d, this.vel * dt); this.pos.z += Math.cos(obj) * Math.min(d, this.vel * dt); this.pos.y = this.sueloEn(this.pos.x, this.pos.z);
      if (d < 2.4 || this._tViene > 9) { this.estado = 'quieto'; this.vel = 0; }
    } else this.vel = 0;
    const v = this.vel, a = this.anim;
    if (v > 9) a.reproducir('Run', { velocidad: THREE.MathUtils.clamp(v / 11, 0.8, 1.5), fundido: 0.2 });
    else if (v > 3) a.reproducir('Trot', { velocidad: THREE.MathUtils.clamp(v / 5, 0.7, 1.6), fundido: 0.2 });
    else if (v > 0.4) a.reproducir('Walk', { velocidad: THREE.MathUtils.clamp(v / 1.6, 0.6, 1.8), fundido: 0.25 });
    else a.reproducir('Idle', { fundido: 0.35 });
    if (this.distancia(p) < 120) a.actualizar(dt);
    this._posar(dt);
  }

  // Sobre el suelo e inclinado según la cuesta (medida entre las patas de delante y las de atrás)
  _posar(dt) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), h = k => this.alturaEn(this.pos.x + s * k, this.pos.z + c * k);
    const incl = this.estado === 'montado' && this.pos.y > h(0) + 0.4 ? 0 : THREE.MathUtils.clamp(-Math.atan2(h(0.8) - h(-0.8), 1.6), -0.5, 0.5);
    this._incl = this._incl == null || !dt ? incl : this._incl + (incl - this._incl) * Math.min(1, dt * 9);
    this.raiz.position.copy(this.pos); this.raiz.rotation.set(this._incl, this.yaw, 0, 'YXZ');
  }

  destruir() { this.scene.remove(this.raiz); this.anim.destruir(); }
}

// Postura de jinete: piernas abiertas y dobladas, manos a las riendas. Los huesos están sin girar en su pose de reposo.
const POSE = { UpLeg: [-1.15, 0, 0.42], Leg: [1.25, 0, -0.12], Foot: [-0.1, 0, 0], Arm: [-0.55, 0, 0.12], ForeArm: [-0.75, 0, 0] };
const _e = new THREE.Euler();
export function posturaJinete(huesos, fase, vel) {
  const bote = Math.sin(fase) * Math.min(0.06, vel * 0.006);
  for (const [k, [x, y, z]] of Object.entries(POSE)) for (const [l, s] of [['Left', 1], ['Right', -1]]) { const h = huesos[l + k]; if (h) h.quaternion.setFromEuler(_e.set(x + (k === 'UpLeg' ? bote : 0), y * s, z * s)); }
  if (huesos.Spine) huesos.Spine.quaternion.setFromEuler(_e.set(0.06 + Math.min(0.24, vel * 0.016) + bote, 0, 0));
}
