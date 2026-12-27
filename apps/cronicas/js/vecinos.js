// Vecinos del reino: colocación, animación por código (sus modelos traen ocho huesos sin giro de reposo y ningún clip:
// herramientas/aldeanos/componer.mjs), señal «!» sobre la cabeza y los sacos del encargo de Curro.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { VECINOS, encargoDe, encargoAbierto, encargoListo, sacosPendientes, SACOS } from './encargos.js';
import { estadoDoce } from './doce.js';
import { estadoCripta } from './cripta.js';

const RECORTE = { radio: 1.2, alto: 1, distancia: { movil: 90, equilibrado: 110, cinematografico: 140 } };

export function texturaSenal(txt, color) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.font = '900 54px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.strokeStyle = 'rgba(30,16,4,0.9)';
  g.strokeText(txt, 32, 34); g.fillStyle = color; g.fillText(txt, 32, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const SENAL = { pedir: '!', volver: '?' };
// La vida de quien no trae clips: respira, sigue con la mirada, saluda y mueve las manos al hablar. v: { id, raiz, n: sus huesos, yaw, yaw0, giro, fase };
// (dx, dz): dónde está el jugador respecto a él. La usa también el Ermitaño del Corro (corro-escena.js)
export const HUESOS = ['Cuerpo', 'Cabeza', 'BrazoD', 'BrazoI', 'AntebrazoD', 'AntebrazoI'];
export function gesticular(v, t, dt, dx, dz) {
  const d = Math.hypot(dx, dz);
  const atento = d < 9, ang = Math.atan2(dx, dz), dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), k = 1 - Math.exp(-4 * dt);
  // de cerca se vuelve entero; de algo más lejos solo sigue con la cabeza
  v.yaw += dif(d < 5 ? ang : v.yaw0, v.yaw) * k;
  const mira = atento ? THREE.MathUtils.clamp(dif(ang, v.yaw), -1, 1) : Math.sin(t * 0.35 + v.fase) * 0.45;
  v.giro += (mira - v.giro) * k;
  v.raiz.rotation.y = v.yaw;
  const { Cuerpo, Cabeza, BrazoD, BrazoI, AntebrazoD, AntebrazoI } = v.n;
  if (!Cuerpo) return;
  const s = Math.sin(t * 1.5 + v.fase);
  Cuerpo.rotation.z = Math.sin(t * 0.7 + v.fase) * 0.012; Cuerpo.scale.y = 1 + s * 0.006;
  Cabeza.rotation.y = v.giro; Cabeza.rotation.x = s * 0.02; Cabeza.position.y = Cabeza.userData.y0 == null ? (Cabeza.userData.y0 = Cabeza.position.y) : Cabeza.userData.y0 + s * 0.008;
  // el brazo libre saluda cuando te acercas y acompaña lo que dice; el Ermitaño no suelta el bastón
  const izq = v.id !== 'curro', baston = v.id === 'ermitano', libre = izq ? BrazoI : BrazoD, codo = izq ? AntebrazoI : AntebrazoD, otro = izq ? BrazoD : BrazoI, codo2 = izq ? AntebrazoD : AntebrazoI, lado = izq ? 1 : -1;
  v.saludo = Math.max(0, (v.saludo || 0) - dt);
  if (atento && !v.visto) { v.visto = true; v.saludo = 2.4; } else if (d > 16) v.visto = false;
  const alza = v.saludo > 0 ? THREE.MathUtils.smoothstep(Math.min(1, v.saludo * 2.2, (2.4 - v.saludo) * 3), 0, 1) : 0;
  v.habla = (v.habla || 0) + ((d < 4.5 && !alza ? 1 : 0) - (v.habla || 0)) * (1 - Math.exp(-3 * dt));
  const g = v.habla * (0.55 + 0.3 * Math.sin(t * 1.9 + v.fase) + 0.15 * Math.sin(t * 4.3));
  libre.rotation.set(-alza * 0.25 - g * 0.12, 0, lado * (alza * 0.95 - (1 - alza) * 0.13 + s * 0.012));
  codo.rotation.set(-0.16 * (1 - alza) - g * 0.75, 0, lado * alza * (1.45 + Math.sin(t * 9) * 0.28));
  if (baston) otro.rotation.set(0, -0.4, 0); // el bastón, a un lado de la cara
  else { otro.rotation.set(s * 0.015, 0, -lado * (-0.13 + s * 0.012)); codo2.rotation.x = -0.18 - s * 0.02; }
}

export class Vecinos {
  constructor({ scene, modelos, alturaEn }) {
    this.scene = scene; this.alturaEn = alturaEn; this.t = 0; this.enEscena = false; // sin señales mientras los enseña una escena
    this.grupo = new THREE.Group(); this.grupo.name = 'aventura-vecinos'; scene.add(this.grupo);
    this.tex = { '!': texturaSenal('!', '#ffd24a'), '?': texturaSenal('?', '#8ff0a0') };
    this.lista = Object.entries(VECINOS).map(([id, v], i) => {
      const raiz = new THREE.Group(), datos = modelos[id], y = alturaEn(v.x, v.z), n = {};
      raiz.position.set(v.x, y, v.z);
      if (datos) {
        const obj = SkeletonUtils.clone(datos.scene);
        obj.scale.setScalar(datos.escala); obj.position.y = datos.ySuelo * datos.escala;
        for (const k of HUESOS) n[k] = obj.getObjectByName(k);
        raiz.add(obj);
      } else { // sin modelo: una figura sencilla, para que el encargo no se pierda
        const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.1, 4, 10), new THREE.MeshStandardMaterial({ color: '#8a6a4a' }));
        m.position.y = 0.85; m.castShadow = true; m.userData.propio = true; raiz.add(m);
      }
      const senal = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex['!'], transparent: true, depthWrite: false }));
      senal.scale.setScalar(0.6); senal.visible = false;
      raiz.add(senal);
      raiz.userData.recorte = RECORTE;
      this.grupo.add(raiz);
      return { id, x: v.x, z: v.z, y, raiz, n, senal, yaw0: Math.atan2(-v.x, 200 - v.z), yaw: 0, giro: 0, fase: i * 2.1 };
    });
    for (const v of this.lista) v.raiz.rotation.y = v.yaw = v.yaw0;
    const saco = new THREE.LatheGeometry([[0, 0], [0.3, 0.02], [0.4, 0.2], [0.38, 0.46], [0.2, 0.62], [0.1, 0.68], [0.19, 0.8], [0, 0.78]].map(p => new THREE.Vector2(...p)), 12);
    this.matSaco = new THREE.MeshStandardMaterial({ color: '#b08d58', roughness: 0.95 });
    this.sacos = SACOS.map(([x, z], i) => {
      const m = new THREE.Mesh(saco, this.matSaco);
      m.position.set(x, alturaEn(x, z), z); m.rotation.y = i; m.castShadow = true; m.visible = false; m.userData.propio = true;
      this.grupo.add(m); return m;
    });
  }

  // El vecino con quien se puede hablar, o null
  cerca(pos) { return this.lista.find(v => Math.hypot(pos.x - v.x, pos.z - v.z) < 3.2 && Math.abs(pos.y - v.y) < 3) || null; }

  // Los junta en otros sitios ({ id: { x, z } }) para una escena; cada uno vuelve al suyo cuando nadie mira
  reunir(sitios) {
    this.reunidos = !!sitios;
    for (const v of this.lista) {
      const s = sitios ? sitios[v.id] : VECINOS[v.id]; if (!s) continue;
      v.x = s.x; v.z = s.z; v.y = this.alturaEn(s.x, s.z); v.raiz.position.set(v.x, v.y, v.z);
    }
  }

  // Que no se les atraviese
  apartar(pos, radio = 0.75) {
    for (const v of this.lista) { const dx = pos.x - v.x, dz = pos.z - v.z, d = Math.hypot(dx, dz); if (d < radio && Math.abs(pos.y - v.y) < 2) { const k = radio / (d || 1); pos.x = v.x + (d ? dx * k : radio); pos.z = v.z + dz * k; } }
  }

  actualizar(dt, partida, pos, vfx) {
    this.t += dt;
    if (this.reunidos && this.lista.every(v => Math.hypot(pos.x - v.x, pos.z - v.z) > 75)) this.reunir(null);
    const quedan = new Set(sacosPendientes(partida).map(s => s.i));
    this.sacos.forEach((m, i) => {
      m.visible = quedan.has(i);
      if (m.visible && vfx && Math.random() < dt * 4) vfx.emitir(m.position.x, m.position.y + 0.8, m.position.z, { color: '#ffe08a', vel: 0.3, subida: 0.9, vida: 1.2, tam: 0.13, dispersion: 0.8 });
    });
    for (const v of this.lista) {
      const dx = pos.x - v.x, dz = pos.z - v.z, d = Math.hypot(dx, dz);
      if (d > 140) continue;
      const id = encargoDe(partida, v.id), signo = encargoListo(partida, id) ? '?' : partida.encargos[id].estado === 'disponible' && encargoAbierto(partida, id) ? '!' : v.id === 'ermitano' ? SENAL[estadoCripta(partida)] || SENAL[estadoDoce(partida)] || null : null;
      v.senal.visible = !!signo && !this.enEscena;
      if (signo) { v.senal.material.map = this.tex[signo]; v.senal.position.y = 2.25 + Math.sin(this.t * 2.4 + v.fase) * 0.07; }
      gesticular(v, this.t, dt, dx, dz);
    }
  }

  destruir() {
    this.scene.remove(this.grupo);
    this.grupo.traverse(o => { if (o.userData.propio) o.geometry.dispose(); if (o.isSprite) o.material.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); });
    this.matSaco.dispose(); for (const t of Object.values(this.tex)) t.dispose();
  }
}
