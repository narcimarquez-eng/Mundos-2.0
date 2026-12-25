// Robot Alado · juego de plataformas 2.5D sobre el motor de Mundos.
// El mundo es un escenario normal dibujado por Escena3D (terreno, agua, cielo, árboles, pueblo, plataformas, peligros…).
// El juego solo añade: el robot (GLB con animaciones), la física 2D del carril, la cámara lateral y las reglas.
//
// URL: ?nivel=1|2|3, ?semilla=N, ?id=<escenario guardado en el editor>, ?calidad=baja|media|alta (si no, la de rendimiento.html), ?jugar (sin portada), ?debug
import * as THREE from 'three';
import { Escena3D } from '../escena-3d.js';
import { Fisica2D, crearCuerpo } from './fisica.mjs';
import { Jugador } from './jugador.js';
import { Sonidos } from './sonidos.js';
import { calidadDispositivo } from '../calidad-dispositivo.js';
import { Efectos, GEO_MONEDA, MAT_MONEDA } from './efectos.js';
import { Enemigo } from './enemigos.mjs';
import { Jefe } from './jefe.mjs';
import { ponerContorno, SombraRobot, Estela, Escudo, Fantasma, BolasHielo, crearAmbiente } from './visuales.js';
import { crearCriatura } from '../criaturas.js';
import { leerProgreso, guardarResultado, contarEstrellas, guardarRastro, leerRastro, puntoRastro, PASO_RASTRO, META_MONEDAS } from './progreso.mjs';

const E = window.Escenario, P = window.Plataformas25D, A = window.Almacen;
const $ = id => document.getElementById(id);
const clamp = THREE.MathUtils.clamp;
const qs = new URLSearchParams(location.search);
const TACTIL = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const CALIDAD = ['baja', 'media', 'alta'].includes(qs.get('calidad')) ? qs.get('calidad') : (calidadDispositivo({ tactil: TACTIL }) === 'baja' ? 'baja' : 'media'); // la medida en rendimiento.html, si la hay
const DEBUG = qs.has('debug');
const VIDAS = 3;
const RACHA = { ventana: 2.2, escudo: 12 }; // s entre moneda y moneda para seguir la racha, y monedas seguidas que dan el escudo
// Niveles de serie (cada uno es una plantilla del motor). ?nivel=N elige uno; ?id=… juega un escenario guardado.
const NIVELES = [
  { n: 1, plantilla: 'plataformas_25d', nombre: 'Valle del Robot', ambiente: 'petalos', contorno: '#ffe3b0', exposicion: 1.3, fin: 'El robot alado ha cruzado el valle.',
    gemas: 'una seta, unos bloques y una corriente de aire' },
  { n: 2, plantilla: 'plataformas_25d_rio', nombre: 'Río de las Cascadas', ambiente: 'hojas', contorno: '#cfeeff', exposicion: 1.25, fin: 'El robot alado ha cruzado el río y la Cueva del Eco.',
    gemas: 'en el fondo del lago, en la cueva y sobre un géiser bajo la Gran Cascada' },
  { n: 3, plantilla: 'plataformas_25d_ocaso', nombre: 'Ruinas del Ocaso', ambiente: 'ascuas', contorno: '#ffb27a', exposicion: 1.2, noche: 0.6, fin: 'La Puerta Rúnica se ha abierto en plena noche.',
    gemas: 'en una corriente de aire sobre el barranco, muy alta sobre una columna del templo y dentro de un cofre' },
  { n: 4, plantilla: 'plataformas_25d_cumbres', nombre: 'Cumbres Heladas', ambiente: null, contorno: '#a9d8ff', exposicion: 0.98, noche: 1.25, fin: 'La dragona de hielo ha caído: el robot alado entra en el monasterio con el primer sol.',
    gemas: 'sobre las placas de hielo del lago, en lo alto de un géiser termal y en la ventisca, desde un pilar de hielo' }
];
const TEXTO_CARGA = { 1: 'Generando el valle…', 2: 'Llenando el río…', 3: 'Encendiendo las antorchas…', 4: 'Nevando sobre las cumbres…' };
let NIVEL = NIVELES.find(n => n.n === +qs.get('nivel')) || NIVELES[0];

// ---------------------------------------------------------------------------
// Three.js
// ---------------------------------------------------------------------------
const lienzo = $('lienzo');
const renderer = new THREE.WebGLRenderer({ antialias: CALIDAD !== 'baja', powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, CALIDAD === 'alta' ? 2 : 1.5));
renderer.shadowMap.enabled = CALIDAD !== 'baja';
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.localClippingEnabled = true; // la cueva se ve en corte (se recorta su pared de delante)
lienzo.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(40, 1, 0.3, 6000);
function redimensionar() {
  const r = lienzo.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camara.aspect = r.width / Math.max(1, r.height);
  // en pantallas estrechas (móvil en vertical) se abre el campo para ver lo que viene
  camara.fov = camara.aspect < 1 ? 58 : 40;
  camara.updateProjectionMatrix();
}
new ResizeObserver(redimensionar).observe(lienzo);

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------
let esc = null, escena = null, mundo = null, fis = null, jugador = null, efectos = null, c = null;
let monedas = [], gemas = [], peligros = [], controles = [], bloques = [], setas = [], sueltas = [], plumas = [], cofres = [], caidizas = [];
let jefe = null, jefe3D = null, sombra = null, estela = null, escudo3D = null, fantasma = null, bolas3D = null, ambiente = null, contorno = null, rastroRecord = null;
const son = new Sonidos();
const J = {
  estado: 'cargando', t: 0, tiempo: 0, monedas: 0, vidas: VIDAS, gemas: new Set(), enemigos: 0, control: null,
  tInv: 0, tAtaque: 0, tEnfriar: 0, tHerido: 0, tMuerto: 0, causa: '', tPolvo: 0, reiniciarAtaque: false, tFinal: 0,
  cueva: 0, tBurbuja: 0, tPluma: 0, tDoble: 0, tCable: 0, hora: null, tHora: 0, tClima: 0, clima: null,
  racha: 0, tRacha: 0, mejorRacha: 0, escudo: false, recogidas: 0, tCongelado: 0, rastro: [], tRastro: 0, tFuegos: 0, continuaciones: 0
};
const cam = { x: 0, y: 0, mira: 0, dist: 14, sacudida: 0, bajar: 0, iniciada: false, intro: 0 };
const zc = () => (mundo ? mundo.carril.z : 0);

// ---------------------------------------------------------------------------
// Entrada: teclado, táctil y mando
// ---------------------------------------------------------------------------
const TECLAS = {
  ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der',
  Space: 'saltar', ArrowUp: 'saltar', KeyW: 'saltar', KeyK: 'saltar',
  ShiftLeft: 'correr', ShiftRight: 'correr', KeyL: 'correr',
  ArrowDown: 'abajo', KeyS: 'abajo',
  KeyJ: 'atacar', KeyX: 'atacar', KeyF: 'atacar',
  KeyP: 'pausa', Escape: 'pausa', KeyR: 'reintentar', KeyM: 'sonido', Enter: 'aceptar'
};
const activas = new Set(), pulsadas = new Set();
addEventListener('keydown', ev => {
  const a = TECLAS[ev.code];
  if (!a) return;
  if (ev.code === 'Space' || ev.code.startsWith('Arrow')) ev.preventDefault();
  despertarSonido();
  if (!ev.repeat) pulsadas.add(a);
  activas.add(a);
});
addEventListener('keyup', ev => { const a = TECLAS[ev.code]; if (a) activas.delete(a); });
addEventListener('blur', () => activas.clear());
for (const b of document.querySelectorAll('#tactil [data-accion]')) {
  const a = b.dataset.accion;
  const soltar = ev => { ev.preventDefault(); activas.delete(a); b.classList.remove('pulsado'); };
  b.addEventListener('pointerdown', ev => { ev.preventDefault(); despertarSonido(); b.setPointerCapture(ev.pointerId); activas.add(a); pulsadas.add(a); b.classList.add('pulsado'); });
  b.addEventListener('pointerup', soltar); b.addEventListener('pointercancel', soltar); b.addEventListener('lostpointercapture', soltar);
}
let mandoPrev = {};
function leerMando() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const g = Array.from(pads || []).find(p => p && p.connected);
  if (!g) return null;
  const b = i => !!(g.buttons[i] && g.buttons[i].pressed), ax = g.axes[0] || 0, ay = g.axes[1] || 0;
  const m = { izq: ax < -0.4 || b(14), der: ax > 0.4 || b(15), abajo: ay > 0.6 || b(13), saltar: b(0), atacar: b(2) || b(3), correr: b(1) || b(5) || b(7), pausa: b(9) };
  const pul = {};
  for (const k of Object.keys(m)) pul[k] = m[k] && !mandoPrev[k];
  mandoPrev = m;
  return { m, pul };
}
function entrada() {
  const g = leerMando();
  if (g) for (const k of Object.keys(g.m)) { if (g.pul[k]) pulsadas.add(k); }
  const on = k => activas.has(k) || !!(g && g.m[k]);
  return {
    izq: on('izq'), der: on('der'), saltar: on('saltar'), saltarPulsado: pulsadas.has('saltar'),
    correr: on('correr') || (TACTIL && $('chk-correr') && $('chk-correr').checked), abajo: on('abajo'), abajoPulsado: pulsadas.has('abajo'),
    atacarPulsado: pulsadas.has('atacar'), impulsoPulsado: false, pausaPulsada: pulsadas.has('pausa'), reintentar: pulsadas.has('reintentar'),
    sonido: pulsadas.has('sonido'), aceptar: pulsadas.has('aceptar') || pulsadas.has('saltar')
  };
}

// ---------------------------------------------------------------------------
// Carga
// ---------------------------------------------------------------------------
function textoCarga(t) { $('carga-texto').textContent = t; }
async function cargarEscenario() {
  const id = qs.get('id');
  if (id && A) {
    try {
      const datos = await A.cargarEscenario(id);
      if (datos) {
        const e = E.deserializar(datos).escenario;
        if (e.juego && e.juego.tipo === 'plataformas_25d') { NIVEL = Object.assign({}, NIVELES.find(n => n.n === e.juego.nivel) || NIVELES[0], { propio: true }); return e; }
        aviso('Ese escenario no es un nivel 2.5D: se juega el de serie');
      }
    } catch (err) { console.warn(err); }
  }
  return E.crear({ plantilla: NIVEL.plantilla, semilla: +qs.get('semilla') || 1 });
}

async function iniciar() {
  if (!E || !P) { textoCarga('Falta el núcleo del motor (js/escenario-core.js / js/plataformas-25d.js)'); return; }
  textoCarga(TEXTO_CARGA[NIVEL.n] || TEXTO_CARGA[1]);
  await new Promise(r => setTimeout(r, 30));
  esc = await cargarEscenario();
  if (TACTIL) for (const el of esc.elementos) if (el.tipo === 'cartel') el.props.texto = textoTactil(el.props.texto);
  textoCarga('Construyendo el mundo 3D…');
  await new Promise(r => setTimeout(r, 30));
  escena = new Escena3D({
    scene, renderer, editor: false, calidad: CALIDAD, controles: null,
    arbolesRealistas: true, texturasSuelo: true, pueblosReales: true, pradera: true,
    etiquetas: false, mostrarAreas: false,
    recorteLejano: true, resolucionDinamica: { objetivo: 60, minima: CALIDAD === 'baja' ? 0.75 : 0.9 },
    tiempo: () => J.t,
    profundidadCueva: () => J.cueva, // la cámara está fuera, de lado: la penumbra la marca el robot
    posicionOyente: () => c && { x: c.x, y: c.y + 1, z: zc() }, // y el sonido de las cascadas se oye desde el robot
    alAviso: t => setTimeout(() => aviso(t), 0)
  });
  // cada vez que el motor rehace las rocas del acantilado (al construir, al cortar cuevas…), se rebajan las que tapan el carril
  const construirBloques = escena._construirBloquesAcantilado.bind(escena);
  escena._construirBloquesAcantilado = () => { construirBloques(); if (mundo) rebajarAcantilado(); };
  escena.construir(esc);
  if (CALIDAD === 'baja') escena.setPerfilRendimiento('movil');
  if (NIVEL.exposicion) escena.setIluminacion(luzNivel(), { persistir: false });
  mundo = P.extraerMundo2D(esc, E);
  fis = new Fisica2D(mundo);
  efectos = new Efectos(scene);
  sombra = new SombraRobot(scene); estela = new Estela(scene, '#7fe0ff'); escudo3D = new Escudo(scene); fantasma = new Fantasma(scene);
  ambiente = crearAmbiente(scene, NIVEL.ambiente);
  prepararEntidades();
  prepararAgua();
  prepararLava();
  cortarCuevas();
  prepararNoche();
  ocultarPostesDeLuz();
  rebajarAcantilado();
  prepararPortada();
  textoCarga('Despertando al robot alado…');
  jugador = new Jugador(scene);
  try { await jugador.cargar(escena.loader); }
  catch (err) { console.error(err); textoCarga('No se pudo cargar el robot: ' + err.message); return; }
  contorno = ponerContorno(jugador.modelo, NIVEL.contorno || '#ffffff', 0.55);
  reiniciarNivel();
  // el mundo aparece entero: espera (como mucho unos segundos) a que lleguen los modelos y los programas gráficos
  textoCarga('Últimos detalles…');
  actualizarCamara(0.016);
  for (const fin = performance.now() + 7000; escena._cargando > 0 && performance.now() < fin;) await new Promise(r => setTimeout(r, 60));
  try { await escena.preparar(camara, { maximo: 5000 }); } catch (err) { console.warn(err); }
  listo = true;
  $('carga').hidden = true;
  $('hud').hidden = false;
  $('tactil').hidden = !TACTIL;
  $('depuracion').hidden = !DEBUG;
  if (qs.has('jugar')) empezar(); else { J.estado = 'portada'; $('portada').hidden = false; }
}

let listo = false; // el bucle no dibuja hasta que todo está cargado
// Los carteles hablan de teclas: en pantalla táctil, de botones
function textoTactil(t) { return String(t || '').replace(/Espacio/g, '⤒').replace(/↓/g, '▼').replace(/\bJ\b/g, '🌀'); }

// Entidades del juego a partir del mundo 2D (con su dibujo del motor: escena.objetos)
const obj = id => escena.objetos.get(id);
// El dibujo de un elemento (con sus funciones: abrir una puerta, encender un faro…) va dentro del grupo que lo coloca
const pieza = id => { const o = obj(id); return (o && o.children[0] && o.children[0].userData) || {}; };
function prepararEntidades() {
  monedas = mundo.monedas.map(m => Object.assign({}, m, { cogida: false }));
  gemas = mundo.gemas.map(g => Object.assign({}, g, { cogida: false })).sort((a, b) => a.orden - b.orden);
  peligros = mundo.peligros.map(p => Object.assign({}, p, { vivo: true, mente: p.clase === 'patrulla' && p.el.props.criatura ? new Enemigo(p.el, mundo.suelo) : null }));
  if (esc.juego && esc.juego.jefe) {
    jefe = new Jefe(esc.juego.jefe);
    jefe3D = crearCriatura({ cargarModelo: r => escena.cargarModelo(r) }, { criatura: 'dragon', altura: 3.5, recolor: esc.juego.jefe.tinte || '#6db4ea' });
    scene.add(jefe3D); bolas3D = new BolasHielo(scene);
  }
  controles = mundo.controles.map(k => Object.assign({}, k, { activo: false }));
  bloques = mundo.plataformas.filter(p => p.tipo === 'solido' && p.el.tipo === 'caja');
  setas = mundo.plataformas.filter(p => p.tipo === 'trampolin');
  for (const b of bloques) {
    const g = obj(b.id);
    b.obj = g; b.baseY = g ? g.position.y : 0; b.tGolpe = 0;
    if (b.sorpresa && g) {
      const p = b.el.props, emblema = crearEmblema();
      emblema.position.set(0, p.alto / 2, p.fondo / 2 + 0.03);
      g.add(emblema); b.emblema = emblema;
    }
  }
  for (const s of setas) { s.obj = obj(s.id); s.tGolpe = 0; }
  plumas = (mundo.potenciadores || []).map(p => Object.assign({}, p, { obj: obj(p.id) }));
  cofres = (mundo.cofres || []).map(k => Object.assign({}, k, { obj: obj(k.id), abierto: false, tAbierto: 0 }));
  // placas que se caen (props.cae): la física decide cuándo; aquí tiemblan, caen al agua y vuelven a subir
  caidizas = mundo.plataformas.filter(p => p.cae > 0).map(p => {
    const o = obj(p.id);
    return { p, obj: o, baseY: o ? o.position.y : 0, baseX: o ? o.position.x : 0, vy: 0, tSube: 0, salpico: false };
  });
  const largoNivel = mundo.meta ? mundo.meta.x - mundo.inicio.x : 1;
  $('avance').innerHTML = '<s></s>' + controles.map(k => `<i style="left:${((k.x - mundo.inicio.x) / largoNivel * 100).toFixed(1)}%"></i>`).join('');
  const rueda = $('hud-gemas');
  rueda.innerHTML = gemas.map(g => `<i style="--c:${g.color || '#3fb6c8'}"></i>`).join('');
}

// ---------------------------------------------------------------------------
// Agua y cuevas vistas en corte
// ---------------------------------------------------------------------------
// Cara de delante de cada poza (z = borde de la lámina): el agua se ve de lado, como en una pecera, y el robot nadando
// o buceando se ve a través de ella. Arriba, una franja clara marca la superficie (con un oleaje suave).
const aguas3D = [];
function prepararAgua() {
  const somero = new THREE.Color('#3f9db2'), hondo = new THREE.Color('#0a2c3d'), col = new THREE.Color();
  const matCara = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const matLinea = new THREE.MeshBasicMaterial({ color: '#dff7ff', transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide });
  for (const a of mundo.aguas || []) {
    const z = a.frente - 0.02, paso = 0.5, n = Math.max(2, Math.ceil((a.x1 - a.x0) / paso)), filas = 8;
    const pos = [], color = [], idx = [], linea = [], idxL = [];
    for (let i = 0; i <= n; i++) {
      const x = a.x0 + (a.x1 - a.x0) * i / n, fondo = Math.min(a.y, mundo.suelo(x) - 0.08);
      for (let f = 0; f <= filas; f++) {
        const y = a.y + (fondo - a.y) * f / filas;
        pos.push(x, y, z);
        col.copy(somero).lerp(hondo, clamp((a.y - y) / 5, 0, 1)); color.push(col.r, col.g, col.b);
      }
      linea.push(x, a.y + 0.03, z + 0.01, x, a.y - 0.09, z + 0.01);
      if (i < n) {
        for (let f = 0; f < filas; f++) { const k = i * (filas + 1) + f, k2 = k + filas + 1; idx.push(k, k2, k + 1, k + 1, k2, k2 + 1); }
        const l = i * 2; idxL.push(l, l + 2, l + 1, l + 1, l + 2, l + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    geo.setIndex(idx);
    const cara = new THREE.Mesh(geo, matCara); cara.renderOrder = 3; cara.name = 'agua-frente-' + a.id;
    const geoL = new THREE.BufferGeometry();
    geoL.setAttribute('position', new THREE.Float32BufferAttribute(linea, 3));
    geoL.setIndex(idxL);
    const sup = new THREE.Mesh(geoL, matLinea); sup.renderOrder = 4;
    scene.add(cara, sup);
    aguas3D.push({ a, cara, sup });
  }
}
// Oleaje de la línea de superficie (solo de las pozas cercanas)
function actualizarAgua() {
  for (const w of aguas3D) {
    if (w.a.x1 < cam.x - 45 || w.a.x0 > cam.x + 45) continue;
    const p = w.sup.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 2) {
      const x = p.getX(i), ola = Math.sin(x * 1.25 + J.t * 2.4) * 0.035 + Math.sin(x * 0.53 - J.t * 1.3) * 0.03;
      p.setY(i, w.a.y + 0.03 + ola); p.setY(i + 1, w.a.y - 0.09 + ola);
    }
    p.needsUpdate = true;
  }
}

// Lava vista de lado: la cara de delante de cada lago o grieta de lava (de la superficie al fondo), al rojo arriba y
// oscura abajo, con una costra que se mueve despacio; no le da la luz (brilla por sí misma)
const lavas3D = [];
function prepararLava() {
  const brasa = new THREE.Color('#ffb347'), rojo = new THREE.Color('#e2420f'), oscuro = new THREE.Color('#3a0a03'), col = new THREE.Color();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
  const matLinea = new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false, side: THREE.DoubleSide });
  // agua helada (agua con props.helada): mata como la lava, pero se ve como agua muy fría, azul y quieta
  const hSup = new THREE.Color('#5d9cb6'), hMedio = new THREE.Color('#1f5670'), hHondo = new THREE.Color('#05131f');
  const matHelada = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide });
  const matLineaHelada = new THREE.MeshBasicMaterial({ color: '#f2fbff', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  for (const l of mundo.lavas || []) {
    const z = l.frente - 0.02, paso = 0.5, n = Math.max(2, Math.ceil((l.x1 - l.x0) / paso)), filas = 10;
    const pos = [], color = [], idx = [], linea = [], idxL = [];
    for (let i = 0; i <= n; i++) {
      const x = l.x0 + (l.x1 - l.x0) * i / n, fondo = Math.min(l.y - 0.5, mundo.suelo(x) - 0.08);
      for (let f = 0; f <= filas; f++) {
        const y = l.y + (fondo - l.y) * f / filas, u = clamp((l.y - y) / 4, 0, 1);
        pos.push(x, y, z);
        if (l.helada) col.copy(hSup).lerp(hMedio, Math.min(1, u * 1.8)).lerp(hHondo, Math.max(0, u * 1.2 - 0.3));
        else col.copy(brasa).lerp(rojo, Math.min(1, u * 2.2)).lerp(oscuro, Math.max(0, u * 1.4 - 0.4));
        color.push(col.r, col.g, col.b);
      }
      linea.push(x, l.y + 0.05, z + 0.01, x, l.y - 0.12, z + 0.01);
      if (i < n) {
        for (let f = 0; f < filas; f++) { const k = i * (filas + 1) + f, k2 = k + filas + 1; idx.push(k, k2, k + 1, k + 1, k2, k2 + 1); }
        const q = i * 2; idxL.push(q, q + 2, q + 1, q + 1, q + 2, q + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    geo.setIndex(idx);
    const base = Float32Array.from(color);
    const cara = new THREE.Mesh(geo, l.helada ? matHelada : mat); cara.renderOrder = 3; cara.name = (l.helada ? 'helada-frente-' : 'lava-frente-') + l.id;
    const geoL = new THREE.BufferGeometry();
    geoL.setAttribute('position', new THREE.Float32BufferAttribute(linea, 3));
    geoL.setIndex(idxL);
    const sup = new THREE.Mesh(geoL, l.helada ? matLineaHelada : matLinea); sup.renderOrder = 4;
    scene.add(cara, sup);
    lavas3D.push({ l, cara, sup, base, filas });
  }
}
// Costra y burbujeo de la cara de lava (solo la cercana)
function actualizarLava() {
  for (const w of lavas3D) {
    if (w.l.x1 < cam.x - 45 || w.l.x0 > cam.x + 45) continue;
    const p = w.sup.geometry.attributes.position, c = w.cara.geometry.attributes.color, pc = w.cara.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 2) {
      const x = p.getX(i), ola = (Math.sin(x * 0.9 + J.t * 1.3) * 0.05 + Math.sin(x * 2.3 - J.t * 0.8) * 0.03) * (w.l.helada ? 0.35 : 1);
      p.setY(i, w.l.y + 0.05 + ola); p.setY(i + 1, w.l.y - 0.12 + ola);
    }
    p.needsUpdate = true;
    if (w.l.helada) continue; // el agua helada no tiene costra
    for (let i = 0; i < c.count; i++) {
      const x = pc.getX(i), y = pc.getY(i);
      const k = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(x * 1.7 + y * 2.3 + J.t * 0.9) * Math.sin(x * 0.6 - y * 1.1 - J.t * 0.5));
      c.setXYZ(i, w.base[i * 3] * k, w.base[i * 3 + 1] * k, w.base[i * 3 + 2] * k);
    }
    c.needsUpdate = true;
  }
}

// La hora avanza con el recorrido (esc.juego.horas) y, al anochecer, el robot enciende su luz
let luzRobot = null;
function prepararNoche() {
  const horas = esc.juego && esc.juego.horas;
  if (!horas || !horas.length) return;
  luzRobot = new THREE.PointLight('#ffe3b8', 0.01, 16, 1.6);
  luzRobot.name = 'luz-robot';
  scene.add(luzRobot);
}
// Los bloques de roca que el motor pone en los acantilados son grandes (5-14 m): los que quedan delante del carril y
// asoman por encima del suelo del robot taparían la vista, así que se hunden lo justo para quedar por debajo
function rebajarAcantilado() {
  if (escena.detalleAcantilado) escena.detalleAcantilado.visible = false; // los lienzos y las piedras caídas también estorbarían
  const m = escena.bloquesAcantilado;
  if (!m || !m.isInstancedMesh) return;
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  const bb = m.geometry.boundingBox, mtx = new THREE.Matrix4(), v = new THREE.Vector3(), pos = new THREE.Vector3();
  // esc.juego.sinRocas = [[x0, x1, z0, z1], …]: zonas (un lago helado, una explanada…) donde no se quieren estos bloques
  const sinRocas = (esc.juego && esc.juego.sinRocas) || [];
  let n = 0;
  for (let k = 0; k < m.count; k++) {
    m.getMatrixAt(k, mtx);
    pos.setFromMatrixPosition(mtx);
    if (sinRocas.some(([a, b, c, d]) => pos.x >= a && pos.x <= b && pos.z >= c && pos.z <= d)) {
      if (mtx.elements[13] > -500) { mtx.elements[13] -= 1000; m.setMatrixAt(k, mtx); n++; } // se esconde bajo tierra
      continue;
    }
    if (pos.z < -4) continue; // los de detrás del carril son el fondo
    let maxY = -Infinity, maxZ = -Infinity, x0 = Infinity, x1 = -Infinity;
    for (let c = 0; c < 8; c++) {
      v.set(c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z).applyMatrix4(mtx);
      maxY = Math.max(maxY, v.y); maxZ = Math.max(maxZ, v.z); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x);
    }
    // el motor hunde el centro del bloque en la pared: lo que cuenta es si alguna parte queda por delante del carril
    if (maxZ < 1.5) continue;
    let suelo = Infinity;
    for (let x = x0; x <= x1 + 0.01; x += Math.max(0.5, (x1 - x0) / 8)) suelo = Math.min(suelo, mundo.suelo(x));
    const sobra = maxY - (suelo - 0.6);
    if (!(sobra > 0)) continue;
    mtx.elements[13] -= sobra;
    m.setMatrixAt(k, mtx); n++;
  }
  if (n) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }
}
// Las luces sueltas del editor llevan poste y bombilla para verlas; en el juego solo queda su luz (resplandor de la lava…)
function ocultarPostesDeLuz() {
  for (const el of esc.elementos) {
    if (el.tipo !== 'luz') continue;
    const o = obj(el.id);
    if (o) o.traverse(m => { if (m.isMesh) m.visible = false; });
  }
}
function horaEn(x) {
  const h = esc.juego && esc.juego.horas;
  if (!h || !h.length) return null;
  if (x <= h[0][0]) return h[0][1];
  for (let k = 1; k < h.length; k++) if (x <= h[k][0]) return h[k - 1][1] + (h[k][1] - h[k - 1][1]) * (x - h[k - 1][0]) / (h[k][0] - h[k - 1][0]);
  return h[h.length - 1][1];
}
function actualizarHora(dt) {
  if (!c) return;
  const obj = horaEn(cam.iniciada ? cam.x : c.x);
  if (obj == null) return;
  J.hora = J.hora == null ? obj : J.hora + (obj - J.hora) * Math.min(1, dt * 0.8);
  J.tHora -= dt;
  // setHora recalcula cielo, niebla, luces y vegetación: unas pocas veces por segundo basta
  if (J.tHora <= 0 && Math.abs(J.hora - (escena.hora == null ? -99 : escena.hora)) > 0.012) {
    escena.setHora(J.hora); J.tHora = 0.25;
    // la exposición depende de lo oscuro que esté: si ha cambiado (sobre todo al reaparecer lejos), se aplica en el acto
    if (NIVEL.exposicion && escena.estadoLuzDia) {
      const luz = luzNivel(Math.sqrt(clamp(1 - escena.estadoLuzDia.dia, 0, 1)));
      if (Math.abs(luz.exposicion - escena.iluminacion.exposicion) > 0.015) { Object.assign(escena.iluminacion, luz); escena.setHora(J.hora); }
    }
  }
  if (luzRobot) {
    const dia = escena.estadoLuzDia ? escena.estadoLuzDia.dia : 1, noche = clamp(1 - dia * 1.15, 0, 1);
    luzRobot.intensity = 0.01 + noche * 9 * (1 - 0.5 * clamp(J.cueva / 0.8, 0, 1));
    luzRobot.position.set(c.x + c.dir * 0.6, c.y + 2.6, zc() + 2.2);
  }
}

// Nieve o lluvia a lo largo del recorrido (esc.juego.clima = { tipo, tramos: [[x, intensidad, viento], …] }):
// se interpola por la x de la cámara y se pasa al clima del motor unas pocas veces por segundo
function climaEn(x) {
  const cl = esc.juego && esc.juego.clima, t = cl && cl.tramos;
  if (!t || !t.length) return null;
  let k = t.length - 1;
  if (x <= t[0][0]) k = 0;
  else for (let i = 1; i < t.length; i++) if (x <= t[i][0]) {
    const u = (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
    return { tipo: cl.tipo, i: t[i - 1][1] + (t[i][1] - t[i - 1][1]) * u, v: t[i - 1][2] + (t[i][2] - t[i - 1][2]) * u };
  }
  return { tipo: cl.tipo, i: t[k][1], v: t[k][2] };
}
function actualizarClima(dt) {
  if (!c) return;
  const o = climaEn(cam.iniciada ? cam.x : c.x);
  if (!o) return;
  J.tClima -= dt;
  if (J.tClima > 0) return;
  J.tClima = 0.3;
  const a = J.clima;
  if (a && Math.abs(a.i - o.i) < 0.03 && Math.abs(a.v - o.v) < 0.03) return;
  J.clima = o;
  escena.setClima(o.tipo, o.i, o.v);
}

// Placas de hielo que se caen: tiemblan mientras crujen, caen al agua y, al volver, suben despacio desde ella
function actualizarCaidizas(dt) {
  for (const q of caidizas) {
    const o = q.obj, p = q.p;
    if (!o) continue;
    if (p.estadoCae === 'cruje') {
      const k = 1 - Math.max(0, p.tCae) / p.cae;
      o.position.x = q.baseX + Math.sin(J.t * 70) * 0.05 * (0.4 + k);
      o.position.y = q.baseY - k * 0.12;
      o.rotation.z = Math.sin(J.t * 53) * 0.025 * k;
    } else if (p.estadoCae === 'caida') {
      if (!o.visible) continue;
      q.vy = Math.max(q.vy - 24 * dt, -14);
      o.position.y += q.vy * dt;
      o.rotation.z += dt * 0.9 * (p.cx0 % 2 ? 1 : -1);
      const lv = lavaBajo((p.cx0 + p.cx1) / 2);
      const yAgua = lv ? lv.y : mundo.agua;
      if (!q.salpico && o.position.y < yAgua + 0.2) {
        q.salpico = true;
        if (Math.abs((p.cx0 + p.cx1) / 2 - cam.x) < 40) { efectos.salpicadura((p.cx0 + p.cx1) / 2, yAgua, zc(), 0.7); son.chapuzon(0.45); }
      }
      if (o.position.y < yAgua - 2.5) o.visible = false;
    } else if (q.tSube > 0) {
      q.tSube = Math.max(0, q.tSube - dt);
      const u = 1 - q.tSube / 0.6;
      o.visible = true; o.position.x = q.baseX; o.rotation.z = 0;
      o.position.y = q.baseY - 1.4 * (1 - u) * (1 - u);
    } else if (o.position.y !== q.baseY || o.position.x !== q.baseX) {
      o.position.set(q.baseX, q.baseY, o.position.z); o.rotation.z = 0; o.visible = true;
    }
  }
}
// La lava o el agua helada que hay en x (o null)
function lavaBajo(x) { return (mundo.lavas || []).find(l => x > l.x0 && x < l.x1) || null; }
function reiniciarCaidizas() {
  fis.reiniciarCaidizas();
  for (const q of caidizas) {
    q.vy = 0; q.tSube = 0; q.salpico = false;
    if (q.obj) { q.obj.position.set(q.baseX, q.baseY, q.obj.position.z); q.obj.rotation.z = 0; q.obj.visible = true; }
  }
}

// El polvo que levanta el robot: nieve en los niveles con nieve, escarcha en el hielo, tierra en los demás
function colorPolvo(fuerte) {
  if (c && c.enHielo) return '#e4f3ff';
  const cl = esc.juego && esc.juego.clima;
  if (cl && cl.tipo === 'nieve') return '#f3f7fb';
  return fuerte ? '#d8c8a8' : '#cdbd98';
}

// La cueva del carril se ve en corte: su pared de delante se recorta en z = zCorte (clipping de Three.js) y la roca de
// encima la tapa un frente de montaña con la misma piedra de la cueva; dentro, penumbra (opción profundidadCueva).
function cortarCuevas() {
  for (const cv of mundo.cuevas || []) {
    const g = obj(cv.id);
    if (!g) continue;
    const zCorte = zc() + cv.zCorte;
    const plano = new THREE.Plane(new THREE.Vector3(0, 0, -1), zCorte);
    const clones = new Map();
    const propio = (m, k) => Object.prototype.hasOwnProperty.call(m, k);
    const recortar = m => {
      if (!m) return m;
      if (Array.isArray(m)) return m.map(recortar);
      let k = clones.get(m);
      if (!k) {
        k = m.clone();
        // el sombreado propio de la piedra (onBeforeCompile) no lo copia clone()
        if (propio(m, 'onBeforeCompile')) k.onBeforeCompile = m.onBeforeCompile;
        if (propio(m, 'customProgramCacheKey')) k.customProgramCacheKey = m.customProgramCacheKey;
        k.clippingPlanes = [plano];
        clones.set(m, k);
      }
      return k;
    };
    g.updateMatrixWorld(true);
    const caja = new THREE.Box3(), tam = new THREE.Vector3();
    let matPiedra = null;
    g.traverse(o => {
      if (!o.material || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
      caja.setFromObject(o); caja.getSize(tam);
      // lo pequeño que queda delante del corte (antorchas, piedras, hierbas de la pared de delante) se quita
      if (caja.min.z > zCorte - 0.15 && tam.length() < 7) { o.visible = false; return; }
      if (!matPiedra && o.isMesh && !Array.isArray(o.material) && o.material.vertexColors && o.material.map && tam.length() > 20) matPiedra = o.material;
      o.material = recortar(o.material);
    });
    const tapa = crearTapaCueva(cv, zCorte, matPiedra);
    if (tapa) scene.add(tapa);
    const repisa = crearRepisaCueva(cv, zCorte, matPiedra);
    if (repisa) scene.add(repisa);
  }
}
// Frente de roca sobre la cueva cortada: del techo de la cueva hasta una cresta irregular, que se afila a los lados
function crearTapaCueva(cv, zCorte, matPiedra) {
  const xa = Math.min(cv.x0, cv.x1), xb = Math.max(cv.x0, cv.x1), ala = 9;
  const techo = x => {
    let y = null;
    for (const q of cv.techo) if (x >= q.x0 - 1e-6 && x <= q.x1 + 1e-6) y = y == null ? q.y : Math.min(y, q.y);
    if (y == null) y = x < (xa + xb) / 2 ? cv.techo[0].y : cv.techo[cv.techo.length - 1].y;
    return y;
  };
  const yIni = techo(xa + 0.01), yFin = techo(xb - 0.01);
  const cresta = x => cv.suelo + 15.5 + Math.sin(x * 0.13) * 3 + Math.sin(x * 0.31 + 1.7) * 1.8 + Math.sin(x * 0.9 + 0.4) * 0.5;
  const abajo = x => x < xa ? yIni + (xa - x) * 1.15 : x > xb ? yFin + (x - xb) * 1.15 : techo(x) - 0.05;
  const arriba = x => {
    const lado = x < xa ? xa - x : x > xb ? x - xb : 0;
    return Math.max(abajo(x), cresta(x) - lado * 1.9);
  };
  const paso = 0.7, n = Math.ceil((xb - xa + 2 * ala) / paso), filas = 12;
  const pos = [], color = [], uv = [], idx = [];
  const N = (x, y) => Math.sin(x * 1.7 + y * 0.9) * 0.5 + Math.sin(x * 0.63 - y * 1.31 + 2) * 0.5;
  for (let i = 0; i <= n; i++) {
    const x = xa - ala + (xb - xa + 2 * ala) * i / n, y0 = abajo(x), y1 = arriba(x);
    for (let f = 0; f <= filas; f++) {
      const u = f / filas, y = y0 + (y1 - y0) * u;
      const borde = Math.min(u * 6, 1); // junto al hueco de la cueva, la roca sale menos y es más oscura
      pos.push(x, y, zCorte + 0.08 + (0.25 + N(x, y) * 0.45) * borde * (1 - Math.max(0, u - 0.85) * 4));
      const b = (u < 0.04 ? 0.62 : 0.34 + 0.16 * borde) * (0.88 + N(x * 0.4, y * 0.4) * 0.12); // roca de delante, en sombra
      color.push(b, b * 0.98, b * 0.95);
      uv.push(x / 3, y / 3);
    }
    if (i < n) for (let f = 0; f < filas; f++) { const k = i * (filas + 1) + f, k2 = k + filas + 1; idx.push(k, k2, k + 1, k + 1, k2, k2 + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = matPiedra || new THREE.MeshStandardMaterial({ color: '#8a847c', vertexColors: true, roughness: 0.95 });
  const m = new THREE.Mesh(geo, mat);
  m.name = 'tapa-cueva-' + cv.id; m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Bajo el suelo cortado de la cueva el motor quita el terreno (dentro del volumen de la cueva): una repisa de roca a
// la altura del suelo y su caída tapan ese hueco (salvo en los abismos, que se ven abiertos)
function crearRepisaCueva(cv, zCorte, matPiedra) {
  const xa = Math.min(cv.x0, cv.x1), xb = Math.max(cv.x0, cv.x1), fondo = 6.5, caida = 14, fuera = 4;
  const tramos = [];
  let x = xa - fuera;
  for (const ab of (cv.abismos || []).slice().sort((p, q) => p.x0 - q.x0)) { if (ab.x0 > x) tramos.push([x, ab.x0]); x = Math.max(x, ab.x1); }
  if (xb + fuera > x) tramos.push([x, xb + fuera]);
  const pos = [], color = [], uv = [], idx = [];
  const y0 = cv.suelo - 0.05, z0 = zCorte - 0.4;
  // fuera de la cueva (junto a las bocas) sigue el terreno, un pelo por debajo: solo asoma donde el motor lo recorta
  const yEn = x => (x < xa || x > xb ? Math.min(cv.suelo, mundo.suelo(x)) : cv.suelo) - 0.05 + Math.sin(x * 2.1) * 0.03;
  const cara = (a, b, c, d, br) => { // cuadrilátero a-b-c-d
    const k = pos.length / 3;
    for (const v of [a, b, c, d]) { pos.push(...v); color.push(br, br * 0.97, br * 0.93); uv.push(v[0] / 3, (v[1] + v[2]) / 3); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  for (const [a, b] of tramos) {
    const n = Math.max(1, Math.ceil((b - a) / 0.75));
    for (let i = 0; i < n; i++) {
      const xa1 = a + (b - a) * i / n, xb1 = a + (b - a) * (i + 1) / n, dentro = (xa1 + xb1) / 2 >= xa && (xa1 + xb1) / 2 <= xb;
      // (junto a las bocas el recorte del motor también entra hacia el fondo: ahí la repisa empieza más atrás)
      const ya = yEn(xa1), yb = yEn(xb1), z1 = zCorte + (dentro ? fondo : 3), zi = dentro ? z0 : zc() - 4.6;
      cara([xa1, ya, z1], [xb1, yb, z1], [xb1, yb, zi], [xa1, ya, zi], 0.55);                 // repisa
      if (dentro) cara([xa1, ya - caida, z1], [xb1, yb - caida, z1], [xb1, yb, z1], [xa1, ya, z1], 0.4); // caída de delante
    }
    const z1 = zCorte + fondo; // costados en los bordes de los abismos
    if (a > xa - fuera) cara([a, y0 - caida, z0], [a, y0 - caida, z1], [a, y0, z1], [a, y0, z0], 0.35);
    if (b < xb + fuera) cara([b, y0 - caida, z1], [b, y0 - caida, z0], [b, y0, z0], [b, y0, z1], 0.35);
  }
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, matPiedra || new THREE.MeshStandardMaterial({ color: '#6f6a63', vertexColors: true, roughness: 0.95 }));
  m.name = 'repisa-cueva-' + cv.id; m.receiveShadow = true;
  return m;
}

// Selector de nivel de la portada (y textos del nivel)
function prepararPortada() {
  $('nombre-nivel').textContent = NIVEL.nombre;
  $('pista-gemas').textContent = NIVEL.gemas;
  document.title = 'Robot Alado · ' + NIVEL.nombre;
  const caja = $('niveles');
  caja.hidden = !!NIVEL.propio;
  const pr = leerProgreso();
  caja.innerHTML = NIVELES.map(n => {
    const d = pr[n.n], e = contarEstrellas(d);
    return `<button data-nivel="${n.n}" class="${n.n === NIVEL.n ? 'activo' : ''}" aria-label="Nivel ${n.n}, ${n.nombre}, ${e} de 3 estrellas">
      <img src="assets/juego25d/nivel${n.n}.jpg" alt="" loading="lazy"><span class="n">${n.n}</span>
      <span class="pie"><b>${n.nombre}</b><small><i class="est">${'★'.repeat(e)}<u>${'★'.repeat(3 - e)}</u></i>${d && d.tiempo ? fmtTiempo(d.tiempo) : ''}</small></span></button>`;
  }).join('');
  for (const b of caja.querySelectorAll('button')) b.addEventListener('click', () => { const n = +b.dataset.nivel; if (n !== NIVEL.n) irANivel(n, false); });
}
function siguienteNivel() { return NIVEL.propio ? null : NIVELES.find(n => n.n === NIVEL.n + 1) || null; }
function irANivel(n, jugar = true) {
  const q = new URLSearchParams(location.search);
  q.delete('id'); q.delete('semilla'); q.delete('jugar'); q.set('nivel', n);
  location.href = location.pathname + '?' + q.toString() + (jugar ? '&jugar' : '');
}

// Emblema de los bloques de suministros: estrella de luz en la cara de delante (se apaga al vaciarse)
function crearEmblema() {
  const f = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.26 : 0.62;
    if (k) f.lineTo(Math.cos(a) * r, Math.sin(a) * r); else f.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(f), new THREE.MeshBasicMaterial({ color: '#fff1a8', toneMapped: false }));
  m.userData.encendido = true;
  return m;
}

// ---------------------------------------------------------------------------
// Partida
// ---------------------------------------------------------------------------
function reiniciarNivel() {
  Object.assign(J, { t: 0, tiempo: 0, monedas: 0, vidas: VIDAS, enemigos: 0, control: null, tInv: 0, tAtaque: 0, tEnfriar: 0, tHerido: 0, tMuerto: 0, tFinal: 0 });
  J.gemas = new Set();
  for (const m of monedas) { m.cogida = false; const g = obj(m.id); if (g) g.visible = true; }
  for (const g of gemas) { g.cogida = false; const o = obj(g.id); if (o) o.visible = true; }
  for (const k of controles) { k.activo = false; const f = pieza(k.id); if (f.setActivo) f.setActivo(false, true); }
  Object.assign(J, { racha: 0, tRacha: 0, mejorRacha: 0, escudo: false, recogidas: 0, tCongelado: 0, rastro: [], tRastro: 0, tFuegos: 0, continuaciones: 0 });
  rastroRecord = leerRastro(claveNivel());
  for (const b of bloques) {
    b.restantes = b.sorpresa || 0;
    if (b.emblema) { b.emblema.material.color.set('#fff1a8'); b.emblema.userData.encendido = true; }
  }
  for (const k of cofres) { if (k.abierto && pieza(k.id).alternar) pieza(k.id).alternar(); k.abierto = false; k.tAbierto = 0; }
  for (const g of gemas) if (g.cofre) { const o = obj(g.id); if (o) o.visible = false; }
  J.tPluma = 0; J.tDoble = 0; J.hora = null; J.clima = null; J.tClima = 0;
  const puerta = mundo.meta && mundo.meta.puerta && pieza(mundo.meta.puerta);
  if (puerta && puerta.setAbierta) puerta.setAbierta(false, true);
  reiniciarJefe();
  revivirEnemigos();
  reiniciarCaidizas();
  quitarSueltas();
  colocarJugador(mundo.inicio.x);
  refrescarHUD(true);
}
function revivirEnemigos() { for (const p of peligros) { p.vivo = true; if (p.mente) p.mente.reiniciar(); const o = obj(p.id); if (o) o.visible = true; } }
function colocarJugador(x) {
  c = crearCuerpo(x, mundo.suelo(x));
  const sp = fis.soporte(x, -1e4, techoEn(x) - 2); // el apoyo más alto en esa x (suelo, plataforma o bloque) bajo techo
  if (sp) { c.y = sp.y; c.soporte = sp.p; }
  cam.iniciada = false;
  if (estela) estela.cortar();
}
// Altura del techo de cueva en x (o Infinity)
function techoEn(x) {
  let y = Infinity;
  for (const cv of mundo.cuevas || []) for (const q of cv.techo) if (x >= q.x0 && x <= q.x1) y = Math.min(y, q.y);
  return y;
}
// ¿Está x dentro de una cueva? Devuelve la cueva o null
function cuevaEn(x) {
  for (const cv of mundo.cuevas || []) if (x > Math.min(cv.x0, cv.x1) && x < Math.max(cv.x0, cv.x1)) return cv;
  return null;
}
function empezar() {
  for (const id of ['portada', 'final', 'pausa']) $(id).hidden = true;
  J.estado = 'jugando';
  despertarSonido();
  if (J.tiempo === 0) presentar();
}
// Al empezar, la cámara baja desde lo alto mientras sale el nombre del nivel (ya se puede jugar)
function presentar() {
  cam.intro = 1;
  const t = $('titulo-nivel');
  t.querySelector('small').textContent = NIVEL.propio ? 'Tu nivel' : 'Nivel ' + NIVEL.n;
  t.querySelector('b').textContent = NIVEL.nombre;
  t.classList.remove('visible'); void t.offsetWidth; t.classList.add('visible');
}
// Clave del progreso guardado: el número de nivel, o el id de un escenario propio
const claveNivel = () => (NIVEL.propio ? String(esc.id) : String(NIVEL.n));
const vibrar = ms => { if (TACTIL && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* no se puede */ } } };
function alternarPausa() {
  if (J.estado === 'jugando') { J.estado = 'pausa'; $('pausa').hidden = false; }
  else if (J.estado === 'pausa') { J.estado = 'jugando'; $('pausa').hidden = true; }
}

function sumarMonedas(n) {
  const antes = J.monedas;
  J.monedas += n;
  if (Math.floor(J.monedas / 100) > Math.floor(antes / 100)) { J.vidas++; son.vida(); aviso('¡Vida extra!'); }
}
// Racha: monedas y enemigos seguidos, sin pausa. A las 12 regala un escudo que aguanta un golpe
function sumarRacha(n) {
  J.racha = J.tRacha > 0 ? J.racha + n : n; J.tRacha = RACHA.ventana; J.mejorRacha = Math.max(J.mejorRacha, J.racha);
  if (J.racha >= RACHA.escudo && !J.escudo) { J.escudo = true; J.racha = 0; J.tRacha = 0; son.escudo(); aviso('🛡 ¡Racha! Escudo'); efectos.onda(c.x, c.y + 1, zc(), '#8fdcff', 3.4); }
}
function cogerMoneda(m) {
  m.cogida = true; J.recogidas++;
  const g = obj(m.id); if (g) g.visible = false;
  sumarRacha(1); sumarMonedas(1); son.moneda(J.racha);
  efectos.chispas(m.x, m.y, zc(), '#ffe27a', 7);
}

function herir(dir) {
  if (J.tInv > 0 || J.estado !== 'jugando') return;
  J.racha = 0; J.tRacha = 0; vibrar(60);
  if (J.escudo) { // el escudo se rompe y no se pierde nada
    J.escudo = false; J.tInv = 1.4; J.tHerido = 0.25; cam.sacudida = 0.2; son.escudoRoto();
    fis.empujar(c, dir || -c.dir); efectos.chispas(c.x, c.y + 1, zc(), '#8fdcff', 26); efectos.onda(c.x, c.y + 1, zc(), '#bfeaff', 3.4);
    return;
  }
  if (J.monedas > 0) {
    const pierde = Math.min(J.monedas, 20); // como mucho 20; saltan hasta 16 y se pueden recuperar
    soltarMonedas(Math.min(pierde, 16));
    J.monedas -= pierde;
    son.dano(); son.perderMonedas();
    fis.empujar(c, dir || -c.dir);
    J.tInv = 2; J.tHerido = 0.45; cam.sacudida = 0.25;
  } else morir('golpe');
}
function morir(causa) {
  if (J.estado !== 'jugando') return;
  vibrar(140); J.racha = 0; J.tRacha = 0; J.escudo = false;
  J.vidas--; J.estado = 'muerto'; J.tMuerto = 1.9; J.causa = causa;
  if (causa === 'agua') { efectos.salpicadura(c.x, mundo.agua, zc()); son.caida(); c.vy = Math.min(c.vy, -3); }
  else if (causa === 'abismo') { son.caida(); c.vy = Math.min(c.vy, -3); }
  else if (causa === 'helada') { // el agua helada: chapuzón y el robot se queda helado, hundiéndose despacio
    const lv = lavaBajo(c.x);
    efectos.salpicadura(c.x, lv ? lv.y : c.y, zc(), 0.8); son.congelado(); c.vy = 0; c.vx = 0; cam.sacudida = 0.15;
    efectos.chispas(c.x, c.y + 1, zc(), '#dff6ff', 22);
  }
  else if (causa === 'lava') {
    son.quemadura(); c.vy = 0; cam.sacudida = 0.2;
    efectos.chispas(c.x, c.y + 0.6, zc(), '#ffb347', 26); efectos.polvo(c.x, c.y + 0.4, zc(), 10, '#3a3430', 2.5);
  }
  else { son.dano(); c.vy = 13; c.vx = 0; cam.sacudida = 0.3; }
  quitarSueltas();
}
function reaparecer() {
  if (J.vidas <= 0) { finPartida(false); return; }
  const k = J.control;
  colocarJugador(k ? k.x - 1.5 : mundo.inicio.x);
  revivirEnemigos();
  reiniciarCaidizas();
  reiniciarJefe();
  J.estado = 'jugando'; J.tInv = 1.4; J.tHerido = 0; J.tAtaque = 0; J.tPluma = 0;
  refrescarHUD(true);
}
function finPartida(gano) {
  J.estado = gano ? 'victoria' : 'fin';
  const f = $('final');
  $('final-titulo').textContent = gano ? '¡Nivel completado!' : 'Fin de la partida';
  $('final-sub').textContent = gano ? NIVEL.fin : 'Te has quedado sin vidas.';
  $('btn-siguiente').hidden = !(gano && siguienteNivel());
  const res = gano ? guardarResultado(claveNivel(), { tiempo: J.tiempo, monedas: J.recogidas, totalMonedas: monedas.length, gemas: J.gemas.size, totalGemas: gemas.length }) : null;
  if (gano && res.record) guardarRastro(claveNivel(), J.rastro);
  $('btn-continuar').hidden = gano || !J.control;
  $('final-estrellas').hidden = !gano;
  if (gano) {
    const nombres = { meta: 'Llegar a la meta', gemas: 'Las ' + gemas.length + ' gemas', monedas: Math.ceil(monedas.length * META_MONEDAS) + ' monedas' };
    $('final-estrellas').innerHTML = Object.keys(nombres).map((k, i) => `<div class="${res.estrellas[k] ? 'ganada' : res.junta[k] ? 'antes' : ''}" style="--i:${i}"><i>★</i><span>${nombres[k]}</span></div>`).join('');
    Object.keys(nombres).forEach((k, i) => { if (res.estrellas[k]) setTimeout(() => son.estrella(i), 2700 + i * 350); });
  }
  const record = !gano ? '' : res.record ? (res.anterior ? '¡Nuevo récord! Antes: ' + fmtTiempo(res.anterior) : '') : 'Récord: ' + fmtTiempo(res.anterior);
  $('final-datos').innerHTML = `
    <div><span>Tiempo</span><b>${fmtTiempo(J.tiempo)}</b></div>
    <div><span>Monedas</span><b>${J.recogidas} / ${monedas.length}</b></div>
    <div><span>Gemas</span><b>${J.gemas.size} / ${gemas.length}</b></div>
    <div><span>Enemigos</span><b>${J.enemigos}</b></div>` + (record ? `<p class="record">${record}</p>` : '');
  J.tFuegos = gano ? 6 : 0;
  setTimeout(() => { f.hidden = false; }, gano ? 2300 : 600);
  if (gano) son.meta(); else son.finPartida();
  const puerta = gano && mundo.meta && mundo.meta.puerta && pieza(mundo.meta.puerta);
  if (puerta && puerta.setAbierta) { puerta.setAbierta(true, false); efectos.chispas(mundo.meta.x, mundo.meta.y + 4, zc() - 8, '#ffcf7a', 30); }
}

// Sin vidas: seguir desde el último faro con tres vidas nuevas y sin monedas (el tiempo sigue contando)
function continuar() {
  if (J.estado !== 'fin' || !J.control) return;
  $('final').hidden = true;
  J.vidas = VIDAS; J.monedas = 0; J.continuaciones++;
  despertarSonido(); reaparecer();
}

// Luz de cada nivel. Con calidad baja (sin sombras) la imagen queda apagada y se abre algo más; de noche, bastante más
function luzNivel(noche) {
  const movil = CALIDAD === 'baja';
  return { exposicion: NIVEL.exposicion * (movil ? 1.1 : 1) * (1 + (NIVEL.noche || 0.5) * (noche || 0)), intensidadSol: 1.2, intensidadAmbiente: (movil ? 1.25 : 1.1) * (1 + 0.8 * (noche || 0)) };
}

// Monedas que salen despedidas al recibir un golpe (se pueden volver a coger durante unos segundos)
function soltarMonedas(n) {
  for (let k = 0; k < n; k++) {
    const m = new THREE.Mesh(GEO_MONEDA, MAT_MONEDA);
    const a = Math.PI * (0.15 + 0.7 * (k / Math.max(1, n - 1))), v = 7 + (k % 3) * 2;
    m.position.set(c.x, c.y + 1.2, zc());
    scene.add(m);
    sueltas.push({ m, x: c.x, y: c.y + 1.2, vx: Math.cos(a) * v * (k % 2 ? 1 : -1) * 0.8, vy: Math.sin(a) * v, t: 0 });
  }
}
function quitarSueltas() { for (const s of sueltas) scene.remove(s.m); sueltas = []; }
function actualizarSueltas(dt) {
  for (let i = sueltas.length - 1; i >= 0; i--) {
    const s = sueltas[i];
    s.t += dt; s.vy -= 30 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const suelo = fis.pisable(s.x);
    if (s.y < suelo + 0.5 && s.vy < 0 && s.y > suelo - 1) { s.y = suelo + 0.5; s.vy = -s.vy * 0.55; s.vx *= 0.8; }
    s.m.position.set(s.x, s.y, zc()); s.m.rotation.y += dt * 10;
    s.m.visible = s.t < 3 || Math.floor(s.t * 14) % 2 === 0;
    const cogible = s.t > 0.6 && J.estado === 'jugando' && Math.abs(s.x - c.x) < 1.1 && s.y > c.y - 0.6 && s.y < c.y + 2.4;
    if (cogible) { sumarMonedas(1); son.moneda(); efectos.chispas(s.x, s.y, zc(), '#ffe27a', 5); }
    if (cogible || s.t > 4 || s.y < mundo.muerteY - 2) { scene.remove(s.m); sueltas.splice(i, 1); }
  }
}

// ---------------------------------------------------------------------------
// Bucle de juego
// ---------------------------------------------------------------------------
function actualizarJuego(dt, e) {
  J.t += dt; J.tiempo += dt;
  J.tInv = Math.max(0, J.tInv - dt); J.tAtaque = Math.max(0, J.tAtaque - dt); J.tEnfriar = Math.max(0, J.tEnfriar - dt); J.tHerido = Math.max(0, J.tHerido - dt);
  if (J.tRacha > 0) { J.tRacha -= dt; if (J.tRacha <= 0) J.racha = 0; }
  // en el aire, el botón de ataque es el impulso alado (uno por salto): un tirón recto que además derriba
  if (e.atacarPulsado && !c.enSuelo && !c.nadando && !c.colgado && !c.usoImpulso && !c.picado) { e.impulsoPulsado = true; e.atacarPulsado = false; }
  if (e.atacarPulsado && J.tEnfriar <= 0 && !c.picado) {
    J.tAtaque = 0.5; J.tEnfriar = 0.62; J.reiniciarAtaque = true;
    son.ataque(); efectos.onda(c.x, c.y + 1, zc(), '#9fe8ff', 2.4);
  }
  J.tPluma = Math.max(0, J.tPluma - dt); J.tDoble = Math.max(0, J.tDoble - dt);
  c.dobleSalto = J.tPluma > 0;
  const sucesos = fis.avanzar(c, e, dt, J.t);
  for (const s of sucesos) suceso(s, e);
  if (J.estado !== 'jugando') return;
  // polvo al correr
  J.tPolvo -= dt;
  if (c.enSuelo && Math.abs(c.vx) > 9 && J.tPolvo <= 0) { J.tPolvo = 0.07; efectos.polvo(c.x - c.dir * 0.3, c.y, zc(), c.enHielo ? 2 : 1, colorPolvo(), 1.2); }
  if (c.planeando && J.tPolvo <= 0) { J.tPolvo = 0.09; efectos.chispas(c.x - c.dir * 0.6, c.y + 1.2, zc() - 0.3, '#bfefff', 1); }
  // bajo el agua salen burbujas
  J.tBurbuja -= dt;
  if (c.nadando && c.agua && c.y + 1.6 < c.agua.y && J.tBurbuja <= 0) { J.tBurbuja = 0.16 + Math.random() * 0.2; efectos.burbujas(c.x + c.dir * 0.3, c.y + 1.5, zc() + 0.4, c.agua.y, 2); }
  // chispas de la polea en la tirolina
  J.tCable -= dt;
  if (c.colgado && J.tCable <= 0) { J.tCable = 0.05; efectos.chispas(c.x - c.dir * 0.2, c.y + fis.A.colgar, zc(), '#ffd89a', 2); }
  // rastro de la carrera (para el fantasma del récord)
  J.tRastro -= dt;
  if (J.tRastro <= 0) { J.tRastro += PASO_RASTRO; if (J.rastro.length < 9000) J.rastro.push(c.x, c.y); }
  actualizarEnemigos(dt);
  if (jefe) actualizarJefe(dt);
  if (J.estado === 'jugando') interacciones();
}

// ----- Enemigos con conducta (enemigos.mjs): aquí se mueven y se dibujan -----
const NOMBRE_ANIM = { ronda: 'andar', alerta: 'alerta', embiste: 'correr', cansado: 'cansado', golpeado: 'golpe', muere: 'muere', picado: 'planear' };
function actualizarEnemigos(dt) {
  const j = J.estado === 'jugando' ? c : null;
  for (const p of peligros) {
    const m = p.mente;
    if (!m || m.fuera) continue;
    if (Math.abs(m.x - cam.x) > 48) continue; // lejos no se mueven
    for (const ev of m.avanzar(dt, j)) {
      if (ev === 'alerta') { son.alerta(); efectos.signo(m.x, m.y + p.el.props.alto + 1.1, zc() + 0.3); }
      else if (ev === 'carga') { son.grunido(); efectos.polvo(m.x, m.y, zc(), 8, colorPolvo(true), 2.4); }
      else if (ev === 'picado') son.aleteo();
    }
    if (m.estado === 'embiste' && Math.random() < dt * 22) efectos.polvo(m.x - m.dir * 0.7, m.y, zc(), 1, colorPolvo(true), 1.4);
    if (m.fuera) { const o = obj(p.id); if (o) o.visible = false; }
    pintarEnemigo(p, m);
  }
}
function pintarEnemigo(p, m) {
  const d = pieza(p.id), vuela = m.conducta === 'vuela', e = d.estado || (d.estado = {});
  e.x = m.x; e.y = m.y; e.z = zc(); e.dir = m.dir; e.vel = m.v;
  e.anim = vuela && m.estado === 'ronda' ? 'volar' : NOMBRE_ANIM[m.estado] || 'quieto';
  e.tinte = m.estado === 'golpeado' ? 0.7 * (1 - m.t / 0.5) : m.estado === 'alerta' ? 0.16 * Math.abs(Math.sin(m.t * 16)) : 0;
  e.opacidad = m.estado === 'muere' ? clamp(1 - (m.t - 0.55) / 0.5, 0, 1) : 1;
  e.sueloSombra = vuela ? m.ySuelo : null;
}

// ----- La jefa (jefe.mjs): arena cerrada, bolas de hielo, pasadas rasantes y barra de vida -----
function reiniciarJefe() {
  if (!jefe) return;
  jefe.reiniciar(); mundo.limites = Object.assign({}, limitesNivel || (limitesNivel = Object.assign({}, mundo.limites)));
  $('jefe').hidden = true;
  if (bolas3D) bolas3D.actualizar([], 0, 0);
}
let limitesNivel = null;
const ANIM_JEFE = { duerme: 'cansado', despierta: 'despegar', vuelo: 'volar', aviso: 'planear', pasada: 'planear', posada: 'cansado', golpeada: 'golpe', muere: 'muere', vencida: 'muere' };
function actualizarJefe(dt) {
  const A = jefe.arena, z = zc();
  if (jefe.estado === 'duerme' && c.x > A.x0 + 3 && c.x < A.x1 && J.estado === 'jugando') {
    jefe.despertar(); mundo.limites = { x0: A.x0, x1: A.x1 };
    if (!J.escudo) { J.escudo = true; son.escudo(); } // el faro de la cumbre protege: se empieza el combate con escudo
    son.rugido(); cam.sacudida = 0.9; vibrar(200); aviso(A.nombre || '¡La guardiana despierta!');
    $('jefe').hidden = false; $('jefe-nombre').textContent = A.titulo || 'Guardiana';
  }
  for (const ev of jefe.avanzar(dt, J.estado === 'jugando' ? c : null)) {
    if (ev.tipo === 'escupe') { son.escupe(); efectos.chispas(ev.x, ev.y, z, '#9fdcff', 8); }
    else if (ev.tipo === 'aviso') { son.alerta(); efectos.signo(ev.x, ev.y + 4, z + 0.5); }
    else if (ev.tipo === 'pasada') { son.grunido(); son.aleteo(); }
    else if (ev.tipo === 'posa') { son.golpe(); cam.sacudida = 0.3; efectos.polvo(ev.x, A.y, z, 14, '#eef6ff', 4); }
    else if (ev.tipo === 'derribada') { son.golpeJefe(); cam.sacudida = 0.5; J.tCongelado = 0.09; efectos.chispas(ev.x, ev.y + 1.5, z, '#ffd27a', 30); aviso('¡Derribada! ¡Ahora!'); }
    else if (ev.tipo === 'rompe') { son.ruido(0.18, 0.2, 3600); efectos.chispas(ev.x, ev.y + 0.2, z, '#dff4ff', 12); efectos.polvo(ev.x, ev.y, z, 4, '#eaf6ff', 2); }
    else if (ev.tipo === 'vuela') son.aleteo();
    else if (ev.tipo === 'vencida') { mundo.limites = Object.assign({}, limitesNivel); $('jefe').hidden = true; aviso('¡El camino está libre!'); son.vida(); }
  }
  if (J.estado !== 'jugando') return;
  const atacando = J.tAtaque > 0 || c.tImpulso > 0;
  for (const b of jefe.bolas) {
    if (b.devuelta) continue;
    const d = Math.hypot(b.x - c.x, b.y - (c.y + 1));
    if (atacando && d < 2.5) { jefe.devolver(b); son.devuelve(); J.tCongelado = 0.05; efectos.chispas(b.x, b.y, z, '#ffd27a', 16); sumarRacha(1); }
    else if (toca(b.x - 0.35, b.x + 0.35, b.y - 0.35, b.y + 0.35)) { b.rota = true; b.y = -1e4; herir(Math.sign(c.x - b.x) || -c.dir); }
  }
  if (!jefe.activa) return;
  const K = jefe.J, x0 = jefe.x - K.radio, x1 = jefe.x + K.radio, arriba = c.vy < -0.5 && c.y > jefe.y + K.alto * 0.45;
  const cerca = atacando && Math.abs(jefe.x - c.x) < K.radio + 1.7 && Math.abs(jefe.y - c.y) < 3;
  const pisa = toca(x0, x1, jefe.y, jefe.y + K.alto) && (arriba || c.picado);
  if (cerca || pisa) {
    const res = jefe.golpear(pisa);
    if (res) {
      son.golpeJefe(); cam.sacudida = 0.6; J.tCongelado = 0.12; vibrar(90); J.tInv = Math.max(J.tInv, 0.8);
      efectos.chispas(jefe.x, jefe.y + 1.6, z, '#bfe8ff', 34); efectos.onda(jefe.x, jefe.y + 1, z, '#dff4ff', 5);
      if (pisa) fis.rebotar(c, activas.has('saltar')); else fis.empujar(c, Math.sign(c.x - jefe.x) || -1);
      if (res === 'muere') { son.rugido(); J.enemigos++; sumarMonedas(20); for (let k = 0; k < 8; k++) efectos.monedaSalta(jefe.x + (k - 3.5) * 0.7, jefe.y + 2, z); }
      return;
    }
  }
  if (jefe.peligrosa && !arriba && toca(x0, x1, jefe.y, jefe.y + K.alto * 0.8)) herir(Math.sign(c.x - jefe.x) || -c.dir);
}
function pintarJefe(dt) {
  if (!jefe || Math.abs(jefe.x - cam.x) > 60) { if (jefe3D) jefe3D.visible = false; return; }
  const z = zc(), vence = jefe.estado === 'muere' || jefe.estado === 'vencida', cr = jefe3D.userData.criatura;
  jefe3D.position.set(jefe.x, jefe.y, z);
  cr.sombra.position.y = jefe.arena.y - jefe.y + 0.06;
  cr.poner({ dir: jefe.dir, anim: ANIM_JEFE[jefe.estado] || 'volar', ritmo: jefe.estado === 'vuelo' ? 1.2 * jefe.velocidad : 1, giroCamara: jefe.estado === 'vuelo' ? 0.55 : 0.35, giraRapido: 7,
    inclina: jefe.estado === 'pasada' ? 0.12 : 0, visible: jefe.estado !== 'vencida' || jefe.t < 1.2,
    tinte: jefe.estado === 'golpeada' || (vence && jefe.t < 0.3) ? Math.max(0, 0.8 - jefe.t * 2) : jefe.estado === 'aviso' ? 0.22 * Math.abs(Math.sin(jefe.t * 14)) : 0,
    opacidad: jefe.estado === 'vencida' ? clamp(1 - jefe.t / 1.1, 0, 1) : 1 }, dt);
  bolas3D.actualizar(jefe.bolas, J.t, z);
}

function suceso(s) {
  switch (s.tipo) {
    case 'salto':
      if (s.doble) { son.dobleSalto(); J.tDoble = 0.5; efectos.chispas(s.x, s.y + 0.4, zc(), '#fff4d6', 12); efectos.onda(s.x, s.y + 0.2, zc(), '#fff4d6', 1.6); break; }
      if (s.tirolina) son.soltar();
      son.salto(); jugador.aplastar = -0.25;
      if (s.agua) { const a = c.agua || fis.aguaEn(s.x, s.y + 1); efectos.salpicadura(s.x, a ? a.y : s.y + 1, zc(), 0.6); son.chapuzon(0.5); }
      else efectos.polvo(s.x, s.y, zc(), 4, colorPolvo(true), 1.2);
      break;
    case 'chapuzon': {
      const fuerte = s.vy < -6;
      efectos.salpicadura(s.x, s.y, zc(), fuerte ? 1 : 0.45); son.chapuzon(fuerte ? 1 : 0.5);
      break;
    }
    case 'impulso':
      son.impulso(); vibrar(12); J.reiniciarAtaque = true; efectos.onda(s.x - s.dir * 0.4, s.y + 1, zc(), '#9fe8ff', 2.6); efectos.chispas(s.x - s.dir * 0.6, s.y + 1.1, zc(), '#bff0ff', 10);
      break;
    case 'brazada': son.brazada(); if (c.agua) efectos.onda(s.x, c.agua.y + 0.03, zc(), '#e6f6ff', 1.3); break;
    case 'aterrizar':
      if (s.vy < -13) { efectos.polvo(s.x, s.y, zc(), 8, colorPolvo(true), 2.2); jugador.golpeAterrizaje(Math.min(1, -s.vy / 40)); }
      break;
    case 'rebote': {
      son.rebote(); jugador.aplastar = -0.3;
      const st = setas.find(q => q === s.plataforma); if (st) st.tGolpe = 0.35;
      break;
    }
    case 'cabezazo': golpearBloque(s.bloque); break;
    case 'picado': son.picado(); break;
    case 'golpe': {
      son.golpe(); cam.sacudida = 0.35; jugador.golpeAterrizaje(1);
      efectos.onda(s.x, s.y + 0.1, zc(), '#ffe0a0', 4.5); efectos.polvo(s.x, s.y, zc(), 14, colorPolvo(true), 4);
      for (const p of peligros) {
        if (!p.vivo || p.clase !== 'patrulla') continue;
        const st = estadoEnemigo(p);
        if (Math.abs(st.x - s.x) < 4 && Math.abs(st.y - s.y) < 2.5) golpearEnemigo(p, st);
      }
      break;
    }
    case 'geiser': son.geiser(); break;
    case 'tirolina': son.tirolina(); efectos.chispas(s.x, s.y + fis.A.colgar, zc(), '#ffd89a', 10); break;
    case 'soltar': son.soltar(); break;
    case 'lava': morir(s.helada ? 'helada' : 'lava'); break;
    case 'cruje': {
      son.cruje();
      const q = caidizas.find(k => k.p.id === s.id);
      if (q) efectos.chispas(s.x, q.p.cy1 + 0.1, zc(), '#eaf7ff', 6);
      break;
    }
    case 'cae': {
      son.hieloRoto(); cam.sacudida = Math.max(cam.sacudida || 0, 0.12);
      efectos.polvo(s.x, s.y, zc(), 10, '#eef8ff', 2.2);
      const q = caidizas.find(k => k.p.id === s.id);
      if (q) { q.vy = -1; q.salpico = false; }
      break;
    }
    case 'vuelve': {
      const q = caidizas.find(k => k.p.id === s.id);
      if (q) { q.tSube = 0.6; q.vy = 0; if (Math.abs((q.p.cx0 + q.p.cx1) / 2 - cam.x) < 40) efectos.onda((q.p.cx0 + q.p.cx1) / 2, q.p.cy1 - 0.3, zc(), '#e6f6ff', 2); }
      break;
    }
    case 'caida': morir(cuevaEn(s.x) ? 'abismo' : 'agua'); break;
    default: break;
  }
}

function golpearBloque(b) {
  if (!b) return;
  b.tGolpe = 0.2;
  // los enemigos que estén encima del bloque salen despedidos
  for (const p of peligros) {
    if (!p.vivo || p.clase !== 'patrulla') continue;
    const st = estadoEnemigo(p);
    const pies = st.y - p.el.props.alto / 2;
    if (st.x > b.cx0 - 0.5 && st.x < b.cx1 + 0.5 && Math.abs(pies - b.cy1) < 0.6) golpearEnemigo(p, st);
  }
  if (b.restantes > 0) {
    b.restantes--;
    sumarMonedas(1); son.moneda();
    efectos.monedaSalta((b.cx0 + b.cx1) / 2, b.cy1 + 0.6, zc());
    if (b.restantes === 0 && b.emblema) { b.emblema.material.color.set('#5a4a30'); b.emblema.userData.encendido = false; }
  } else son.cabezazo();
}

// Dónde está un enemigo: el de conducta propia, según su mente; los demás (peces, bichos), según el reloj del motor
function estadoEnemigo(p) {
  const m = p.mente;
  return m ? { visible: !m.fuera, activo: m.vivo, x: m.x, y: m.centro, z: zc(), golpeable: m.golpeable, peligroso: m.peligroso } : E.estadoPeligro(p.el, J.t);
}
// Un golpe del jugador: el que aguanta varios (props.vida) retrocede. Devuelve si le ha dado
function golpearEnemigo(p, st) {
  if (p.mente) {
    const res = p.mente.golpear(c.x);
    if (!res) return false;
    if (res === 'golpeado') { son.pisoton(); J.tCongelado = 0.05; efectos.chispas(st.x, st.y, zc(), '#ffe0b0', 14); vibrar(25); return true; }
  }
  matarEnemigo(p, st);
  return true;
}
function matarEnemigo(p, st) {
  p.vivo = false;
  const o = obj(p.id); if (o && !p.mente) o.visible = false; // las criaturas acaban su animación
  J.enemigos++; J.tCongelado = 0.06; vibrar(25); sumarRacha(1);
  son.pisoton();
  efectos.polvo(st.x, st.y - 0.3, zc(), 10, p.mente ? colorPolvo(true) : '#8fbf5a', 2.5);
  efectos.chispas(st.x, st.y, zc(), '#ffffff', 10); efectos.onda(st.x, st.y, zc(), '#fff1c8', 2.4);
}

// ¿Se tocan la caja del cuerpo y un rectángulo?
const toca = (x0, x1, y0, y1) => c.x + 0.42 > x0 && c.x - 0.42 < x1 && c.y + 1.85 > y0 && c.y + 0.05 < y1;

function interacciones() {
  const z = zc();
  // monedas y gemas
  for (const m of monedas) if (!m.cogida && Math.abs(m.x - c.x) < 0.45 + m.r && m.y > c.y - m.r && m.y < c.y + 1.9 + m.r) cogerMoneda(m);
  for (const g of gemas) {
    if (g.cofre && !(cofres.find(k => k.id === g.cofre) || {}).abierto) continue; // aún dentro del cofre
    if (g.cofre && J.t - cofres.find(k => k.id === g.cofre).tAbierto < 0.7) continue;
    if (g.cogida || Math.abs(g.x - c.x) > 1.2 || g.y < c.y - 1 || g.y > c.y + 2.9) continue;
    g.cogida = true; J.gemas.add(g.orden);
    const o = obj(g.id); if (o) o.visible = false;
    son.gema(); efectos.chispas(g.x, g.y, z, g.color || '#9fe8ff', 24); efectos.onda(g.x, g.y, z, g.color || '#9fe8ff', 3);
    J.tCongelado = 0.08; vibrar(40); sumarRacha(3);
    aviso(`¡Gema ${J.gemas.size} de ${gemas.length}!`);
  }
  // pluma (doble salto): se coge al tocarla y vuelve a aparecer cuando se acaba
  for (const p of plumas) {
    if (J.tPluma > 0 || Math.abs(p.x - c.x) > 1.2 || p.y + 1 < c.y - 0.6 || p.y > c.y + 2.4) continue;
    J.tPluma = p.duracion; son.potenciador();
    efectos.chispas(p.x, p.y + 1, z, '#fff4d6', 20); efectos.onda(p.x, p.y + 1, z, '#fff4d6', 2.4);
    aviso('🪶 ¡Doble salto durante ' + p.duracion + ' s!');
  }
  for (const p of plumas) if (p.obj) p.obj.visible = J.tPluma <= 0;
  // cofres: se abren al tocarlos (o al girar junto a ellos) y sueltan la gema que guardan
  for (const k of cofres) {
    if (k.abierto) continue;
    const cerca = Math.abs(k.x - c.x) < 1.5 && c.y > k.y - 1 && c.y < k.y + 1.6, giro = J.tAtaque > 0 && Math.abs(k.x - c.x) < 2.6 && Math.abs(k.y - c.y) < 2;
    if (!cerca && !giro) continue;
    k.abierto = true; k.tAbierto = J.t;
    if (pieza(k.id).alternar) pieza(k.id).alternar();
    son.cofre(); efectos.chispas(k.x, k.y + 1, z, '#ffe27a', 24);
    for (const g of gemas) if (g.cofre === k.id) { const o = obj(g.id); if (o) o.visible = true; }
  }
  // puerta de la meta: sus runas brillan más al acercarse
  if (mundo.meta && mundo.meta.puerta) { const pu = pieza(mundo.meta.puerta); if (pu.setProximidad) pu.setProximidad(clamp(1 - Math.abs(mundo.meta.x - c.x) / 30, 0, 1)); }
  // puntos de control
  for (const k of controles) {
    if (k.activo || c.x < k.x) continue;
    k.activo = true;
    if (!J.control || k.orden > J.control.orden) { J.control = k; son.control(); aviso('Punto de control ' + k.orden); efectos.chispas(k.x, k.y + 3.6, z - 2, '#7fe0ff', 26); efectos.onda(k.x, k.y + 0.2, z, '#7fe0ff', 4); }
    const f = pieza(k.id); if (f.setActivo) f.setActivo(true);
  }
  // meta
  if (mundo.meta && c.x >= mundo.meta.x && !(jefe && jefe.estado !== 'vencida')) { c.vx = 0; finPartida(true); return; }
  // peligros
  const atacando = J.tAtaque > 0 || c.tImpulso > 0;
  for (const p of peligros) {
    if (!p.vivo) continue;
    const st = p.mente ? estadoEnemigo(p) : E.estadoPeligro(p.el, J.t), pr = p.el.props;
    if (!st.visible) continue;
    if (p.clase === 'patrulla') {
      const hx = pr.radio * 0.95, y0 = st.y - pr.alto / 2, y1 = st.y + pr.alto / 2;
      if (atacando && Math.abs(st.x - c.x) < 2.4 && st.y > c.y - 1 && st.y < c.y + 2.8) { if (golpearEnemigo(p, st)) continue; }
      if (!toca(st.x - hx, st.x + hx, y0, y1)) continue;
      if (st.golpeable === false) continue; // recién golpeado: ni daña ni recibe
      if (c.picado || (c.vy < -0.5 && c.y > st.y - 0.15)) { golpearEnemigo(p, st); fis.rebotar(c, activas.has('saltar')); }
      else if (st.peligroso !== false) herir(Math.sign(c.x - st.x) || -c.dir);
    } else if (p.clase === 'rodante') {
      const r = pr.radio;
      if (!toca(st.x - r, st.x + r, st.y - r, st.y + r)) continue;
      if (c.vy < -0.5 && c.y > st.y + r * 0.3) fis.rebotar(c, activas.has('saltar'));
      else herir(Math.sign(c.x - st.x) || -1);
    } else if (p.clase === 'pendulo') {
      if (Math.abs(st.z - z) > pr.radio + 0.6) continue;
      const r = pr.radio + 0.15;
      if (toca(st.x - r - 0.1, st.x + r + 0.1, st.y - r, st.y + r)) herir(Math.sign(c.x - st.x) || -c.dir);
    } else if (p.clase === 'pinchos' || p.clase === 'llamarada') {
      if (!st.activo) continue;
      const hx = p.clase === 'pinchos' ? pr.ancho / 2 : pr.radio, alto = p.clase === 'pinchos' ? pr.alto * 0.8 : (pr.alto || 2);
      if (toca(p.el.x - hx, p.el.x + hx, pr.suelo, pr.suelo + alto)) herir(-c.dir);
    }
  }
}

// Penumbra dentro de la cueva (0 fuera … 0,8 a unos metros de la boca y de la salida)
function actualizarCueva(dt) {
  const cv = c && cuevaEn(c.x);
  const obj = cv ? 0.8 * THREE.MathUtils.smoothstep(Math.min(Math.abs(c.x - cv.x0), Math.abs(cv.x1 - c.x)), 0, 9) : 0;
  J.cueva += (obj - J.cueva) * Math.min(1, dt * 3);
}

function actualizarMuerto(dt) {
  J.t += dt;
  J.tMuerto -= dt;
  if (J.causa === 'agua' || J.causa === 'lava' || J.causa === 'helada') { c.y -= (J.causa === 'agua' ? 2 : J.causa === 'lava' ? 1.1 : 0.7) * dt; c.vy = 0; }
  else if (J.causa === 'abismo') { c.vy = Math.max(c.vy - 20 * dt, -12); c.y += c.vy * dt; }
  else { c.vy -= 32 * dt; c.y += c.vy * dt; }
  if (J.tMuerto <= 0) reaparecer();
}

function actualizarBloques(dt) {
  for (const b of bloques) {
    if (!b.obj) continue;
    if (b.tGolpe > 0) { b.tGolpe = Math.max(0, b.tGolpe - dt); b.obj.position.y = b.baseY + Math.sin(Math.PI * (1 - b.tGolpe / 0.2)) * 0.35; }
    if (b.emblema && b.emblema.userData.encendido) { const k = 0.85 + Math.sin(J.t * 4 + b.x0) * 0.15; b.emblema.scale.setScalar(k); }
  }
  for (const s of setas) {
    if (!s.obj || s.tGolpe <= 0) continue;
    s.tGolpe = Math.max(0, s.tGolpe - dt);
    const k = Math.sin(Math.PI * (1 - s.tGolpe / 0.35));
    s.obj.scale.set(1 + k * 0.18, 1 - k * 0.3, 1 + k * 0.18);
  }
}

const enArena = () => !!(jefe && jefe.activa);
// Cámara lateral: sigue al robot con algo de margen hacia donde va; en el aire solo se mueve si se sale de un margen
function actualizarCamara(dt) {
  if (!c) return;
  const z = zc();
  if (!cam.iniciada) { cam.x = c.x; cam.y = c.y; cam.mira = 0; cam.bajar = mundo.suelo(c.x) < c.y - 5 ? 2.6 : 0; cam.iniciada = true; }
  const victoria = J.estado === 'victoria';
  cam.mira += (clamp(c.vx * 0.42, -6, 7) - cam.mira) * Math.min(1, dt * 1.5);
  let objY = cam.y;
  if (J.estado === 'muerto') objY = cam.y; // no se hunde con el robot (ni cae con él al abismo)
  else if (c.enSuelo || J.estado !== 'jugando') objY = c.y;
  else if (c.y > cam.y + 3) objY = c.y - 3;
  else if (c.y < cam.y - 0.8) objY = c.y + 0.8;
  cam.y += (objY - cam.y) * Math.min(1, dt * (c.enSuelo ? 4 : 3.2));
  let x = c.x + cam.mira;
  if (enArena()) x = x * 0.45 + (jefe.arena.x0 + jefe.arena.x1) * 0.275;
  else if (mundo.limites) x = clamp(x, mundo.limites.x0 + 8, mundo.limites.x1 - 8);
  cam.x += (x - cam.x) * Math.min(1, dt * 6);
  const enJefe = jefe && jefe.activa;
  // en un móvil apaisado (muy ancho) se ve de sobra a los lados: la cámara se acerca y el robot se ve mejor
  const distObj = victoria ? 9 : enJefe ? 18.5 : 12.8 + Math.min(4, Math.abs(c.vx) * 0.25) + (camara.aspect < 1 ? 5 : camara.aspect > 1.9 ? -1.8 : 0);
  cam.dist += (distObj - cam.dist) * Math.min(1, dt * 1.8);
  cam.sacudida = Math.max(0, cam.sacudida - dt);
  const sx = cam.sacudida > 0 ? (Math.random() - 0.5) * cam.sacudida * 1.6 : 0, sy = cam.sacudida > 0 ? (Math.random() - 0.5) * cam.sacudida * 1.6 : 0;
  // sobre un hueco (foso, lago, cañón) la cámara baja la vista para que se vea el agua
  const hueco = !victoria && mundo.suelo(c.x) < cam.y - 5;
  cam.bajar += ((hueco ? 2.6 : 0) - cam.bajar) * Math.min(1, dt * 1.6);
  // dentro de una cueva la cámara baja para mirar de frente bajo el techo
  const kc = clamp(J.cueva / 0.8, 0, 1);
  const alto = victoria ? 2.6 : 4.0 - cam.bajar * 0.4 - 1.6 * kc;
  cam.intro = Math.max(0, cam.intro - dt / 2.4);
  const it = cam.intro * cam.intro * (3 - 2 * cam.intro); // al empezar baja desde lo alto
  camara.position.set(cam.x + sx + it * 5, cam.y + alto + sy + it * 6, z + cam.dist + it * 12);
  camara.lookAt(cam.x + sx * 0.5 + it * 3, cam.y + (victoria ? 1.4 : enJefe ? 3.9 : 2.8 - cam.bajar - 0.6 * kc) + it * 1.5, z);
}

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
const fmtTiempo = s => { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); };
const hudPrev = {};
function refrescarHUD(forzar) {
  const set = (k, v, fn) => { if (forzar || hudPrev[k] !== v) { hudPrev[k] = v; fn(v); } };
  set('vidas', J.vidas, v => { $('hud-vidas').querySelector('b').textContent = Math.max(0, v); });
  set('monedas', J.monedas, v => { const el = $('hud-monedas'); el.querySelector('b').textContent = v; el.classList.remove('pulso'); void el.offsetWidth; el.classList.add('pulso'); });
  set('gemas', Array.from(J.gemas).sort().join(','), () => { $('hud-gemas').querySelectorAll('i').forEach((el, k) => el.classList.toggle('llena', J.gemas.has(gemas[k] && gemas[k].orden))); });
  set('tiempo', Math.floor(J.tiempo * 10), () => { $('hud-tiempo').textContent = fmtTiempo(J.tiempo); });
  set('escudo', J.escudo, v => { $('hud-escudo').hidden = !v; });
  set('racha', J.tRacha > 0 && J.racha > 2 ? J.racha : 0, v => { const el = $('racha'); el.classList.toggle('visible', v > 0); if (v > 0) { el.querySelector('b').textContent = '×' + v; el.classList.remove('pulso'); void el.offsetWidth; el.classList.add('pulso'); } });
  if (J.tRacha > 0) $('racha').style.setProperty('--resto', (J.tRacha / RACHA.ventana).toFixed(2));
  if (mundo && mundo.meta && c) set('avance', Math.round(clamp((c.x - mundo.inicio.x) / (mundo.meta.x - mundo.inicio.x), 0, 1) * 200), v => { $('avance').style.setProperty('--a', v / 200); });
  set('faros', controles.filter(k => k.activo).length, () => { $('avance').querySelectorAll('i').forEach((el, k) => el.classList.toggle('activo', controles[k] && controles[k].activo)); });
  if (jefe) set('jefe', jefe.vida, v => { $('jefe-vida').innerHTML = Array.from({ length: jefe.J.vida }, (_, k) => `<i class="${k < v ? 'llena' : ''}"></i>`).join(''); });
  set('pluma', Math.ceil(J.tPluma), v => { const el = $('hud-pluma'); el.hidden = v <= 0; el.querySelector('b').textContent = v; el.classList.toggle('acaba', v > 0 && v <= 5); });
}
let tAviso = null;
function aviso(t) {
  const el = $('aviso');
  el.textContent = t; el.classList.add('visible');
  clearTimeout(tAviso); tAviso = setTimeout(() => el.classList.remove('visible'), 1800);
}

// ---------------------------------------------------------------------------
// Botones de los paneles
// ---------------------------------------------------------------------------
// En el móvil: pantalla completa y horizontal (Android; en iPhone se avisa con #girar)
function pantallaCompleta() {
  if (!TACTIL) return;
  const d = document.documentElement, pedir = d.requestFullscreen || d.webkitRequestFullscreen;
  if (!pedir || document.fullscreenElement || document.webkitFullscreenElement) return;
  try {
    Promise.resolve(pedir.call(d, { navigationUI: 'hide' }))
      .then(() => screen.orientation && screen.orientation.lock ? screen.orientation.lock('landscape') : null)
      .catch(() => {});
  } catch (err) { /* el navegador no lo permite */ }
}
document.body.classList.toggle('tactil', TACTIL);
$('btn-vertical').addEventListener('click', () => document.body.classList.add('vertical-ok'));
$('btn-jugar').addEventListener('click', () => { despertarSonido(); pantallaCompleta(); empezar(); });
$('btn-seguir').addEventListener('click', () => { pantallaCompleta(); alternarPausa(); });
$('btn-reiniciar-pausa').addEventListener('click', () => { reiniciarNivel(); empezar(); });
$('btn-otra').addEventListener('click', () => { reiniciarNivel(); empezar(); });
$('btn-continuar').addEventListener('click', () => continuar());
$('btn-musica').addEventListener('click', () => { son.conMusica = !son.conMusica; son.setActivo(son.activo); try { localStorage.setItem('juego25d.musica', son.conMusica ? '1' : '0'); } catch (e) { /* da igual */ } pintarMusica(); });
function pintarMusica() { $('btn-musica').textContent = son.conMusica ? '🎵 Música: sí' : '🎵 Música: no'; }
try { son.conMusica = localStorage.getItem('juego25d.musica') !== '0'; } catch (e) { /* da igual */ }
pintarMusica();
$('btn-siguiente').addEventListener('click', () => { const n = siguienteNivel(); if (n) irANivel(n.n); });
$('btn-pausa').addEventListener('click', () => { despertarSonido(); if (J.estado === 'jugando' || J.estado === 'pausa') alternarPausa(); });
$('btn-sonido').addEventListener('click', () => alternarSonido());
for (const id of ['btn-editor', 'btn-editor-final', 'btn-editor-pausa']) { const b = $(id); if (b) b.addEventListener('click', abrirEnEditor); }
function alternarSonido() {
  despertarSonido(); son.setActivo(!son.activo);
  if (escena) escena.setAudioActivo(son.activo); // sonido ambiente del motor: rumor de las cascadas y viento
  $('btn-sonido').textContent = son.activo ? '🔊' : '🔇';
}
// El navegador solo deja sonar tras un gesto: en cada uno se despiertan los efectos del juego y el ambiente del motor
function despertarSonido() {
  son.despertar();
  const au = escena && escena.audio;
  if (!au || !son.activo) return;
  if (!au.activo) escena.setAudioActivo(true);
  else if (au.ctx && au.ctx.state === 'suspended') au.ctx.resume().catch(() => {});
}
async function abrirEnEditor() {
  if (!esc || !A) return;
  try {
    await A.guardarEscenario(E.serializar(esc));
    location.href = 'editor.html?id=' + encodeURIComponent(esc.id);
  } catch (err) { aviso('No se pudo guardar el nivel: ' + err.message); }
}

// Dónde iba el récord a estas alturas (o null si ya había llegado)
function fantasmaEn(t) { const q = puntoRastro(rastroRecord, t); return q.fin ? null : q; }
// Fuegos artificiales de la victoria
const COLORES_FUEGO = ['#ffd76a', '#ff7aa8', '#7fe0ff', '#b9a4ff', '#9dff8a'];
function fuegosArtificiales(dt) {
  J.tFuegos -= dt; J.tCohete = (J.tCohete || 0) - dt;
  if (J.tCohete > 0) return;
  J.tCohete = 0.32 + Math.random() * 0.25;
  const x = c.x + (Math.random() - 0.5) * 13, y = c.y + 4.5 + Math.random() * 3.5;
  efectos.fuego(x, y, zc() - 3 - Math.random() * 3, COLORES_FUEGO[Math.floor(Math.random() * COLORES_FUEGO.length)]); son.cohete();
}
// La música sigue a lo que pasa: jefa, cueva o noche, aventura
function ponerMusica() {
  const jugando = J.estado === 'jugando' || J.estado === 'muerto' || J.estado === 'pausa';
  const noche = escena.estadoLuzDia && escena.estadoLuzDia.dia < 0.3;
  son.ponerMusica(!jugando ? 'calma' : jefe && jefe.activa ? 'jefe' : J.cueva > 0.4 || noche ? 'noche' : 'aventura');
}

// ---------------------------------------------------------------------------
// Bucle
// ---------------------------------------------------------------------------
let tPrev = performance.now(), tFoco = 0, fps = 60;
function bucle(ahora) {
  requestAnimationFrame(bucle);
  const delta = Math.max(0, (ahora - tPrev) / 1000), dtReal = Math.min(0.05, delta); tPrev = ahora;
  if (!listo || !c) return;
  const e = entrada();
  if (e.sonido) alternarSonido();
  if (e.pausaPulsada) alternarPausa();
  if (J.estado === 'portada' && e.aceptar) empezar();
  else if ((J.estado === 'victoria' || J.estado === 'fin') && e.aceptar && !$('final').hidden) {
    const n = J.estado === 'victoria' && siguienteNivel();
    if (n) irANivel(n.n); else if (J.estado === 'fin' && J.control) continuar(); else { reiniciarNivel(); empezar(); }
  }
  else if (e.reintentar && J.estado === 'jugando') morir('golpe');
  // los golpes congelan la acción unas centésimas: se notan más
  J.tCongelado = Math.max(0, J.tCongelado - dtReal);
  const dt = J.estado === 'pausa' ? 0 : J.tCongelado > 0 ? dtReal * 0.08 : dtReal;
  avanzar(dt, dtReal, e);
  escena.render(camara);
  refrescarHUD();
  if (DEBUG) {
    fps = fps * 0.92 + (1 / Math.max(1e-3, delta)) * 0.08;
    $('depuracion').textContent = `x ${c.x.toFixed(2)}  y ${c.y.toFixed(2)}  vx ${c.vx.toFixed(1)}  vy ${c.vy.toFixed(1)}  ${c.enSuelo ? 'suelo:' + (c.soporte && (c.soporte.id || c.soporte.tipo)) : (c.planeando ? 'planeando' : 'aire')}  ${fps.toFixed(0)} fps`;
  }
  pulsadas.clear();
}
// Un paso de todo el juego (dt: tiempo de la acción; dtReal: el de la cámara y el cielo)
function avanzar(dt, dtReal, e) {
  if (J.estado === 'jugando') actualizarJuego(dt, e);
  else if (J.estado === 'muerto') { actualizarMuerto(dt); actualizarEnemigos(dt); if (jefe) actualizarJefe(dt); }
  else if (J.estado === 'victoria' || J.estado === 'portada') { J.t += dt; fis.avanzar(c, {}, dt, J.t); }
  else if (J.estado === 'fin') J.t += dt;
  if (dt > 0) {
    jugador.actualizar(dt, c, {
      victoria: J.estado === 'victoria', muerto: J.estado === 'muerto' && J.causa !== 'agua' && J.causa !== 'abismo' && J.causa !== 'helada', herido: J.tHerido > 0, doble: J.tDoble > 0, impulso: c.tImpulso > 0,
      ataque: J.tAtaque > 0, invulnerable: J.tInv > 0 && J.estado === 'jugando', reiniciar: J.reiniciarAtaque, t: J.t
    }, zc());
    J.reiniciarAtaque = false;
    escena.pisarHierba('robot', { x: c.x, y: c.y, z: zc() }, { radio: 0.6 });
    const apoyo = fis.soporte(c.x, -1e4, c.y + 0.35);
    sombra.actualizar(c, apoyo ? apoyo.y : -1e4, zc(), J.estado !== 'muerto' && !c.nadando);
    estela.actualizar(dt, c.x, c.y + 1.05, zc() - 0.15, c.tImpulso > 0 ? 1 : c.planeando ? 0.28 : Math.abs(c.vx) > 14 && !c.nadando ? 0.35 : 0);
    escudo3D.actualizar(dt, J.t, c, zc(), J.escudo);
    fantasma.actualizar(dt, J.t, J.estado === 'jugando' && rastroRecord ? fantasmaEn(J.tiempo) : null, zc());
    if (jefe) pintarJefe(dt);
    if (ambiente) ambiente.actualizar(J.t, cam.x, cam.y, zc(), renderer.domElement.height, 0.35 + 0.65 * (escena.estadoLuzDia ? escena.estadoLuzDia.dia : 1));
    if (J.tFuegos > 0) fuegosArtificiales(dt);
    efectos.actualizar(dt);
    actualizarSueltas(dt);
    actualizarBloques(dt);
    actualizarCaidizas(dt);
    actualizarCueva(dt);
    actualizarAgua(dt);
    actualizarLava(dt);
  }
  ponerMusica();
  actualizarHora(dtReal);
  actualizarClima(dtReal);
  actualizarCamara(dtReal);
  tFoco += dtReal;
  if (tFoco > 0.5) { tFoco = 0; escena.setFoco(cam.x, zc(), 80); }
  escena.actualizar(dt, camara);
}
requestAnimationFrame(bucle);
iniciar().catch(err => { console.error(err); textoCarga('Error al iniciar: ' + err.message); });

// Para depurar y para las pruebas automáticas
const ENTRADA_NULA = { izq: false, der: false, abajo: false, correr: false, saltar: false, saltarPulsado: false, atacarPulsado: false, impulsoPulsado: false };
window.__juego25d = {
  get J() { return J; }, get c() { return c; }, get mundo() { return mundo; }, get esc() { return esc; }, get escena() { return escena; },
  get fis() { return fis; }, get peligros() { return peligros; }, get jefe() { return jefe; }, camara, THREE, empezar, NIVELES, get NIVEL() { return NIVEL; },
  teletransportar(x) { colocarJugador(x); J.hora = null; J.tHora = 0; J.tClima = 0; },
  // avanza `seg` segundos de golpe, sin dibujar; guion(c, t) → entrada de cada paso, como en los tests
  simular(seg, guion) { for (let t = 0; t < seg; t += 1 / 60) { J.tCongelado = 0; avanzar(1 / 60, 1 / 60, Object.assign({}, ENTRADA_NULA, guion ? guion(c, t) : null)); } },
  pulsar(accion, ms) { activas.add(accion); pulsadas.add(accion); setTimeout(() => activas.delete(accion), ms || 120); }
};
