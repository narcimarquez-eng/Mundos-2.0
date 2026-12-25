// Modelos animados de los enemigos (.glb con esqueleto y clips), generados con Salón 3D (salon-3d-mejoras) y copiados
// en apps/cronicas/modelos/. Todos los humanoides comparten el mismo esqueleto de 19 huesos (Hips…LeftFoot) y los
// mismos clips: Idle, Walk, Attack, StunCombo, ElementalShot, WhirlwindSpin, Hit, Death. Los cuadrúpedos traen
// Idle, Walk, Trot, Run, Pounce, Attack, Bite, Hit, Death.
// Si un modelo no carga, el enemigo usa su versión procedural (enemigos.js): el juego nunca depende de los .glb.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { modelosBestias } from './bestiario.js';
import { modelosConjuntos } from './armaduras.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const base = new URL('../modelos/', import.meta.url).href;
// La gente de pueblo la comparte el motor (js/pueblo-vida.js), así que vive en assets/
const gente = new URL('../../../assets/models/habitantes/', import.meta.url).href;

// altura: metros en el juego. golpe: fracción del clip de ataque en la que el arma impacta (medida sobre los clips).
export const MODELOS = {
  esqueleto: { url: base + 'esqueleto_guerrero.glb', altura: 2.25, ataque: 'Attack', golpe: 0.55, nombre: 'Centinela Caído' },
  // Los orcos salen todos de Gromak, del estudio de Armaduras-glb (herramientas/heroes/). mide: la persona, sin cuernos ni arma
  orco: { url: base + 'orco_saqueador.glb', altura: 2.35, mide: 2.06, centrarCadera: true, ataque: 'Attack', golpe: 0.45, nombre: 'Saqueador del Umbral' },
  gromak: { url: base + 'gromak.glb', altura: 3.1, mide: 2.06, centrarCadera: true, nombre: 'Gromak' },
  velador: { url: base + 'velador.glb', altura: 2.9, mide: 2.06, centrarCadera: true, aparte: true, nombre: 'Orvan' }, // jefe de la Cripta: se carga al bajar
  chaman: { url: base + 'orco_brujo.glb', altura: 2.3, mide: 2.06, centrarCadera: true, ataque: 'ElementalShot', golpe: 0.45, nombre: 'Chamán del Umbral' },
  // Arqueros. Esqueleto: su clip Attack trae dos tiros (la flecha sale a los 0,55 s); el juego usa el primero y lanza su propia flecha.
  // Preparados con herramientas/arqueros/unir-piezas.mjs
  esqueletoArquero: { url: base + 'esqueleto_arquero.glb', altura: 2.2, ataque: 'Attack', golpe: 0.219, nombre: 'Arquero Caído' },
  orcoArquero: { url: base + 'orco_flechero.glb', altura: 2.3, mide: 2.06, centrarCadera: true, ataque: 'Attack', golpe: 0.69, nombre: 'Arquero del Umbral' },
  bestia: { url: base + 'bestia_acorazada.glb', altura: 1.75, ataque: 'Pounce', golpe: 0.85, cuadrupedo: true, nombre: 'Bestia Acorazada' },
  // Lobo, dragona y poni: una malla y un material cada uno (herramientas/fauna/preparar.mjs)
  lobo: { url: base + 'lobo.glb', altura: 1.15, ataque: 'Pounce', golpe: 0.62, cuadrupedo: true, nombre: 'Lobo del Umbral' },
  dragon: { url: base + 'dragon.glb', altura: 4.6, ataque: 'Bite', golpe: 0.5, cuadrupedo: true, nombre: 'Brasa' },
  poni: { url: base + 'poni.glb', altura: 1.95, cuadrupedo: true, nombre: 'Poni' },
  // Animales de animaJS (tools/animales/hornear.mjs, «fieras»). paso y carrera: m/s a los que sus patas no patinan
  jabali: { url: base + 'jabali.glb', altura: 1.4, cuadrupedo: true, paso: 1.1, carrera: 6.6, nombre: 'Jabalí Corrompido' },
  oso: { url: base + 'oso.glb', altura: 2.3, cuadrupedo: true, paso: 1.5, carrera: 6.8, nombre: 'Oso del Umbral' },
  ciervoEspectral: { url: base + 'ciervoEspectral.glb', altura: 2.9, cuadrupedo: true, paso: 1.4, carrera: 9, nombre: 'Ciervo Espectral' },
  // Vecinos: del estudio de Armaduras-glb, con ocho huesos que mueve js/vecinos.js (herramientas/aldeanos/). mide: lo que
  // mide la persona en el archivo, sin contar el bastón ni el sombrero
  curro: { url: base + 'curro.glb', altura: 1.84, mide: 2.05, nombre: 'Curro' },
  rosario: { url: base + 'rosario.glb', altura: 1.7, mide: 2.03, nombre: 'Rosario' },
  ermitano: { url: base + 'ermitano.glb', altura: 1.8, mide: 2.08, nombre: 'Ermitaño' },
  // Gente de la Ciudadela (js/ciudadanos.js): como los vecinos, pero con piernas y una malla ligera de lejos. No se
  // cargan con el resto (aparte: true), sino uno a uno con el juego ya en marcha
  guardia: { url: gente + 'guardia.glb', altura: 1.86, mide: 2.05, aparte: true, nombre: 'Guardia' },
  herrero: { url: gente + 'herrero.glb', altura: 1.86, mide: 2.06, aparte: true, nombre: 'Herrero' },
  panadera: { url: gente + 'panadera.glb', altura: 1.68, mide: 2.09, aparte: true, nombre: 'Panadera' },
  mercader: { url: gente + 'mercader.glb', altura: 1.8, mide: 2.07, aparte: true, nombre: 'Mercader' },
  mozo: { url: gente + 'mozo.glb', altura: 1.7, mide: 2.05, aparte: true, nombre: 'Aprendiz' },
  tejedora: { url: gente + 'tejedora.glb', altura: 1.7, mide: 2.04, aparte: true, nombre: 'Tejedora' },
  carretero: { url: gente + 'carretero.glb', altura: 1.82, mide: 2.06, aparte: true, nombre: 'Carretero' },
  hortelana: { url: gente + 'hortelana.glb', altura: 1.64, mide: 2.04, aparte: true, nombre: 'Hortelana' },
  // Jugador: cuerpo MakeHuman (MPFB) + armadura de placas modelada en Python (bpy) en Salón 3D, auto-rig humanoide
  // y clips de combate del robot alado de Salón (mismo esqueleto). Ver herramientas/caballero/README.md.
  // altura incluye la cresta del yelmo; centrarCadera: el auto-rig centró el modelo contando la espada.
  caballero: { url: base + 'caballero.glb', altura: 1.98, centrarCadera: true, jugable: true, nombre: 'Caballero Rúnico' },
  // Jugador alternativo: soldado con textura PBR, comprimido (una malla, WebP 1024, geometría cuantizada + meshopt)
  // con herramientas/soldado/comprimir.mjs. Sus clips llevan los mismos nombres que los del caballero.
  // capa: false → ya trae faldón con huesos de tela; sin runas emisivas, la Sobrecarga lo enciende entero.
  soldado: { url: base + 'soldado.glb', altura: 1.85, centrarCadera: true, jugable: true, capa: false, nombre: 'Soldado de la Guardia' },
  // Tercer personaje, comprimido igual que el soldado: túnica con huesos de tela y bastón; aura arcana azul.
  elfo: { url: base + 'elfo_mago.glb', altura: 1.85, centrarCadera: true, jugable: true, capa: false, aura: '#2f8cff', nombre: 'Mago Elfo' },
  // Cuarto personaje: armadura negra y oro con la espada del soldado trasplantada a su mano (herramientas/guerrero/).
  // Cuerpo, cabeza y espada en 3 primitivas; aura dorada en la Sobrecarga.
  leon: { url: base + 'guerrero_leon.glb', altura: 1.88, centrarCadera: true, jugable: true, capa: false, aura: '#ffb02e', nombre: 'Guerrero León' },
  // Héroes del estudio de Armaduras-glb (herramientas/heroes/): una malla con 17 huesos y dos materiales. mide: lo que mide
  // la persona, sin cuernos ni tiara. animacion: lo que cambia de CLIPS_CABALLERO (jugador.js); los golpes, medidos en cada clip.
  draconico: { url: base + 'caballero_dragon.glb', altura: 1.86, mide: 2.06, centrarCadera: true, jugable: true, capa: false, aura: '#ff4a14', nombre: 'Caballero Dragón',
    animacion: { golpes: [{ clip: 'golpe1', impacto: 1.06, adelanto: 0.13 }, { clip: 'golpe2', impacto: 0.45, adelanto: 0.13 }, { clip: 'golpe3', impacto: 0.82, adelanto: 0.2 }], lanzar: { clip: 'ElementalShot', desde: 1, velocidad: 1.6 } } },
  arquera: { url: base + 'arquera_alba.glb', altura: 1.76, mide: 2.05, centrarCadera: true, jugable: true, capa: false, aura: '#ffd45a', nombre: 'Arquera del Alba',
    animacion: { golpes: [{ clip: 'tiro', impacto: 2.35, adelanto: 0.12, velocidad: 4 }], lanzar: { clip: 'tiro', desde: 2.1, velocidad: 1.6 } } },
  sombra: { url: base + 'sombra_carmesi.glb', altura: 1.72, mide: 2.05, centrarCadera: true, jugable: true, capa: false, aura: '#ff2a3a', nombre: 'Sombra Carmesí',
    animacion: { golpes: [{ clip: 'golpe1', impacto: 0.24, adelanto: 0.13 }, { clip: 'golpe2', impacto: 0.58, adelanto: 0.13 }, { clip: 'golpe3', impacto: 1.53, adelanto: 0.17 }], lanzar: { clip: 'ElementalShot', desde: 1, velocidad: 1.6 } } },
  vitral: { url: base + 'maga_vitral.glb', altura: 1.74, mide: 2.05, centrarCadera: true, jugable: true, capa: false, aura: '#7a5cff', nombre: 'Tejedora de Vitral',
    animacion: { golpes: [{ clip: 'golpe1', impacto: 0.26, adelanto: 0.13 }, { clip: 'golpe2', impacto: 0.45, adelanto: 0.13 }, { clip: 'golpe3', impacto: 0.82, adelanto: 0.17 }], lanzar: { clip: 'ElementalShot', desde: 1, velocidad: 1.6 } } },
  ...modelosBestias(),   // enemigos del kit (bestiario.js): cada región carga los suyos
  ...modelosConjuntos()  // armaduras de los gremios (armaduras.js): se cargan al ponérselas
};

const cache = new Map();
let loader = null;

// Carga en paralelo los modelos pedidos (por defecto, los enemigos y el personaje jugable indicado; los demás
// personajes se cargan al elegirlos). Devuelve { clave: { scene, clips, escala, def } } con todos los cargados.
// base: false → solo `personaje` (una clave o varias).
export async function cargarModelos(alProgreso, personaje = 'caballero', base = true) {
  const pedidos = [].concat(personaje);
  if (!loader) loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const claves = Object.keys(MODELOS).filter(k => (base && !MODELOS[k].jugable && !MODELOS[k].aparte) || pedidos.includes(k));
  let hechos = 0;
  await Promise.all(claves.map(async k => {
    if (cache.has(k)) { hechos++; return; }
    const def = MODELOS[k];
    try {
      const g = await loader.loadAsync(def.url);
      g.scene.updateMatrixWorld(true);
      const caja = new THREE.Box3().setFromObject(g.scene);
      const alto = Math.max(0.01, caja.max.y - caja.min.y);
      g.scene.traverse(o => {
        if (o.isMesh) {
          o.castShadow = true; o.receiveShadow = true;
          o.frustumCulled = false; // las mallas con esqueleto se mueven fuera de su caja original
          if (o.material && o.material.map) o.material.map.anisotropy = 4;
        }
      });
      const clips = {};
      for (const c of g.animations) clips[c.name] = c;
      const centro = { x: 0, z: 0 };
      if (def.centrarCadera) {
        const cadera = g.scene.getObjectByName('Hips');
        if (cadera) { const v = cadera.getWorldPosition(new THREE.Vector3()); centro.x = v.x; centro.z = v.z; }
      }
      cache.set(k, { scene: g.scene, clips, escala: def.altura / (def.mide || alto), def, ySuelo: -caja.min.y, centro });
    } catch (err) {
      console.warn('[Crónicas] no se pudo cargar el modelo', def.url, err);
    }
    hechos++;
    if (alProgreso) alProgreso(hechos / claves.length);
  }));
  const res = {};
  for (const [k, v] of cache) res[k] = v;
  return res;
}

// Carga (o devuelve de la caché) un solo modelo; null si no existe o falla.
export async function cargarModelo(clave) {
  if (!MODELOS[clave]) return null;
  if (!cache.has(clave)) await cargarModelos(null, clave, false);
  return cache.get(clave) || null;
}

export function liberarModelos() {
  for (const v of cache.values()) v.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { for (const t of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'emissiveMap']) if (m[t]) m[t].dispose(); m.dispose(); } } });
  cache.clear();
}

// Instancia animada de un modelo cargado: objeto, mezclador y reproducción con fundidos.
export class ModeloAnimado {
  constructor(datos) {
    this.def = datos.def;
    this.clips = datos.clips;
    this.raiz = new THREE.Group();
    this.obj = SkeletonUtils.clone(datos.scene);
    this.obj.scale.setScalar(datos.escala);
    this.obj.position.set(-(datos.centro ? datos.centro.x : 0) * datos.escala, datos.ySuelo * datos.escala, -(datos.centro ? datos.centro.z : 0) * datos.escala);
    this.raiz.add(this.obj);
    this.mixer = new THREE.AnimationMixer(this.obj);
    this.acciones = {};
    this.actual = null;
    this.nombre = null;
    this.huesos = {};
    this.obj.traverse(o => { if (o.isBone) this.huesos[o.name] = o; });
  }

  accion(nombre) {
    if (!this.clips[nombre]) return null;
    return this.acciones[nombre] || (this.acciones[nombre] = this.mixer.clipAction(this.clips[nombre]));
  }

  // Reproduce un clip con fundido. o: { unaVez, fundido, velocidad, desde (s), reiniciar }
  reproducir(nombre, o = {}) {
    const a = this.accion(nombre);
    if (!a) return null;
    if (this.nombre === nombre && !o.reiniciar) {
      if (o.velocidad != null) a.timeScale = o.velocidad;
      return a;
    }
    a.reset();
    a.setLoop(o.unaVez ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = !!o.unaVez;
    a.timeScale = o.velocidad != null ? o.velocidad : 1;
    if (o.desde) a.time = o.desde;
    a.play();
    const f = o.fundido != null ? o.fundido : 0.18;
    if (this.actual && this.actual !== a) this.actual.crossFadeTo(a, f, false);
    else a.fadeIn(f);
    this.actual = a;
    this.nombre = nombre;
    return a;
  }

  duracion(nombre) { return this.clips[nombre] ? this.clips[nombre].duration : 1; }

  actualizar(dt) { this.mixer.update(dt); }

  destruir() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.obj);
  }
}
