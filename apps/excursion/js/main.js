// La excursión de Drako: el perro de «Playa del Perro» suelto por un valle del motor. Pensado para niños que aún no leen:
// todo se dice en voz alta y «Oler» siempre enseña el camino a lo que falta. No se puede perder ni hacer daño a nadie.
//   ?calidad=baja|media|alta · ?prueba deja window.excursion para los ensayos
import * as THREE from 'three';
import { crearMundo } from '../../../js/runtime.js';
import { CicloDia } from '../../../js/ciclo-dia.js';
import { Controles } from '../../mazmorra/js/controles.js';
import { Drako } from './drako.js';
import { Efectos } from './efectos.js';
import { Sonido } from './sonido.js';
import { ALBUM, CLAVE, CORRAL, HUESOS, OVEJAS, completa, huellas, leerPartida, olfato, susto } from './reglas.js';

const $ = id => document.getElementById(id), { clamp, damp } = THREE.MathUtils, consulta = new URLSearchParams(location.search);
const INICIO = { x: 20, z: 114, rumbo: Math.PI }, HOGUERA = { x: 22, z: 88 }, ANDA = 3.4, CORRE = 7.6, FLOTA = 0.36;
const guardado = () => { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } };
let partida = leerPartida(guardado());
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(partida)); } catch (e) { /* sin guardar */ } };

const drako = new Drako(), sonido = new Sonido(), con = new Controles($('vista'), $('palanca'), () => accion());
const e = { pos: new THREE.Vector3(INICIO.x, 0, INICIO.z), v: { x: 0, y: 0, z: 0 }, rumbo: INICIO.rumbo, vel: 0, enSuelo: true, nada: false, pendiente: 0 };
let mundo, sdk, fx, ciclo, ovejas = [], jugando = false, ocupado = 0, ladra = 0, tAviso = 0, tPista = 14, mirado = null, tMira = 0, uso = null, fiesta = false, dist = 5.4, ojo = null;

const avisar = (t, voz = t, s = 3.4) => { $('aviso').textContent = t; $('aviso').classList.add('ver'); tAviso = s; if (voz) sonido.decir(voz); };
function pintar(cual) {
  for (const [id, n, de] of [['huesos', partida.huesos.length, HUESOS.length], ['ovejas', partida.ovejas.length, OVEJAS.length], ['album', partida.album.length, Object.keys(ALBUM).length]]) {
    const c = $('c-' + id); c.querySelector('b').textContent = `${n}/${de}`; c.classList.toggle('lleno', n === de); if (cual === id) { c.classList.remove('salta'); void c.offsetWidth; c.classList.add('salta'); }
  }
}
function premio(cual, texto, voz) {
  guardar(); pintar(cual); sonido.premio(); avisar(texto, voz, 5); fx.chispas(e.pos.x, e.pos.y + 0.8, e.pos.z, { n: 40, vel: 3.4 }); tPista = 16;
  if (completa(partida) && !partida.fin) { partida.fin = true; guardar(); setTimeout(terminar, 5200); }
}
function terminar() {
  fiesta = true; drako.collarDorado(); ciclo.ponerHora(21.2); if (sonido.musica) sonido.musica.poner('noche');
  colocar(HOGUERA.x + 1, HOGUERA.z + 5, Math.PI); con.rumbo = Math.PI; con.alza = 0.42; fx.fiesta(HOGUERA.x, HOGUERA.z);
  avisar('¡Fiesta en el campamento!', '¡Lo has conseguido! Drako ha ganado un collar dorado. ¡Mira qué fuegos artificiales!', 6);
  setTimeout(() => { $('final').hidden = false; parar(); }, 14000);
}

// --- Lo que hace Drako ---
function sueloEn(x, z) { return sdk ? sdk.alturaSueloBajo(x, e.pos.y, z, 0.3, 0.7).altura : 0; }
function colocar(x, z, rumbo) { e.pos.set(x, mundo.alturaEn(x, z) + 0.05, z); e.v.x = e.v.y = e.v.z = 0; e.rumbo = rumbo; ojo = null; }
const siguen = () => ovejas.filter(o => o.sigue).map(o => o.i);
const sitioOveja = o => o.m.lista[0] || { x: OVEJAS[o.i][0], z: OVEJAS[o.i][1] };
function oler() {
  if (!jugando || ocupado > 0) return;
  const animales = {}; for (const k of Object.keys(ALBUM)) if (!partida.album.includes(k)) { const q = mundo.escena.animales.cerca(e.pos.x, e.pos.z, 400, a => a.especie === k); if (q) animales[k] = q; }
  const meta = olfato(partida, e.pos, { sigue: siguen(), ovejas: OVEJAS.map((_, i) => sitioOveja(ovejas[i])), animales });
  drako.huele = 1.3; sonido.oler(); tPista = 22;
  if (!meta) return avisar('¡Ya lo has encontrado todo!');
  fx.marcar(huellas(e.pos, meta));
  avisar(...{ hueso: ['¡Huele a hueso!', '¡Huele a hueso! Sigue las huellas'], oveja: ['¡Huele a oveja!', '¡Huele a oveja! Sigue las huellas'], corral: ['Por aquí se va al corral'], animal: [`¡Huele a ${meta.especie && ALBUM[meta.especie].n.toLowerCase()}!`, 'Por aquí hay un animal. Ve despacito para no asustarlo'] }[meta.tipo]);
}
function saltar() { if (jugando && e.enSuelo && !e.nada && ocupado <= 0) { e.v.y = 7.2; e.enSuelo = false; } }
function accion() {
  if (!jugando || ocupado > 0) return;
  if (uso && uso.tipo === 'hueso') return cavar(uso.i);
  drako.guau = 1; ladra = 0.7; sonido.ladrar();
  if (uso && uso.tipo === 'oveja') {
    const o = uso.o; o.sigue = true; mundo.escena.animales.guiar(o.m.lista[0], e.pos, { cerca: 1.8 + siguen().length * 1.1, vel: 6.6 }); setTimeout(() => sonido.balar(), 450);
    fx.marcar(huellas(e.pos, CORRAL)); avisar('¡La oveja te sigue! Llévala al corral');
  }
}
function cavar(i) {
  ocupado = drako.cava = 1.3; sonido.cavar(); const [x, z] = HUESOS[i]; e.rumbo = Math.atan2(x - e.pos.x, z - e.pos.z);
  setTimeout(() => { fx.sacar(i); if (!partida.huesos.includes(i)) partida.huesos.push(i); const n = HUESOS.length - partida.huesos.length; premio('huesos', n ? `¡Un hueso dorado! Quedan ${n}` : '¡Todos los huesos dorados!', n ? '¡Un hueso dorado!' : '¡Has encontrado todos los huesos dorados!'); }, 1250);
}

// --- Cada fotograma ---
function mover(dt) {
  const { x: lado, y: frente, corre } = con.leer(), fuerza = ocupado > 0 ? 0 : Math.min(1, Math.hypot(lado, frente)), s = Math.sin(con.rumbo), c = Math.cos(con.rumbo);
  const agua = mundo.E.aguaEn(mundo.esc, e.pos.x, e.pos.z), fondo = sueloEn(e.pos.x, e.pos.z); e.nada = agua > -1e8 && agua - fondo > FLOTA + 0.08 && e.pos.y < agua + 0.15;
  const tope = (e.nada ? 2.6 : corre ? CORRE : ANDA) * fuerza; e.vel = damp(e.vel, tope, 8, dt);
  if (fuerza > 0.05) { const a = Math.atan2(s * frente - c * lado, c * frente + s * lado); let d = (a - e.rumbo) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; e.rumbo += d * (1 - Math.exp(-10 * dt)); }
  e.v.x = Math.sin(e.rumbo) * e.vel; e.v.z = Math.cos(e.rumbo) * e.vel; e.v.y -= 20 * dt;
  const partes = Math.max(1, Math.ceil(Math.hypot(e.v.x, e.v.y, e.v.z) * dt / 0.2)), h = dt / partes, ax = e.pos.x, az = e.pos.z;
  for (let i = 0; i < partes; i++) { e.pos.x += e.v.x * h; e.pos.y += e.v.y * h; e.pos.z += e.v.z * h; e.enSuelo = sdk.resolverCapsula(e.pos, e.v, { radio: 0.32, alto: 0.8, pasoAlto: 0.7 }).enSuelo; }
  if (e.nada) { const y = agua - FLOTA + Math.sin(performance.now() / 400) * 0.02; if (e.pos.y < y) { e.pos.y = damp(e.pos.y, y, 9, dt); e.v.y = Math.max(0, e.v.y); } }
  const real = Math.hypot(e.pos.x - ax, e.pos.z - az) / Math.max(dt, 1e-4); if (real < e.vel * 0.5) e.vel = damp(e.vel, real, 10, dt); // contra un muro no corre en el sitio
  const f = 0.32, dx = Math.sin(e.rumbo) * f, dz = Math.cos(e.rumbo) * f; e.pendiente = e.enSuelo && !e.nada ? clamp(-Math.atan2(sueloEn(e.pos.x + dx, e.pos.z + dz) - sueloEn(e.pos.x - dx, e.pos.z - dz), f * 2), -0.6, 0.6) : 0;
}
function mirar(dt) {
  const cam = mundo.camara, y = e.pos.y + 0.75; ojo = ojo || new THREE.Vector3(e.pos.x, y, e.pos.z); const k = 1 - Math.exp(-14 * dt); ojo.x += (e.pos.x - ojo.x) * k; ojo.z += (e.pos.z - ojo.z) * k; ojo.y += (y - ojo.y) * (1 - Math.exp(-7 * dt));
  // si andas sin tocar la cámara, se va colocando detrás
  if (e.vel > 1 && !con.mira) { let d = (e.rumbo - con.rumbo) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < 2.3) con.rumbo += d * (1 - Math.exp(-0.9 * dt)); }
  const alza = clamp(0.3 - con.alza, -0.12, 1.25), ca = Math.cos(alza), dir = { x: -Math.sin(con.rumbo) * ca, y: Math.sin(alza), z: -Math.cos(con.rumbo) * ca };
  const golpe = sdk.raycast(ojo, dir, 5.8, { sinTroncos: true }), quiere = golpe ? clamp(golpe.distancia - 0.4, 1.4, 5.4) : 5.4; dist = quiere < dist ? quiere : damp(dist, quiere, 3, dt);
  cam.position.set(ojo.x + dir.x * dist, ojo.y + dir.y * dist, ojo.z + dir.z * dist);
  const agua = mundo.E.aguaEn(mundo.esc, cam.position.x, cam.position.z); cam.position.y = Math.max(cam.position.y, mundo.alturaEn(cam.position.x, cam.position.z) + 0.45, agua > -1e8 ? agua + 0.4 : -1e9);
  cam.lookAt(ojo.x, ojo.y + 0.25, ojo.z);
}
function buscarUso() {
  uso = null; let dm = 2;
  for (const [i, g] of fx.montones) { const d = Math.hypot(g.position.x - e.pos.x, g.position.z - e.pos.z); if (d < dm) { dm = d; uso = { tipo: 'hueso', i }; } }
  if (!uso) for (const o of ovejas) { const q = o.m.lista[0]; if (q && !o.casa && !o.sigue && Math.hypot(q.x - e.pos.x, q.z - e.pos.z) < 6) { uso = { tipo: 'oveja', o }; break; } }
  const b = $('accion'), t = uso ? { hueso: ['⛏️', '¡Cavar!'], oveja: ['🐑', '¡Llamar!'] }[uso.tipo] : ['🐾', '¡Guau!'];
  if (b.dataset.t !== t[1]) { b.dataset.t = t[1]; b.children[0].textContent = t[0]; b.children[1].textContent = t[1]; b.classList.toggle('toca', !!uso); }
}
function pastorear() {
  for (const o of ovejas) {
    const q = o.m.lista[0]; if (!q || !o.sigue) continue;
    if (Math.hypot(q.x - CORRAL.x, q.z - CORRAL.z) < CORRAL.radio) {
      o.sigue = false; o.casa = true; mundo.escena.animales.guiar(q, null); o.m.mudar(CORRAL.x, CORRAL.z, 6); partida.ovejas.push(o.i); sonido.balar(); const n = OVEJAS.length - partida.ovejas.length;
      premio('ovejas', n ? `¡Oveja en casa! ${n === 1 ? 'Queda 1' : 'Quedan ' + n}` : '¡Todas las ovejas en casa!', n ? '¡Muy bien, Drako! Una oveja en casa' : '¡Todas las ovejas están en casa!');
    } else if (Math.hypot(q.x - e.pos.x, q.z - e.pos.z) > 40) { o.sigue = false; mundo.escena.animales.guiar(q, null); o.m.mudar(q.x, q.z, 4); avisar('Una oveja se ha quedado atrás'); }
  }
}
// Conocer a un animal: estar cerca, sin que huya, un par de segundos
function observar(dt) {
  const q = mundo.escena.animales.cerca(e.pos.x, e.pos.z, 13, a => ALBUM[a.especie] && !partida.album.includes(a.especie) && a.estado !== 'huye'), k = q && q.especie;
  if (k !== mirado) { mirado = k || null; tMira = 0; }
  $('mirando').hidden = !k; if (!k) return;
  const a = ALBUM[k]; tMira += dt; $('mirando').firstElementChild.style.setProperty('--p', Math.min(1, tMira / 2.2)); $('mirando').lastElementChild.textContent = `${a.e} ¡Quieto, un ${a.n.toLowerCase()}!`.replace(/un (ardilla|cierva|nutria)/, 'una $1').replace('Quieto', 'Mira');
  if (tMira > 2.2) { partida.album.push(k); premio('album', `${a.e} ${a.n}: ${a.t}`, `${a.n}. ${a.t}`); tAviso = 7; }
}
function fotograma(dt) {
  if (tAviso > 0 && (tAviso -= dt) <= 0) $('aviso').classList.remove('ver');
  ladra = Math.max(0, ladra - dt); ocupado = Math.max(0, ocupado - dt);
  if (jugando) {
    mover(dt); buscarUso(); pastorear(); if (!fiesta) observar(dt);
    mundo.escena.espantarAnimales('drako', e.pos, { fuerza: susto(e.vel, ladra > 0) }); if (!e.nada) mundo.escena.pisarHierba('drako', e.pos, { radio: 0.45 });
    if ((tPista -= dt) <= 0 && !partida.fin) { tPista = 40; $('oler').classList.add('toca'); avisar('¿Dónde vamos? ¡Prueba a oler!', '¿Dónde vamos? Pulsa la nariz para oler'); }
  }
  ciclo.actualizar(dt); drako.actualizar(dt, e); mirar(dt); if (fx.actualizar(dt)) sonido.cohete();
  sonido.actualizar({ x: e.pos.x, z: e.pos.z, rumbo: con.rumbo });
}

// --- Pantallas ---
function jugar() { sonido.arrancar(); for (const id of ['portada', 'final', 'album']) $(id).hidden = true; $('hud').hidden = false; jugando = con.activo = true; }
function parar() { jugando = con.activo = false; con.soltar(); e.vel = 0; }
function verAlbum() {
  parar(); $('album').hidden = false;
  $('album').querySelector('ul').innerHTML = Object.entries(ALBUM).map(([k, a]) => partida.album.includes(k) ? `<li><span>${a.e}</span><b>${a.n}</b>${a.t}</li>` : `<li class="falta"><span>${a.e}</span><b>¿Quién será?</b></li>`).join('');
}
const progreso = (f, t) => { $('carga').firstElementChild.style.width = Math.round(f * 100) + '%'; if (t) $('empezar').textContent = t; };

function poblar() {
  for (const o of ovejas) o.m.quitar(); for (const g of fx.montones.values()) g.removeFromParent(); fx.montones.clear();
  HUESOS.forEach(([x, z], i) => { if (!partida.huesos.includes(i)) fx.monton(i, x, z); });
  ovejas = OVEJAS.map(([x, z], i) => { const casa = partida.ovejas.includes(i); return { i, casa, sigue: false, m: mundo.escena.animales.soltar('oveja', casa ? CORRAL.x + i : x, casa ? CORRAL.z + i : z, { radio: casa ? 6 : 4, caracter: 'manso', semilla: 40 + i }) }; });
}
async function empezar() {
  progreso(0.05); mundo = await crearMundo({ contenedor: $('vista'), calidad: consulta.get('calidad') || 'auto', fov: 62, resolucionDinamica: { objetivo: 60, minima: 0.7 } }); mundo.dibujar = false;
  progreso(0.15, 'Plantando árboles…'); const [r] = await Promise.all([mundo.cargarBlueprint('apps/excursion/mundo/valle.blueprint.json'), drako.cargar('apps/excursion/modelos/drako.glb')]); if (r && r.ok === false) throw new Error('No se pudo cargar el valle');
  sdk = mundo.sdk; mundo.scene.add(drako.grupo); fx = new Efectos(mundo.scene, (x, z) => mundo.alturaEn(x, z)); ciclo = new CicloDia(mundo.escena, { hora: 11, luna: 1.6, amanecer: 6, anochecer: 20, minutosDia: 40, minutosNoche: 10 });
  mundo.escena.setJugador(e.pos); poblar(); if (partida.fin) drako.collarDorado(); con.rumbo = INICIO.rumbo; colocar(INICIO.x, INICIO.z, INICIO.rumbo); drako.actualizar(0, e); mirar(0.02); pintar();
  progreso(0.45, 'Despertando a los animales…'); await mundo.preparar({ maximo: 15000 }); progreso(1); mundo.alFotograma(fotograma); mundo.dibujar = true;
  $('carga').hidden = true; $('empezar').disabled = false; $('empezar').textContent = partida.huesos.length + partida.ovejas.length + partida.album.length ? 'Seguir la excursión' : '¡Vamos, Drako!';
  if (consulta.has('prueba')) window.excursion = { mundo, e, con, drako, fx, ovejas: () => ovejas, partida: () => partida, colocar, oler, accion, terminar, jugar, ciclo, uso: () => uso,
    avanzar(seg) { for (let t = 0; t < seg; t += 1 / 30) { fotograma(1 / 30); mundo.escena.reloj += 1 / 30; mundo.escena.animales.actualizar(1 / 30, mundo.camara); } } };
}
$('empezar').addEventListener('click', () => { jugar(); avisar(partida.fin ? '¡A pasear!' : '¡Vamos de excursión, Drako!', partida.fin ? '¡A pasear!' : '¡Vamos de excursión, Drako! Pulsa la nariz para oler y sigue las huellas', 5); $('oler').classList.add('toca'); });
$('oler').addEventListener('click', () => { $('oler').classList.remove('toca'); oler(); }); $('accion').addEventListener('click', accion); $('saltar').addEventListener('click', saltar);
$('c-album').addEventListener('click', verAlbum); $('cerrar-album').addEventListener('click', jugar); $('seguir').addEventListener('click', () => { fiesta = false; ciclo.ponerHora(11); if (sonido.musica) sonido.musica.poner('calma'); jugar(); });
$('repetir').addEventListener('click', () => { partida = leerPartida(''); partida.fin = false; guardar(); location.reload(); });
$('salir').addEventListener('click', () => { location.href = '../mi-perro/web/'; });
$('sonido').addEventListener('click', () => { const s = sonido.alternar(); $('sonido').textContent = s ? '🔊' : '🔇'; $('sonido').setAttribute('aria-pressed', s); $('sonido').setAttribute('aria-label', s ? 'Quitar el sonido' : 'Poner el sonido'); }); $('sonido').textContent = sonido.on ? '🔊' : '🔇';
addEventListener('keydown', ev => { if (!jugando || ev.repeat) return; const k = ev.key.toLowerCase(); if (k === 'q') oler(); if (k === ' ') { ev.preventDefault(); saltar(); } });
empezar().catch(err => { console.error(err); progreso(0, 'No se pudo abrir el valle'); });
