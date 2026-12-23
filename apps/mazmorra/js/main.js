// Recorrer una mazmorra del motor en primera persona (js/interiores.js, js/mazmorras/). Sin enemigos: sirve de prueba en
// el móvil y de ejemplo mínimo de cómo entrar, moverse, usar cofres y verjas y volver a salir al mapa.
//   ?semilla=7&salas=30&pisos=2 empieza directamente en esa mazmorra; ?calidad=baja|media|alta
import { crearMundo } from '../../../js/runtime.js';
import { Controles } from './controles.js';
import { dibujarPlano } from './plano.js';

const $ = id => document.getElementById(id), OJO = 1.62, consulta = new URLSearchParams(location.search);
const form = $('opciones'), opc = form.elements, carga = $('carga');
for (const k of ['semilla', 'salas', 'pisos']) if (consulta.get(k)) opc[k].value = consulta.get(k);

let mundo = null, maz = null, jugando = false, ocupado = false, tAviso = 0, uso = null, tPlano = 0, fuera = false;
const pos = { x: 0, y: 0, z: 0 }, vel = { x: 0, y: 0, z: 0 }, con = new Controles($('vista'), $('palanca'), () => usar());
let enSuelo = false, andado = 0, ojoY = null, cuadros = 0, tFps = 0;

const avisar = (t, s = 2.6) => { $('aviso').textContent = t; $('aviso').classList.add('ver'); tAviso = s; };
const progreso = (f, t) => { carga.hidden = false; carga.querySelector('i').style.width = Math.round(f * 100) + '%'; carga.querySelector('span').textContent = t; };
const colocar = d => { pos.x = d.pos.x; pos.y = d.pos.y + 0.03; pos.z = d.pos.z; vel.x = vel.y = vel.z = 0; con.rumbo = d.rumbo; con.alza = 0; ojoY = null; };

async function empezarMundo() {
  if (mundo) return;
  progreso(0.03, 'Preparando el motor…');
  const m = await crearMundo({ contenedor: $('vista'), calidad: consulta.get('calidad') || 'auto', fov: 68, resolucionDinamica: { objetivo: 60, minima: 0.7 } });
  m.dibujar = false;
  const r = await m.cargarBlueprint('apps/mazmorra/mundo/entrada.blueprint.json');
  if (r && r.ok === false) throw new Error('No se pudo cargar el mapa de la entrada');
  m.escena.setJugador(pos); m.alFotograma(paso); mundo = m;
}

async function bajar() {
  if (ocupado) return; ocupado = true; jugando = false; $('panel').hidden = false; $('entrar').disabled = true;
  try {
    await empezarMundo(); mundo.dibujar = false;
    const n = k => { const e = opc[k]; return Math.max(1, Number(e.value) || 1); }, el = mundo.esc.elementos.find(e => e.tipo === 'mazmorra');
    Object.assign(el.props, { semilla: n('semilla'), salas: n('salas'), pisos: n('pisos') });
    progreso(0.1, 'Excavando salas y encendiendo antorchas…');
    const e = await mundo.escena.entrarMazmorra(el.id, { alAvanzar: f => progreso(0.1 + f * 0.85, 'Excavando salas y encendiendo antorchas…') });
    if (maz !== e.mazmorra) { maz = e.mazmorra; maz.alEvento(evento); }
    fuera = false; colocar(e); lente(); mundo.dibujar = true; jugar(); $('sala').textContent = '';
    history.replaceState(null, '', location.pathname + `?semilla=${n('semilla')}&salas=${n('salas')}&pisos=${n('pisos')}` + (consulta.get('calidad') ? '&calidad=' + consulta.get('calidad') : ''));
    window.mazmorraPrueba = { mundo, maz, pos, con, usar, colocar };
  } catch (err) { console.error(err); progreso(0, 'No se pudo abrir: ' + err.message); ocupado = false; $('entrar').disabled = false; return; }
  carga.hidden = true; ocupado = false; $('entrar').disabled = false;
}
async function subir() {
  if (ocupado) return; ocupado = true; jugando = false; $('panel').hidden = false; progreso(0.3, 'Saliendo al exterior…'); mundo.dibujar = false;
  colocar(mundo.escena.salirMazmorra(maz)); fuera = true; lente(); mirar(); 
  await mundo.preparar({ maximo: 6000 }); mundo.dibujar = true; carga.hidden = true; ocupado = false; jugar(); $('sala').textContent = 'Exterior'; $('cuenta').textContent = '';
}
const lente = () => { mundo.camara.near = fuera ? 0.3 : 0.08; mundo.camara.updateProjectionMatrix(); };
function jugar() { $('panel').hidden = true; $('hud').hidden = false; $('seguir').hidden = true; jugando = true; con.activo = true; }
function pausar() { jugando = false; con.activo = false; con.soltar(); $('panel').hidden = false; $('seguir').hidden = false; }

function evento(e) {
  if (e.tipo === 'sala') { $('sala').textContent = e.espacio.nombre; if (e.nueva && e.espacio.rol === 'jefe') avisar('Has llegado al salón final'); }
  if (e.tipo === 'cofre') avisar(e.llave ? '🔑 Has encontrado una llave' : e.rico ? '💰 ¡El tesoro de la cripta!' : '🧰 Unas monedas');
}
function usar() {
  if (!jugando || !uso) return;
  if (uso.tipo === 'entrada') bajar();
  else if (uso.tipo === 'salida') subir();
  else if (uso.tipo === 'cofre') maz.abrirCofre(uso.cofre);
  else if (uso.tipo === 'reja') avisar(maz.abrirPuerta(uso.puerta) ? 'La verja se abre' : 'Está cerrada: la llave está en un cofre');
}
const TEXTO = u => u.tipo === 'cofre' ? 'Abrir cofre' : u.tipo === 'salida' ? 'Salir al exterior' : u.tipo === 'entrada' ? 'Entrar en la mazmorra' : u.conLlave ? 'Abrir la verja' : 'Verja cerrada';

function mirar() {
  const c = mundo.camara; ojoY = ojoY == null || Math.abs(pos.y - ojoY) > 1.5 ? pos.y : ojoY + (pos.y - ojoY) * 0.35; // los peldaños no dan saltos
  const y = ojoY + OJO + Math.sin(andado * 3.4) * 0.028; c.position.set(pos.x, y, pos.z);
  const a = Math.cos(con.alza); c.lookAt(pos.x + Math.sin(con.rumbo) * a, y + Math.sin(con.alza), pos.z + Math.cos(con.rumbo) * a);
}
function paso(dt) {
  if (tAviso > 0 && (tAviso -= dt) <= 0) $('aviso').classList.remove('ver');
  cuadros++; tFps += dt; if (tFps >= 1) { $('fps').textContent = Math.round(cuadros / tFps) + ' FPS'; cuadros = tFps = 0; }
  if (!jugando) return;
  const { x: lado, y: frente, corre } = con.leer(dt), v = corre ? 5.4 : 3.1, s = Math.sin(con.rumbo), c = Math.cos(con.rumbo);
  const k = 1 - Math.exp(-12 * dt); vel.x += ((s * frente - c * lado) * v - vel.x) * k; vel.z += ((c * frente + s * lado) * v - vel.z) * k; vel.y -= 21 * dt;
  const partes = Math.max(1, Math.ceil(Math.hypot(vel.x, vel.y, vel.z) * dt / 0.25)), h = dt / partes;
  for (let i = 0; i < partes; i++) { pos.x += vel.x * h; pos.y += vel.y * h; pos.z += vel.z * h; enSuelo = mundo.sdk.resolverCapsula(pos, vel, { radio: 0.38, alto: 1.75, pasoAlto: 0.5 }).enSuelo; }
  if (enSuelo) andado += Math.hypot(vel.x, vel.z) * dt;
  mirar();
  if (!fuera) { const f = maz.rescate(pos); if (f) { colocar({ pos: f, rumbo: con.rumbo }); mirar(); avisar('Has caído al abismo'); } }
  const el = fuera && mundo.esc.elementos.find(e => e.tipo === 'mazmorra');
  uso = fuera ? (Math.hypot(pos.x - el.x, pos.z - el.z) < 3.6 ? { tipo: 'entrada' } : null) : maz.cerca(pos);
  const b = $('usar'); b.hidden = !uso; if (uso) b.textContent = TEXTO(uso);
  $('plano').hidden = fuera;
  if (!fuera && (tPlano -= dt) <= 0) { tPlano = 0.1; dibujarPlano($('plano'), maz, pos, con.rumbo); $('cuenta').textContent = `${[...maz.descubiertas].filter(i => maz.plano.espacios[i].tipo === 'sala').length} de ${maz.stats.salas} salas` + (maz.llaves.size ? ' · 🔑' : ''); }
}

form.addEventListener('submit', e => { e.preventDefault(); bajar(); });
$('azar').addEventListener('click', () => { opc.semilla.value = 1 + Math.floor(Math.random() * 99999); bajar(); });
$('seguir').addEventListener('click', jugar); $('menu').addEventListener('click', pausar); $('usar').addEventListener('click', usar);
addEventListener('keydown', e => { if (e.key === 'Escape' && jugando) pausar(); });
if (consulta.get('semilla')) bajar();
