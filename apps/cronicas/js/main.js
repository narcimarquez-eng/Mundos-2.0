// Punto de entrada de la app «Crónicas del Umbral Roto». El motor solo aporta el mundo (js/runtime.js);
// toda la lógica del juego vive en esta carpeta (apps/cronicas/).
import { crearMundo } from '../../../js/runtime.js';
import { ModoAventura } from './aventura.js';
import { leerPreferencia, resolverCalidad, NIVELES, texturasDe, esMovil, leerLigero, apuntarPerdida, TEXTO_PERDIDA } from './calidad.js';
import { esTactil } from './tactil.js';
import { ModoRegion } from './expedicion.js';
import { ModoNieve } from './nieve-escena.js';
import { ModoDesierto } from './desierto-escena.js';
import { ModoVolcan } from './volcan-escena.js';
import { ModoCorro } from './corro-escena.js';
import { ModoNatal } from './natal-escena.js';
import { directoDe, claveGuardado, DIRECTOS } from './directo.js';
import { deserializarPartida } from './estado.js';

const URL_EDITOR = new URL('../../../editor.html', import.meta.url).href;
const aviso = document.getElementById('arranque');

async function iniciar() {
  const tiempos = { codigo: performance.now() }; // para «Calidad gráfica»: cuánto tarda en cargar
  // Calidad gráfica elegida en el menú (o automática: la que midió rendimiento.html; si no, Baja en táctil y Media en el resto)
  const nivelCalidad = resolverCalidad(leerPreferencia(), esTactil());
  const tactil = esTactil();
  let juego = null;
  // El dispositivo se ha quedado sin gráfica: se guarda y se vuelve a entrar gastando menos memoria (calidad.js)
  const alPerderGraficos = ({ oculta }) => {
    try { if (juego && juego.estado !== 'titulo') juego.guardar(); } catch (e) { console.error(e); }
    const que = apuntarPerdida(oculta);
    if (que === 'parar') { fallo(TEXTO_PERDIDA.parar); return; }
    try { sessionStorage.setItem('cronicas.aviso', TEXTO_PERDIDA[que]); } catch (e) { /* sin almacenamiento */ }
    const volver = () => setTimeout(() => location.reload(), 700);
    if (document.hidden) document.addEventListener('visibilitychange', volver, { once: true }); else volver();
  };
  const mundo = await crearMundo({
    contenedor: document.getElementById('vista'), calidad: NIVELES[nivelCalidad].base, alPerderGraficos,
    texturas: texturasDe(nivelCalidad, { tactil, movil: esMovil(tactil), ligero: leerLigero() })
  });
  // recargar soltando antes la gráfica: si no, los dos mundos comparten memoria un momento y un móvil no puede con ellos
  const recargar = () => { mundo.soltarGraficos(); setTimeout(() => location.reload(), 250); };
  mundo.dibujar = false; // hasta el título, tras la pantalla de carga, no hay nada que ver
  // en qué mapa está la partida (regiones.js): el reino o uno de los demás
  const directo = directoDe(location.search), partida = deserializarPartida(localStorage.getItem(claveGuardado(directo))) || (directo && DIRECTOS[directo].partida());
  const lugar = (partida && partida.lugar) || 'reino';
  juego = new ({ reino: ModoAventura, nieve: ModoNieve, desierto: ModoDesierto, volcan: ModoVolcan, corro: ModoCorro, cantalba: ModoNatal, altaguarda: ModoNatal, calallave: ModoNatal, claraluz: ModoNatal }[lugar] || ModoRegion)({
    lugar,
    escena: mundo.escena, camara: mundo.camara, renderer: mundo.renderer, orbita: null,
    getEsc: () => mundo.esc,
    abrir: null,                       // la app no reabre escenarios del editor
    redimensionar: mundo.redimensionar,
    urlEditor: URL_EDITOR,             // enlace opcional «Editor de mundos» en el título
    tiempos,
    directo,                           // ?cripta, ?gremios…: directo a ese sitio, con su propia partida (js/directo.js)
    preparar: () => mundo.preparar(),
    dibujar: v => { mundo.dibujar = v; },
    nivelCalidad,                      // nivel con el que se creó el mundo (js/calidad.js)
    recargar, // cambiar la calidad base exige recrear el mundo
    alSalir: recargar   // volver al título = recargar la app (la partida ya está guardada)
  });
  mundo.alFotograma(dt => { if (juego.activo) juego.actualizar(dt); });
  aviso.remove();
  await juego.entrar();
  window.__cronicas = { mundo, juego };   // depuración y pruebas automatizadas
}

function fallo(texto) {
  aviso.classList.add('error'); aviso.textContent = texto;
  const b = document.createElement('button'); b.textContent = 'Volver a intentarlo'; b.addEventListener('click', () => location.reload());
  aviso.append(b); document.body.append(aviso);
}
iniciar().catch(err => {
  console.error('[Crónicas]', err);
  const m = String(err && err.message || err);
  fallo(/webgl context/i.test(m) ? TEXTO_PERDIDA.parar : 'No se pudo iniciar el juego: ' + m);
});
