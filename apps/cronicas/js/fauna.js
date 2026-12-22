// Animales pacíficos del reino: ciervas en grupo, zorros y conejos. Pastan, pasean y huyen de quien se acerca (a caballo o
// corriendo asusta más). No se les puede herir. Modelos de animaJS (herramientas/animales/).
import * as THREE from 'three';
import { ModeloAnimado } from './modelos.js';

// susto: metros a los que huye; corre: m/s; casa: radio por el que se mueve; pisa: hierba que tumba, en metros (radio, y
// largo si pisa delante y detrás). El conejo aplasta más de lo que ocupa: si no, la hierba alta lo tapa entero
export const ESPECIES = {
  cierva: { pisa: { radio: 0.35, largo: 0.6 }, susto: 17, corre: 9.6, casa: 14, calma: 34, recorte: { radio: 1.8, alto: 1, distancia: { movil: 95, equilibrado: 115, cinematografico: 140 } } },
  zorro: { pisa: { radio: 0.4, largo: 0.3 }, susto: 13, corre: 7.6, casa: 18, calma: 28, recorte: { radio: 0.9, alto: 0.4, distancia: { movil: 60, equilibrado: 75, cinematografico: 95 } } },
  conejo: { pisa: { radio: 0.7 }, susto: 9, corre: 7, casa: 8, calma: 20, recorte: { radio: 0.5, alto: 0.2, distancia: { movil: 38, equilibrado: 48, cinematografico: 60 } } }
};
// [especie, cuántos, x, z]
export const GRUPOS = [['cierva', 3, -50, 192], ['cierva', 3, 70, 70], ['cierva', 2, -110, -46], ['zorro', 1, 50, 206], ['zorro', 1, -110, 52],
  ['conejo', 3, 26, 212], ['conejo', 2, -30, 110], ['conejo', 2, 90, 10]];

// Hacia dónde huir: lejos del susto, con un pequeño desvío propio y tirando hacia casa si ya está muy lejos
export function rumboHuida(a, peligro, desvio = 0) {
  const lejos = Math.hypot(a.x - a.cx, a.z - a.cz) > 60;
  let x = a.x - peligro.x, z = a.z - peligro.z; const d = Math.hypot(x, z) || 1; x /= d; z /= d;
  if (lejos) { const h = Math.hypot(a.cx - a.x, a.cz - a.z) || 1; x += (a.cx - a.x) / h * 0.9; z += (a.cz - a.z) / h * 0.9; }
  return Math.atan2(x, z) + desvio;
}

export class Fauna {
  constructor({ scene, modelos, E, esc, sdk }) {
    this.scene = scene; this.E = E; this.esc = esc; this.sdk = sdk;
    this.grupo = new THREE.Group(); this.grupo.name = 'aventura-fauna'; scene.add(this.grupo);
    this.lista = [];
    GRUPOS.forEach(([especie, n, cx, cz], g) => {
      if (!modelos[especie]) return;
      for (let i = 0; i < n; i++) {
        const anim = new ModeloAnimado(modelos[especie]), S = ESPECIES[especie], a = i / n * Math.PI * 2 + g, r = n > 1 ? 2.6 + i : 0;
        const q = { especie, S, g, anim, cx, cz, x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, yaw: Math.random() * 6.28, vel: 0, estado: 'pasta', t: Math.random() * 4, dura: 3 + Math.random() * 6, desvio: (i - (n - 1) / 2) * 0.35 };
        anim.raiz.userData.recorte = S.recorte; anim.obj.scale.multiplyScalar(0.92 + 0.16 * ((i * 7 + g * 3) % 5) / 4);
        anim.reproducir('Graze', { fundido: 0 }); anim.mixer.setTime(Math.random() * 4);
        q.y = this._alto(q.x, q.z); this.grupo.add(anim.raiz); this.lista.push(q);
      }
    });
  }

  _alto(x, z) { return this.E.alturaEn(this.esc, x, z); }

  _libre(q, yaw, d) {
    const x = q.x + Math.sin(yaw) * d, z = q.z + Math.cos(yaw) * d, h = this._alto(x, z);
    if (Math.abs(h - q.y) > d * 0.6 || this.E.aguaEn(this.esc, x, z) > h + 0.05 || Math.max(Math.abs(x), Math.abs(z)) > 246) return false;
    return !(this.sdk && this.sdk.raycast({ x: q.x, y: q.y + 0.5, z: q.z }, { x: Math.sin(yaw), y: (h - q.y) / d, z: Math.cos(yaw) }, d));
  }

  // El rumbo más parecido al pedido que no acabe en una pared, el agua o un corte
  _rumbo(q, yaw) { for (const a of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, 2.6]) if (this._libre(q, yaw + a, 4)) return yaw + a; return yaw + Math.PI; }

  // pos: el jugador; k > 1 si corre o va a caballo
  actualizar(dt, pos, k = 1) {
    this._n = (this._n || 0) + 1;
    this.lista.forEach((q, i) => {
      const d = Math.hypot(q.x - pos.x, q.z - pos.z);
      if (d > 150) return;
      // lejos, uno de cada tres fotogramas
      if (d > 45) { q.dt = (q.dt || 0) + dt; if ((this._n + i) % 3) return; dt = q.dt; q.dt = 0; }
      this._uno(q, Math.min(dt, 0.12), pos, d, k);
    });
  }

  // Donde no se mete por su propio pie: demasiado cerca del jugador
  _cerca(q, pos, x, z) { return Math.hypot(x - pos.x, z - pos.z) < q.S.susto * 1.5; }

  _uno(q, dt, pos, d, k) {
    const S = q.S; q.t += dt;
    if (q.estado !== 'huye' && d < S.susto * k) {
      q.estado = 'huye'; q.t = 0; q.giro = 0;
      for (const o of this.lista) if (o.g === q.g && o.estado !== 'huye') { o.estado = 'huye'; o.t = -Math.random() * 0.35; o.giro = 0; } // se asustan todos
    }
    let obj = 0;
    if (q.estado === 'huye') {
      if (q.t > 0) {
        obj = S.corre; q.giro -= dt;
        if (q.giro <= 0) { q.giro = 0.3; const zig = q.especie === 'conejo' ? Math.sin(q.t * 5) * 0.7 : 0; q.rumbo = this._rumbo(q, rumboHuida(q, pos, q.desvio + zig)); }
        if (d > S.calma && q.t > 1.5) { q.estado = 'pasta'; q.t = 0; q.dura = 3 + Math.random() * 4; q.alerta = 2.5; }
      }
    } else if (q.estado === 'pasea') {
      obj = q.anim.def.paso * (Math.hypot(q.x - q.cx, q.z - q.cz) > S.casa * 2 ? 2 : 1); q.giro -= dt;
      if (q.giro <= 0) { q.giro = 0.7; q.rumbo = this._rumbo(q, Math.atan2(q.ox - q.x, q.oz - q.z)); }
      if (Math.hypot(q.ox - q.x, q.oz - q.z) < 1 || q.t > 16 || this._cerca(q, pos, q.x, q.z)) { q.estado = 'pasta'; q.t = 0; q.dura = 5 + Math.random() * 9; }
    } else if (q.t > q.dura) { const a = Math.random() * 6.28, r = Math.random() * S.casa; q.ox = q.cx + Math.cos(a) * r; q.oz = q.cz + Math.sin(a) * r; q.t = 0; q.giro = 0; if (!this._cerca(q, pos, q.ox, q.oz)) q.estado = 'pasea'; else q.dura = 2; }
    q.vel += (obj - q.vel) * Math.min(1, dt * (obj > q.vel ? 5 : 3));
    if (q.vel > 0.05 && q.rumbo != null) {
      const g = Math.atan2(Math.sin(q.rumbo - q.yaw), Math.cos(q.rumbo - q.yaw)); q.yaw += g * (1 - Math.exp(-(q.estado === 'huye' ? 9 : 3) * dt));
      const f = Math.max(0.15, Math.cos(g)); q.x += Math.sin(q.yaw) * q.vel * f * dt; q.z += Math.cos(q.yaw) * q.vel * f * dt;
    }
    q.y = this._alto(q.x, q.z);
    const an = q.anim, D = an.def; if (q.alerta > 0) q.alerta -= dt;
    if (q.vel > D.paso * 2.2) an.reproducir('Run', { velocidad: THREE.MathUtils.clamp(q.vel / D.carrera, 0.6, 1.5), fundido: 0.12 });
    else if (q.vel > 0.15) an.reproducir('Walk', { velocidad: THREE.MathUtils.clamp(q.vel / D.paso, 0.6, 2), fundido: 0.3 });
    else an.reproducir(q.alerta > 0 || d < S.susto * 1.7 ? 'Idle' : 'Graze', { fundido: 0.5 });
    const L = S.recorte.radio * 0.4, s = Math.sin(q.yaw), c = Math.cos(q.yaw), incl = THREE.MathUtils.clamp(-Math.atan2(this._alto(q.x + s * L, q.z + c * L) - this._alto(q.x - s * L, q.z - c * L), 2 * L), -0.5, 0.5);
    q.incl = q.incl == null ? incl : q.incl + (incl - q.incl) * Math.min(1, dt * 8);
    an.raiz.position.set(q.x, q.y, q.z); an.raiz.rotation.set(q.incl, q.yaw, 0, 'YXZ');
    if (d < S.recorte.distancia.cinematografico) an.actualizar(dt);
  }

  // Tumba la hierba bajo los que están cerca. pisar(quien, { x, z }, { radio }): escena.pisarHierba
  pisar(pisar, pos) {
    for (const q of this.lista) {
      if (Math.abs(q.x - pos.x) > 45 || Math.abs(q.z - pos.z) > 45) continue;
      const { radio, largo = 0 } = q.S.pisa, s = Math.sin(q.yaw) * largo, c = Math.cos(q.yaw) * largo;
      pisar(q, { x: q.x + s, z: q.z + c }, { radio });
      if (largo) pisar(q.anim, { x: q.x - s, z: q.z - c }, { radio });
    }
  }

  destruir() { this.scene.remove(this.grupo); for (const q of this.lista) q.anim.destruir(); this.lista.length = 0; }
}
