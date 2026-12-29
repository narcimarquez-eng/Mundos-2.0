// Punto de entrada de la app «Crónicas del Umbral Roto». El motor solo aporta el mundo (js/runtime.js);
// toda la lógica del juego vive en esta carpeta (apps/cronicas/).
import { crearMundo } from '../../../js/runtime.js';
import { ModoAventura } from './aventura.js';
import { leerPreferencia, resolverCalidad, NIVELES, texturasDe, esMovil, leerLigero, apuntarPerdida, TEXTO_PERDIDA, avisoSitioOrdenador } from './calidad.js';
import { esTactil } from './tactil.js';
import { ModoRegion } from './expedicion.js';
import { ModoNieve } from './nieve-escena.js';
import { ModoDesierto } from './desierto-escena.js';
import { ModoVolcan } from './volcan-escena.js';
import { ModoCorro } from './corro-escena.js';
import { ModoNatal } from './natal-escena.js';
import { directoDe, claveGuardado, DIRECTOS } from './directo.js';
import { escalaPagina } from '../../../js/escala-pagina.js';
import { PruebaGrafica, nombreGrafica } from '../../../js/diagnostico-grafico.js';
import { deserializarPartida } from './estado.js';

const URL_EDITOR = new URL('../../../editor.html', import.meta.url).href;
const aviso = document.getElementById('arranque');

async function iniciar() {
  const tiempos = { codigo: performance.now() }; // para «Calidad gráfica»: cuánto tarda en cargar
  // Calidad gráfica elegida en el menú (o automática: la que midió rendimiento.html; si no, Baja en táctil y Media en el resto)
  const nivelCalidad = resolverCalidad(leerPreferencia(), esTactil());
  const tactil = esTactil();
  let juego = null, prueba = null, grafica = '', triangulos = 0, lugar = 'reino', faseCarga = '';
  const probar = new URLSearchParams(location.search).has('prueba-grafica'); // busca qué pieza tumba la gráfica
  // El dispositivo se ha quedado sin gráfica: se guarda y se vuelve a entrar gastando menos memoria (calidad.js)
  const alPerderGraficos = ({ oculta }) => {
    if (prueba) { prueba.perdido(); return; }
    try { if (juego && juego.estado !== 'titulo') juego.guardar(); } catch (e) { console.error(e); }
    const que = apuntarPerdida(oculta), donde = juego ? (juego.estado === 'titulo' ? 'en el título' : juego.estado === 'cargando' ? 'cargando' + faseCarga : 'jugando') : 'al empezar';
    // para poder ayudar con una sola captura
    const ficha = `${grafica} · ${NIVELES[nivelCalidad].nombre} · ${lienzo()} · ${lugar} · ${donde} · a los ${Math.round(performance.now() / 1000)} s · ${(triangulos / 1e6).toFixed(1)} M`;
    if (que === 'parar') { fallo(TEXTO_PERDIDA.parar, ficha, true); return; }
    try { sessionStorage.setItem('cronicas.aviso', `${TEXTO_PERDIDA[que]} (${ficha})`); } catch (e) { /* sin almacenamiento */ }
    const volver = () => setTimeout(() => location.reload(), 700);
    if (document.hidden) document.addEventListener('visibilitychange', volver, { once: true }); else volver();
  };
  let mundo = null;
  const lienzo = () => { const c = mundo && mundo.renderer.domElement; return c ? `${c.width}×${c.height}` : '¿?'; };
  mundo = await crearMundo({
    antialias: !NIVELES[nivelCalidad].bloom, // con efectos la escena se dibuja en otro búfer: el suavizado del lienzo no hace nada y ocupa memoria
    contenedor: document.getElementById('vista'), calidad: NIVELES[nivelCalidad].base, alPerderGraficos,
    texturas: texturasDe(nivelCalidad, { tactil, movil: esMovil(tactil), ligero: leerLigero() })
  });
  grafica = nombreGrafica(mundo.renderer);
  // recargar soltando antes la gráfica: si no, los dos mundos comparten memoria un momento y un móvil no puede con ellos
  const recargar = () => { mundo.soltarGraficos(); setTimeout(() => location.reload(), 250); };
  mundo.escena.o.alFasePreparar = n => { faseCarga = ` (tras ${n})`; };
  mundo.dibujar = false; // hasta el título, tras la pantalla de carga, no hay nada que ver
  // en qué mapa está la partida (regiones.js): el reino o uno de los demás
  const directo = directoDe(location.search), partida = deserializarPartida(localStorage.getItem(claveGuardado(directo))) || (directo && DIRECTOS[directo].partida());
  lugar = (partida && partida.lugar) || 'reino';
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
    avisoNavegador: avisoSitioOrdenador(tactil, escalaPagina()),
    quieto: esMovil(tactil) && !probar, // en un teléfono, detrás del título hay una foto fija: no gasta gráfica ni batería
    nivelCalidad,                      // nivel con el que se creó el mundo (js/calidad.js)
    recargar, // cambiar la calidad base exige recrear el mundo
    alSalir: recargar   // volver al título = recargar la app (la partida ya está guardada)
  });
  mundo.alFotograma(dt => { if (juego.activo) juego.actualizar(dt); const t = mundo.renderer.info.render.triangles; if (t > 1000) triangulos = t; });
  aviso.remove();
  await juego.entrar();
  window.__cronicas = { mundo, juego };   // depuración y pruebas automatizadas
  if (probar) {
    document.body.classList.add('probando');
    const cartel = document.createElement('div'); cartel.className = 'prueba-grafica'; cartel.textContent = 'Mirando qué hay en el mapa…'; document.body.append(cartel);
    prueba = new PruebaGrafica(mundo, {
      alPaso: ({ n, total, grupo }) => { cartel.textContent = `Buscando qué falla: ${n} de ${total} · ${grupo}. No toques nada.`; },
      alAcabar: texto => { cartel.remove(); mundo.dibujar = false; fallo(texto, `Calidad ${NIVELES[nivelCalidad].nombre} · ${lugar} · ${lienzo()}. Haz una captura de esta pantalla.`); }
    });
    mundo.alFotograma(() => prueba.actualizar());
    window.__cronicas.prueba = prueba;
  }
}

// Página en blanco con un aviso. detalle: letra pequeña; buscar: ofrece la prueba que busca la causa
function fallo(texto, detalle, buscar) {
  aviso.classList.add('error'); aviso.textContent = '';
  const poner = (tipo, t, ir) => { const e = document.createElement(tipo); e.textContent = t; if (ir) e.addEventListener('click', ir); aviso.append(e); };
  poner('p', texto); if (detalle) poner('small', detalle);
  poner('button', 'Volver al juego', () => { location.href = location.pathname; });
  if (buscar) poner('button', 'Buscar qué falla (1 o 2 minutos)', () => { location.href = location.pathname + '?prueba-grafica'; });
  // lo que se ve de verdad: en un móvil la página puede haber quedado más ancha que la pantalla
  const ajustar = () => { const v = window.visualViewport; if (v) Object.assign(aviso.style, { inset: 'auto', left: v.offsetLeft + 'px', top: v.offsetTop + 'px', width: v.width + 'px', height: v.height + 'px' }); };
  ajustar(); if (window.visualViewport) window.visualViewport.addEventListener('resize', ajustar);
  document.body.append(aviso);
}
iniciar().catch(err => {
  console.error('[Crónicas]', err);
  const m = String(err && err.message || err);
  if (/webgl context/i.test(m)) fallo(TEXTO_PERDIDA.parar, '', true); else fallo('No se pudo iniciar el juego: ' + m);
});
