// Crónicas del Umbral Roto — orquestador del Modo Aventura (Action-RPG en tercera persona).
// App independiente del motor: recibe el contexto de js/runtime.js (crearMundo) desde main.js, genera el mapa con
// window.WorldAPI y toma el control de la cámara. Al salir libera sus recursos y llama a ctx.alSalir.
import * as THREE from 'three';
import {
  AJUSTES, SELLOS, crearEstadoJugador, gastarEstamina, actualizarJugador, danoGolpe, danoLanza, porLaEspalda,
  recibirDano, ganarEsencia, activarSobrecarga, beberVial, descansar, crearPartida, sellosActivos,
  ESTILOS, MEJORAS, NIVEL_MEJORA_MAX, costeMejora, comprarMejora, hayMejoraDisponible, ganarEcos, recalcularJugador,
  costeGolpe, costeLanza, esquivaPerfecta, usarContraataque,
  serializarPartida, deserializarPartida
} from './estado.js';
import { AudioAventura } from './audio.js';
import { VFX } from './vfx.js';
import { Jugador, CamaraAventura } from './jugador.js';
import { cargarModelos, cargarModelo, liberarModelos, ModeloAnimado } from './modelos.js';
import { HabilidadesHeroe } from './habilidades-escena.js';
import { habilidadesDe } from './habilidades.js';
import { ORIGENES, NOMBRE, VOZ_HEROE, COMO_SE_APRENDE, unidos, pistaDe, aprendidas, domina, adoptar, cerrarPrologo, cruzaPrologo, situarPrologo, inicioPrologo, escenaPrologo, despejado, puedenReunirse, encuadreLibre, LIBRE } from './origenes.js';
import { Prologo } from './prologo.js';
import { Companeros } from './companeros.js';
import { PERSONAJES, leerPersonaje, guardarPersonaje } from './personajes.js';
import { GestorEnemigos, CAMPEONES, crearFlecha } from './enemigos.js';
import { HUD } from './hud.js';
import { NIVELES, OPCIONES, resolverCalidad, calidadMedida, leerPreferencia, guardarPreferencia, requiereRecarga, aplicarCalidad, leerVerFps, guardarVerFps, textoCarga, olvidarPerdidas, leerLigero } from './calidad.js';
import { ControlesTactiles, pantallaCompleta, pantallaCompletaDisponible, enPantallaCompleta } from './tactil.js';
import { MapaReino, marcadoresMapa } from './mapa.js';
import { Navegacion } from '../../../js/navegacion.js';
import { Habitantes } from '../../../js/habitantes.js';
import { CIUDADANOS, PUBLICO, VOCES, CHARLAS, SONIDOS, CAMPANARIO, gentio, frase, presentes, tramo } from './ciudadanos.js';
import { COMIDAS, DURA_COMIDA, FRASCOS_MAX, COSTE_RUMOR, RUNAS, NIVEL_RUNA_MAX, EFECTO, comidaDe, costeFrasco, comprarFrasco, comprarComida, digerir, rumorNuevo, comprarRumor, nivelRuna, costeRuna, tieneTrofeo, grabarRuna, ponerRuna, runaPuesta, trofeoDe } from './comercio.js';
import { VECINOS, ENCARGOS, encargoDe, encargoAbierto, encargoListo, aceptarEncargo, avanzarEncargo, cobrarEncargo, sacosPendientes, textoEncargos, corto, CORRAL } from './encargos.js';
import { trasEntreno, seguirSinEntrenar, hayQueDecidir, decidir, saltado, CAPITULOS, rotulo, pasoActual, objetivo, diario, opcionales, encargosAparte, selloAbierto, cimaAbierta, DORMIDO } from './historia.js';
import { PIDE, pideEn, dureza, avisoGrado, consejoCaida, nivelHeroe } from './nivel.js';
import { GENTE_NIEVE } from './nieve.js';
import { GENTE_DESIERTO } from './desierto.js';
import { GENTE_VOLCAN } from './volcan.js';
import { GENTE_CORRO, acompanan } from './corro.js';
import { GENTE_CANTALBA, GENTE_ALTAGUARDA, GENTE_CALALLAVE, GENTE_CLARALUZ } from './natal.js';
import { Aliados } from './aliados.js';
import { AMPARO, CIMA } from './auxilios.js';
import { ESCENAS, escenaDe, PLAZA, MAESTROS_FINAL, escenaFinal, duracion } from './escenas.js';
import { GREMIOS, SECRETOS, ayudas, secretos, estadoPuerta, dichoPuerta, cruzada, puertaAbierta, conGremio } from './gremios.js';
import { GENTE_VALLE } from './valle.js';
import { DICHOS, TOTAL_HOGUERAS, APAGADAS, estadoDoce, aceptarDoce, acabarDoce, apagadas, diarioDoce } from './doce.js';
import { Apagadas } from './apagadas.js';
import { FAVORES, TINTES, favorDe, favorListo, aceptarFavor, avanzarFavor, cobrarFavor, favoresHechos, ausentes } from './favores.js';
import { Favores } from './favores-escena.js';
import { Cripta } from './cripta-escena.js';
import { claveGuardado, DIRECTOS } from './directo.js';
import { htmlAyuda, htmlBasico, htmlHabilidad } from './ayuda.js';
import { MAPAS, cambiarMundo } from './regiones.js';
import { CLASES, CONJUNTOS, GRADOS, COLOR_GRADO, claseDe, gradoDe, modeloDe, armaDe, leyendaDe, fotoConjunto } from './armaduras.js';
import { panelArmeria, panelArmas } from './gremios-escena.js';
import { piezas, ganarTrofeo, resumenArsenal, armaPuesta, conseguir, nombreArma, textoArma, TROFEOS, FAMILIAS } from './arsenal.js';
import { traerPiezas } from './arsenal-escena.js';
import { estadoCripta, aceptarCripta, contarCripta, DICHOS_CRIPTA, PAGA } from './cripta.js';
import { JEFES, FRAGUA, jefesPendientes, lejosDelHaz } from './jefes.js';
import { tocarCristal } from './jefes-ia.js';
import { Guia } from './guia.js';
import { DIFICULTADES, leerDificultad, guardarDificultad } from './dificultad.js';
import { Pastoreo } from './pastoreo.js';
import { Vecinos } from './vecinos.js';
import { Montura, PONI } from './montura.js';
import { CicloDia } from '../../../js/ciclo-dia.js';
import { Cotos } from './cotos-escena.js';
import { COTOS } from './cotos.js';
import { panelYago } from './forjador.js';
import { MundoAventura, REGIONES, RELIQUIAS, regionEn } from './mundo.js';

// rutas propias de la app resueltas desde este módulo (no dependen de la página ni de <base>); ctx.rutaMundo la cambia
const RUTA_BLUEPRINT = new URL('../mundo/cronicas-umbral-roto.blueprint.json', import.meta.url).href;
const RUTA_CSS = new URL('../css/aventura.css', import.meta.url).href;
const NOMBRE_SELLO = { bosque: 'Sello del Bosque', cascada: 'Sello de la Cascada', bastion: 'Sello del Bastión' };
const COLOR_SELLO = { bosque: '#b8ff7a', cascada: '#7fe8ff', bastion: '#ffb04a' };
const ICONO_SELLO = { bosque: '🌿', cascada: '💧', bastion: '🔥' };

// [tipo, x, z, modelo, campeón, hasta] — hasta: el Sello con el que deja de salir; el modelo (modelos.js) solo cambia el aspecto: orcos saqueadores en el valle, el bosque y
// la cascada; esqueletos (Centinelas Caídos) en el Bastión de las Ruinas y la cumbre; bestias en la cuenca.
const SPAWNS = [
  ['centinela', -10, 204, 'orco', null, 'bosque'], // saqueador errante junto a la puerta sur (primer combate); luego, el camino es seguro
  ['centinela', -116, -102], ['centinela', -128, -118], ['centinela', -146, -136], ['centinela', -166, -152], ['centinela', -178, -146, null, 'vharek'], ['acolito', -180, -156],
  ['acolito', -134, 22], ['acolito', -210, -24], ['centinela', -172, 30, 'orco'], ['bestia', -196, 42, null, 'colmillo'],
  ['acolito', 196, -36], ['acolito', 130, -54], ['centinela', 146, 6, 'orco', 'grom'], ['bestia', 128, -62], ['bestia', 196, -12],
  ['centinela', -7, -56], ['centinela', 7, -56],
  ['arquero', -17, -56], ['arquero', -142, -156], ['arquero', -168, -14, 'orcoArquero'], ['arquero', 186, -14, 'orcoArquero'], ['arquero', 170, 108, 'orcoArquero'],
  ['bestia', 146, 111], ['centinela', 186, 112, 'orco'], ['acolito', 200, 104], // Desfiladero de las Agujas
  ['jabali', -150, 76], ['jabali', -110, -20], ['jabali', 112, 34], ['jabali', 208, 40], ['oso', -210, 90, null, 'zarpa'],
  ['dragon', 178, 188, null, 'brasa']
];
// Manadas de lobos: [x, z]. Las de noche salen al anochecer y se van al alba.
const MANADAS = [[76, 134], [-70, 96], [70, -30]];
const MANADAS_NOCHE = [[-60, 0], [-40, 122]];
const NOCHE = [['acolito', 36, 30], ['acolito', -84, 150], ['centinela', 96, 60], ['ciervo', -112, 112], ['ciervo', 150, 62]];

const ATM_TORMENTA = { skyboxPreset: 'dynamic_mist', atmosphere: { weather: 'storm', weatherIntensity: 0.85, timeOfDay: 17.3, fogDensity: 0.3, clouds: 0.95, exposure: 1.08, sunIntensity: 0.85, ambientLight: 1.15, wind: 0.9, realisticWeather: true } };
const ATM_ALBA = { skyboxPreset: 'dynamic_golden', atmosphere: { weather: 'clear', weatherIntensity: 0, timeOfDay: 7.1, sunAzimuth: 105, fogDensity: 0.13, clouds: 0.22, exposure: 1.18, sunIntensity: 1.5, ambientLight: 1.2, wind: 0.2, realisticWeather: false } };
const ATM_BASE = { skyboxPreset: 'dynamic_golden', atmosphere: { weather: 'clear', weatherIntensity: 0, timeOfDay: 16.8, sunAzimuth: 245, fogDensity: 0.18, clouds: 0.35, exposure: 1.12, sunIntensity: 1.4, ambientLight: 1.15, wind: 0.3, realisticWeather: false } };

function cargarCss() {
  if (document.getElementById('css-aventura')) return;
  const l = document.createElement('link');
  l.id = 'css-aventura'; l.rel = 'stylesheet'; l.href = RUTA_CSS;
  document.head.appendChild(l);
}

const AL_CRUZAR = {
  gremios: { sabe: cruzada, titulo: 'La puerta de piedra', dicho: 'Al otro lado está el Valle de los Gremios, donde se armó a los Doce Guardianes.', que: '⛩ Lo que vas a buscar',
    como: 'Tu primera armadura. Alístate en tu gremio, cumple su primer contrato y vuelve al reino por esta misma puerta' },
  nieve: { sabe: p => p.nieve.visitada, titulo: 'La puerta blanca', dicho: 'Por la rendija entra un aire que corta. Al otro lado está Sierra Callada, donde los Doce pasaron su primer invierno.', que: '❄ La lección del frío',
    como: 'El frío sube al raso y baja junto a cualquier fuego. Si se llena la barra ❄, pierdes vida. Correr y pelear lo frenan, y un vial lo quita' },
  desierto: { sabe: p => p.desierto.visitada, titulo: 'La puerta dorada', dicho: 'Del umbral cae un hilo de arena que no se acaba nunca. Al otro lado está Nahir. Los gremios mandaron a cuarenta, y volvieron doce.', que: '⌛ La lección de la arena',
    como: 'Hay tres relojes de sol. Al tocarlos, vendrán a por ti: aguanta dentro del círculo hasta que el sol dé la vuelta. Si sales, retrocede' },
  volcan: { sabe: p => p.volcan.visitada, titulo: 'La puerta roja', dicho: 'La piedra está tibia, y al otro lado se oye un martillo. Es la Fragua Honda, donde los tres gremios forjaron la coraza del Guardián Colosal.', que: '🔥 La lección del fuego',
    como: 'Lo que está al rojo te quema si le pegas. Llévalo junto a una cuba de agua y vuélcala, o espera a que suelte el fuego. Y no pises la lava' },
  corro: { sabe: p => p.corro.visitada, titulo: 'La puerta violeta', dicho: 'No sale aire, ni calor, ni frío. Solo se oye hablar bajo a mucha gente, y al acercarte se callan. Es el Corro, donde los Doce votaban quién subía a la cumbre.', que: '✦ El examen de los Doce',
    como: 'Tres rondas con los otros tres héroes a tu lado, y un duelo a solas. Cada ronda da tres votos: con los doce se forja el grado SR, y tus compañeros subirán contigo a la cumbre' }
};
const delMapa = id => [...GENTE_CANTALBA, ...GENTE_ALTAGUARDA, ...GENTE_CALALLAVE, ...GENTE_CLARALUZ, ...GENTE_VALLE, ...GENTE_NIEVE, ...GENTE_DESIERTO, ...GENTE_VOLCAN, ...GENTE_CORRO].find(h => h.id === id); // quien habla en una escena y no es del reino
const cap0 = a => (a ? a.n : CAPITULOS.length);
const CLAVE_BASICO = 'cronicas-umbral-roto.basico', leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
export class ModoAventura {
  constructor(ctx) {
    this.ctx = ctx;
    this.escena = ctx.escena;
    this.camara = ctx.camara;
    this.renderer = ctx.renderer;
    this.scene = ctx.escena.scene;
    this.E = window.Escenario;
    this.activo = false;
    this.estado = 'cargando'; // cargando | titulo | juego | pausa | muerto | cine
    this.teclas = new Set();
    this.cola = [];
    this.tGuardado = 0;
    this.hitStop = 0;
    this.tEsquiva = 0;  // s que quedan para que la esquiva en curso cuente como perfecta
    this.tLento = 0;    // s de cámara lenta de los enemigos
    this.lanzas = [];
    this.fijado = null;
    this.regionActual = null;
    this._tRegionCheck = 0;
    this._fps = { n: 0, t: 0, txt: '' };
    this._v1 = new THREE.Vector3(); this._v2 = new THREE.Vector3(); this._v3 = new THREE.Vector3();
    this.fase = null; // null | 'jefe' | 'jefe2'
    this.pilares = {};
    this._etiquetas = [];
    this._listeners = [];
  }

  // ---------------------------------------------------------------------------
  // Entrada y salida
  // ---------------------------------------------------------------------------
  async entrar() {
    cargarCss();
    this.activo = true;
    this.prevEsc = this.ctx.getEsc();
    this.prevCam = { pos: this.camara.position.clone(), target: this.ctx.orbita ? this.ctx.orbita.target.clone() : null, fov: this.camara.fov };
    if (this.ctx.orbita) this.ctx.orbita.enabled = false;
    if (this.ctx.ocultarAyudas) this.ctx.ocultarAyudas();
    document.body.classList.add('en-aventura');
    this.ctx.redimensionar && this.ctx.redimensionar();
    this.audio = new AudioAventura();
    this.hud = new HUD({
      mute: () => this.alternarSilencio(), salir: () => this.confirmarSalir(), ayuda: () => this.mostrarControles(),
      mapa: () => { if (this.estado === 'juego') this.mostrarMapa(() => this.reanudar()); },
      diario: () => { if (this.estado === 'juego') this.mostrarDiario(() => this.reanudar()); },
      saltarEscena: () => this._avanzarEscena(true),
      pantalla: () => pantallaCompleta(), pantallaDisponible: pantallaCompletaDisponible()
    });
    // Mandos táctiles (móvil / tableta): joystick, cámara por arrastre y botones de acción
    this.tactil = new ControlesTactiles({
      alAccion: a => { if (this.activo && this.estado === 'juego') this.cola.push(a); },
      alGirar: (dx, dy) => { if (this.activo && this.estado === 'juego' && this.camAv) this.camAv.girar(dx, dy); }
    });
    this.hud.$.prompt.addEventListener('pointerdown', e => { if (this.tactil.activo && this.estado === 'juego') { e.preventDefault(); this.cola.push('usar'); } });
    this.hud.mostrarTitulo([]);
    this.hud.cargando(this._mapa().cargando);
    this._escucharEntrada();
    this.guardado = this._leerGuardado();
    this.personaje = this.guardado ? adoptar(this.guardado, leerPersonaje()) : leerPersonaje();
    this._vestido = modeloDe(this.guardado, this.personaje); // el modelo del héroe: su ropa o la armadura que lleve
    const cargaModelos = this._pedirModelos(); // se van descargando mientras se construye el mundo
    cargaModelos.catch(() => {}); // si falla, se avisa más abajo, donde se espera
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
    try {
      const ruta = this.ctx.rutaMundo || this._mapa().ruta;
      const resp = await fetch(ruta, { cache: 'no-store' });
      if (!resp.ok) throw new Error('No se pudo leer ' + ruta);
      const bp = await resp.json();
      if (!window.WorldAPI) throw new Error('WorldAPI no está disponible');
      const res = window.WorldAPI.loadBlueprint(bp);
      if (!res || !res.ok) throw new Error((res && res.error) || 'loadBlueprint falló');
      this.nivelCalidad = this.ctx.nivelCalidad || resolverCalidad(leerPreferencia(), this.tactil && this.tactil.activo);
      aplicarCalidad(this.escena, this.nivelCalidad);
    } catch (err) {
      console.error('[Aventura]', err);
      this.hud.cargando('');
      this.hud.panel('No se pudo cargar el reino', `<p>${String(err.message || err)}</p>`, [{ texto: 'Reintentar', accion: () => this.salir() }]);
      return;
    }
    if (!this.activo) return;
    this.esc = this.ctx.getEsc();
    // id estable: las sucesivas partidas reutilizan el mismo escenario guardado en lugar de duplicarlo
    if (this.esc && this.esc !== this.prevEsc) this.esc.id = this._mapa().id;
    if (!this.escena.sdk && this.escena.reconstruirSDK) this.escena.reconstruirSDK();
    this.sdk = this.escena.sdk;
    this._ocultarEtiquetas(true);
    // aros de áreas del editor fuera del juego
    if (this.escena.gAreas) { this._areasPrev = this.escena.gAreas.visible; this.escena.gAreas.visible = false; }
    this.camara.fov = 62; this.camara.updateProjectionMatrix();
    const alturaEn = (x, z) => this.E.alturaEn(this.esc, x, z);
    this.vfx = new VFX(this.scene, alturaEn);
    this.vfx.setAltoPantalla(this.renderer.domElement.clientHeight || innerHeight);
    const { Mundo, Apagadas, Vecinos, Pastoreo, Favores, Cripta, Prologo, Companeros } = this._piezas();
    this.mundo = new Mundo({
      E: this.E, esc: this.esc, sdk: this.sdk, scene: this.scene, vfx: this.vfx, audio: this.audio,
      callbacks: {
        sello: n => this._pruebaResuelta(n),
        cristal: i => { const r = tocarCristal(this.enemigos, i); if (r === 'acierto') this.hud.aviso('¡Bien! La siguiente', 1); },
        aviso: (t, d) => this.hud.aviso(t, d),
        reliquia: r => this.obtenerReliquia(r),
        botin: c => this._botin(c)
      }
    });
    this.escena.despejarArbustos(this.mundo.cofres.map(c => ({ x: c.x, z: c.z, r: 3 })).concat(this._lugar() !== 'reino' ? [] : CIUDADANOS.filter(c => c.id === 'yago').flatMap(c => [...c.sitios, c.casa]).map(s => ({ x: s.x, z: s.z, r: 9 })).concat(Object.values(COTOS).flatMap(c => c.grupos.map(([x, z]) => ({ x, z, r: 4 }))))));
    this.apagadas = new Apagadas({
      mundo: this.mundo, scene: this.scene, vfx: this.vfx, audio: this.audio,
      al: { aviso: (t, d) => this.hud.aviso(t, d), crear: (...a) => this.enemigos.crear(...a), retirar: f => { if (this.fijado && f(this.fijado)) this.fijado = null; this.enemigos.retirar(f); }, encendida: h => this._hogueraEncendida(h) }
    });
    const tiempos = this.ctx.tiempos || {};
    tiempos.mundo = performance.now();
    this.hud.cargando('Despertando a las criaturas del Umbral…');
    this._tPanorama = 0;
    this._panorama(0); // la cámara, ya donde estará en el título: se prepara lo que se va a ver
    const preparar = () => (this.ctx.preparar ? this.ctx.preparar().catch(e => console.warn('[Crónicas] preparar', e)) : null);
    const [modelos] = await Promise.all([cargaModelos, preparar()]);
    if (!this.activo) return;
    this.modelos = modelos;
    // por dónde se puede andar: se calcula en segundo plano; hasta que esté, los enemigos van en línea recta
    this.nav = new Navegacion(this.sdk);
    const ini = this.esc.elementos.find(e => e.tipo === 'inicio');
    const navLista = this.nav.construir({ centro: ini }).then(n => n, e => { console.warn('[Crónicas] navegación', e); return null; });
    this.guia = new Guia(this.scene);
    this.vecinos = new Vecinos({ scene: this.scene, modelos, alturaEn });
    if (modelos.poni) this.poni = new Montura({ scene: this.scene, datos: modelos.poni, alturaEn });
    this.pastoreo = new Pastoreo({ animales: this.escena.animales, audio: this.audio, vfx: this.vfx, alturaEn, aguaEn: (x, z) => this.E.aguaEn(this.esc, x, z), al: {
      aviso: (t, s) => this.hud.aviso(t, s),
      oveja: i => { const av = avanzarEncargo(this.partida, 'oveja', i); if (av) this._avisoEncargo(av); }
    } });
    this.ciclo = new CicloDia(this.escena, { hora: 14, luna: 1.8 });
    const pueblos = this.esc.elementos.filter(e => e.tipo === 'pueblo').map(e => ({ x: e.x, z: e.z, r: (this.E.radioElemento(e) || 40) + 8 }));
    this.enemigos = new GestorEnemigos({ sdk: this.sdk, fauna: this.escena.animales, vedado: (x, z) => pueblos.some(p => Math.hypot(p.x - x, p.z - z) < p.r),
      scene: this.scene, E: this.E, esc: this.esc, vfx: this.vfx, audio: this.audio, modelos,
      callbacks: {
        danarJugador: (d, desde, tipo) => (this.enemigos.contra ? this.aliados.golpeado(this.enemigos.contra) : this.danarJugador(d, desde, tipo)),
        reflejo: (que, h) => this._sucesoReflejo && this._sucesoReflejo(que, h),
        meta: e => this.favores.golpeMeta(e),
        muerte: e => this.alMorirEnemigo(e),
        salvada: (presa, lobo) => { const n = this._ganarEcos('presa'); this._numero(lobo, `+${n} ❖`, 'av-eco'); this.hud.aviso(`Has espantado la caza: ${['cierva', 'liebre'].includes(presa.especie) ? 'la' : 'el'} ${presa.m.C.n.toLowerCase()} escapa`, 2.6); },
        golpe: (e, dano, critico, fuente) => this._numeroDano(e, dano, critico, fuente),
        esquivado: () => { if (this.estado === 'juego' && this.tEsquiva > 0) this._esquivaPerfecta(); },
        golpeJefe: (que, f = 0.7) => this.camAv.sacudir(f),
        coloso: (e, que) => this._sucesoColoso(e, que), rojo: (e, que) => this._sucesoRojo(e, que),
        faseJefe: n => this.faseJefe(n),
        jefeSello: (e, que, n) => this._sucesoJefe(e, que, n),
        salpicar: (x, z, f) => { if (this.escena.lagosWatery) this.escena.lagosWatery.salpicar(x, z, f, 0.7); }
      }
    });
    this.enemigos.mundo = this.mundo;
    this.gente = new Habitantes({ scene: this.scene, escena: this.escena, alturaEn, al: {
      golpe: h => { const b = h.banco; if (this.audio.lugares) this.audio.lugares.sonar('martillo', { x: b.x, z: b.z, alcance: 62, volumen: 0.3, tono: 0.97 + Math.random() * 0.06, eco: 0.25 }); this.vfx.emitir(b.x, b.malla.position.y + 0.95, b.z, { n: 6, color: '#ffb04a', vel: 1.8, subida: 1.2, vida: 0.35, tam: 0.07 }); },
      charla: h => { if (!(this._tPelea > 0) && this.estado === 'juego') this.audio.voz(h.id, CHARLAS[Math.floor(Math.random() * CHARLAS.length)], VOCES[h.id], { x: h.x, z: h.z, alcance: 15, volumen: 0.26 }); }
    } }); this._modelosGente = {}; this._dichos = {}; this._seQuedan = new Set();
    this.favores = new Favores({ scene: this.scene, alturaEn, vfx: this.vfx, audio: this.audio, gente: this.gente, animales: this.escena.animales, al: {
      aviso: (t, s) => this.hud.aviso(t, s), crear: (...a) => this.enemigos.crear(...a), golpear: (e, dano, desde) => this.enemigos.golpear(e, dano, 'guardia', desde),
      retirar: f => { if (this.fijado && f(this.fijado)) this.fijado = null; this.enemigos.retirar(f); },
      avance: (k, i) => { const av = avanzarFavor(this.partida, k, i); if (av) this._avisoEncargo({ ...av, vecino: FAVORES[k].quien[0].toUpperCase() + FAVORES[k].quien.slice(1) }); },
      poblar: () => this._poblarCiudad(), dice: (h, t) => this._dice(h, t, false), modelo: m => this._modelosGente[m], hoguera: id => this.mundo.hogueras.find(h => h.id === id),
      pisable: (x, z) => !(this.nav && this.nav.lista) || !!this.nav.puntoCerca(x, z)
    } });
    navLista.then(n => { if (this.enemigos) this.enemigos.nav = n; if (this.gente) this.gente.nav = n; });
    this.enemigos.vidaEn = (x, z) => { const r = this._zona(x, z); return this.partida && r ? dureza(this.partida, pideEn(this._lugar(), r.id)).vida : 1; };
    this.dificultad = leerDificultad(); this.enemigos.ponerMultVida(DIFICULTADES[this.dificultad].vida);
    this.jugador = new Jugador({ E: this.E, esc: this.esc, sdk: this.sdk, scene: this.scene, modelo: modelos[this._vestido] || modelos[this.personaje] });
      this._empunar(await this._traerArma(this.guardado, this.personaje)); // antes de preparar la escena, para que no compile nada en marcha
    this.jugador.setVisible(false);
    this.camAv = new CamaraAventura(this.camara, this.E, this.esc);
    this.tecnicas = new HabilidadesHeroe(this);
    this.cripta = new Cripta(this); this.cotos = new Cotos(this);
    this.prologo = new Prologo(this); this.compas = new Companeros(this); this.aliados = new Aliados(this);
    // uno de cada criatura, solo mientras se preparan los materiales: así no hay tirón al empezar
    const muestra = new THREE.Group();
    for (const d of Object.values(modelos)) { const o = d.scene.clone(); o.position.set(0, -500, 0); muestra.add(o); }
    this._muestras(muestra); this.tecnicas.muestras(muestra);
    this.scene.add(muestra);
    await preparar(); // ahora, los personajes
    this.scene.remove(muestra); this._trasMuestras();
    if (!this.activo) return;
    if (this.ctx.dibujar) {
      this.ctx.dibujar(true);
      // el telón se levanta con el mundo ya dibujado (o a los 3 s, si la pestaña está oculta y no hay fotogramas)
      await Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), new Promise(r => setTimeout(r, 3000))]);
    }
    this.estado = 'titulo';
    tiempos.titulo = performance.now();
    this._verFps(leerVerFps(this.tactil.activo));
    this._tPanorama = 0;
    this.hud.cargando('');
    this.menuTitulo();
  }

  // ---- Lo que cambia de un mapa a otro: js/expedicion.js lo sustituye en los demás ----
  _mapa() { return { ruta: RUTA_BLUEPRINT, id: 'aventura-cronicas-umbral-roto', cargando: 'Forjando el reino…', nombre: 'reino' }; }
  _pedirModelos() { return cargarModelos(null, this._vestido); }
  _piezas() { return { Mundo: MundoAventura, Apagadas, Vecinos, Pastoreo, Favores, Cripta, Prologo, Companeros }; }
  _muestras() {}      // lo que haya que preparar con los personajes
  _trasMuestras() {}
  _zona(x, z) { return regionEn(x, z); }
  _botin() {}
  _bestiaMuerta() {}  // ha caído un enemigo del bestiario
  _sucesoColoso() {}
  _sucesoRojo() {}
  _inicioPoni() { return PONI; }

  _leerGuardado() { return deserializarPartida(localStorage.getItem(claveGuardado(this.ctx.directo))); }

  // Puertas entre mapas (regiones.js)
  _puerta(p) {
    if (this.jugador.montado) return null;
    for (const q of MAPAS[(this.partida && this.partida.lugar) || 'reino'].puertas) {
      const s = this.mundo.poi(q.poi), cerrada = q.abierta && !q.abierta(this.partida); if (s && cerrada && Math.hypot(s.x - p.x, s.z - p.z) < 6.4) return { tipo: 'cerrada', dice: q.dormida, texto: '🔒 ' + q.nombre };
      if (s && !cerrada && !(q.poi === 'puerta_gremios' && this.mundo.veloPuerta) && Math.hypot(s.x - p.x, s.z - p.z) < 3.6) return { tipo: 'puerta', a: q.a, x: s.x, z: s.z, texto: '<span class="av-tecla">E</span> ' + q.texto };
    }
    return null;
  }
  // Se guarda con el otro mapa puesto y se vuelve a cargar la página: allí espera un botón para entrar
  _cruzar({ a, x, z }, sabe) {
    if (this.fase) { this.hud.aviso('Ahora no', 1); return; }
    const av = !sabe && AL_CRUZAR[a]; // la primera vez, que se sepa adónde va
    if (av && !av.sabe(this.partida)) {
      this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
      this.hud.panel(av.titulo, `<p class="av-dicho">${av.dicho}</p><div class="av-encargo"><b>${av.que}</b><br>${av.como}</div>`, [
        { texto: 'Cruzar', accion: () => { this.reanudar(); this._cruzar({ a, x, z }, true); } }, { texto: 'Aún no', secundario: true, accion: () => this.reanudar() }], 'av-vitrina');
      return;
    }
    if (!cruzaPrologo(this.partida, a)) cerrarPrologo(this.partida);
    const p = this.partida, ju = this.jugador, dx = ju.pos.x - x, dz = ju.pos.z - z, l = Math.hypot(dx, dz) || 1;
    if (!cambiarMundo(p, a, { x: x + dx / l * 9, z: z + dz / l * 9 })) return; // al volver, a unos pasos de la puerta
    this.estado = 'muerto'; this.hud.velo(true); this.audio.sello();
    try { localStorage.setItem(claveGuardado(this.ctx.directo), serializarPartida(p, this.j, null)); sessionStorage.setItem('cronicas.llega', a); } catch (e) { /* sin almacenamiento */ }
    this.partida = null; this.activo = false; // aquí ya no se juega ni se guarda más
    setTimeout(() => this.ctx.recargar(), 900);
  }

  // Pone al héroe el modelo de la armadura que lleva (o el suyo). Devuelve false si no se pudo cargar
  async _vestirHeroe(p = this.partida) {
    const clave = modeloDe(p, this.personaje), [datos, arma] = await Promise.all([clave === this._vestido ? null : cargarModelo(clave), this._traerArma(p, this.personaje)]);
    if (!this.activo || (clave !== this._vestido && !datos)) return false;
    if (datos) { this._vestido = clave; this.jugador.cambiarModelo(datos); }
    this._empunar(arma);
    return true;
  }
  // El arma forjada que lleva un héroe (arsenal.js): { clave, d }, o null si ya es la que tiene en las manos
  async _traerArma(p, k, siempre) { const pz = piezas(p, k), clave = pz ? pz.t + '-' + pz.tipo : ''; return clave === (this._empunada || '') && !siempre ? null : { clave, d: await traerPiezas(pz) }; }
  _empunar(a) { if (a) { this._empunada = a.d ? a.clave : ''; this.jugador.ponerArma(a.d); } }

  menuTitulo() {
    const botones = [];
    let llega = null; try { llega = sessionStorage.getItem('cronicas.llega'); sessionStorage.removeItem('cronicas.llega'); } catch (e) { /* sin almacenamiento */ }
    let aviso = null; try { aviso = sessionStorage.getItem('cronicas.aviso'); sessionStorage.removeItem('cronicas.aviso'); } catch (e) { /* sin almacenamiento */ }
    if (aviso && this.guardado) { this.hud.mostrarTitulo([{ texto: 'Seguir', accion: () => this.comenzar(false) }, { texto: 'Calidad gráfica', secundario: true, accion: () => this.mostrarCalidad() }], aviso); return; }
    if (llega && this.guardado && this.guardado.lugar === llega) { this.hud.mostrarTitulo([{ texto: 'Entrar', accion: () => this.comenzar(false) }], this._mapa().titulo); return; }
    const D = DIRECTOS[this.ctx.directo];
    if (D) {
      if (this.guardado) botones.push({ texto: 'Continuar', accion: () => this.comenzar(false) });
      botones.push({ texto: this.guardado ? 'Empezar de nuevo' : D.boton, accion: async () => { const sigue = () => this.mostrarDificultad(() => this._empezar(D.partida())); if (D.heroe) { if (D.heroe !== this.personaje) await this.relevar(D.heroe, null); sigue(); } else this.mostrarElegir(sigue); } });
    } else {
      if (this.guardado) botones.push({ texto: 'Continuar', accion: () => this.comenzar(false) });
      botones.push({ texto: this.guardado ? 'Nueva partida' : 'Comenzar la travesía', accion: () => this.mostrarElegir(() => this.mostrarDificultad(() => this._empezar(null))) });
    }
    botones.push({ texto: 'Botones y habilidades', secundario: true, accion: () => this.mostrarControles() });
    botones.push({ texto: 'Calidad gráfica', secundario: true, accion: () => this.mostrarCalidad() });
    if (this.ctx.directo) botones.push({ texto: 'Ir al juego completo', secundario: true, accion: () => { location.href = location.pathname; } });
    else if (this.ctx.urlEditor) botones.push({ texto: 'Editor de mundos', secundario: true, accion: () => { location.href = this.ctx.urlEditor; } });
    this.hud.mostrarTitulo(botones, this.ctx.avisoNavegador || undefined);
  }

  // Partida nueva (null) o ya hecha; si es de otro mapa, hay que ir a él
  _empezar(p) {
    const lugar = p ? p.lugar : ORIGENES[this.personaje].lugar || 'reino'; // quien tiene pueblo, empieza en él
    if (p) { p.lleva = this.personaje; this.guardado = p; }
    if (lugar === this._lugar()) { this.comenzar(!p); return; }
    try { localStorage.setItem(claveGuardado(this.ctx.directo), serializarPartida(p || crearPartida(this.personaje), null, null)); sessionStorage.setItem('cronicas.llega', lugar); } catch (e) { /* sin almacenamiento */ }
    this.hud.velo(true); this.ctx.recargar();
  }
  _lugar() { return 'reino'; }

  comenzar(nueva) {
    this._mostrandoHeroe = false; this._claveQuieto = null; if (this.ctx.quieto) this.ctx.dibujar(true);
    // en móvil, el toque en «Comenzar» es el gesto que permite pasar a pantalla completa y horizontal
    if (this.tactil && this.tactil.activo && !enPantallaCompleta()) pantallaCompleta(true);
    this.audio.iniciar();
    this.audio.ui();
    this.hud.cerrarPanel();
    this.partida = nueva || !this.guardado ? crearPartida(this.personaje) : this.guardado;
    this.partida.lugar = this._lugar(); situarPrologo(this.partida);
    this.personaje = adoptar(this.partida, this.personaje);
    if (this.partida.prologo && !this.partida.prologo.paso && !this.partida.prologo.hechas.length && !this.partida.pos) nueva = true; // creada desde otro mapa
    this.j = crearEstadoJugador(this.partida, this.personaje);
    this._vestirHeroe();
    this.apagadas.sincronizar(this.partida); this.favores.sincronizar(this.partida);
    // partidas anteriores al mapa: lo ya descubierto se deduce de sus hogueras
    for (const h of this.mundo.hogueras) if (this.partida.hogueras.includes(h.id)) this._pisarRegion(this._zona(h.x, h.z));
    this._avisoEcos = false; this.tLento = 0; this.tEsquiva = 0;
    this.mundo.sincronizar(this.partida); this.cripta.sincronizar();
    for (const s of Object.keys(this.pilares)) if (!(s === 'final' ? this.partida.jefeDerrotado : this.partida.sellos[s])) { this.vfx.quitarPilar(this.pilares[s]); delete this.pilares[s]; }
    for (const s of SELLOS) if (this.partida.sellos[s] && !this.pilares[s]) this._crearPilar(s);
    const verCap = this.partida.verCap, cima = cimaAbierta(this.partida);
    if (sellosActivos(this.partida) >= 3) this.mundo.abrirUmbral(cima && verCap == null);
    this._quitarMaestros();
    this._desmontar();
    if (this.poni) { const q = this._inicioPoni(); this.poni.colocar(q.x, q.z); }
    this.ciclo.activo = true; this.ciclo.hora = this.partida.hora; this._nocheAntes = this.ciclo.esNoche;
    this._poblarEnemigos();
    // posición inicial
    let { x, z } = this._salida();
    const h = this.partida.ultimaHoguera && this.mundo.hogueras.find(q => q.id === this.partida.ultimaHoguera);
    if (!nueva && this.partida.pos) { x = this.partida.pos.x; z = this.partida.pos.z; }
    else if (h) { x = h.x + 3; z = h.z + 3; }
    // guardada bajo la cúpula antes de que hiciera falta la marca de un gremio: al pie de la cumbre
    if (!cima && this.mundo.portal && Math.hypot(x - this.mundo.portal.x, z + 195) < 68) { const q = this.mundo.hogueras.find(o => o.id === 'hoguera_cumbre') || this.mundo.spawn; x = q.x + 3; z = q.z + 3; }
    const yaw = (nueva || !this.partida.pos) && this.partida.prologo ? inicioPrologo(this.partida).yaw : Math.PI;
    this.jugador.colocar(x, z, yaw);
    this.pastoreo.sincronizar(this.partida, this.jugador.pos);
    this.jugador.setVisible(true);
    this.camAv.yaw = yaw; this.camAv.pitch = 0.28; this.camAv._inicializada = false;
    if (this.partida.jefeDerrotado) this._patch(ATM_ALBA); else if (this._huboAlba) this._patch(ATM_BASE);
    this._huboAlba = this.partida.jefeDerrotado;
    this.ciclo.ponerHora(this.partida.hora);
    this.estado = 'juego';
    this.fase = null;
    this.regionActual = null;
    this.hud.ocultarTitulo();
    this.hud.setJuegoVisible(true);
    this.hud.ecosListos(hayMejoraDisponible(this.partida));
    this._pasoVisto = undefined; this._capVisto = undefined; this._tCapitulo = nueva ? 0 : verCap != null ? 0.4 : 1.2; this._destinoGuia = null; this._escenaCap = !!nueva || verCap != null; if (this._lugar() === 'reino') this.partida.verCap = null;
    this._tAprende = 0; this._practica = null; this.tecnicas.olvidar(); this.prologo.sincronizar(); this.compas.quitarTodos(); this.compas.sincronizar();
    this.vecinos.reunir(null); this.gente.reunir(null); this._cargarGente(); this._poblarCiudad();
    this._saludo(nueva);
    // por el enlace directo se empieza ya abajo, mientras quede algo por hacer allí
    if (this.ctx.directo === 'cripta' && !this.partida.cripta.jefe) { const q = this.cripta.frente(4.5); this.jugador.colocar(q.x, q.z, 0); this.cripta.bajar(); }
    this.guardar();
    this._bloquearPuntero();
  }

  // Donde se empieza (o se despierta sin haber descansado aún): en el prólogo, donde arranca su historia
  _salida() { const p = this.partida; return p.prologo && this._lugar() === 'reino' ? inicioPrologo(p) : this.mundo.spawn; }

  _saludo(nueva) { if (!nueva || !this.partida.prologo) this.hud.aviso(nueva ? 'El Umbral se resquebraja…' : 'Retomas tu travesía…', 3); }

  _poblarEnemigos() {
    this.cotos.olvidar(); this.apagadas.cancelar(); this.favores.cancelar();
    this.enemigos.quitarTodos();
    this.fijado = null;
    for (const [tipo, x, z, modelo, campeon, hasta] of SPAWNS) if (!despejado(this.partida, x, z) && !(hasta && this.partida.sellos[hasta]) && (tipo !== 'dragon' || (this.enemigos.modelos.dragon && !this.partida.campeones.includes(campeon)))) this.enemigos.crear(tipo, x, z, { modelo, campeon: this.partida.campeones.includes(campeon) ? null : campeon });
    MANADAS.forEach(([x, z], i) => this._crearManada(x, z, i + 1));
    if (this.ciclo.esNoche) this._poblarNoche();
    this.jefe = null; this._trasJefe = null; this.mundo.duelo = null; this.mundo.callar();
    for (const s of jefesPendientes(this.partida)) this._crearJefeSello(s);
    if (sellosActivos(this.partida) >= 3 && !this.partida.jefeDerrotado) this._crearJefe();
  }

  _crearManada(x, z, manada, noche) {
    if (despejado(this.partida, x, z)) return;
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, e = this.enemigos.crear('lobo', x + Math.cos(a) * 2.4, z + Math.sin(a) * 2.4, { manada }); e.home.set(x, 0, z); e.deNoche = !!noche; }
  }

  // Criaturas que solo salen de noche; no aparecen delante de tus narices
  _poblarNoche() {
    const p = this.jugador.pos, lejos = (x, z) => this.estado !== 'juego' || Math.hypot(x - p.x, z - p.z) > 45;
    MANADAS_NOCHE.forEach(([x, z], i) => { if (lejos(x, z)) this._crearManada(x, z, 10 + i, true); });
    for (const [t, x, z] of NOCHE) if (lejos(x, z) && !despejado(this.partida, x, z)) this.enemigos.crear(t, x, z, {}).deNoche = true;
  }

  // Avance de la hora; al anochecer y al alba cambia el reino
  _actualizarHora(dt) {
    const c = this.ciclo; c.activo = this.fase !== 'jefe2';
    c.actualizar(dt); this.partida.hora = Math.round(c.hora * 100) / 100;
    if (c.esNoche === this._nocheAntes || this.fase) return;
    this._nocheAntes = c.esNoche; this._campanas(c.esNoche ? 3 : 2);
    if (c.esNoche) { this._poblarNoche(); this.hud.aviso('Cae la noche: salen más criaturas y sus ecos valen más', 3.5); if (this.audio.aullido) this.audio.aullido(); }
    else {
      const p = this.jugador.pos;
      this.enemigos.retirar(e => e.deNoche && (e.muerto || e.estado === 'patrulla' || Math.hypot(e.pos.x - p.x, e.pos.z - p.z) > 45));
      this.hud.aviso('Amanece', 2.5);
    }
  }

  _crearJefe() {
    const a = this.mundo.arena;
    const e = this.enemigos.crear('guardian', a.x, a.z - 8);
    this.enemigos.ayuda = ayudas(this.partida);
    e.arena = a; e.estado = 'dormido'; e.yaw = 0; e.modelo.rotation.y = 0;
    this.jefe = e;
    this.fase = null;
  }

  confirmarSalir() {
    if (this.estado === 'titulo' || this.estado === 'cargando') return;
    this._soltarPuntero();
    const prev = this.estado;
    this.estado = 'pausa';
    this.hud.panel('¿Volver al título?', '<p>La partida se guarda automáticamente en este navegador. Podrás continuar desde el título.</p>', [
      { texto: 'Guardar y salir', accion: () => { this.guardar(); this.salir(); } },
      { texto: 'Seguir jugando', secundario: true, accion: () => { this.hud.cerrarPanel(); this.estado = prev === 'pausa' ? 'juego' : prev; this._bloquearPuntero(); } }
    ]);
  }

  salir() {
    if (!this.activo) return;
    this.activo = false;
    try { if (this.partida && this.estado !== 'titulo') this.guardar(); } catch (e) { /* noop */ }
    this._soltarPuntero();
    for (const [obj, ev, fn, opt] of this._listeners) obj.removeEventListener(ev, fn, opt);
    this._listeners.length = 0;
    for (const l of this.lanzas) this._quitarLanza(l);
    this.lanzas.length = 0; if (this.tecnicas) this.tecnicas.limpiar();
    if (this.cripta) this.cripta.destruir();
    if (this.enemigos) this.enemigos.destruir();
    if (this.nav) this.nav.destruir();
    this._quitarMaestros(); this._maestrosFinal = null;
    liberarModelos();
    if (this.favores) this.favores.destruir();
    if (this.gente) this.gente.destruir();
    if (this.vecinos) this.vecinos.destruir();
    if (this.prologo) this.prologo.destruir();
    if (this.compas) this.compas.quitarTodos(); if (this.aliados) this.aliados.quitar();
    if (this.guia) this.guia.destruir();
    if (this.pastoreo) this.pastoreo.destruir();
    if (this.poni) this.poni.destruir();
    if (this.apagadas) this.apagadas.destruir();
    if (this.mundo) this.mundo.destruir();
    if (this.jugador) this.jugador.destruir();
    if (this.vfx) this.vfx.destruir();
    if (this._geoLanza) { this._geoLanza.dispose(); this._matLanza.dispose(); }
    if (this.audio) this.audio.detener();
    if (this.hud) this.hud.destruir();
    if (this.tactil) this.tactil.destruir();
    this._ocultarEtiquetas(false);
    if (this.escena.gAreas && this._areasPrev != null) this.escena.gAreas.visible = this._areasPrev;
    document.body.classList.remove('en-aventura', 'av-en-cine');
    this.camara.fov = this.prevCam.fov; this.camara.updateProjectionMatrix();
    if (this.prevEsc && this.ctx.abrir && this.prevEsc !== this.ctx.getEsc()) {
      try { this.ctx.abrir(this.prevEsc, false); } catch (e) { console.warn('[Aventura] no se pudo reabrir el escenario anterior', e); }
    }
    this.camara.position.copy(this.prevCam.pos);
    if (this.ctx.orbita) { if (this.prevCam.target) this.ctx.orbita.target.copy(this.prevCam.target); this.ctx.orbita.enabled = true; this.ctx.orbita.update(); }
    this.ctx.redimensionar && this.ctx.redimensionar();
    this.ctx.alSalir && this.ctx.alSalir();
  }

  _ocultarEtiquetas(ocultar) {
    if (ocultar) {
      this._etiquetas = [];
      this.scene.traverse(o => { if (o.userData && o.userData.etiqueta && o.visible) { o.visible = false; this._etiquetas.push(o); } });
      // marcadores de ayuda del editor (bandera y aro del punto de inicio)
      for (const el of (this.esc && this.esc.elementos) || []) {
        const g = el.tipo === 'inicio' && this.escena.objetos && this.escena.objetos.get(el.id);
        if (g && g.visible) { g.visible = false; this._etiquetas.push(g); }
      }
    } else {
      for (const o of this._etiquetas) o.visible = true;
      this._etiquetas = [];
    }
  }

  _patch(p) {
    const q = JSON.parse(JSON.stringify(p));
    // la lluvia y los rayos de AllWeatherJS, solo en calidad Media o Alta
    if (q.atmosphere && q.atmosphere.realisticWeather && this.nivelCalidad === 'baja') q.atmosphere.realisticWeather = false;
    try { if (window.WorldAPI) window.WorldAPI.patch(q); } catch (e) { console.warn('[Aventura] patch', e); }
    if (this.nivelCalidad) aplicarCalidad(this.escena, this.nivelCalidad); // el parche no debe deshacer la calidad elegida
  }

  guardar() {
    if (!this.partida || !this.j) return;
    try { localStorage.setItem(claveGuardado(this.ctx.directo), serializarPartida(this.partida, this.j, this.cripta.dentro ? this.cripta.posGuardado() : this.jugador.pos)); } catch (e) { /* sin almacenamiento */ }
    this.tGuardado = 0;
  }

  alternarSilencio() {
    this.silencio = !this.silencio;
    this.audio.setSilencio(this.silencio);
    this.hud.silencio(this.silencio);
  }

  // Qué hace cada botón y cada habilidad (ayuda.js). desdePausa: al cerrar, vuelve al menú de pausa
  mostrarControles(desdePausa) {
    const titulo = this.estado === 'titulo', volver = titulo ? () => this.hud.cerrarPanel() : desdePausa ? () => this.pausa() : () => this.reanudar();
    if (!titulo && this.estado !== 'juego' && this.estado !== 'pausa') return;
    this._soltarPuntero(); if (!titulo) this.estado = 'pausa';
    const t = !!(this.tactil && this.tactil.activo), p = titulo ? this.guardado : this.partida;
    const nota = t && !pantallaCompletaDisponible() ? 'En iPhone, para jugar a pantalla completa: Compartir → «Añadir a pantalla de inicio» y abre el juego desde ese icono.' : '';
    const html = htmlAyuda({ j: titulo ? crearEstadoJugador(p, this.personaje) : this.j, tactil: t, n: p ? aprendidas(p) : 3, como: COMO_SE_APRENDE });
    this.hud.panel('Qué hace cada botón', html + (nota ? `<p class="av-datos">${nota}</p>` : ''), [{ texto: titulo || desdePausa ? 'Volver' : 'Seguir jugando', accion: volver }], 'av-p-ayuda'); this.hud.$.caja.scrollTop = 0;
  }

  // Menú de calidad gráfica: Automática / Baja / Media / Alta. Lo que no exige recrear el mundo se aplica al momento.
  mostrarCalidad() {
    const enTitulo = this.estado === 'titulo';
    const volver = enTitulo ? () => this.hud.cerrarPanel() : () => this.pausa();
    this._soltarPuntero();
    if (this.estado === 'juego') this.estado = 'pausa';
    const pref = leerPreferencia();
    const tactil = !!(this.tactil && this.tactil.activo);
    const filas = OPCIONES.map(op => {
      const n = op === 'auto' ? null : NIVELES[op];
      const titulo = op === 'auto' ? `Automática <small>(${NIVELES[resolverCalidad('auto', tactil)].nombre})</small>` : n.nombre;
      const desc = op === 'auto' ? (calidadMedida() ? 'La que recomendó la prueba de rendimiento en este dispositivo.' : 'Baja en móviles y tabletas, Media en ordenadores. Haz la prueba de rendimiento para afinarla.') : n.desc;
      return `<li data-op="${op}"${op === pref ? ' class="av-sel"' : ''}><b>${op === pref ? '✓ ' : ''}${titulo}</b><br><span>${desc}</span></li>`;
    }).join('');
    // Los datos y el botón de FPS van arriba: en un móvil en horizontal el final del panel queda fuera de la vista
    const html = `<p class="av-datos">Ahora: <b>${NIVELES[this.nivelCalidad].nombre}</b>${leerLigero() ? ' (texturas ligeras)' : ''}${this.ctx.ajuste ? ` (${this.ctx.ajuste})` : ''}${this.fpsMedio ? ` · ${this.fpsMedio} FPS` : ''}` +
      `<button class="av-mini av-b-fps">${this.fpsVisible ? 'Ocultar FPS' : 'Mostrar FPS'}</button><br><small>${textoCarga(this.ctx.tiempos)}</small></p>` +
      `<ul class="av-calidad">${filas}</ul><p class="av-datos">Toca una opción para aplicarla. Pasar a Baja o salir de ella reinicia el juego (la partida se guarda).<br><button class="av-mini av-b-prueba">Hacer la prueba de rendimiento</button></p>`;
    const elegir = op => {
      guardarPreferencia(op); olvidarPerdidas();
      const nuevo = resolverCalidad(op, tactil);
      if (requiereRecarga(this.nivelCalidad, nuevo) && this.ctx.recargar) {
        if (!enTitulo) this.guardar();
        this.hud.panel('Calidad gráfica', `<p style="text-align:center">Aplicando calidad ${NIVELES[nuevo].nombre}… el juego se reinicia.</p>`, []);
        setTimeout(() => this.ctx.recargar(), 400);
        return;
      }
      this.nivelCalidad = nuevo;
      aplicarCalidad(this.escena, nuevo);
      this.mostrarCalidad();
    };
    this.hud.panel('Calidad gráfica', html, [{ texto: 'Volver', accion: volver }]);
    this.hud.$.caja.querySelector('.av-b-prueba').addEventListener('click', ev => { ev.stopPropagation(); if (!enTitulo) this.guardar(); location.href = new URL('../../../rendimiento.html', import.meta.url).href; });
    this.hud.$.caja.querySelector('.av-b-fps').addEventListener('click', ev => { ev.stopPropagation(); this._verFps(!this.fpsVisible); guardarVerFps(this.fpsVisible); this.mostrarCalidad(); });
    for (const li of this.hud.$.caja.querySelectorAll('.av-calidad li')) li.addEventListener('click', ev => { ev.stopPropagation(); elegir(li.dataset.op); });
  }

  // Lo que podrá llegar a vestir, para el menú de elegir
  _leyenda(k) { const id = leyendaDe(k), c = CONJUNTOS[id]; return `<p class="av-leyenda"><img src="${fotoConjunto(id)}" alt=""><span>Empieza con lo puesto. En su gremio podrá ganarse armaduras como <b>${c.nombre}</b> <i class="av-grado" style="--g:${COLOR_GRADO[c.grado]}">${c.grado}</i></span></p>`; }

  // Ficha de un héroe para los menús. n: cuántas habilidades ha aprendido (sin ella, todas); arma: la que lleva
  _ficha(k, arma, n = 3, antes = '') {
    const P = PERSONAJES[k], l = habilidadesDe(arma).map((h, i) => (i < n ? `<li><i style="--c:${h.color}">${h.icono}</i><span><b>${h.nombre}</b> ${h.texto}</span></li>` : `<li class="av-cerrada"><i style="--c:#777">🔒</i><span>${COMO_SE_APRENDE[i]}</span></li>`)).join('');
    return `<div class="av-ficha"><b>${P.nombre}</b>${antes}<p>${P.desc}</p><p class="av-estilo">${ESTILOS[k].texto}</p><ul class="av-hab-lista">${l}</ul>`;
  }

  // Cambia el héroe que se maneja (el modelo que no esté cargado se descarga). Devuelve si se ha podido
  async relevar(k, p = this.partida || this.guardado) {
    if (k === this.personaje) return true;
    if (this._cambiandoPersonaje) return false;
    this._cambiandoPersonaje = true;
    const clave = modeloDe(p, k), [datos, arma] = await Promise.all([cargarModelo(clave).catch(() => null), this._traerArma(p, k, true)]);
    this._cambiandoPersonaje = false;
    if (!this.activo) return false;
    if (!datos) { this.hud.aviso('No se pudo cargar el personaje', 3); return false; }
    this.personaje = k; guardarPersonaje(k); this._vestido = clave; this.jugador.ponerArma(null); this.jugador.cambiarModelo(datos); this._empunar(arma);
    if (this.partida && p === this.partida) { p.lleva = k; if (this.j) { recalcularJugador(this.j, p, k); this.j.recargas = [0, 0, 0]; } this._practica = null; this.compas.sincronizar(); this.guardar(); }
    return true;
  }

  // Partida nueva: de quién es la historia. El héroe se muestra delante de la cámara; alElegir sigue con la dificultad
  mostrarElegir(alElegir) {
    this._verHeroe(true);
    const k = this.personaje, O = ORIGENES[k], libre = !!this.ctx.directo;
    const filas = Object.keys(PERSONAJES).map(q => `<li data-op="${q}"${q === k ? ' class="av-sel"' : ''}><b>${NOMBRE[q]}</b></li>`).join('');
    const html = `<ul class="av-calidad av-heroes av-cuatro">${filas}</ul>${this._ficha(k, armaDe(null, k), libre ? 3 : 1, libre ? '' : `<p class="av-historia">«${O.titulo}» · ${O.resumen}</p>`)}${libre ? '' : this._leyenda(k)}</div>${libre ? '' : '<p class="av-datos">Cada historia empieza en un sitio. A los demás los conocerás por el camino.</p>'}`;
    this.hud.panel(libre ? '¿Con quién?' : '¿De quién es esta historia?', html, [
      { texto: `Empezar con ${NOMBRE[k]}`, accion: () => { this._verHeroe(false); this.hud.cerrarPanel(); alElegir(); } },
      { texto: 'Volver', secundario: true, accion: () => { this._verHeroe(false); this.hud.cerrarPanel(); } }
    ], 'av-vitrina');
    for (const li of this.hud.$.caja.querySelectorAll('.av-calidad li')) li.addEventListener('click', async ev => {
      ev.stopPropagation(); if (li.dataset.op === this.personaje || this._cambiandoPersonaje) return; this.audio.ui();
      this.hud.$.caja.querySelector('.av-ficha').style.opacity = 0.4;
      if (await this.relevar(li.dataset.op, null)) this._verHeroe(true);
      if (this.estado === 'titulo') this.mostrarElegir(alElegir);
    });
  }

  // Personajes, en la pausa: los que se han unido y se pueden llevar, y dónde aparecerán los demás
  mostrarPersonajes(volver = () => this.pausa()) {
    this._soltarPuntero(); this.estado = 'pausa';
    const p = this.partida, k = this.personaje, van = unidos(p), G = CLASES[claseDe(k)];
    const filas = Object.keys(PERSONAJES).map(q => (van.includes(q) ? `<li data-op="${q}"${q === k ? ' class="av-sel"' : ''}><b>${NOMBRE[q]}</b></li>` : `<li class="av-falta" data-falta><b>🔒 ¿?</b><span>${pistaDe(p, q)}</span></li>`)).join('');
    const pie = `<p class="av-estilo">${G.nombre}${this._gradoTexto()}${domina(p, k) ? ' · domina sus habilidades (+20 % de daño)' : ''}</p>`;
    this.hud.panel('Personaje', `<ul class="av-calidad av-heroes av-cuatro">${filas}</ul>${this._ficha(k, armaDe(p, k), aprendidas(p))}${pie}</div><p class="av-datos">${van.length > 1 ? 'Al cambiar conservas mejoras, ecos y reliquias. Los demás esperan en la plaza de la Ciudadela.' : 'A los otros tres los conocerás por el camino.'}</p>`, [{ texto: 'Volver', accion: volver }]);
    for (const li of this.hud.$.caja.querySelectorAll('.av-calidad li[data-op]')) li.addEventListener('click', async ev => {
      ev.stopPropagation(); if (li.dataset.op === this.personaje || this._cambiandoPersonaje) return;
      if (this.fase || this._tPelea > 0 || this.jugador.montado) { this.audio.error(); this.hud.aviso(this.jugador.montado ? 'Baja antes del poni' : 'En plena pelea no', 1.6); return; }
      this.audio.ui(); this.hud.$.caja.querySelector('.av-ficha').style.opacity = 0.4;
      await this.relevar(li.dataset.op); if (this.estado === 'pausa') this.mostrarPersonajes(volver);
    });
  }
  // Los cuatro, en el diario
  _textoCompanas() {
    const p = this.partida; if (p.libre) return '';
    const l = Object.keys(PERSONAJES).filter(k => k !== p.heroe), van = unidos(p), n = aprendidas(p);
    return `<section><h4>Las cuatro esquirlas</h4><ul>${l.map(k => `<li${van.includes(k) ? '' : ' class="av-falta"'}>${van.includes(k) ? `${PERSONAJES[k].nombre}: se ha unido a ti` : `Alguien lleva otra esquirla. ${pistaDe(p, k)}`}</li>`).join('')}<li${p.juntos ? '' : ' class="av-falta"'}>${p.juntos ? 'Los cuatro, juntos en la hoguera del Ermitaño' : 'El Ermitaño querrá veros cuando estéis los cuatro'}</li><li${n >= 3 ? '' : ' class="av-falta"'}>${n >= 3 ? 'Todas las habilidades, despiertas' : `Siguiente habilidad: ${COMO_SE_APRENDE[n].charAt(0).toLowerCase() + COMO_SE_APRENDE[n].slice(1)}`}</li></ul></section>`;
  }

  _gradoTexto() { const p = this.partida || this.guardado, g = p && gradoDe(p, claseDe(this.personaje)); return g ? ` · grado ${g}` : ''; }

  // Muestra (o esconde) al héroe en el título, frente a la cámara del panorama.
  _verHeroe(v) {
    this._mostrandoHeroe = v;
    this.hud.$.titulo.classList.toggle('av-fuera', v);
    if (v) this.jugador.colocar(this.mundo.spawn.x, this.mundo.spawn.z, 0); // de cara a la cámara, con el bastión detrás
    this.jugador.setVisible(v);
  }

  pausa() {
    if (this.estado !== 'juego' && this.estado !== 'pausa') return;
    this.estado = 'pausa';
    this._soltarPuntero();
    const n = sellosActivos(this.partida), grado = gradoDe(this.partida, claseDe(this.personaje));
    this.hud.panel('Pausa', `<p style="text-align:center">Sellos reactivados: <b>${n}/3</b> · Reliquias: <b>${this.partida.reliquias.length}/${Object.keys(RELIQUIAS).length}</b> · Campeones: <b>${this.partida.campeones.length}/${Object.keys(CAMPEONES).length}</b> · Ecos: <b>${this.partida.ecos}</b></p>`, [
      { texto: 'Continuar', accion: () => this.reanudar() },
      { texto: 'Diario', secundario: true, accion: () => this.mostrarDiario(() => this.pausa()) },
      { texto: 'Mapa', secundario: true, accion: () => this.mostrarMapa(() => this.pausa()) },
      { texto: 'Personaje', secundario: true, accion: () => this.mostrarPersonajes() },
      ...(grado ? [{ texto: `Armadura · grado ${grado}`, secundario: true, accion: () => panelArmeria(this, () => this.pausa()) }] : []),
      ...(resumenArsenal(this.partida).tiene || Object.values(this.partida.arsenal.trofeos).some(Boolean) ? [{ texto: 'Armas y trofeos', secundario: true, accion: () => panelArmas(this, () => this.pausa()) }] : []),
      { texto: 'Dificultad: ' + DIFICULTADES[this.dificultad].nombre, secundario: true, accion: () => this.mostrarDificultad() },
      { texto: 'Botones y habilidades', secundario: true, accion: () => this.mostrarControles(true) },
      { texto: 'Calidad gráfica', secundario: true, accion: () => this.mostrarCalidad() },
      { texto: this.audio.conMusica ? 'Música: sí' : 'Música: no', secundario: true, accion: () => { this.audio.alternarMusica(); this.pausa(); } },
      { texto: this.audio.conVoces ? 'Voces: sí' : 'Voces: no', secundario: true, accion: () => { this.audio.alternarVoces(); this.pausa(); } },
      { texto: 'Volver al título', secundario: true, accion: () => { this.guardar(); this.cripta.dejar(); this.hud.cerrarPanel(); this.guardado = this._leerGuardado(); this.estado = 'titulo'; this.jugador.setVisible(false); this.hud.jefe(null); this.menuTitulo(); } },
      { texto: 'Guardar y volver al título', secundario: true, accion: () => { this.guardar(); this.salir(); } }
    ]);
  }

  // Dificultad. Con alElegir (partida nueva), elegir una empieza; sin él (pausa), se cambia al momento.
  mostrarDificultad(alElegir) {
    const volver = alElegir ? () => this.hud.cerrarPanel() : () => this.pausa();
    const filas = Object.entries(DIFICULTADES).map(([k, d]) => `<li data-op="${k}"${k === this.dificultad ? ' class="av-sel"' : ''}><b>${k === this.dificultad && !alElegir ? '✓ ' : ''}${d.nombre}</b><br><span>${d.desc}</span></li>`).join('');
    const nota = alElegir ? `${this.guardado ? 'La partida nueva sustituye a la guardada. ' : ''}Puedes cambiarla cuando quieras desde la pausa.` : 'El cambio es inmediato.';
    this.hud.panel(alElegir ? '¿Cómo quieres vivirla?' : 'Dificultad', `<ul class="av-calidad">${filas}</ul><p class="av-datos">${nota}</p>`, [{ texto: 'Volver', secundario: !!alElegir, accion: volver }]);
    for (const li of this.hud.$.caja.querySelectorAll('.av-calidad li')) li.addEventListener('click', ev => {
      ev.stopPropagation(); this.dificultad = li.dataset.op; guardarDificultad(this.dificultad); this.audio.ui();
      this.enemigos.ponerMultVida(DIFICULTADES[this.dificultad].vida);
      if (alElegir) alElegir(); else this.mostrarDificultad();
    });
  }

  // Mapa del reino. volver: qué hacer al cerrarlo. hoguera: si se abre descansando en ella, tocar otra hoguera viaja allí.
  mostrarMapa(volver, hoguera) {
    if (this.cripta.dentro) { this.cripta.plano(volver); return; }
    this.estado = 'pausa';
    this._soltarPuntero();
    if (!this.mapa) this.mapa = new MapaReino(this.E, this.esc, REGIONES);
    const p = this.partida, ju = this.jugador, yo = { x: ju.pos.x, z: ju.pos.z, yaw: ju.yaw };
    const campeones = SPAWNS.filter(s => s[4]).map(s => ({ id: s[4], nombre: CAMPEONES[s[4]].nombre, x: s[1], z: s[2] }));
    const otros = Object.entries(VECINOS).map(([id, v]) => ({ id, tipo: 'vecino', icono: v.icono, x: v.x, z: v.z, nombre: v.nombre, hecho: p.encargos[encargoDe(p, id)].estado === 'cobrado' }));
    for (const h of this.gente.lista) if (h.comercio) otros.push({ id: h.id, tipo: 'saco', icono: h.comercio === 'puesto' ? '🏺' : '⚒️', x: h.x, z: h.z, nombre: h.nombre, hecho: false });
    for (const m of this.favores.marcas()) if (!m.oculto) otros.push({ id: m.id, tipo: 'saco', icono: m.icono, x: m.x, z: m.z, nombre: m.nombre, hecho: false });
    for (const q of sacosPendientes(p)) otros.push({ id: 'saco-' + q.i, tipo: 'saco', icono: '🌾', x: q.x, z: q.z, nombre: 'Saco de grano', hecho: false });
    for (const o of this.pastoreo.perdidas) otros.push({ id: 'oveja-' + o.i, tipo: 'saco', icono: '🐑', x: o.x, z: o.z, nombre: 'Oveja perdida', hecho: false });
    if (this.poni && !ju.montado) otros.push({ id: 'poni', tipo: 'saco', icono: '🐴', x: this.poni.pos.x, z: this.poni.pos.z, nombre: 'Poni', hecho: false });
    const cr = this.cripta.marca(); if (cr) otros.push({ ...cr, tipo: 'saco' });
    const pg = puertaAbierta(p) && this.mundo.poi('puerta_gremios'); if (pg) otros.push({ id: 'puerta', tipo: 'saco', icono: '⛩', x: pg.x, z: pg.z, nombre: 'Puerta de piedra, al Valle de los Gremios', hecho: false });
    for (const q of MAPAS.reino.puertas) { const s = q.abierta && q.abierta(p) && this.mundo.poi(q.poi); if (s) otros.push({ id: 'p-' + q.a, tipo: 'saco', icono: '⛩', x: s.x, z: s.z, nombre: q.nombre, hecho: false }); }
    const dg = this._destino();
    if (dg) otros.push({ id: 'destino', tipo: 'destino', icono: dg.icono, x: dg.x, z: dg.z, nombre: objetivo(p, this.fase).texto, hecho: false });
    // donde está el destino no se dibuja nada más debajo
    const marcadores = marcadoresMapa(p, this.mundo, campeones, regionEn, otros).filter(m => !dg || m.id === 'destino' || Math.hypot(m.x - dg.x, m.z - dg.z) > 3);
    const ayuda = hoguera ? 'Toca una hoguera 🕯️ para viajar.' : 'Toca el mapa para poner una marca 📍 en la brújula; tócala para quitarla.';
    const fila = (ico, txt, tipo) => { const l = marcadores.filter(m => m.tipo === tipo); return l.length ? `<li><span>${ico}</span> ${txt} <b>${l.filter(m => m.hecho).length}/${l.length}</b></li>` : ''; };
    this.hud.panel('Mapa del reino', `<div class="av-m"><div class="av-m-caja"></div><div class="av-m-lado"><p class="av-m-info">${ayuda}</p>
      <ul>${fila('🔥', 'Sellos', 'sello')}${fila('☠', 'Campeones vistos', 'campeon')}${fila('🎩', 'Encargos', 'vecino')}${fila('◈', 'Cofres vistos', 'cofre')}<li><span>🕯️</span> Hogueras <b>${p.hogueras.filter(id => !id.startsWith('puesto_')).length}/${this.partida.doce ? TOTAL_HOGUERAS : this.mundo.hogueras.filter(h => !h.id.startsWith('puesto_')).length}</b></li></ul></div></div>`, [
      { texto: 'Cerrar', accion: volver },
      { texto: this.mapa.cerca ? 'Alejar' : 'Acercar', secundario: true, accion: () => { boton.textContent = this.mapa.acercar(caja, yo) ? 'Alejar' : 'Acercar'; } }
    ], 'av-p-mapa');
    const raiz = this.hud.$.caja, caja = raiz.querySelector('.av-m-caja'), info = raiz.querySelector('.av-m-info'), boton = raiz.querySelectorAll('.av-acciones button')[1];
    raiz.querySelector('.av-m-lado').appendChild(raiz.querySelector('.av-acciones'));
    const marcar = q => { p.marca = q; this.audio.ui(); this.guardar(); pintar(); };
    const pintar = () => this.mapa.montar(caja, {
      partida: p, marcadores, jugador: yo,
      alTocar: (x, z) => { if (!hoguera) marcar(p.marca && Math.hypot(p.marca.x - x, p.marca.z - z) < 14 ? null : { x: Math.round(x), z: Math.round(z) }); },
      alMarcador: m => {
        const destino = hoguera && m.tipo === 'hoguera' && m.id !== hoguera.id && this.mundo.hogueras.find(h => h.id === m.id);
        if (destino) { this._viajar(destino); return; }
        if (m.tipo === 'apagada') this.apagadas.elegir(m.id);
        info.textContent = m.nombre + (m.hecho ? { sello: ': reactivado', campeon: ': derrotado', cofre: ': abierto', jefe: ': sellado', vecino: ': encargo cumplido' }[m.tipo] || '' : hoguera && m.tipo === 'hoguera' ? ': estás aquí' : '');
        if (!hoguera && !m.hecho) marcar({ x: Math.round(m.x), z: Math.round(m.z) });
      }
    });
    pintar();
  }

  // Diario: los capítulos, los pasos dados y el de ahora
  mostrarDiario(volver) {
    this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    const p = this.partida, clase = { hecho: '', actual: ' class="av-actual"', oculto: ' class="av-ocultado"' };
    const caps = diario(p).map(c => `<section${clase[c.estado]}><h4>${c.prologo ? c.num : 'Capítulo ' + c.num} · ${c.nombre}${c.saltado ? ' · ☠ sin entrenar' : c.estado === 'hecho' ? ' ✓' : ''}</h4>${c.intro ? `<p>${c.intro}</p>` : ''}<ul>${c.pasos.map(x => `<li${x.actual ? ' class="av-ahora"' : x.hecho ? '' : ' class="av-falta"'}>${x.texto}</li>`).join('')}</ul></section>`).join('');
    const doce = diarioDoce(p), pie = doce.length ? `<section${estadoDoce(p) === 'hecho' ? '' : ' class="av-actual"'}><h4>Epílogo · Las doce hogueras${estadoDoce(p) === 'hecho' ? ' ✓' : ''}</h4><p>Seis hogueras se apagaron con sus Guardianes. Cada una pide algo antes de volver a arder.</p><ul>${doce.map(x => `<li${x.hecho ? '' : ' class="av-falta"'}>${x.texto}</li>`).join('')}</ul></section>` : '';
    const atras = saltado(p), aparte = encargosAparte(p), extra = opcionales(p, Object.keys(CAMPEONES).length);
    this.hud.panel('Diario', `<div class="av-d">${caps}${pie}${this._textoCompanas()}<section><h4>Por tu cuenta</h4><ul>${textoEncargos(p, aparte).split('\n').filter(Boolean).map(t => `<li class="av-falta">${t}</li>`).join('')}${extra.map(o => `<li${o.hecho ? '' : ' class="av-falta"'}>${o.icono} ${o.texto}</li>`).join('')}</ul></section></div>`, [
      { texto: 'Cerrar', accion: volver },
      { texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(volver) },
      ...(atras ? [{ texto: `Volver a entrenar (grado ${atras.grado})`, secundario: true, accion: () => { decidir(p, atras.grado, 'va'); this._escenaCap = false; this.guardar(); volver(); } }] : [])
    ], 'av-p-diario');
    const a = this.hud.$.caja.querySelector('.av-actual'); if (a) a.scrollIntoView({ block: 'nearest' });
  }

  // Sitio al que lleva el paso actual de la historia: { x, z, icono }, o null si no hay uno concreto
  _destino() {
    const p = this.partida, a = pasoActual(p), J = this.jugador.pos;
    if (this.fase) return null;
    const fv = this.favores.destino(J); if (fv) return fv; // lo que se está haciendo ahora mismo va por delante
    const con0 = id => { const v = this.vecinos.lista.find(q => q.id === id); return { x: v.x, z: v.z, icono: VECINOS[id].icono }; }; // donde esté ahora
    if (!a) return ['pedir', 'volver'].includes(estadoDoce(p)) ? con0('ermitano') : this.apagadas.destino(J);
    const { tipo, id } = a.paso.destino, M = this.mundo;
    if (tipo === 'prologo') return this.prologo.destino(J);
    const cercano = l => l.reduce((m, q) => { const d = Math.hypot(q.x - J.x, q.z - J.z); return !m || d < m.d ? { d, x: q.x, z: q.z } : m; }, null);
    const con = (q, icono) => (q ? { x: q.x, z: q.z, icono } : null);
    if (tipo === 'vecino') return con0(id);
    if (tipo === 'cripta') return con(this.cripta.marca(), '⚰️');
    if (tipo === 'puerta') return con(M.poi('puerta_' + id), '⛩');
    if (tipo === 'forja') return con(cercano(M.hogueras.filter(h => p.hogueras.includes(h.id))) || M.hogueras.find(h => h.id === 'hoguera_aldea'), '🔥');
    if (tipo === 'encargo') {
      if (id === 'curro') return con(cercano(sacosPendientes(p)), '🌾');
      if (id === 'rosario') { const l = this.enemigos.masCercano(J, 600, e => e.tipo === 'lobo'); return l ? con(l.pos, '🐺') : con(cercano(M.hogueras), '🕯️'); }
      if (id === 'ovejas') { const l = this.pastoreo.perdidas, sueltas = l.filter(o => !o.sigue); return sueltas.length ? con(cercano(sueltas), '🐑') : l.length ? con(CORRAL, '🏠') : null; }
      return { x: 178, z: 188, icono: '🐉' };
    }
    if (tipo === 'guardian') { const e = this.enemigos.lista.find(q => q.sello === id && !q.muerto); return e && !this.mundo.duelo ? con(e.pos, '⚔') : null; }
    if (tipo === 'sello') {
      if (id === 'bosque') return con(regionEn(J.x, J.z)?.id === 'bosque' ? cercano(M.nodosTotem.slice(0, 3)) : M.altarSellos.bosque, '🌿');
      if (id === 'cascada') return p.resonancia.activo ? null : con(M.pedestal.position, '💧');
      return con(cercano(M.braseros.filter((b, i) => !p.braseros.encendidos[i])), '🔥');
    }
    return con(J.z < M.arco.z - 1 && Math.abs(J.x) < 60 ? M.portal : M.arco, '✦'); // cumbre y jefe: primero el Arco, luego el Portal
  }

  // La historia al día: capítulo nuevo, paso nuevo y pruebas que despiertan
  _actualizarGuia(dt) {
    const p = this.partida, a = pasoActual(p);
    if (this.estado === 'juego') {
      const abiertos = this.mundo.sincronizarVelos(p);
      if (abiertos.length) { this._despertarPrueba(abiertos[0]); return; }
      const cap = a ? a.n : CAPITULOS.length, paso = a ? a.n + '-' + a.cap.pasos.indexOf(a.paso) : 'fin' + estadoDoce(p) + apagadas(p).length;
      if (paso !== this._pasoVisto) { if (this._pasoVisto !== undefined) { this.hud.destelloObjetivo(); if (cap === this._capVisto) this.audio.ui(); } this._pasoVisto = paso; this._tDestino = 0; }
      if (cap !== this._capVisto && !this.fase && (this._tCapitulo -= dt) <= 0 && !(this._escenaCap && this._tPelea > 0)) {
        const titulo = () => { if (!a) return; this.hud.region(rotulo(a.cap), a.cap.nombre); this.hud.destelloObjetivo(); this.audio.cristal(0); };
        this._capVisto = cap; this._tCapitulo = 4.6; // deja leer antes el aviso del Sello
        if (cimaAbierta(p)) this.mundo.abrirUmbral(true, 1.8); // que se vea caer
        this.mundo.sincronizarPuerta(p, this._escenaCap ? 6.6 : 0); // en el segundo plano de su escena
        // al llegar a un capítulo, su escena; al retomar una partida, solo el título
        if (a && this._escenaCap) { this._tDecidir = 1.2; this._escena(cap < 0 ? escenaPrologo(p) : escenaDe(cap, claseDe(this.personaje)), titulo); return; }
        this._escenaCap = true; titulo();
      }
    }
    if (this.estado === 'juego' && cap0(a) === this._capVisto && !(this._tPelea > 0) && (this._tDecidir = (this._tDecidir ?? 3) - dt) <= 0 && hayQueDecidir(p)) { this._preguntarEntreno(hayQueDecidir(p)); return; }
    if ((this._tDestino = (this._tDestino || 0) - dt) <= 0) {
      this._tDestino = 0.25; const d = this._destino();
      this._destinoGuia = d && Object.assign(d, { y: this.E.alturaEn(this.esc, d.x, d.z) });
    }
    this.guia.actualizar(dt, this.estado === 'cine' ? null : this._destinoGuia, this.jugador.pos);
  }

  // Empieza un capítulo de entrenamiento: volver al valle a por el grado que toca, o seguir con lo puesto
  _preguntarEntreno(g) {
    const p = this.partida, cap = pasoActual(p).cap, sig = trasEntreno(cap), n = nivelHeroe(p), que = q => { decidir(p, g, q); this._tDecidir = 3; this.guardar(); this.reanudar(); if (q === 'va') this.hud.destelloObjetivo(); };
    this._desmontar(); this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    this.hud.panel(`Capítulo ${cap.num} · ${cap.nombre}`, `<p>${cap.marca ? 'Llevas la marca de un gremio: la cúpula de la cumbre se abrirá. Pero lo que hay dentro es lo más duro de todo el reino.' : cap.intro}</p>
      <div class="av-encargo"><b>⚒️ Lo que viene pide armadura de grado ${g}</b><br>${n ? `Llevas el grado ${GRADOS[n - 1]}` : 'No llevas armadura de gremio'}. ${cap.marca ? 'Vuelve al valle y que te forjen algo mejor' : 'Vuelve al valle: tu gremio aún tiene algo que enseñarte'}</div>
      <div class="av-encargo av-peligro"><b>☠ Seguir así</b><br>Con lo puesto, los enemigos de «${sig.nombre}» aguantarán ${dureza(p, sig.pide).vida.toLocaleString('es')} veces más y sus golpes harán ${dureza(p, sig.pide).dano.toLocaleString('es')} veces más daño.${g === 'SR' ? ' Y subirás a solas: sin los doce votos, los demás no te acompañan.' : ''} Podrás volver a entrenar cuando quieras, desde el diario</div>`, [
      { texto: 'Volver a entrenar', accion: () => que('va') }, { texto: 'Seguir como estoy ☠', secundario: true, accion: () => que('salta') }], 'av-decide');
  }

  // Un vecino ha entregado lo que faltaba: la cámara enseña cómo cae la cortina de esa prueba
  // Escena de varios planos con texto (escenas.js). El juego sigue vivo detrás, pero nadie puede hacerte daño.
  // ¿Se ve lo que mira la cámara desde donde empieza y acaba el plano ({ de, a, mira })? LIBRE si no hay nada en medio, y menos cuanto más tapado
  _seVe(q) {
    const alto = ([x, z, h]) => new THREE.Vector3(x, this.E.alturaEn(this.esc, x, z) + h, z), rayo = this.cripta.dentro ? this.cripta.maz : this.sdk, m = alto(q.mira);
    return [q.de, q.a].reduce((n, w) => { const d = alto(w).sub(m), l = d.length(), r = rayo.raycast(m, d.normalize(), l + 0.4); return n - (r && r.distancia < l + 0.4 ? LIBRE * 0.45 : 0); }, LIBRE);
  }
  _escena(planos, alFin) {
    this._huboEscena = true;
    // los planos con `en` se encuadran donde esté ese héroe, lo lleves tú o no
    const veg = this.escena.vegetacion, arboles = veg && planos.some(p => p.en) ? [...veg.registros.values()].flat() : [];
    planos = planos.map(p => { if (!p.en) return p; const J = this.jugador, c = p.en === this.personaje ? null : this.compas.lista.find(q => q.id === p.en) || this._persona(p.en); return { ...p, ...encuadreLibre(p.cuadro, c || { x: J.pos.x, z: J.pos.z, yaw: J.yaw }, arboles, q => this._seVe(q)) }; });
    const v = ([x, z, h]) => new THREE.Vector3(x, this.E.alturaEn(this.esc, x, z) + h, z);
    this._desmontar(); this.estado = 'cine'; this.fijado = null; this.j.iframes = 99; this.hud.cine(true); this.hud.prompt(null); this.audio.cristal(1); this.guia.apagar(); this.vecinos.enEscena = true;
    this.camAv.iniciarEscena(planos.map(p => ({ de: v(p.de), a: v(p.a || p.de), mira: v(p.mira), miraA: v(p.miraA || p.mira), dur: duracion(p.texto) })), i => {
      const p = planos[i], m = p.miraA || p.mira;
      this.foco = this.enemigos.foco = { x: m[0], z: m[1] };
      this.hud.escena(p.quien ? NOMBRE[p.quien] || (VECINOS[p.quien] || delMapa(p.quien)).nombre : '', p.texto);
      this.audio.callarVoz('escena'); if (p.quien) this.audio.voz('escena', p.texto, VOZ_HEROE[p.quien] || VOCES[p.quien] || delMapa(p.quien).voz);
    });
    this._alFinCine = () => {
      this.foco = this.enemigos.foco = null; this.vecinos.enEscena = false; this.hud.escena(null); this.audio.callarVoz('escena'); this.cola.length = 0; this.teclas.clear();
      if (!document.pointerLockElement) { this._lockIntentado = false; this._bloquearPuntero(); }
      if (alFin) alFin();
    };
  }
  // Un vecino del mapa, o quien esté en la mazmorra
  _persona(id) { return (this.cripta.dentro && this.cripta.personas ? this.cripta.personas : this.gente.lista).find(h => h.id === id) || null; }
  // Un toque pasa al plano siguiente (no en su primer instante, por si venías pulsando); «Saltar», al final
  _avanzarEscena(todo) {
    const c = this.camAv && this.camAv.cinematica; if (!this.activo || this.estado !== 'cine' || !c || !c.planos) return false;
    if (todo) this.camAv.saltarEscena(); else if (c.t > 0.9) this.camAv.siguientePlano();
    return true;
  }

  _despertarPrueba(s) {
    const k = Object.values(ENCARGOS).find(d => d.premio && d.premio.sello === s).premio, v = s === 'cascada' ? this.mundo.pedestal.position : s === 'bastion' ? this.mundo.braseros[2] : this.mundo.altarSellos[s];
    const J = this.jugador.pos, dx = J.x - v.x, dz = J.z - v.z, l = Math.hypot(dx, dz) || 1;
    this._desmontar(); this.estado = 'cine'; this.fijado = null; this.hud.cine(true); this.j.iframes = 99; this.audio.sello();
    this.camAv.iniciarCinematica(new THREE.Vector3(v.x + dx / l * 24, v.y + 13, v.z + dz / l * 24), new THREE.Vector3(v.x, v.y + 3, v.z), 1.6, 2.6);
    const nombre = k.nombre.replace(/^(la|el) /, '');
    this._alFinCine = () => { this.hud.region(nombre, `${k.icono} ${NOMBRE_SELLO[s]}: la prueba despierta`); this.hud.destelloObjetivo(); this.guardar(); };
  }

  _pisarRegion(r) { if (r && !this.partida.regiones.includes(r.id)) this.partida.regiones.push(r.id); }

  reanudar() {
    this.hud.cerrarPanel(); this.audio.callarVoz('vecino'); this._vozDe = null;
    this.estado = 'juego';
    this._bloquearPuntero();
  }

  // ---------------------------------------------------------------------------
  // Entrada
  // ---------------------------------------------------------------------------
  _on(obj, ev, fn, opt) { obj.addEventListener(ev, fn, opt); this._listeners.push([obj, ev, fn, opt]); }

  _bloquearPuntero() {
    if (this.tactil && this.tactil.activo) return; // en táctil no hay ratón que capturar
    const c = this.renderer.domElement;
    try { const r = c.requestPointerLock && c.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* sin pointer lock */ }
  }
  _soltarPuntero() { if (document.pointerLockElement) document.exitPointerLock(); }

  _escucharEntrada() {
    const c = this.renderer.domElement;
    const teclasJuego = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Tab', 'AltLeft', 'AltRight', 'ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyR', 'KeyE', 'KeyV', 'KeyM', 'KeyN', 'KeyJ', 'KeyF', 'KeyH', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
    this._on(window, 'keydown', e => {
      if (!this.activo) return;
      if (e.target && e.target.matches && e.target.matches('input, textarea, select')) return;
      if (teclasJuego.has(e.code)) e.preventDefault();
      if (!e.repeat && ['Escape', 'Enter', 'Space', 'KeyE'].includes(e.code) && this._avanzarEscena(e.code === 'Escape' || e.code === 'Enter')) { e.preventDefault(); return; }
      if (e.code === 'Escape') { if (this.estado === 'pausa' && !document.pointerLockElement) this.reanudar(); else if (this.estado === 'juego') this.pausa(); return; }
      if (e.code === 'KeyM') { this.alternarSilencio(); return; }
      if (e.code === 'KeyN' && !e.repeat) {
        if (this.estado === 'juego') this.mostrarMapa(() => this.reanudar());
        else if (this.estado === 'pausa' && this.hud.$.panel.classList.contains('av-p-mapa')) this.hud.$.caja.querySelector('.av-acciones button').click();
        return;
      }
      if (e.code === 'KeyJ' && !e.repeat) {
        if (this.estado === 'juego') this.mostrarDiario(() => this.reanudar());
        else if (this.estado === 'pausa' && this.hud.$.panel.classList.contains('av-p-diario')) this.hud.$.caja.querySelector('.av-acciones button').click();
        return;
      }
      if (e.code === 'KeyK' && !e.repeat) {
        if (this.estado === 'juego') this.mostrarControles();
        else if (this.estado === 'pausa' && this.hud.$.panel.classList.contains('av-p-ayuda')) this.hud.$.caja.querySelector('.av-acciones button').click();
        return;
      }
      if (e.code === 'KeyF' && !e.repeat) { pantallaCompleta(); return; }
      if (e.repeat) { this.teclas.add(e.code); return; }
      this.teclas.add(e.code);
      if (this.estado !== 'juego') return;
      const acc = { Space: 'saltar', AltLeft: 'esquiva', AltRight: 'esquiva', ControlLeft: 'esquiva', ControlRight: 'esquiva', Tab: 'fijar', KeyQ: 'sobrecarga', KeyR: 'vial', KeyE: 'usar', KeyV: 'vista', KeyH: 'montar', Digit1: 'hab1', Digit2: 'hab2', Digit3: 'hab3' }[e.code];
      if (acc) this.cola.push(acc);
    });
    this._on(window, 'keyup', e => { this.teclas.delete(e.code); if (e.code === 'AltLeft' || e.code === 'AltRight') e.preventDefault(); });
    this._on(window, 'blur', () => this.teclas.clear());
    this._on(window, 'pointerdown', e => { if (!(e.target.closest && e.target.closest('#av-hud button'))) this._avanzarEscena(false); });
    this._on(c, 'mousedown', e => {
      if (!this.activo || this.estado !== 'juego') return;
      // primer clic: captura el ratón; si el navegador no concede el bloqueo, los clics siguientes atacan igualmente
      if (!document.pointerLockElement && !this._lockIntentado) { this._lockIntentado = true; this._bloquearPuntero(); if (e.button !== 2) return; }
      if (e.button === 0) this.cola.push('golpe');
      else if (e.button === 2) this.cola.push('lanza');
      else if (e.button === 1) { e.preventDefault(); this.cola.push('fijar'); }
    });
    this._on(c, 'auxclick', e => e.preventDefault());
    this._on(document, 'mousemove', e => {
      if (!this.activo || this.estado !== 'juego' || !this.camAv) return;
      if (document.pointerLockElement === c) this.camAv.girar(e.movementX || 0, e.movementY || 0);
      else if (e.buttons & 2) this.camAv.girar((e.movementX || 0) * 1.4, (e.movementY || 0) * 1.4);
    });
    this._on(c, 'wheel', e => { if (this.activo && this.camAv && this.estado === 'juego') { e.preventDefault(); this.camAv.zoom(e.deltaY); } }, { passive: false });
    this._on(document, 'pointerlockchange', () => {
      if (!this.activo) return;
      if (!document.pointerLockElement && this.estado === 'juego' && !this.hud.panelAbierto) this.pausa();
    });
    const alCambiarPantalla = () => { if (this.hud) this.hud.pantallaCompleta(enPantallaCompleta()); };
    this._on(document, 'fullscreenchange', alCambiarPantalla);
    this._on(document, 'webkitfullscreenchange', alCambiarPantalla);
    this._on(window, 'resize', () => { if (this.vfx) this.vfx.setAltoPantalla(this.renderer.domElement.clientHeight || innerHeight); });
  }

  // ---------------------------------------------------------------------------
  // Bucle
  // ---------------------------------------------------------------------------
  actualizar(dtReal) {
    if (!this.activo) return;
    const dt = Math.min(0.05, dtReal);
    this.hud.tick(dt);
    this._medirFps(dtReal);
    if (this.tactil) {
      this.tactil.setVisible(this.estado === 'juego' && !(this.camAv && this.camAv.cinematica) && !this.hud.panelAbierto);
      if (this.estado === 'juego') this.tactil.tick(dt);
    }
    if (this.estado === 'cargando') return;
    if (this.estado !== 'titulo') this._actualizarMusica(dt);
    if (this.estado === 'titulo') { this.audio.ponerMusica(null); if (this.audio.lugares) this.audio.lugares.silenciar(); this._panorama(dt); this._tituloQuieto(); this.vfx.actualizar(dt); return; }
    if (this.estado === 'pausa') { this.hud.prompt(null); return; }

    const dtJ = this.hitStop > 0 ? dt * 0.06 : dt;
    if (this.hitStop > 0) this.hitStop -= dt;
    // tras una esquiva perfecta el mundo va a cámara lenta, pero el héroe no
    const dtM = this.tLento > 0 ? dtJ * 0.25 : dtJ;
    if (this.tLento > 0) this.tLento -= dt;
    if (this.tEsquiva > 0) this.tEsquiva -= dtJ;
    this.partida.tiempoJuego += dt;

    if (this.estado === 'juego') this._procesarCola();
    else this.cola.length = 0;

    // Movimiento relativo a la cámara
    const enCine = this.estado === 'cine' || !!this.camAv.cinematica;
    let mx = 0, mz = 0;
    if (!enCine && this.estado === 'juego') {
      const t = this.teclas;
      let f = (t.has('KeyW') || t.has('ArrowUp') ? 1 : 0) - (t.has('KeyS') || t.has('ArrowDown') ? 1 : 0);
      let r = (t.has('KeyD') || t.has('ArrowRight') ? 1 : 0) - (t.has('KeyA') || t.has('ArrowLeft') ? 1 : 0);
      if (!f && !r && this.tactil && this.tactil.mag > 0) { f = this.tactil.y; r = this.tactil.x; } // joystick analógico
      const fx = Math.sin(this.camAv.yaw), fz = Math.cos(this.camAv.yaw);
      mx = fx * f - fz * r; mz = fz * f + fx * r;
    }
    const largo = Math.hypot(mx, mz);
    const mag = Math.min(1, largo);
    if (largo > 0) { mx /= largo; mz /= largo; }
    const correr = this.teclas.has('ShiftLeft') || this.teclas.has('ShiftRight') || !!(this.tactil && this.tactil.correr);
    let yawForzado = null;
    if (this.jugador.habilidad) yawForzado = this.jugador.habilidad.yaw;
    else if (this.fijado && this.jugador.ataque) yawForzado = Math.atan2(this.fijado.pos.x - this.jugador.pos.x, this.fijado.pos.z - this.jugador.pos.z);
    else if (this.jugador.ataque || this.jugador.lanzando > 0) yawForzado = this.camAv.yaw;
    const saltar = this._saltoPendiente; this._saltoPendiente = false;
    const r = this.jugador.actualizar(dtJ, { mx, mz, mag, correr, saltar, yawForzado }, this.j);
    if (r.pisada) this.audio.paso(this.jugador.superficie);
    if (this.cripta.dentro) { this._actualizarDentro(dt, dtJ, dtM, enCine, r); return; }
    if (this.poni) this.poni.actualizar(dtJ, this.jugador.pos, this.jugador.montado ? this.jugador : null);
    this.vecinos.apartar(this.jugador.pos); this.gente.apartar(this.jugador.pos);
    this.apagadas.apartar(this.jugador.pos); this.favores.apartar(this.jugador.pos);
    // en una escena los vecinos que salen miran a la cámara; en la plaza, al héroe
    this.vecinos.actualizar(dtJ, this.partida, this.foco && !this.vecinos.reunidos ? this.camara.position : this.jugador.pos, this.vfx);
    this._actualizarGente(dtJ);
    this.escena.espantarAnimales(this.jugador, this.jugador.pos, { fuerza: this.jugador.montado ? 1.35 : r.corriendo ? 1.2 : 1 }); // los animales los lleva el motor
    this.pastoreo.actualizar(dtJ, this.partida, this.jugador, this.enemigos.lista, { yawCamara: this.camAv.yaw, fuera: !!this.fase });
    this._actualizarHora(dtJ);
    // agua realista (WateryJS): ondas al caminar, correr o esquivar por el lago
    const sup = this.jugador.superficie, lw = this.escena && this.escena.lagosWatery;
    if (lw && sup && sup.enAgua && (r.pisada || (this.jugador.dash > 0 && Math.random() < dt * 20))) {
      lw.vadear(this.jugador.pos.x, this.jugador.pos.z, this.jugador.dash > 0 ? 1.4 : r.corriendo ? 1.1 : 0.7);
    }
    this._estadoHeroe(dt, dtJ, r);
    const enArena = this.fase === 'jefe' || this.fase === 'jefe2';
    this.mundo.limitar(this.jugador.pos, this.jugador.vel, this.partida, enArena);
    if (this.mundo.tocaCima) { this.mundo.tocaCima = false; if (sellosActivos(this.partida) >= 3 && !(this._tCupula > this.partida.tiempoJuego)) { this._tCupula = this.partida.tiempoJuego + 6; this.hud.aviso(DORMIDO.cumbre, 4.5); this.audio.error(); } }

    this._actualizarAtaque(dtJ);
    this._actualizarLanzas(dtJ);
    if (enCine) this.j.iframes = Math.max(this.j.iframes, 0.2);
    this.enemigos.activo = this.estado === 'juego';
    this.aliados.actualizar(dtM);
    this.enemigos.actualizar(dtM, { pos: this.jugador.pos, vel: this.jugador.vel, enAire: !this.jugador.enSuelo, esquiva: this.tEsquiva > 0 ? this.posEsquiva : null }, this.camara);
    // La hierba se tumba al paso del jugador, de los animales y de los enemigos cercanos
    if (this.poni && !this.jugador.montado) this.escena.pisarHierba(this.poni, this.poni.pos, { radio: 0.7 });
    this.escena.pisarHierba(this.jugador, this.jugador.pos, { radio: this.jugador.montado ? 0.8 : 0.4 });
    for (const e of this.enemigos.lista) if (!e.muerto && e.tipo !== 'acolito' && !(e.vuelo > 1)) this.escena.pisarHierba(e, e.pos, { radio: Math.min(1.6, e.def.radio * 0.6) });
    this.mundo.actualizar(dtJ, this.partida);
    if (this.estado === 'juego') this.favores.actualizar(dtJ, this.jugador, this.enemigos.lista);
    this.apagadas.actualizar(dtJ, this.partida, this.jugador, this.enemigos.lista, this.ciclo.esNoche, this._faros);
    this._comprobarJefe(dt); this.cripta.fuera(dt); if (this.estado === 'juego') this.cotos.actualizar(dtJ);
    this._actualizarFijado();

    // Cámara
    if (this.camAv.cinematica == null && this.estado === 'cine') this._finCine();
    this.camAv.actualizar(dt, this.jugador, this.fijado ? this._v3.set(this.fijado.pos.x, this.fijado.pos.y, this.fijado.pos.z) : null);

    // Ambiente, región y HUD
    this._tRegionCheck -= dt;
    if (this._tRegionCheck <= 0) { this._tRegionCheck = 0.5; this._actualizarRegion(); }
    this.vfx.ambiente(this.jugador.pos, this.regionActual ? this.regionActual.aire || this.regionActual.id : 'valle', dt, this.fase === 'jefe2' ? 0.4 : 1);
    this.vfx.actualizar(dtM); // al mismo ritmo que los enemigos: los avisos del suelo siguen a sus golpes
    this._actualizarFiesta(dt);
    if (this._enPlaza) for (const m of this._enPlaza) m.actualizar(dt);
    this._actualizarSonidos(dt);
    this._actualizarGuia(dt);
    this._actualizarHud();

    this.tGuardado += dt;
    if (this.tGuardado > 25 && this.estado === 'juego' && !this.fase) this.guardar();
  }

  // La primera vez que se juega en este dispositivo, lo justo para empezar, tras la escena de apertura
  _basico(dt) {
    const p = this.partida, x = p.prologo; if (this._basicoVisto || !this._huboEscena || this.estado !== 'juego') return;
    if (!x || x.paso || x.hechas.length || leer(CLAVE_BASICO)) { this._basicoVisto = true; return; }
    if ((this._tBasico = (this._tBasico ?? 0.7) - dt) > 0) return;
    this._basicoVisto = true; try { localStorage.setItem(CLAVE_BASICO, '1'); } catch (e) { /* sin almacenamiento */ }
    this._soltarPuntero(); this.estado = 'pausa'; this.audio.ui();
    this.hud.panel('Lo básico', htmlBasico(this.j, !!(this.tactil && this.tactil.activo)), [{ texto: '¡A jugar!', accion: () => { this.reanudar(); this.hud.destelloObjetivo(); } }], 'av-p-ayuda');
  }

  // Una habilidad más despierta: el juego se para para contar qué hace, y su botón brilla hasta que se usa. Con un Sello recién recuperado, espera a que
  // se hayan visto su aviso y el encuentro
  aprenderYa() { this._tAprende = 0.5; }
  _aprender(dt) {
    const p = this.partida, n = aprendidas(p); if (n <= p.habVistas || this.estado !== 'juego' || this.fase || this.compas.enMarcha) return;
    if (!(this._tAprende > 0)) this._tAprende = 5.5;
    if ((this._tAprende -= dt) > 0 || (this._tPelea > 0 && !p.prologo)) return;
    const h = habilidadesDe(this.j.arma)[n - 1]; p.habVistas = n; this._practica = n - 1; this.audio.cristal(4);
    const P = this.jugador.pos; this.vfx.emitir(P.x, P.y + 1.2, P.z, { n: 60, color: h.color, vel: 3, subida: 2.4, vida: 1.3, tam: 0.3 });
    const t = !!(this.tactil && this.tactil.activo); this.guardar(); this._soltarPuntero(); this.estado = 'pausa';
    this.hud.panel('Tu esquirla despierta', `<div class="av-ayuda">${htmlHabilidad(h, this.j, n - 1, t)}</div><p class="av-datos">Puedes volver a leerlo cuando quieras en ❔</p>`,
      [{ texto: 'Probarla', accion: () => { this.reanudar(); this.hud.aviso(t ? `Toca ${h.icono}` : `Pulsa la tecla ${n}`, 4); } }], 'av-p-ayuda');
  }

  // Aliento, comida, Sobrecarga y recarga de las habilidades
  _estadoHeroe(dt, dtJ, r) {
    this.tecnicas.mandos(); this.prologo.actualizar(dt); this.compas.actualizar(dt); this._basico(dt); this._aprender(dt);
    actualizarJugador(this.j, dtJ, { corriendo: r.corriendo });
    if (digerir(this.partida, dtJ)) { recalcularJugador(this.j, this.partida, this.personaje); this.hud.aviso('Se te ha pasado el efecto de la comida', 2.4); }
    if (this.j.sobrecarga <= 0 && this.jugador._sobrecarga) this.jugador.setSobrecarga(false);
    if (this.j.sobrecarga > 0 && Math.random() < dt * 30) {
      const p = this.jugador.pos;
      this.vfx.emitir(p.x, p.y + 1.2, p.z, { color: '#ffc04a', vel: 0.8, subida: 1.4, vida: 0.7, tam: 0.18, dispersion: 0.8 });
    }
  }

  // El fotograma dentro de la Cripta (cripta-escena.js): solo el héroe, sus enemigos y lo que hay allí. El reino espera.
  _actualizarDentro(dt, dtJ, dtM, enCine, r) {
    const ju = this.jugador;
    this._estadoHeroe(dt, dtJ, r);
    this.cripta.limitar(ju.pos, ju.vel);
    this._actualizarAtaque(dtJ);
    this._actualizarLanzas(dtJ);
    if (enCine) this.j.iframes = Math.max(this.j.iframes, 0.2);
    this.enemigos.activo = this.estado === 'juego';
    this.enemigos.actualizar(dtM, { pos: ju.pos, vel: ju.vel, enAire: !ju.enSuelo, esquiva: this.tEsquiva > 0 ? this.posEsquiva : null }, this.camara);
    this.cripta.actualizar(dt, dtJ);
    this._barraCampeon();
    this._actualizarFijado();
    if (this.camAv.cinematica == null && this.estado === 'cine') this._finCine();
    this.camAv.actualizar(dt, ju, this.fijado ? this._v3.copy(this.fijado.pos) : null);
    if (!this.camAv.primeraPersona) ju.modelo.visible = !this.camAv.pegada;
    this.vfx.actualizar(dtM);
    this.cripta.hud();
    this.tGuardado += dt;
    if (this.tGuardado > 25 && this.estado === 'juego') this.guardar();
  }

  // ¿Puede alcanzarlo un golpe? Bajo tierra, no a través de un muro ni en otro piso
  _alcanza(e) { return !this.cripta.dentro || (Math.abs(e.pos.y - this.jugador.pos.y) < 4 && this.enemigos.libre(this.jugador.pos, e.pos)); }
  // ¿Se le puede apuntar?
  _aLaVista(e) { return !this.cripta.dentro || (e.modelo.visible && this._alcanza(e)); }

  _medirFps(dt) {
    const f = this._fps; f.n++; f.t += dt;
    if (f.t >= 1) { f.txt = Math.round(f.n / f.t) + ' FPS'; f.n = 0; f.t = 0; this.hud.fps(f.txt + ' · ' + NIVELES[this.nivelCalidad].nombre + this._textoResolucion()); this.fpsMedio = parseInt(f.txt, 10); }
  }

  // tamaño real de la imagen y, si el motor la ha bajado para ganar fluidez, a qué porcentaje
  _textoResolucion() {
    const c = this.renderer.domElement, r = this.escena && this.escena.resolucion;
    return ` · ${c.width}×${c.height}` + (r && r.factor < 0.999 ? ` (${Math.round(r.factor * 100)} %)` : '');
  }

  _verFps(ver) {
    this.fpsVisible = !!ver;
    document.body.classList.toggle('av-ver-fps', this.fpsVisible);
  }

  _panorama(dt) {
    if (this._mostrandoHeroe) {
      // vitrina del menú «Personaje»: el héroe en reposo a la izquierda de la pantalla, cámara de frente
      const ju = this.jugador, f = new THREE.Vector3(Math.sin(ju.yaw), 0, Math.cos(ju.yaw));
      const lado = new THREE.Vector3(f.z, 0, -f.x), pecho = ju.pos.clone().add(new THREE.Vector3(0, 1.15, 0));
      const desvio = 0.45 * Math.sin(performance.now() / 4000);
      this.camara.position.copy(pecho).addScaledVector(f, 3.3).addScaledVector(lado, -0.6 + desvio).add(new THREE.Vector3(0, 0.25, 0));
      this.camara.lookAt(pecho.addScaledVector(lado, 0.95));
      ju.vitrina(dt);
      return;
    }
    this._tPanorama += dt;
    const a = this._tPanorama * 0.035 + 0.6, V = this._vista(), cx = V.x, cz = V.z, R = V.r;
    const x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R;
    const y = Math.max(this.E.alturaEn(this.esc, x, z) + 30, V.alto);
    this.camara.position.set(x, y, z);
    this.camara.lookAt(...V.mira);
  }
  // Con ctx.quieto (teléfonos) el título es una foto: se dibujan unos fotogramas y se para hasta que cambie algo
  _tituloQuieto() {
    if (!this.ctx.quieto || !this.ctx.dibujar) return;
    const c = this.renderer.domElement, clave = `${!!this._mostrandoHeroe} ${c.width}x${c.height} ${this.personaje}`;
    if (clave !== this._claveQuieto) { this._claveQuieto = clave; this._nQuieto = 0; }
    this.ctx.dibujar(!!this._mostrandoHeroe || this._nQuieto++ < 6);
  }
  _vista() { return { x: 0, z: -40, r: 210, alto: 75, mira: [0, this.mundo.cimaY + 6, -150] }; } // lo que se ve detrás del título

  _procesarCola() {
    const j = this.j, ju = this.jugador;
    while (this.cola.length) {
      const a = this.cola.shift();
      if (a === 'montar') { this._montar(); continue; }
      if (ju.montado && !['saltar', 'fijar', 'vista'].includes(a)) this._desmontar(); // para pelear, beber o tocar algo, pie a tierra
      if (a === 'saltar') this._saltoPendiente = true;
      else if (a === 'golpe') {
        if (ju.bebiendo > 0 || ju.aturdido > 0 || ju.habilidad) continue;
        if (ju.ataque) { ju.iniciarGolpe(); continue; }
        if (!gastarEstamina(j, costeGolpe(j, 0))) { this.hud.aviso('Sin aliento…', 0.8); continue; }
        ju.iniciarGolpe();
      } else if (a === 'esquiva') {
        if (ju.dash > 0 || ju.aturdido > 0) continue;
        if (!gastarEstamina(j, AJUSTES.costeEsquiva)) continue;
        const dir = this._v1.set(0, 0, 0);
        const t = this.teclas;
        let f = (t.has('KeyW') ? 1 : 0) - (t.has('KeyS') ? 1 : 0), r = (t.has('KeyD') ? 1 : 0) - (t.has('KeyA') ? 1 : 0);
        if (!f && !r && this.tactil && this.tactil.mag > 0) { f = this.tactil.y; r = this.tactil.x; }
        const fx = Math.sin(this.camAv.yaw), fz = Math.cos(this.camAv.yaw);
        dir.set(fx * f - fz * r, 0, fz * f + fx * r);
        ju.iniciarEsquiva(dir);
        j.iframes = AJUSTES.iframesEsquiva;
        this.tEsquiva = AJUSTES.iframesEsquiva;
        (this.posEsquiva || (this.posEsquiva = new THREE.Vector3())).copy(ju.pos);
        this.vfx.fantasma(ju.modelo);
        this.audio.esquiva();
      } else if (a === 'lanza') this._lanzar();
      else if (a === 'hab1' || a === 'hab2' || a === 'hab3') this.tecnicas.pulsar(+a[3] - 1);
      else if (a === 'fijar') this._alternarFijado();
      else if (a === 'sobrecarga') this._sobrecarga();
      else if (a === 'vial') {
        if (beberVial(j)) {
          ju.bebiendo = 0.9;
          const p = ju.pos;
          this.vfx.emitir(p.x, p.y + 1, p.z, { n: 40, color: '#9affc0', vel: 1.5, subida: 2.4, vida: 1.1, tam: 0.22, dispersion: 0.9 });
          this.audio.ui();
          this.hud.aviso('Vial de Éter', 1);
        } else this.hud.aviso(j.viales <= 0 ? 'No quedan viales: descansa en una hoguera' : 'Ya tienes la vida completa', 1.4);
      } else if (a === 'usar') this._usar();
      else if (a === 'vista') { this.camAv.primeraPersona = !this.camAv.primeraPersona; ju.setVisible(!this.camAv.primeraPersona); }
    }
  }

  // ---------------------------------------------------------------------------
  // Combate
  // ---------------------------------------------------------------------------
  _actualizarAtaque(dt) {
    const ju = this.jugador;
    ju.ritmo = this.j.ritmo; this.tecnicas.actualizar(dt);
    const r = ju.actualizarAtaque(dt);
    if (!r) return;
    if (r.nuevoPaso != null) {
      if (!gastarEstamina(this.j, costeGolpe(this.j, r.nuevoPaso))) { ju.ataque = null; return; }
      return;
    }
    if (!r.activo) return;
    const a = ju.ataque;
    if (!a) return;
    const sc = this.j.sobrecarga > 0;
    if (this.enemigos.cortarFlechas(ju.pos, sc ? 3.4 : 2.6)) { this.hud.aviso('¡Flecha cortada!', 0.9); ganarEsencia(this.j, 'golpe'); }
    if (r.empieza) {
      a.contra = usarContraataque(this.j);
      a.runa = runaPuesta(this.partida);
      if (this.j.flechas) this._tirarFlecha(a);
      else { this.vfx.estela(this._v1.set(ju.pos.x, ju.pos.y + 1.15, ju.pos.z), ju.yaw, a.paso, sc, a.contra, this.cripta.fuego > 0 ? '#ffb02e' : a.runa && a.runa.color); this.audio.tajo(a.paso, sc); }
      const n = this.enemigos.reflejarOrbes(ju.pos, ju.yaw, sc ? 4.2 : 3.2);
      if (n) { this.hud.aviso('¡Orbe devuelto!', 1); this.hitStop = 0.05; }
      // cristales de enlace del jefe
      const f = ju.adelante(this._v2);
      const pg = this._v1.set(ju.pos.x + f.x * 2, ju.pos.y + 2.4, ju.pos.z + f.z * 2);
      const re = this.mundo.golpearEnlace(pg, sc ? 4 : 3);
      if (re) this._resultadoEnlace(re);
    }
    if (this.j.flechas) return; // el daño lo lleva la flecha
    const alcance = (sc ? 4.0 : 2.8) + this.j.alcance;
    const arcoMedio = a.paso === 2 ? 0.55 : 1.15;
    for (const e of this.enemigos.lista) {
      if (e.muerto || a.golpeados.has(e)) continue;
      const dx = e.pos.x - ju.pos.x, dz = e.pos.z - ju.pos.z, d = Math.hypot(dx, dz);
      if (d > alcance + e.radio) continue;
      if (e.tipo !== 'guardian' && Math.abs(e.pos.y - ju.pos.y) > 3) continue;
      let dif = Math.atan2(dx, dz) - ju.yaw;
      dif = Math.atan2(Math.sin(dif), Math.cos(dif));
      if (Math.abs(dif) > arcoMedio && d > e.radio + 0.6) continue;
      if (!this._alcanza(e)) continue;
      a.golpeados.add(e);
      const detras = this.j.espalda > 1 && porLaEspalda(e.yaw, dx, dz), dano = Math.round(danoGolpe(this.j, a.paso, a.contra) * (detras ? this.j.espalda : 1) * this.cripta.mult(e));
      const ok = this.enemigos.golpear(e, dano, 'espada', ju.pos, a.contra || detras);
      if (ok) {
        ganarEsencia(this.j, 'golpe'); this._runa(a, e, dano);
        if (a.paso === 2 && this.j.remate) this.enemigos.quemar(e, dano * this.j.remate, EFECTO.quema);
        const fuerte = a.paso === 2 || a.contra;
        this.hitStop = fuerte ? 0.11 : 0.065;
        this.camAv.sacudir(fuerte ? 0.45 : 0.22);
      }
    }
  }

  // Lo que añade la runa de Bruno a un tajo que acierta
  _runa(a, e, dano) {
    const r = a.runa; if (!r) return;
    if (r.id === 'ascua') this.enemigos.quemar(e, dano * r.valor, EFECTO.quema);
    else if (r.id === 'escarcha') this.enemigos.enfriar(e, r.valor, EFECTO.frio);
    else if (r.id === 'sangre') {
      const j = this.j; if (j.muerto) return;
      j.vida = Math.min(j.vidaMax, j.vida + dano * r.valor);
      const p = this.jugador.pos; this.vfx.emitir(p.x, p.y + 1.2, p.z, { n: 5, color: '#ff4a5e', vel: 0.6, subida: 1.2, vida: 0.6, tam: 0.2, dispersion: 0.5 });
    } else if (r.id === 'trueno' && a.paso === 2 && !a.rayo) {
      a.rayo = true;
      const p = e.pos, d = q => Math.hypot(q.pos.x - p.x, q.pos.z - p.z);
      const l = this.enemigos.lista.filter(q => !q.muerto && q.estado !== 'dormido' && d(q) < EFECTO.radioTrueno && this._alcanza(q)).sort((x, y) => d(x) - d(y)).slice(0, r.valor);
      if (l.length) this.audio.rayo();
      for (const q of l) { this.vfx.rayo(q.pos.x, q.pos.y, q.pos.z, r.color); this.enemigos.golpear(q, Math.round(dano * EFECTO.trueno), 'trueno', this.jugador.pos); }
    }
  }

  _sobrecarga() {
    if (!activarSobrecarga(this.j)) { this.hud.aviso('La esencia rúnica aún no está completa', 1.4); return; }
    const p = this.jugador.pos;
    this.jugador.setSobrecarga(true);
    this.audio.sobrecarga(); this.audio.onda();
    this.vfx.onda(p.x, p.z, { radio: AJUSTES.radioOnda * 1.3, dur: 0.55, color: '#ffc44a' });
    this.vfx.emitir(p.x, p.y + 1, p.z, { n: 120, color: '#ffd36a', vel: 10, vida: 0.9, tam: 0.3, gravedad: 2 });
    this.camAv.sacudir(0.7);
    this.hitStop = 0.12;
    for (const e of this.enemigos.lista) {
      if (e.muerto) continue;
      const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z);
      if (d < AJUSTES.radioOnda + e.radio && this._alcanza(e)) this.enemigos.golpear(e, AJUSTES.danoOnda, 'onda', p);
    }
    const re = this.mundo.golpearEnlace(this._v1.set(p.x, p.y + 2.4, p.z), AJUSTES.radioOnda + 1);
    if (re) this._resultadoEnlace(re);
    this.hud.aviso('¡Sobrecarga Rúnica!', 1.6);
  }

  _lanzar() {
    const ju = this.jugador;
    if (ju.lanzando > 0 || ju.bebiendo > 0 || ju.dash > 0 || ju.habilidad) return;
    if (!gastarEstamina(this.j, costeLanza(this.j))) { this.hud.aviso('Sin aliento…', 0.8); return; }
    ju.lanzando = 0.35;
    const origen = new THREE.Vector3(ju.pos.x, ju.pos.y + 1.55, ju.pos.z);
    const f = ju.adelante(this._v1);
    origen.addScaledVector(f, 0.6);
    const vel = this._apuntar().sub(origen).normalize().multiplyScalar(58);
    if (!this._geoLanza) {
      this._geoLanza = new THREE.CylinderGeometry(0.05, 0.12, 1.6, 6).rotateX(Math.PI / 2);
      this._matLanza = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 2.4, 3.0), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    }
    const m = new THREE.Mesh(this._geoLanza, this._matLanza);
    m.position.copy(origen);
    m.lookAt(origen.clone().add(vel));
    this.scene.add(m);
    this.lanzas.push({ m, vel, vida: 1.4, dano: danoLanza(this.j), saltos: this.j.rebotes, dados: new Set() });
    this.audio.lanza();
    this.vfx.destello(origen, '#9fe8ff', 1.4);
  }

  // A dónde va un disparo: lo fijado, o lo que esté más alineado con la mira
  // (suelto: tiro rápido del arco, basta con mirar hacia el enemigo; importa poco la altura de la cámara)
  _apuntar(suelto) {
    let objetivo;
    if (this.fijado) objetivo = new THREE.Vector3(this.fijado.pos.x, this.fijado.pos.y + this.fijado.modelo.userData.altura * 0.55, this.fijado.pos.z);
    else {
      const dir = this.camAv.direccionMira(this._v2);
      objetivo = this.camara.position.clone().addScaledVector(dir, 90);
      // ayuda de puntería: el objetivo de puzle o enemigo más alineado con la mira
      let mejor = null, mejorAng = 0.07;
      const cands = this.cripta.dentro ? this.cripta.objetivosLanza() : this.mundo.objetivosLanza(this.partida).concat(this.apagadas.objetivosLanza());
      for (const e of this.enemigos.lista) if (!e.muerto && this._aLaVista(e)) cands.push(new THREE.Vector3(e.pos.x, e.pos.y + e.modelo.userData.altura * 0.55, e.pos.z));
      for (const c of cands) {
        const v = this._v3.copy(c).sub(this.camara.position);
        const d = v.length(); if (d > 85) continue;
        const ang = v.normalize().angleTo(dir) * (this.mundo.duelo === 'cascada' && this.mundo.cristales.some(q => q.m.position === c) ? 0.45 : c.facil || 1); // contra Ondina, los cristales mandan
        if (ang < mejorAng) { mejorAng = ang; mejor = c; }
      }
      if (mejor) objetivo = mejor.clone();
    }
    if (suelto && !this.fijado) {
      const ju = this.jugador, yaw = this.camAv.yaw; let mejor = null, nota = Infinity;
      for (const e of this.enemigos.lista) {
        if (e.muerto || e.estado === 'dormido') continue;
        const dx = e.pos.x - ju.pos.x, dz = e.pos.z - ju.pos.z, d = Math.hypot(dx, dz), ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw)));
        if (d > 38 || ang > (d < 5 ? 1.1 : 0.4) || !this._aLaVista(e)) continue;
        const n = d * (1 + ang * 4); if (n < nota) { nota = n; mejor = e; }
      }
      if (mejor) objetivo.set(mejor.pos.x, mejor.pos.y + mejor.modelo.userData.altura * 0.55, mejor.pos.z);
      // en una mazmorra, también lo que se acierta de un tiro (las campanas de Las Raíces Hondas)
      if (this.cripta.dentro) for (const c of this.cripta.objetivosLanza()) { const dx = c.x - ju.pos.x, dz = c.z - ju.pos.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - yaw, ang = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), n = d * (1 + ang * 4) * (c.tira || 0.6); if (d < 34 && (ang < 0.42 || d < 3) && n < nota) { nota = n; objetivo.copy(c); } }
    }
    return objetivo;
  }

  // Ataque normal de quien lleva arco: vuela como la Lanza, con el daño del tajo y la runa de la herrería
  _tirarFlecha(a) {
    const ju = this.jugador, origen = new THREE.Vector3(ju.pos.x, ju.pos.y + 1.45, ju.pos.z).addScaledVector(ju.adelante(this._v1), 0.5), vel = this._apuntar(true).sub(origen).normalize().multiplyScalar(62), m = crearFlecha();
    m.position.copy(origen); m.lookAt(origen.clone().add(vel)); this.scene.add(m);
    this.lanzas.push({ m, vel, vida: 0.75, dano: danoGolpe(this.j, a.paso, a.contra), flecha: a, saltos: 0, dados: new Set() });
    this.audio.flecha();
  }

  // Tras dar a uno, la Lanza de la Tejedora se parte hacia el siguiente. Devuelve false si no hay a quién.
  _rebotar(l, e) {
    l.dados.add(e); if (l.saltos-- <= 0) return false;
    const p = l.m.position; let mejor = null, dm = 11;
    for (const q of this.enemigos.lista) { if (q.muerto || q.invulnerable || l.dados.has(q) || q.estado === 'dormido' || !this._aLaVista(q)) continue; const d = Math.hypot(q.pos.x - p.x, q.pos.z - p.z); if (d < dm && Math.abs(q.pos.y - p.y) < 6) { dm = d; mejor = q; } }
    if (!mejor) return false;
    l.vel.set(mejor.pos.x, mejor.pos.y + mejor.modelo.userData.altura * 0.55, mejor.pos.z).sub(p).normalize().multiplyScalar(46);
    l.m.lookAt(this._v3.copy(p).add(l.vel)); l.dano = Math.round(l.dano * 0.7); l.vida = 0.6;
    this.vfx.destello(p, ['#ff8a5a', '#8affb0'][l.saltos % 2], 2); this.audio.cristal(l.saltos + 1);
    return true;
  }

  _quitarLanza(l) { this.scene.remove(l.m); }

  _actualizarLanzas(dt) {
    const pasos = 3;
    for (let i = this.lanzas.length - 1; i >= 0; i--) {
      const l = this.lanzas[i];
      l.vida -= dt;
      let fin = l.vida <= 0;
      for (let s = 0; s < pasos && !fin; s++) {
        const p = l.m.position, muro = this.cripta.dentro && this.cripta.maz.raycast(p, l.vel, l.vel.length() * dt / pasos + 0.1);
        if (muro) { p.copy(muro.punto); this.vfx.chispas(p, l.flecha ? '#ffd27a' : '#9fe8ff', 10); fin = true; break; }
        p.addScaledVector(l.vel, dt / pasos);
        // enemigos
        for (const e of this.enemigos.lista) {
          if (e.muerto || l.dados.has(e)) continue;
          const alto = e.modelo.userData.altura;
          if (Math.hypot(p.x - e.pos.x, p.z - e.pos.z) < e.radio + 0.55 && p.y > e.pos.y - 0.3 && p.y < e.pos.y + alto + 0.3) {
            if (l.estalla) { l.estalla(p); fin = true; break; }
            const f = l.flecha, ok = this.enemigos.golpear(e, Math.round(l.dano * this.cripta.mult(e)), f ? 'espada' : 'lanza', this.jugador.pos, f && f.contra);
            if (ok) { ganarEsencia(this.j, 'golpe'); if (f) { this._runa(f, e, l.dano); this.camAv.sacudir(f.paso === 2 ? 0.2 : 0.08); } }
            fin = !this._rebotar(l, e); break;
          }
        }
        if (fin) break;
        if (this.cripta.dentro) { if (this.cripta.impactoLanza(p)) { ganarEsencia(this.j, 'cristal'); fin = true; break; } continue; }
        const re = this.mundo.golpearEnlace(p, 2.2);
        if (re) { this._resultadoEnlace(re); fin = true; break; }
        if (this.mundo.impactoLanza(p, this.partida) || this.apagadas.impactoLanza(p)) { ganarEsencia(this.j, 'cristal'); fin = true; break; }
        const agua = this.E.aguaEn(this.esc, p.x, p.z);
        if (agua > -1e8 && p.y < agua && agua > this.E.alturaEn(this.esc, p.x, p.z)) {
          // la lanza cae al agua: salpicadura y onda en el lago
          this.vfx.chispas(p, '#d8f4ff', 14);
          if (this.escena && this.escena.lagosWatery) this.escena.lagosWatery.salpicar(p.x, p.z, 2.2, 0.6);
          fin = true; break;
        }
        if (p.y < this.E.alturaEn(this.esc, p.x, p.z)) { this.vfx.chispas(p, l.flecha ? '#ffd27a' : '#9fe8ff', 10); if (l.estalla) l.estalla(p); fin = true; }
      }
      if (l.color) this.vfx.emitir(l.m.position.x, l.m.position.y, l.m.position.z, { n: 2, color: l.color, vel: 0.4, vida: 0.4, tam: 0.26, dispersion: 0.4 });
      if (!l.flecha && Math.random() < 0.8) this.vfx.emitir(l.m.position.x, l.m.position.y, l.m.position.z, { color: this.j.rebotes ? ['#ff8a5a', '#8affb0', '#8fe8ff', '#ffe08a', '#c79aff'][Math.floor(Math.random() * 5)] : '#8fe8ff', vel: 0.3, vida: 0.35, tam: 0.22 });
      if (fin) { this.vfx.destello(l.m.position, l.flecha ? '#ffcf7a' : '#9fe8ff', l.flecha ? 0.9 : 1.8); this._quitarLanza(l); this.lanzas.splice(i, 1); }
    }
  }

  _alternarFijado() {
    if (this.fijado) { this.fijado = null; return; }
    const ju = this.jugador;
    let mejor = null, mejorP = Infinity;
    const fx = Math.sin(this.camAv.yaw), fz = Math.cos(this.camAv.yaw);
    for (const e of this.enemigos.lista) {
      if (e.muerto) continue;
      const dx = e.pos.x - ju.pos.x, dz = e.pos.z - ju.pos.z, d = Math.hypot(dx, dz);
      if (d > 30 || !this._aLaVista(e)) continue;
      const frente = (dx * fx + dz * fz) / (d || 1);
      const p = d * (1.6 - frente);
      if (p < mejorP) { mejorP = p; mejor = e; }
    }
    this.fijado = mejor;
    if (!mejor) this.hud.aviso('Ningún enemigo cerca', 0.9);
  }

  _actualizarFijado() {
    const f = this.fijado;
    if (f && (f.muerto || Math.hypot(f.pos.x - this.jugador.pos.x, f.pos.z - this.jugador.pos.z) > 36)) this.fijado = null;
    if (!this.fijado) { this.hud.fijado(null); return; }
    const p = this._v2.set(f.pos.x, f.pos.y + f.modelo.userData.altura * 0.55, f.pos.z).project(this.camara);
    if (p.z > 1) { this.hud.fijado(null); return; }
    const r = this.renderer.domElement.getBoundingClientRect();
    this.hud.fijado({ x: r.left + (p.x * 0.5 + 0.5) * r.width, y: r.top + (-p.y * 0.5 + 0.5) * r.height });
  }

  danarJugador(d, desde, tipo) {
    if (this.estado !== 'juego' || this.j.muerto) return;
    const ef = recibirDano(this.j, d * DIFICULTADES[this.dificultad].dano * (this.aliados && this.aliados.ampara() ? AMPARO : 1) * (tipo === 'lava' ? 1 : dureza(this.partida, this._pide()).dano)); // la lava quema igual con cualquier armadura
    if (ef <= 0) {
      if (this.tEsquiva > 0) this._esquivaPerfecta();
      return;
    }
    this.hud.danio(); this.apagadas.golpe();
    this.audio.impactoCarne();
    this.camAv.sacudir(tipo === 'sismo' || tipo === 'aplastar' ? 0.9 : 0.4);
    if (desde) {
      const dx = this.jugador.pos.x - desde.x, dz = this.jugador.pos.z - desde.z, l = Math.hypot(dx, dz) || 1;
      const k = tipo === 'barrido' || tipo === 'aplastar' ? 11 : 5;
      this.jugador.vel.x += dx / l * k; this.jugador.vel.z += dz / l * k;
      if (k > 6) this.jugador.vel.y = 4;
    }
    if (this.jugador.montado) { this._desmontar(); this.hud.aviso('¡El poni se encabrita!', 1.4); this.audio.relincho(); }
    if (!['orbe', 'flecha', 'mordisco', 'fuego', 'lava'].includes(tipo) && !this.jugador.habilidad) { this.jugador.ataque = null; this.jugador.aturdido = tipo === 'tajo' ? 0.25 : 0.45; } // una habilidad no se corta
    this.j.iframes = Math.max(this.j.iframes, 0.25);
    if (this.j.muerto) this._muerte();
  }

  // Grado de armadura que pide el sitio donde está el héroe (nivel.js)
  _pide() {
    if (this.cripta.dentro) return this.cripta.pide(); if (this.fase) return PIDE.reino.cumbre;
    const r = this._zona(this.jugador.pos.x, this.jugador.pos.z); return r ? pideEn(this._lugar(), r.id) : 0;
  }

  // El ataque ha caído en plena esquiva: los enemigos se ralentizan y el siguiente tajo es un contraataque
  _esquivaPerfecta() {
    this.tEsquiva = 0; // una por esquiva
    esquivaPerfecta(this.j);
    this.tLento = AJUSTES.tiempoLento;
    const p = this.jugador.pos;
    this.vfx.destello(this._v1.set(p.x, p.y + 1.2, p.z), '#ffffff', 2.6);
    this.audio.cristal(3);
    this.hud.aviso('¡Esquiva perfecta! Contraataca', 1.2);
  }

  // Número de daño sobre el enemigo
  _numeroDano(e, dano, critico, fuente) { this._numero(e, String(Math.round(dano)), critico ? 'av-critico' : fuente === 'quema' ? 'av-quema' : fuente === 'trueno' ? 'av-trueno' : ''); }
  _numero(e, txt, clase) {
    const v = this._vNum || (this._vNum = new THREE.Vector3());
    v.set(e.pos.x, e.pos.y + Math.min(3.2, e.modelo.userData.altura * 0.85), e.pos.z).project(this.camara);
    if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return;
    const r = this.renderer.domElement.getBoundingClientRect();
    this.hud.numero(r.left + (v.x * 0.5 + 0.5) * r.width + (Math.random() - 0.5) * 34, r.top + (0.5 - v.y * 0.5) * r.height, txt, clase);
  }

  _ganarEcos(motivo, mult = 1) {
    const n = ganarEcos(this.partida, Math.round((typeof motivo === 'number' ? motivo : AJUSTES.ecos[motivo] || 0) * mult));
    const listos = hayMejoraDisponible(this.partida);
    this.hud.ecosListos(listos);
    if (listos && !this._avisoEcos) { this._avisoEcos = true; this.hud.aviso('Tienes ecos para una mejora: descansa en una hoguera', 3.5); }
    return n;
  }

  _muerte() {
    this.estado = 'muerto';
    this.fijado = null;
    this._desmontar();
    this.jugador.morir();
    this.hud.aviso('Has caído…', 3); const consejo = consejoCaida(this.partida, this._pide());
    this.hud.velo(true);
    this.audio.error();
    setTimeout(() => {
      if (!this.activo) return;
      descansar(this.j);
      if (this.cripta.dentro) { this.hud.aviso(this.cripta.revivir(), 2.5); this.hud.velo(false); this.estado = 'juego'; this.guardar(); return; }
      const h = this.partida.ultimaHoguera && this.mundo.hogueras.find(q => q.id === this.partida.ultimaHoguera);
      const s = h && (!this.partida.prologo || this._lugar() !== 'reino') ? { x: h.x + 3, z: h.z + 3 } : this._salida();
      if (this.fase) this._reiniciarJefe();
      this._revivirEnemigos(); this.prologo.sincronizar();
      this.jugador.colocar(s.x, s.z, this.jugador.yaw);
      this.jugador.ataque = null; this.jugador.aturdido = 0;
      this.camAv._inicializada = false;
      this.hud.velo(false);
      this.estado = 'juego';
      this.hud.aviso(this.partida.prologo ? 'Te levantas otra vez. Aún no ha acabado' : h ? 'Despiertas junto a la ' + h.nombre : this._mapa().despierta || 'Despiertas a las puertas de la Ciudadela', 2.5);
      if (consejo) setTimeout(() => { if (this.activo && this.estado === 'juego') this.hud.aviso(consejo, 5); }, 2700);
      this.guardar();
    }, 2600);
  }

  _revivirEnemigos() {
    const jefe = this.jefe;
    this._poblarEnemigos();
    if (jefe && !this.jefe && !this.partida.jefeDerrotado && sellosActivos(this.partida) >= 3) this._crearJefe();
  }

  alMorirEnemigo(e) {
    if (this.fijado === e) this.fijado = null;
    if (e.tipo === 'guardian') { this._victoria(); return; }
    ganarEsencia(this.j, 'muerte');
    const n = this._ganarEcos(e.def.bestia ? e.def.ecos : (e.campeon && e.tipo !== 'dragon') || e.capitan ? 'campeon' : e.tipo, (this.ciclo.esNoche && !this.cripta.dentro ? AJUSTES.ecosNoche : 1) * DIFICULTADES[this.dificultad].ecos);
    this._numero(e, `+${n} ❖`, 'av-eco');
    this._trofeo(e); this.cotos.alMorir(e, this._pide());
    if (e.sello) { this._jefeSelloVencido(e); return; }
    if (this.cripta.dentro) { this.cripta.alMorir(e); return; }
    if (e.def.bestia) { this._bestiaMuerta(e); return; }
    const av = avanzarEncargo(this.partida, e.tipo);
    if (av) this._avisoEncargo(av);
    if (e.tipo === 'dragon' && !this.partida.reliquias.includes('escama')) {
      this.partida.reliquias.push('escama');
      recalcularJugador(this.j, this.partida, this.personaje);
      setTimeout(() => { if (this.activo) this.hud.aviso(`${RELIQUIAS.escama.nombre}: ${RELIQUIAS.escama.desc.toLowerCase()}`, 4); }, 3500);
    }
    if (this.apagadas.alMorir(e)) { this.hitStop = 0.16; return; }
    if (e.campeon) {
      this.partida.campeones.push(e.campeon);
      this.audio.sello();
      const tr = trofeoDe(e.campeon);
      this.hud.region('Campeón derrotado', e.nombre);
      if (tr) setTimeout(() => { if (this.activo) this.hud.aviso(`Te llevas ${tr.trofeo}: Bruno, el herrero, ${tramo(this.partida) >= 2 ? 'puede grabarte una runa con él' : 'sabrá qué hacer con él cuando vuelva'}`, 4.5); }, 3800);
      this.hitStop = 0.16;
      this.guardar();
    }
  }

  // Armas que se encuentran o se arrebatan (familias ya apuntadas en el arsenal, o por apuntar): a la mano, si son mejores, y se dice cuáles
  _estrenarArmas(l, espera = 0) {
    const p = this.partida, h = this.personaje, tipo = armaDe(p, h); if (!l.length) return; for (const t of l) conseguir(p, t);
    if (l.includes(armaPuesta(p, h))) this._vestirHeroe(); recalcularJugador(this.j, p, h); this.guardar();
    l.forEach((t, i) => setTimeout(() => { if (this.activo) this.hud.aviso(`⚔️ ${nombreArma(t, tipo)} (${FAMILIAS[t].grado}): ${textoArma(t)}`, 5); }, espera + i * 5400));
  }
  // Lo que deja para el arsenal (arsenal.js), y lo que devuelve el arma a quien la lleva
  _trofeo(e) {
    const j = this.j, r = !e.secuaz && ganarTrofeo(this.partida, e.tipo, e.clave);
    if (j.botin && !j.muerto && j.vida < j.vidaMax) { j.vida = Math.min(j.vidaMax, j.vida + j.botin); const p = this.jugador.pos; this.vfx.emitir(p.x, p.y + 1.2, p.z, { n: 8, color: '#ff4a5e', vel: 0.6, subida: 1.2, vida: 0.7, tam: 0.22, dispersion: 0.5 }); }
    if (!r) return;
    const l = new THREE.Vector3().copy(e.pos); l.y += 1.1; this._numero({ ...e, pos: l }, `+${r.n} ${TROFEOS[r.id].icono}`, 'av-eco');
    if (r.lista.length) setTimeout(() => { if (this.activo) this.hud.aviso(`Ya tienes trofeos para forjar las armas ${FAMILIAS[r.lista[0]].de}: habla con quien arma a tu gremio`, 4.2); }, 1600);
  }

  // Barra grande del campeón que te esté atacando (la del Guardián manda)
  _barraCampeon() {
    if (this.fase) return;
    if (this.estado === 'cine') { if (this._campeonVisto) this.hud.jefe(null); this._campeonVisto = null; return; }
    const p = this.jugador.pos;
    const e = this.enemigos.lista.find(q => (q.campeon || q.sello || q.capitan) && !q.muerto && !['patrulla', 'dormido', 'nace'].includes(q.estado) && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < (q.sello ? 80 : 48));
    if (e) this.hud.jefe(e.nombre, e.vida / e.vidaMax, !!e.sello && !['quemado', 'cuajada', 'quebrado'].includes(e.estado) && !(e.tipo === 'velador' && this.cripta.fuego > 0));
    else if (this._campeonVisto) this.hud.jefe(null);
    if (e && this._campeonVisto !== e && !e.sello) this.audio.grunido();
    this._campeonVisto = e || null;
  }

  // ---------------------------------------------------------------------------
  // Jefes de los Sellos (jefes.js, jefes-ia.js)
  // ---------------------------------------------------------------------------
  // Un Sello con su prueba hecha: brilla, o despierta al jefe que lo guarda
  _pruebaResuelta(s) {
    const J = JEFES[s]; if (!J) { this.activarSello(s); return; }
    this.audio.sello(); this.guardar(); this.compas.prever(s);
    const e = this._crearJefeSello(s), planos = ESCENAS[J.escena];
    e.estado = 'nace'; e.tEstado = 0.6 - duracion(planos[0].texto); // sale en el segundo plano
    this.enemigos.duelo = e; // las criaturas de alrededor se apartan ya
    this._escenaJefe(e, J, planos, () => { if (!e.muerto && e.estado === 'nace') { e.estado = 'dormido'; e.tEstado = 0; } this.enemigos.duelo = null; });
  }

  // La escena que presenta a un jefe: los planos con `jefe` se encuadran donde esté, visto desde el héroe (`lejos`: más atrás)
  _escenaJefe(e, J, planos, alFin) {
    const P = this.jugador.pos, dx = P.x - e.pos.x, dz = P.z - e.pos.z, l = Math.hypot(dx, dz) || 1, X = dx / l, Z = dz / l, H = J.alto, K = J.plano || 1, L = J.lejos || 1; e.yaw = Math.atan2(dx, dz);
    const con = g => { // el plano, girado g alrededor suyo
      const s = Math.sin(g), c = Math.cos(g), U = X * c + Z * s, V = Z * c - X * s, pto = (a, b, h) => [e.pos.x + U * a + V * b, e.pos.z + V * a - U * b, h];
      return p => (p.lejos ? { ...p, de: pto(24 * L, 4, 5.5 * L), a: pto(17 * L, 2.5, 3.4 * L), mira: pto(0, 0, 3), miraA: pto(0, 0, H) } : { ...p, de: pto(15 * K, 6 * K, 2.2), a: pto(12.5 * K, 1.5 * K, 2.8 * K), mira: pto(0, 0, 1.5), miraA: pto(0, 0, H) });
    };
    // en una mazmorra, desde donde no lo tape un pilar
    const libre = p => { let m = null, n = -1; for (const g of this.cripta.dentro ? [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1] : [0]) { const q = con(g)(p), v = this.cripta.dentro ? this._seVe(q) : 1; if (v > n + 0.01) { m = q; n = v; } if (v >= LIBRE) break; } return m; };
    this._escena(planos.map(p => (p.jefe ? libre(p) : p)), alFin);
  }

  _crearJefeSello(s) {
    const J = JEFES[s]; this.mundo._actualizarTotems(this.partida, 0);
    const [x, z] = s === 'bastion' ? [FRAGUA.x, FRAGUA.z] : s === 'bosque' ? lejosDelHaz([[-182, 33], [-170, 10], [-195, 11], [-169, 30], [-195, 30]], this.mundo.tramosHaz()) : [158, -38];
    const e = this.enemigos.crear(J.tipo, x, z); e.yaw = Math.atan2(this.jugador.pos.x - x, this.jugador.pos.z - z);
    return e;
  }

  // Lo que cuenta el jefe mientras pelea
  _sucesoJefe(e, que, n) {
    const s = e.sello, J = JEFES[s], di = (t, d = 3.2) => this.hud.aviso(t, d);
    if (que === 'despierta') { this.mundo.duelo = s; this.hud.region(J.nombre, J.lema); this.audio.setAmbiente({ tension: 1 }); this.camAv.sacudir(0.9); }
    else if (que === 'duerme') { this.mundo.duelo = null; this.hud.jefe(null); this.audio.setAmbiente({ tension: 0 }); di(J.duerme || `${J.nombre.split(',')[0]} vuelve a su letargo`); }
    else if (que === 'duro') di(J.duro, 4);
    else if (que === 'herido') { this.hitStop = 0.14; this.camAv.sacudir(1); this.audio.cristal(3); di(J.herido, 3.4); }
    else if (que === 'crece') di(J.crece, 2.8);
    else if (que === 'llama') { this.camAv.sacudir(0.6); di(s === 'cripta' ? 'Orvan levanta a los que velaba' : '¡Gromak llama a los suyos!', 2.6); }
    else if (que === 'soplo') di('Orvan alza la espada: interrúmpelo con fuego, o aléjate del frío', 2.4);
    else if (que === 'canta') { this.fijado = null; di(n === 1 ? 'Ondina canta: mira de qué cristal sale la luz' : `Ondina canta ${n} notas: recuerda el orden de los cristales`, 3); }
    else if (que === 'responde') di(n === 1 ? '¡Dispara la Lanza a ese cristal!' : '¡Responde a los cristales en el mismo orden!', 3);
    else if (que === 'fallo') { this.audio.error(); di('Esa no era la nota… Volverá a cantar'); }
    else if (que === 'tarde') { this.audio.error(); di('La canción se apaga… Volverá a cantar'); }
  }

  _jefeSelloVencido(e) {
    const J = JEFES[e.sello], r = RELIQUIAS[J.reliquia];
    this.mundo.duelo = null; this.hitStop = 0.2; this.j.iframes = 99; this.audio.sello(); this.audio.setAmbiente({ tension: 0 });
    if (!this.partida.reliquias.includes(J.reliquia)) { this.partida.reliquias.push(J.reliquia); recalcularJugador(this.j, this.partida, this.personaje); }
    this.hud.region(J.fin, J.finLema); this.hud.aviso(`${r.nombre}: ${r.desc.charAt(0).toLowerCase() + r.desc.slice(1)}`, 4.2);
    if (e.sello === 'cripta') { this.cripta.vencido(); return; }
    this._trasJefe = { s: e.sello, t: 4.4 }; // deja verlo caer antes de que brille el Sello
  }

  // ---------------------------------------------------------------------------
  // Jefe final
  // ---------------------------------------------------------------------------
  _comprobarJefe(dt) {
    this._barraCampeon();
    if (this._trasJefe && this.estado === 'juego' && (this._trasJefe.t -= dt) <= 0) { const { s } = this._trasJefe; this._trasJefe = null; this.activarSello(s); return; }
    const e = this.jefe;
    if (!e || e.muerto) return;
    const a = this.mundo.arena;
    const d = Math.hypot(this.jugador.pos.x - a.x, this.jugador.pos.z - a.z);
    if (!this.fase && d < a.r - 3 && this.estado === 'juego') {
      this.fase = 'jefe';
      this._desmontar();
      e.estado = 'transicion'; e.tEstado = 0;
      this.mundo.cerrarArena(true);
      this.audio.rugido();
      this.audio.setAmbiente({ tension: 1 });
      this.camAv.sacudir(1);
      this.hud.region('Guardián Colosal del Umbral', 'Custodio de la grieta');
      this._cargarMaestros(); this._subirAliados(a);
      const s = secretos(this.partida); // lo que contaron los gremios
      if (s.length) setTimeout(() => { if (this.activo && this.fase === 'jefe') this.hud.aviso('Los gremios pelean contigo: ' + s.map(c => `${SECRETOS[c].icono} ${SECRETOS[c].corto}`).join(' · '), 5.5); }, 4200);
      this.guardar();
    }
    if (this.fase) this.hud.jefe('Guardián Colosal del Umbral', e.vida / e.vidaMax, e.invulnerable);
  }

  // Con los doce votos (corro.js), los otros tres dejan la plaza y pelean a tu lado
  async _subirAliados(a) {
    if (!acompanan(this.partida)) return; const l = await this.aliados.traer(); if (!this.activo || !this.fase || !this.jefe || this.jefe.muerto) return;
    const J = this.jugador.pos, b = Math.atan2(J.x - a.x, J.z - a.z), A = this.aliados; this.compas.quitarTodos(); A.pega = CIMA; A.sinNav = true;
    A.limite = p => { const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz), R = a.r - 1; if (d > R) { p.x = a.x + dx / d * R; p.z = a.z + dz / d * R; } };
    A.poner(l, [-0.22, 0.22, 0.42].map(k => ({ x: a.x + Math.sin(b + k) * (a.r - 3), z: a.z + Math.cos(b + k) * (a.r - 3), mira: [a.x, a.z] }))); A.pelear(true);
    for (const c of A.lista) this.vfx.emitir(c.pos.x, c.pos.y + 1, c.pos.z, { n: 30, color: c.color, vel: 2.4, subida: 1.6, vida: 0.9, tam: 0.28, dispersion: 0.8 });
    setTimeout(() => { if (this.activo && this.fase) { const t = 'Dijeron doce que sí. Nosotros también.'; this.hud.aviso(`${NOMBRE[l[0].id]}: «${t}»`, 3.4); this.audio.voz('aliado', t, VOZ_HEROE[l[0].id], { volumen: 0.45 }); } }, 1800);
  }

  faseJefe(n) {
    if (n === 3) { this.audio.rugido(); this.camAv.sacudir(1.2); this.hud.aviso('¡El Guardián se resquebraja! Caen rocas de la grieta y sus ondas vienen de dos en dos', 4); return; }
    if (n !== 2 || !this.jefe) return;
    this.fase = 'jefe2';
    this.jefe.invulnerable = true;
    this.audio.rugido();
    this.camAv.sacudir(1.2);
    this._patch(ATM_TORMENTA);
    const c = this._enlaces = ayudas(this.partida).enlaces;
    this.mundo.crearEnlaces(this.jefe, c);
    this.hud.aviso(`¡El Guardián invoca la tormenta! Destruye los ${c === 2 ? 'dos' : 'tres'} Cristales de Enlace`, 4.5);
  }

  _resultadoEnlace(r) {
    this.camAv.sacudir(0.3);
    this.hitStop = 0.06;
    if (r === 'roto' && this.jefe) {
      this.jefe.invulnerable = false;
      this.jefe.estado = 'aturdido'; this.jefe.tEstado = 0; this.jefe.tAturdido = 6;
      this.audio.impactoMetal(true);
      this.hud.aviso('¡El escudo se ha quebrado! El Guardián está expuesto', 3);
    } else if (r === 'destruido') this.hud.aviso(`Cristal de Enlace destruido (${this._enlaces - this.mundo.enlaces.length}/${this._enlaces})`, 1.8);
  }

  _reiniciarJefe() {
    if (this.aliados.lista.length) { this.aliados.quitar(); this.compas.sincronizar(); }
    this.mundo.quitarEnlaces();
    this.mundo.cerrarArena(false);
    this.hud.jefe(null);
    if (this.fase === 'jefe2') { this._patch(ATM_BASE); this.ciclo.ponerHora(this.partida.hora); }
    this.fase = null;
    this.audio.setAmbiente({ tension: 0 });
  }

  _victoria() {
    this.partida.jefeDerrotado = true;
    if (this.aliados.lista.length) { const l = this.aliados.lista.map(c => ({ x: c.pos.x, z: c.pos.z, mira: [this.mundo.arena.x, this.mundo.arena.z] })); this.aliados.pelear(false, l); this.compas.sincronizar(); } // vuelven a la plaza para el final
    this.fase = null;
    this.mundo.quitarEnlaces();
    this.mundo.cerrarArena(false);
    this.hud.jefe(null);
    this.audio.setAmbiente({ tension: 0 });
    this.audio.victoria();
    this.jugador.celebrar(6);
    this._patch(ATM_ALBA); this._huboAlba = true;
    this.ciclo.ponerHora(ATM_ALBA.atmosphere.timeOfDay); this._nocheAntes = false;
    const pt = this.mundo.portal;
    this.pilares.final = this.vfx.pilarSello(new THREE.Vector3(pt.x, pt.y, pt.z), new THREE.Vector3(pt.x, pt.y, pt.z), '#ffe08a');
    this.guardar();
    this.estado = 'cine';
    this.hud.cine(true);
    const base = new THREE.Vector3(pt.x, this.mundo.cimaY, pt.z);
    this.camAv.iniciarCinematica(new THREE.Vector3(pt.x + 38, this.mundo.cimaY + 22, pt.z + 70), base.clone().setY(base.y + 26), 2.6, 3.2);
    this._alFinCine = () => this._epilogo();
  }

  // El final: la plaza al amanecer, con todos. Se queda uno allí, y desde allí sigue explorando.
  _epilogo() {
    this.aliados.quitar();
    const h = PLAZA.heroe;
    this.jugador.colocar(h.x, h.z, h.yaw); this.camAv.yaw = h.yaw + Math.PI; this.camAv.pitch = 0.2;
    this._poblarCiudad(); this.vecinos.reunir(PLAZA); this.gente.reunir(PUBLICO); this.ciclo.ponerHora(ATM_ALBA.atmosphere.timeOfDay);
    this._pisarRegion(this._zona(h.x, h.z)); this.guardar();
    this._fiesta = 0;
    this._escena(escenaFinal(this._ponerMaestrosPlaza(), this.compas.plaza()), () => {
      const p = this.partida, min = Math.floor(p.tiempoJuego / 60), k = Object.keys(ENCARGOS);
      this._fiesta = null;
      this.estado = 'pausa';
      this._soltarPuntero();
      this.hud.panel('El Umbral ha sido sellado', `<p style="text-align:center">El amanecer baña el reino por primera vez en siglos. Gracias por jugar.</p>
        <p style="text-align:center">Tiempo: <b>${min} min</b> · Dificultad: <b>${DIFICULTADES[this.dificultad].nombre}</b> · Encargos: <b>${k.filter(q => p.encargos[q].estado === 'cobrado').length + favoresHechos(p)}/${k.length + Object.keys(FAVORES).length}</b><br>
        Reliquias: <b>${p.reliquias.length}/${Object.keys(RELIQUIAS).length}</b> · Campeones: <b>${p.campeones.length}/${Object.keys(CAMPEONES).length}</b></p>`, [
        { texto: 'Seguir explorando', accion: () => this.reanudar() },
        { texto: 'Volver al título', secundario: true, accion: () => this.salir() }
      ]);
    });
  }
  // Quienes dirigen los gremios que han dado su marca, para la plaza: se piden al empezar el combate final
  _cargarMaestros() {
    this._maestrosFinal = this._maestrosFinal || {};
    for (const c of secretos(this.partida)) { const h = GENTE_VALLE.find(q => q.id === GREMIOS[c].maestro.id); VOCES[h.id] = h.voz; cargarModelo('conjunto_' + h.viste).then(d => { if (d && this._maestrosFinal) this._maestrosFinal[c] = d; }); }
  }
  // Los coloca y devuelve de qué gremios han venido
  _ponerMaestrosPlaza() {
    this._quitarMaestros();
    const l = Object.keys(MAESTROS_FINAL).filter(c => this._maestrosFinal && this._maestrosFinal[c]);
    this._enPlaza = l.map(c => {
      const q = MAESTROS_FINAL[c], m = new ModeloAnimado(this._maestrosFinal[c]);
      m.raiz.position.set(q.x, this.E.alturaEn(this.esc, q.x, q.z), q.z); m.raiz.rotation.y = q.yaw; m.raiz.userData.recorte = { radio: 1.4, alto: 1.2, distancia: 80 };
      m.reproducir('Idle'); m.actualizar(Math.random() * 3); this.scene.add(m.raiz); return m;
    });
    return l;
  }
  _quitarMaestros() { for (const m of this._enPlaza || []) { this.scene.remove(m.raiz); m.destruir(); } this._enPlaza = null; }

  // Una hoguera apagada vuelve a arder: es una más, y se despierta en ella
  _hogueraEncendida(h) {
    const n = APAGADAS.length - apagadas(this.partida).length;
    descansar(this.j); this._ganarEcos(h.ecos); this.audio.sello(); this.hitStop = 0.12;
    this.hud.region(h.nombre, `Arde otra vez · ${n}/${APAGADAS.length}`);
    setTimeout(() => { if (this.activo && this.estado === 'juego') this.hud.aviso(`«${h.piedra}»`, 5); }, 4200);
    this.guardar();
  }
  // Las doce, de noche, junto al Ermitaño
  _nocheDeLasDoce() {
    this.hud.cerrarPanel(); this.vecinos.reunir(null); this.gente.reunir(null); acabarDoce(this.partida);
    this.jugador.colocar(105.5, 123.5, 2.4); this.camAv.yaw = 2.6; this.camAv.pitch = 0.2;
    this.ciclo.ponerHora(21.2); this._nocheAntes = true; this._faros = true;
    this._escena(ESCENAS.doce, () => { this._faros = false; this.obtenerReliquia('llama'); });
  }

  // Fuegos de fiesta sobre las casas
  _actualizarFiesta(dt) {
    if (this._fiesta == null || (this._fiesta -= dt) > 0) return;
    this._fiesta = 0.45 + Math.random() * 0.5;
    const x = (Math.random() - 0.5) * 44, z = 138 + Math.random() * 22, y = this.E.alturaEn(this.esc, x, z) + 15 + Math.random() * 9, color = ['#ffd36a', '#ff8a5a', '#8fe0ff', '#b8f08a', '#f0a8ff'][Math.random() * 5 | 0];
    this.vfx.emitir(x, y, z, { n: 46, color, vel: 5.5, vida: 1.5, tam: 0.5 });
  }

  // ---------------------------------------------------------------------------
  // Sellos y cinemáticas
  // ---------------------------------------------------------------------------
  _crearPilar(s) {
    const b = this.mundo.altarSellos[s], pt = this.mundo.portal;
    this.pilares[s] = this.vfx.pilarSello(new THREE.Vector3(b.x, b.y, b.z), new THREE.Vector3(pt.x, pt.y, pt.z), COLOR_SELLO[s]);
  }

  activarSello(s) {
    if (this.partida.sellos[s]) return;
    this.partida.sellos[s] = true;
    ganarEsencia(this.j, 'sello');
    this._ganarEcos('sello');
    this.j.vida = this.j.vidaMax;
    this._crearPilar(s);
    this.audio.sello();
    this.guardar();
    const b = this.mundo.altarSellos[s], pt = this.mundo.portal;
    const dx = b.x - pt.x, dz = b.z - pt.z, l = Math.hypot(dx, dz) || 1;
    // de espaldas al portal y algo de lado: se ve la base del pilar y el arco que parte hacia el norte
    const hacia = new THREE.Vector3(b.x + dx / l * 55 + dz / l * 22, b.y + 20, b.z + dz / l * 55 - dx / l * 22);
    const mirar = new THREE.Vector3(b.x + (pt.x - b.x) * 0.12, b.y + 32, b.z + (pt.z - b.z) * 0.12);
    this.estado = 'cine';
    this.fijado = null;
    this.hud.cine(true);
    this.j.iframes = 99;
    this.camAv.iniciarCinematica(hacia, mirar, 1.6, 3.0);
    const n = sellosActivos(this.partida);
    this._alFinCine = () => {
      this.hud.region(NOMBRE_SELLO[s] + ' reactivado', `${ICONO_SELLO[s]}  ${n}/3 sellos`);
      this.compas.encuentro(s, () => { if (n >= 3) this._abrirUmbral(); });
    };
  }

  _abrirUmbral() {
    this.mundo.abrirUmbral(cimaAbierta(this.partida));
    if (!this.jefe && !this.partida.jefeDerrotado) this._crearJefe();
    this.audio.carga();
    const a = pasoActual(this.partida), n = a ? a.n : CAPITULOS.length - 1, cap = CAPITULOS[n];
    this._capVisto = n; this._escenaCap = true; // la apertura del Arco es ya la escena del capítulo que empieza
    this._tDecidir = 1.2; this._escena([...ESCENAS.arco, ...escenaDe(n, claseDe(this.personaje)).slice(-2)], () => { this.hud.region('Capítulo ' + cap.num, cap.nombre); this.hud.destelloObjetivo(); this.guardar(); });
  }

  _finCine() {
    this.hud.cine(false);
    this.estado = 'juego';
    this.j.iframes = 0.5;
    const f = this._alFinCine; this._alFinCine = null;
    if (f) f();
  }

  obtenerReliquia(r) {
    const info = RELIQUIAS[r];
    recalcularJugador(this.j, this.partida, this.personaje);
    this._ganarEcos('cofre');
    this.hud.region(info.nombre, info.desc);
    this.guardar();
  }

  // ---------------------------------------------------------------------------
  // Hogueras e interacción
  // ---------------------------------------------------------------------------
  _usar() {
    const obj = this._interactuable();
    if (!obj) return;
    if (obj.tipo === 'cripta') { this.cripta.usar(obj); return; }
    if (obj.tipo === 'prologo') { this.prologo.usar(obj); return; }
    if (obj.tipo === 'companero') { this.compas.usar(obj); return; }
    if (obj.tipo === 'puerta') { this._cruzar(obj); return; }
    if (obj.tipo === 'cerrada') { this.audio.error(); this.hud.aviso(obj.dice, 3.4); return; }
    if (obj.tipo === 'vecino') { this._hablar(obj.id); return; }
    if (obj.tipo === 'poni') { this._montar(); return; }
    if (obj.tipo === 'favor') { this.favores.usar(obj, this.jugador.pos); return; }
    if (obj.tipo === 'gente') { if (favorDe(this.partida, obj.h.id)) this._favor(obj.h); else if (obj.h.comercio) this._comerciar(obj.h); else this._decir(obj.h, true); return; }
    if (obj.tipo === 'oveja') { this.pastoreo.llamar(obj.o, this.jugador.pos); this.hud.aviso('La oveja te sigue: llévala al corral del molino', 2.4); return; }
    if (obj.tipo === 'saco') {
      const av = avanzarEncargo(this.partida, 'saco', obj.i);
      this.audio.ui(); this.vfx.emitir(obj.x, this.E.alturaEn(this.esc, obj.x, obj.z) + 0.6, obj.z, { n: 30, color: '#ffe08a', vel: 3, subida: 2, vida: 0.9, tam: 0.25 });
      if (av) this._avisoEncargo(av);
      return;
    }
    if (obj.tipo === 'apagada') { this.apagadas.usar(obj, this.jugador.pos); return; }
    if (obj.tipo === 'hoguera') this._hoguera(obj.h);
    else this.mundo.usar(obj, this.partida, this.j);
  }

  _interactuable() {
    if (this.cripta.dentro) return this.cripta.interactuable(this.jugador.pos);
    const p = this.jugador.pos, m = this.mundo.interactuable(p, this.partida), v = this.vecinos.cerca(p), E = '<span class="av-tecla">E</span> ';
    const pr = this.prologo.interactuable(p); if (pr) return pr;
    if (v) return { tipo: 'vecino', id: v.id, texto: E + 'Hablar con ' + corto(v.id) };
    const s = sacosPendientes(this.partida).find(q => Math.hypot(q.x - p.x, q.z - p.z) < 2.6);
    if (s) return { tipo: 'saco', i: s.i, x: s.x, z: s.z, texto: E + 'Recoger el saco de grano' };
    const o = this.pastoreo.cerca(p);
    if (o) return { tipo: 'oveja', o, texto: E + 'Llamar a la oveja' };
    const co = !this.jugador.montado && !this.fase && this.compas.interactuable(p), d = q => Math.hypot(q.x - p.x, q.z - p.z);
    if (co && !(m && (m.tipo !== 'hoguera' || d(m.h) < d(co.c)))) return co; // a la hoguera se llega desde más lejos: manda lo que esté más cerca
    if (m) return m;
    const pt = this._puerta(p); if (pt) return pt;
    const a = this.apagadas.interactuable(p) || this.cripta.interactuable(p);
    if (a) return a;
    const g = !this.jugador.montado && this.gente.cerca(p, 2.3);
    const fv = this.favores.interactuable(p); if (fv) return fv;
    const pide = !this.jugador.montado && ((g && favorDe(this.partida, g.id) && g) || this.gente.cerca(p, 3.2, h => favorDe(this.partida, h.id)));
    if (pide) return { tipo: 'gente', h: pide, texto: E + 'Hablar con ' + pide.nombre.split(',')[0] };
    if (g && g.comercio) return { tipo: 'gente', h: g, texto: E + ({ puesto: 'Comprar a ', forjador: 'Trabajar con ' }[g.comercio] || 'Pedir una runa a ') + g.nombre.split(',')[0] };
    if (g && !(this._dicho && this._dicho.h === g) && frase(g.id, this.partida)) return { tipo: 'gente', h: g, texto: E + 'Hablar con ' + g.nombre.split(',')[0] };
    if (this.poni && !this.jugador.montado && this.poni.distancia(p) < PONI.cerca) return { tipo: 'poni', texto: E + 'Montar' };
    return null;
  }

  // ---- La gente de la Ciudadela (js/ciudadanos.js) ----
  // Sus modelos llegan de uno en uno con el juego en marcha: no alargan la carga
  async _cargarGente() {
    if (this._cargandoGente) return; this._cargandoGente = true;
    for (const k of this._modelosDeGente()) {
      const m = await cargarModelo(k).catch(() => null);
      if (!this.activo) return;
      if (!m) continue;
      const tex = new Set(); m.scene.traverse(o => { if (o.material) for (const q of Object.values(o.material)) if (q && q.isTexture) tex.add(q); });
      for (const t of tex) { this.renderer.initTexture(t); await new Promise(r => setTimeout(r, 40)); if (!this.activo) return; }
      this._modelosGente[k] = m; this._poblarCiudad();
    }
  }
  _modelosDeGente() { return new Set(CIUDADANOS.map(c => c.modelo)); }
  // Pone a los que ya han vuelto según la historia y quita a los que aún no
  _poblarCiudad() {
    this._tramoGente = tramo(this.partida); this._dichos = {};
    const p = this.partida, l = presentes(p, this.nivelCalidad === 'baja' ? 5 : 99, Object.values(FAVORES).map(d => d.quien).filter(id => favorDe(p, id) || this._seQuedan.has(id)), ausentes(p)), g = this.gente;
    for (const h of [...g.lista]) if (!h.favor && !l.some(c => c.id === h.id)) g.quitar(h.id);
    for (const c of l) if (this._modelosGente[c.modelo] && !g.lista.some(h => h.id === c.id)) g.poner({ ...c, datos: this._modelosGente[c.modelo] });
  }
  _actualizarGente(dt) {
    if (this._tramoGente !== tramo(this.partida)) this._poblarCiudad();
    if ((this._tPeligros = (this._tPeligros || 0) - dt) <= 0) { this._tPeligros = 0.3; this._peligros = this.enemigos.lista.filter(e => !e.muerto).map(e => e.pos); }
    const p = this.jugador.pos;
    this.gente.actualizar(dt, { pos: this.foco && !this.gente.reunidos ? this.camara.position : p, camara: this.camara, noche: this.ciclo.esNoche, peligros: this._peligros });
    // al pasar a su lado dicen algo, sin tener que parar
    const d = this._dicho;
    if (d && ((d.t -= dt) <= 0 || d.h.dentro || Math.hypot(d.h.x - p.x, d.h.z - p.z) > 9)) this._dicho = null;
    if (!this._dicho && this.estado === 'juego' && !(this._tPelea > 0)) {
      const h = this.gente.cerca(p, 3.2);
      if (h && h.estado !== 'huye' && !(this._dichos[h.id] && this.gente.t - this._dichos[h.id].t < 45)) this._decir(h, false);
    }
    const q = this.estado === 'juego' && this._dicho, v = this._v2;
    if (!q) { this.hud.dicho(null); return; }
    v.set(q.h.x, q.h.y + 2.15, q.h.z).project(this.camara);
    if (v.z > 1) { v.x = 0; v.y = 0; } // a la espalda de la cámara: en el centro
    const r = this.renderer.domElement.getBoundingClientRect();
    this.hud.dicho(q.h.nombre, q.texto, r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height);
  }
  // Lo que suena alrededor: la fuente, el mercado (según la hora y cuánta gente haya vuelto), las hogueras, los grillos
  _actualizarSonidos(dt) {
    const L = this.audio.lugares; if (!L) return;
    if (this._sonidosDe !== L) { this._sonidosDe = L; for (const s of SONIDOS) L.poner({ ...s }); L.poner({ id: 'grillos', tipo: 'grillos', volumen: 0.16, k: 0 }); for (const h of this.mundo.hogueras) L.poner({ id: 'f-' + h.id, tipo: 'fuego', x: h.x, z: h.z, alcance: 17, volumen: 0.5 }); L.preparar(['martillo', 'campana']); }
    if ((this._tSonidos = (this._tSonidos || 0) - dt) <= 0) {
      this._tSonidos = 0.5; const n = this.ciclo.esNoche, g = gentio(this.partida, n, this._tPelea > 0);
      L.nivel('cascada', this.partida.sellos.cascada ? 1 : 0.16); // casi muda hasta que recuperas su Sello
      L.nivel('gentio_mercado', g); L.nivel('gentio_plaza', g); L.nivel('grillos', n && !this.fase && !(this._tPelea > 0) && !['cumbre', 'agujas', 'bastion'].includes(this.regionActual && this.regionActual.id) ? 1 : 0);
    }
    for (const q of L.voces.keys()) { const h = this.gente.lista.find(x => x.id === q); if (h) L.mover(q, h.x, h.z); }
    const v = this.camara.getWorldDirection(this._v2), p = this.foco ? this.camara.position : this.jugador.pos;
    L.actualizar({ x: p.x, z: p.z, rumbo: Math.atan2(v.x, v.z) });
  }
  // La campana de la torre avisa del anochecer y del alba
  _campanas(n) { for (let i = 0; i < n; i++) setTimeout(() => { if (this.activo && this.audio.lugares && this.estado !== 'titulo') this.audio.lugares.sonar('campana', { ...CAMPANARIO, alcance: 230, volumen: 0.5, eco: 0.3 }); }, i * 2300); }

  _decir(h, parar) {
    const s = this._dichos[h.id] || (this._dichos[h.id] = { n: 0 }), k = favorDe(this.partida, h.id);
    this._dice(h, k && this.partida.favores[k].estado === 'disponible' ? FAVORES[k].gancho : frase(h.id, this.partida, s.n++), parar);
  }
  _dice(h, texto, parar) {
    if (!texto) return; const s = this._dichos[h.id] || (this._dichos[h.id] = { n: 0 });
    const d = { h, texto, t: 2.2 + texto.length * 0.045 };
    s.t = this.gente.t; this._dicho = d;
    this.audio.voz(h.id, texto, VOCES[h.id], { x: h.x, z: h.z, alcance: 18, volumen: 0.85, urgente: true }).then(seg => { if (seg > d.t) d.t = seg + 0.4; });
    this.gente.hablar(h, this._dicho.t, parar); if (parar) this.audio.ui();
  }

  // Los favores de los habitantes (js/favores.js)
  _favor(h, dicho) {
    const p = this.partida, k = favorDe(p, h.id); if (!k) { this._decir(h, true); return; }
    const d = FAVORES[k], e = p.favores[k], listo = favorListo(p, k), noche = this.ciclo.esNoche, plato = d.comida && COMIDAS[d.comida], paga = `${d.ecos} ❖${plato ? ` + ${plato.icono} ${plato.nombre}` : ''}`;
    this._desmontar(); this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    const seguir = () => { this.guardar(); this.reanudar(); }, botones = []; let txt = dicho || (listo ? d.hecho : e.estado === 'disponible' ? d.pedir : d.falta), pie = '';
    if (listo) botones.push({ texto: `Recibir ${paga}`, accion: () => { this._cobrarFavor(k, h); seguir(); } });
    else if (e.estado === 'disponible') {
      pie = `<div class="av-encargo"><b>${d.icono} ${d.titulo}</b><br>${d.hacer} · Recompensa: <b>${paga}</b></div>`;
      botones.push({ texto: d.boton, accion: () => { aceptarFavor(p, k); this.favores.alDia(); this._poblarCiudad(); this.audio.sello(); this.guardar(); if (this.gente.lista.includes(h)) this._favor(h, k === 'jimena' ? `${TINTES.map(q => q.pista).join('. ')}.` : d.falta); else seguir(); } });
    } else {
      const s = this.favores.salida(k, noche); pie = `<div class="av-encargo"><b>${d.icono} ${d.titulo}</b>${d.total > 1 ? `: ${e.hechos.length}/${d.total}` : ''}<br>${k === 'jimena' ? TINTES.filter((q, i) => !e.hechos.includes(i)).map(q => q.pista).join('<br>') : d.hacer}</div>`;
      if (s) botones.push({ texto: s.texto, accion: () => { seguir(); s.accion(); } });
      else if (k === 'anselmo' && !noche) botones.push({ texto: '🌙 Esperar a que anochezca', accion: () => this._esperarNoche() });
    }
    botones.push({ texto: e.estado === 'disponible' ? 'Ahora no' : 'Hasta luego', secundario: true, accion: seguir });
    if (this._vozDe !== txt) { this._vozDe = txt; this.audio.voz('vecino', txt, VOCES[h.id], { urgente: true }); }
    this.hud.panel(h.nombre, `<p class="av-dicho">«${txt}»</p>${pie}`, botones, 'av-vitrina');
  }
  _cobrarFavor(k, h) {
    const p = this.partida, n = cobrarFavor(p, k), d = FAVORES[k]; if (!n) return;
    this._ganarEcos(n); if (d.comida) { p.comida = { id: d.comida, t: DURA_COMIDA }; recalcularJugador(this.j, p, this.personaje); }
    this._seQuedan.add(h.id); // que no se esfume delante de ti en calidad baja
    this.audio.sello(); this.favores.alDia(); this._poblarCiudad(); this._dice(h, d.despues, true);
    if (favoresHechos(p) === Object.keys(FAVORES).length) setTimeout(() => { if (this.activo) this.hud.region('La Ciudadela te conoce', 'Has ayudado a todos sus habitantes'); }, 2500);
  }
  _esperarNoche() {
    this.hud.cerrarPanel(); this.hud.velo(true); this.estado = 'muerto';
    setTimeout(() => {
      if (!this.activo) return;
      this.ciclo.ponerHora(21.6); this.partida.hora = 21.6; this._nocheAntes = this.ciclo.esNoche; this._revivirEnemigos(); this.guardar();
      this.hud.velo(false); this.reanudar(); this.hud.aviso('Cae la noche. Habla con Anselmo cuando quieras empezar', 3.5);
    }, 900);
  }

  // El puesto de Samir y la herrería de Bruno (js/comercio.js)
  _comerciar(h, dicho) {
    if (h.comercio === 'forjador') { const q = this._dichos[h.id] || (this._dichos[h.id] = { n: 0 }), t = frase(h.id, this.partida, q.n++); this._dicho = null; this.audio.voz('vecino', t, VOCES[h.id], { urgente: true }); this.gente.hablar(h, 3, true); panelYago(this, h, null, t); return; }
    const p = this.partida, puesto = h.comercio === 'puesto', s = this._dichos[h.id] || (this._dichos[h.id] = { n: 0 });
    const txt = dicho || frase(h.id, p, s.n++) || '¿Qué va a ser?';
    this._dicho = null; s.t = this.gente.t; this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    this._vozDe = txt; this.audio.voz('vecino', txt, VOCES[h.id], { urgente: true }); this.gente.hablar(h, 3, true);
    const fila = (id, titulo, sub, pie, no, clase = '') => `<button data-c="${id}"${no ? ' disabled' : ''}${clase}><b>${titulo}</b><br><small>${sub}<br><i>${pie}</i></small></button>`, faltan = c => p.ecos < c;
    let filas, nota = '';
    if (puesto) {
      const n = p.frascos, tope = n >= FRASCOS_MAX, sitio = this._rumor(), comida = comidaDe(p);
      filas = fila('frasco', `🏺 Frasco de vidrio <span class="av-pips">${'◆'.repeat(n)}${'◇'.repeat(FRASCOS_MAX - n)}</span>`, '+1 vial de curación, para siempre', tope ? 'No quedan' : costeFrasco(n) + ' ❖', tope || faltan(costeFrasco(n)))
        + fila('rumor', '🗺 Un rumor', 'Marca en tu mapa un cofre o un campeón', sitio ? COSTE_RUMOR + ' ❖' : 'Ya lo conoces todo', !sitio || faltan(COSTE_RUMOR))
        + Object.entries(COMIDAS).map(([k, c]) => fila(k, `${c.icono} ${c.nombre}`, `${c.texto} durante 8 min`, comida === c ? `Comido · quedan ${Math.ceil(p.comida.t / 60)} min` : c.coste + ' ❖', faltan(c.coste), comida === c ? ' class="av-puesta"' : '')).join('');
      nota = 'Solo hace efecto una comida a la vez.';
    } else {
      filas = Object.entries(RUNAS).map(([k, r]) => {
        const n = nivelRuna(p, k), tope = n >= NIVEL_RUNA_MAX, trofeo = tieneTrofeo(p, k), puesta = p.runa === k, c = costeRuna(n);
        const titulo = `${r.icono} ${r.nombre} <span class="av-pips">${'◆'.repeat(n)}${'◇'.repeat(NIVEL_RUNA_MAX - n)}</span>`, efecto = r.texto(r.valores[Math.max(0, n - 1)]);
        if (n && !puesta) return fila('poner-' + k, titulo, efecto, 'Ponerla · gratis', false);
        return fila(k, titulo, efecto, tope ? 'Puesta · al máximo' : !trofeo ? `🔒 Falta ${r.trofeo}. ${r.donde}` : `${n ? `Puesta · mejorar: ${r.texto(r.valores[n]).match(/\d+( %)?/)[0]}` : 'Grabar'} · ${c} ❖`, tope || !trofeo || faltan(c), puesta ? ' class="av-puesta"' : '');
      }).join('');
      nota = 'El arma lleva una runa a la vez; cambiarla no cuesta nada.';
    }
    this.hud.panel(h.nombre, `<p class="av-dicho">«${txt}»</p><p class="av-nota">Tienes <b>${p.ecos} ❖</b>. ${nota}</p><div class="av-forja${puesto ? ' av-tres' : ''}">${filas}</div>`, [{ texto: 'Adiós', secundario: true, accion: () => { this.guardar(); this.reanudar(); } }], 'av-tienda');
    for (const b of this.hud.$.caja.querySelectorAll('[data-c]')) b.addEventListener('click', ev => { ev.stopPropagation(); const r = this._comprar(b.dataset.c); if (r) this._comerciar(h, r); });
  }
  // Hace la compra y devuelve lo que contesta quien vende, o null si no se puede
  _comprar(id) {
    const p = this.partida; let r = null;
    if (id === 'frasco') { if (comprarFrasco(p)) r = 'Vidrio del bueno. Si se rompe, no me conoces.'; }
    else if (id === 'rumor') { const s = this._rumor(); if (comprarRumor(p, s)) { p.marca = { x: Math.round(s.x), z: Math.round(s.z) }; r = s.dicho; } }
    else if (COMIDAS[id]) { if (comprarComida(p, id)) r = { hogaza: 'Recién hecha. Casilda me la cambia por especias.', estofado: 'Pesa en el estómago, pero en el buen sentido.', guindillas: 'Cuidado: la última persona que las probó corrió hasta el lago.' }[id]; }
    else if (id.startsWith('poner-')) { if (ponerRuna(p, id.slice(6))) r = 'Hecho. La hoja se acuerda de todas.'; }
    else if (grabarRuna(p, id)) r = nivelRuna(p, id) === 1 ? `Con ${RUNAS[id].trofeo} basta. Mira cómo brilla: no la toques aún, que quema.` : 'Más honda. Ahora sí que muerde.';
    if (!r) return null;
    recalcularJugador(this.j, p, this.personaje);
    if (RUNAS[id] && this.audio.lugares) this.audio.lugares.sonar('martillo', { x: this.jugador.pos.x, z: this.jugador.pos.z, alcance: 60, volumen: 0.35, eco: 0.25 }); else this.audio.cristal(1);
    this.hud.ecosListos(hayMejoraDisponible(p)); this.guardar();
    return r;
  }
  // Lo próximo que puede contar Samir: el cofre o el campeón más cercano que aún no sale en tu mapa (de la dragona habla el Ermitaño)
  _rumor() {
    const visto = s => { const r = regionEn(s.x, s.z); return !!r && this.partida.regiones.includes(r.id); }, donde = s => { const r = regionEn(s.x, s.z); return r ? r.nombre : 'el valle'; };
    const l = this.mundo.cofres.map(c => ({ id: c.id, tipo: 'cofre', x: c.x, z: c.z })).concat(SPAWNS.filter(s => s[4] && s[4] !== 'brasa').map(s => ({ id: s[4], tipo: 'campeon', x: s[1], z: s[2] })));
    const s = rumorNuevo(this.partida, l, visto);
    if (s) s.dicho = s.tipo === 'cofre' ? `Un cofre viejo, sin abrir. ${donde(s)}. Te lo he marcado en el mapa.` : `${CAMPEONES[s.id].nombre}. Anda por ${donde(s)}. Te lo he marcado, pero yo no iría.`;
    return s;
  }

  _avisoEncargo(a) {
    this.hud.aviso(a.listo ? `${a.titulo}: ¡cumplido! Vuelve con ${a.vecino}` : `${a.titulo}: ${a.n}/${a.total}`, a.listo ? 3.5 : 2);
    if (a.listo) this.audio.cristal(3);
    this.guardar();
  }

  // Conversación con un vecino. pagina: null = saludo y encargo; 0, 1, 2… = lo que cuenta
  _hablar(id, pagina = null, dicho = null) {
    const v = VECINOS[id], p = this.partida, q = encargoDe(p, id), d = ENCARGOS[q], est = p.encargos[q].estado, paga = d.premio && !p.sellos[d.premio.sello] ? ` + ${d.premio.icono} ${d.premio.nombre}` : '';
    this._desmontar(); cerrarPrologo(p); // quien llega aquí ya está en la historia de todos
    if (id === 'ermitano' && puedenReunirse(p) && encargoDe(p, id) && est === 'cobrado') { p.juntos = true; this.compas.cuatro(() => { recalcularJugador(this.j, p, this.personaje); this.guardar(); this.audio.sello(); this.hud.region('El Sello Mayor', 'Las cuatro esquirlas laten juntas: tus habilidades vuelven antes'); setTimeout(() => { if (this.activo && this.estado === 'juego' && !(this._tPelea > 0)) this._hablar(id); }, 3600); }); return; }
    this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    const adios = { texto: 'Adiós', secundario: true, accion: () => { this.guardar(); this.reanudar(); } };
    const botones = [];
    let txt = dicho, pie = '';
    if (pagina != null) {
      txt = v.historia[pagina];
      if (pagina + 1 < v.historia.length) botones.push({ texto: 'Sigue…', accion: () => this._hablar(id, pagina + 1) });
      botones.push({ texto: 'Volver', secundario: pagina + 1 < v.historia.length, accion: () => this._hablar(id) });
    } else {
      const doce = id === 'ermitano' && est === 'cobrado' ? estadoDoce(p) : 'cerrado', ec = id === 'ermitano' && !encargoListo(p, q) ? estadoCripta(p) : 'cerrado';
      const cripta = ec === 'pedir' || ec === 'volver' || (est === 'cobrado' && doce === 'cerrado' && (ec === 'buscar' || ec === 'hecho'));
      const ep = id === 'curro' && !encargoListo(p, q) ? estadoPuerta(p) : 'cerrado', pt = est === 'cobrado' || ep === 'pedir' ? ep : 'cerrado';
      if (pt !== 'cerrado') { // con el bosque brillando, Curro habla de la puerta de piedra
        txt = txt || dichoPuerta(p);
        if (pt === 'pedir') { pie = '<div class="av-encargo"><b>⛩ La puerta de piedra</b><br>Cruza al Valle de los Gremios y gánate una armadura</div>'; botones.push({ texto: 'Cruzaré', accion: () => { p.puertaPedida = true; this.audio.sello(); this.guardar(); this._hablar(id); } }); }
        if (pt === 'buscar') botones.push({ texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(() => this.reanudar()) });
      } else if (cripta) {
        txt = txt || DICHOS_CRIPTA[ec === 'hecho' && !cimaAbierta(p) ? 'gremios' : ec];
        if (ec === 'pedir') { pie = '<div class="av-encargo"><b>⚰️ El último velador</b><br>Baja a la Cripta de los Doce y da descanso a Orvan</div>'; botones.push({ texto: 'Bajaré', accion: () => { seguirSinEntrenar(p); aceptarCripta(p); this.audio.sello(); this.guardar(); this._hablar(id); } }); }
        if (ec === 'buscar') botones.push({ texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(() => this.reanudar()) });
        if (ec === 'volver') botones.push({ texto: `Recibir ${PAGA} ❖`, accion: () => { const n = contarCripta(p); if (!n) return; this._ganarEcos(n); this.audio.sello(); this.guardar(); this._hablar(id, null, p.jefeDerrotado ? 'Descansa, viejo amigo. Ya no queda nadie de guardia.' : null); } });
      } else if (doce !== 'cerrado') {
        txt = txt || DICHOS[doce];
        if (doce === 'pedir') { pie = '<div class="av-encargo"><b>🔥 Las doce hogueras</b><br>Enciende las seis que se apagaron</div>'; botones.push({ texto: 'Las encenderé', accion: () => { aceptarDoce(p); this.audio.sello(); this.guardar(); this._hablar(id); } }); }
        if (doce === 'buscar') botones.push({ texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(() => this.reanudar()) });
        if (doce === 'volver') botones.push({ texto: 'Sentarse junto a él', accion: () => this._nocheDeLasDoce() });
      } else if (encargoListo(p, q)) {
        txt = txt || d.hecho;
        botones.push({ texto: `Recibir ${d.ecos} ❖${paga}`, accion: () => { const n = cobrarEncargo(p, q); if (!n) return; this._ganarEcos(n); this.audio.sello(); this.guardar(); this._hablar(id, null, d.despues); } });
      } else if (est === 'disponible' && !encargoAbierto(p, q)) txt = txt || (p.jefeDerrotado ? d.final : d.trasGremio && p.sellos.bosque && !conGremio(p) ? v.aunGremio : v.aun);
      else if (est === 'disponible') {
        txt = `${txt || (d.tras ? ENCARGOS[d.tras].despues : v.saludo)} ${d.pedir}`; // si acaba de cobrar otro, lo enlaza
        pie = `<div class="av-encargo"><b>${d.icono} ${d.titulo}</b><br>${d.hacer}${d.total > 1 ? ` (${d.total})` : ''} · Recompensa: <b>${d.ecos} ❖${paga}</b></div>`;
        botones.push({ texto: 'Acepto', accion: () => { if (q === 'ermitano') seguirSinEntrenar(p); aceptarEncargo(p, q); if (q === 'ermitano' && !this.enemigos.modelos.dragon) p.encargos[q].n = 1; /* sin su modelo no hay dragona que vencer */ if (q === 'ermitano') this._cederHoguera('hoguera_ermitano'); this.pastoreo.sincronizar(p, this.jugador.pos); this.guardar(); this._hablar(id, null, encargoListo(p, q) ? null : d.falta); } });
      } else if (est === 'activo') { txt = txt || d.falta; pie = `<div class="av-encargo"><b>${d.icono} ${d.titulo}</b>: ${p.encargos[q].n}/${d.total}</div>`; }
      else txt = txt || (p.jefeDerrotado && (d.final || v.encargo.final)) || d.despues;
      if (id === 'rosario' && p.perro) botones.push({ texto: p.perro === 'contigo' ? 'Que Trufa se quede aquí' : 'Vente, Trufa', secundario: true, accion: () => { p.perro = p.perro === 'contigo' ? 'molino' : 'contigo'; this.audio.ladrido(1); this.guardar(); this._hablar(id, null, p.perro === 'contigo' ? '¡Mírala, qué contenta! Cuidaos mucho.' : 'Aquí la tienes cuando quieras. Las ovejas lo agradecen.'); } });
      const corto = id !== 'ermitano' ? '' : est === 'disponible' && encargoAbierto(p, q) ? avisoGrado(p, PIDE.reino.cubil) : ['pedir', 'buscar'].includes(estadoCripta(p)) && est === 'cobrado' ? avisoGrado(p, PIDE.reino.cripta) : '';
      if (corto) pie += `<div class="av-encargo av-peligro"><b>${corto}</b><br>Tu gremio, en el valle, puede ayudarte con eso antes</div>`;
      botones.push({ texto: '¿Qué pasó aquí?', secundario: true, accion: () => this._hablar(id, 0) }, adios);
    }
    if (this._vozDe !== txt) { this._vozDe = txt; this.audio.voz('vecino', txt, VOCES[id], { urgente: true }); }
    this.hud.panel(v.nombre, `<p class="av-dicho">«${txt}»</p>${pie}`, botones, 'av-vitrina');
  }

  // ---------------------------------------------------------------------------
  // Poni, música y hora
  // ---------------------------------------------------------------------------
  _montar() {
    const ju = this.jugador;
    if (this.cripta.dentro) { this.hud.aviso('El poni no baja a las criptas', 1.4); return; }
    if (!this.poni) return;
    if (ju.montado) { this._desmontar(); return; }
    if (this.fase || ju.aturdido > 0 || ju.dash > 0) { this.hud.aviso('Ahora no', 1); return; }
    if (this.poni.distancia(ju.pos) < PONI.cerca) {
      ju.ataque = null; ju.habilidad = null; ju.montado = true; ju.pos.x = this.poni.pos.x; ju.pos.z = this.poni.pos.z; ju.yaw = this.poni.yaw; ju.vel.set(0, 0, 0);
      this.audio.relincho();
      if (!this._sabeMontar) { this._sabeMontar = true; this.hud.aviso(this.tactil && this.tactil.activo ? 'Joystick al borde: galope · 🐴: desmontar' : 'Shift: galope · H: desmontar', 3); }
    } else { this.audio.silbido(); this.poni.llamar(ju.pos, this.camAv.yaw); this.hud.aviso('Silbas al poni…', 1.4); }
  }

  _desmontar() {
    const ju = this.jugador;
    if (!ju || !ju.montado) return;
    ju.montado = false;
    this.poni.colocar(ju.pos.x, ju.pos.z, ju.yaw);
    ju.pos.x += Math.cos(ju.yaw) * 1.1; ju.pos.z -= Math.sin(ju.yaw) * 1.1; ju.pos.y += 0.3;
    ju.vel.multiplyScalar(0.3);
  }

  _actualizarMusica(dt) {
    const p = this.jugador.pos, pelea = this.enemigos.lista.some(e => !e.muerto && !['patrulla', 'caza', 'dormido'].includes(e.estado) && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 34);
    this._tPelea = pelea ? 4 : Math.max(0, (this._tPelea || 0) - dt);
    const jefe = this.fase || (this._campeonVisto && !this._campeonVisto.muerto && (this._campeonVisto.sello || this._campeonVisto.def.jefe || this._campeonVisto.tipo === 'dragon'));
    this.audio.ponerMusica(jefe ? 'jefe' : this._tPelea > 0 && this.estado !== 'muerto' ? 'combate' : this.ciclo.esNoche || this.cripta.dentro ? 'noche' : 'calma');
  }

  // Dormir junto a la hoguera hasta la hora h
  _dormir(q, h) {
    this.hud.cerrarPanel(); this.hud.velo(true); this.estado = 'muerto';
    setTimeout(() => {
      if (!this.activo) return;
      this.ciclo.ponerHora(h); this.partida.hora = h; this._nocheAntes = this.ciclo.esNoche;
      this._revivirEnemigos(); this.guardar();
      this.hud.velo(false); this._panelHoguera(q);
    }, 900);
  }

  _hoguera(h) {
    descansar(this.j);
    if (!this.partida.hogueras.includes(h.id)) this.partida.hogueras.push(h.id);
    this.partida.ultimaHoguera = h.id;
    this.audio.fuego();
    if (!this.fase) this._revivirEnemigos();
    this.guardar();
    this._panelHoguera(h);
  }

  // Un vecino te deja su hoguera: desde ahora se vuelve a ella si caes
  _cederHoguera(id) {
    if (!this.mundo.hogueras.some(h => h.id === id)) return;
    if (!this.partida.hogueras.includes(id)) this.partida.hogueras.push(id);
    this.partida.ultimaHoguera = id;
  }

  _panelHoguera(h) {
    this.estado = 'pausa';
    this._soltarPuntero();
    const destinos = this.mundo.hogueras.filter(q => q.id !== h.id && this.partida.hogueras.includes(q.id));
    // con muchas, se viaja desde el mapa
    const botones = destinos.length > 5 ? [] : destinos.map(q => ({ texto: 'Viajar: ' + q.nombre.replace(/^Hoguera (del|de las|de la|de) /, ''), secundario: true, accion: () => this._viajar(q) }));
    if (this.apagadas.puedeRelevo(h.id)) botones.unshift({ texto: '🔥 Llevar la llama a la Cañada', accion: () => { this.reanudar(); this.apagadas.llevarLlama(); } });
    const sube = hayMejoraDisponible(this.partida);
    botones.unshift({ texto: 'Levantarse', accion: () => this.reanudar() }, { texto: `Forja rúnica · ${this.partida.ecos} ❖`, secundario: !sube, accion: () => this._forja(h) },
      { texto: destinos.length > 5 ? 'Mapa y viajar' : 'Mapa', secundario: true, accion: () => this.mostrarMapa(() => this._panelHoguera(h), h) });
    if (!this.fase) botones.push(this.ciclo.esNoche ? { texto: '☀️ Dormir hasta el alba', secundario: true, accion: () => this._dormir(h, 6.6) } : { texto: '🌙 Esperar a la noche', secundario: true, accion: () => this._dormir(h, 19.4) });
    this.hud.panel(h.nombre, '<p style="text-align:center">Descansas junto al fuego. Vida, estamina y viales restaurados; la partida se ha guardado.<br><small>Los enemigos han vuelto a alzarse.</small></p>', botones);
  }

  // Mejoras permanentes a cambio de ecos
  _forja(h) {
    const p = this.partida;
    const filas = Object.entries(MEJORAS).map(([k, m]) => {
      const n = p.mejoras[k], tope = n >= NIVEL_MEJORA_MAX, coste = costeMejora(n);
      return `<button data-m="${k}"${tope || p.ecos < coste ? ' disabled' : ''}><b>${m.icono} ${m.nombre}</b> <span class="av-pips">${'◆'.repeat(n)}${'◇'.repeat(NIVEL_MEJORA_MAX - n)}</span><br><small>${m.texto} · ${tope ? 'al máximo' : coste + ' ❖'}</small></button>`;
    }).join('');
    this.hud.panel('Forja rúnica', `<p style="text-align:center">Tienes <b>${p.ecos} ❖</b> ecos. Los sueltan los enemigos, los campeones, los cofres y los sellos.</p><div class="av-forja">${filas}</div>`,
      [{ texto: 'Volver', accion: () => this._panelHoguera(h) }]);
    for (const b of this.hud.$.caja.querySelectorAll('[data-m]')) b.addEventListener('click', ev => {
      ev.stopPropagation();
      if (!comprarMejora(p, b.dataset.m)) return;
      recalcularJugador(this.j, p, this.personaje);
      this.audio.cristal(p.mejoras[b.dataset.m] % 4);
      this.hud.ecosListos(hayMejoraDisponible(p));
      this._avisoEcos = false;
      this.guardar();
      this._forja(h);
    });
  }

  _viajar(q) {
    this.apagadas.cancelar(); this.favores.cancelar();
    this.hud.cerrarPanel();
    this.hud.velo(true);
    this.estado = 'muerto';
    setTimeout(() => {
      if (!this.activo) return;
      this._desmontar();
      this.jugador.colocar(q.x + 3, q.z + 3, this.jugador.yaw);
      this.camAv._inicializada = false;
      this.partida.ultimaHoguera = q.id;
      this.guardar();
      this.hud.velo(false);
      this.estado = 'juego';
      this._bloquearPuntero();
    }, 900);
  }

  _actualizarRegion() {
    const p = this.jugador.pos;
    for (const h of this.mundo.hogueras) {
      if (!this.partida.hogueras.includes(h.id) && Math.hypot(p.x - h.x, p.z - h.z) < 10) {
        this.partida.hogueras.push(h.id);
        this.hud.aviso('Hoguera descubierta: ' + h.nombre, 2.6);
        this.audio.fuego();
      }
    }
    const mk = this.partida.marca;
    if (mk && Math.hypot(p.x - mk.x, p.z - mk.z) < 7) { this.partida.marca = null; this.hud.aviso('Has llegado a tu marca', 1.6); }
    const r = this._zona(p.x, p.z);
    if (r && r !== this.regionActual) {
      this.regionActual = r;
      this._pisarRegion(r);
      if (!this.fase && this.estado !== 'cine') this.hud.region(r.nombre, avisoGrado(this.partida, pideEn(this._lugar(), r.id)) || r.sub); if (!this.fase && r.id === 'cumbre') this._tCupula = this.partida.tiempoJuego + 4.6; // el aviso de la cúpula, después del nombre
      this.audio.setAmbiente({ viento: r.id === 'cumbre' || r.id === 'agujas' ? 1 : 0.5, cristal: r.id === 'cascada' ? 1 : 0 });
    }
  }

  // Pista de la región para lo que no es el paso actual: la prueba del viento
  _pista() {
    const p = this.partida, reto = this.apagadas.texto() || this.favores.texto(); if (reto) return reto;
    if (!this.regionActual || this.regionActual.id !== 'agujas') return '';
    if (!p.agujas.resuelto) return p.agujas.activo
      ? `🌀 Antorchas del Viento (${p.agujas.encendidas.filter(Boolean).length}/4) · ${Math.ceil(p.agujas.tiempo)} s`
      : '🌀 Prueba del Viento (opcional): enciende las 4 antorchas a mano (E); en cuanto prendas la primera, corre';
    return p.cofres.includes('cofre_agujas') ? '' : '🌀 El sello del viento se ha roto: abre el cofre del abrigo de roca';
  }

  _actualizarHud() {
    const n = sellosActivos(this.partida);
    this.hud.actualizar(this.j, this.partida, n);
    const dg = this._destinoGuia;
    this.hud.objetivo(...this._objetivo());
    const plato = comidaDe(this.partida); this.hud.comida(plato && plato.icono, plato && this.partida.comida.t);
    this.hud.hora(this.ciclo.hora, this.ciclo.esNoche);
    // Brújula
    const fx = Math.sin(this.camAv.yaw), fz = Math.cos(this.camAv.yaw);
    const rumbo = (Math.atan2(fx, -fz) * 180 / Math.PI + 360) % 360;
    const p = this.jugador.pos;
    const marcas = [];
    const add = (id, icono, x, z, tenue, guia) => {
      const dx = x - p.x, dz = z - p.z;
      if (!guia && dg && Math.hypot(x - dg.x, z - dg.z) < 2.5) return; // ya lo marca la guía
      marcas.push({ id, guia, icono, rumbo: (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, dist: Math.hypot(dx, dz), tenue });
    };
    if (dg) add('guia', dg.icono, dg.x, dg.z, false, true);
    this._marcas(add, p, dg, n);
    this.hud.brujula(rumbo, marcas);
    // Interacción
    const obj = this.estado === 'juego' ? this._interactuable() : null;
    this.hud.prompt(obj ? obj.texto : null);
    if (this.tactil) { this.tactil.setUsable(!!obj); this.tactil.setSobrecargaLista(this.j.esencia >= this.j.esenciaMax && this.j.sobrecarga <= 0); }
  }
  _objetivo() {
    const o = objetivo(this.partida, this.fase);
    return [o.capitulo, o.texto, this.fase ? '' : [this._pista(), this.cotos.texto(), textoEncargos(this.partida, encargosAparte(this.partida))].filter(Boolean).join('\n')];
  }
  // Lo que se marca en la brújula
  _marcas(add, p, dg, n) {
    for (const s of SELLOS) if (!this.partida.sellos[s] && selloAbierto(this.partida, s) && !(dg && dg.icono === ICONO_SELLO[s])) { const b = this.mundo.altarSellos[s]; add('s-' + s, ICONO_SELLO[s], b.x, b.z, true); }
    const cr = this.cripta.marca(), dc = this._destinoGuia; if (cr && !cr.hecho && !(dc && dc.x === cr.x && dc.z === cr.z) && Math.hypot(cr.x - p.x, cr.z - p.z) < 120) add('cripta', cr.icono, cr.x, cr.z, !cr.nueva);
    if (this.partida.marca) add('marca', '📍', this.partida.marca.x, this.partida.marca.z);
    this.cotos.marcas(add);
    if (n >= 3 && !this.partida.jefeDerrotado && cimaAbierta(this.partida)) add('portal', '✦', this.mundo.portal.x, this.mundo.portal.z);
    if (estadoDoce(this.partida) === 'buscar' && !this.apagadas.reto) for (const h of apagadas(this.partida)) if (Math.hypot(h.x - p.x, h.z - p.z) < 130) add('ap-' + h.id, '🌑', h.x, h.z, true);
    for (const h of this.mundo.hogueras) if (this.partida.hogueras.includes(h.id)) add('h-' + h.id, '🕯️', h.x, h.z, true);
    for (const c of this.mundo.cofres) if (!c.abierto && Math.hypot(c.x - p.x, c.z - p.z) < 70) add('c-' + c.id, '◈', c.x, c.z);
    for (const e of this.enemigos.lista) if (e.campeon && !e.muerto && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 110) add('cp-' + e.campeon, '☠', e.pos.x, e.pos.z);
    // piezas de las pruebas: braseros sin encender, cristales y antorchas, cuando estás en su región o cerca
    const reg = this.regionActual && this.regionActual.id, cerca = (x, z, r) => Math.hypot(x - p.x, z - p.z) < r;
    if (!this.partida.sellos.bastion && selloAbierto(this.partida, 'bastion')) this.mundo.braseros.forEach((b, i) => { if (!this.partida.braseros.encendidos[i] && (reg === 'bastion' || cerca(b.x, b.z, 110))) add('b-' + i, '🔥', b.x, b.z); });
    if (!this.partida.sellos.cascada && selloAbierto(this.partida, 'cascada') && reg === 'cascada') this.mundo.cristales.forEach((c, i) => add('k-' + i, '◆', c.m.position.x, c.m.position.z, true));
    if (!this.partida.agujas.resuelto) {
      if (reg === 'agujas') this.mundo.antorchas.forEach((b, i) => { if (!this.partida.agujas.encendidas[i]) add('a-' + i, '🌀', b.x, b.z); });
      else if (this.partida.hogueras.length >= 2 || cerca(174, 111, 160)) add('agujas', '🌀', 174, 111, true);
    }
    for (const v of this.vecinos.lista) {
      const id = encargoDe(this.partida, v.id), e = this.partida.encargos[id], listo = encargoListo(this.partida, id);
      if (listo || (e.estado === 'disponible' && encargoAbierto(this.partida, id) && cerca(v.x, v.z, 130))) add('v-' + v.id, listo ? '✅' : '❗', v.x, v.z);
    }
    for (const h of this.gente.lista) if (h.comercio && !h.dentro && cerca(h.x, h.z, 60)) add('c-' + h.id, h.comercio === 'puesto' ? '🏺' : '⚒️', h.x, h.z, true);
    for (const m of this.favores.marcas()) if (!m.cerca || cerca(m.x, m.z, m.cerca)) add(m.id, m.icono, m.x, m.z, !!m.cerca);
    for (const q of sacosPendientes(this.partida)) add('saco-' + q.i, '🌾', q.x, q.z);
    for (const o of this.pastoreo.perdidas) add('oveja-' + o.i, '🐑', o.x, o.z, o.sigue);
    if (this.pastoreo.alerta && !this.pastoreo.alerta.e.muerto) { const e = this.pastoreo.alerta.e; add('trufa', '🐾', e.pos.x, e.pos.z); }
    if (this.partida.encargos.rosario.estado === 'activo' && !encargoListo(this.partida, 'rosario')) {
      const l = this.enemigos.masCercano(p, 400, e => e.tipo === 'lobo');
      if (l) add('lobos', '🐺', l.pos.x, l.pos.z);
    }
    if (this.partida.encargos.ermitano.estado === 'activo' && !encargoListo(this.partida, 'ermitano')) add('cubil', '🐉', 178, 188);
    const pt = puertaAbierta(this.partida) && this.mundo.poi('puerta_gremios'); if (pt && cerca(pt.x, pt.z, 120)) add('puerta', '⛩', pt.x, pt.z, true);
    for (const q of MAPAS.reino.puertas) { const s = q.abierta && q.abierta(this.partida) && this.mundo.poi(q.poi); if (s && cerca(s.x, s.z, 120)) add('p-' + q.a, '⛩', s.x, s.z, true); }
  }
}

let instancia = null;

// js/expedicion.js hereda de ModoAventura
export async function iniciarAventura(ctx) {
  if (instancia && instancia.activo) return instancia;
  instancia = new ModoAventura(Object.assign({}, ctx, { alSalir: () => { instancia = null; ctx.alSalir && ctx.alSalir(); } }));
  await instancia.entrar();
  return instancia;
}

export function aventuraActiva() { return instancia; }
export { REGIONES };
