// Robot Alado · juego de plataformas 2.5D sobre el motor de Mundos.
// El mundo es un escenario normal dibujado por Escena3D (terreno, agua, cielo, árboles, pueblo, plataformas, peligros…).
// El juego solo añade: el robot (GLB con animaciones), la física 2D del carril, la cámara lateral y las reglas.
//
// URL: ?semilla=N (nivel), ?id=<escenario guardado en el editor>, ?calidad=baja|media|alta, ?jugar (sin portada), ?debug
import * as THREE from 'three';
import { Escena3D } from '../escena-3d.js';
import { Fisica2D, crearCuerpo } from './fisica.mjs';
import { Jugador } from './jugador.js';
import { Sonidos } from './sonidos.js';
import { Efectos, GEO_MONEDA, MAT_MONEDA } from './efectos.js';

const E = window.Escenario, P = window.Plataformas25D, A = window.Almacen;
const $ = id => document.getElementById(id);
const clamp = THREE.MathUtils.clamp;
const qs = new URLSearchParams(location.search);
const TACTIL = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const CALIDAD = ['baja', 'media', 'alta'].includes(qs.get('calidad')) ? qs.get('calidad') : (TACTIL ? 'baja' : 'media');
const DEBUG = qs.has('debug');
const VIDAS = 3;

// ---------------------------------------------------------------------------
// Three.js
// ---------------------------------------------------------------------------
const lienzo = $('lienzo');
const renderer = new THREE.WebGLRenderer({ antialias: CALIDAD !== 'baja', powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, CALIDAD === 'alta' ? 2 : 1.5));
renderer.shadowMap.enabled = CALIDAD !== 'baja';
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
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
let monedas = [], gemas = [], peligros = [], controles = [], bloques = [], setas = [], sueltas = [];
const son = new Sonidos();
const J = {
  estado: 'cargando', t: 0, tiempo: 0, monedas: 0, vidas: VIDAS, gemas: new Set(), enemigos: 0, control: null,
  tInv: 0, tAtaque: 0, tEnfriar: 0, tHerido: 0, tMuerto: 0, causa: '', tPolvo: 0, reiniciarAtaque: false, tFinal: 0
};
const cam = { x: 0, y: 0, mira: 0, dist: 17.5, sacudida: 0, bajar: 0, iniciada: false };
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
  son.despertar();
  if (!ev.repeat) pulsadas.add(a);
  activas.add(a);
});
addEventListener('keyup', ev => { const a = TECLAS[ev.code]; if (a) activas.delete(a); });
addEventListener('blur', () => activas.clear());
for (const b of document.querySelectorAll('#tactil [data-accion]')) {
  const a = b.dataset.accion;
  const soltar = ev => { ev.preventDefault(); activas.delete(a); b.classList.remove('pulsado'); };
  b.addEventListener('pointerdown', ev => { ev.preventDefault(); son.despertar(); b.setPointerCapture(ev.pointerId); activas.add(a); pulsadas.add(a); b.classList.add('pulsado'); });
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
    atacarPulsado: pulsadas.has('atacar'), pausaPulsada: pulsadas.has('pausa'), reintentar: pulsadas.has('reintentar'),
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
      if (datos) { const e = E.deserializar(datos).escenario; if (e.juego && e.juego.tipo === 'plataformas_25d') return e; aviso('Ese escenario no es un nivel 2.5D: se juega el de serie'); }
    } catch (err) { console.warn(err); }
  }
  return E.crear({ plantilla: 'plataformas_25d', semilla: +qs.get('semilla') || 1 });
}

async function iniciar() {
  if (!E || !P) { textoCarga('Falta el núcleo del motor (js/escenario-core.js / js/plataformas-25d.js)'); return; }
  textoCarga('Generando el valle…');
  await new Promise(r => setTimeout(r, 30));
  esc = await cargarEscenario();
  textoCarga('Construyendo el mundo 3D…');
  await new Promise(r => setTimeout(r, 30));
  escena = new Escena3D({
    scene, renderer, editor: false, calidad: CALIDAD, controles: null,
    arbolesRealistas: true, texturasSuelo: true, pueblosReales: true, pradera: true,
    etiquetas: false, mostrarAreas: false,
    tiempo: () => J.t,
    alAviso: t => setTimeout(() => aviso(t), 0)
  });
  escena.construir(esc);
  if (CALIDAD === 'baja') escena.setPerfilRendimiento('movil');
  mundo = P.extraerMundo2D(esc, E);
  fis = new Fisica2D(mundo);
  efectos = new Efectos(scene);
  prepararEntidades();
  textoCarga('Despertando al robot alado…');
  jugador = new Jugador(scene);
  try { await jugador.cargar(escena.loader); }
  catch (err) { console.error(err); textoCarga('No se pudo cargar el robot: ' + err.message); return; }
  reiniciarNivel();
  $('carga').hidden = true;
  $('hud').hidden = false;
  $('tactil').hidden = !TACTIL;
  $('depuracion').hidden = !DEBUG;
  if (qs.has('jugar')) empezar(); else { J.estado = 'portada'; $('portada').hidden = false; }
}

// Entidades del juego a partir del mundo 2D (con su dibujo del motor: escena.objetos)
const obj = id => escena.objetos.get(id);
function prepararEntidades() {
  monedas = mundo.monedas.map(m => Object.assign({}, m, { cogida: false }));
  gemas = mundo.gemas.map(g => Object.assign({}, g, { cogida: false })).sort((a, b) => a.orden - b.orden);
  peligros = mundo.peligros.map(p => Object.assign({}, p, { vivo: true }));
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
  const rueda = $('hud-gemas');
  rueda.innerHTML = gemas.map(g => `<i style="--c:${g.color || '#3fb6c8'}"></i>`).join('');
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
  for (const k of controles) k.activo = false;
  for (const b of bloques) {
    b.restantes = b.sorpresa || 0;
    if (b.emblema) { b.emblema.material.color.set('#fff1a8'); b.emblema.userData.encendido = true; }
  }
  revivirEnemigos();
  quitarSueltas();
  colocarJugador(mundo.inicio.x);
  refrescarHUD(true);
}
function revivirEnemigos() { for (const p of peligros) { p.vivo = true; const o = obj(p.id); if (o) o.visible = true; } }
function colocarJugador(x) {
  c = crearCuerpo(x, mundo.suelo(x));
  const sp = fis.soporte(x, -1e4, 1e4); // el apoyo más alto en esa x (suelo, plataforma o bloque)
  if (sp) { c.y = sp.y; c.soporte = sp.p; }
  cam.iniciada = false;
}
function empezar() {
  for (const id of ['portada', 'final', 'pausa']) $(id).hidden = true;
  J.estado = 'jugando';
  son.despertar();
}
function alternarPausa() {
  if (J.estado === 'jugando') { J.estado = 'pausa'; $('pausa').hidden = false; }
  else if (J.estado === 'pausa') { J.estado = 'jugando'; $('pausa').hidden = true; }
}

function sumarMonedas(n) {
  const antes = J.monedas;
  J.monedas += n;
  if (Math.floor(J.monedas / 100) > Math.floor(antes / 100)) { J.vidas++; son.vida(); aviso('¡Vida extra!'); }
}
function cogerMoneda(m) {
  m.cogida = true;
  const g = obj(m.id); if (g) g.visible = false;
  sumarMonedas(1); son.moneda();
  efectos.chispas(m.x, m.y, zc(), '#ffe27a', 7);
}

function herir(dir) {
  if (J.tInv > 0 || J.estado !== 'jugando') return;
  if (J.monedas > 0) {
    soltarMonedas(Math.min(J.monedas, 16));
    J.monedas = 0;
    son.dano(); son.perderMonedas();
    fis.empujar(c, dir || -c.dir);
    J.tInv = 2; J.tHerido = 0.45; cam.sacudida = 0.25;
  } else morir('golpe');
}
function morir(causa) {
  if (J.estado !== 'jugando') return;
  J.vidas--; J.estado = 'muerto'; J.tMuerto = 1.9; J.causa = causa;
  if (causa === 'agua') { efectos.salpicadura(c.x, mundo.agua, zc()); son.caida(); c.vy = Math.min(c.vy, -3); }
  else { son.dano(); c.vy = 13; c.vx = 0; cam.sacudida = 0.3; }
  quitarSueltas();
}
function reaparecer() {
  if (J.vidas <= 0) { finPartida(false); return; }
  const k = J.control;
  colocarJugador(k ? k.x - 1.5 : mundo.inicio.x);
  revivirEnemigos();
  J.estado = 'jugando'; J.tInv = 1.4; J.tHerido = 0; J.tAtaque = 0;
  refrescarHUD(true);
}
function finPartida(gano) {
  J.estado = gano ? 'victoria' : 'fin';
  const f = $('final');
  $('final-titulo').textContent = gano ? '¡Nivel completado!' : 'Fin de la partida';
  $('final-sub').textContent = gano ? 'El robot alado ha cruzado el valle.' : 'Te has quedado sin vidas. ¡Otra vez!';
  const tiempo = fmtTiempo(J.tiempo);
  let record = '';
  if (gano) {
    const clave = 'juego25d.record.' + (esc.id || 'nivel');
    const prev = +localStorage.getItem(clave) || 0;
    if (!prev || J.tiempo < prev) { localStorage.setItem(clave, String(J.tiempo)); record = prev ? '¡Nuevo récord!' : ''; }
    else record = 'Récord: ' + fmtTiempo(prev);
  }
  $('final-datos').innerHTML = `
    <div><span>Tiempo</span><b>${tiempo}</b></div>
    <div><span>Monedas</span><b>${J.monedas} / ${monedas.length}</b></div>
    <div><span>Gemas</span><b>${J.gemas.size} / ${gemas.length}</b></div>
    <div><span>Enemigos</span><b>${J.enemigos}</b></div>` + (record ? `<p class="record">${record}</p>` : '');
  setTimeout(() => { f.hidden = false; }, gano ? 2300 : 600);
  if (gano) son.meta(); else son.finPartida();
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
  if (e.atacarPulsado && J.tEnfriar <= 0 && !c.picado) {
    J.tAtaque = 0.5; J.tEnfriar = 0.62; J.reiniciarAtaque = true;
    son.ataque(); efectos.onda(c.x, c.y + 1, zc(), '#9fe8ff', 2.4);
  }
  const sucesos = fis.avanzar(c, e, dt, J.t);
  for (const s of sucesos) suceso(s, e);
  if (J.estado !== 'jugando') return;
  // polvo al correr
  J.tPolvo -= dt;
  if (c.enSuelo && Math.abs(c.vx) > 9 && J.tPolvo <= 0) { J.tPolvo = 0.07; efectos.polvo(c.x - c.dir * 0.3, c.y, zc(), 1, '#cdbd98', 1.2); }
  if (c.planeando && J.tPolvo <= 0) { J.tPolvo = 0.09; efectos.chispas(c.x - c.dir * 0.6, c.y + 1.2, zc() - 0.3, '#bfefff', 1); }
  interacciones();
}

function suceso(s) {
  switch (s.tipo) {
    case 'salto': son.salto(); jugador.aplastar = -0.25; efectos.polvo(s.x, s.y, zc(), 4, '#d8c8a8', 1.2); break;
    case 'aterrizar':
      if (s.vy < -13) { efectos.polvo(s.x, s.y, zc(), 8, '#d8c8a8', 2.2); jugador.golpeAterrizaje(Math.min(1, -s.vy / 40)); }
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
      efectos.onda(s.x, s.y + 0.1, zc(), '#ffe0a0', 4.5); efectos.polvo(s.x, s.y, zc(), 14, '#d8c8a8', 4);
      for (const p of peligros) {
        if (!p.vivo || p.clase !== 'patrulla') continue;
        const st = E.estadoPeligro(p.el, J.t);
        if (Math.abs(st.x - s.x) < 4 && Math.abs(st.y - s.y) < 2.5) matarEnemigo(p, st);
      }
      break;
    }
    case 'geiser': son.geiser(); break;
    case 'caida': morir('agua'); break;
    default: break;
  }
}

function golpearBloque(b) {
  if (!b) return;
  b.tGolpe = 0.2;
  // los enemigos que estén encima del bloque salen despedidos
  for (const p of peligros) {
    if (!p.vivo || p.clase !== 'patrulla') continue;
    const st = E.estadoPeligro(p.el, J.t);
    const pies = st.y - p.el.props.alto / 2;
    if (st.x > b.cx0 - 0.5 && st.x < b.cx1 + 0.5 && Math.abs(pies - b.cy1) < 0.6) matarEnemigo(p, st);
  }
  if (b.restantes > 0) {
    b.restantes--;
    sumarMonedas(1); son.moneda();
    efectos.monedaSalta((b.cx0 + b.cx1) / 2, b.cy1 + 0.6, zc());
    if (b.restantes === 0 && b.emblema) { b.emblema.material.color.set('#5a4a30'); b.emblema.userData.encendido = false; }
  } else son.cabezazo();
}

function matarEnemigo(p, st) {
  p.vivo = false;
  const o = obj(p.id); if (o) o.visible = false;
  J.enemigos++;
  son.pisoton();
  efectos.polvo(st.x, st.y - 0.3, zc(), 10, '#8fbf5a', 2.5);
  efectos.chispas(st.x, st.y, zc(), '#ffffff', 8);
}

// ¿Se tocan la caja del cuerpo y un rectángulo?
const toca = (x0, x1, y0, y1) => c.x + 0.42 > x0 && c.x - 0.42 < x1 && c.y + 1.85 > y0 && c.y + 0.05 < y1;

function interacciones() {
  const z = zc();
  // monedas y gemas
  for (const m of monedas) if (!m.cogida && Math.abs(m.x - c.x) < 0.45 + m.r && m.y > c.y - m.r && m.y < c.y + 1.9 + m.r) cogerMoneda(m);
  for (const g of gemas) {
    if (g.cogida || Math.abs(g.x - c.x) > 1.2 || g.y < c.y - 1 || g.y > c.y + 2.9) continue;
    g.cogida = true; J.gemas.add(g.orden);
    const o = obj(g.id); if (o) o.visible = false;
    son.gema(); efectos.chispas(g.x, g.y, z, g.color || '#9fe8ff', 24); efectos.onda(g.x, g.y, z, g.color || '#9fe8ff', 3);
    aviso(`¡Gema ${J.gemas.size} de ${gemas.length}!`);
  }
  // puntos de control
  for (const k of controles) {
    if (k.activo || c.x < k.x) continue;
    k.activo = true;
    if (!J.control || k.orden > J.control.orden) { J.control = k; son.control(); aviso('Punto de control ' + k.orden); efectos.chispas(k.x, k.y + 5, z, '#7fc8ff', 20); }
  }
  // meta
  if (mundo.meta && c.x >= mundo.meta.x) { c.vx = 0; finPartida(true); return; }
  // peligros
  const atacando = J.tAtaque > 0;
  for (const p of peligros) {
    if (!p.vivo) continue;
    const st = E.estadoPeligro(p.el, J.t), pr = p.el.props;
    if (!st.visible) continue;
    if (p.clase === 'patrulla') {
      const hx = pr.radio * 0.95, y0 = st.y - pr.alto / 2, y1 = st.y + pr.alto / 2;
      if (atacando && Math.abs(st.x - c.x) < 2.4 && st.y > c.y - 1 && st.y < c.y + 2.8) { matarEnemigo(p, st); continue; }
      if (!toca(st.x - hx, st.x + hx, y0, y1)) continue;
      if (c.picado || (c.vy < -0.5 && c.y > st.y - 0.15)) { matarEnemigo(p, st); fis.rebotar(c, activas.has('saltar')); }
      else herir(Math.sign(c.x - st.x) || -c.dir);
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

function actualizarMuerto(dt) {
  J.t += dt;
  J.tMuerto -= dt;
  if (J.causa === 'agua') { c.y -= 2 * dt; c.vy = 0; }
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

// Cámara lateral: sigue al robot con algo de margen hacia donde va; en el aire solo se mueve si se sale de un margen
function actualizarCamara(dt) {
  if (!c) return;
  const z = zc();
  if (!cam.iniciada) { cam.x = c.x; cam.y = c.y; cam.mira = 0; cam.bajar = mundo.suelo(c.x) < c.y - 5 ? 2.6 : 0; cam.iniciada = true; }
  const victoria = J.estado === 'victoria';
  cam.mira += (clamp(c.vx * 0.42, -6, 7) - cam.mira) * Math.min(1, dt * 1.5);
  let objY = cam.y;
  if (J.estado === 'muerto') objY = cam.y; // no se hunde con el robot
  else if (c.enSuelo || J.estado !== 'jugando') objY = c.y;
  else if (c.y > cam.y + 3) objY = c.y - 3;
  else if (c.y < cam.y - 0.8) objY = c.y + 0.8;
  cam.y += (objY - cam.y) * Math.min(1, dt * (c.enSuelo ? 4 : 3.2));
  let x = c.x + cam.mira;
  if (mundo.limites) x = clamp(x, mundo.limites.x0 + 8, mundo.limites.x1 - 8);
  cam.x += (x - cam.x) * Math.min(1, dt * 6);
  const distObj = victoria ? 10 : 17.5 + Math.min(5, Math.abs(c.vx) * 0.3) + (camara.aspect < 1 ? 6 : 0);
  cam.dist += (distObj - cam.dist) * Math.min(1, dt * 1.8);
  cam.sacudida = Math.max(0, cam.sacudida - dt);
  const sx = cam.sacudida > 0 ? (Math.random() - 0.5) * cam.sacudida * 1.6 : 0, sy = cam.sacudida > 0 ? (Math.random() - 0.5) * cam.sacudida * 1.6 : 0;
  // sobre un hueco (foso, lago, cañón) la cámara baja la vista para que se vea el agua
  const hueco = !victoria && mundo.suelo(c.x) < cam.y - 5;
  cam.bajar += ((hueco ? 2.6 : 0) - cam.bajar) * Math.min(1, dt * 1.6);
  const alto = victoria ? 2.6 : 4.6 - cam.bajar * 0.4;
  camara.position.set(cam.x + sx, cam.y + alto + sy, z + cam.dist);
  camara.lookAt(cam.x + sx * 0.5, cam.y + (victoria ? 1.4 : 3.1 - cam.bajar), z);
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
$('btn-jugar').addEventListener('click', () => { son.despertar(); pantallaCompleta(); empezar(); });
$('btn-seguir').addEventListener('click', () => { pantallaCompleta(); alternarPausa(); });
$('btn-reiniciar-pausa').addEventListener('click', () => { reiniciarNivel(); empezar(); });
$('btn-otra').addEventListener('click', () => { reiniciarNivel(); empezar(); });
$('btn-pausa').addEventListener('click', () => { son.despertar(); if (J.estado === 'jugando' || J.estado === 'pausa') alternarPausa(); });
$('btn-sonido').addEventListener('click', () => alternarSonido());
for (const id of ['btn-editor', 'btn-editor-final', 'btn-editor-pausa']) { const b = $(id); if (b) b.addEventListener('click', abrirEnEditor); }
function alternarSonido() { son.despertar(); son.setActivo(!son.activo); $('btn-sonido').textContent = son.activo ? '🔊' : '🔇'; }
async function abrirEnEditor() {
  if (!esc || !A) return;
  try {
    await A.guardarEscenario(E.serializar(esc));
    location.href = 'index.html?id=' + encodeURIComponent(esc.id);
  } catch (err) { aviso('No se pudo guardar el nivel: ' + err.message); }
}

// ---------------------------------------------------------------------------
// Bucle
// ---------------------------------------------------------------------------
let tPrev = performance.now(), tFoco = 0, fps = 60;
function bucle(ahora) {
  requestAnimationFrame(bucle);
  const delta = Math.max(0, (ahora - tPrev) / 1000), dtReal = Math.min(0.05, delta); tPrev = ahora;
  if (!escena || !c) return;
  const e = entrada();
  if (e.sonido) alternarSonido();
  if (e.pausaPulsada) alternarPausa();
  if (J.estado === 'portada' && e.aceptar) empezar();
  else if ((J.estado === 'victoria' || J.estado === 'fin') && e.aceptar && !$('final').hidden) { reiniciarNivel(); empezar(); }
  else if (e.reintentar && J.estado === 'jugando') morir('golpe');
  const dt = J.estado === 'pausa' ? 0 : dtReal;
  if (J.estado === 'jugando') actualizarJuego(dt, e);
  else if (J.estado === 'muerto') actualizarMuerto(dt);
  else if (J.estado === 'victoria' || J.estado === 'portada' || J.estado === 'fin') { J.t += dt; fis.avanzar(c, {}, dt, J.t); }
  if (dt > 0) {
    jugador.actualizar(dt, c, {
      victoria: J.estado === 'victoria', muerto: J.estado === 'muerto' && J.causa !== 'agua', herido: J.tHerido > 0,
      ataque: J.tAtaque > 0, invulnerable: J.tInv > 0 && J.estado === 'jugando', reiniciar: J.reiniciarAtaque, t: J.t
    }, zc());
    J.reiniciarAtaque = false;
    efectos.actualizar(dt);
    actualizarSueltas(dt);
    actualizarBloques(dt);
  }
  actualizarCamara(dtReal);
  tFoco += dtReal;
  if (tFoco > 0.5) { tFoco = 0; escena.setFoco(cam.x, zc(), 80); }
  escena.actualizar(dt, camara);
  escena.render(camara);
  refrescarHUD();
  if (DEBUG) {
    fps = fps * 0.92 + (1 / Math.max(1e-3, delta)) * 0.08;
    $('depuracion').textContent = `x ${c.x.toFixed(2)}  y ${c.y.toFixed(2)}  vx ${c.vx.toFixed(1)}  vy ${c.vy.toFixed(1)}  ${c.enSuelo ? 'suelo:' + (c.soporte && (c.soporte.id || c.soporte.tipo)) : (c.planeando ? 'planeando' : 'aire')}  ${fps.toFixed(0)} fps`;
  }
  pulsadas.clear();
}
requestAnimationFrame(bucle);
iniciar().catch(err => { console.error(err); textoCarga('Error al iniciar: ' + err.message); });

// Para depurar y para las pruebas automáticas
window.__juego25d = {
  get J() { return J; }, get c() { return c; }, get mundo() { return mundo; }, get esc() { return esc; }, get escena() { return escena; },
  get fis() { return fis; }, camara, THREE, empezar,
  teletransportar(x) { colocarJugador(x); },
  pulsar(accion, ms) { activas.add(accion); pulsadas.add(accion); setTimeout(() => activas.delete(accion), ms || 120); }
};
