// Los jefes de los Sellos (datos y reglas en jefes.js). Aquí, lo común a todos y Raigón y Ondina: sus modelos, hechos por
// código, y lo que hacen. Gromak está en jefes-gromak.js, y Orvan (el de la Cripta), en jefes-velador.js.
// `G` es el GestorEnemigos (enemigos.js), que los trata como a un enemigo más: fijarlos, herirlos, barra y sombras. Lo que
// necesitan del mundo (el haz de los tótems, los cristales) está en `G.mundo`; lo que pasa se cuenta con `G.al.jefeSello`.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { JEFES, CORAZA, parte, distanciaATramo, componerCancion, responder } from './jefes.js';
import { crearGromak, iaGromak, morirGromak, despedirSecuaces } from './jefes-gromak.js';
import { crearVelador, iaVelador, morirVelador, golpeVelador } from './jefes-velador.js';

const { clamp, lerp } = THREE.MathUtils, V = (x, y, z) => new THREE.Vector3(x, y, z);
const de = s => ({ sello: s, vida: JEFES[s].vida, dano: JEFES[s].dano, vel: 0, aggro: 0, rango: 7 });
export const TIPOS_JEFES = {
  raigon: { ...de('bosque'), radio: 2.1, velPersigue: 3.5, crear: crearRaigon },
  ondina: { ...de('cascada'), radio: 1.9, velPersigue: 5.5, crear: crearOndina },
  gromak: { ...de('bastion'), radio: 1.1, velPersigue: 4.4, crear: crearGromak }, // enemigos.js les pone su modelo animado
  velador: { ...de('cripta'), radio: 0.9, velPersigue: 4.6, crear: crearVelador }
};
export const RECORTE_JEFES = { radio: 13, alto: 3, distancia: { movil: 190, equilibrado: 240, cinematografico: 300 } };

export const pasar = (e, s) => { e.estado = s; e.tEstado = 0; };
export const contar = (G, e, que, dato) => { if (G.al.jefeSello) G.al.jefeSello(e, que, dato); };
function azarDe(semilla) { let s = semilla; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

// ===================================================================================================================
// Raigón: raíces y ramas trenzadas alrededor de un corazón de savia
// ===================================================================================================================
let _corteza = null;
function matCorteza() {
  if (_corteza) return _corteza;
  const t = n => { const x = new THREE.TextureLoader().load('assets/texturas/pbr/bark_brown_02/' + n); x.wrapS = x.wrapT = THREE.RepeatWrapping; return x; };
  const map = t('diff.jpg'); map.colorSpace = THREE.SRGBColorSpace;
  return (_corteza = { map, normalMap: t('nor.jpg') });
}

// Una rama que se afina siguiendo unos puntos. Lo que mira arriba se tiñe de musgo.
function rama(puntos, r0, r1, { seg = 14, lados = 8, musgo = 0.6, azar, torcer = 0.12 } = {}) {
  const c = new THREE.CatmullRomCurve3(puntos), pos = [], nor = [], uv = [], col = [], idx = [], largo = c.getLength(), fase = azar() * 9;
  const F = c.computeFrenetFrames(seg, false), n = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, r = lerp(r0, r1, Math.pow(t, 0.8)); c.getPointAt(t, p);
    for (let j = 0; j <= lados; j++) {
      const a = j / lados * Math.PI * 2, b = 1 + torcer * Math.sin(a * 3 + fase + t * 7) + torcer * 0.6 * Math.sin(a * 5 - t * 11 + fase);
      n.copy(F.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a));
      pos.push(p.x + n.x * r * b, p.y + n.y * r * b, p.z + n.z * r * b); nor.push(n.x, n.y, n.z); uv.push(j / lados * Math.max(1, Math.round(r0 * 5)), t * largo * 0.55);
      const m = clamp((n.y - 0.25) * 1.5, 0, 1) * musgo * (0.6 + 0.4 * Math.sin(p.x * 3.1 + p.z * 2.3 + p.y * 1.7)), o = 0.82 + 0.18 * Math.sin(a * 3 + fase);
      col.push(lerp(1, 0.55, m) * o, lerp(1, 1.05, m) * o, lerp(1, 0.32, m) * o);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

function crearRaigon() {
  const az = azarDe(4711), q = k => (az() - 0.5) * k, g = new THREE.Group(), T = matCorteza();
  const madera = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.normalMap, color: new THREE.Color(2.1, 1.8, 1.45), roughness: 0.95, vertexColors: true, emissive: new THREE.Color('#000000'), emissiveMap: T.map });
  const savia = new THREE.MeshStandardMaterial({ color: '#d8ff9a', emissive: new THREE.Color('#7dff3a'), emissiveIntensity: 2.6, toneMapped: false });
  const hoja = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
  const junta = (l, m, padre) => { const o = new THREE.Mesh(mergeGeometries(l), m); l.forEach(x => x.dispose()); o.castShadow = o.receiveShadow = true; o.userData.esEscudo = o.userData.matPropio = true; padre.add(o); return o; };
  const R = (l, a, b, o) => rama(l.map(p => V(...p)), a, b, { azar: az, ...o });
  // hojas sueltas alrededor de unos puntos: dos triángulos doblados por el nervio
  const hojas = (centros, n, radio, tam) => {
    const pos = [], col = [], c = new THREE.Color(), M = new THREE.Matrix4(), E = new THREE.Euler(), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const o = centros[i % centros.length], s = tam * (0.7 + az() * 0.7), x = o[0] + q(radio * 2), y = o[1] + q(radio * 1.5), z = o[2] + q(radio * 2);
      M.makeRotationFromEuler(E.set(q(2.4), az() * 6.28, q(2.4))); c.setHSL(0.24 + q(0.09), 0.55, 0.2 + az() * 0.13);
      for (const [a, b, d] of [[0, 0, 0], [0.32, 0.16, 0.5], [0, 0, 1.1], [0, 0, 0], [0, 0, 1.1], [-0.32, 0.16, 0.5]]) { v.set(a * s, b * s, d * s).applyMatrix4(M); pos.push(x + v.x, y + v.y, z + v.z); col.push(c.r, c.g, c.b); }
    }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); f.computeVertexNormals();
    return f;
  };

  const cuerpo = new THREE.Group(); cuerpo.position.y = 2.1; g.add(cuerpo); // gira por la cadera
  // Torso: seis raíces trenzadas que se abren en el pecho y dejan ver la savia
  const tronco = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.52, l = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5, b = a + t * 1.1, r = 0.55 + Math.sin(t * Math.PI) * 0.62 + t * 0.34; l.push([Math.sin(b) * r * 1.18, -0.35 + t * 3.1, Math.cos(b) * r * 0.86 + t * 0.35]); }
    tronco.push(R(l, 0.5, 0.36, { lados: 9, seg: 16 }));
  }
  for (let i = 0; i < 9; i++) { const a = az() * 6.28, y = 0.2 + az() * 2.2; tronco.push(R([[Math.sin(a) * 1.35, y - 0.7, Math.cos(a) * 1.05], [Math.sin(a + 0.5) * 1.6, y, Math.cos(a + 0.5) * 1.3], [Math.sin(a + 1.1) * 1.35, y + 0.6, Math.cos(a + 1.1) * 1.15]], 0.16, 0.09, { seg: 8, lados: 6 })); }
  // hombros: tocones con musgo, y raíces que cuelgan
  for (const s of [-1, 1]) {
    tronco.push(R([[s * 0.5, 2.3, 0.1], [s * 1.35, 2.95, 0.1], [s * 2.05, 2.75, 0.15]], 0.72, 0.5, { lados: 10, musgo: 1, torcer: 0.18 }));
    for (let k = 0; k < 3; k++) tronco.push(R([[s * (1 + k * 0.4), 3.1, -0.1 + q(0.5)], [s * (1.2 + k * 0.5), 3.7 + az() * 0.4, -0.4 + q(0.6)], [s * (1.5 + k * 0.6), 4.2 + az() * 0.7, -0.6 + q(0.9)]], 0.17, 0.03, { seg: 9, lados: 6 }));
  }
  junta(tronco, madera, cuerpo);
  const nucleo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 2), savia); nucleo.position.set(0, 1.55, 0.42); nucleo.scale.set(1, 1.35, 0.8); nucleo.userData.esEscudo = nucleo.userData.matPropio = true; cuerpo.add(nucleo);

  // Cabeza: un tocón hueco con los ojos dentro, astas y barba de raicillas
  const cabeza = new THREE.Group(); cabeza.position.set(0, 3.05, 0.75); cuerpo.add(cabeza);
  const cab = [R([[0, -0.35, -0.35], [0, 0.2, -0.05], [0, 0.85, -0.05]], 0.62, 0.52, { lados: 12, seg: 8, torcer: 0.2 }), R([[-0.62, 0.42, 0.28], [0, 0.6, 0.62], [0.62, 0.42, 0.28]], 0.17, 0.17, { seg: 10 }), R([[0, 0.45, 0.5], [0, 0.1, 0.72], [0, -0.12, 0.6]], 0.16, 0.1, { seg: 6 })];
  for (let i = 0; i < 13; i++) { const x = (i / 12 - 0.5) * 0.95; cab.push(R([[x, -0.05, 0.42 - Math.abs(x) * 0.3], [x * 1.05 + q(0.1), -0.55, 0.62 + q(0.12)], [x * 0.7 + q(0.25), -1.05 - az() * 0.55, 0.5 + q(0.2)]], 0.07, 0.015, { seg: 6, lados: 5, musgo: 0.9 })); }
  const puntas = [];
  for (const s of [-1, 1]) {
    cab.push(R([[s * 0.3, 0.7, -0.1], [s * 0.95, 1.3, -0.15], [s * 1.25, 2.1, 0.05], [s * 1.7, 2.75, 0.1]], 0.2, 0.04, { seg: 14 }), R([[s * 0.95, 1.3, -0.15], [s * 1.7, 1.55, 0.2], [s * 2.2, 2.05, 0.25]], 0.12, 0.03, { seg: 9 }), R([[s * 1.15, 1.75, -0.05], [s * 0.75, 2.3, -0.3], [s * 0.7, 2.85, -0.35]], 0.1, 0.025, { seg: 9 }));
    puntas.push([s * 1.7, 2.7, 0.1], [s * 2.15, 2.0, 0.25], [s * 0.7, 2.75, -0.35], [s * 1.25, 2.1, 0]);
  }
  junta(cab, madera, cabeza); junta([hojas(puntas, 210, 0.42, 0.34)], hoja, cabeza);
  const ojos = []; for (const s of [-1, 1]) ojos.push(new THREE.SphereGeometry(0.115, 10, 8).scale(1.3, 0.75, 0.7).rotateZ(-s * 0.3).translate(s * 0.27, 0.28, 0.56));
  junta(ojos, savia, cabeza).castShadow = false;

  // Hojas y setas de los hombros y la espalda
  const manojo = []; for (const s of [-1, 1]) manojo.push([s * 1.3, 3.25, -0.1], [s * 1.9, 3.1, 0], [s * 1.9, 4.1, -0.6], [s * 1.4, 3.9, -0.4]);
  junta([hojas(manojo, 240, 0.42, 0.32)], hoja, cuerpo);
  const setas = []; for (let i = 0; i < 9; i++) { const a = Math.PI + q(1.7), y = 0.5 + az() * 2.1, s = 0.16 + az() * 0.15; setas.push(new THREE.SphereGeometry(s, 10, 6, 0, 6.283, 0, 1.5).scale(1, 0.5, 1).translate(Math.sin(a) * 1.72, y, Math.cos(a) * 1.35)); }
  junta(setas, new THREE.MeshStandardMaterial({ color: '#cfe9a0', emissive: new THREE.Color('#6fd83a'), emissiveIntensity: 0.55, roughness: 0.6 }), cuerpo);

  // Corteza: placas que saltan al quemarla el haz y vuelven a crecer
  const corteza = new THREE.Group(); cuerpo.add(corteza);
  const placas = [];
  for (let i = 0; i < 15; i++) {
    const a = i * 2.399, y = 0.25 + (i % 5) * 0.55, r = 1.55 - Math.abs(y - 1.4) * 0.16; if (Math.cos(a) > 0.86 && y > 0.8 && y < 2) continue;
    const p = rama([V(0, -0.62, 0.05), V(q(0.2), 0, 0.17), V(q(0.3), 0.66, 0)], 0.42, 0.24, { azar: az, seg: 6, lados: 7, torcer: 0.28, musgo: 0.8 }); p.scale(1, 1, 0.42);
    placas.push(p.rotateX(-0.1).rotateZ(q(0.5)).rotateY(a).translate(Math.sin(a) * r * 1.14, y, Math.cos(a) * r * 0.9 + 0.18));
  }
  junta(placas, madera, corteza);

  // Brazos: tres raíces trenzadas hasta casi el suelo, con garras
  const brazos = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Group(); b.position.set(s * 1.95, 2.7, 0.15); cuerpo.add(b); const l = [];
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.28, w = (t, r) => [Math.sin(a + t * 4) * r + s * t * 0.55, -t * 3.9, Math.cos(a + t * 4) * r + Math.sin(t * 3.1) * 0.35]; l.push(R([w(0, 0.18), w(0.25, 0.26), w(0.5, 0.2), w(0.75, 0.27), w(1, 0.2)], 0.3, 0.24, { seg: 18 })); }
    for (let k = 0; k < 5; k++) { const a = -1.1 + k * 0.55, x = s * 0.55 + Math.sin(a) * 0.3; l.push(R([[x, -3.75, 0.15], [x + Math.sin(a) * 0.45, -4.15, 0.45], [x + Math.sin(a) * 0.35, -4.75, 0.62 + q(0.2)]], 0.17, 0.02, { seg: 8, lados: 6, musgo: 0.2 })); }
    junta(l, madera, b); brazos.push(b);
  }
  // Piernas: haces de raíces que se abren en el suelo
  const piernas = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.72, 2.15, 0); g.add(p); const l = [];
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.4; l.push(R([[Math.sin(a) * 0.2, 0.3, Math.cos(a) * 0.2], [Math.sin(a) * 0.32 + s * 0.12, -0.9, Math.cos(a) * 0.32], [Math.sin(a) * 0.42 + s * 0.12, -1.75, Math.cos(a) * 0.42], [Math.sin(a) * 1.05 + s * 0.12, -2.12, Math.cos(a) * 1.1]], 0.32, 0.07, { seg: 13 })); }
    junta(l, madera, p); piernas.push(p);
  }
  g.userData = { jefe: true, altura: 6.2, cuerpo, cabeza, corteza, brazos, piernasR: piernas, nucleo, savia, madera, pose: null, placas: 1 };
  return g;
}

// Posturas: inclinación y giro del cuerpo, brazo izquierdo y derecho (x hacia delante si es negativo, z hacia fuera), altura
const POSE = {
  quieto: [0.08, 0, -0.1, 0.1, -0.1, 0.1, 0], dormido: [0.62, 0, -0.75, 0.05, -0.75, 0.05, -1.15], ruge: [-0.28, 0, -0.5, 1.0, -0.5, 1.0, 0.1],
  zarpa: [0.02, -0.75, -0.35, 0.2, -1.5, 1.0, 0], zarpazo: [0.35, 0.95, -0.2, 0.3, -1.45, -0.35, -0.15],
  alza: [-0.22, 0, -2.7, 0.25, -2.7, 0.25, 0.15], golpea: [0.72, 0, -1.25, 0.12, -1.25, 0.12, -0.55],
  lanza: [-0.18, -0.3, -0.3, 0.3, -2.4, 0.35, 0], lanzado: [0.3, 0.3, -0.2, 0.2, -1.0, 0.1, -0.1], quemado: [0.5, 0, -0.55, 0.55, -0.35, 0.75, -0.85]
};
function animarRaigon(G, e, dt, postura, vel, rapido = 7) {
  const u = e.modelo.userData, obj = POSE[postura], p = u.pose || (u.pose = obj.slice()), k = 1 - Math.exp(-rapido * dt), r = Math.sin(e.t * 1.5) * 0.03;
  for (let i = 0; i < 7; i++) p[i] += (obj[i] - p[i]) * k;
  e._paso = (e._paso || 0) + vel * dt * 0.95; const s = Math.sin(e._paso) * clamp(vel * 0.16, 0, 0.5);
  u.cuerpo.rotation.set(p[0] + r, p[1] + s * 0.25, s * 0.1); u.cuerpo.position.y = 2.1 + p[6] + Math.abs(Math.cos(e._paso)) * clamp(vel * 0.03, 0, 0.1);
  u.brazos[0].rotation.set(p[2] + s * 0.6 + r, 0, p[3] * -1); u.brazos[1].rotation.set(p[4] - s * 0.6 + r, 0, p[5]);
  u.piernasR[0].rotation.x = s; u.piernasR[1].rotation.x = -s; u.cabeza.rotation.set(-p[0] * 0.6, Math.sin(e.t * 0.7) * 0.12, 0);
  for (const q of u.piernasR) q.position.y = 2.15 + p[6] * 0.45;
  // la corteza salta de golpe y vuelve poco a poco
  const herido = e.estado === 'quemado'; u.placas = herido ? Math.max(0, u.placas - dt * 6) : Math.min(1, u.placas + dt * 0.8);
  u.corteza.visible = u.placas > 0.02; u.corteza.scale.setScalar(0.72 + 0.28 * u.placas);
  const brillo = e.flash > 0 ? 9 : herido ? 5 + Math.sin(e.t * 14) * 1.2 : e.estado === 'dormido' ? 0.7 : 2.4 + Math.sin(e.t * 2.4) * 0.5;
  u.savia.emissiveIntensity += (brillo - u.savia.emissiveIntensity) * Math.min(1, dt * 14); u.savia.emissive.set(herido ? '#ffb03a' : '#7dff3a');
  u.madera.emissive.set(herido ? '#ff5a14' : e.flash > 0 ? '#8fb85a' : '#000000'); u.madera.emissiveIntensity = herido ? (e.flash > 0 ? 6 : 1.7 + Math.sin(e.t * 9) * 0.5) : 2;
}

const RUINA = { x: -182, z: 18, r: 8.2 }, ARBOLEDA = 33; // el santuario, que rodea, y hasta dónde llega
function moverRaigon(G, e, dt, x, z, vel) {
  const dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, vel * dt); let nx = e.pos.x + dx / d * s, nz = e.pos.z + dz / d * s;
  const fuera = (cx, cz, r) => { const a = nx - cx, b = nz - cz, l = Math.hypot(a, b) || 1; if (l >= r) return; nx = cx + a / l * r; nz = cz + b / l * r; const lado = Math.sign(a * dz - b * dx) || 1; nx += b / l * lado * -s; nz -= a / l * lado * -s; }; // lo bordea
  fuera(RUINA.x, RUINA.z, RUINA.r); if (G.mundo) for (const t of G.mundo.nodosTotem.slice(0, 3)) fuera(t.x, t.z, 3.4);
  const cx = nx - RUINA.x, cz = nz - RUINA.z, c = Math.hypot(cx, cz); if (c > ARBOLEDA) { nx = RUINA.x + cx / c * ARBOLEDA; nz = RUINA.z + cz / c * ARBOLEDA; }
  const v = Math.hypot(nx - e.pos.x, nz - e.pos.z) / Math.max(dt, 1e-4); e.pos.x = nx; e.pos.z = nz; G._girarHacia(e, Math.atan2(dx, dz), dt, 4); return Math.min(v, vel);
}

function iaRaigon(G, e, dt, jugador, dist, dx, dz) {
  const jp = jugador.pos, cara = Math.atan2(dx, dz), J = JEFES.bosque, n = parte(e.vida / e.vidaMax), prisa = [1, 0.86, 0.74][n - 1];
  const lejos = Math.hypot(jp.x - e.home.x, jp.z - e.home.z); let postura = 'quieto', vel = 0, rapido = 6;
  if (e.estado === 'patrulla') pasar(e, 'dormido');
  if (lejos > J.sale && e.estado !== 'dormido' && e.estado !== 'nace') { dormir(G, e); }
  switch (e.estado) {
    case 'nace': postura = e.tEstado < 1.6 ? 'dormido' : 'ruge'; rapido = 3; if (e.tEstado > 4.5) pasar(e, 'dormido'); break;
    case 'dormido': postura = 'dormido'; rapido = 3; if ((lejos < J.entra || e.vida < e.vidaMax) && G.activo !== false) despertar(G, e); break;
    case 'despierta': postura = 'ruge'; G._girarHacia(e, cara, dt, 4); if (e.tEstado > 1.7) { pasar(e, 'persigue'); e.espera = 0.4; } break;
    case 'persigue': {
      if (dist > 5.4) vel = moverRaigon(G, e, dt, jp.x, jp.z, e.def.velPersigue * (n === 3 ? 1.25 : 1)); else G._girarHacia(e, cara, dt, 4);
      if (e.tEstado < (e.espera || 0.8)) break;
      e.turno = (e.turno || 0) + 1; e.yaw = cara;
      if (e.turno % 4 === 0) prepararRaigon(G, e, 'semillas', 1.0 * prisa);
      else if (dist < 7) prepararRaigon(G, e, 'zarpa', 1.0 * prisa);
      else if (e.tEstado > (e.espera || 0.8) + 1.3 || dist < 22) prepararRaigon(G, e, 'raices', 1.25 * prisa, n);
      else e.turno--;
      break;
    }
    case 'prepara': {
      const a = e.ataqueActual; postura = { zarpa: 'zarpa', raices: 'alza', semillas: 'lanza' }[a.tipo]; rapido = 5;
      if (e.tEstado < a.dur) break;
      G._cancelarTelegrafo(e); e.golpeAhora = a.tipo; pasar(e, 'ataca');
      if (a.tipo === 'zarpa') { G._golpeZona(e, jugador, e.pos.x, e.pos.z, 7, 1.15, e.def.dano, 'barrido'); G.vfx.onda(e.pos.x + Math.sin(e.yaw) * 3, e.pos.z + Math.cos(e.yaw) * 3, { radio: 4.5, dur: 0.35, color: '#c8e88a' }); }
      else if (a.tipo === 'raices') { for (const y of a.rumbos) G.pinchos.brotar(e, e.pos.x + Math.sin(y) * 2, e.pos.z + Math.cos(y) * 2, y, 19); G.vfx.onda(e.pos.x, e.pos.z, { radio: 5, dur: 0.4, color: '#c8a070' }); if (G.al.golpeJefe) G.al.golpeJefe('sismo'); }
      else for (let i = 0; i < 2 + n; i++) { const r = i ? 2.5 + Math.random() * 5 : 0, b = Math.random() * 6.28; G.zarzas.lanzar(e, e.pos.x, e.pos.y + 6, e.pos.z, jp.x + Math.sin(b) * r, jp.z + Math.cos(b) * r, 1 + i * 0.12); }
      if (G.audio) (a.tipo === 'semillas' ? G.audio.flecha : G.audio.onda).call(G.audio);
      break;
    }
    case 'ataca':
      postura = { zarpa: 'zarpazo', raices: 'golpea', semillas: 'lanzado' }[e.golpeAhora]; rapido = 13;
      if (e.tEstado > 0.75) { pasar(e, 'persigue'); e.espera = (e.golpeAhora === 'raices' ? 1.5 : 1) * prisa; } break;
    case 'quemado':
      postura = 'quemado'; rapido = 5; if (Math.random() < dt * 30) G.vfx.emitir(e.pos.x, e.pos.y + 1 + Math.random() * 4, e.pos.z, { color: Math.random() < 0.6 ? '#ff9a3a' : '#5a4a3a', vel: 1, subida: 2, vida: 1, tam: 0.35, dispersion: 2.6, dispY: 0.4 });
      if (e.tEstado > CORAZA.quemado) { despertar(G, e, true); contar(G, e, 'crece'); } break;
  }
  // El haz de los tótems le quema la corteza en cuanto lo pisa
  if (['persigue', 'prepara', 'ataca'].includes(e.estado) && G.mundo && G.mundo.hazListo() && G.mundo.tramosHaz().some(t => distanciaATramo(e.pos.x, e.pos.z, t) < 1.7)) {
    G._cancelarTelegrafo(e); pasar(e, 'quemado'); G.mundo.gastarHaz(CORAZA.haz + CORAZA.quemado);
    G.vfx.emitir(e.pos.x, e.pos.y + 3, e.pos.z, { n: 90, color: '#ffb04a', vel: 9, vida: 1.1, tam: 0.5, gravedad: 6, dispersion: 3 }); G.vfx.emitir(e.pos.x, e.pos.y + 3, e.pos.z, { n: 50, color: '#6a4a30', vel: 8, vida: 1.2, tam: 0.45, gravedad: 11, dispersion: 3 });
    G.vfx.onda(e.pos.x, e.pos.z, { radio: 8, dur: 0.6, color: '#ffd06a' }); contar(G, e, 'herido');
  }
  G._posar(e, dt, 0); e._vel = vel;
  if (dist < 150 || G.foco) animarRaigon(G, e, dt, postura, vel, rapido);
  if (e.estado === 'nace' || e.tEmerge > 0) emerger(G, e, dt, 8.5, '#8a6a44');
}
function prepararRaigon(G, e, tipo, dur, n = 1) {
  pasar(e, 'prepara'); const a = e.ataqueActual = { tipo, dur }; if (G.audio) G.audio.carga();
  if (tipo === 'zarpa') e.telegrafo = G.vfx.telegrafo(e.pos.x, e.pos.z, { radio: 6.8, arco: 2.2, yaw: e.yaw, dur, color: '#ff9a2e' });
  if (tipo === 'raices') { a.rumbos = (n === 1 ? [0] : n === 2 ? [-0.3, 0.3] : [-0.42, 0, 0.42]).map(k => e.yaw + k); for (const y of a.rumbos) G.pinchos.avisar(e.pos.x + Math.sin(y) * 2, e.pos.z + Math.cos(y) * 2, y, 19, dur); }
}

// ===================================================================================================================
// Ondina: una sierpe de agua. El cuerpo es un tubo que se rehace en cada fotograma sobre una curva
// ===================================================================================================================
const SEG = 74, LADOS = 12;
function crearOndina() {
  const g = new THREE.Group(), U = { uT: { value: 0 }, uCuaja: { value: 0 }, uFlash: { value: 0 } };
  const agua = (extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: '#2b8fa6', roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.9, ...extra });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLoc; uniform float uT, uCuaja, uFlash;
float ondinaOnda(vec3 p) { return sin(p.x * 3.1 + sin(p.y * 2.3 - uT * 2.4) * 1.4 + p.z * 2.0) * sin(p.y * 2.9 - uT * 3.6 + sin(p.z * 2.7 + uT) * 1.3); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 cara = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
float rizo = ondinaOnda(vLoc * 1.6), rizo2 = ondinaOnda(vLoc.zxy * 2.7 + 4.0);
normal = normalize(mix(normal + vec3(rizo, rizo2, 0.0) * 0.22, dot(cara, normal) < 0.0 ? -cara : cara, uCuaja * 0.85));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float borde = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.6), vena = pow(clamp(1.0 - abs(rizo + rizo2) * 1.4, 0.0, 1.0), 5.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.62, 0.78), uCuaja * 0.85);
diffuseColor.a = mix(diffuseColor.a * (0.72 + borde * 0.28), 1.0, uCuaja);
totalEmissiveRadiance += vec3(0.30, 0.85, 1.0) * (borde * mix(0.75, 0.3, uCuaja) + vena * 0.22 * (1.0 - uCuaja)) + vec3(0.25, 0.6, 0.85) * uCuaja * (0.05 + 0.3 * vena) + vec3(0.8, 0.95, 1.0) * uFlash;`);
    };
    return m;
  };
  const piel = agua(), aleta = agua({ side: THREE.DoubleSide, opacity: 0.62, color: '#5fd0dc' });
  const malla = (geo, m, padre) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.userData.esEscudo = o.userData.matPropio = true; padre.add(o); return o; };
  // cuerpo y cresta: solo los índices; los puntos los pone enroscar()
  const tubo = new THREE.BufferGeometry(), cresta = new THREE.BufferGeometry(), idx = [], idc = [];
  tubo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * (LADOS + 1) * 3), 3)); tubo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((SEG + 1) * (LADOS + 1) * 3), 3));
  for (let i = 0; i < SEG; i++) for (let j = 0; j < LADOS; j++) { const a = i * (LADOS + 1) + j, b = a + LADOS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  tubo.setIndex(idx);
  cresta.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3)); cresta.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3));
  for (let i = 0; i < SEG; i++) idc.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  cresta.setIndex(idc);
  const cuerpo = malla(tubo, piel, g), lomo = malla(cresta, aleta, g); cuerpo.frustumCulled = lomo.frustumCulled = false; lomo.castShadow = false;

  // Cabeza: secciones elípticas de la nuca al hocico
  const secciones = (l, n = 16) => {
    const pos = [], ix = [];
    for (const [z, y, w, h] of l) for (let j = 0; j <= n; j++) { const a = j / n * 6.2832, c = Math.cos(a), s = Math.sin(a); pos.push(Math.sign(c) * Math.pow(Math.abs(c), 0.85) * w, y + Math.sign(s) * Math.pow(Math.abs(s), 0.8) * h, z); }
    for (let i = 0; i < l.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setIndex(ix); f.computeVertexNormals(); return f;
  };
  const cabeza = new THREE.Group(), cara = new THREE.Group(); g.add(cabeza); cabeza.add(cara); cara.rotation.order = 'YXZ';
  malla(secciones([[-0.75, 0, 0.5, 0.5], [-0.35, 0.08, 0.68, 0.6], [0.05, 0.14, 0.72, 0.56], [0.45, 0.14, 0.58, 0.44], [0.9, 0.06, 0.42, 0.3], [1.4, 0.02, 0.33, 0.22], [1.75, 0, 0.27, 0.17], [1.95, -0.04, 0.12, 0.08], [1.97, -0.05, 0.001, 0.001]]), piel, cara);
  const mandibula = new THREE.Group(); mandibula.position.set(0, -0.2, 0.1); cara.add(mandibula);
  malla(secciones([[-0.2, -0.05, 0.45, 0.2], [0.3, -0.12, 0.44, 0.17], [0.9, -0.12, 0.33, 0.12], [1.45, -0.1, 0.25, 0.09], [1.62, -0.08, 0.1, 0.05], [1.64, -0.08, 0.001, 0.001]]), piel, mandibula);
  const cristal = new THREE.MeshStandardMaterial({ color: '#c8f4ff', emissive: new THREE.Color('#3fc4ff'), emissiveIntensity: 1.3, roughness: 0.12, metalness: 0.1, flatShading: true });
  const cuernos = [];
  for (const s of [-1, 1]) for (const [x, y, z, l, r, ax, az] of [[0.36, 0.5, -0.2, 1.5, 0.15, -1.12, 0.3], [0.58, 0.28, -0.3, 1.0, 0.11, -1.3, 0.75], [0.2, 0.62, 0.1, 0.62, 0.09, -0.85, 0.12]]) cuernos.push(new THREE.ConeGeometry(r, l, 5).translate(0, l / 2, 0).rotateX(ax).rotateZ(-s * az).translate(s * x, y, z));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) cuernos.push(new THREE.ConeGeometry(0.035, 0.19, 5).rotateX(Math.PI).translate(s * (0.36 - i * 0.022), -0.24 + i * 0.012, 0.75 + i * 0.2)); // colmillos
  malla(mergeGeometries(cuernos), cristal, cara);
  const ojos = []; for (const s of [-1, 1]) ojos.push(new THREE.SphereGeometry(0.12, 10, 8).scale(0.55, 0.75, 1.35).rotateY(s * 0.3).translate(s * 0.585, 0.3, 0.42));
  const luzOjos = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color('#d6fbff'), emissiveIntensity: 3, toneMapped: false }); malla(mergeGeometries(ojos), luzOjos, cara).castShadow = false;
  // Velos a los lados de la cabeza: abanicos de púas unidas por agua
  const velos = [];
  for (const s of [-1, 1]) {
    const v = new THREE.Group(); v.position.set(s * 0.6, 0.02, -0.25); cara.add(v); const p = [], ix = [], N = 7;
    for (let i = 0; i < N; i++) { const a = -0.75 + i * 0.27, l = 1.15 + Math.sin(i / (N - 1) * Math.PI) * 0.65, m = i < N - 1; p.push(0, 0, 0, s * Math.cos(a) * l * 0.62, Math.sin(a) * l, -Math.cos(a) * l * 0.75); if (m) { const b = a + 0.135, k = l * 0.74; p.push(0, 0, 0, s * Math.cos(b) * k * 0.62, Math.sin(b) * k, -Math.cos(b) * k * 0.75); } }
    for (let i = 0; i < p.length / 6 - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 3);
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setIndex(ix); f.computeVertexNormals(); malla(f, aleta, v).castShadow = false; velos.push(v);
  }
  g.userData = { jefe: true, altura: 5.6, U, tubo, cresta, cabeza, cara, mandibula, velos, cristal, luzOjos, alto: -3, avance: 0, boca: 0, cuaja: 0 };
  enroscar(g.userData, 0, 1, 0); return g;
}

const RADIOS = [0.5, 0.56, 0.62, 0.72, 0.86, 0.98, 1, 0.98, 0.92, 0.84, 0.74, 0.62, 0.5, 0.36, 0.2, 0.03];
const GIRO = Array.from({ length: LADOS + 1 }, (_, j) => [Math.cos(j / LADOS * Math.PI * 2), Math.sin(j / LADOS * Math.PI * 2)]);
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _n = new THREE.Vector3(), _s = new THREE.Vector3();
// Rehace cuerpo y cresta: el cuello se alza del agua hasta `alto` metros y el lomo asoma dos veces por detrás
function enroscar(u, t, vivo, vel) {
  const H = u.alto, A = u.avance, w = (k, f) => Math.sin(t * 1.9 - k * 0.9 + f) * vivo, L = u.linea || (u.linea = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, () => new THREE.Vector3()), false, 'catmullrom', 0.5)), P = L.points;
  const m = H > 2.6 ? 1 : 0.55; // tendida, la curva del cuello es más baja
  const pon = (i, x, y, z) => P[i].set(x, y, z);
  pon(0, w(0, 0) * 0.35, H, A); pon(1, w(0.4, 0) * 0.3, H - 0.12 * m, A - 0.75); pon(2, w(1, 0) * 0.34, H * 0.8 + 0.1, A - 1.75); pon(3, w(2, 0) * 0.4, H * 0.46, A * 0.5 - 2.1); pon(4, w(3, 0) * 0.35, Math.min(H * 0.12, 0.5), -2.5);
  pon(5, w(4, 0) * 0.3, -1.5, -3.6); pon(6, w(5, 0) * 0.8, -1.4, -5); pon(7, w(6, 0) * 1.1, 0.75 * m + w(5, 1) * 0.25 + Math.min(0, H) * 0.9, -6.6); pon(8, w(7, 0) * 1.3, -1.5, -8.2); pon(9, w(8, 0) * 1.5, -1.3, -9.3);
  pon(10, w(9, 0) * 1.6, 0.4 * m + w(8, 1) * 0.25 + Math.min(0, H) * 0.9, -10.6); pon(11, w(10, 0) * 1.7, -1.1, -12); pon(12, w(11, 0) * 1.9, 0.6 * m + w(9, 2) * 0.5 + Math.min(0, H) * 0.9, -13.4);
  // puntos de la curva; la tangente sale de los vecinos (más barato que pedírsela a la curva)
  const Q = u.puntos || (u.puntos = Array.from({ length: SEG + 1 }, () => new THREE.Vector3())); for (let i = 0; i <= SEG; i++) L.getPoint(i / SEG, Q[i]);
  const tp = u.tubo.attributes.position, tn = u.tubo.attributes.normal, cr = u.cresta.attributes.position, cv = u.cresta.attributes.normal, pos = tp.array, nor = tn.array, cp = cr.array, cn = cv.array;
  for (let i = 0, q = 0; i <= SEG; i++) {
    const k = i / SEG, p = Q[i]; _t.subVectors(Q[Math.min(SEG, i + 1)], Q[Math.max(0, i - 1)]).normalize();
    _s.set(1, 0, 0).addScaledVector(_t, -_t.x).normalize(); _n.crossVectors(_s, _t).normalize(); // _n: hacia el lomo
    const f = k * (RADIOS.length - 1), a = Math.floor(f), r = lerp(RADIOS[a], RADIOS[Math.min(RADIOS.length - 1, a + 1)], f - a) * (1 + 0.05 * Math.sin(k * 40 - t * 5) * vivo);
    for (let j = 0; j <= LADOS; j++, q += 3) {
      const c = GIRO[j][0], s = GIRO[j][1], x = _s.x * c + _n.x * s, y = _s.y * c + _n.y * s, z = _s.z * c + _n.z * s;
      pos[q] = p.x + x * r * 0.9; pos[q + 1] = p.y + y * r; pos[q + 2] = p.z + z * r; nor[q] = x; nor[q + 1] = y; nor[q + 2] = z;
    }
    const alto = r + (0.28 + 0.34 * Math.abs(Math.sin(i * 1.05))) * Math.sin(Math.min(1, k * 1.04) * Math.PI) * 1.35, o = Math.sin(t * 2.6 - i * 0.35) * 0.12 * vivo, w6 = i * 6;
    cp[w6] = p.x + _n.x * r * 0.9; cp[w6 + 1] = p.y + _n.y * r * 0.9; cp[w6 + 2] = p.z + _n.z * r * 0.9; cp[w6 + 3] = p.x + _n.x * alto + o; cp[w6 + 4] = p.y + _n.y * alto; cp[w6 + 5] = p.z + _n.z * alto - 0.2;
    cn[w6] = cn[w6 + 3] = _s.x; cn[w6 + 1] = cn[w6 + 4] = _s.y; cn[w6 + 2] = cn[w6 + 5] = _s.z;
  }
  tp.needsUpdate = tn.needsUpdate = cr.needsUpdate = cv.needsUpdate = true;
  u.cabeza.position.copy(P[0]); u.cabeza.position.z += 0.35;
}
// alto y avance de la cabeza, boca (0–1) y cuánto mira abajo, según lo que hace
const GESTO = { oculta: [-3.4, 0, 0, 0], asoma: [4.6, 0, 0.1, 0.12], canta: [6.1, -0.6, 0.85, -0.5], coge: [5.4, -1.5, 0.3, -0.1], suelta: [3.2, 1.6, 1, 0.45], ruge: [5.6, 0.4, 1, -0.25], cuaja: [1.3, 1.0, 0.25, 0.12] };
function animarOndina(G, e, dt, gesto, vel, rapido = 4) {
  const u = e.modelo.userData, o = GESTO[gesto], k = 1 - Math.exp(-rapido * dt), quieta = gesto === 'cuaja';
  u.alto += (o[0] + (quieta || gesto === 'oculta' ? 0 : Math.sin(e.t * 1.3) * 0.22) - u.alto) * k; u.avance += (o[1] - u.avance) * k; u.boca += (o[2] * (gesto === 'canta' ? 0.75 + 0.25 * Math.sin(e.t * 9) : 1) - u.boca) * Math.min(1, dt * 9); u.mira = (u.mira || 0) + (o[3] - (u.mira || 0)) * k;
  u.cuaja += ((quieta ? 1 : 0) - u.cuaja) * (1 - Math.exp(-(quieta ? 9 : 2.6) * dt)); e._ola = (e._ola || 0) + dt * (1 - u.cuaja) * (1 + vel * 0.25);
  u.U.uT.value = e._ola; u.U.uCuaja.value = u.cuaja; u.U.uFlash.value = Math.max(0, e.flash > 0 ? 0.6 : u.U.uFlash.value - dt * 5);
  enroscar(u, e._ola, 1 - u.cuaja * 0.9, vel);
  u.cara.rotation.set(u.mira, 0, quieta ? 0.22 * u.cuaja : Math.sin(e._ola * 1.3) * 0.08); u.mandibula.rotation.x = u.boca * 0.55;
  u.velos.forEach((v, i) => { v.rotation.y = (i ? -1 : 1) * (0.25 - u.boca * 0.5 + Math.sin(e._ola * 2.2) * 0.1); });
  u.altura = Math.max(1.6, u.alto * 1.35); u.cristal.emissiveIntensity = gesto === 'canta' ? 3 + Math.sin(e.t * 10) : 1.3; u.luzOjos.emissiveIntensity = quieta ? 0.5 : 3;
}

const LAGO = { x: 163, z: -43, r: 17.5 };
function iaOndina(G, e, dt, jugador, dist, dx, dz) {
  const jp = jugador.pos, cara = Math.atan2(dx, dz), J = JEFES.cascada, n = parte(e.vida / e.vidaMax), prisa = [1, 0.88, 0.78][n - 1], M = G.mundo;
  const lejos = Math.hypot(jp.x - LAGO.x, jp.z - LAGO.z); let gesto = 'asoma', vel = 0, rapido = 4;
  if (e.estado === 'patrulla') pasar(e, 'dormido');
  if (lejos > J.sale && e.estado !== 'dormido' && e.estado !== 'nace') dormir(G, e);
  // la canción sigue sonando mientras ataca: hay que responder antes de que se apague
  if (e.cancion && !e.cancion.canta && (e.cancion.tiempo -= dt) <= 0) { olvidar(G, e); contar(G, e, 'tarde'); e.enfado = true; }
  switch (e.estado) {
    case 'nace': gesto = e.tEstado < 0.7 ? 'oculta' : 'ruge'; rapido = 1.7; if (e.tEstado > 4.6) pasar(e, 'dormido'); break;
    case 'dormido': gesto = 'oculta'; rapido = 2; if ((lejos < J.entra || e.vida < e.vidaMax) && G.activo !== false) despertar(G, e); break;
    case 'despierta': gesto = 'ruge'; rapido = 2.4; G._girarHacia(e, cara, dt, 4); if (e.tEstado > 1.9) { pasar(e, 'persigue'); e.espera = 0.5; e.turno = 0; } break;
    case 'persigue': {
      // nada por el lago hasta quedar a unos metros
      const s = clamp((dist - 9) / 1, -8, 40), ox = e.pos.x + Math.sin(cara) * s, oz = e.pos.z + Math.cos(cara) * s, ax = ox - LAGO.x, az = oz - LAGO.z, l = Math.hypot(ax, az), k = l > LAGO.r ? LAGO.r / l : 1, tx = LAGO.x + ax * k - e.pos.x, tz = LAGO.z + az * k - e.pos.z, d = Math.hypot(tx, tz);
      if (d > 0.6) { vel = Math.min(e.def.velPersigue, d / dt); e.pos.x += tx / d * vel * dt; e.pos.z += tz / d * vel * dt; if (Math.random() < dt * 8) salpica(G, e.pos.x, e.pos.z, 0.8); }
      G._girarHacia(e, cara, dt, 5);
      if (e.tEstado < e.espera) break;
      if (e.enfado) { e.enfado = false; prepararOndina(G, e, 'ola', 1.1, jp, n); break; }
      e.turno++;
      if (!e.cancion && e.turno >= 3) { e.turno = 0; pasar(e, 'canta'); e.cancion = componerCancion(n); e.cancion.canta = true; e.nota = -1; contar(G, e, 'canta', n); break; }
      prepararOndina(G, e, dist < 7.5 ? 'coletazo' : ['chorros', 'agujas', 'ola'][(e.vuelta = (e.vuelta || 0) + 1) % (n === 1 ? 2 : 3)], 1.05 * prisa, jp, n);
      break;
    }
    case 'canta': { // enseña las notas: el cristal se enciende y un hilo de luz lo une con ella
      gesto = 'canta'; G._girarHacia(e, cara, dt, 2); const c = e.cancion, k = Math.floor((e.tEstado - 0.7) / 0.95);
      if (k !== e.nota && k >= 0) { e.nota = k; if (k < c.notas.length) { if (M) M.cantar(c.notas[k], cabezaDe(e), c.notas.length === 1 ? 99 : 0.8); } else { c.canta = false; pasar(e, 'persigue'); e.espera = 1.6; contar(G, e, 'responde', c.notas.length); } }
      break;
    }
    case 'prepara': {
      const a = e.ataqueActual; gesto = 'coge'; rapido = 5; if (a.tipo === 'ola') gesto = 'ruge'; else if (a.tipo !== 'chorros') G._girarHacia(e, a.tipo === 'coletazo' ? e.yaw : cara, dt, 4);
      if (e.tEstado < a.dur) break;
      G._cancelarTelegrafo(e); e.golpeAhora = a.tipo; pasar(e, 'ataca');
      if (a.tipo === 'coletazo') { G._golpeZona(e, jugador, e.pos.x, e.pos.z, 7.6, 1.2, e.def.dano * 1.2, 'barrido'); for (let i = -2; i <= 2; i++) salpica(G, e.pos.x + Math.sin(e.yaw + i * 0.5) * 5, e.pos.z + Math.cos(e.yaw + i * 0.5) * 5, 1.6); }
      else if (a.tipo === 'ola') G.ondas.push({ e, x: e.pos.x, z: e.pos.z, fx: G.vfx.onda(e.pos.x, e.pos.z, { radio: 26, dur: 1.9, color: '#5fd0ff' }), dano: false, fuerza: e.def.dano, tipo: 'ola' });
      else if (a.tipo === 'agujas') { const m = n === 3 ? 2 : 1; for (let i = -m; i <= m; i++) G._lanzarOrbe(e, { x: e.pos.x + Math.sin(cara + i * 0.22) * dist, y: jp.y, z: e.pos.z + Math.cos(cara + i * 0.22) * dist }, 14); }
      if (G.audio) (a.tipo === 'agujas' ? G.audio.lanza : G.audio.onda).call(G.audio);
      break;
    }
    case 'ataca': gesto = 'suelta'; rapido = 10; if (e.golpeAhora === 'ola') gesto = 'canta'; if (e.tEstado > 0.7) { pasar(e, 'persigue'); e.espera = (e.cancion ? 1.9 : 1.1) * prisa; } break;
    case 'cuajada': gesto = 'cuaja'; rapido = 9; if (Math.random() < dt * 10) G.vfx.emitir(e.pos.x, e.pos.y + 1, e.pos.z, { color: '#dff8ff', vel: 0.6, subida: 0.7, vida: 1, tam: 0.18, dispersion: 3, dispY: 0.4 });
      if (e.tEstado > CORAZA.cuajada) { despertar(G, e, true); contar(G, e, 'crece'); } break;
  }
  e.yaw = Math.atan2(Math.sin(e.yaw), Math.cos(e.yaw));
  G._posar(e, dt, 0); const agua = G.E.aguaEn(G.esc, e.pos.x, e.pos.z); if (agua > e.pos.y) e.pos.y = e.modelo.position.y = agua; e._vel = vel;
  if (M) M.seguirHilos(cabezaDe(e));
  if (dist < 150 || G.foco) animarOndina(G, e, dt, gesto, vel, rapido);
  e.modelo.visible = e.modelo.userData.alto > -3.1 || e.estado !== 'dormido';
  if (e.estado === 'nace' && e.tEstado > 0.5 && e.tEstado < 2.4 && Math.random() < dt * 30) salpica(G, e.pos.x + (Math.random() - 0.5) * 5, e.pos.z + (Math.random() - 0.5) * 5, 1.4);
  if (e.modelo.userData.alto > 1 && e.estado !== 'cuajada' && Math.random() < dt * 14) G.vfx.emitir(e.pos.x, e.pos.y + e.modelo.userData.alto * Math.random(), e.pos.z, { color: '#aee8f5', vel: 0.5, vida: 0.8, tam: 0.14, gravedad: 7, dispersion: 1.4, dispY: 0 });
}
const _cab = new THREE.Vector3();
const cabezaDe = e => _cab.set(e.pos.x, e.pos.y + e.modelo.userData.alto, e.pos.z);
function salpica(G, x, z, f) { const y = Math.max(G.alturaEn(x, z), G.E.aguaEn(G.esc, x, z)); G.vfx.emitir(x, y + 0.2, z, { n: Math.round(12 * f), color: '#d8f4ff', vel: 3.2 * f, subida: 2.6 * f, vida: 0.8, tam: 0.24, gravedad: 9, dispersion: 1.2, dispY: 0.2 }); if (G.al.salpicar) G.al.salpicar(x, z, f); }
function prepararOndina(G, e, tipo, dur, jp, n) {
  pasar(e, 'prepara'); e.ataqueActual = { tipo, dur }; if (G.audio) G.audio.carga();
  if (tipo === 'coletazo') e.telegrafo = G.vfx.telegrafo(e.pos.x, e.pos.z, { radio: 7.4, arco: 2.4, yaw: e.yaw, dur, color: '#ff9a2e' });
  else if (tipo === 'ola') e.telegrafo = G.vfx.telegrafo(e.pos.x, e.pos.z, { radio: 4, dur, color: '#5fd0ff' });
  else if (tipo === 'chorros') G.chorros.lanzar(e, 3 + n, 1.05);
}
function olvidar(G, e) { e.cancion = null; if (G.mundo) G.mundo.callar(); }

// El jugador ha dado a un cristal en pleno combate (aventura.js)
export function tocarCristal(G, i) {
  const e = G.lista.find(q => q.tipo === 'ondina' && !q.muerto); if (!e || !e.cancion || e.cancion.canta) return null;
  const r = responder(e.cancion, i);
  if (r === 'fallo') { olvidar(G, e); e.enfado = true; contar(G, e, 'fallo'); }
  else if (r === 'completa') {
    olvidar(G, e); G._cancelarTelegrafo(e); G.chorros.parar(); pasar(e, 'cuajada'); G.vfx.onda(e.pos.x, e.pos.z, { radio: 9, dur: 0.7, color: '#dff8ff' });
    G.vfx.emitir(e.pos.x, e.pos.y + 3, e.pos.z, { n: 80, color: '#e8fbff', vel: 6, vida: 1.2, tam: 0.3, gravedad: 5, dispersion: 3 }); contar(G, e, 'herido');
  }
  return r;
}

// ===================================================================================================================
// Lo común a los dos
// ===================================================================================================================
export function despertar(G, e, otraVez) {
  pasar(e, 'despierta'); G.duelo = e; if (G.audio) (e.tipo === 'ondina' ? G.audio.bramido : G.audio.rugido).call(G.audio); G.vfx.onda(e.pos.x, e.pos.z, { radio: 10, dur: 0.8, color: JEFES[e.sello].color });
  if (!otraVez) { e.turno = 0; if (e.tipo === 'raigon' && G.mundo) G.mundo.gastarHaz(5); contar(G, e, 'despierta'); }
}
// Si te alejas, vuelve a su sitio y se cura
export function dormir(G, e) {
  G._cancelarTelegrafo(e); G.pinchos.limpiar(); G.zarzas.limpiar(); G.chorros.parar(); olvidar(G, e); pasar(e, 'dormido');
  e.vida = e.vidaMax; e.pos.x = e.home.x; e.pos.z = e.home.z; if (G.duelo === e) G.duelo = null; if (e.tipo === 'gromak') despedirSecuaces(G); contar(G, e, 'duerme');
}
// Sale del suelo en la escena que lo presenta
function emerger(G, e, dt, hondo, color) {
  const k = clamp(e.tEstado / 2.2, 0, 1); e.tEmerge = e.estado === 'nace' ? 1 : 0; const y = e.tEmerge ? -hondo * Math.pow(1 - k, 2) : 0; e.modelo.position.y = e.pos.y + y;
  if (k < 1 && Math.random() < dt * 40) G.vfx.emitir(e.pos.x, e.pos.y + 0.3, e.pos.z, { n: 3, color, vel: 4, subida: 2, vida: 1, tam: 0.45, gravedad: 9, dispersion: 4, dispY: 0.1 });
}

export function iaJefe(G, e, dt, jugador, dist, dx, dz) { ({ raigon: iaRaigon, ondina: iaOndina, gromak: iaGromak, velador: iaVelador })[e.tipo](G, e, dt, jugador, dist, dx, dz); }

// Lo que le llega de un golpe. Avisa la primera vez que se da en duro.
export function filtroJefe(G, e, dano) {
  if (e.estado === 'nace') return 0;
  if (e.tipo === 'velador') return golpeVelador(G, e, dano);
  const herido = e.estado === 'quemado' || e.estado === 'cuajada';
  if (!herido && (e.duros = (e.duros || 0) + 1) % 6 === 1) contar(G, e, 'duro');
  return Math.max(1, Math.round(dano * (herido ? CORAZA.herida : CORAZA.dura)));
}

// Muerte: Raigón se arrodilla y echa raíces; Ondina se deshace en lluvia sobre el lago
export function morirJefe(G, e, dt) {
  if (e.tMuerto <= dt * 1.5) { G.pinchos.limpiar(); G.zarzas.limpiar(); G.chorros.parar(); olvidar(G, e); if (G.duelo === e) G.duelo = null; }
  const u = e.modelo.userData, t = e.tMuerto;
  if (e.tipo === 'gromak') morirGromak(G, e, dt);
  else if (e.tipo === 'velador') morirVelador(G, e, dt);
  else if (e.tipo === 'raigon') {
    e.estado = 'dormido'; e.flash = 0; animarRaigon(G, e, dt, 'dormido', 0, 2); u.savia.emissiveIntensity = Math.max(0, 3 - t) * 2; e.modelo.position.y = e.pos.y - Math.pow(clamp((t - 1.6) / 2.4, 0, 1), 2) * 7;
    if (t < 3.6 && Math.random() < dt * 40) G.vfx.emitir(e.pos.x, e.pos.y + 1 + Math.random() * 4, e.pos.z, { color: Math.random() < 0.7 ? '#a8ff7a' : '#e8ffc0', vel: 1, subida: 1.6, vida: 1.8, tam: 0.24, dispersion: 4, dispY: 0.4 });
  } else {
    e.flash = 0; animarOndina(G, e, dt, t < 0.9 ? 'ruge' : 'oculta', 0, t < 0.9 ? 5 : 1.8);
    if (t < 2.6 && Math.random() < dt * 40) G.vfx.emitir(e.pos.x, e.pos.y + 1 + Math.random() * 4, e.pos.z, { n: 3, color: '#cfefff', vel: 3, subida: 2, vida: 1.3, tam: 0.24, gravedad: 7, dispersion: 3 });
    if (t > 0.9 && t < 2.2 && Math.random() < dt * 10) salpica(G, e.pos.x, e.pos.z, 2);
  }
  if (t > 4) e.modelo.visible = false;
}

// ----- Raíces que brotan en línea, zarzas y chorros. Se crean una vez y se reutilizan ---------------------------------
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _esc = new THREE.Vector3(), NADA = new THREE.Matrix4().makeScale(0, 0, 0);
class Pinchos {
  constructor(G) { this.G = G; this.lineas = []; this.avisos = []; this.TOPE = 120; }
  _malla() {
    if (this.m) return; const T = matCorteza(), az = azarDe(77), l = [];
    for (let i = 0; i < 3; i++) { const a = i * 2.1, r = i ? 0.35 : 0; l.push(rama([V(Math.sin(a) * r, -0.6, Math.cos(a) * r), V(Math.sin(a) * r * 1.2, 0.6, Math.cos(a) * r + 0.1), V(Math.sin(a) * r * 2 + 0.1, 1.25 - r, Math.cos(a) * r + 0.45), V(Math.sin(a) * r * 2.2, 1.9 - r * 2, 1.0)], 0.27 - r * 0.25, 0.02, { azar: az, seg: 8, lados: 6 })); }
    this.m = new THREE.InstancedMesh(mergeGeometries(l), new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.normalMap, vertexColors: true, color: new THREE.Color(2.4, 2.0, 1.6), roughness: 0.95 }), this.TOPE);
    this.m.frustumCulled = false; this.m.castShadow = true; this.m.count = 0; this.G.grupo.add(this.m);
  }
  avisar(x, z, yaw, largo, dur) { this.avisos.push(this.G.vfx.telegrafoRecto(x, z, { largo, ancho: 2.6, yaw, dur, color: '#ff9a2e' })); }
  brotar(e, x, z, yaw, largo) { this._malla(); this.lineas.push({ e, x, z, yaw, largo, t: 0, dio: false, giros: Array.from({ length: 12 }, () => Math.random() * 2 - 1) }); }
  limpiar() { this.lineas.length = 0; for (const a of this.avisos) this.G.vfx.quitar(a); this.avisos.length = 0; if (this.m) this.m.count = 0; }
  actualizar(dt, jugador) {
    this.avisos = this.avisos.filter(a => a.vivo); if (!this.m) return; let n = 0;
    for (const l of this.lineas) {
      const sn = Math.sin(l.yaw), cs = Math.cos(l.yaw), antes = l.t * 24; l.t += dt; const frente = l.t * 24, rx = jugador.pos.x - l.x, rz = jugador.pos.z - l.z, a = rx * sn + rz * cs, b = Math.abs(rx * cs - rz * sn);
      if (!l.dio && a > antes - 1 && a < frente + 0.6 && a < l.largo && b < 1.35) { if (!jugador.enAire) { l.dio = true; this.G.al.danarJugador(l.e.def.dano, { x: l.x, y: 0, z: l.z }, 'sismo'); } }
      for (let i = 0; i < 12 && n < this.TOPE; i++) {
        const d = (i + 0.5) / 12 * l.largo, t = l.t - d / 24; if (t < 0) continue;
        const k = t < 0.12 ? t / 0.12 : t < 0.75 ? 1 : Math.max(0, 1 - (t - 0.75) / 0.35); if (!k) continue;
        const x = l.x + sn * d + cs * l.giros[i] * 0.4, z = l.z + cs * d - sn * l.giros[i] * 0.4, y = this.G.alturaEn(x, z);
        if (t < dt * 1.2) this.G.vfx.emitir(x, y + 0.2, z, { n: 7, color: '#a5855c', vel: 4, subida: 2, vida: 0.7, tam: 0.34, gravedad: 9, dispersion: 1 });
        this.m.setMatrixAt(n++, _m4.compose(_p.set(x, y - 1.6 * (1 - k), z), _q.setFromEuler(_e.set(0, l.yaw + l.giros[i] * 0.7, l.giros[i] * 0.25)), _esc.setScalar(0.85 + Math.abs(l.giros[i]) * 0.45)));
      }
    }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; this.lineas = this.lineas.filter(l => l.t < l.largo / 24 + 1.2);
  }
}
class Zarzas {
  constructor(G) { this.G = G; this.l = []; }
  _preparar() {
    if (this.geo) return; const az = azarDe(31), T = matCorteza(), q = k => (az() - 0.5) * k, l = [];
    for (let i = 0; i < 11; i++) { const a = az() * 6.28, r = 0.6 + az() * 1.5, h = 0.4 + az() * 0.7, b = a + 1 + q(1); l.push(rama([V(Math.sin(a) * r, -0.2, Math.cos(a) * r), V(Math.sin(a + 0.5) * r * 0.8, h, Math.cos(a + 0.5) * r * 0.8), V(Math.sin(b) * r, -0.15, Math.cos(b) * r)], 0.1, 0.06, { azar: az, seg: 9, lados: 5, musgo: 0.9 })); for (let k = 0; k < 4; k++) { const c = a + k * 0.25; l.push(rama([V(Math.sin(c) * r * 0.85, h * 0.7, Math.cos(c) * r * 0.85), V(Math.sin(c) * r * 0.85 + q(0.2), h * 0.7 + 0.2, Math.cos(c) * r * 0.85 + q(0.2)), V(Math.sin(c) * r * 0.85 + q(0.4), h * 0.7 + 0.4, Math.cos(c) * r * 0.85 + q(0.4))], 0.045, 0.004, { azar: az, seg: 2, lados: 4 })); } }
    this.geo = mergeGeometries(l); this.mat = new THREE.MeshStandardMaterial({ map: T.map, vertexColors: true, color: new THREE.Color(1.9, 1.8, 1.2), roughness: 0.9 });
    this.geoS = new THREE.IcosahedronGeometry(0.42, 1).scale(1, 1.3, 1); this.matS = new THREE.MeshStandardMaterial({ color: '#7a8a3a', emissive: new THREE.Color('#8fe03a'), emissiveIntensity: 0.9, roughness: 0.6 });
  }
  lanzar(e, x0, y0, z0, x, z, dur) {
    this._preparar(); const m = new THREE.Mesh(this.geoS, this.matS); m.userData.compartido = true; this.G.grupo.add(m);
    this.l.push({ e, m, x0, y0, z0, x, z, y: this.G.alturaEn(x, z), dur, t: 0, aviso: this.G.vfx.telegrafo(x, z, { radio: 2.3, dur, color: '#ffb03a' }) });
  }
  limpiar() { for (const s of this.l) { this.G.grupo.remove(s.m); this.G.vfx.quitar(s.aviso); } this.l.length = 0; }
  actualizar(dt, jugador) {
    const G = this.G;
    this.l = this.l.filter(s => {
      s.t += dt; const k = s.t / s.dur;
      if (!s.planta) {
        s.m.position.set(lerp(s.x0, s.x, k), lerp(s.y0, s.y, k) + Math.sin(Math.min(1, k) * Math.PI) * 4, lerp(s.z0, s.z, k)); s.m.rotation.x += dt * 6;
        if (k < 1) return true;
        G.vfx.quitar(s.aviso); G.grupo.remove(s.m); if (G.E.aguaEn(G.esc, s.x, s.z) > s.y + 0.1) return false;
        G._golpeZona(s.e, jugador, s.x, s.z, 2.3, null, s.e.def.dano * 0.7, 'tajo'); G.vfx.emitir(s.x, s.y + 0.3, s.z, { n: 26, color: '#a8d85a', vel: 5, vida: 0.7, tam: 0.3, gravedad: 7 });
        s.m = new THREE.Mesh(this.geo, this.mat); s.m.userData.compartido = true; s.m.castShadow = true; s.m.position.set(s.x, s.y, s.z); s.m.rotation.y = Math.random() * 6.28; s.m.scale.setScalar(0.01); G.grupo.add(s.m); s.planta = true; s.t = 0; s.pica = 0.5; return true;
      }
      s.m.scale.setScalar(s.t < 0.3 ? s.t / 0.3 : Math.max(0.01, Math.min(1, (6.5 - s.t) / 0.6)));
      if ((s.pica -= dt) <= 0 && !jugador.enAire && Math.hypot(jugador.pos.x - s.x, jugador.pos.z - s.z) < 1.9) { s.pica = 0.9; G.al.danarJugador(7, { x: s.x, y: 0, z: s.z }, 'tajo'); }
      if (s.t < 6.5) return true; G.grupo.remove(s.m); return false;
    });
  }
}
// Chorros que salen bajo los pies, uno tras otro
class Chorros {
  constructor(G) { this.G = G; this.l = []; }
  lanzar(e, n, dur) { this.pend = { e, n, dur, t: 0 }; }
  parar() { this.pend = null; for (const c of this.l) { this.G.vfx.quitar(c.aviso); if (c.m) this.G.grupo.remove(c.m); } this.l.length = 0; }
  _preparar() {
    if (this.geo) return; const p = []; for (let i = 0; i <= 10; i++) { const k = i / 10; p.push(new THREE.Vector2(0.75 + Math.pow(k, 3) * 1.1 + Math.sin(k * 9) * 0.1, k * 6)); }
    this.geo = new THREE.LatheGeometry(p, 18); this.mat = new THREE.MeshStandardMaterial({ color: '#8fe0f0', emissive: new THREE.Color('#2f9fc0'), emissiveIntensity: 0.5, transparent: true, opacity: 0.6, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false });
  }
  actualizar(dt, jugador) {
    const G = this.G, q = this.pend;
    if (q && (q.t -= dt) <= 0) { q.t = 0.42; const v = jugador.vel || { x: 0, z: 0 }, x = jugador.pos.x + v.x * 0.35, z = jugador.pos.z + v.z * 0.35; this.l.push({ e: q.e, x, z, t: 0, dur: q.dur, aviso: G.vfx.telegrafo(x, z, { radio: 2.3, dur: q.dur, color: '#5fd0ff' }) }); if (--q.n <= 0) this.pend = null; }
    this.l = this.l.filter(c => {
      c.t += dt;
      if (!c.m) {
        if (c.t < c.dur) return true;
        this._preparar(); G.vfx.quitar(c.aviso); G._golpeZona(c.e, jugador, c.x, c.z, 2.4, null, c.e.def.dano, 'aplastar'); salpica(G, c.x, c.z, 2); if (G.audio) G.audio.impactoCarne();
        c.m = new THREE.Mesh(this.geo, this.mat); c.m.userData.compartido = true; c.m.position.set(c.x, Math.max(G.alturaEn(c.x, c.z), G.E.aguaEn(G.esc, c.x, c.z)) - 0.2, c.z); G.grupo.add(c.m); c.t = 0; return true;
      }
      const k = c.t / 0.65; c.m.scale.set(1, Math.max(0.02, Math.sin(Math.min(1, k) * Math.PI)), 1); c.m.rotation.y += dt * 5; if (k < 1) return true; G.grupo.remove(c.m); return false;
    });
  }
}
export function prepararJefes(G) { G.pinchos = new Pinchos(G); G.zarzas = new Zarzas(G); G.chorros = new Chorros(G); G.duelo = null; }
export function actualizarEfectos(G, dt, jugador) { G.pinchos.actualizar(dt, jugador); G.zarzas.actualizar(dt, jugador); G.chorros.actualizar(dt, jugador); }
export function limpiarEfectos(G) { G.pinchos.limpiar(); G.zarzas.limpiar(); G.chorros.parar(); G.duelo = null; }
