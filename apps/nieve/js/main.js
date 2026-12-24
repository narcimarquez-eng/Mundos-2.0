// Manuel en la nieve: el niño de «Playa del Perro» baja una montaña en monopatín de nieve y Drako le espera en la meta. Para niños que aún no leen:
// la tabla baja sola, no se cae nunca y todo se dice en voz alta.
//   ?calidad=baja|media|alta · ?prueba deja window.nieve para los ensayos
import * as THREE from 'three';
import { crearMundo } from '../../../js/runtime.js';
import { CicloDia } from '../../../js/ciclo-dia.js';
import { Controles } from '../../mazmorra/js/controles.js';
import { Drako } from '../../excursion/js/drako.js';
import { Efectos } from '../../excursion/js/efectos.js';
import { Manuel } from './manuel.js';
import { SonidoNieve } from './sonido.js';
import { Decorado, crearTabla } from './decorado.js';
import { Bajada } from './bajada.js';
import { CLAVE, HUESOS, LARGO, META, MUNECOS, PIDE, enPista, estrellas, leerPartida, sumar } from './pista.js';

const $ = id => document.getElementById(id), { damp, clamp } = THREE.MathUtils, consulta = new URLSearchParams(location.search);
const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
let partida = leerPartida(leer(CLAVE)), mundo, ciclo, fx, deco, baja, jugando = false, tAviso = 0, tFin = 0, listo = false;
const drako = new Drako(), manuel = new Manuel(), sonido = new SonidoNieve(), con = new Controles($('vista'), $('palanca'), () => truco());
const farol = new THREE.PointLight('#ffd9a0', 0, 26, 1.6); // siempre en la escena: encenderlo no recompila nada
const jinete = new THREE.Group(), giro = new THREE.Group(), tabla = crearTabla(), e = { pos: new THREE.Vector3() }, perro = { pos: new THREE.Vector3(), rumbo: 0, vel: 0, enSuelo: true, nada: false, pendiente: 0 }, ojo = new THREE.Vector3(), mira = new THREE.Vector3();
let ladeo = 0, morro = 0, rumbo = 0, agacha = 0, tNieve = 0;

const avisar = (t, voz = t, s = 1.8) => { $('aviso').textContent = t; $('aviso').classList.add('ver'); tAviso = s; if (voz) sonido.decir(voz); };
function pintar() {
  const r = baja.resultado;
  for (const [id, n, de] of [['huesos', r.huesos, PIDE.huesos], ['trucos', r.trucos, PIDE.trucos], ['munecos', r.munecos, MUNECOS.length]]) {
    const c = $('c-' + id), t = n > de ? `${n}` : `${n}/${de}`; if (c.lastElementChild.textContent === t) continue; c.lastElementChild.textContent = t; c.classList.toggle('lleno', n >= de); c.classList.remove('salta'); void c.offsetWidth; if (n) c.classList.add('salta');
  }
}
function saltar() { if (jugando) baja.saltar(); }
function truco() {
  if (!jugando || baja.llego) return;
  const t = baja.hacerTruco(); if (t) { sonido.truco(); avisar(t.n, t.n, 1.2); pintar(); } else if (!baja.aire) { sonido.salto(); nieve(16, 3); }
}
const cuenta = (n, de, que) => (n >= de ? `${n} ${que}` : `${n} de ${de} ${que}`);
const nieve = (n, vel) => deco.salpicar(e.pos, n, vel);

function suceso(q) {
  if (q.tipo === 'salta') sonido.salto();
  if (q.tipo === 'rampa') { sonido.salto(); nieve(20, 3); if (baja.hechos === 0) avisar('¡Ahora! ¡Truco!', '¡Ahora, haz un truco!'); }
  if (q.tipo === 'cae') { agacha = Math.min(1, q.aire); sonido.caer(); nieve(q.aire > 0.7 ? 34 : 14, 3.4); }
  if (q.tipo === 'baranda') { sonido.truco(); avisar('¡A deslizarse!'); pintar(); }
  if (q.tipo === 'hueso') { deco.huesos[q.i].visible = false; const p = deco.huesos[q.i].position; fx.chispas(p.x, p.y, p.z, { n: 7, vel: 2.2, dura: 0.45 }); sonido.hueso(baja.cogidos.size); pintar(); }
  if (q.tipo === 'muneco') { const o = deco.munecos[q.i]; o.visible = false; for (const y of [0.4, 1, 1.5]) deco.salpicar(new THREE.Vector3(o.position.x, o.position.y + y, o.position.z), 18, 5, 0.2); sonido.puf(); avisar('¡Puf!', '¡Puf!', 1); pintar(); }
  if (q.tipo === 'meta') llegar();
}
function llegar() {
  const r = baja.resultado, antes = partida.fin, ganadas = estrellas(r); partida = sumar(partida, r); try { localStorage.setItem(CLAVE, JSON.stringify(partida)); } catch (err) { /* sin guardar */ }
  ciclo.ponerHora(19.2); farol.intensity = 60; const m = enPista(META + 30); fx.fiesta(m.x, m.z + 40, 12); sonido.premio(); avisar('¡Meta!', '¡Has llegado a la meta!', 3); drako.guau = 1; sonido.ladrar(); if (partida.fin) drako.bufanda(); tFin = 5;
  $('estrellas').innerHTML = ganadas.map((v, i) => `<li class="${v ? 'si' : ''}"><span>${v ? '⭐' : '☆'}</span>${['Llegar a la meta', cuenta(r.huesos, PIDE.huesos, 'huesos'), cuenta(r.trucos, PIDE.trucos, 'trucos')][i]}</li>`).join('');
  $('premio').textContent = partida.fin ? (antes ? '¡Drako luce la bufanda que le ganaste!' : '¡Tres estrellas! Has ganado una bufanda roja para Drako.') : '¡Consigue las tres estrellas y ganarás una bufanda para Drako!';
  $('final').dataset.voz = $('premio').textContent;
}

function fotograma(dt) {
  if (tAviso > 0 && (tAviso -= dt) <= 0) $('aviso').classList.remove('ver');
  if (jugando) { for (const q of baja.paso(dt, con.leer())) suceso(q); if (baja.llego && tFin > 0 && (tFin -= dt) <= 0) { parar(); $('final').hidden = false; sonido.decir($('final').dataset.voz); } }
  const p = enPista(baja.s, baja.u), a = Math.max(0.1, baja.v), desvio = Math.atan2(-baja.lado, a);
  e.pos.set(p.x, baja.y, p.z); rumbo = p.rumbo + desvio * 0.8;
  // inclinación de la tabla: la de la nieve, o la de la caída
  const d = baja.suelo(baja.s + 0.5, baja.u) - baja.suelo(Math.max(0, baja.s - 0.5), baja.u), cuesta = baja.aire ? clamp(baja.vy * 0.05, -0.35, 0.4) : baja.baranda ? -0.1 : clamp(d, -0.6, 0.6);
  morro = damp(morro, -cuesta, baja.aire ? 4 : 14, dt); ladeo = damp(ladeo, clamp(baja.lado * 0.06, -0.42, 0.42), 9, dt); agacha = damp(agacha, 0, 5, dt);
  jinete.position.copy(e.pos); jinete.rotation.set(morro, rumbo, ladeo, 'YXZ');
  const t = baja.truco, k = t ? t.t * t.t * (3 - 2 * t.t) * Math.PI * 2 : 0; giro.rotation.set(t && t.id === 'mortal' ? -k : 0, t && t.id === 'giro' ? k : 0, 0); tabla.rotation.z = t && t.id === 'tabla' ? k : 0; tabla.position.y = -0.35 + (t && t.id === 'tabla' ? -Math.sin(t.t * Math.PI) * 0.25 : 0);
  // Manuel va de lado, con el hombro izquierdo por delante; en la meta se vuelve hacia Drako
  const fiesta = baja.llego && baja.v < 3; manuel.grupo.position.y = -0.11 + (t && t.id === 'tabla' ? Math.sin(t.t * Math.PI) * 0.35 : 0); manuel.grupo.rotation.y = damp(manuel.grupo.rotation.y, fiesta ? 0 : -1.4, 6, dt);
  manuel.actualizar(dt, { aire: baja.aire, vel: baja.v, ladeo, golpe: agacha > 0.25, celebra: fiesta }); drako.actualizar(dt, perro);
  if (jugando && baja.llego && drako.guau <= 0 && tFin > 1) { drako.guau = 1; sonido.ladrar(); }
  if (jugando && !baja.aire && baja.v > 3 && (tNieve -= dt) <= 0) { tNieve = 0.06; if (baja.baranda) fx.chispas(e.pos.x, e.pos.y, e.pos.z, { n: 4, color: '#ffb52e', vel: 2.4, dura: 0.4 }); else nieve(Math.abs(baja.lado) > 2 ? 5 : 2, 1.6 + Math.abs(baja.lado) * 0.25); }
  deco.actualizar(dt); mirar(dt); if (fx.actualizar(dt)) sonido.cohete(); const p2 = `${Math.min(100, baja.s / META * 100)}%`; $('tramo').firstElementChild.style.left = p2;
  sonido.actualizar({ x: e.pos.x, z: e.pos.z, rumbo }); sonido.deslizar(jugando ? baja.v : 0, baja.aire, baja.baranda);
}
function mirar(dt, ya) {
  const vertical = innerHeight > innerWidth, atras = vertical ? 5.2 : 4.3, q = enPista(baja.s - atras, baja.u * 0.75), f = enPista(Math.min(LARGO, baja.s + 7), baja.u * 0.6), k = ya ? 1 : 1 - Math.exp(-9 * dt), cam = mundo.camara;
  if (baja.s < atras) { const c = enPista(0, 0); q.x -= Math.sin(c.rumbo) * (atras - baja.s); q.z -= Math.cos(c.rumbo) * (atras - baja.s); }
  const y = Math.max(e.pos.y + 2.1, mundo.alturaEn(q.x, q.z) + 1.3), yf = e.pos.y * 0.45 + mundo.alturaEn(f.x, f.z) * 0.55 + 0.75;
  ojo.x += (q.x - ojo.x) * k; ojo.z += (q.z - ojo.z) * k; ojo.y += (y - ojo.y) * (ya ? 1 : 1 - Math.exp(-6 * dt)); mira.x += (f.x - mira.x) * k; mira.z += (f.z - mira.z) * k; mira.y += (yf - mira.y) * (ya ? 1 : 1 - Math.exp(-7 * dt));
  cam.position.copy(ojo); cam.lookAt(mira); const fov = (vertical ? 70 : 60) + clamp((baja.v - 11) * 1.1, 0, 6); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = damp(cam.fov, fov, 3, dt); cam.updateProjectionMatrix(); }
}

function parar() { jugando = con.activo = false; con.soltar(); }
function empezar() {
  sonido.arrancar(); for (const id of ['portada', 'final']) $(id).hidden = true; $('hud').hidden = false; if (ciclo.esNoche) ciclo.ponerHora(11); farol.intensity = 0; baja.reiniciar(); deco.reiniciar(); fx.cohetes = 0; tFin = 0; pintar(); fotograma(0.001); mirar(0.02, true); jugando = con.activo = true;
  avisar('¡Allá vamos!', partida.bajadas ? '¡Allá vamos!' : '¡Allá vamos! Drako te espera en la meta. Coge los huesos dorados y haz trucos en las rampas', 2.6);
}
const progreso = (f, t) => { $('carga').firstElementChild.style.width = Math.round(f * 100) + '%'; if (t) $('empezar').textContent = t; };
async function cargar() {
  progreso(0.05); mundo = await crearMundo({ contenedor: $('vista'), calidad: consulta.get('calidad') || 'auto', fov: 60, resolucionDinamica: { objetivo: 60, minima: 0.65 } }); mundo.dibujar = false;
  progreso(0.2, 'Está nevando…'); const [r] = await Promise.all([mundo.cargarBlueprint('apps/nieve/mundo/montana.blueprint.json'), drako.cargar('apps/excursion/modelos/drako.glb'), manuel.cargar()]); if (r && r.ok === false) throw new Error('No se pudo cargar la montaña');
  const alt = (x, z) => mundo.alturaEn(x, z); fx = new Efectos(mundo.scene, alt); deco = new Decorado(mundo.scene, alt); baja = new Bajada(alt);
  tabla.position.y = -0.35; giro.position.y = 0.35; giro.add(tabla, manuel.grupo); jinete.add(giro); mundo.scene.add(jinete, drako.grupo); { const q = enPista(META + 14.5, 2.2); perro.pos.set(q.x, alt(q.x, q.z) + 0.05, q.z); perro.rumbo = q.rumbo + Math.PI; } if (partida.fin) drako.bufanda();
  { const q = enPista(META + 6, 0.8); farol.position.set(q.x, alt(q.x, q.z) + 3.4, q.z); mundo.scene.add(farol); }
  try { if (JSON.parse(leer('excursion-drako') || '{}').fin === true) drako.collarDorado(); } catch (err) { /* sin guardar */ }
  ciclo = new CicloDia(mundo.escena, { hora: 11, luna: 2, amanecer: 6, anochecer: 19 }); mundo.escena.setJugador(e.pos); pintar(); fotograma(0.001); mirar(0.02, true);
  progreso(0.5, 'Encerando la tabla…'); await mundo.preparar({ maximo: 15000 }); progreso(1); mundo.alFotograma(fotograma); mundo.dibujar = true; listo = true;
  $('carga').hidden = true; $('empezar').disabled = false; $('empezar').textContent = '¡A la nieve!';
  if (consulta.has('prueba')) window.nieve = { mundo, baja, con, drako, manuel, fx, deco, HUESOS, empezar, saltar, truco, partida: () => partida, avanzar(s) { for (let t = 0; t < s; t += 1 / 30) fotograma(1 / 30); } };
}
$('empezar').addEventListener('click', () => listo && empezar()); $('otra').addEventListener('click', empezar);
// En pantalla táctil los botones responden al tocar, sin esperar a levantar el dedo
for (const [id, f] of [['saltar', saltar], ['accion', truco]]) { $(id).addEventListener('pointerdown', ev => { ev.preventDefault(); f(); }); $(id).addEventListener('click', ev => { if (!ev.detail) f(); }); }
$('salir').addEventListener('click', () => { location.href = '../mi-perro/web/'; });
$('sonido').addEventListener('click', () => { const s = sonido.alternar(); $('sonido').textContent = s ? '🔊' : '🔇'; $('sonido').setAttribute('aria-pressed', s); $('sonido').setAttribute('aria-label', s ? 'Quitar el sonido' : 'Poner el sonido'); }); $('sonido').textContent = sonido.on ? '🔊' : '🔇';
addEventListener('keydown', ev => { if (ev.key === ' ' && jugando) { ev.preventDefault(); if (!ev.repeat) saltar(); } });
cargar().catch(err => { console.error(err); progreso(0, 'No se pudo abrir la montaña'); });
