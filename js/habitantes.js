// Habitantes: gente que vive en un mundo. Pasea por donde se puede andar (js/navegacion.js), se para, charla, hace guardia,
// saluda al jugador, se recoge de noche y huye del peligro. Se anima por código: no hacen falta clips.
//
//   import { Habitantes } from '<ruta-del-motor>/js/habitantes.js';
//   const gente = new Habitantes({ scene, escena, alturaEn });
//   gente.nav = nav;                                       // Navegacion; hasta que esté, cada uno espera en su sitio
//   gente.poner({ id: 'ana', datos, x: 4, z: 8, sitios: [{ x: 10, z: 2, mira: [0, 0] }, …], casa: { x: 30, z: 5 } });
//   gente.actualizar(dt, { pos: jugador.pos, camara, noche, peligros: [{ x, z }, …] });      // cada fotograma
//   gente.guiar(h, pos, { cerca: 2.2, vel: 5 })              acompaña a `pos` (un punto vivo: { x, z }); con suelta: true, al llegar vuelve
//                                                          a lo suyo. null: lo suelta. h.miedo = true: se encoge y no se mueve
//   gente.hablar(h, 4) (se para y gesticula), gente.cerca(pos, 3), gente.apartar(pos), gente.reunir({ ana: { x, z, mira } }) / gente.reunir(null)
//
// datos: { scene, escala, ySuelo } de un .glb con los huesos Cuerpo > Cabeza, Brazo, Antebrazo, Mano, Muslo y Pantorrilla
// (D e I, sin giro de reposo, mirando a +Z). Si trae una malla «Lejos», se usa a distancia. Se sacan con
// apps/cronicas/herramientas/aldeanos/.
// Cada habitante: papel 'paseo' (va de un sitio a otro) | 'quieto' | 'guardia' (con lanza; con `sitios` hace la ronda),
// Un sitio con oficio: 'yunque' pone allí un yunque y quien va se queda un rato dándole al martillo.
// al: { golpe(h), charla(h) } (opción del constructor) avisa de cada martillazo y de cuándo toma la palabra: para el sonido.
// casa: a dónde se recoge de noche o si hay peligro (sin casa, se queda; con trasnocha: true solo huye a ella); si no tiene x y z, empieza en el primero de sus sitios, pelo: [r, g, b] multiplica el color de su pelo, falda: true (pasos más cortos), alto: 0,95–1,05.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const HUESOS = ['Cuerpo', 'Cabeza', 'BrazoD', 'BrazoI', 'AntebrazoD', 'AntebrazoI', 'ManoD', 'MusloD', 'MusloI', 'PantorrillaD', 'PantorrillaI'];
const LEJOS = 17, ACTIVO = 130, PIERNA = 0.86; // m: cambio de malla, distancia a la que siguen con su vida, largo de la pierna
const RECORTE = { radio: 1.2, alto: 1, distancia: { movil: 80, equilibrado: 105, cinematografico: 140 } };
const dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), suave = (k, dt) => 1 - Math.exp(-k * dt), lerp = THREE.MathUtils.lerp;
const V = new THREE.Vector3();

// Ángulos de las piernas y los brazos al andar. fase en radianes (una vuelta, dos pasos); amplitud 0…1
export function pasoAndando(fase, amplitud, falda) {
  const A = (falda ? 0.3 : 0.4) * amplitud, s = Math.sin(fase), c = Math.cos(fase);
  return {
    musloD: -A * s, musloI: A * s,
    // la rodilla se dobla en la pierna que adelanta
    rodillaD: 0.06 * amplitud + (falda ? 0.45 : 0.85) * amplitud * Math.max(0, c) ** 1.5, rodillaI: 0.06 * amplitud + (falda ? 0.45 : 0.85) * amplitud * Math.max(0, -c) ** 1.5,
    brazoD: A * 0.85 * s, brazoI: -A * 0.85 * s,
    baja: PIERNA * (1 - Math.cos(A * s)) // la cadera baja al abrir el paso
  };
}
// Metros que avanza en una vuelta de fase, para que los pies no patinen
export const zancada = falda => 4 * PIERNA * Math.sin(falda ? 0.3 : 0.4);

let geoLanza = null;
function lanza() {
  if (!geoLanza) {
    const partes = [[new THREE.CylinderGeometry(0.017, 0.02, 2.15, 7).translate(0, 1.075, 0), '#5a3d24'], [new THREE.CylinderGeometry(0.026, 0.022, 0.12, 7).translate(0, 2.16, 0), '#8a6a34'], [new THREE.ConeGeometry(0.05, 0.3, 4).scale(1, 1, 0.35).translate(0, 2.37, 0), '#c4c8cc']];
    geoLanza = partes.map(([g, c]) => ({ g, m: new THREE.MeshStandardMaterial({ color: c, roughness: c === '#c4c8cc' ? 0.35 : 0.75, metalness: c === '#c4c8cc' ? 0.8 : 0.1 }) }));
  }
  const o = new THREE.Group();
  for (const { g, m } of geoLanza) { const q = new THREE.Mesh(g, m); q.castShadow = true; o.add(q); }
  return o;
}

// Yunque sobre su tocón, y martillo para la mano. Mallas propias de cada uno: hay uno o dos en todo el mapa
const mat = (color, metal) => new THREE.MeshStandardMaterial({ color, roughness: metal ? 0.42 : 0.85, metalness: metal ? 0.75 : 0 });
const pieza = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; };
function yunque() {
  const o = new THREE.Group(), hierro = mat('#4a4d52', true);
  o.add(pieza(new THREE.CylinderGeometry(0.27, 0.31, 0.58, 12).translate(0, 0.29, 0), mat('#5b412a')));
  o.add(pieza(new THREE.BoxGeometry(0.34, 0.09, 0.24).translate(0, 0.625, 0), hierro), pieza(new THREE.BoxGeometry(0.17, 0.13, 0.14).translate(0, 0.735, 0), hierro), pieza(new THREE.BoxGeometry(0.44, 0.12, 0.17).translate(0.02, 0.86, 0), hierro));
  o.add(pieza(new THREE.ConeGeometry(0.075, 0.26, 10).rotateZ(Math.PI / 2).translate(-0.33, 0.875, 0), hierro));
  const ascua = pieza(new THREE.BoxGeometry(0.2, 0.025, 0.045).translate(0.03, 0.933, 0), new THREE.MeshStandardMaterial({ color: '#ff7a2a', emissive: '#ff4a10', emissiveIntensity: 2.2 }));
  o.add(ascua);
  return o;
}
function martillo() {
  const o = new THREE.Group();
  o.add(pieza(new THREE.CylinderGeometry(0.014, 0.017, 0.4, 7).rotateX(Math.PI / 2).translate(0, 0, 0.12), mat('#6b4a2c')), pieza(new THREE.BoxGeometry(0.06, 0.15, 0.065).translate(0, 0, 0.32), mat('#5b5e63', true)));
  return o;
}
const soltar = o => o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
const TAJO = 1.05; // segundos por martillazo; tras cada cuatro, uno de respiro
// Brazo del martillo en la fracción u (0–1) del golpe: sube despacio y cae de golpe. Impacta en u = 0,72
export function golpeMartillo(u) {
  const k = u < 0.58 ? THREE.MathUtils.smoothstep(u, 0, 0.58) : u < 0.72 ? 1 - ((u - 0.58) / 0.14) ** 2 : 0;
  return { brazo: lerp(-0.42, -1.0, k), antebrazo: lerp(-0.6, -1.55, k), k };
}

export class Habitantes {
  constructor({ scene, escena, alturaEn, azar = Math.random, al = {} }) {
    this.al = al;
    this.scene = scene; this.escena = escena; this.alturaEn = alturaEn; this.azar = azar; this.nav = null; this.t = 0; this.reunidos = false;
    this.grupo = new THREE.Group(); this.grupo.name = 'habitantes'; scene.add(this.grupo);
    this.lista = [];
  }

  poner(o) {
    const h = Object.assign({ papel: 'paseo', sitios: [], alto: 1, velocidad: 1.05 + this.azar() * 0.25 }, o);
    h.raiz = new THREE.Group(); h.n = {}; h.fase = this.azar() * 6.28; h.pose = 0; h.giro = 0; h.vel = 0; h.saludo = 0; h.habla = 0; h.estado = 'quieto'; h.tEstado = 1 + this.azar() * 6; h.agente = null; h.dentro = false; h.lugar = null;
    if (h.papel === 'quieto' && h.x != null) h.puesto = { x: h.x, z: h.z, mira: h.mira };
    if (h.x == null) { const s = h.sitios[0]; h.x = s.x; h.z = s.z; h.mira = s.mira; h.lugar = s; } // sin sitio propio: en el primero de los suyos
    h.yaw = h.yaw0 = h.mira ? Math.atan2(h.mira[0] - h.x, h.mira[1] - h.z) : (h.rumbo || 0);
    h.y = this.alturaEn(h.x, h.z);
    const obj = SkeletonUtils.clone(h.datos.scene), e = h.datos.escala * h.alto;
    obj.scale.setScalar(e); obj.position.y = (h.datos.ySuelo || 0) * e; h.escala = e;
    for (const k of HUESOS) h.n[k] = obj.getObjectByName(k);
    if (h.n.Cuerpo) { h.y0 = h.n.Cuerpo.position.y; h.c0 = h.n.Cabeza.position.y; }
    h.cerca3d = []; h.lejos3d = [];
    obj.traverse(m => { if (!m.isMesh) return; m.frustumCulled = false; let q = m, lejos = false; while (q && q !== obj) { if (q.name === 'Lejos') lejos = true; q = q.parent; } (lejos ? h.lejos3d : h.cerca3d).push(m); });
    for (const m of h.lejos3d) m.visible = false;
    if (h.pelo) for (const m of [...h.cerca3d, ...h.lejos3d]) if (m.material.name === 'Pelo') { m.material = m.material.clone(); m.material.color.setRGB(...h.pelo); } // canas, por ejemplo: multiplica la foto del pelo
    h.raiz.add(obj);
    if (h.papel === 'guardia') { h.lanza = lanza(); h.raiz.add(h.lanza); }
    for (const s of h.sitios) if (s.oficio === 'yunque') {
      const l = Math.hypot(s.mira[0] - s.x, s.mira[1] - s.z) || 1, u = [(s.mira[0] - s.x) / l, (s.mira[1] - s.z) / l], b = yunque();
      h.banco = { x: s.x + u[0] * 0.66, z: s.z + u[1] * 0.66 }; b.position.set(h.banco.x, this.alturaEn(h.banco.x, h.banco.z), h.banco.z); b.rotation.y = Math.atan2(u[0], u[1]);
      b.userData.recorte = { radio: 0.6, alto: 0.5, distancia: 90 }; this.grupo.add(b); h.banco.malla = b;
      h.martillo = martillo(); h.martillo.scale.setScalar(1 / e); h.martillo.rotation.x = 1.2; h.martillo.visible = false; if (h.n.ManoD) h.n.ManoD.add(h.martillo);
    }
    h.raiz.userData.recorte = RECORTE; h.raiz.position.set(h.x, h.y, h.z); h.raiz.rotation.y = h.yaw;
    this.grupo.add(h.raiz); this.lista.push(h);
    return h;
  }

  quitar(id) {
    const i = this.lista.findIndex(h => h.id === id); if (i < 0) return;
    const [h] = this.lista.splice(i, 1); this._soltar(h); this.grupo.remove(h.raiz);
    h.raiz.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); });
    if (h.banco) { this.grupo.remove(h.banco.malla); soltar(h.banco.malla); soltar(h.martillo); }
  }

  // El más cercano a menos de r metros (los que están en casa no cuentan), o null
  cerca(pos, r = 3, filtro) {
    let m = null, d = r;
    for (const h of this.lista) { if (h.dentro || Math.abs(pos.y - h.y) > 3 || (filtro && !filtro(h))) continue; const q = Math.hypot(pos.x - h.x, pos.z - h.z); if (q < d) { d = q; m = h; } }
    return m;
  }

  // Que el jugador no los atraviese
  apartar(pos, radio = 0.6) {
    const aparta = (x, z, r) => { const dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz); if (d < r && d > 1e-3) { pos.x = x + dx / d * r; pos.z = z + dz / d * r; } };
    for (const h of this.lista) if (h.banco && Math.abs(pos.y - h.banco.malla.position.y) < 1) aparta(h.banco.x, h.banco.z, radio + 0.12);
    for (const h of this.lista) { if (h.dentro) continue; const dx = pos.x - h.x, dz = pos.z - h.z, d = Math.hypot(dx, dz); if (d < radio && d > 1e-3 && Math.abs(pos.y - h.y) < 2) { pos.x = h.x + dx / d * radio; pos.z = h.z + dz / d * radio; } }
  }

  // Se para y habla unos segundos (gestos). Con parar: false sigue su camino mientras habla
  hablar(h, segundos = 4, parar = true) {
    h.hablando = segundos; if (!parar || h.estado === 'huye' || h.fiesta) return;
    if (h.agente) h.agente.parar();
    h.estado = 'atiende'; h.tEstado = segundos;
  }

  // Los coloca para una escena ({ id: { x, z, mira } }) y saludan; los demás se quedan como estaban. null: cada uno a lo suyo
  reunir(sitios) {
    this.reunidos = !!sitios;
    for (const h of this.lista) {
      const s = sitios && sitios[h.id]; h.fiesta = !!s; if (!s) continue;
      this._soltar(h); this._salir(h, s.x, s.z); h.lugar = s; h.yaw = this._rumbo(h, s); h.estado = 'quieto'; h.tEstado = 8;
    }
  }

  guiar(h, pos, o = {}) {
    if (!pos) { if (h.guia) { h.guia = null; this._soltar(h); h.estado = 'quieto'; h.tEstado = 2; } return; }
    if (h.dentro) this._salir(h, h.x, h.z);
    this._soltar(h); h.estado = 'quieto'; h.guia = { pos, cerca: o.cerca || 2.2, vel: o.vel || 4.5, suelta: !!o.suelta, t: 0 };
  }
  _seguir(h, dt, d, pos) {
    const g = h.guia, l = Math.hypot(g.pos.x - h.x, g.pos.z - h.z), va = !h.miedo && l > g.cerca * (h.agente && h.agente.destino ? 0.8 : 1.35);
    if (!va) {
      if (h.agente && h.agente.destino) h.agente.parar();
      if (g.suelta && !h.miedo && l <= g.cerca * 1.35) { this.guiar(h, null); return; }
      h.vel += (0 - h.vel) * suave(8, dt);
      if (d < 6) h.yaw += dif(Math.atan2(pos.x - h.x, pos.z - h.z), h.yaw) * suave(3.5, dt);
    } else if ((g.t -= dt) <= 0) {
      g.t = 0.35; const lugar = h.lugar;
      this._ir(h, { x: g.pos.x, z: g.pos.z }, Math.min(g.vel, 1.2 + (l - g.cerca * 0.8) * 1.6)); h.lugar = lugar; h.estado = 'quieto';
    }
    if (!h.agente) return;
    const a = h.agente, px = h.x, pz = h.z; h.x = a.pos.x; h.z = a.pos.z; h.y = a.pos.y;
    const v = Math.hypot(h.x - px, h.z - pz) / dt; if (va) h.vel += (v - h.vel) * suave(8, dt);
    if (v > 0.15) h.yaw += dif(Math.atan2(h.x - px, h.z - pz), h.yaw) * suave(7, dt);
  }

  _rumbo(h, s) { return s && s.mira ? Math.atan2(s.mira[0] - h.x, s.mira[1] - h.z) : h.yaw; }
  _soltar(h) { if (h.agente) { h.agente.quitar(); h.agente = null; } h.vel = 0; }
  _salir(h, x, z) { h.dentro = false; h.raiz.visible = true; h.x = x; h.z = z; h.y = this.alturaEn(x, z); h.raiz.position.set(x, h.y, z); }

  _ir(h, s, v) {
    if (!this.nav || !this.nav.lista || !s) return false;
    if (!h.agente) h.agente = this.nav.agente({ x: h.x, z: h.z, velocidad: v, radio: 0.35 });
    if (!h.agente) return false;
    h.agente.velocidad = v;
    if (!h.agente.irA(s.x, s.z)) return false;
    h.lugar = s; h.estado = 'anda'; h.tAtasco = 0;
    return true;
  }

  // Otro sitio, mejor si nadie lo tiene ocupado
  _elegir(h) {
    if (h.papel === 'guardia') { h.vuelta = ((h.vuelta || 0) + 1) % h.sitios.length; return h.sitios[h.vuelta]; }
    const taller = h.sitios.find(s => s.oficio && s !== h.lugar); if (taller && this.azar() < 0.65) return taller;
    const l = h.sitios.filter(s => s !== h.lugar && !this.lista.some(o => o !== h && !o.dentro && o.lugar && Math.hypot(o.lugar.x - s.x, o.lugar.z - s.z) < 0.5));
    return l.length ? l[Math.floor(this.azar() * l.length)] : null;
  }

  actualizar(dt, { pos, camara, noche = false, peligros = [] }) {
    this.t += dt;
    if (!(dt > 0) || !this.lista.length) return;
    const activo = this.lista.some(h => Math.hypot(pos.x - h.x, pos.z - h.z) < ACTIVO);
    if ((activo || this.lista.some(h => h.guia)) && this.nav && this.nav.lista) this.nav.actualizar(dt);
    for (const h of this.lista) {
      const d = Math.hypot(pos.x - h.x, pos.z - h.z);
      if (h.guia && !h.fiesta) { this._seguir(h, dt, d, pos); this._posar(h, dt, d, pos, camara); continue; }
      const cerca = d < ACTIVO, quiereCasa = noche && h.casa && !h.trasnocha && h.papel !== 'guardia' && !h.fiesta;
      if (!cerca) { // nadie lo ve: directamente donde le toque
        if (h.fiesta) continue;
        if (quiereCasa !== h.dentro) { this._soltar(h); if (quiereCasa) { h.dentro = true; h.raiz.visible = false; } else { const q = h.puesto || h; this._salir(h, q.x, q.z); h.lugar = h.puesto || h.lugar; h.estado = 'quieto'; } }
        continue;
      }
      h.tEstado -= dt;
      if (h.dentro) {
        if (quiereCasa || h.tEstado > 0 || this._amenaza(h, peligros)) { if (quiereCasa) h.tEstado = this.azar() * 20; continue; }
        this._salir(h, h.x, h.z); h.estado = 'quieto'; h.tEstado = 0.5;
      }
      this._decidir(h, dt, d, pos, quiereCasa, peligros);
      if (!h.dentro) this._posar(h, dt, d, pos, camara);
    }
  }

  _amenaza(h, peligros) { let m = null, dm = h.dentro ? 16 : 12; for (const p of peligros) { const d = Math.hypot(p.x - h.x, p.z - h.z); if (d < dm) { dm = d; m = p; } } return m; }

  _decidir(h, dt, d, pos, quiereCasa, peligros) {
    if (h.fiesta) return;
    const malo = this._amenaza(h, peligros);
    h.alerta = malo;
    if (malo && h.papel !== 'guardia' && h.casa && h.estado !== 'huye' && this._ir(h, h.casa, 3.3)) h.estado = 'huye';
    if (h.estado === 'anda' || h.estado === 'huye' || h.estado === 'casa') {
      const a = h.agente, px = h.x, pz = h.z;
      if (!a) { h.estado = 'quieto'; return; }
      // si el jugador se le planta delante, se para a mirarlo
      const cortes = h.estado === 'anda' && d < 1.9 && Math.abs(dif(Math.atan2(pos.x - h.x, pos.z - h.z), h.yaw)) < 1.3;
      if (cortes) { a.parar(); h.estado = 'atiende'; h.tEstado = 2.5; h.vel = 0; return; }
      h.x = a.pos.x; h.z = a.pos.z; h.y = a.pos.y;
      const v = Math.hypot(h.x - px, h.z - pz) / dt; h.vel += (v - h.vel) * suave(8, dt);
      if (v > 0.15) h.yaw += dif(Math.atan2(h.x - px, h.z - pz), h.yaw) * suave(6, dt);
      h.tAtasco = v < 0.12 ? h.tAtasco + dt : 0;
      if (a.llego || h.tAtasco > 3) {
        const casa = h.estado !== 'anda'; this._soltar(h);
        if (casa && !(h.tAtasco > 3 && Math.hypot(h.x - h.casa.x, h.z - h.casa.z) > 5)) { h.dentro = true; h.raiz.visible = false; h.tEstado = h.estado === 'huye' ? 12 + this.azar() * 10 : 20; h.estado = 'quieto'; return; }
        h.estado = 'quieto'; h.tEstado = h.papel === 'guardia' ? 4 + this.azar() * 4 : h.lugar && h.lugar.oficio ? 30 + this.azar() * 25 : 5 + this.azar() * 11;
      } else if (quiereCasa && h.estado === 'anda') { if (this._ir(h, h.casa, h.velocidad)) h.estado = 'casa'; }
      return;
    }
    h.vel += (0 - h.vel) * suave(8, dt);
    // parado: mira al jugador si está al lado, a quien tenga cerca o a lo que haya en ese sitio
    const amigo = this.lista.find(o => o !== h && !o.dentro && o.estado !== 'anda' && o.estado !== 'huye' && Math.hypot(o.x - h.x, o.z - h.z) < 2.6);
    h.trabaja = !!(h.lugar && h.lugar.oficio) && h.estado === 'quieto' && d > 3.2 && !malo && !(h.hablando > 0) && Math.hypot(h.lugar.x - h.x, h.lugar.z - h.z) < 0.7;
    h.amigo = d > 4 && !malo && !h.trabaja ? amigo : null;
    const rumbo = malo ? Math.atan2(malo.x - h.x, malo.z - h.z) : d < 3.4 ? Math.atan2(pos.x - h.x, pos.z - h.z) : h.amigo && h.papel !== 'guardia' ? Math.atan2(amigo.x - h.x, amigo.z - h.z) : h.lugar && h.lugar.mira ? this._rumbo(h, h.lugar) : h.papel === 'paseo' ? h.yaw : h.yaw0;
    h.yaw += dif(rumbo, h.yaw) * suave(3.5, dt);
    if (d < 2.4) h.tEstado = Math.max(h.tEstado, 1.5);
    if (quiereCasa && h.tEstado < 14) { if (this._ir(h, h.casa, h.velocidad)) { h.estado = 'casa'; return; } }
    if (h.tEstado <= 0 && !malo) { h.tEstado = 3; if (h.puesto) { if (Math.hypot(h.puesto.x - h.x, h.puesto.z - h.z) > 1) this._ir(h, h.puesto, h.velocidad); } else if (h.sitios.length > 1 || (h.papel === 'paseo' && h.sitios.length)) this._ir(h, this._elegir(h), h.velocidad); }
  }

  _posar(h, dt, d, pos, camara) {
    const n = h.n, r = h.raiz;
    r.position.set(h.x, h.y, h.z); r.rotation.y = h.yaw;
    if (h.lejos3d.length && camara) {
      const dc = Math.hypot(camara.position.x - h.x, camara.position.z - h.z), lejos = dc > (h.esLejos ? LEJOS - 2 : LEJOS);
      if (lejos !== h.esLejos) { h.esLejos = lejos; for (const m of h.cerca3d) m.visible = !lejos; for (const m of h.lejos3d) m.visible = lejos; }
    }
    if (this.escena && d < 30) this.escena.pisarHierba(h, r.position, { radio: 0.35 });
    if (!n.Cuerpo || d > 95) return;
    const anda = Math.min(1, h.vel / 0.7), corre = THREE.MathUtils.clamp((h.vel - 1.6) / 1.6, 0, 1);
    h.pose += (anda - h.pose) * suave(9, dt);
    h.fase += h.vel * dt / (zancada(h.falda) * h.alto * (1 + corre * 0.45)) * Math.PI * 2;
    const p = pasoAndando(h.fase, h.pose * (1 + corre * 0.45), h.falda), s = Math.sin(this.t * 1.5 + h.fase * (1 - h.pose)), qu = 1 - h.pose;
    n.Cuerpo.position.y = h.y0 - p.baja; n.Cuerpo.rotation.set(0.03 * h.pose + corre * 0.14, Math.sin(h.fase) * 0.05 * h.pose, Math.sin(this.t * 0.7 + h.fase) * 0.012 * qu); n.Cuerpo.scale.y = 1 + s * 0.005 * qu;
    if (n.MusloD) { n.MusloD.rotation.x = p.musloD - n.Cuerpo.rotation.x; n.MusloI.rotation.x = p.musloI - n.Cuerpo.rotation.x; n.PantorrillaD.rotation.x = p.rodillaD; n.PantorrillaI.rotation.x = p.rodillaI; }
    // cabeza: sigue al jugador de cerca
    const ang = Math.atan2(pos.x - h.x, pos.z - h.z), mira = d < 7 ? THREE.MathUtils.clamp(dif(ang, h.yaw), -1, 1) : Math.sin(this.t * 0.4 + h.velocidad * 40) * 0.4 * qu;
    h.giro += (mira - h.giro) * suave(4, dt); n.Cabeza.rotation.y = h.giro; n.Cabeza.rotation.x = s * 0.02;
    // saludo al llegar el jugador, y manos que acompañan lo que dice
    h.saludo = Math.max(0, h.saludo - dt);
    if (h.fiesta && h.saludo <= 0) h.saludo = 2.4 + this.azar() * 1.5;
    else if (d < 6 && !h.visto && h.papel !== 'guardia' && h.estado !== 'huye') { h.visto = true; h.saludo = 2.2; } else if (d > 20) h.visto = false;
    const alza = h.saludo > 0 ? THREE.MathUtils.smoothstep(Math.min(1, h.saludo * 2.2, (h.saludo > 2.2 ? 1 : (2.4 - h.saludo) * 3)), 0, 1) * (1 - corre) : 0;
    const charla = (h.hablando > 0 || (h.amigo && Math.sin(this.t * 0.5 + (h.id < h.amigo.id ? 0 : Math.PI)) > 0)) ? 1 : 0;
    if (charla && !h.hablaba && h.amigo && this.al.charla) this.al.charla(h);
    h.hablaba = charla;
    h.hablando = Math.max(0, (h.hablando || 0) - dt); h.habla += (charla * qu * (1 - alza) - h.habla) * suave(3, dt);
    const g = h.habla * (0.55 + 0.3 * Math.sin(this.t * 1.9 + h.velocidad * 30) + 0.15 * Math.sin(this.t * 4.3));
    n.BrazoI.rotation.set(p.brazoI - alza * 0.25 - g * 0.12, 0, alza * 0.95 - (1 - alza) * (0.13 + s * 0.01));
    n.AntebrazoI.rotation.set(-0.16 * (1 - alza) - g * 0.75 - h.pose * 0.18 - corre * 0.9, 0, alza * (1.45 + Math.sin(this.t * 9) * 0.28));
    if (h.martillo) h.martillo.visible = !!h.trabaja;
    if (h.lanza) { // la lanza, a plomo junto a la mano; en alerta la adelanta
      const al = h.al = lerp(h.al || 0, h.alerta ? 1 : 0, suave(5, dt));
      n.BrazoD.rotation.set(-0.35 - al * 0.35, 0, -0.32); n.AntebrazoD.rotation.set(-1.05 + al * 0.2, 0, 0);
      r.updateMatrixWorld(true); n.ManoD.getWorldPosition(V); r.worldToLocal(V);
      h.lanza.position.set(V.x + 0.01, 0.06 * h.pose + al * 0.55, V.z + 0.07 - al * 0.9); h.lanza.rotation.x = al * 0.75;
    } else if (h.martillo && h.trabaja && h.pose < 0.1) {
      const antes = h.tajo || 0, t = h.tajo = antes + dt / TAJO, u = t % 1, da = Math.floor(t) % 5 < 4, m = golpeMartillo(da ? u : 0);
      if (da && u >= 0.72 && (antes % 1 < 0.72 || Math.floor(antes) !== Math.floor(t)) && this.al.golpe) this.al.golpe(h);
      n.BrazoD.rotation.set(m.brazo, 0, 0.1); n.AntebrazoD.rotation.set(m.antebrazo, 0, 0);
      n.BrazoI.rotation.set(-0.5, 0, -0.02); n.AntebrazoI.rotation.set(-0.75, 0, 0); // con la otra mano sujeta la pieza
      n.Cuerpo.rotation.x += 0.1 - m.k * 0.06; n.Cabeza.rotation.set(0.3, 0, 0);
    } else { n.BrazoD.rotation.set(p.brazoD - g * 0.06, 0, -0.13 + s * 0.01); n.AntebrazoD.rotation.set(-0.18 - g * 0.35 - h.pose * 0.18 - corre * 0.9, 0, 0); }
    if ((h.susto = lerp(h.susto || 0, h.miedo ? 1 : 0, suave(6, dt))) > 0.01) { // encogido, con las manos en la cabeza
      const k = h.susto, tiembla = Math.sin(this.t * 31) * 0.02 * k;
      n.Cuerpo.rotation.x += 0.42 * k; if (n.MusloD) { n.MusloD.rotation.x -= 0.42 * k; n.MusloI.rotation.x -= 0.42 * k; }
      n.BrazoD.rotation.x = lerp(n.BrazoD.rotation.x, -2.3, k) + tiembla; n.BrazoI.rotation.x = lerp(n.BrazoI.rotation.x, -2.3, k) - tiembla; n.AntebrazoD.rotation.x = lerp(n.AntebrazoD.rotation.x, -1.5, k); n.AntebrazoI.rotation.x = lerp(n.AntebrazoI.rotation.x, -1.5, k); n.Cabeza.rotation.x = 0.35 * k;
    }
  }

  destruir() {
    while (this.lista.length) this.quitar(this.lista[0].id);
    this.scene.remove(this.grupo);
  }
}
