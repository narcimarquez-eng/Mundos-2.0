// Enemigos del Modo Aventura con ataques telegrafiados y justos:
//  · Centinela Caído (cuerpo a cuerpo): carga el arma proyectando un sector ámbar en el suelo, golpea y queda
//    expuesto (ventana de castigo).
//    El Saqueador del Umbral, además, lanza su hacha si estás a media distancia (HACHA): línea y aro de aviso, y va recta y
//    girando: se esquiva de lado, se corta con la espada o la para una roca. Un golpe fuerte antes de soltarla se la baja.
//  · Acólito de Cristal (distancia): flota, canaliza un orbe con un aro de aviso; la Lanza Arcana interrumpe el
//    casteo y un tajo de espada devuelve el orbe.
//  · Arquero (larga distancia): mantiene las distancias y tensa el arco con una línea y un aro que siguen al jugador y se
//    fijan justo antes de soltar; la flecha va recta: se esquiva de lado, se corta con la espada o se frena con un relieve.
//  · Guardián Colosal del Umbral (jefe, 2 fases): barrido amplio, golpe sísmico con onda que hay que saltar o
//    esquivar y aplastamiento sobre la posición del jugador; en la fase 2 se protege con un escudo arcano.
//  · Lobo del Umbral: en manadas de tres que rodean al jugador y saltan de uno en uno; el círculo rojo marca dónde caen.
//    Entretanto cazan ciervas, corzos, conejos y liebres (CACERIA): van tan pendientes que se les puede sorprender.
//    Cualquier golpe corta el salto.
//  · Brasa (dragona): muerde y escupe fuego en el suelo; luego vuela en círculos lanzando bolas de fuego. Por debajo de la
//    mitad de su vida añade la pasada rasante: una franja en llamas. Alterna con el picado de siempre
//    (allí solo llega la Lanza) y cae en picado, tras lo que queda expuesta. Si te alejas, vuelve a su cubil y se cura.
//  · Fieras corrompidas (js/fieras.js): jabalí, Oso del Umbral y Ciervo Espectral.
//  · Raigón y Ondina, los jefes de los Sellos del Bosque y de la Cascada (js/jefes.js y js/jefes-ia.js).
//  · Enemigos del bestiario (bestiario.js, bestias-ia.js): los del kit del motor, con sus habilidades.
//  · Bestia Acorazada (cuerpo a cuerpo rápido): misma lógica que el centinela, con carga corta y mordisco.
// Los enemigos comunes usan modelos animados de Salón 3D (modelos.js) cuando están cargados; si no, su versión
// procedural de este archivo.
import * as THREE from 'three';
import { REFLEJO, iaReflejo, golpeReflejo } from './reflejo.js';
import { MARCA } from './auxilios.js';
import { ModeloAnimado } from './modelos.js';
import { FIERAS, iaFiera, golpeFiera } from './fieras.js';
import { TIPOS_JEFES, RECORTE_JEFES, prepararJefes, actualizarEfectos, limpiarEfectos, iaJefe, filtroJefe, morirJefe } from './jefes-ia.js';
import { JEFES } from './jefes.js';
import { tiposBestias } from './bestiario.js';
import { iaColoso, filtroColoso, clavar } from './colosos-ia.js';
import { filtroRojo, templar, enfriarRojo } from './rojo.js';
import { iaBestia, golpeBestia, filtroCoraza, cortar as cortarBestia, RECORTE_BESTIA, efectosBestias } from './bestias-ia.js';
export { efectosBestias };

const mats = {};
function mat(clave, fn) { return mats[clave] || (mats[clave] = fn()); }
const M = {
  hierroOsc: () => mat('hierroOsc', () => new THREE.MeshStandardMaterial({ color: '#2a2b2f', roughness: 0.55, metalness: 0.85 })),
  oxido: () => mat('oxido', () => new THREE.MeshStandardMaterial({ color: '#5a3f2c', roughness: 0.8, metalness: 0.4 })),
  ambar: () => mat('ambar', () => new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: new THREE.Color('#ff8a1e'), emissiveIntensity: 3, toneMapped: false })),
  tunica: () => mat('tunica', () => new THREE.MeshStandardMaterial({ color: '#2b2140', roughness: 0.9, metalness: 0, side: THREE.DoubleSide })),
  cristal: () => mat('cristal', () => new THREE.MeshStandardMaterial({ color: '#9ff3ff', emissive: new THREE.Color('#3fd0ff'), emissiveIntensity: 2.4, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.92, toneMapped: false })),
  piedra: () => mat('piedra', () => new THREE.MeshStandardMaterial({ color: '#6d665d', roughness: 0.92, metalness: 0.05 })),
  piedraOsc: () => mat('piedraOsc', () => new THREE.MeshStandardMaterial({ color: '#3f3a35', roughness: 0.95, metalness: 0.05 })),
  nucleo: () => mat('nucleo', () => new THREE.MeshStandardMaterial({ color: '#ffd38a', emissive: new THREE.Color('#ff6a1a'), emissiveIntensity: 3.5, toneMapped: false }))
};

function sombra(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }

function crearCentinela() {
  const g = new THREE.Group();
  const cuerpo = new THREE.Group(); g.add(cuerpo);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.95, 8), M.hierroOsc()); torso.position.y = 1.55; cuerpo.add(torso);
  const pecho = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.5), M.oxido()); pecho.position.set(0, 1.78, 0.04); cuerpo.add(pecho);
  const casco = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.42, 8), M.hierroOsc()); casco.position.y = 2.32; cuerpo.add(casco);
  const cimera = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.32, 8), M.hierroOsc()); cimera.position.y = 2.68; cuerpo.add(cimera);
  for (const s of [-1, 1]) {
    const ojo = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.03), M.ambar()); ojo.position.set(0.07 * s, 2.34, 0.22); cuerpo.add(ojo);
    const hom = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), M.oxido()); hom.position.set(0.48 * s, 2.0, 0); cuerpo.add(hom);
  }
  const faldon = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.5, 0.55, 8, 1, true), M.oxido()); faldon.position.y = 0.95; cuerpo.add(faldon);
  const piernas = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(0.18 * s, 1.05, 0); g.add(p);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 1.0, 6), M.hierroOsc()); m.position.y = -0.52; p.add(m);
    piernas.push(p);
  }
  // Brazo con mandoble pesado
  const brazo = new THREE.Group(); brazo.position.set(0.5, 1.95, 0); cuerpo.add(brazo);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.8, 6), M.hierroOsc()); ant.position.y = -0.38; brazo.add(ant);
  const arma = new THREE.Group(); arma.position.y = -0.78; brazo.add(arma);
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 1.9), M.oxido()); hoja.position.z = 1.0; arma.add(hoja);
  const filo = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 1.75), M.ambar()); filo.position.set(0.07, 0, 1.0); arma.add(filo);
  const guarda = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.08), M.hierroOsc()); guarda.position.z = 0.06; arma.add(guarda);
  arma.rotation.x = -0.4;
  const brazoI = new THREE.Group(); brazoI.position.set(-0.5, 1.95, 0); cuerpo.add(brazoI);
  const escudo = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.62), M.oxido()); escudo.position.set(-0.08, -0.55, 0.12); brazoI.add(escudo);
  g.scale.setScalar(1.05);
  g.userData = { cuerpo, piernas, brazo, arma, altura: 2.8 };
  return sombra(g);
}

function crearAcolito() {
  const g = new THREE.Group();
  const cuerpo = new THREE.Group(); g.add(cuerpo);
  const tunica = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.7, 10, 1, true), M.tunica()); tunica.position.y = 0.95; cuerpo.add(tunica);
  const capucha = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), M.tunica()); capucha.position.y = 1.85; cuerpo.add(capucha);
  const cara = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), M.cristal()); cara.position.set(0, 1.78, 0.08); cuerpo.add(cara);
  const manos = [];
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), M.cristal()); m.position.set(0.45 * s, 1.3, 0.25); cuerpo.add(m); manos.push(m);
  }
  const fragmentos = new THREE.Group(); fragmentos.position.y = 1.2; cuerpo.add(fragmentos);
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), M.cristal());
    const a = i / 5 * Math.PI * 2; f.position.set(Math.cos(a) * 0.85, Math.sin(i * 1.7) * 0.3, Math.sin(a) * 0.85); f.scale.y = 2.2;
    fragmentos.add(f);
  }
  // Halo aditivo en lugar de una PointLight: no cambia el número de luces de la escena (evita recompilar todos
  // los materiales al aparecer o morir acólitos) y el bloom lo hace brillar igual. «intensity» lo escala.
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.3, 2.2), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  halo.position.y = 1.5; halo.userData.matPropio = true; cuerpo.add(halo);
  let inten = 6;
  const luz = {
    get intensity() { return inten; },
    set intensity(v) { inten = v; halo.scale.setScalar(0.7 + v * 0.035); halo.material.opacity = Math.min(0.8, 0.14 + v * 0.025); }
  };
  luz.intensity = 6;
  g.userData = { cuerpo, manos, fragmentos, luz, altura: 2.2 };
  return sombra(g);
}

function crearGuardian() {
  const g = new THREE.Group();
  const cuerpo = new THREE.Group(); g.add(cuerpo);
  const roca = (w, h, d, m) => { const geo = new THREE.DodecahedronGeometry(1, 0); geo.scale(w, h, d); return new THREE.Mesh(geo, m || M.piedra()); };
  const torso = roca(2.4, 2.6, 1.7); torso.position.y = 6.2; cuerpo.add(torso);
  const pecho = roca(1.9, 1.3, 1.4, M.piedraOsc()); pecho.position.set(0, 7.2, 0.6); cuerpo.add(pecho);
  const nucleo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), M.nucleo()); nucleo.position.set(0, 6.4, 1.45); cuerpo.add(nucleo);
  const cabeza = roca(0.95, 0.85, 0.9, M.piedraOsc()); cabeza.position.set(0, 9.25, 0.2); cuerpo.add(cabeza);
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), M.ambar()); o.position.set(0.32 * s, 9.35, 0.95); cuerpo.add(o); }
  const corona = new THREE.Group(); corona.position.y = 10.1; cuerpo.add(corona);
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.1, 5), M.cristal()); const a = i / 6 * Math.PI * 2; c.position.set(Math.cos(a) * 0.7, 0.2, Math.sin(a) * 0.7); c.rotation.z = Math.cos(a) * 0.4; c.rotation.x = -Math.sin(a) * 0.4; corona.add(c); }
  const brazos = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(2.7 * s, 7.6, 0); cuerpo.add(piv);
    const hom = roca(1.3, 1.1, 1.2, M.piedraOsc()); piv.add(hom);
    const sup = roca(0.75, 1.9, 0.75); sup.position.y = -2.0; piv.add(sup);
    const puno = roca(1.25, 1.15, 1.25, M.piedraOsc()); puno.position.y = -4.1; piv.add(puno);
    const vena = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.4, 0.12), M.nucleo()); vena.position.set(0, -2.2, 0.72); piv.add(vena);
    brazos.push(piv);
  }
  const piernas = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(1.2 * s, 4.0, 0); g.add(p);
    const m = roca(0.95, 2.1, 0.95); m.position.y = -1.9; p.add(m);
    piernas.push(p);
  }
  const escudo = new THREE.Mesh(new THREE.SphereGeometry(6.2, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.4, 2.4), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  escudo.position.y = 6.2; escudo.visible = false; g.add(escudo);
  const luz = new THREE.PointLight('#ff8a3a', 30, 26, 2); luz.position.set(0, 6.5, 2.5); cuerpo.add(luz);
  g.userData = { cuerpo, brazos, piernas, nucleo, escudo, luz, altura: 10.5 };
  return sombra(g);
}

// Modelo animado por defecto de cada tipo (clave de MODELOS en modelos.js)
const MODELO_POR_TIPO = { centinela: 'esqueleto', acolito: 'chaman', gromak: 'gromak', velador: 'velador', bestia: 'bestia', arquero: 'esqueletoArquero', lobo: 'lobo', dragon: 'dragon', jabali: 'jabali', oso: 'oso', ciervo: 'ciervoEspectral' };

function crearAnimado(datos) {
  const anim = new ModeloAnimado(datos);
  const g = new THREE.Group();
  g.add(anim.raiz);
  anim.raiz.traverse(o => { if (o.isMesh) o.userData.compartido = true; }); // geometría y materiales del modelo base
  // grupos «fantasma»: la IA los anima en los modelos procedurales; aquí manda el esqueleto
  const cuerpo = new THREE.Group(), brazo = new THREE.Group(), arma = new THREE.Group();
  g.add(cuerpo); cuerpo.add(brazo); brazo.add(arma);
  const ud = { cuerpo, brazo, arma, manos: [new THREE.Object3D(), new THREE.Object3D()], altura: datos.def.altura, anim, nombre: datos.def.nombre };
  ud.flecha = anim.obj.getObjectByName('Flecha') || null; // arqueros: la flecha del modelo solo se ve al tensar
  if (ud.flecha) ud.flecha.visible = false;
  if (datos.def.ataque === 'ElementalShot') {
    // brillo arcano en la mano del bastón (halo aditivo, sin PointLight: no recompila materiales)
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.3, 2.2), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.userData.matPropio = true;
    const mano = anim.huesos.RightHand;
    const esc = 1 / anim.obj.scale.x;
    if (mano) mano.add(halo); else { halo.position.y = 1.6; g.add(halo); }
    let inten = 6;
    ud.luz = {
      get intensity() { return inten; },
      set intensity(v) { inten = v; halo.scale.setScalar((0.6 + v * 0.05) * (mano ? esc : 1)); halo.material.opacity = Math.min(0.85, 0.18 + v * 0.025); }
    };
    ud.luz.intensity = 6;
  }
  g.userData = ud;
  anim.reproducir('Idle', { fundido: 0 });
  anim.mixer.setTime(Math.random() * 2); // que no respiren todos a la vez
  return g;
}

const TIPOS = {
  centinela: { vida: 70, radio: 0.7, vel: 2.4, velPersigue: 4.6, aggro: 17, rango: 2.9, crear: crearCentinela },
  bestia: { vida: 55, radio: 0.9, vel: 2.6, velPersigue: 6.2, aggro: 21, rango: 2.6, carga: 0.7, dano: 14, radioTajo: 3.2, ia: 'centinela', crear: crearCentinela },
  acolito: { vida: 42, radio: 0.6, vel: 2.0, velPersigue: 3.4, aggro: 24, rango: 15, crear: crearAcolito },
  arquero: { vida: 48, radio: 0.6, vel: 2.0, velPersigue: 3.6, aggro: 32, rango: 26, crear: crearCentinela },
  lobo: { vida: 26, radio: 0.55, vel: 2.2, velPersigue: 7.4, aggro: 19, rango: 6.5, dano: 9, crear: crearCentinela },
  dragon: { vida: 1400, radio: 2.1, vel: 3, velPersigue: 4.4, aggro: 21, rango: 15, crear: crearCentinela },
  ...Object.fromEntries(Object.entries(FIERAS).map(([k, f]) => [k, Object.assign({ fiera: true, crear: crearCentinela }, f)])),
  ...TIPOS_JEFES,
  ...Object.fromEntries(Object.entries(tiposBestias()).map(([k, b]) => [k, Object.assign({ crear: crearCentinela }, b)])),
  reflejo: { vida: REFLEJO.vida, radio: 0.6, vel: 2, velPersigue: 5.6, aggro: 60, rango: 3, dano: REFLEJO.dano, reflejo: true, crear: crearCentinela },
  guardian: { vida: 1500, radio: 3.6, vel: 1.8, velPersigue: 3.6, aggro: 40, rango: 7.5, crear: crearGuardian }
};

// A partir de estos metros no se dibujan (js/recorte-lejano.js): ocupan unos pocos píxeles. Siempre más lejos que los
// 90 m a los que despierta su IA, así que nunca aparecen de golpe peleando. El jefe, que mide diez metros, aguanta más.
const RECORTE = {
  normal: { radio: 2.2, alto: 1, distancia: { movil: 115, equilibrado: 130, cinematografico: 160 } },
  oso: { radio: 4, alto: 2, distancia: { movil: 130, equilibrado: 150, cinematografico: 180 } },
  dragon: { radio: 6, alto: 3, distancia: { movil: 170, equilibrado: 210, cinematografico: 260 } },
  guardian: { radio: 9, alto: 5, distancia: { movil: 260, equilibrado: 340, cinematografico: 420 } }
};

// Campeones: un enemigo con nombre por región. Más grandes y duros, solo los aturden los golpes fuertes y encadenan un
// segundo tajo más rápido si sigues delante. Al caer no vuelven (partida.campeones).
export const CAMPEONES = {
  vharek: { nombre: 'Vharek, el Juramento Roto', vida: 300, escala: 1.35, dano: 24, color: '#ffb04a' },
  colmillo: { nombre: 'Colmillo Gris, Terror del Bosque', vida: 240, escala: 1.4, dano: 20, color: '#b8ff7a' },
  grom: { nombre: 'Grom, Señor de la Orilla', vida: 280, escala: 1.35, dano: 23, color: '#7fe8ff' },
  zarpa: { nombre: 'Zarpa Negra, el Oso del Umbral', vida: 480, escala: 1.25, dano: 25, color: '#a47aff' },
  brasa: { nombre: 'Brasa, la última dragona', vida: 1400, escala: 1, dano: 24, color: '#ff7a2a' }
};
// Con nombre, pero fuera de la cuenta de campeones: los saca una prueba (apagadas.js)
export const SOMBRAS = { primero: { nombre: 'El Primer Guardián', vida: 950, escala: 1.5, dano: 26, color: '#9fdcff' } };
const AGUANTE_CAMPEON = 34; // daño de un solo golpe que lo aturde

// Tiro del arquero: tensa `carga` s; los últimos `fija` s ya no corrige la puntería (aviso para esquivar)
// Salto del lobo: avisa `carga` s, vuela `salto` s y cae en un círculo de `radio` m
export const CACERIA = { cada: [30, 70], alcance: 74, acecha: 30, dura: 13, come: 15, vel: 9.6, ven: 12, venComiendo: 8 };
const LOMO = { C: { largo: 1.4 } };
export const LOBO = { carga: 0.62, salto: 0.24, radio: 1.5, ronda: 5.2 };
export const DRAGON = { altura: 8.5, cubil: 24, abandona: 58, bolas: 4 };

export const TIRO = { carga: 1.35, fija: 0.4, vel: 34, dano: 14, alcance: 55 };

// Lanzamiento de hacha del Saqueador: solo con el modelo que trae el clip (`lanza` en modelos.js). Entre `desde` y `hasta` m, cada
// `cada` s; los últimos `fija` s ya no corrige la puntería
export const HACHA = { carga: 0.95, fija: 0.3, vel: 17, dano: 16, desde: 6, hasta: 16, cada: [6, 10], alcance: 26, giro: 15, ancho: 0.65 };

// Distancia en planta de p al tramo a→b: a 34 m/s la flecha avanza más de un metro por fotograma
export function distanciaTramo(p, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const k = l2 > 1e-9 ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / l2)) : 0;
  return Math.hypot(p.x - ax - dx * k, p.z - az - dz * k);
}

let _piezasFlecha = null;
export function crearFlecha() {
  const P = _piezasFlecha || (_piezasFlecha = {
    asta: new THREE.CylinderGeometry(0.022, 0.022, 1, 6).rotateX(Math.PI / 2), punta: new THREE.ConeGeometry(0.06, 0.2, 6).rotateX(Math.PI / 2).translate(0, 0, 0.58),
    plumas: new THREE.BoxGeometry(0.16, 0.012, 0.22).translate(0, 0, -0.42), estela: new THREE.CylinderGeometry(0.045, 0.005, 2.6, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, -1.6),
    madera: new THREE.MeshStandardMaterial({ color: '#6b4a2a', roughness: 0.8 }), hierro: new THREE.MeshStandardMaterial({ color: '#ffb27a', emissive: new THREE.Color('#ff5a1e'), emissiveIntensity: 1.6 }),
    luz: new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 0.9, 0.4), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  });
  const g = new THREE.Group(), estela = new THREE.Mesh(P.estela, P.luz);
  g.add(new THREE.Mesh(P.asta, P.madera), new THREE.Mesh(P.punta, P.hierro), new THREE.Mesh(P.plumas, P.madera), estela);
  g.userData.estela = estela;
  return g;
}

// El hacha que vuela es la misma que lleva en la mano (hueso Hacha: X hacia el filo, Y a lo largo del asta), con su malla y su material
let _aroHacha = null;
export function crearHacha(modelo) {
  let malla = null; modelo.traverse(o => { if (o.isSkinnedMesh && o.material.name === 'Hacha') malla = o; });
  if (!malla) return null;
  if (!_aroHacha) { // estela de brasa detrás del filo, que se apaga a lo largo del arco
    const geo = new THREE.RingGeometry(0.3, 0.6, 30, 1, Math.PI / 2, Math.PI * 1.1), n = geo.attributes.position, c = new Float32Array(n.count * 3);
    for (let k = 0; k < n.count; k++) { const u = (Math.atan2(n.getY(k), n.getX(k)) - Math.PI / 2 + Math.PI * 4.001) % (Math.PI * 2) / (Math.PI * 1.1), f = Math.max(0, 1 - u) ** 2 * (k > 30 ? 0.25 : 1); c.set([f, f * 0.26, f * 0.07], k * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.rotateY(-Math.PI / 2);
    _aroHacha = { geo, mat: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }) };
  }
  const A = _aroHacha;
  const i = malla.skeleton.bones.findIndex(b => b.name === 'Hacha'), g = new THREE.Group(), gira = new THREE.Group(), centra = new THREE.Group(), pieza = new THREE.Mesh(malla.geometry, malla.material), estela = new THREE.Mesh(A.geo, A.mat);
  pieza.matrixAutoUpdate = false; pieza.matrix.multiplyMatrices(malla.skeleton.boneInverses[i], malla.bindMatrix); pieza.castShadow = true; pieza.frustumCulled = false;
  centra.add(pieza); centra.position.y = -0.4; // gira por donde pesa, cerca de la hoja
  const lado = new THREE.Group(); lado.rotation.y = -Math.PI / 2; lado.add(centra); // el filo, hacia donde vuela
  gira.add(lado, estela); g.add(gira);
  g.scale.setScalar(malla.getWorldScale(new THREE.Vector3()).x); g.userData.estela = estela; g.userData.gira = gira;
  return g;
}

export class Enemigo {
  constructor(tipo, x, z, opts) {
    let def = TIPOS[tipo];
    const c = opts && (opts.cabecilla || CAMPEONES[opts.campeon] || SOMBRAS[opts.campeon]);
    this.campeon = c && !opts.cabecilla ? opts.campeon : null; if (opts && opts.cabecilla) this.capitan = tipo; // cabecilla: { nombre, vida, dano, escala, color } (cotos.js)
    if (c) {
      const k = c.escala;
      def = Object.assign({}, def, { vida: c.vida, dano: c.dano, radio: def.radio * k, rango: def.rango * k, radioTajo: (def.radioTajo || 3.6) * k });
      this.nombre = c.nombre; this.color = c.color;
    }
    this.tipo = tipo;
    this.def = def;
    this.vidaMax = (opts && opts.vida) || def.vida;
    this.vida = this.vidaMax;
    this.modelo = opts && opts.datosModelo ? crearAnimado(opts.datosModelo) : def.crear();
    this.animado = !!this.modelo.userData.anim;
    if (c) { this.modelo.scale.multiplyScalar(c.escala); this.modelo.userData.altura *= c.escala; }
    this.pos = new THREE.Vector3(x, 0, z);
    this.home = new THREE.Vector3(x, 0, z);
    this.yaw = Math.random() * Math.PI * 2;
    this.estado = 'patrulla';
    this.t = 0;
    this.tEstado = 0;
    this.flash = 0;
    this.telegrafo = null;
    this.muerto = false;
    this.tMuerto = 0;
    this.objPatrulla = null;
    this.ataqueActual = null;
    this.invulnerable = false;
    this.fase = 1;
    this.radio = def.radio;
    this.fase2Lista = false;
    this.id = Math.random().toString(36).slice(2);
    this.sello = def.sello || null; if (this.sello) { this.nombre = JEFES[this.sello].nombre; this.color = JEFES[this.sello].color; this.estado = 'dormido'; }
  }
}

// El Guardián no sale de su arena y la dragona vuela: se mueven a su manera
const sinNav = e => e.tipo === 'guardian' || e.tipo === 'dragon' || !!e.def.sello || !!e.def.coloso || !!e.def.reflejo;

export class GestorEnemigos {
  constructor(opts) {
    this.scene = opts.scene;
    this.E = opts.E;
    this.esc = opts.esc;
    this.vfx = opts.vfx;
    this.sdk = opts.sdk || null; // colisiones del motor: rocas y muros paran las flechas
    this.audio = opts.audio;
    this.al = opts.callbacks; // { danarJugador(d, desde, tipo), muerte(enemigo), golpeJefe(), faseJefe(n) }
    this.fauna = opts.fauna || null; // animales del motor: las presas de los lobos
    this.vedado = opts.vedado || (() => false); // (x, z) → true donde no cazan (la ciudadela)
    this.cazas = new Map(); this._tCaza = new Map(); // por manada: { presa, t, corre, come } y s hasta la próxima
    this.lista = [];
    this.orbes = [];
    this.flechas = [];
    this.bolas = []; // bolas de fuego de la dragona y rocas del Guardián
    this.ondas = []; // ondas sísmicas del Guardián que aún viajan
    this.multVida = 1; // dificultad
    this.ayuda = { dano: 1, aviso: 1 }; // lo que enseñan los gremios sobre el Guardián Colosal (gremios.js)
    this.foco = null; // hacia dónde mira la cámara en una escena, aunque el jugador esté lejos
    this.grupo = new THREE.Group(); this.grupo.name = 'aventura-enemigos';
    this.mundo = null; // MundoAventura: lo que los jefes de los Sellos usan de su prueba
    prepararJefes(this); // this.duelo: el jefe de Sello que está peleando
    this.scene.add(this.grupo);
    this._tmp = new THREE.Vector3();
    this.jefe = null;
    this._barras = new Map();
    this.modelos = opts.modelos || {}; // modelos animados cargados (modelos.js)
    this.nav = null; // js/navegacion.js del motor, cuando termina de prepararse: rodean casas y muros
  }

  alturaEn(x, z) { return this.E.alturaEn(this.esc, x, z); }

  // opts.modelo: clave de MODELOS (p. ej. 'orco') para cambiar el aspecto de un enemigo concreto
  // opts.campeon: clave de CAMPEONES
  crear(tipo, x, z, opts) {
    opts = Object.assign({}, opts);
    const clave = opts.modelo || MODELO_POR_TIPO[tipo] || tipo;
    if (clave && this.modelos[clave]) opts.datosModelo = this.modelos[clave];
    const e = new Enemigo(tipo, x, z, opts); e.clave = clave;
    e.zona = this.vidaEn ? this.vidaEn(x, z) : 1; // más duro donde se va con menos armadura de la que toca (nivel.js)
    e.vida = e.vidaMax = Math.round(e.vidaMax * this.multVida * e.zona);
    e.pos.y = this.alturaEn(x, z) + (tipo === 'acolito' && !e.animado ? 1.2 : 0);
    e.modelo.position.copy(e.pos);
    e.modelo.userData.recorte = e.def.sello ? RECORTE_JEFES : e.def.bestia ? RECORTE_BESTIA(e) : RECORTE[tipo] || RECORTE.normal;
    if (e.def.jefe) { e.capitan = tipo; e.nombre = e.modelo.userData.nombre || tipo; e.color = e.def.jefe.color; }
    e.manada = opts.manada;
    if (e.def.coloso) clavar(e); if (e.def.rojo) templar(e);
    this.grupo.add(e.modelo);
    this.lista.push(e);
    if (tipo === 'guardian') this.jefe = e;
    this._crearBarra(e);
    return e;
  }

  // Ha cambiado la armadura del héroe: cada uno se ajusta donde nació, con la misma proporción de vida
  ajustarZonas() {
    for (const e of this.lista) { const z = this.vidaEn(e.home.x, e.home.z), k = z / e.zona; if (k === 1) continue; e.zona = z; e.vidaMax = Math.round(e.vidaMax * k); if (!e.muerto) e.vida = Math.max(1, e.vida * k); }
  }

  // Cambio de dificultad en plena partida: conserva la proporción de vida de cada uno
  ponerMultVida(m) {
    for (const e of this.lista) { const base = e.vidaMax / this.multVida, k = e.vida / e.vidaMax; e.vidaMax = Math.round(base * m); if (!e.muerto) e.vida = Math.max(1, e.vidaMax * k); }
    this.multVida = m;
  }

  _crearBarra(e) {
    const g = new THREE.Group();
    const ancho = e.tipo === 'guardian' || e.campeon || e.def.sello || e.capitan || e.def.reflejo ? 0 : 1.4; // el jefe y los campeones usan la barra grande del HUD
    if (!ancho) { this._barras.set(e, null); return; }
    const fondo = new THREE.Mesh(new THREE.PlaneGeometry(ancho, 0.12), new THREE.MeshBasicMaterial({ color: '#140c08', transparent: true, opacity: 0.75, depthTest: false, toneMapped: false }));
    const barra = new THREE.Mesh(new THREE.PlaneGeometry(ancho, 0.08).translate(ancho / 2, 0, 0), new THREE.MeshBasicMaterial({ color: e.tipo === 'acolito' || e.def.ia === 'lejos' ? '#5fd8ff' : '#ff9a3a', depthTest: false, toneMapped: false }));
    barra.position.x = -ancho / 2; barra.position.z = 0.001;
    fondo.renderOrder = 30; barra.renderOrder = 31;
    g.add(fondo, barra);
    g.visible = false;
    this.grupo.add(g);
    this._barras.set(e, { g, barra, ancho });
  }

  quitarTodos() {
    limpiarEfectos(this);
    this.cazas.clear(); this._tCaza.clear();
    for (const e of this.lista) this._quitarModelo(e);
    this.lista.length = 0;
    for (const o of this.orbes) this._quitarOrbe(o);
    this.orbes.length = 0;
    for (const f of this.flechas) this.grupo.remove(f.m);
    this.flechas.length = 0;
    for (const b of this.bolas) { this.grupo.remove(b.m); if (!b.roca) { b.m.geometry.dispose(); b.m.material.dispose(); } this.vfx.quitar(b.aviso); }
    this.bolas.length = 0; this.ondas.length = 0;
    this.jefe = null;
  }

  // Quita del mundo los que cumplan el filtro (los de la noche, al alba)
  retirar(filtro) { this.lista = this.lista.filter(e => { if (!filtro(e)) return true; this._quitarModelo(e); return false; }); }

  _quitarModelo(e) {
    this.grupo.remove(e.modelo);
    cortarBestia(this, e);
    const b = this._barras.get(e);
    if (b) { this.grupo.remove(b.g); b.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    this._barras.delete(e);
    if (e.modelo.userData.anim) e.modelo.userData.anim.destruir();
    if (e.mats) for (const q of e.mats) q.m.dispose();
    e.modelo.traverse(o => { if (o.userData.compartido) return; if (o.geometry) o.geometry.dispose(); if (o.userData.matPropio && o.material) o.material.dispose(); if (o.isLight) o.dispose && o.dispose(); });
  }

  destruir() {
    this.quitarTodos();
    if (this.habilidades) this.habilidades.destruir();
    if (this._geoRoca) { this._geoRoca.dispose(); this._matRoca.dispose(); }
    this.scene.remove(this.grupo);
    for (const k of Object.keys(mats)) { mats[k].dispose(); delete mats[k]; }
    if (_piezasFlecha) { for (const x of Object.values(_piezasFlecha)) x.dispose(); _piezasFlecha = null; }
  }

  vivos() { return this.lista.filter(e => !e.muerto); }

  masCercano(pos, maxD, filtro) {
    let best = null, bd = maxD || 30;
    for (const e of this.lista) {
      if (e.muerto || (filtro && !filtro(e))) continue;
      const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  // Daño al enemigo. fuente: 'espada' | 'lanza' | 'onda'
  // fuente: 'espada' | 'lanza' | 'onda' | 'trueno' | 'quema' (daño que sigue tras el tajo: ni empuja ni interrumpe)
  golpear(e, dano, fuente, desde, critico) {
    if (e.muerto) return false;
    const leve = fuente === 'quema';
    if (e.invulnerable) {
      if (leve) return false;
      this.vfx.chispas(this._tmp.set(e.pos.x, e.pos.y + e.modelo.userData.altura * 0.6, e.pos.z), '#9fe6ff', 10);
      this.audio && this.audio.impactoMetal(false);
      return false;
    }
    if (e.def.sello && !(dano = filtroJefe(this, e, dano))) return false;
    if (e.def.coloso) dano = filtroColoso(this, e, dano, fuente);
    if (e.def.rojo && !(dano = filtroRojo(this, e, dano, fuente))) return false;
    if (e.def.coraza) dano = filtroCoraza(this, e, dano, fuente);
    if (e.tipo === 'guardian') dano *= this.ayuda.dano;
    if (e.def.reflejo && !(dano = golpeReflejo(this, e, dano, fuente))) return false;
    if (e.marca > 0 && fuente !== 'guardia') dano = Math.round(dano * MARCA);
    e.vida -= dano;
    if (this.al.golpe) this.al.golpe(e, dano, !!critico, fuente);
    const alto = e.modelo.userData.altura;
    if (!leve) this._acusar(e, dano, fuente, desde, alto);
    if (e.vida <= 0) {
      e.vida = 0; e.muerto = true; e.tMuerto = 0;
      cortarBestia(this, e);
      this.vfx.emitir(e.pos.x, e.pos.y + alto * 0.5, e.pos.z, { n: e.tipo === 'guardian' ? 220 : 50, color: e.tipo === 'acolito' ? '#7fe0ff' : '#ffb24a', vel: e.tipo === 'guardian' ? 14 : 6, vida: 1.4, tam: 0.35, gravedad: 4, dispersion: alto * 0.4 });
      if (this.al.muerte) this.al.muerte(e);
    } else if (e.tipo === 'guardian' && e.fase === 1 && e.vida <= e.vidaMax * 0.5) {
      e.fase = 2; e.fase2Lista = false;
      this._cancelarTelegrafo(e);
      e.estado = 'transicion'; e.tEstado = 0;
      if (this.al.faseJefe) this.al.faseJefe(2);
    } else if (e.tipo === 'guardian' && e.fase === 2 && e.vida <= e.vidaMax * 0.25) { e.fase = 3; e.siguiente = 'lluvia'; if (this.al.faseJefe) this.al.faseJefe(3); }
    return true;
  }

  // Cómo encaja un golpe: chispas, sonido, interrupciones y empuje
  _acusar(e, dano, fuente, desde, alto) {
    e.flash = 0.12; if (fuente !== 'guardia') e.provoca = 5;
    this.vfx.chispas(this._tmp.set(e.pos.x, e.pos.y + alto * 0.55, e.pos.z), fuente === 'lanza' ? '#8fe8ff' : '#ffd27a', fuente === 'onda' ? 30 : 18);
    if (this.audio) { if (e.tipo === 'acolito') this.audio.cristal(2); else this.audio.impactoMetal(dano > 25); }
    // Interrupciones: la lanza corta el casteo del acólito; los golpes fuertes aturden al centinela fuera de su carga
    if ((e.tipo === 'acolito' || e.tipo === 'arquero' || (e.ataqueActual && e.ataqueActual.tipo === 'hacha')) && e.estado === 'prepara' && (fuente === 'lanza' || dano >= 20)) {
      this._cancelarTelegrafo(e); e.estado = 'aturdido'; e.tEstado = 0;
    } else if ((e.tipo === 'centinela' || e.tipo === 'bestia') && e.estado !== 'prepara' && e.estado !== 'ataca' && dano >= (e.campeon ? AGUANTE_CAMPEON : 16)) {
      e.estado = 'aturdido'; e.tEstado = 0;
    }
    if (e.tipo === 'lobo' && !e.saltando) { this._cancelarTelegrafo(e); e.estado = 'aturdido'; e.tEstado = 0; }
    if (e.def.fiera) golpeFiera(this, e, dano, fuente);
    if (e.def.bestia) golpeBestia(this, e, dano, fuente);
    if (e.tipo === 'dragon' && e.estado === 'dormido') e.tDormido = 99; // una lanzada la despierta
    // empuje
    if (desde && !['guardian', 'dragon', 'oso'].includes(e.tipo) && !e.def.sello && !e.def.pesado && !e.def.reflejo && e.estado !== 'embiste') {
      const dx = e.pos.x - desde.x, dz = e.pos.z - desde.z, d = Math.hypot(dx, dz) || 1;
      e.pos.x += dx / d * 0.5; e.pos.z += dz / d * 0.5;
    }
    if ((e.estado === 'patrulla' && !e.def.jefe) || e.estado === 'caza') { e.estado = 'persigue'; e.tEstado = 0; }
    const an = e.modelo.userData.anim;
    if (an && e.vida > 0 && e.tipo !== 'dragon' && !e.def.bestia && !e.def.sello && !e.def.reflejo && (!e.def.fiera || e.estado === 'persigue') && e.estado !== 'prepara' && e.estado !== 'ataca' && !(e.campeon && e.estado !== 'aturdido')) {
      an.reproducir('Hit', { unaVez: true, reiniciar: true, fundido: 0.06, velocidad: 1.3 });
      e._animBloqueo = 0.42; e._animEstado = null;
    }
  }

  // e.rival: el compañero que se lo ha llevado (aliados.js). Pelea igual, pero contra él: `contra` dice quién recibe los golpes
  _contra(e, dt, cam) {
    const r = e.rival, dx = r.pos.x - e.pos.x, dz = r.pos.z - e.pos.z, d = Math.hypot(dx, dz); this.contra = r;
    iaBestia(this, e, dt, { pos: r.pos, vel: { x: 0, y: 0, z: 0 }, enAire: false, esquiva: null }, d, dx, dz); this.contra = null; this._barra(e, cam, Math.hypot(this.heroe.pos.x - e.pos.x, this.heroe.pos.z - e.pos.z));
  }

  // Enemigos que no vienen a por ti: e.meta = { x, z, r } (vivo: puede moverse) es lo que quieren destrozar. Avisan con
  // al.meta(e) de cada golpe. Si te cruzas en su camino o les pegas, van a por ti. true si este fotograma ha ido a lo suyo
  _aMeta(e, dt, dist) {
    e.provoca = Math.max(0, (e.provoca || 0) - dt); e.home.set(e.pos.x, 0, e.pos.z);
    if (e.provoca > 0 || dist < 4 || (e.estado !== 'patrulla' && e.estado !== 'persigue')) return false;
    const m = e.meta, d = Math.hypot(m.x - e.pos.x, m.z - e.pos.z); let v = 0; e.estado = 'persigue'; e.tEstado = 0;
    if (d > (m.r || 2) + e.radio) { v = e.def.velPersigue; this._mover(e, dt, m.x, m.z, v); e.tMeta = 0.4; } else {
      this._girarHacia(e, Math.atan2(m.x - e.pos.x, m.z - e.pos.z), dt, 8);
      if ((e.tMeta -= dt) <= 0) {
        e.tMeta = 1.7; const an = e.modelo.userData.anim;
        if (an && an.def.ataque) { an.reproducir(an.def.ataque, { unaVez: true, reiniciar: true, fundido: 0.12, velocidad: 1.2 }); e._animBloqueo = 1.3; }
        if (this.al.meta) this.al.meta(e);
      }
    }
    this._posar(e, dt, v);
    return true;
  }

  // Efectos de las runas de Bruno (comercio.js). quemar: `total` de daño repartido en `dur` segundos; enfriar: `k` más lento
  quemar(e, total, dur) { if (e.muerto || e.invulnerable) return; const q = e.quema || (e.quema = { queda: 0, tic: 0.5, t: 0 }); q.queda += total; q.t = dur; }
  enfriar(e, k, dur) { if (e.muerto || e.invulnerable) return; if (e.def.rojo) enfriarRojo(this, e, dur); e.frio = { k: e.tipo === 'guardian' || e.tipo === 'dragon' || e.def.jefe ? k / 2 : k, t: dur }; } // a los grandes, la mitad
  // Devuelve cuánto le corre el tiempo a este enemigo (1 = normal)
  _efectos(e, dt) {
    const q = e.quema, f = e.frio, y = e.pos.y + e.modelo.userData.altura * 0.5;
    if (q) {
      q.t -= dt; q.tic -= dt;
      if (Math.random() < dt * 22) this.vfx.emitir(e.pos.x, y, e.pos.z, { color: '#ff8a3a', vel: 0.5, subida: 2, vida: 0.6, tam: 0.24, dispersion: e.radio * 1.4 });
      if (q.tic <= 0 || q.t <= 0) { // lo que queda, a partes iguales hasta apagarse
        const d = Math.round(q.t < 0.25 ? q.queda : q.queda * 0.5 / (q.t + 0.5));
        q.tic += 0.5; q.queda -= d; if (d > 0) this.golpear(e, d, 'quema');
      }
      if (q.t <= 0 || e.muerto) e.quema = null;
    }
    if (!f) return 1;
    if (Math.random() < dt * 14) this.vfx.emitir(e.pos.x, y, e.pos.z, { color: '#bfeeff', vel: 0.3, subida: -0.6, vida: 0.8, tam: 0.18, dispersion: e.radio * 1.6 });
    if ((f.t -= dt) <= 0) e.frio = null;
    return 1 - f.k;
  }

  _cancelarTelegrafo(e) {
    if (e.telegrafo) { this.vfx.quitar(e.telegrafo); e.telegrafo = null; }
    e.saltando = false;
    if (e.mira) { this.vfx.quitar(e.mira); e.mira = null; }
    if (e.modelo.userData.flecha) e.modelo.userData.flecha.visible = false;
    e.ataqueActual = null;
  }

  // Reflejo de orbes con la espada: el juego llama aquí al golpear con un tajo activo
  reflejarOrbes(pos, yaw, rango) {
    let n = 0;
    for (const o of this.orbes) {
      if (o.reflejado) continue;
      const dx = o.m.position.x - pos.x, dz = o.m.position.z - pos.z, dy = o.m.position.y - (pos.y + 1.2);
      if (Math.hypot(dx, dz, dy * 0.5) > rango) continue;
      if (o.origen && !o.origen.muerto) {
        o.reflejado = true;
        o.objetivo = o.origen;
        o.vel.multiplyScalar(-1.6);
        o.m.material.color.set(new THREE.Color(2.2, 1.6, 0.6));
        this.vfx.destello(o.m.position, '#ffe7a0', 2);
        n++;
      }
    }
    return n;
  }

  // Flechas en vuelo que un tajo activo parte en dos
  cortarFlechas(pos, rango) {
    let n = 0;
    for (const f of this.flechas) {
      if (f.clavada || Math.hypot(f.m.position.x - pos.x, f.m.position.z - pos.z, (f.m.position.y - pos.y - 1.2) * 0.6) > rango) continue;
      this.vfx.chispas(f.m.position, '#ffcf8a', 16);
      f.vida = 0; n++;
    }
    if (n && this.audio) this.audio.impactoMetal(false);
    return n;
  }

  _lanzarFlecha(e, apunta) {
    const m = crearFlecha(), alto = e.modelo.userData.altura || 2;
    m.position.set(e.pos.x + Math.sin(e.yaw) * 0.9, e.pos.y + alto * 0.74, e.pos.z + Math.cos(e.yaw) * 0.9);
    const vel = new THREE.Vector3(apunta.x - m.position.x, apunta.y - m.position.y, apunta.z - m.position.z).normalize().multiplyScalar(TIRO.vel);
    m.lookAt(m.position.x + vel.x, m.position.y + vel.y, m.position.z + vel.z);
    this.grupo.add(m);
    const tope = this._obstaculo(m.position, vel.clone().multiplyScalar(1 / TIRO.vel), TIRO.alcance); // dónde se clavará
    this.flechas.push({ m, vel, vida: TIRO.alcance / TIRO.vel, tope, origen: e, clavada: false, evitada: false, v: TIRO.vel, dano: TIRO.dano, ancho: 0.55 });
  }

  // El hacha sale de la mano, con la IA de las flechas: más lenta, más ancha y girando
  _lanzarHacha(e, apunta) {
    const an = e.modelo.userData.anim, m = crearHacha(an.obj); if (!m) return;
    const mano = an.huesos.RightHand; if (mano) mano.getWorldPosition(m.position); else m.position.set(e.pos.x, e.pos.y + 1.9, e.pos.z);
    const vel = new THREE.Vector3(apunta.x - m.position.x, apunta.y - m.position.y, apunta.z - m.position.z).normalize().multiplyScalar(HACHA.vel);
    m.lookAt(m.position.x + vel.x, m.position.y + vel.y, m.position.z + vel.z); this.grupo.add(m);
    const tope = this._obstaculo(m.position, vel.clone().multiplyScalar(1 / HACHA.vel), HACHA.alcance);
    this.flechas.push({ m, vel, vida: HACHA.alcance / HACHA.vel, tope, origen: e, clavada: false, evitada: false, v: HACHA.vel, dano: Math.round(HACHA.dano * (e.def.dano || 18) / 18), ancho: HACHA.ancho, giro: HACHA.giro });
  }

  _actualizarFlechas(dt, jugador) {
    for (let i = this.flechas.length - 1; i >= 0; i--) {
      const f = this.flechas[i], p = f.m.position;
      f.vida -= dt;
      if (f.vida > 0 && !f.clavada) {
        const ax = p.x, ay = p.y, az = p.z, jp = jugador.pos;
        const choca = f.tope <= f.v * dt;
        p.addScaledVector(f.vel, choca ? Math.max(0, f.tope) / f.v : dt);
        f.tope -= f.v * dt; if (f.giro) f.m.userData.gira.rotation.x += f.giro * dt;
        // altura de la flecha al pasar junto al jugador
        const l = Math.hypot(p.x - ax, p.z - az) || 1, k = Math.max(0, Math.min(1, ((jp.x - ax) * (p.x - ax) + (jp.z - az) * (p.z - az)) / (l * l))), y = ay + (p.y - ay) * k;
        if (distanciaTramo(jp, ax, az, p.x, p.z) < f.ancho && y > jp.y - 0.1 && y < jp.y + 1.95) {
          this.al.danarJugador(f.dano, f.origen.pos, 'flecha');
          this.vfx.chispas(p.set(jp.x, y, jp.z), '#ffb27a', 12);
          f.vida = 0;
        } else {
          // si iba a donde estaba el jugador al empezar la esquiva en curso, la esquiva ha sido perfecta
          if (!f.evitada && jugador.esquiva && this.al.esquivado && distanciaTramo(jugador.esquiva, ax, az, p.x, p.z) < f.ancho + 0.15) { f.evitada = true; this.al.esquivado(); }
          const suelo = this.alturaEn(p.x, p.z);
          if (choca || p.y < suelo) { if (p.y < suelo) p.y = suelo + 0.05; f.clavada = true; f.vida = 3; f.m.userData.estela.visible = false; if (f.giro) f.m.userData.gira.rotation.x = 1.9; this.vfx.chispas(p, '#c9a27a', 8); }
        }
      }
      if (f.vida <= 0) { this.grupo.remove(f.m); this.flechas.splice(i, 1); }
    }
  }

  // ¿Se puede estar en (x, z)? Sin agua ni un desnivel brusco desde donde está
  _pisable(e, x, z) {
    const h = this.alturaEn(x, z), d = Math.hypot(x - e.pos.x, z - e.pos.z) || 1;
    return Math.abs(h - this.alturaEn(e.pos.x, e.pos.z)) / d < 0.7 && !(this.E.aguaEn(this.esc, x, z) > h + 0.25);
  }

  // Metros hasta la primera pared, roca o loma en esa dirección (unitaria); Infinity si no hay nada antes de max
  _obstaculo(o, d, max) {
    const r = this.sdk && this.sdk.raycast({ x: o.x, y: o.y, z: o.z }, { x: d.x, y: d.y, z: d.z }, max);
    return r ? r.distancia : Infinity;
  }

  // ¿Hay una pared entre el enemigo y el jugador? Se mira 4 veces por segundo: no golpean a través de un muro, lo rodean
  _tapado(e, jp) {
    if (!this.nav) return false;
    if (!(this._reloj < e._tTapado)) {
      const dx = jp.x - e.pos.x, dz = jp.z - e.pos.z, l = Math.hypot(dx, dz);
      e._tTapado = this._reloj + 0.25;
      e._tapado = l > 0.8 && this._obstaculo({ x: e.pos.x, y: e.pos.y + 1.2, z: e.pos.z }, { x: dx / l, y: (jp.y - e.pos.y) / l, z: dz / l }, l - 0.4) < l - 0.4;
    }
    return e._tapado;
  }

  // Línea de tiro sin una loma, una roca ni un muro de por medio
  _tiroLibre(e, jp) {
    const y0 = e.pos.y + 1.6, y1 = jp.y + 1.1;
    for (let k = 1; k < 8; k++) if (this.alturaEn(e.pos.x + (jp.x - e.pos.x) * k / 8, e.pos.z + (jp.z - e.pos.z) * k / 8) > y0 + (y1 - y0) * k / 8) return false;
    const o = { x: e.pos.x, y: y0, z: e.pos.z }, d = this._tmp.set(jp.x - o.x, y1 - y0, jp.z - o.z), l = d.length();
    return this._obstaculo(o, d.multiplyScalar(1 / l), l) >= l - 0.8;
  }

  // --- Arquero ---
  _iaArquero(e, dt, jugador, dist, dx, dz) {
    const def = e.def, ud = e.modelo.userData, jp = jugador.pos, cara = Math.atan2(dx, dz);
    let velMov = 0;
    switch (e.estado) {
      case 'patrulla': {
        if (!e.objPatrulla || e.tEstado > 8) { const a = Math.random() * Math.PI * 2, x = e.home.x + Math.cos(a) * 4, z = e.home.z + Math.sin(a) * 4; e.tEstado = 0; e.objPatrulla = this._pisable(e, x, z) ? { x, z } : { x: e.home.x, z: e.home.z }; }
        if (this._mover(e, dt, e.objPatrulla.x, e.objPatrulla.z, def.vel) > 0.3) velMov = def.vel;
        if (dist < def.aggro) { e.estado = 'persigue'; e.tEstado = 0; e.espera = 0.8 + Math.random(); }
        break;
      }
      case 'persigue': {
        if (dist > def.aggro * 1.7) { e.estado = 'patrulla'; e.tEstado = 0; break; }
        // entre 11 y 24 m; si se le echan encima retrocede, pero sin alejarse de su puesto
        const nx = dx / (dist || 1), nz = dz / (dist || 1), lado = Math.sin(e.t * 0.5 + e.home.x) > 0 ? 1 : -1;
        let mx = -nz * lado * 0.45, mz = nx * lado * 0.45, v = def.velPersigue;
        if (dist < 11) { mx -= nx; mz -= nz; } else if (dist > 24) { mx += nx; mz += nz; }
        if (dist < 6) v *= 1.25;
        const l = Math.hypot(mx, mz) || 1, x = e.pos.x + mx / l * v * dt, z = e.pos.z + mz / l * v * dt;
        const lejosCasa = Math.hypot(x - e.home.x, z - e.home.z), antes = Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z);
        if ((lejosCasa < 16 || lejosCasa < antes) && this._pisable(e, e.pos.x + mx / l * 1.2, e.pos.z + mz / l * 1.2)) { e.pos.x = x; e.pos.z = z; velMov = v; }
        this._girarHacia(e, cara, dt, 7);
        if (e.tEstado > (e.espera || 1.4) && dist < def.rango + 6 && this._tiroLibre(e, jp)) {
          e.estado = 'prepara'; e.tEstado = 0;
          e.ataqueActual = { tipo: 'flecha', dur: TIRO.carga, x: jp.x, y: jp.y + 1.1, z: jp.z };
          e.telegrafo = this.vfx.telegrafo(jp.x, jp.z, { radio: 0.95, dur: TIRO.carga, color: '#ff5a2e' });
          e.mira = this.vfx.mira(TIRO.carga);
          if (this.audio) this.audio.tensar();
        }
        break;
      }
      case 'prepara': {
        const a = e.ataqueActual, fijada = e.tEstado > a.dur - TIRO.fija;
        if (!fijada) { a.x = jp.x; a.y = jp.y + 1.1; a.z = jp.z; this._girarHacia(e, cara, dt, 10); }
        if (e.telegrafo) e.telegrafo.obj.position.set(a.x, this.alturaEn(a.x, a.z) + 0.14, a.z);
        if (e.mira) e.mira.apuntar(e.pos.x, e.pos.y + ud.altura * 0.74, e.pos.z, a.x, a.y, a.z, fijada);
        if (ud.flecha) ud.flecha.visible = e.tEstado > 0.15;
        else ud.brazo.rotation.x = -Math.min(1, e.tEstado / a.dur) * 1.5;
        if (e.tEstado >= a.dur) {
          this._cancelarTelegrafo(e);
          this._lanzarFlecha(e, a);
          if (this.audio) this.audio.flecha();
          e.estado = 'recupera'; e.tEstado = 0;
        }
        break;
      }
      case 'recupera': {
        if (e.tEstado > 0.8) { e.estado = 'persigue'; e.tEstado = 0; e.espera = 1.1 + Math.random() * 1.3; ud.brazo.rotation.x = 0; }
        break;
      }
      case 'aturdido': {
        ud.cuerpo.rotation.x = -0.15;
        if (e.tEstado > 0.9) { ud.cuerpo.rotation.x = 0; e.estado = 'persigue'; e.tEstado = 0; e.espera = 1; }
        break;
      }
    }
    this._posar(e, dt, velMov);
  }

  _lanzarOrbe(e, objetivoPos, dano) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.8, 2.6), toneMapped: false }));
    const ud = e.modelo.userData;
    const cristal = ud.anim && ud.anim.huesos.Cristal; // el orbe nace en el bastón, salvo que tenga a su presa encima
    if (cristal && Math.hypot(objetivoPos.x - e.pos.x, objetivoPos.z - e.pos.z) > 3) cristal.getWorldPosition(m.position);
    else m.position.set(e.pos.x, e.pos.y + (ud.altura || 2) * 0.65, e.pos.z);
    const dir = this._tmp.set(objetivoPos.x - m.position.x, objetivoPos.y + 1.1 - m.position.y, objetivoPos.z - m.position.z).normalize();
    this.grupo.add(m);
    this.orbes.push({ m, vel: dir.clone().multiplyScalar(13), vida: 4.5, origen: e, dano: dano || 15, reflejado: false, objetivo: null });
  }

  _quitarOrbe(o) { this.grupo.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); }

  // jugador: { pos, iframes(), enAire }
  actualizar(dt, jugador, cam) {
    const jp = jugador.pos;
    this._reloj = (this._reloj || 0) + dt; this.heroe = jugador;
    const dtReal = dt;
    for (const e of this.lista) {
      dt = !e.muerto && (e.quema || e.frio) ? dtReal * this._efectos(e, dtReal) : dtReal; // entumecido, su tiempo corre más despacio
      e.t += dt; e.tEstado += dt;
      if (e.flash > 0) e.flash -= dt; if (e.marca > 0) e.marca -= dt;
      if (e.muerto) {
        e.tMuerto += dt;
        if (e.vuelo > 0) { e.vuelo = Math.max(0, e.vuelo - dt * 9); e.pos.y = this.alturaEn(e.pos.x, e.pos.z) + e.vuelo; } // abatida en el aire
        if (e.def.sello) { morirJefe(this, e, dt); continue; }
        const an = e.modelo.userData.anim;
        if (an) {
          // animación de muerte y, después, el cuerpo se hunde en el suelo
          if (!e._animMuerte) { e._animMuerte = true; an.reproducir('Death', { unaVez: true, reiniciar: true, fundido: 0.1 }); }
          an.actualizar(dt);
          const c = e.def.coloso; // a los colosos se los traga la tierra más despacio
          e.modelo.position.y = e.pos.y - Math.max(0, (e.tMuerto - (c ? 3.4 : 2.0)) / (c ? 3 : 1.2)) * (c ? e.modelo.userData.altura * 0.6 : 1.4);
          if (e.tMuerto > (c ? 6.4 : 3.2)) e.modelo.visible = false;
          const b = this._barras.get(e); if (b) b.g.visible = false;
          continue;
        }
        const k = Math.min(1, e.tMuerto / 1.2);
        e.modelo.position.y = e.pos.y - k * (e.tipo === 'guardian' ? 6 : 1.6);
        e.modelo.rotation.z = k * 0.6;
        if (e.tMuerto > 1.4) e.modelo.visible = false;
        const b = this._barras.get(e); if (b) b.g.visible = false;
        continue;
      }
      const dx = jp.x - e.pos.x, dz = jp.z - e.pos.z;
      const dist = Math.hypot(dx, dz);
      // Sin actualizar la IA lejos del jugador (rendimiento)
      const enFoco = this.foco && Math.hypot(e.pos.x - this.foco.x, e.pos.z - this.foco.z) < 70; // lo enseña una escena
      if (e.rival && e.def.bestia) { this._contra(e, dt, cam); continue; }
      if (e.def.reflejo) { iaReflejo(this, e, dt, jugador, dist, dx, dz); continue; }
      if (e.def.sello) { iaJefe(this, e, dt, jugador, dist, dx, dz); continue; }
      if (e.def.coloso && (dist <= 90 || e.estado !== 'dormido')) { iaColoso(this, e, dt, jugador, dist, dx, dz); continue; }
      if (dist > 90 && e.tipo !== 'guardian' && !(this.foco && e.tipo === 'dragon' && e.estado === 'dormido')) { // (la dragona ha de estar ya dormida cuando la enseñen)
        this._posar(e, dt, 0, dist > 140 && !enFoco); continue;
      }
      if (this.duelo && e !== this.duelo && e.tipo !== 'dragon' && !e.secuaz && this._apartarse(e, dt, dist)) { /* no se mete en el duelo */ }
      else if (e.meta && this._aMeta(e, dt, dist)) { /* a por su objetivo */ }
      else if (e.tipo === 'centinela' || e.def.ia === 'centinela') this._iaCentinela(e, dt, jugador, dist, dx, dz);
      else if (e.tipo === 'acolito') this._iaAcolito(e, dt, jugador, dist, dx, dz);
      else if (e.tipo === 'arquero') this._iaArquero(e, dt, jugador, dist, dx, dz);
      else if (e.tipo === 'lobo') this._iaLobo(e, dt, jugador, dist, dx, dz);
      else if (e.tipo === 'dragon') this._iaDragon(e, dt, jugador, dist, dx, dz);
      else if (e.def.fiera) iaFiera(this, e, dt, jugador, dist, dx, dz);
      else if (e.def.bestia) iaBestia(this, e, dt, jugador, dist, dx, dz);
      else this._iaGuardian(e, dt, jugador, dist, dx, dz);
      this._barra(e, cam, dist);
      if (e.campeon && dist < 60 && Math.random() < dt * 14) this.vfx.emitir(e.pos.x, e.pos.y + e.modelo.userData.altura * 0.5, e.pos.z, { color: e.color, vel: 0.5, subida: 1.3, vida: 1, tam: 0.2, dispersion: 1.1 });
    }
    dt = dtReal;
    this._actualizarOrbes(dt, jugador);
    this._actualizarFlechas(dt, jugador);
    this._actualizarBolas(dt, jugador);
    this._actualizarOndas(jugador);
    actualizarEfectos(this, dt, jugador);
    if (this.habilidades) this.habilidades.actualizar(dt);
    // separación sencilla entre enemigos
    for (let i = 0; i < this.lista.length; i++) for (let j = i + 1; j < this.lista.length; j++) {
      const a = this.lista[i], b = this.lista[j];
      if (a.muerto || b.muerto || a.def.sello || b.def.sello) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), min = a.radio + b.radio + 0.3;
      if (d < min && d > 1e-3) { const p = (min - d) * 0.5; a.pos.x -= dx / d * p; a.pos.z -= dz / d * p; b.pos.x += dx / d * p; b.pos.z += dz / d * p; }
    }
    for (const e of this.lista) if (!e.muerto) this._sujetar(e);
  }

  // Mientras pelea un jefe de Sello, los demás enemigos de alrededor huyen a los bordes y no molestan
  _apartarse(e, dt, dist) {
    const q = this.duelo, dx = e.pos.x - q.home.x, dz = e.pos.z - q.home.z, d = Math.hypot(dx, dz) || 1;
    if (d > 62) return false;
    if (e.estado !== 'patrulla') { this._cancelarTelegrafo(e); e.estado = 'patrulla'; e.tEstado = 0; e.objPatrulla = null; }
    const x = q.home.x + dx / d * 56, z = q.home.z + dz / d * 56, v = d < 54 && this._pisable(e, x, z) ? e.def.velPersigue || 4 : 0;
    if (v) this._mover(e, dt, x, z, v);
    this._posar(e, dt, v, dist > 140); return true;
  }

  _barra(e, cam, dist) {
    const b = this._barras.get(e);
    if (!b) return;
    const visible = dist < 30 && (e.vida < e.vidaMax || e.estado !== 'patrulla');
    b.g.visible = visible;
    if (!visible) return;
    b.g.position.set(e.pos.x, e.pos.y + e.modelo.userData.altura + 0.5, e.pos.z);
    b.g.quaternion.copy(cam.quaternion);
    b.barra.scale.x = Math.max(0.001, e.vida / e.vidaMax);
  }

  _mover(e, dt, objX, objZ, vel) {
    const total = Math.hypot(objX - e.pos.x, objZ - e.pos.z), p = this.nav && !sinNav(e) && total > 0.05 ? this.nav.guiar(e, e.pos, { x: objX, z: objZ }) : { x: objX, z: objZ };
    const dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz);
    if (d > 0.05) {
      const s = Math.min(d, vel * dt);
      e.pos.x += dx / d * s; e.pos.z += dz / d * s;
      this._girarHacia(e, Math.atan2(dx, dz), dt, 6);
    }
    return d > 0.05 ? total : 0;
  }

  // Tras moverlos (persecuciones, retrocesos, saltos, embestidas y empujones): nadie atraviesa casas ni muros
  _sujetar(e) {
    const a = e._antes || (e._antes = { x: e.pos.x, y: 0, z: e.pos.z });
    if (this.nav && !sinNav(e)) {
      if (Math.hypot(e.pos.x - a.x, e.pos.z - a.z) > 3) e._yNav = null; // lo han recolocado
      else if (e.pos.x !== a.x || e.pos.z !== a.z || e._yNav === undefined) {
        a.y = e._yNav ?? this.alturaEn(a.x, a.z);
        const x = e.pos.x, z = e.pos.z;
        e._yNav = this.nav.sujetar(e.pos, a);
        if (x !== e.pos.x || z !== e.pos.z) { e.modelo.position.x = e.pos.x; e.modelo.position.z = e.pos.z; }
      }
    }
    a.x = e.pos.x; a.z = e.pos.z;
  }

  // Suelo bajo un enemigo: el relieve, salvo que la malla diga que está en un puente, una escalera o una cueva
  _suelo(e) {
    const h = this.alturaEn(e.pos.x, e.pos.z), y = e._yNav;
    return this.nav && y != null && Math.abs(y - h) > 0.35 ? this.sdk.alturaSueloBajo(e.pos.x, y + 0.3, e.pos.z).altura : h;
  }

  _girarHacia(e, yawObj, dt, k) {
    let d = ((yawObj - e.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    e.yaw += d * (1 - Math.exp(-k * dt));
  }

  _posar(e, dt, velMov, lejos) {
    const flot = e.tipo === 'acolito' && !e.animado ? 1.2 + Math.sin(e.t * 2) * 0.25 : (e.vuelo || 0);
    e.pos.y = this._suelo(e) + flot;
    e.modelo.position.copy(e.pos);
    e.modelo.rotation.y = e.yaw;
    const ud = e.modelo.userData;
    if (ud.piernas) {
      const s = Math.sin(e.t * (e.tipo === 'guardian' ? 2.5 : 7)) * Math.min(0.5, velMov * 0.12);
      ud.piernas[0].rotation.x = s; ud.piernas[1].rotation.x = -s;
    }
    if (ud.fragmentos) ud.fragmentos.rotation.y += dt * 1.6;
    if (ud.anim) this._animar(e, dt, lejos);
    // destello rojo-blanco al recibir daño
    const f = e.flash > 0;
    if (f !== e._flashAplicado) {
      e._flashAplicado = f;
      e.modelo.traverse(o => { if (o.isMesh && o.material && o.material.emissive && !o.userData.esEscudo) { if (f) { o.userData._em = o.material; o.material = o.material.clone(); o.material.emissive.set('#ffffff'); o.material.emissiveIntensity = 0.8; } else if (o.userData._em) { o.material.dispose(); o.material = o.userData._em; o.userData._em = null; } } });
    }
  }

  // Elige el clip del modelo animado según el estado de la IA. Los ataques se sincronizan con el telegrafiado: el
  // clip arranca de forma que el impacto (MODELOS[..].golpe) coincida con el final de la carga.
  _animar(e, dt, lejos) {
    const an = e.modelo.userData.anim;
    // velocidad real (suavizada) a partir del desplazamiento
    if (e._px != null && dt > 0) { const v = Math.hypot(e.pos.x - e._px, e.pos.z - e._pz) / dt; e._vel = (e._vel || 0) + (Math.min(v, 12) - (e._vel || 0)) * Math.min(1, dt * 8); }
    e._px = e.pos.x; e._pz = e.pos.z;
    if (lejos) return; // fuera de la vista: sin coste de esqueleto
    if (e.tipo === 'dragon' || e.def.fiera || e.def.sello || e.def.bestia || e.def.reflejo) { an.actualizar(dt); return; } // sus clips los elige su IA
    if (e._animBloqueo > 0) e._animBloqueo -= dt;
    const def = an.def;
    const nuevo = e._animEstado !== e.estado;
    e._animEstado = e.estado;
    if (e.estado === 'prepara') {
      if (nuevo && e.ataqueActual) {
        const { clip, golpe } = e.ataqueActual.tipo === 'hacha' ? def.lanza : { clip: def.ataque, golpe: def.golpe }, tGolpe = an.duracion(clip) * golpe, dur = e.ataqueActual.dur;
        let vel = 1, desde = tGolpe - dur;
        if (desde < 0) { vel = tGolpe / dur; desde = 0; }
        an.reproducir(clip, { unaVez: true, reiniciar: true, desde, velocidad: vel, fundido: 0.12 });
        e._animBloqueo = 0;
      }
    } else if (e.estado === 'ataca' || e.estado === 'recupera') {
      // el clip de ataque sigue su curso (impacto y vuelta a la guardia)
    } else if (e.estado === 'aturdido') {
      if (nuevo) { an.reproducir('Hit', { unaVez: true, reiniciar: true, fundido: 0.06 }); e._animBloqueo = 0.5; }
    } else if (!(e._animBloqueo > 0)) {
      const v = e._vel || 0;
      if (def.cuadrupedo && v > 4.2) an.reproducir('Run', { velocidad: THREE.MathUtils.clamp(v / 7, 0.7, 1.5) });
      else if (def.marcha && v > 0.35) { // m/s a los que sus pies no patinan
        const M = def.marcha, k = e.modelo.scale.x || 1, corre = v / k > (an.nombre === 'run' ? M.corre * 0.85 : M.corre);
        an.reproducir(corre ? 'run' : 'Walk', { velocidad: THREE.MathUtils.clamp(v / k / (corre ? M.correr : M.andar), 0.45, 2.2) });
      } else if (v > 0.35) an.reproducir('Walk', { velocidad: THREE.MathUtils.clamp(v / (def.cuadrupedo ? 2.4 : 2.0), 0.6, 2.2) });
      else an.reproducir('Idle', { velocidad: 1 });
    }
    an.actualizar(dt);
  }

  // --- Lobos ---
  _iaLobo(e, dt, jugador, dist, dx, dz) {
    const def = e.def, jp = jugador.pos;
    let velMov = 0;
    const manada = this.lista.filter(q => q.manada === e.manada && !q.muerto);
    switch (e.estado) {
      case 'patrulla': {
        if (!e.objPatrulla || e.tEstado > 7) { const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 5; e.objPatrulla = { x: e.home.x + Math.cos(a) * r, z: e.home.z + Math.sin(a) * r }; e.tEstado = 0; }
        const lejosCasa = Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z) > 12;
        this._mover(e, dt, e.objPatrulla.x, e.objPatrulla.z, lejosCasa ? 6 : def.vel);
        this._buscarPresa(e, manada, dt, dist);
        // si uno te ve, va toda la manada
        if (dist < def.aggro) { for (const q of manada) if (q.estado === 'patrulla') { q.estado = 'persigue'; q.tEstado = 0; q.espera = 0.6 + Math.random() * 1.6; } if (this.audio && this.audio.aullido) this.audio.aullido(); }
        break;
      }
      case 'caza': this._cazar(e, manada, dt, dist); break;
      case 'persigue': {
        const c0 = e.centro || e.home; // si estaban cazando, su terreno es donde te vieron
        if (dist > def.aggro * 2 || Math.hypot(e.pos.x - c0.x, e.pos.z - c0.z) > 48) { e.estado = 'patrulla'; e.tEstado = 0; e.objPatrulla = null; e.centro = null; break; }
        // cada uno ocupa su sitio en un corro que gira alrededor del jugador
        const a = manada.indexOf(e) / manada.length * Math.PI * 2 + this._tCorro(e.manada), ox = jp.x + Math.sin(a) * LOBO.ronda, oz = jp.z + Math.cos(a) * LOBO.ronda;
        const d = Math.hypot(ox - e.pos.x, oz - e.pos.z);
        if (d > 0.4) this._mover(e, dt, ox, oz, d > 4 ? def.velPersigue : Math.min(def.velPersigue, 2 + d * 1.6));
        if (d < 2.5) this._girarHacia(e, Math.atan2(dx, dz), dt, 9);
        const ocupado = manada.some(q => q !== e && q.estado === 'prepara');
        if (!ocupado && dist < def.rango + 1 && e.tEstado > (e.espera || 1) && !this._tapado(e, jp)) {
          e.estado = 'prepara'; e.tEstado = 0;
          e.ataqueActual = { tipo: 'salto', dur: LOBO.carga + LOBO.salto, x: jp.x, z: jp.z, x0: e.pos.x, z0: e.pos.z };
          e.telegrafo = this.vfx.telegrafo(jp.x, jp.z, { radio: LOBO.radio, dur: LOBO.carga + LOBO.salto, color: '#ff4a3a' });
        }
        break;
      }
      case 'prepara': {
        const a = e.ataqueActual;
        this._girarHacia(e, Math.atan2(a.x - e.pos.x, a.z - e.pos.z), dt, 14);
        if (e.tEstado > LOBO.carga) {
          e.saltando = true;
          const k = Math.min(1, (e.tEstado - LOBO.carga) / LOBO.salto);
          e.pos.x = a.x0 + (a.x - a.x0) * k; e.pos.z = a.z0 + (a.z - a.z0) * k; e.vuelo = Math.sin(k * Math.PI) * 0.9;
        }
        if (e.tEstado >= a.dur) {
          this._cancelarTelegrafo(e); e.vuelo = 0;
          this._golpeZona(e, jugador, a.x, a.z, LOBO.radio + 0.1, null, def.dano, 'mordisco');
          if (this.audio) this.audio.grunido();
          e.estado = 'recupera'; e.tEstado = 0;
        }
        break;
      }
      case 'recupera': if (e.tEstado > 0.75) { e.estado = 'persigue'; e.tEstado = 0; e.espera = 1.6 + Math.random() * 1.6; } break;
      case 'aturdido': e.vuelo = 0; if (e.tEstado > 0.55) { e.estado = 'persigue'; e.tEstado = 0; e.espera = 0.9 + Math.random(); } break;
    }
    this._posar(e, dt, velMov);
  }

  // Cada tanto, si no andas cerca, la manada sale a por el animal más próximo
  _buscarPresa(e, manada, dt, dist) {
    if (!this.fauna || manada[0] !== e) return;
    const t = (this._tCaza.get(e.manada) ?? 8 + Math.random() * 20) - dt, [a, b] = CACERIA.cada; this._tCaza.set(e.manada, t);
    if (t > 0) return;
    this._tCaza.set(e.manada, a + Math.random() * (b - a));
    const presa = dist > 24 && manada.every(q => q.estado === 'patrulla') && this.fauna.presa(e.home.x, e.home.z, ['cierva', 'corzo', 'conejo', 'liebre'], CACERIA.alcance, q => !this.vedado(q.x, q.z));
    if (!presa) return;
    this.cazas.set(e.manada, { presa, t: 0, corre: false, come: false });
    for (const q of manada) { q.estado = 'caza'; q.tEstado = 0; }
    if (dist < 80 && this.audio && this.audio.aullido) this.audio.aullido();
  }

  // Persecución: cada lobo abre un poco por su lado. Si te ven, o atacas a uno, sueltan la presa y van a por ti
  _cazar(e, manada, dt, dist) {
    const c = this.cazas.get(e.manada), P = c && c.presa, guia = manada.find(q => q.estado === 'caza') === e, i = manada.indexOf(e);
    const acabar = estado => { this.cazas.delete(e.manada); for (const q of manada) if (q.estado === 'caza') { q.estado = estado; q.tEstado = 0; q.objPatrulla = null; if (estado === 'persigue') { q.espera = 0.8 + Math.random() * 1.6; q.centro = { x: q.pos.x, z: q.pos.z }; } } };
    if (!c) { acabar('patrulla'); return; }
    if (dist < (c.come ? CACERIA.venComiendo : CACERIA.ven) || manada.some(q => q.estado !== 'caza')) {
      const salvada = c.corre && !c.come && c.t > 0.8 && P.estado !== 'caido'; acabar('persigue');
      if (salvada && this.al.salvada) this.al.salvada(P, e); return;
    }
    const L = P.m.C.largo * P.m.tam;
    if (c.come) {
      const a = i / manada.length * Math.PI * 2, R = L * 0.35 + 0.95, x = P.x + Math.sin(a) * R, z = P.z + Math.cos(a) * R;
      if (Math.hypot(x - e.pos.x, z - e.pos.z) > 0.35) this._mover(e, dt, x, z, 2.4); else this._girarHacia(e, Math.atan2(P.x - e.pos.x, P.z - e.pos.z), dt, 6);
      if (guia && (c.t += dt) > CACERIA.come) acabar('patrulla');
      return;
    }
    const d = Math.hypot(P.x - e.pos.x, P.z - e.pos.z), abre = Math.min(3.5, d * 0.25) * (i - 1), k = Math.atan2(P.x - e.pos.x, P.z - e.pos.z) + Math.PI / 2;
    if (!c.corre && (d < P.m.C.susto * 0.9 || P.estado === 'huye')) { c.corre = true; c.t = 0; } // se acercan al trote; cuando los ve, a correr
    if (c.corre) this.fauna.acosar(P, e, e.pos);
    let x = P.x + Math.sin(k) * abre, z = P.z + Math.cos(k) * abre;
    if (d > 3) { // rodeando rocas, muros y agua
      if ((e._tRumbo = (e._tRumbo || 0) - dt) <= 0) { e._tRumbo = 0.2; e._rumbo = this.fauna.rumbo({ x: e.pos.x, z: e.pos.z, m: LOMO }, Math.atan2(x - e.pos.x, z - e.pos.z)); }
      x = e.pos.x + Math.sin(e._rumbo) * 3; z = e.pos.z + Math.cos(e._rumbo) * 3;
    }
    this._mover(e, dt, x, z, c.corre ? this.fauna.velCaza(P, CACERIA.vel) : 5);
    if (d < 0.9 + L * 0.35 && P.estado !== 'caido') { this.fauna.abatir(P); c.come = true; c.t = 0; e._animEstado = null; if (dist < 60 && this.audio) this.audio.grunido(); return; }
    if (guia && ((c.t += dt) > (c.corre ? CACERIA.dura : CACERIA.acecha) || (c.corre && d > 48) || this.vedado(P.x, P.z) || P.estado === 'caido')) acabar('patrulla');
  }

  // Ángulo del corro de una manada: gira despacio y cambia de sentido
  _tCorro(manada) { return Math.sin((this._reloj || 0) * 0.23 + (manada || 0)) * 2.6; }

  // --- Brasa, la última dragona ---
  _iaDragon(e, dt, jugador, dist, dx, dz) {
    const an = e.modelo.userData.anim, jp = jugador.pos, furia = e.vida < e.vidaMax * 0.5, casa = Math.hypot(jp.x - e.home.x, jp.z - e.home.z);
    const clip = (n, o) => an && an.reproducir(n, o), pasar = s => { e.estado = s; e.tEstado = 0; }, cara = Math.atan2(dx, dz);
    if (e.estado === 'patrulla' || e.estado === 'aturdido') pasar('dormido');
    if (e.vuelo == null) e.vuelo = 0;
    if (e.estado !== 'dormido' && casa > DRAGON.abandona) {
      this._cancelarTelegrafo(e); e.vida = e.vidaMax; e.vuelo = 0; e.pos.copy(e.home); e.tDormido = 0; pasar('dormido');
    }
    switch (e.estado) {
      case 'dormido': {
        clip('Sit', { unaVez: true, fundido: 0.5 });
        if (dist < 40 && Math.random() < dt * 6) this.vfx.emitir(e.pos.x + Math.sin(e.yaw) * 3.4, e.pos.y + 2.6, e.pos.z + Math.cos(e.yaw) * 3.4, { color: '#8a7a70', vel: 0.3, subida: 1, vida: 2, tam: 0.6 });
        if (dist < e.def.aggro || e.tDormido > 50) { e.tDormido = 0; e.golpes = 0; pasar('despierta'); clip('Attack', { unaVez: true, fundido: 0.35, velocidad: 0.7 }); if (this.audio) this.audio.rugido(); if (this.al.golpeJefe) this.al.golpeJefe('rugido'); }
        break;
      }
      case 'despierta': this._girarHacia(e, cara, dt, 3); if (e.tEstado > 1.7) pasar('persigue'); break;
      case 'persigue': {
        if (dist > 7) { this._mover(e, dt, jp.x, jp.z, e.def.velPersigue); clip('Walk', { velocidad: 1.5 }); } else { this._girarHacia(e, cara, dt, 3.5); clip('Idle'); }
        if (e.tEstado < (furia ? 0.7 : 1.1)) break;
        if (e.golpes >= 3) { e.golpes = 0; pasar('despega'); clip('TakeOff', { unaVez: true, fundido: 0.15 }); this.vfx.onda(e.pos.x, e.pos.z, { radio: 9, dur: 0.6, color: '#ffb27a' }); break; }
        if (dist > e.def.rango) break;
        e.yaw = cara; e.golpes = (e.golpes || 0) + 1;
        const cerca = dist < 7.5, dur = cerca ? (furia ? 0.75 : 0.95) : (furia ? 1.0 : 1.25);
        e.ataqueActual = cerca ? { tipo: 'mordisco', dur, radio: 7.4, arco: 0.75 } : { tipo: 'aliento', dur, radio: 16, arco: 0.4 };
        e.telegrafo = this.vfx.telegrafo(e.pos.x, e.pos.z, { radio: e.ataqueActual.radio, arco: e.ataqueActual.arco * 2, yaw: e.yaw, dur, color: '#ff5a1e' });
        pasar('prepara'); clip(cerca ? 'Bite' : 'Attack', { unaVez: true, reiniciar: true, fundido: 0.12, velocidad: cerca ? 0.475 / dur : 0.6 / dur });
        if (!cerca && this.audio) this.audio.carga();
        break;
      }
      case 'prepara': {
        const a = e.ataqueActual;
        if (a.tipo === 'aliento' && Math.random() < dt * 40) this.vfx.emitir(...this._boca(e), { color: '#ffb04a', vel: 1.5, vida: 0.4, tam: 0.4 });
        if (e.tEstado < a.dur) break;
        this._cancelarTelegrafo(e); e.ataqueActual = a;
        if (a.tipo === 'mordisco') { this._golpeZona(e, jugador, e.pos.x, e.pos.z, a.radio, a.arco, e.def.dano, 'barrido'); if (this.audio) this.audio.grunido(); pasar('recupera'); e.expuesta = 1.1; }
        else { e.tFuego = 0; if (this.audio) this.audio.fuego(); pasar('escupe'); }
        break;
      }
      case 'escupe': {
        const a = e.ataqueActual, p = this._boca(e), s = Math.sin(e.yaw), c = Math.cos(e.yaw);
        for (let k = 0; k < 3; k++) this.vfx.emitir(...p, { n: 2, color: k ? '#ff7a1e' : '#ffd36a', dir: this._tmp.set(s, -0.16, c), vel: 19, abanico: 9, vida: 0.75, tam: 1.3 });
        e.tFuego -= dt;
        if (e.tFuego <= 0) { e.tFuego = 0.32; this._golpeZona(e, jugador, e.pos.x, e.pos.z, a.radio, a.arco, 9, 'fuego'); }
        if (e.tEstado > 1.15) { pasar('recupera'); e.expuesta = 1.3; clip('Idle', { fundido: 0.3 }); }
        break;
      }
      case 'recupera': if (e.tEstado > 0.4 && e.expuesta < 2) clip('Idle', { fundido: 0.3 }); if (e.tEstado > e.expuesta) pasar('persigue'); break;
      case 'despega': {
        e.vuelo = DRAGON.altura * Math.min(1, Math.max(0, e.tEstado - 0.35) / 1.1) ** 0.8;
        if (e.tEstado > 1.5) { pasar('vuela'); e.bolas = 0; e.tBola = 0.6; e.ang = Math.atan2(e.pos.x - e.home.x, e.pos.z - e.home.z); }
        break;
      }
      case 'vuela': {
        clip('Flap', { velocidad: 1, fundido: 0.25 });
        e.ang += dt * 0.55; e.vuelo = DRAGON.altura + Math.sin(e.t * 1.7) * 0.5;
        const x = e.home.x + Math.sin(e.ang) * 14, z = e.home.z + Math.cos(e.ang) * 14;
        this._mover(e, dt, x, z, 9.5); this._girarHacia(e, cara, dt, 5);
        e.tBola -= dt;
        if (e.tBola <= 0) {
          if (e.bolas < DRAGON.bolas + (furia ? 2 : 0)) { e.bolas++; e.tBola = furia ? 0.85 : 1.15; this._lanzarBola(e, jp); }
          else if (furia && !e.paso) {
            // pasada rasante: cruza por encima de ti dejando una franja en llamas; después, más bolas y el picado
            const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, largo = L + 15;
            e.paso = true; e.ataqueActual = { tipo: 'pasada', dur: 1.25, x0: e.pos.x, z0: e.pos.z, ux, uz, largo, y0: e.vuelo };
            e.telegrafo = this.vfx.telegrafoRecto(e.pos.x, e.pos.z, { largo, ancho: 6, yaw: cara, dur: 1.25, color: '#ff5a1e' });
            pasar('pasada'); clip('Glide', { fundido: 0.3 }); if (this.audio) this.audio.rugido();
          } else { e.paso = false; e.ataqueActual = { tipo: 'picado', dur: 1.35, x: jp.x, z: jp.z, x0: e.pos.x, z0: e.pos.z, y0: e.vuelo }; e.telegrafo = this.vfx.telegrafo(jp.x, jp.z, { radio: 5.2, dur: 1.35, color: '#ff3a1e' }); pasar('picado'); clip('Glide', { fundido: 0.2 }); if (this.audio) this.audio.rugido(); }
        }
        break;
      }
      case 'pasada': {
        const a = e.ataqueActual, cruza = 1.0, k = (e.tEstado - a.dur) / cruza;
        this._girarHacia(e, Math.atan2(a.ux, a.uz), dt, 9); e.vuelo = a.y0 + (4 - a.y0) * Math.min(1, e.tEstado / a.dur);
        if (k < 0) { if (Math.random() < dt * 40) this.vfx.emitir(...this._boca(e), { color: '#ffb04a', vel: 1.5, vida: 0.4, tam: 0.5 }); break; }
        if (e.telegrafo) { this.vfx.quitar(e.telegrafo); e.telegrafo = null; if (this.audio) this.audio.fuego(); }
        const s = Math.min(1, k) * a.largo; e.pos.x = a.x0 + a.ux * s; e.pos.z = a.z0 + a.uz * s;
        const y = this.alturaEn(e.pos.x, e.pos.z);
        for (let q = 0; q < 5; q++) { const w = (Math.random() - 0.5) * 6; this.vfx.emitir(e.pos.x + a.uz * w, y + 0.4, e.pos.z - a.ux * w, { color: q % 2 ? '#ff7a1e' : '#ffd36a', vel: 0.8, subida: 3, vida: 1.1, tam: 1.1 }); }
        const px = jp.x - a.x0, pz = jp.z - a.z0, avance = px * a.ux + pz * a.uz, lado = Math.abs(px * a.uz - pz * a.ux);
        if (!a.dado && lado < 3 && Math.abs(avance - s) < 2.4 && jp.y - y < 5) { a.dado = true; this.al.danarJugador(24, e.pos, 'fuego'); }
        if (k < 1) break;
        e.ang = Math.atan2(e.pos.x - e.home.x, e.pos.z - e.home.z); e.bolas = DRAGON.bolas; e.tBola = 0.9; pasar('vuela');
        break;
      }
      case 'picado': {
        const a = e.ataqueActual, k = Math.min(1, e.tEstado / a.dur), s = k * k;
        e.pos.x = a.x0 + (a.x - a.x0) * s; e.pos.z = a.z0 + (a.z - a.z0) * s; e.vuelo = a.y0 * (1 - s); this._girarHacia(e, Math.atan2(a.x - a.x0, a.z - a.z0), dt, 9);
        if (k < 1) break;
        this._cancelarTelegrafo(e); e.vuelo = 0;
        this._golpeZona(e, jugador, a.x, a.z, 5.3, null, 28, 'aplastar');
        this.vfx.onda(a.x, a.z, { radio: 8, dur: 0.45, color: '#ff7a2a' });
        this.vfx.emitir(a.x, e.pos.y + 0.4, a.z, { n: 70, color: '#c9a27a', vel: 9, vida: 1, tam: 0.5, gravedad: 9, dispersion: 3 });
        if (this.audio) this.audio.onda(); if (this.al.golpeJefe) this.al.golpeJefe('picado');
        pasar('recupera'); e.expuesta = 2.9; clip('Land', { unaVez: true, fundido: 0.08, velocidad: 0.8 });
        break;
      }
    }
    this._posar(e, dt, 0);
  }

  _boca(e) { return [e.pos.x + Math.sin(e.yaw) * 3.3, e.pos.y + 3.4, e.pos.z + Math.cos(e.yaw) * 3.3]; }

  // Bola de fuego: tarda 1,1 s en caer donde estaba el jugador; la tapa un círculo de aviso
  _lanzarBola(e, jp) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.2, 0.3), toneMapped: false })), [x, y, z] = this._boca(e);
    m.position.set(x, y, z); this.grupo.add(m);
    this.bolas.push({ m, e, x0: x, y0: y, z0: z, x: jp.x, y: this.alturaEn(jp.x, jp.z), z: jp.z, t: 0, dur: 1.1, aviso: this.vfx.telegrafo(jp.x, jp.z, { radio: 2.5, dur: 1.1, color: '#ff6a1e' }) });
    if (this.audio) this.audio.lanza();
  }

  _actualizarBolas(dt, jugador) {
    for (let i = this.bolas.length - 1; i >= 0; i--) {
      const b = this.bolas[i], k = Math.min(1, (b.t += dt) / b.dur);
      b.m.position.set(b.x0 + (b.x - b.x0) * k, b.y0 + (b.y - b.y0) * k + Math.sin(k * Math.PI) * 1.5, b.z0 + (b.z - b.z0) * k);
      if (b.roca) { b.m.position.y = b.y0 + (b.y - b.y0) * k * k; b.m.rotation.x += dt * 4; }
      this.vfx.emitir(b.m.position.x, b.m.position.y, b.m.position.z, { color: b.roca ? '#b8956a' : '#ff8a2a', vel: 0.8, vida: 0.4, tam: 0.6 });
      if (k < 1) continue;
      this._golpeZona(b.e, jugador, b.x, b.z, 2.6, null, b.roca ? 20 : 15, b.roca ? 'tajo' : 'fuego');
      this.vfx.emitir(b.x, b.y + 0.4, b.z, { n: 40, color: b.roca ? '#c9a27a' : '#ff9a3a', vel: 7, subida: 2, vida: 0.8, tam: 0.5, gravedad: 5 });
      if (this.audio) this.audio.impactoCarne();
      this.vfx.quitar(b.aviso); this.grupo.remove(b.m); if (!b.roca) { b.m.geometry.dispose(); b.m.material.dispose(); } this.bolas.splice(i, 1);
    }
  }

  // --- Centinela ---
  _iaCentinela(e, dt, jugador, dist, dx, dz) {
    const def = e.def;
    let velMov = 0;
    const ud = e.modelo.userData;
    switch (e.estado) {
      case 'patrulla': {
        if (!e.objPatrulla || e.tEstado > 6) {
          const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 7;
          e.objPatrulla = { x: e.home.x + Math.cos(a) * r, z: e.home.z + Math.sin(a) * r }; e.tEstado = 0;
        }
        if (e.distraido) { // de espaldas y sin moverse: solo se entera si te ve de frente o te tiene encima
          const g = Math.atan2(dx, dz) - e.yaw; e.modelo.rotation.y = e.yaw; if (dist < 1.1 || (dist < 9 && Math.cos(g) > 0.4)) { e.distraido = false; e.estado = 'persigue'; e.tEstado = 0; }
          break;
        }
        const d = this._mover(e, dt, e.objPatrulla.x, e.objPatrulla.z, def.vel);
        velMov = d > 0.3 ? def.vel : 0;
        if (dist < def.aggro) { e.estado = 'persigue'; e.tEstado = 0; }
        break;
      }
      case 'persigue': {
        if (dist > def.aggro * 2.2 || Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z) > 45) { e.estado = 'patrulla'; e.tEstado = 0; break; }
        const tapado = dist < def.rango * 1.5 && this._tapado(e, jugador.pos);
        if (dist > def.rango * 0.85 || tapado) { this._mover(e, dt, jugador.pos.x, jugador.pos.z, def.velPersigue); velMov = def.velPersigue; }
        else this._girarHacia(e, Math.atan2(dx, dz), dt, 8);
        if (ud.anim && ud.anim.def.lanza && dist > HACHA.desde && dist < HACHA.hasta && e.t > (e.tHacha ?? (e.tHacha = e.t + 0.6 + Math.random() * 2)) && this._tiroLibre(e, jugador.pos)) {
          const jp = jugador.pos; e.estado = 'prepara'; e.tEstado = 0; velMov = 0; e.tHacha = e.t + HACHA.cada[0] + Math.random() * (HACHA.cada[1] - HACHA.cada[0]);
          e.ataqueActual = { tipo: 'hacha', dur: HACHA.carga, x: jp.x, y: jp.y + 1.1, z: jp.z };
          e.telegrafo = this.vfx.telegrafo(jp.x, jp.z, { radio: 0.95, dur: HACHA.carga, color: '#ff5a2e' }); e.mira = this.vfx.mira(HACHA.carga);
          break;
        }
        if (dist < def.rango && !tapado && e.tEstado > 0.35) {
          e.estado = 'prepara'; e.tEstado = 0;
          const dur = def.carga || 0.95;
          e.ataqueActual = { tipo: 'tajo', dur };
          this._telegrafoTajo(e, dur);
          e.encadenado = false;
        }
        break;
      }
      case 'prepara': {
        if (e.ataqueActual.tipo === 'hacha') {
          const a = e.ataqueActual, fijada = e.tEstado > a.dur - HACHA.fija, jp = jugador.pos;
          if (!fijada) { a.x = jp.x; a.y = jp.y + 1.1; a.z = jp.z; this._girarHacia(e, Math.atan2(dx, dz), dt, 10); }
          if (e.telegrafo) e.telegrafo.obj.position.set(a.x, this.alturaEn(a.x, a.z) + 0.14, a.z);
          if (e.mira) e.mira.apuntar(e.pos.x, e.pos.y + ud.altura * 0.8, e.pos.z, a.x, a.y, a.z, fijada);
          if (e.tEstado >= a.dur) { this._cancelarTelegrafo(e); this._lanzarHacha(e, a); if (this.audio) this.audio.flecha(); e.estado = 'recupera'; e.tEstado = 0; }
          break;
        }
        // carga el arma hacia atrás (alzada) mientras el sector se llena
        const k = Math.min(1, e.tEstado / e.ataqueActual.dur);
        ud.brazo.rotation.x = -k * 2.6;
        if (e.telegrafo) { e.telegrafo.obj.position.x = e.pos.x; e.telegrafo.obj.position.z = e.pos.z; e.telegrafo.obj.rotation.y = e.yaw; }
        if (e.tEstado >= e.ataqueActual.dur) {
          e.estado = 'ataca'; e.tEstado = 0;
          this.vfx.quitar(e.telegrafo); e.telegrafo = null;
          // impacto: sector delante del centinela
          this._golpeZona(e, jugador, e.pos.x, e.pos.z, (def.radioTajo || 3.6) + 0.2, Math.PI * 0.33, def.dano || 18, 'tajo');
          this.vfx.chispas(this._tmp.set(e.pos.x + Math.sin(e.yaw) * 2.2, e.pos.y + 0.3, e.pos.z + Math.cos(e.yaw) * 2.2), '#ffb347', 14);
          if (this.audio) { if (e.tipo === 'bestia') this.audio.grunido(); else this.audio.impactoMetal(true); }
        }
        break;
      }
      case 'ataca': {
        ud.brazo.rotation.x += (0.6 - ud.brazo.rotation.x) * Math.min(1, dt * 25);
        if (e.tEstado > 0.25) {
          e.tEstado = 0;
          if (e.campeon && !e.encadenado && dist < def.rango * 1.4) {
            // segundo tajo del campeón: más rápido y de cara al jugador
            e.encadenado = true; e.estado = 'prepara'; e.yaw = Math.atan2(dx, dz);
            e.ataqueActual = { tipo: 'tajo', dur: 0.62 };
            this._telegrafoTajo(e, 0.62);
          } else e.estado = 'recupera';
        }
        break;
      }
      case 'recupera': { // ventana de castigo
        ud.brazo.rotation.x += (0.3 - ud.brazo.rotation.x) * Math.min(1, dt * 3);
        ud.cuerpo.rotation.x = 0.18;
        if (e.tEstado > 1.15) { ud.cuerpo.rotation.x = 0; e.estado = 'persigue'; e.tEstado = 0; }
        break;
      }
      case 'aturdido': {
        ud.cuerpo.rotation.x = -0.15;
        if (e.tEstado > 0.45) { ud.cuerpo.rotation.x = 0; e.estado = 'persigue'; e.tEstado = 0.2; }
        break;
      }
    }
    if (e.estado !== 'prepara' && e.estado !== 'ataca' && e.estado !== 'recupera') ud.brazo.rotation.x += (-0.2 - ud.brazo.rotation.x) * Math.min(1, dt * 5);
    this._posar(e, dt, velMov);
  }

  // Golpe en sector (arco = semiángulo, null = círculo) alrededor de (x, z). Si el jugador ya no está dentro pero lo
  // estaba al empezar la esquiva en curso (jugador.esquiva), la esquiva ha sido perfecta.
  _golpeZona(e, jugador, x, z, radio, arco, dano, tipo) {
    const dentro = p => {
      if (Math.hypot(p.x - x, p.z - z) >= radio) return false;
      if (arco == null) return true;
      const d = Math.atan2(p.x - x, p.z - z) - e.yaw;
      return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < arco;
    };
    const C = this.contra; if (C) { this.contra = null; this._golpeZona(e, this.heroe, x, z, radio, arco, dano, tipo); this.contra = C; } // también a ti, si estás en medio
    if (dentro(jugador.pos)) this.al.danarJugador(dano, e.pos, tipo);
    else if (jugador.esquiva && this.al.esquivado && dentro(jugador.esquiva)) this.al.esquivado();
  }

  _telegrafoTajo(e, dur) {
    e.telegrafo = this.vfx.telegrafo(e.pos.x, e.pos.z, { radio: e.def.radioTajo || 3.6, arco: Math.PI * 0.62, yaw: e.yaw, dur, color: e.tipo === 'bestia' ? '#ff6a3a' : '#ffae2e' });
  }

  // --- Acólito ---
  _iaAcolito(e, dt, jugador, dist, dx, dz) {
    const def = e.def;
    let velMov = 0;
    const ud = e.modelo.userData;
    switch (e.estado) {
      case 'patrulla': {
        if (!e.objPatrulla || e.tEstado > 7) { const a = Math.random() * Math.PI * 2; e.objPatrulla = { x: e.home.x + Math.cos(a) * 5, z: e.home.z + Math.sin(a) * 5 }; e.tEstado = 0; }
        this._mover(e, dt, e.objPatrulla.x, e.objPatrulla.z, def.vel);
        if (dist < def.aggro) { e.estado = 'persigue'; e.tEstado = 0; }
        break;
      }
      case 'persigue': {
        if (dist > def.aggro * 2) { e.estado = 'patrulla'; e.tEstado = 0; break; }
        // mantener distancia 9–14 m orbitando
        const lado = Math.sin(e.t * 0.6 + e.home.x) > 0 ? 1 : -1;
        const nx = dx / (dist || 1), nz = dz / (dist || 1);
        let ox = e.pos.x, oz = e.pos.z;
        if (dist < 9) { ox -= nx * 4; oz -= nz * 4; } else if (dist > 14) { ox += nx * 4; oz += nz * 4; }
        ox += -nz * lado * 2; oz += nx * lado * 2;
        this._mover(e, dt, ox, oz, def.velPersigue);
        this._girarHacia(e, Math.atan2(dx, dz), dt, 6);
        if (e.tEstado > 2.2 && dist < 22) {
          e.estado = 'prepara'; e.tEstado = 0; e.ataqueActual = { dur: 1.15 };
          e.telegrafo = this.vfx.telegrafo(e.pos.x, e.pos.z, { radio: 1.6, dur: 1.15, color: '#5fd8ff' });
          if (this.audio) this.audio.carga();
        }
        break;
      }
      case 'prepara': {
        const k = e.tEstado / e.ataqueActual.dur;
        for (const m of ud.manos) m.scale.setScalar(1 + k * 1.8);
        ud.luz.intensity = 6 + k * 30;
        this._girarHacia(e, Math.atan2(dx, dz), dt, 8);
        if (e.telegrafo) { e.telegrafo.obj.position.x = e.pos.x; e.telegrafo.obj.position.z = e.pos.z; }
        if (Math.random() < dt * 20) this.vfx.emitir(e.pos.x, e.pos.y + 1.3, e.pos.z, { color: '#7fe8ff', vel: 1.5, vida: 0.5, tam: 0.2, dispersion: 1.2 });
        if (e.tEstado >= e.ataqueActual.dur) {
          this._cancelarTelegrafo(e);
          for (const m of ud.manos) m.scale.setScalar(1);
          ud.luz.intensity = 6;
          this._lanzarOrbe(e, jugador.pos, 15);
          if (this.audio) this.audio.lanza();
          e.estado = 'recupera'; e.tEstado = 0;
        }
        break;
      }
      case 'recupera': // acaba el gesto antes de echar a andar; la cadencia es la de siempre
        if (e.tEstado > 0.6) e.estado = 'persigue';
        break;
      case 'aturdido': {
        for (const m of ud.manos) m.scale.setScalar(1);
        ud.luz.intensity = 3;
        ud.cuerpo.rotation.z = Math.sin(e.tEstado * 20) * 0.1;
        if (e.tEstado > 1.3) { ud.cuerpo.rotation.z = 0; ud.luz.intensity = 6; e.estado = 'persigue'; e.tEstado = 0; }
        break;
      }
    }
    this._posar(e, dt, velMov);
  }

  // --- Guardián Colosal ---
  _iaGuardian(e, dt, jugador, dist, dx, dz) {
    const ud = e.modelo.userData;
    const arena = e.arena;
    ud.nucleo.rotation.y += dt * 1.5;
    ud.escudo.visible = e.invulnerable;
    if (e.invulnerable) { ud.escudo.material.opacity = 0.11 + Math.sin(e.t * 4) * 0.04; ud.escudo.rotation.y += dt * 0.3; }
    if (e.estado === 'dormido') { this._posar(e, dt, 0); return; }
    if (e.estado === 'transicion') {
      // rugido y alzado de brazos mientras el cielo cambia
      ud.brazos[0].rotation.z = -Math.min(1, e.tEstado) * 1.8; ud.brazos[1].rotation.z = Math.min(1, e.tEstado) * 1.8;
      if (e.tEstado > 3.2) { ud.brazos[0].rotation.z = 0; ud.brazos[1].rotation.z = 0; e.estado = 'persigue'; e.tEstado = 0; }
      this._posar(e, dt, 0);
      return;
    }
    if (e.estado === 'aturdido') {
      ud.cuerpo.rotation.x = 0.35;
      if (e.tEstado > (e.tAturdido || 4)) { ud.cuerpo.rotation.x = 0; e.estado = 'persigue'; e.tEstado = 0; }
      this._posar(e, dt, 0);
      return;
    }
    const rapido = e.fase >= 2 ? 0.78 : 1;
    let velMov = 0;
    if (e.estado === 'persigue') {
      // no salir de la arena
      const objX = arena ? THREE.MathUtils.clamp(jugador.pos.x, arena.x - arena.r, arena.x + arena.r) : jugador.pos.x;
      const objZ = arena ? THREE.MathUtils.clamp(jugador.pos.z, arena.z - arena.r, arena.z + arena.r) : jugador.pos.z;
      if (dist > 6) { this._mover(e, dt, objX, objZ, e.def.velPersigue * (e.fase >= 2 ? 1.25 : 1)); velMov = 2; }
      else this._girarHacia(e, Math.atan2(dx, dz), dt, 3);
      if (e.tEstado > 1.0 * rapido) {
        const r = Math.random();
        let tipo;
        if (dist < 8.5) tipo = r < 0.55 ? 'barrido' : 'sismo';
        else tipo = r < 0.55 ? 'aplastar' : 'sismo';
        if (e.fase === 3 && (e.siguiente || Math.random() < 0.34)) { tipo = e.siguiente || 'lluvia'; e.siguiente = null; }
        this._iniciarAtaqueJefe(e, tipo, jugador, rapido);
      }
    } else if (e.estado === 'prepara') {
      const a = e.ataqueActual;
      const k = Math.min(1, e.tEstado / a.dur);
      if (a.tipo === 'barrido') { ud.brazos[1].rotation.x = -k * 1.4; ud.brazos[1].rotation.z = k * 1.2; ud.cuerpo.rotation.y = k * 0.6; }
      else if (a.tipo === 'sismo' || a.tipo === 'lluvia') { ud.brazos[0].rotation.x = -k * 2.8; ud.brazos[1].rotation.x = -k * 2.8; }
      else { ud.brazos[0].rotation.x = -k * 2.2; this._girarHacia(e, Math.atan2(dx, dz), dt, 2); }
      if (e.tEstado >= a.dur) this._golpeJefe(e, a, jugador);
    } else if (e.estado === 'ataca') {
      const a = e.ataqueActual;
      if (a && a.tipo === 'sismo' && e.fase === 3 && !a.segunda && e.tEstado > 0.6) { a.segunda = true; this._ondaSismica(e); if (this.audio) this.audio.onda(); if (this.al.golpeJefe) this.al.golpeJefe('sismo'); }
      if (a && a.tipo === 'lluvia') {
        // rocas de la grieta: la primera y una de cada tres, donde estás; las demás, alrededor
        a.tRoca -= dt;
        if (a.rocas < 7 && a.tRoca <= 0) {
          const cerca = a.rocas % 3 === 0, an = Math.random() * Math.PI * 2, r = cerca ? 0 : 3 + Math.random() * 6;
          a.rocas++; a.tRoca = 0.3; this._caeRoca(e, jugador.pos.x + Math.cos(an) * r, jugador.pos.z + Math.sin(an) * r);
        }
        if (a.rocas < 7) { this._posar(e, dt, 0); return; }
      }
      for (const b of ud.brazos) { b.rotation.x *= 1 - Math.min(1, dt * 4); b.rotation.z *= 1 - Math.min(1, dt * 4); }
      ud.cuerpo.rotation.y *= 1 - Math.min(1, dt * 4);
      if (e.tEstado > (a && a.tipo === 'lluvia' ? 0 : 0.7)) { e.estado = 'recupera'; e.tEstado = 0; }
    } else if (e.estado === 'recupera') {
      ud.cuerpo.rotation.x = 0.12; // ventana de castigo clara
      if (e.tEstado > 1.5 * rapido) { ud.cuerpo.rotation.x = 0; e.estado = 'persigue'; e.tEstado = 0; }
    }
    this._posar(e, dt, velMov);
  }

  // La onda viaja sola hasta el borde: daña si te alcanza con los pies en el suelo
  _ondaSismica(e) { this.ondas.push({ e, x: e.pos.x, z: e.pos.z, fx: this.vfx.onda(e.pos.x, e.pos.z, { radio: 24, dur: 1.6, color: '#ff7a2a' }), dano: false }); }
  _actualizarOndas(jugador) {
    for (let i = this.ondas.length - 1; i >= 0; i--) {
      const o = this.ondas[i], r = o.fx.radio;
      if (!o.fx.vivo || o.e.muerto) { this.ondas.splice(i, 1); continue; }
      if (!o.dano && r > 2 && !jugador.enAire && Math.abs(Math.hypot(jugador.pos.x - o.x, jugador.pos.z - o.z) - r) < 1) { o.dano = true; this.al.danarJugador(o.fuerza || 22, { x: o.x, y: 0, z: o.z }, 'sismo'); }
    }
  }

  _caeRoca(e, x, z) {
    if (!this._geoRoca) { this._geoRoca = new THREE.DodecahedronGeometry(1.1, 0); this._matRoca = new THREE.MeshStandardMaterial({ color: '#6d6258', roughness: 0.95, emissive: '#ff5a1e', emissiveIntensity: 0.35 }); }
    const m = new THREE.Mesh(this._geoRoca, this._matRoca), y = this.alturaEn(x, z); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); m.position.set(x, y + 28, z); this.grupo.add(m);
    this.bolas.push({ m, e, roca: true, x0: x, y0: y + 28, z0: z, x, y, z, t: 0, dur: 1.15, aviso: this.vfx.telegrafo(x, z, { radio: 2.6, dur: 1.15, color: '#ff4a1e' }) });
  }

  _iniciarAtaqueJefe(e, tipo, jugador, rapido) {
    e.estado = 'prepara'; e.tEstado = 0;
    const dur = (tipo === 'barrido' ? 1.25 : tipo === 'sismo' ? 1.4 : 1.1) * rapido * this.ayuda.aviso;
    if (tipo === 'lluvia') { e.ataqueActual = { tipo, dur: 1.1 }; if (this.audio) this.audio.rugido(); return; }
    e.ataqueActual = { tipo, dur };
    if (tipo === 'barrido') e.telegrafo = this.vfx.telegrafo(e.pos.x, e.pos.z, { radio: 8.5, arco: Math.PI * 1.1, yaw: e.yaw, dur, color: '#ff9a2e' });
    else if (tipo === 'sismo') e.telegrafo = this.vfx.telegrafo(e.pos.x, e.pos.z, { radio: 4.5, dur, color: '#ff6a1e' });
    else {
      e.ataqueActual.x = jugador.pos.x; e.ataqueActual.z = jugador.pos.z;
      e.telegrafo = this.vfx.telegrafo(jugador.pos.x, jugador.pos.z, { radio: 3.8, dur, color: '#ff4a1e' });
    }
    if (this.audio) this.audio.carga();
  }

  _golpeJefe(e, a, jugador) {
    this._cancelarTelegrafo(e);
    e.ataqueActual = a;
    e.estado = 'ataca'; e.tEstado = 0;
    if (a.tipo === 'lluvia') { a.rocas = 0; a.tRoca = 0; }
    else if (a.tipo === 'barrido') {
      this._golpeZona(e, jugador, e.pos.x, e.pos.z, 8.8, Math.PI * 0.56, 26, 'barrido');
      this.vfx.onda(e.pos.x, e.pos.z, { radio: 8.5, dur: 0.35, color: '#ffb04a' });
    } else if (a.tipo === 'sismo') {
      this._golpeZona(e, jugador, e.pos.x, e.pos.z, 4.5, null, 30, 'sismo');
      this._ondaSismica(e);
      this.vfx.emitir(e.pos.x, e.pos.y + 0.5, e.pos.z, { n: 80, color: '#c9a27a', vel: 10, vida: 1.0, tam: 0.5, gravedad: 9, dispersion: 4 });
    } else {
      e.pos.x += (a.x - e.pos.x) * 0.25; e.pos.z += (a.z - e.pos.z) * 0.25;
      this._golpeZona(e, jugador, a.x, a.z, 3.8, null, 32, 'aplastar');
      this.vfx.onda(a.x, a.z, { radio: 5, dur: 0.4, color: '#ff5a2a' });
      this.vfx.emitir(a.x, this.alturaEn(a.x, a.z) + 0.5, a.z, { n: 60, color: '#d8b07a', vel: 9, vida: 0.9, tam: 0.45, gravedad: 10, dispersion: 2 });
    }
    if (this.audio) this.audio.onda();
    if (this.al.golpeJefe) this.al.golpeJefe(a.tipo);
  }

  _actualizarOrbes(dt, jugador) {
    for (let i = this.orbes.length - 1; i >= 0; i--) {
      const o = this.orbes[i];
      o.vida -= dt;
      if (o.objetivo && !o.objetivo.muerto) {
        // orbe reflejado: vuelve al acólito
        const t = o.objetivo;
        const dir = this._tmp.set(t.pos.x - o.m.position.x, t.pos.y + 1.2 - o.m.position.y, t.pos.z - o.m.position.z);
        const d = dir.length();
        o.vel.copy(dir.normalize().multiplyScalar(22));
        if (d < 1.2) { this.golpear(t, 30, 'lanza', null); this._quitarOrbe(o); this.orbes.splice(i, 1); continue; }
      } else if (!o.reflejado) {
        // ligero seguimiento al jugador
        const dir = this._tmp.set(jugador.pos.x - o.m.position.x, jugador.pos.y + 1.1 - o.m.position.y, jugador.pos.z - o.m.position.z).normalize();
        o.vel.lerp(dir.multiplyScalar(13), Math.min(1, dt * 0.9));
      }
      o.m.position.addScaledVector(o.vel, dt);
      o.m.rotation.y += dt * 6;
      if (Math.random() < dt * 40) this.vfx.emitir(o.m.position.x, o.m.position.y, o.m.position.z, { color: o.reflejado ? '#ffe08a' : '#7fe8ff', vel: 0.4, vida: 0.35, tam: 0.3 });
      const jp = jugador.pos;
      if (!o.reflejado && Math.hypot(o.m.position.x - jp.x, o.m.position.z - jp.z) < 0.8 && Math.abs(o.m.position.y - (jp.y + 1)) < 1.2) {
        this.al.danarJugador(o.dano, o.m.position, 'orbe');
        this.vfx.destello(o.m.position, '#8fe8ff', 2.5);
        this._quitarOrbe(o); this.orbes.splice(i, 1); continue;
      }
      if (o.vida <= 0 || o.m.position.y < this.alturaEn(o.m.position.x, o.m.position.z)) {
        this.vfx.destello(o.m.position, '#8fe8ff', 1.5);
        this._quitarOrbe(o); this.orbes.splice(i, 1);
      }
    }
  }
}
