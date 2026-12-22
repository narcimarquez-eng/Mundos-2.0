// Animales de tierra del motor (tipo `animales`; WorldAPI `wildlife`): manadas que pastan, pasean, se echan y huyen de quien
// se acerca, esquivando agua, paredes y cortes. El catálogo de especies está en ANIMALES (js/escenario-core.js); los modelos,
// en assets/models/animales/ (animaJS, MIT), y solo se descargan las especies que usa el mundo. Lo lleva Escena3D.
//
// Una app o un modo de juego avisa cada fotograma de dónde está quien los asusta, con escena.espantarAnimales(quien, pos,
// { fuerza }). Sin avisos (editor, cámara de órbita) viven tranquilos.
//
// Los depredadores del catálogo (`caza`) salen de vez en cuando a por una presa cercana; unas escapan y otras no. La que cae
// vuelve a nacer con su manada al rato, lejos de la vista. `props.caza: false` los deja quietos.
//
// Un juego puede además soltar y manejar animales propios, que no se guardan en el escenario (`escena.animales`):
//   const m = animales.soltar('oveja', x, z, { cantidad: 1, radio: 4 });   m.mudar(x, z) · m.quitar()
//   animales.cerca(x, z, radio, q => q.especie === 'cierva')               el animal más próximo
//   animales.guiar(q, pos, { cerca: 2.5, vel: 9 })                         sigue a `pos` (un Vector3 vivo); null lo suelta
//   animales.gesto(q, 'Bark', 1.1, haciaPos)                               un movimiento suyo, mirando a un sitio
//   animales.asustar(q, de) · animales.colocar(q, x, z, yaw)
//   animales.acosar(q, quien, pos)                                         cada fotograma, quien lo persigue de cerca; animales.abatir(q)
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const RUTA_ANIMALES = 'assets/models/animales/';
const VIGENCIA = 0.4;        // segundos que vale un aviso de espantarAnimales
const TOPE_FUGA = 60;        // metros: más lejos de casa que esto, al huir tiran hacia ella
const LEJOS = 45;            // a partir de aquí se mueven uno de cada tres fotogramas
const CAIDA = { tumbado: 20, hundido: 2, vuelve: 55, lejos: 60 }; // s y m de un animal cazado
const CAZA = { cada: [40, 100], acecha: 30, dura: 13, come: 16, alcance: 50 };
const VER = { movil: 0.7, equilibrado: 0.85, cinematografico: 1 };
const { clamp } = THREE.MathUtils;
const azar = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Medidas que salen del tamaño: hasta dónde se dibuja y qué hierba tumba. Los pequeños aplastan más de lo que ocupan: si
// no, la hierba alta los tapa enteros
export function medidas(largo, bajo) {
  const ver = clamp(28 + largo * 60, 45, 165);
  return { ver: { movil: ver * VER.movil, equilibrado: ver * VER.equilibrado, cinematografico: ver }, pisa: largo < 0.9 || bajo ? { radio: 0.7, largo: 0 } : { radio: clamp(largo * 0.2, 0.35, 0.6), largo: largo * 0.32 } };
}

// Hacia dónde huir: lejos del susto, con un pequeño desvío propio y tirando hacia casa si ya está muy lejos
export function rumboHuida(a, peligro, desvio = 0, tope = TOPE_FUGA) {
  const casa = Math.hypot(a.x - a.cx, a.z - a.cz);
  let x = a.x - peligro.x, z = a.z - peligro.z; const d = Math.hypot(x, z) || 1; x /= d; z /= d;
  if (casa > tope) { x += (a.cx - a.x) / casa * 0.9; z += (a.cz - a.z) / casa * 0.9; }
  return Math.atan2(x, z) + desvio;
}

class Manada {
  constructor(sistema, el, raiz) {
    this.s = sistema; this.el = el; this.raiz = raiz; this.lista = []; this.modelo = null; this.nacida = false;
    const p = el.props, C = sistema.E.ANIMALES;
    this.id = C.resolver(p.especie) || 'cierva'; this.C = C[this.id]; this.tam = clamp(Number(p.tamano) || 1, 0.2, 4);
    this.n = clamp(Math.round(Number(p.cantidad) || this.C.grupo), 1, 24); this.radio = Math.max(2, Number(p.radio) || 18);
    this.manso = p.caracter === 'manso' || (p.caracter !== 'huidizo' && !!this.C.manso); this.M = medidas(this.C.largo * this.tam, this.C.bajo);
    this.junto = Math.min(this.radio, (2.5 + this.C.largo * 1.6) * Math.sqrt(this.n) + 2); // lo que se separan del centro de la manada
    this.t = 0; this.tCaza = CAZA.cada[0] * (0.4 + Math.random()); this.caza = null; // { presa, t, come, corre }
  }

  // Un punto pisable a menos de `r` de (cx, cz): seco, sin mucha cuesta y fuera de los objetos
  _punto(cx, cz, r, rnd) {
    let mejor = null;
    for (let i = 0; i < 14; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, y = this.s.alto(x, z);
      if (this.s.agua(x, z) > y + 0.05 || !this.s.dentro(x, z)) continue;
      const cuesta = Math.hypot(this.s.alto(x + 1.5, z) - this.s.alto(x - 1.5, z), this.s.alto(x, z + 1.5) - this.s.alto(x, z - 1.5)) / 3;
      if (cuesta < 0.55 && !this.s.ocupado(x, y, z)) return { x, z };
      if (!mejor || cuesta < mejor.cuesta) mejor = { x, z, cuesta };
    }
    return mejor || { x: cx, z: cz };
  }

  nacer() {
    const el = this.el, rnd = azar((Number(el.props.semilla) || 1) * 7919 + 17); this.nacida = true;
    this.foco = this._punto(el.x, el.z, Math.max(0, this.radio - this.junto), rnd); this.dura = 25 + rnd() * 40;
    for (let i = 0; i < this.n; i++) {
      const p = this._punto(this.foco.x, this.foco.z, this.junto, rnd), obj = SkeletonUtils.clone(this.modelo.escena), raiz = new THREE.Group(), k = this.tam * (0.9 + 0.2 * rnd()), L = this.C.largo * this.tam;
      raiz.add(obj); obj.scale.multiplyScalar(k); raiz.userData.recorte = { radio: L * 0.8, alto: L * 0.4, distancia: this.M.ver };
      // La caja de reposo no sigue al esqueleto: una esfera holgada propia permite descartar los que no salen en cuadro
      raiz.updateMatrixWorld(true); const caja = new THREE.Sphere(new THREE.Vector3(0, L * 0.4, 0), L * 1.15);
      obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.geometry.userData.compartida = true; o.boundingSphere = caja.clone().applyMatrix4(o.matrixWorld.clone().invert()); } });
      const mixer = new THREE.AnimationMixer(obj), clips = {}; for (const c of this.modelo.animaciones) clips[c.name] = mixer.clipAction(c);
      const q = { i, m: this, especie: this.id, raiz, mixer, clips, clip: '', x: p.x, z: p.z, cx: el.x, cz: el.z, yaw: rnd() * 6.283, vel: 0, estado: 'pasta', gesto: rnd() < 0.18 ? 'Rest' : 'Graze', t: 0, dura: 3 + rnd() * 9, alerta: 0, desvio: (i - (this.n - 1) / 2) * Math.min(0.35, 1.4 / this.n) };
      this._clip(q, q.gesto, 1, 0); mixer.setTime(rnd() * 4); this.lista.push(q); this.raiz.add(raiz); this._poner(q, 0);
    }
  }

  _clip(q, nombre, vel, fundido) {
    const a = q.clips[nombre]; if (!a) return;
    if (q.clip !== nombre) { const de = q.clips[q.clip]; q.clip = nombre; a.reset().play(); if (de && fundido) a.crossFadeFrom(de, fundido, false); else if (de) de.stop(); }
    a.timeScale = vel;
  }

  asustar() { for (const o of this.lista) if (o.estado !== 'huye' && o.estado !== 'caido' && !o.guia) { o.estado = 'huye'; o.t = -Math.random() * 0.35; o.giro = 0; } }

  actualizar(dt, ojo, n) {
    if (!this.nacida) { if (this.modelo && this.s.listo()) this.nacer(); else return; }
    this.t += dt;
    if (this.t > this.dura) { this.t = 0; this.dura = 30 + Math.random() * 45; this.foco = this._punto(this.el.x, this.el.z, Math.max(0, this.radio - this.junto), Math.random); }
    if (this.C.caza && this.el.props.caza !== false) this._cazar(dt, ojo);
    for (const q of this.lista) {
      const d = Math.hypot(q.x - ojo.x, q.z - ojo.z), ver = this.M.ver[this.s.perfil] || this.M.ver.equilibrado;
      q.raiz.visible = !!this.s.escena.recorte || d < ver * 1.6; // en el editor y el visor no hay recorte lejano que los oculte
      if (q.estado === 'caido') { this._caido(q, dt, ojo); continue; }
      if (d > ver * 1.6 + 30 && !q.guia && q.estado !== 'huye') continue;
      let paso = dt;
      if (d > LEJOS) { q.dt = (q.dt || 0) + dt; if ((n + q.i) % 3) continue; paso = q.dt; q.dt = 0; }
      this._uno(q, Math.min(paso, 0.12), d);
      if (d < LEJOS) this._pisar(q);
    }
  }

  // Salir de caza todos a una, a por la presa más cercana
  _cazar(dt, ojo) {
    const S = this.s, c = this.caza;
    if (!c) {
      this.tCaza -= dt; if (this.tCaza > 0) return;
      this.tCaza = CAZA.cada[0] + Math.random() * (CAZA.cada[1] - CAZA.cada[0]);
      if (Math.hypot(this.foco.x - ojo.x, this.foco.z - ojo.z) > 150 || this.lista.some(q => q.estado === 'huye')) return;
      const presa = S.presa(this.foco.x, this.foco.z, this.C.caza, this.radio + CAZA.alcance);
      if (presa) { this.caza = { presa, t: 0, come: false, corre: false }; for (const q of this.lista) { q.estado = 'caza'; q.giro = 0; q.t = 0; } }
      return;
    }
    c.t += dt; const van = this.lista.filter(q => q.estado === 'caza'), P = c.presa, L = P.m.C.largo * P.m.tam;
    if (!c.come && van.length) {
      let cerca = Infinity; for (const q of van) { if (c.corre) S.acosar(P, q, q); cerca = Math.min(cerca, Math.hypot(P.x - q.x, P.z - q.z)); }
      if (!c.corre && (cerca < P.m.C.susto * 0.9 || P.estado === 'huye')) { c.corre = true; c.t = 0; } // primero se acercan; cuando los ve, a correr
      if (P.estado === 'caido') c.t = 1e9; else if (cerca < 0.4 + L * 0.35 + this.C.largo * this.tam * 0.3) { S.abatir(P); c.come = true; c.t = 0; } else if (c.corre && cerca > 45) c.t = 1e9;
    }
    if (!van.length || c.t > (c.come ? CAZA.come : c.corre ? CAZA.dura : CAZA.acecha)) { this.caza = null; for (const q of van) { q.estado = 'pasea'; q.t = 0; q.giro = 0; q.ox = this.foco.x; q.oz = this.foco.z; } }
  }

  // Cazado: cae de lado, a los segundos se hunde y, cuando no hay nadie cerca, vuelve a nacer con los suyos
  _caido(q, dt, ojo) {
    q.t += dt; q.tumba = Math.min(1, q.t / 0.4); const h = clamp((q.t - CAIDA.tumbado) / CAIDA.hundido, 0, 1);
    if (h >= 1) {
      q.raiz.visible = false;
      if (q.t < CAIDA.vuelve || Math.hypot(this.foco.x - ojo.x, this.foco.z - ojo.z) < CAIDA.lejos) return;
      const p = this._punto(this.foco.x, this.foco.z, this.junto, Math.random); Object.assign(q, { x: p.x, z: p.z, estado: 'pasta', gesto: 'Graze', t: 0, dura: 6, vel: 0, tumba: 0, acoso: null, incl: null }); this._poner(q, 0); return;
    }
    this._clip(q, 'Rest', 0.0001, 0.25); q.mixer.update(dt); this._poner(q, dt); q.raiz.position.y += this.C.largo * this.tam * (0.1 * q.tumba - 0.5 * h);
  }

  // Detrás de alguien: a su paso, sin echársele encima. Si no puede, espera
  _sigue(q, dt) {
    const g = q.guia, S = this.s, dx = g.pos.x - q.x, dz = g.pos.z - q.z, d = Math.hypot(dx, dz);
    q.anda = d > g.cerca * (q.anda ? 1 : 1.5); q.giro -= dt; if (!q.anda) { q.rumbo = null; return 0; }
    if (q.giro <= 0) { q.giro = 0.2; const a = Math.atan2(dx, dz); q.rumbo = d < 4 ? a : S.rumbo(q, a); }
    return clamp((d - g.cerca) * 2.8, this.C.v[0], g.vel);
  }

  _uno(q, dt, dOjo) {
    const C = this.C, S = this.s; q.t += dt; if (q.hace && (q.hace.t -= dt) <= 0) q.hace = null;
    const p = this.manso ? null : S.peligro(q.x, q.z, this.id), d = p ? p.d : Infinity, susto = C.susto;
    if (q.estado !== 'huye' && p && d < susto * p.fuerza) { q.estado = 'huye'; q.t = 0; q.giro = 0; this.asustar(); }
    let obj = 0;
    if (q.acoso && q.estado !== 'huye') q.acoso = null; // se ha librado
    if (q.guia && q.estado !== 'huye') obj = q.hace ? 0 : this._sigue(q, dt);
    else if (q.estado === 'huye') {
      if (q.t > 0) {
        obj = S.velFuga(q); if (q.acoso) q.acoso.t += dt; q.giro -= dt;
        if (q.giro <= 0) { q.giro = 0.3; const de = p || q.miedo || { x: q.x - Math.sin(q.yaw), z: q.z - Math.cos(q.yaw) }; q.miedo = { x: de.x, z: de.z }; q.rumbo = S.rumbo(q, rumboHuida(q, de, q.desvio + (C.largo < 0.9 ? Math.sin(q.t * 5) * 0.7 : 0), Math.max(TOPE_FUGA, this.radio * 1.5))); }
        if (d > susto * 2 + 2 && q.t > 1.5) { q.estado = 'pasta'; q.gesto = 'Graze'; q.t = 0; q.dura = 3 + Math.random() * 4; q.alerta = 2.5; }
      }
    } else if (q.estado === 'pasea') {
      obj = C.v[0] * (Math.hypot(q.x - this.foco.x, q.z - this.foco.z) > this.junto * 2 + 6 ? 2 : 1); q.giro -= dt;
      if (q.giro <= 0) { q.giro = 0.7; q.rumbo = S.rumbo(q, Math.atan2(q.ox - q.x, q.oz - q.z)); }
      if (Math.hypot(q.ox - q.x, q.oz - q.z) < 0.6 + C.largo * 0.3 || q.t > 18 || d < susto * 1.5) { q.estado = 'pasta'; q.t = 0; q.gesto = Math.random() < 0.2 ? 'Rest' : 'Graze'; q.dura = (q.gesto === 'Rest' ? 14 : 5) + Math.random() * 10; }
    } else if (q.estado === 'caza') {
      const P = this.caza && this.caza.presa; if (!P) { q.estado = 'pasta'; q.t = 0; q.dura = 2; }
      else if (this.caza.come) { // alrededor de la presa
        const a = q.i / this.lista.length * 6.283, R = P.m.C.largo * P.m.tam * 0.3 + C.largo * this.tam * 0.6, x = P.x + Math.sin(a) * R, z = P.z + Math.cos(a) * R, l = Math.hypot(x - q.x, z - q.z);
        obj = l > 0.5 ? Math.min(C.v[0] * 2, l * 2) : 0; q.rumbo = Math.atan2(obj ? x - q.x : P.x - q.x, obj ? z - q.z : P.z - q.z);
      } else { obj = this.caza.corre ? S.velCaza(P, C.v[1] * 1.25) : Math.min(C.v[1] * 0.6, P.m.C.v[1]); q.giro -= dt; if (q.giro <= 0) { q.giro = 0.15; const l = Math.hypot(P.x - q.x, P.z - q.z), a = Math.atan2(P.x - q.x, P.z - q.z) + (l > 6 ? q.desvio * 0.6 : 0); q.rumbo = l < 4 ? a : S.rumbo(q, a); } }
    } else if (q.t > q.dura) {
      const o = this._punto(this.foco.x, this.foco.z, this.junto, Math.random), pe = this.manso ? null : S.peligro(o.x, o.z); q.t = 0; q.giro = 0;
      if (pe && pe.d < susto * 1.5) q.dura = 2; else { q.ox = o.x; q.oz = o.z; q.estado = 'pasea'; }
    }
    q.vel += (obj - q.vel) * Math.min(1, dt * (obj > q.vel ? 5 : 3));
    if (q.hace && q.hace.mira) q.rumbo = Math.atan2(q.hace.mira.x - q.x, q.hace.mira.z - q.z);
    if ((q.vel > 0.05 || q.hace) && q.rumbo != null) {
      const g = Math.atan2(Math.sin(q.rumbo - q.yaw), Math.cos(q.rumbo - q.yaw)); q.yaw += g * (1 - Math.exp(-(q.estado === 'huye' || q.estado === 'caza' || q.guia || q.hace ? 8 : 3) * dt));
      const f = Math.max(0.15, Math.cos(g)) * q.vel * dt; q.x += Math.sin(q.yaw) * f; q.z += Math.cos(q.yaw) * f;
    }
    if (q.alerta > 0) q.alerta -= dt;
    const paso = C.v[0] * this.tam, corre = C.v[1] * this.tam;
    if (q.vel > C.v[0] * 2.2) this._clip(q, 'Run', clamp(q.vel / corre, 0.6, 1.6), 0.12);
    else if (q.vel > Math.min(0.15, C.v[0] * 0.3)) this._clip(q, 'Walk', clamp(q.vel / paso, 0.5, 2.2), 0.3);
    else { const g = q.hace && q.clips[q.hace.clip] ? q.hace.clip : q.alerta > 0 || d < susto * 1.7 || q.estado === 'caza' || q.guia ? 'Idle' : q.gesto; this._clip(q, g, 1, g === 'Rest' || q.clip === 'Rest' ? 0.9 : 0.5); }
    this._poner(q, dt);
    if (dOjo < (this.M.ver[S.perfil] || 100) * 1.6) q.mixer.update(dt);
  }

  _poner(q, dt) {
    const S = this.s, b = this.raiz.parent ? this.raiz.parent.position : this.el, by = this.raiz.parent ? b.y : 0, L = this.C.largo * this.tam * 0.35, s = Math.sin(q.yaw), c = Math.cos(q.yaw);
    const incl = clamp(-Math.atan2(S.alto(q.x + s * L, q.z + c * L) - S.alto(q.x - s * L, q.z - c * L), 2 * L), -0.6, 0.6);
    q.incl = q.incl == null ? incl : q.incl + (incl - q.incl) * Math.min(1, dt * 8);
    q.raiz.position.set(q.x - b.x, S.alto(q.x, q.z) - by, q.z - b.z); q.raiz.rotation.set(q.incl, q.yaw, (q.tumba || 0) * 1.3, 'YXZ');
  }

  _pisar(q) {
    const { radio, largo } = this.M.pisa, s = Math.sin(q.yaw) * largo, c = Math.cos(q.yaw) * largo, E = this.s.escena;
    E.pisarHierba(q, { x: q.x + s, z: q.z + c }, { radio });
    if (largo) E.pisarHierba(q.mixer, { x: q.x - s, z: q.z - c }, { radio });
  }

  // Cambia de sitio su terreno: van para allá paseando
  mudar(x, z, radio) {
    this.el.x = x; this.el.z = z; if (radio) { this.radio = Math.max(2, radio); this.junto = Math.min(this.junto, this.radio); }
    if (!this.nacida) return;
    this.foco = this._punto(x, z, Math.max(0, this.radio - this.junto), Math.random); this.t = 0;
    for (const q of this.lista) { q.cx = x; q.cz = z; if (!q.guia && q.estado !== 'huye' && q.estado !== 'caido') { q.estado = 'pasea'; q.t = 0; q.giro = 0; q.ox = this.foco.x; q.oz = this.foco.z; } }
  }
  quitar() { const g = this.raiz.parent; this.destruir(); this.s.manadas.delete(this); if (g) g.remove(this.raiz); }

  destruir() { for (const q of this.lista) { q.mixer.stopAllAction(); this.raiz.remove(q.raiz); q.raiz.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); } this.lista.length = 0; }
}

export class Animales {
  constructor(escena, E) { this.escena = escena; this.E = E; this.manadas = new Set(); this.peligros = new Map(); this._n = 0; this.presas = [...new Set(Object.keys(E.ANIMALES).flatMap(id => E.ANIMALES[id].caza || []))]; this._o = {}; this._v = {}; }

  get perfil() { return this.escena.fotorrealismo.perfil; }
  get total() { let n = 0; for (const m of this.manadas) n += m.lista.length; return n; }
  alto(x, z) { return this.E.alturaEn(this.escena.esc, x, z); }
  agua(x, z) { return this.E.aguaEn(this.escena.esc, x, z); }
  dentro(x, z) { return Math.max(Math.abs(x), Math.abs(z)) < this.escena.esc.terreno.tam / 2 - 5; }
  listo() { return !!(this.escena.sdk && this.escena.sdk.esc === this.escena.esc); }
  ocupado(x, y, z) { const s = this.escena.sdk; return !!(s && s.colisionadoresCerca(x, z, 0.6).some(c => c.yMax > y + 0.3 && c.yMin < y + 1 && s.raycast({ x, y: y + 40, z }, { x: 0, y: -1, z: 0 }, 39.4))); }

  // Dibujo del elemento: devuelve el grupo ya, y la manada nace en cuanto llega su modelo
  crear(el, ctx) {
    const g = new THREE.Group(), m = new Manada(this, el, g); g.name = 'animales-' + m.id;
    this.manadas.add(m); g.userData.alQuitar = () => { m.destruir(); this.manadas.delete(m); };
    g.userData.alColocar = () => { if (m.nacida) { m.destruir(); m.nacer(); } }; // arrastrada en el editor
    ctx.cargarModelo(RUTA_ANIMALES + m.id + '.glb').then(r => { if (r && this.manadas.has(m)) { m.modelo = r; if (this.escena.recorte) this.escena.recorte.invalidar(); ctx.alCambiar(); } else if (!r) { console.warn('Animales: no se pudo cargar', m.id); m.fallo = true; } });
    return g;
  }

  // Animales de un juego, fuera del escenario guardado
  soltar(especie, x, z, o = {}) {
    const props = { especie, cantidad: o.cantidad || 1, radio: o.radio || 5, caracter: o.caracter || 'auto', tamano: o.tamano || 1, semilla: o.semilla || 1 + Math.floor(Math.random() * 9998) };
    if (!this.sueltos) { this.sueltos = new THREE.Group(); this.sueltos.name = 'animales-sueltos'; } if (this.sueltos.parent !== this.escena.scene) this.escena.scene.add(this.sueltos);
    const raiz = this.crear({ x, z, props }, { cargarModelo: ruta => this.escena.cargarModelo(ruta), alCambiar() {} }); this.sueltos.add(raiz);
    return [...this.manadas].find(m => m.raiz === raiz);
  }
  cerca(x, z, radio, filtro) { let mejor = null, dm = radio; for (const m of this.manadas) for (const q of m.lista) { if (q.estado === 'caido') continue; const d = Math.hypot(q.x - x, q.z - z); if (d < dm && (!filtro || filtro(q))) { dm = d; mejor = q; } } return mejor; }
  guiar(q, pos, o = {}) { q.guia = pos ? { pos, cerca: o.cerca || 2.5, vel: o.vel || q.m.C.v[1] * 1.15 } : null; q.giro = 0; if (q.estado !== 'huye') { q.estado = 'pasta'; q.t = 0; q.dura = 4; } }
  gesto(q, clip, dura = 1, mira = null) { q.hace = { clip, t: dura, mira }; }
  asustar(q, de) { q.guia = null; q.estado = 'huye'; q.t = 0; q.giro = 0; q.miedo = { x: de.x, z: de.z }; }
  colocar(q, x, z, yaw = q.yaw) { q.x = x; q.z = z; q.yaw = yaw; q.vel = 0; q.incl = null; q.m._poner(q, 0); }

  // Caza. Quien persigue avisa cada fotograma; solo se asustan las presas (`para`). Unas aguantan la carrera y otras se cansan antes
  presa(x, z, especies, radio, filtro) { return this.cerca(x, z, radio, q => !q.m.manso && especies.includes(q.especie) && (!filtro || filtro(q))); }
  acosar(q, quien, pos) { if (q.estado === 'caido') return; if (!q.acoso) q.acoso = { t: 0, aguanta: 4 + Math.random() * 13 }; this.espantar(quien, pos, 1.1, this.presas); if (q.estado !== 'huye') { const a = q.acoso; this.asustar(q, pos); q.acoso = a; } }
  velFuga(q) { return q.m.C.v[1] * (q.acoso && q.acoso.t > q.acoso.aguanta ? 0.62 : 1.15); }
  velCaza(q, tope) { return Math.min(tope, q.m.C.v[1] * 1.08); } // la presa descansada siempre le saca algo
  abatir(q) { q.guia = q.hace = q.acoso = null; q.estado = 'caido'; q.t = 0; q.vel = 0; }

  // Quien asusta, cada fotograma. fuerza > 1: se le oye venir de más lejos (corriendo, a caballo, en coche). para: solo a esas especies
  espantar(quien, pos, fuerza, para) { let p = this.peligros.get(quien); if (!p) this.peligros.set(quien, p = {}); p.x = pos.x; p.z = pos.z; p.fuerza = fuerza; p.para = para || null; p.t = this.escena.reloj; }
  peligro(x, z, especie) {
    let mejor = null, dm = Infinity;
    for (const [k, p] of this.peligros) { if (this.escena.reloj - p.t > VIGENCIA) { this.peligros.delete(k); continue; } if (p.para && !p.para.includes(especie)) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < dm) { dm = d; mejor = p; } }
    return mejor ? { x: mejor.x, z: mejor.z, fuerza: mejor.fuerza, d: dm } : null;
  }

  libre(q, yaw, d) {
    const s = Math.sin(yaw), c = Math.cos(yaw), x = q.x + s * d, z = q.z + c * d, y0 = this.alto(q.x, q.z), h = this.alto(x, z), sdk = this.escena.sdk;
    if (Math.abs(h - y0) > d * 0.65 || this.agua(x, z) > h + 0.05 || !this.dentro(x, z)) return false;
    return !(sdk && sdk.raycast({ x: q.x, y: y0 + 0.5, z: q.z }, { x: s, y: (h - y0) / d, z: c }, d));
  }
  // El rumbo más parecido al pedido que no acabe en una pared, el agua o un corte
  rumbo(q, yaw) { const d = Math.max(2.5, q.m.C.largo * 1.8); for (const a of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, 2.6]) if (this.libre(q, yaw + a, d)) return yaw + a; return yaw + Math.PI; }

  actualizar(dt, camara) {
    if (!this.manadas.size || !this.escena.esc) return;
    this._n++; for (const m of this.manadas) m.actualizar(dt, camara.position, this._n);
  }

  // Modelos descargados y manadas colocadas (o sin arreglo)
  get pendientes() { let n = 0; for (const m of this.manadas) if (!m.nacida && !m.fallo) n++; return n; }
}
