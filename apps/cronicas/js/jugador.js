// Jugador del Modo Aventura: caballero/explorador procedural (armadura de hierro forjado, detalles dorados, capa
// y espada rúnica emisiva), controlador sobre las colisiones reales del motor (MundoSDK.resolverCapsula) y cámara
// Action-RPG en 3.ª persona (V alterna a 1.ª persona) con fijado de objetivo y sacudida controlada.
import * as THREE from 'three';
import { Manos } from './arsenal-escena.js';
import { ModeloAnimado } from './modelos.js';
import { PONI, posturaJinete } from './montura.js';

const GRAV = 22, BLANCO = new THREE.Color('#ffffff');

// Clips de los héroes para cada acción (cada uno cambia los suyos en MODELOS, modelos.js). impacto: segundo del clip en que la espada golpea
// (medido sobre el clip); el golpe se reproduce desde impacto − adelanto para que coincida con la ventana de daño.
export const CLIPS_HEROE = {
  golpes: [
    { clip: 'normal_slash', impacto: 0.24, adelanto: 0.13 },
    { clip: 'normal_heavy', impacto: 0.43, adelanto: 0.13 },
    { clip: 'Attack', impacto: 0.6, adelanto: 0.17 }   // estocada
  ],
  lanzar: { clip: 'ElementalShot', desde: 0.75, velocidad: 1.4 },
  sobrecarga: { clip: 'arcane_tempest', desde: 0.3, velocidad: 1.3, dur: 0.75 },
  esquiva: { clip: 'dodge', desde: 0.12, velocidad: 2.2 },
  salto: { clip: 'jump', desde: 0.5, velocidad: 0.35 },
  // a qué velocidad (m/s) van los clips de andar y correr, cuánto se aceleran como mucho y desde cuándo se corre
  marcha: { andar: 1.9, topeAndar: 2.2, correr: 7.5, topeCorrer: 1.5, corre: 4.2 }
};

// Capa de tela que ondea (deformación por vértices): estrecha en los hombros, más ancha abajo, curvada sobre la
// espalda y con el bajo deshilachado. Compartida por el caballero procedural y el animado.
function crearCapa(material) {
  const geo = new THREE.PlaneGeometry(0.62, 1.15, 6, 10);
  geo.translate(0, -0.575, 0);
  const pa = geo.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const y = pa.getY(i), f = -y / 1.15;
    const x = pa.getX(i) * (0.72 + 0.5 * f);
    pa.setX(i, x);
    pa.setZ(i, -x * x * 0.9);
    if (f > 0.95) pa.setY(i, y - 0.06 * (0.5 + 0.5 * Math.sin(x * 37)));
  }
  geo.computeVertexNormals();
  geo.userData.base = Float32Array.from(pa.array);
  const capa = new THREE.Mesh(geo, material);
  capa.castShadow = true;
  return capa;
}

function ondearCapa(capa, vel, t) {
  const g = capa.geometry, pos = g.attributes.position, base = g.userData.base;
  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3], by = base[i * 3 + 1];
    const f = -by / 1.15; // 0 arriba, 1 abajo
    const ola = Math.sin(t * 5 + f * 4 + bx * 3) * 0.05 * (0.4 + vel) * f;
    pos.setZ(i, base[i * 3 + 2] - f * f * (0.15 + vel * 0.55) + ola);
    pos.setY(i, by + f * f * vel * 0.18);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
}

// Héroe animado (ver personajes.js) con capa procedural colgada del hueso
// del pecho salvo que el modelo diga capa: false. Los materiales emisivos son las runas que arden en la Sobrecarga;
// si no hay ninguno, el modelo usa copias propias de sus materiales y la Sobrecarga lo enciende entero (aura del
// color def.aura de MODELOS; brasas por defecto).
export function crearCaballeroAnimado(datos) {
  const anim = new ModeloAnimado(datos);
  const raiz = anim.raiz;
  raiz.name = 'caballero';
  let capa = null, tela = null;
  if (datos.def.capa !== false) {
    tela = new THREE.MeshStandardMaterial({ color: '#4e1a1c', roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    capa = crearCapa(tela);
    const pecho = anim.huesos.Chest;
    if (pecho) {
      // en unidades del modelo (antes de escalar): bajo la gola y pegada al espaldar
      capa.position.set(0, 0.07, -0.17);
      capa.scale.setScalar(1.02);
      pecho.add(capa);
    } else raiz.add(capa);
  }
  // materiales rúnicos (emisivos) para el brillo de la Sobrecarga
  const runas = [];
  anim.obj.traverse(o => {
    if (!o.isMesh) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) if (m.emissive && !m.emissiveMap && m.emissive.r + m.emissive.g + m.emissive.b > 0.1 && !runas.includes(m)) runas.push(m);
  });
  const original = runas.map(m => ({ color: m.color.clone(), emissive: m.emissive.clone(), intensidad: m.emissiveIntensity }));
  const aura = [];
  if (!runas.length) anim.obj.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material) || !o.material.emissive) return;
    o.material = o.material.clone(); // el original lo comparte la caché de modelos
    aura.push(o.material);
  });
  // no enumerable: Object3D.clone() copia userData con JSON y aquí hay referencias circulares (esqueleto, mezclador)
  Object.defineProperty(raiz.userData, 'animado', { value: { anim, capa, tela, clips: { ...CLIPS_HEROE, ...datos.def.animacion }, runas, original, aura, colorAura: datos.def.aura || '#ff7a1e' }, enumerable: false });
  return raiz;
}

function matMetal(color, rough, metal) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough == null ? 0.42 : rough, metalness: metal == null ? 0.85 : metal });
}

export function crearModeloCaballero() {
  const raiz = new THREE.Group();
  raiz.name = 'caballero';
  const hierro = matMetal('#3b3f46', 0.38, 0.9);
  const hierroOsc = matMetal('#24272c', 0.5, 0.85);
  const oro = matMetal('#c09a45', 0.3, 1.0);
  const cuero = new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 0.85, metalness: 0 });
  const tela = new THREE.MeshStandardMaterial({ color: '#4e1a1c', roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const runa = new THREE.MeshStandardMaterial({ color: '#9fe8ff', emissive: new THREE.Color('#38c8ff'), emissiveIntensity: 2.2, roughness: 0.25, metalness: 0.6, toneMapped: false });
  const hojaMat = matMetal('#c9d2da', 0.18, 1.0);

  const cuerpo = new THREE.Group(); cuerpo.name = 'cuerpo';
  raiz.add(cuerpo);
  const caderas = new THREE.Group(); caderas.position.y = 0.95; cuerpo.add(caderas);

  // Torso con peto, faldón y cinturón
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.42, 6, 12), hierro);
  torso.scale.set(1.08, 1, 0.78); torso.position.y = 0.42; caderas.add(torso);
  const peto = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hierro);
  peto.scale.set(1.05, 0.9, 0.75); peto.position.set(0, 0.5, 0.02); caderas.add(peto);
  const cinto = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 24), cuero);
  cinto.rotation.x = Math.PI / 2; cinto.scale.set(1.1, 0.82, 1); cinto.position.y = 0.12; caderas.add(cinto);
  const hebilla = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.03), oro); hebilla.position.set(0, 0.12, 0.23); caderas.add(hebilla);
  const faldon = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.36, 0.32, 14, 1, true), hierroOsc);
  faldon.position.y = -0.05; caderas.add(faldon);
  const runaPecho = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), runa); runaPecho.position.set(0, 0.55, 0.24); caderas.add(runaPecho);

  // Cabeza con yelmo y visera
  const cabeza = new THREE.Group(); cabeza.position.y = 0.95; caderas.add(cabeza);
  const yelmo = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), hierro); yelmo.scale.set(1, 1.12, 1.05); cabeza.add(yelmo);
  const visera = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.08), hierroOsc); visera.position.set(0, 0.0, 0.17); cabeza.add(visera);
  const rendija = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.018, 0.02), runa); rendija.position.set(0, 0.035, 0.205); cabeza.add(rendija);
  const cresta = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.3), oro); cresta.position.set(0, 0.2, -0.02); cabeza.add(cresta);

  // Hombreras
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hierro);
    h.position.set(0.31 * s, 0.74, 0); h.scale.set(1.15, 0.85, 1.1); caderas.add(h);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.015, 6, 18, Math.PI), oro);
    r.position.set(0.31 * s, 0.74, 0); r.rotation.set(0, Math.PI / 2, 0); caderas.add(r);
  }

  // Brazos (pivote en el hombro, cuelgan hacia -Y)
  const brazo = (s) => {
    const piv = new THREE.Group(); piv.position.set(0.33 * s, 0.7, 0); caderas.add(piv);
    const sup = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.26, 4, 8), hierro); sup.position.y = -0.18; piv.add(sup);
    const codo = new THREE.Group(); codo.position.y = -0.34; piv.add(codo);
    const inf = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.24, 4, 8), hierroOsc); inf.position.y = -0.15; codo.add(inf);
    const guante = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.1), cuero); guante.position.y = -0.33; codo.add(guante);
    const mano = new THREE.Group(); mano.position.y = -0.34; codo.add(mano);
    return { piv, codo, mano };
  };
  const bI = brazo(-1), bD = brazo(1);

  // Espada rúnica en la mano derecha
  const espada = new THREE.Group(); espada.name = 'espada';
  const puno = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), cuero); puno.rotation.x = Math.PI / 2; espada.add(puno);
  const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), oro); pomo.position.z = -0.12; espada.add(pomo);
  const guarda = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.05), oro); guarda.position.z = 0.12; espada.add(guarda);
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 1.05), hojaMat); hoja.position.z = 0.66; espada.add(hoja);
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.16, 4), hojaMat); punta.rotation.x = Math.PI / 2; punta.position.z = 1.26; espada.add(punta);
  const filoRunas = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.9), runa); filoRunas.position.z = 0.64; espada.add(filoRunas);
  espada.position.set(0, -0.02, 0.02);
  espada.rotation.x = -0.35;
  bD.mano.add(espada);

  // Escudo pequeño (rodela) en el brazo izquierdo
  const rodela = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 20), hierroOsc);
  rodela.rotation.z = Math.PI / 2; rodela.position.set(-0.07, -0.12, 0.02); bI.codo.add(rodela);
  const umbo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), oro); umbo.position.set(-0.1, -0.12, 0.02); bI.codo.add(umbo);

  // Piernas (pivote en la cadera)
  const pierna = (s) => {
    const piv = new THREE.Group(); piv.position.set(0.12 * s, 0.0, 0); caderas.add(piv);
    const muslo = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 8), hierroOsc); muslo.position.y = -0.22; piv.add(muslo);
    const rod = new THREE.Group(); rod.position.y = -0.45; piv.add(rod);
    const rodillera = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), hierro); rod.add(rodillera);
    const espin = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 4, 8), hierro); espin.position.y = -0.22; rod.add(espin);
    const bota = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.26), cuero); bota.position.set(0, -0.45, 0.05); rod.add(bota);
    return { piv, rod };
  };
  const pI = pierna(-1), pD = pierna(1);

  // Capa
  const capa = crearCapa(tela);
  capa.position.set(0, 0.78, -0.2);
  caderas.add(capa);

  raiz.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  capa.castShadow = true;

  raiz.userData.partes = { cuerpo, caderas, cabeza, bI, bD, pI, pD, espada, capa, runa, filoRunas, hoja };
  raiz.userData.materiales = [hierro, hierroOsc, oro, cuero, tela, runa, hojaMat];
  return raiz;
}

export class Jugador {
  constructor(opts) {
    this.E = opts.E;
    this.esc = opts.esc;
    this.sdk = opts.sdk;
    this.scene = opts.scene;
    this.animado = null;
    this._crearModelo(opts.modelo);
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.enSuelo = false;
    this.coyote = 0;
    this.saltoBuf = 0;
    this.fasePaso = 0;
    this.dash = 0;            // s restantes de esquiva
    this.dashDir = new THREE.Vector3();
    this.ataque = null;       // { paso, t, dur, golpeados:Set, activo }
    this.colaCombo = false;
    this.ritmo = 1;           // velocidad de los golpes (estilo del héroe)
    this.bebiendo = 0;
    this.aturdido = 0;
    this.lanzando = 0;
    this.velH = 0;
    this.superficie = null;
    this._sobrecarga = false;
    this.caido = false;       // animación de muerte
    this.celebrando = 0;      // s de animación de victoria
    this._tSobrecarga = 0;
    this.habilidad = null; // { h, n, t, dur, yaw, impulso: { x, z } | null }: la que está haciendo (habilidades-escena.js)
    this._ataqueAnim = null;
    this._aturdidoPrev = 0;
    this._golpeAnim = 0;
  }

  colocar(x, z, yaw) {
    const y = this.sdk ? this.sdk.alturaSueloBajo(x, 9999, z, 0.45, 999).altura : this.E.alturaEn(this.esc, x, z);
    this.pos.set(x, Number.isFinite(y) ? y : this.E.alturaEn(this.esc, x, z), z);
    this.vel.set(0, 0, 0);
    this.caido = false; this.celebrando = 0; this.habilidad = null;
    if (yaw != null) this.yaw = yaw;
    this.modelo.position.copy(this.pos);
    this.modelo.rotation.y = this.yaw;
  }

  adelante(v) { return (v || new THREE.Vector3()).set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }

  // input: { mx, mz (dirección en mundo normalizada), mag, correr, saltar, camYaw }
  actualizar(dt, input, estado) {
    const E = this.E;
    let mx = input.mx, mz = input.mz, mag = input.mag;
    if (this.aturdido > 0) { this.aturdido -= dt; mag = 0; }
    const hab = this.habilidad, atacando = !!this.ataque || !!hab;
    // a caballo no se gasta aliento: corre el poni
    const mont = this.montado, correr = input.correr && (mont || estado.estamina > 1) && mag > 0.1 && !atacando && this.bebiendo <= 0;
    let velMax = (mont ? (correr ? PONI.galope : PONI.paso) : correr ? 10.2 : 5.8) * mag;
    if (atacando) velMax *= hab ? 0.12 : this.ataque.paso === 2 ? 0.15 : 0.3;
    if (this.bebiendo > 0) { velMax *= 0.4; this.bebiendo -= dt; }
    if (this.lanzando > 0) { velMax *= 0.45; this.lanzando -= dt; }

    if (this.dash > 0) {
      this.dash -= dt;
      const k = this.dash > 0.08 ? 1 : 0.5;
      this.vel.x = this.dashDir.x * 24 * k;
      this.vel.z = this.dashDir.z * 24 * k;
    } else if (hab && hab.impulso) { this.vel.x = hab.impulso.x; this.vel.z = hab.impulso.z;
    } else {
      const acel = this.enSuelo ? (mont ? 3.2 : 16) : 5;
      const kv = 1 - Math.exp(-acel * dt);
      this.vel.x += (mx * velMax - this.vel.x) * kv;
      this.vel.z += (mz * velMax - this.vel.z) * kv;
    }

    // Estocada: pequeño avance
    if (this.ataque && this.ataque.paso === 2 && this.ataque.t > 0.1 && this.ataque.t < 0.25) {
      const f = this.adelante(); this.vel.x += f.x * 30 * dt; this.vel.z += f.z * 30 * dt;
    }

    if (this.enSuelo) this.coyote = 0.14; else this.coyote = Math.max(0, this.coyote - dt);
    if (input.saltar) this.saltoBuf = 0.15;
    if (this.saltoBuf > 0) this.saltoBuf -= dt;
    if (this.saltoBuf > 0 && this.coyote > 0 && !atacando && this.dash <= 0) {
      this.vel.y = 8.6; this.enSuelo = false; this.coyote = 0; this.saltoBuf = 0;
    }

    // Laderas muy empinadas (> 45°): el caballero resbala ladera abajo
    if (this.enSuelo && E.pendienteEn) {
      const p = E.pendienteEn(this.esc, this.pos.x, this.pos.z);
      if (p > 1.0) {
        const d = 1.5;
        const gx = (E.alturaEn(this.esc, this.pos.x + d, this.pos.z) - E.alturaEn(this.esc, this.pos.x - d, this.pos.z)) / (2 * d);
        const gz = (E.alturaEn(this.esc, this.pos.x, this.pos.z + d) - E.alturaEn(this.esc, this.pos.x, this.pos.z - d)) / (2 * d);
        const gl = Math.hypot(gx, gz) || 1;
        const fuerza = Math.min(14, (p - 1.0) * 18 + 3);
        this.vel.x -= gx / gl * fuerza * dt * 6;
        this.vel.z -= gz / gl * fuerza * dt * 6;
      }
    }

    this.vel.y -= GRAV * dt;
    // bajo tierra se avanza a pasos cortos: en plena esquiva, un muro cabría entre dos fotogramas
    const pasos = E.interior ? Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / 0.3)) : 1;
    for (let k = 1; k < pasos; k++) { this.pos.x += this.vel.x * dt / pasos; this.pos.z += this.vel.z * dt / pasos; this.sdk.resolverCapsula(this.pos, this.vel, { radio: 0.45, alto: 1.8, pasoAlto: 0.7 }); }
    this.pos.x += this.vel.x * dt / pasos;
    this.pos.y += this.vel.y * dt;
    this.pos.z += this.vel.z * dt / pasos;
    if (this.sdk) {
      const col = this.sdk.resolverCapsula(this.pos, this.vel, { radio: 0.45, alto: 1.8, pasoAlto: 0.7 });
      this.enSuelo = col.enSuelo;
      this.superficie = col.suelo;
    } else {
      const h = E.alturaEn(this.esc, this.pos.x, this.pos.z);
      if (this.pos.y <= h) { this.pos.y = h; this.vel.y = Math.max(0, this.vel.y); this.enSuelo = true; } else this.enSuelo = false;
    }
    // red de seguridad: nunca bajo el terreno
    const hT = E.alturaEn(this.esc, this.pos.x, this.pos.z);
    if (this.pos.y < hT - 2) { this.pos.y = hT; this.vel.y = 0; }

    // Orientación
    this.velH = Math.hypot(this.vel.x, this.vel.z);
    let yawObj = null;
    if (input.yawForzado != null) yawObj = input.yawForzado;
    else if (this.dash > 0) yawObj = Math.atan2(this.dashDir.x, this.dashDir.z);
    else if (mag > 0.05 && !atacando) yawObj = Math.atan2(mx, mz);
    if (yawObj != null) {
      let d = ((yawObj - this.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      this.yaw += d * (1 - Math.exp(-(atacando ? 20 : mont ? 5.5 : 12) * dt));
    }

    let pisada = false;
    if (this.enSuelo && this.velH > 0.5 && this.dash <= 0) {
      const prev = Math.floor(this.fasePaso / Math.PI);
      this.fasePaso += this.velH * dt * 1.35;
      if (Math.floor(this.fasePaso / Math.PI) !== prev) pisada = true;
    }
    this._animar(dt, correr);
    this.modelo.position.copy(this.pos);
    if (mont) { this.modelo.position.x -= Math.sin(this.yaw) * PONI.atras; this.modelo.position.z -= Math.cos(this.yaw) * PONI.atras; }
    if (mont) this.modelo.position.y += PONI.asiento + Math.abs(Math.sin(this.fasePaso * 0.8)) * Math.min(0.09, this.velH * 0.008);
    this.modelo.rotation.y = this.yaw;
    return { corriendo: correr && !mont && this.velH > 3, pisada };
  }

  iniciarEsquiva(dir) {
    this.dashDir.copy(dir).setY(0);
    if (this.dashDir.lengthSq() < 0.01) this.adelante(this.dashDir).multiplyScalar(-1);
    this.dashDir.normalize();
    this.dash = 0.24;
    this.ataque = null; this.colaCombo = false; this.habilidad = null;
  }

  // Combo de 3 golpes: devuelve true si empieza un golpe nuevo
  iniciarGolpe() {
    if (this.dash > 0 || this.bebiendo > 0 || this.habilidad) return false;
    if (this.ataque) {
      if (this.ataque.paso < 2 && this.ataque.t > this.ataque.dur * 0.35) { this.colaCombo = true; }
      return false;
    }
    this.ataque = { paso: 0, t: 0, dur: 0.44, golpeados: new Set(), activo: false };
    return true;
  }

  // Avanza la animación del ataque. Devuelve { nuevoPaso, activo } para que el juego aplique daño/VFX
  actualizarAtaque(dt) {
    const a = this.ataque;
    if (!a) return null;
    a.t += dt * this.ritmo;
    const ini = a.paso === 2 ? 0.14 : 0.1, fin = a.paso === 2 ? 0.28 : 0.24;
    const estabaActivo = a.activo;
    a.activo = a.t >= ini && a.t <= fin;
    const empieza = a.activo && !estabaActivo;
    if (a.t >= a.dur) {
      if (this.colaCombo && a.paso < 2) {
        this.ataque = { paso: a.paso + 1, t: 0, dur: a.paso + 1 === 2 ? 0.58 : 0.44, golpeados: new Set(), activo: false };
        this.colaCombo = false;
        return { nuevoPaso: this.ataque.paso, activo: false };
      }
      this.ataque = null; this.colaCombo = false;
      return { terminado: true, pasoFinal: a.paso };
    }
    return { activo: a.activo, empieza, paso: a.paso };
  }

  _crearModelo(datos) {
    this.animado = this.manos = null;
    if (datos) {
      try { this.modelo = crearCaballeroAnimado(datos); this.animado = this.modelo.userData.animado; }
      catch (err) { console.warn('[Crónicas] personaje animado no disponible, uso el caballero procedural', err); }
    }
    if (!this.animado) this.modelo = crearModeloCaballero();
    this.scene.add(this.modelo);
    if (this.arma && this.animado) this.manos = new Manos(this.animado.anim, this.arma);
  }

  // d: lo que da traerPiezas (arsenal-escena.js), o null para la de su ropa
  ponerArma(d) {
    if (this.manos) { this.manos.quitar(); this.manos = null; }
    this.arma = d; if (d && this.animado) this.manos = new Manos(this.animado.anim, d);
  }

  // Cambia el aspecto del héroe (menú «Personaje») conservando posición, orientación, visibilidad y Sobrecarga.
  cambiarModelo(datos) {
    const visible = this.modelo.visible, sobrecarga = !!this._sobrecarga;
    this.destruir();
    this._sobrecarga = false;
    this._crearModelo(datos);
    this.modelo.visible = visible;
    this.modelo.position.copy(this.pos);
    this.modelo.rotation.y = this.yaw;
    this._ataqueAnim = null;
    if (sobrecarga) { this.setSobrecarga(true); this._tSobrecarga = 0; }
  }

  // Pose de reposo para la vitrina del menú «Personaje» (título)
  vitrina(dt) {
    if (!this.animado) return;
    this.animado.anim.reproducir('Idle', { fundido: 0.3 });
    this.animado.anim.actualizar(dt); if (this.manos) this.manos.actualizar(dt);
    if (this.animado.capa) ondearCapa(this.animado.capa, 0.1, performance.now() / 1000);
  }

  // Animaciones de una sola vez que pide el juego
  morir() { this.caido = true; this.ataque = null; this.habilidad = null; }
  celebrar(dur) { this.celebrando = dur || 3; }

  setSobrecarga(v) {
    if (this._sobrecarga === v) return;
    this._sobrecarga = v;
    if (this.animado) {
      const { runas, original, aura, colorAura } = this.animado;
      runas.forEach((m, i) => {
        if (v) { m.color.set('#ffe2a0'); m.emissive.set('#ffb02e'); m.emissiveIntensity = original[i].intensidad * 1.8 + 1; }
        else { m.color.copy(original[i].color); m.emissive.copy(original[i].emissive); m.emissiveIntensity = original[i].intensidad; }
      });
      for (const m of aura) {
        if (m.emissiveMap) { m.emissiveIntensity = v ? 5 : 1; m.color.set(v ? colorAura : '#ffffff'); if (v) m.color.lerp(BLANCO, 0.5); } // las gemas ya brillan: arden, y tiñen la armadura
        else { m.emissive.set(v ? colorAura : '#000000'); m.emissiveIntensity = v ? 0.2 : 1; }
      }
      if (v) this._tSobrecarga = this.animado.clips.sobrecarga.dur;
      return;
    }
    const p = this.modelo.userData.partes;
    p.runa.color.set(v ? '#ffe2a0' : '#9fe8ff');
    p.runa.emissive.set(v ? '#ffb02e' : '#38c8ff');
    p.runa.emissiveIntensity = v ? 4.5 : 2.2;
  }

  setVisible(v) { this.modelo.visible = v; }

  _animar(dt, correr) {
    if (this.animado) { this._animarModelo(dt, correr); return; }
    const p = this.modelo.userData.partes;
    const t = performance.now() / 1000;
    const amp = this.enSuelo ? Math.min(0.75, this.velH * 0.09) : 0;
    const s = Math.sin(this.fasePaso);
    const lerp = (o, prop, v, k) => { o.rotation[prop] += (v - o.rotation[prop]) * (1 - Math.exp(-k * dt)); };
    // piernas
    lerp(p.pI.piv, 'x', this.enSuelo ? s * amp : -0.6, 14);
    lerp(p.pD.piv, 'x', this.enSuelo ? -s * amp : 0.3, 14);
    lerp(p.pI.rod, 'x', this.enSuelo ? Math.max(0, -s) * amp * 1.2 : 1.0, 14);
    lerp(p.pD.rod, 'x', this.enSuelo ? Math.max(0, s) * amp * 1.2 : 0.5, 14);
    // cuerpo: respiración, inclinación al correr y al esquivar
    p.cuerpo.position.y = this.enSuelo ? Math.abs(Math.cos(this.fasePaso)) * 0.05 * Math.min(1, this.velH / 4) + Math.sin(t * 2) * 0.008 : 0;
    lerp(p.caderas, 'x', this.dash > 0 ? 0.45 : (correr ? 0.18 : 0.04), 10);
    // brazos
    const a = this.ataque;
    if (a) {
      const k = Math.min(1, a.t / a.dur);
      const e = k < 0.25 ? k / 0.25 : 1;
      if (a.paso === 0) { // tajo diagonal: de arriba-derecha a abajo-izquierda
        p.bD.piv.rotation.x = -2.6 + e * 2.9 * Math.min(1, k * 2.2);
        p.bD.piv.rotation.z = 0.7 - e * 1.3;
        p.bD.piv.rotation.y = -0.3 + e * 0.8;
        p.caderas.rotation.y = 0.35 - e * 0.8;
      } else if (a.paso === 1) { // revés amplio horizontal
        p.bD.piv.rotation.x = -1.45;
        p.bD.piv.rotation.z = -0.2;
        p.bD.piv.rotation.y = 1.4 - e * 2.9 * Math.min(1, k * 2);
        p.caderas.rotation.y = -0.6 + e * 1.2;
      } else { // estocada
        p.bD.piv.rotation.x = -1.65;
        p.bD.piv.rotation.y = 0;
        p.bD.piv.rotation.z = 0.05;
        p.bD.codo.rotation.x = k < 0.25 ? -1.2 : -1.2 + Math.min(1, (k - 0.25) * 5) * 1.2;
        p.caderas.rotation.y = 0.2;
      }
      p.bI.piv.rotation.x = -0.6; p.bI.piv.rotation.z = -0.3;
    } else {
      lerp(p.bD.piv, 'x', this.lanzando > 0 ? -2.4 : (this.bebiendo > 0 ? -2.0 : -s * amp * 0.7 - 0.25), 12);
      lerp(p.bD.piv, 'y', 0, 12);
      lerp(p.bD.piv, 'z', 0.12, 12);
      lerp(p.bD.codo, 'x', -0.55, 12);
      lerp(p.bI.piv, 'x', s * amp * 0.7 - 0.15, 12);
      lerp(p.bI.piv, 'z', -0.12, 12);
      lerp(p.caderas, 'y', 0, 10);
    }
    p.cabeza.rotation.x = -p.caderas.rotation.x * 0.6;
    // capa: ondea según la velocidad y el viento
    ondearCapa(p.capa, this._velCapa(), t);
  }

  _velCapa() { return Math.min(1.2, this.velH / 8) + (this.dash > 0 ? 0.8 : 0) + (this.enSuelo ? 0 : 0.5); }

  // Caballero animado: elige el clip según el estado (muerte, victoria, combo, aturdido, esquiva, lanza, Sobrecarga,
  // salto, carrera, paso o reposo) y lo funde con el anterior.
  _animarModelo(dt, correr) {
    const { anim, capa, clips: C } = this.animado;
    if (this._tSobrecarga > 0) this._tSobrecarga -= dt;
    if (this.celebrando > 0) this.celebrando -= dt;
    const golpeado = this.aturdido > this._aturdidoPrev + 0.01;
    this._aturdidoPrev = this.aturdido;
    if (golpeado) this._golpeAnim = 0.42;
    else if (this._golpeAnim > 0) this._golpeAnim -= dt;
    const a = this.ataque;
    if (!a) this._ataqueAnim = null;
    if (this.caido) anim.reproducir('Death', { unaVez: true, fundido: 0.12 });
    else if (this.celebrando > 0) anim.reproducir('victory', { fundido: 0.3 });
    else if (this.habilidad) {
      const q = this.habilidad, nueva = this._habAnim !== q; this._habAnim = q;
      anim.reproducir('h' + q.n, { unaVez: true, reiniciar: nueva, fundido: 0.1, velocidad: q.h.vel, desde: q.h.desde });
    }
    else if (a) {
      if (this._ataqueAnim !== a) {
        this._ataqueAnim = a;
        const g = C.golpes[Math.min(a.paso, C.golpes.length - 1)], v = g.velocidad || 1;
        anim.reproducir(g.clip, { unaVez: true, reiniciar: true, fundido: 0.07, velocidad: v * this.ritmo, desde: Math.max(0, g.impacto - g.adelanto * v) });
      }
    } else if (this._golpeAnim > 0) anim.reproducir('Hit', { unaVez: true, reiniciar: golpeado, fundido: 0.06, velocidad: 1.4 });
    else if (this.dash > 0) anim.reproducir(C.esquiva.clip, { unaVez: true, fundido: 0.06, desde: C.esquiva.desde, velocidad: C.esquiva.velocidad });
    else if (this.lanzando > 0) anim.reproducir(C.lanzar.clip, { unaVez: true, fundido: 0.08, desde: C.lanzar.desde, velocidad: C.lanzar.velocidad });
    else if (this._tSobrecarga > 0) anim.reproducir(C.sobrecarga.clip, { unaVez: true, fundido: 0.1, desde: C.sobrecarga.desde, velocidad: C.sobrecarga.velocidad });
    else if (this.montado) anim.reproducir('Idle', { fundido: 0.2 });
    else if (!this.enSuelo && this.coyote <= 0) anim.reproducir(C.salto.clip, { unaVez: true, fundido: 0.15, desde: C.salto.desde, velocidad: C.salto.velocidad });
    else if (this.velH > C.marcha.corre) anim.reproducir('run', { fundido: 0.2, velocidad: THREE.MathUtils.clamp(this.velH / C.marcha.correr, 0.6, C.marcha.topeCorrer) });
    else if (this.velH > 0.5) anim.reproducir('Walk', { fundido: 0.2, velocidad: THREE.MathUtils.clamp(this.velH / C.marcha.andar, 0.7, C.marcha.topeAndar) });
    else anim.reproducir('Idle', { fundido: 0.3 });
    anim.actualizar(dt); if (this.manos) this.manos.actualizar(dt);
    if (this.montado && !this.caido) posturaJinete(anim.huesos, this.fasePaso * 1.6, this.velH);
    if (capa) ondearCapa(capa, this._velCapa(), performance.now() / 1000);
  }

  destruir() {
    this.scene.remove(this.modelo);
    if (this.animado) {
      // la geometría y los materiales del .glb son compartidos (los libera liberarModelos); solo la capa es propia
      this.setSobrecarga(false);
      const { anim, capa, tela, aura } = this.animado; if (this.manos) { this.manos.quitar(); this.manos = null; }
      anim.destruir();
      if (capa) { capa.geometry.dispose(); tela.dispose(); }
      for (const m of aura) m.dispose();
      return;
    }
    this.modelo.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    for (const m of this.modelo.userData.materiales) m.dispose();
  }
}

// ---------------------------------------------------------------------------
// Cámara Action-RPG
// ---------------------------------------------------------------------------
export class CamaraAventura {
  constructor(camara, E, esc) {
    this.cam = camara;
    this.E = E;
    this.esc = esc;
    this.yaw = Math.PI;      // mira hacia -Z (norte)
    this.pitch = 0.28;
    this.dist = 5.6;
    this.primeraPersona = false;
    this.sacudida = 0;
    this._pos = new THREE.Vector3();
    this._obj = new THREE.Vector3();
    this._suave = new THREE.Vector3();
    this._inicializada = false;
    this.cinematica = null; // { desde, hacia, mirarA, t, dur }
  }

  girar(dx, dy) {
    this.yaw -= dx * 0.0032;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0028, -0.55, 1.2);
  }

  zoom(d) { this.dist = THREE.MathUtils.clamp(this.dist + d * 0.004, 3, 10); }

  sacudir(f) { this.sacudida = Math.min(1.2, this.sacudida + f); }

  // objetivoFijado: Vector3 o null
  actualizar(dt, jugador, objetivoFijado) {
    const cam = this.cam;
    if (this.cinematica) {
      const c = this.cinematica;
      c.t += dt;
      if (c.planos) {
        const pl = c.planos[c.i], q = Math.min(1, c.t / pl.dur), s = q * q * (3 - 2 * q) * 0.35 + q * 0.65; // casi constante, sin arranque brusco
        cam.position.lerpVectors(pl.de, pl.a, s);
        cam.position.y = Math.max(cam.position.y, this.E.alturaEn(this.esc, cam.position.x, cam.position.z) + 1.2);
        cam.lookAt(this._obj.lerpVectors(pl.mira, pl.miraA, s));
        if (q >= 1) this.siguientePlano();
        return;
      }
      const k = Math.min(1, c.t / c.dur);
      const e = k * k * (3 - 2 * k);
      cam.position.lerpVectors(c.desde, c.hacia, e);
      cam.lookAt(c.mirarA);
      if (k >= 1 && c.t > c.dur + (c.espera || 0)) { this.cinematica = null; this._inicializada = false; }
      return;
    }
    if (objetivoFijado) {
      const dx = objetivoFijado.x - jugador.pos.x, dz = objetivoFijado.z - jugador.pos.z;
      const yawObj = Math.atan2(dx, dz);
      let d = ((yawObj - this.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      this.yaw += d * (1 - Math.exp(-6 * dt));
      this.pitch += (0.32 - this.pitch) * (1 - Math.exp(-3 * dt));
    }
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const sh = this.sacudida > 0 ? this.sacudida * this.sacudida * 0.35 : 0;
    this.sacudida = Math.max(0, this.sacudida - dt * 2.8);
    const ruido = () => (Math.random() - 0.5) * sh;
    if (this.primeraPersona) {
      cam.position.set(jugador.pos.x + fx * 0.15, jugador.pos.y + (jugador.montado ? 2.3 : 1.68), jugador.pos.z + fz * 0.15);
      const cp = Math.cos(this.pitch);
      this._obj.set(cam.position.x + fx * cp * 10, cam.position.y - Math.sin(this.pitch) * 10, cam.position.z + fz * cp * 10);
      cam.position.x += ruido(); cam.position.y += ruido();
      cam.lookAt(this._obj);
      return;
    }
    const objetivo = this._obj.set(jugador.pos.x, jugador.pos.y + 1.55 + (jugador.montado ? 0.55 : 0), jugador.pos.z);
    if (!this._inicializada) { this._suave.copy(objetivo); this._inicializada = true; }
    this._suave.lerp(objetivo, 1 - Math.exp(-14 * dt));
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    // hombro derecho
    const rx = -fz, rz = fx;
    // a caballo la cámara se aleja
    this._monta = (this._monta || 0) + ((jugador.montado ? 1 : 0) - (this._monta || 0)) * (1 - Math.exp(-3 * dt));
    let dist = this.dist + this._monta * 2.2;
    if (this.E.interior) { this._bajoTierra(dt, dist, fx, fz, cp, sp, rx, rz, ruido); return; }
    const px = (d) => this._suave.x - fx * cp * d + rx * 0.55;
    const pz = (d) => this._suave.z - fz * cp * d + rz * 0.55;
    const py = (d) => this._suave.y + sp * d + 0.35;
    // evitar que el terreno tape la cámara
    for (let i = 0; i < 6; i++) {
      const h = this.E.alturaEn(this.esc, px(dist), pz(dist));
      if (py(dist) < h + 0.5) dist *= 0.82; else break;
    }
    let y = py(dist);
    const hc = this.E.alturaEn(this.esc, px(dist), pz(dist));
    if (y < hc + 0.5) y = hc + 0.5;
    cam.position.set(px(dist) + ruido(), y + ruido(), pz(dist) + ruido());
    cam.lookAt(this._suave.x + rx * 0.55, this._suave.y + 0.15, this._suave.z + rz * 0.55);
  }

  // Bajo tierra: más cerca del héroe, y nunca al otro lado de un muro. Se acerca de golpe y se aleja poco a poco
  _bajoTierra(dt, dist, fx, fz, cp, sp, rx, rz, ruido) {
    const maz = this.E.interior, s = this._suave, amplia = maz.salaJugador != null && maz.plano.espacios[maz.salaJugador]; dist = Math.min(dist, amplia && amplia.rol === 'catedral' ? 6.5 : 4.4);
    const lado = 0.5, d = this._v || (this._v = new THREE.Vector3()); d.set(rx * lado - fx * cp * dist, 0.3 + sp * dist, rz * lado - fz * cp * dist);
    const l = d.length(), r = maz.raycast(s, d, l + 0.35), k = r ? Math.max(0.12, Math.min(1, (r.distancia - 0.35) / l)) : 1, antes = this._cerca ?? 1;
    this._cerca = k < antes ? k : antes + (k - antes) * (1 - Math.exp(-3.5 * dt)); const q = this._cerca;
    this.cam.position.set(s.x + d.x * q + ruido(), s.y + d.y * q + ruido(), s.z + d.z * q + ruido());
    this.cam.lookAt(s.x + rx * lado * q + fx * cp * 0.5, s.y + 0.15 - sp * 0.5 + (1 - q) * 0.1, s.z + rz * lado * q + fz * cp * 0.5);
    this.pegada = l * q < 1; // tan cerca que solo se vería su nuca
  }

  // Dirección de puntería (centro de la pantalla) en el mundo
  direccionMira(v) {
    return this.cam.getWorldDirection(v || new THREE.Vector3());
  }

  // Escena de varios planos: { de, a, mira, miraA (Vector3), dur }. alPlano(i) avisa al empezar cada uno.
  iniciarEscena(planos, alPlano) {
    this.cinematica = { planos, i: -1, t: 0, alPlano };
    this.siguientePlano();
  }
  siguientePlano() {
    const c = this.cinematica; if (!c || !c.planos) return;
    c.t = 0;
    if (++c.i >= c.planos.length) { this.cinematica = null; this._inicializada = false; } else if (c.alPlano) c.alPlano(c.i);
  }
  saltarEscena() { if (this.cinematica && this.cinematica.planos) { this.cinematica = null; this._inicializada = false; } }

  iniciarCinematica(hacia, mirarA, dur, espera) {
    this.cinematica = { desde: this.cam.position.clone(), hacia: hacia.clone(), mirarA: mirarA.clone(), t: 0, dur: dur || 1.5, espera: espera || 0 };
  }
}
