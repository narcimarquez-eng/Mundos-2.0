// Punto de entrada de la app «Crónicas del Umbral Roto». El motor solo aporta el mundo (js/runtime.js);
// toda la lógica del juego vive en esta carpeta (apps/cronicas/).
import { crearMundo } from '../../../js/runtime.js';
import { ModoAventura } from './aventura.js';
import { leerPreferencia, resolverCalidad, NIVELES, texturasDe, esMovil, leerLigero, apuntarPerdida, guardarPreferencia, olvidarPerdidas, TEXTO_PERDIDA, avisoSitioOrdenador } from './calidad.js';
import { esTactil } from './tactil.js';
import { ModoRegion } from './expedicion.js';
import { ModoNieve } from './nieve-escena.js';
import { ModoDesierto } from './desierto-escena.js';
import { ModoVolcan } from './volcan-escena.js';
import { ModoCorro } from './corro-escena.js';
import { ModoNatal } from './natal-escena.js';
import { directoDe, claveGuardado, DIRECTOS } from './directo.js';
import { escalaPagina } from '../../../js/escala-pagina.js';
import { PruebaGrafica, TestigoGrafico, nombreGrafica } from '../../../js/diagnostico-grafico.js';
import { RONDAS, siguienteRonda, resumen, leerPrueba, guardarPrueba, leerAjuste, guardarAjuste, AJUSTE_TRAS_CAIDA } from './prueba-grafica.js';
import { deserializarPartida } from './estado.js';

const URL_EDITOR = new URL('../../../editor.html', import.meta.url).href;
const aviso = document.getElementById('arranque');

async function iniciar() {
  const tiempos = { codigo: performance.now() }; // para «Calidad gráfica»: cuánto tarda en cargar
  // Calidad gráfica elegida en el menú (o automática: la que midió rendimiento.html; si no, Baja en táctil y Media en el resto)
  let nivelCalidad = resolverCalidad(leerPreferencia(), esTactil());
  const tactil = esTactil();
  let juego = null, prueba = null, grafica = '', triangulos = 0, lugar = 'reino', faseCarga = '';
  const probar = new URLSearchParams(location.search).has('prueba-grafica'); // busca qué tumba la gráfica (prueba-grafica.js)
  let texturas = texturasDe(nivelCalidad, { tactil, movil: esMovil(tactil), ligero: leerLigero() });
  let estado = null, ronda = probar ? null : leerAjuste() || (leerLigero() ? AJUSTE_TRAS_CAIDA : null), cartel = null, testigo = null, seguirPrueba = null, acabarRonda = null;
  if (ronda) { // este dispositivo necesita quitar algo: lo encontró la prueba, o ya se ha caído una vez (también vale al cambiar entre Media y Alta)
    for (const n of ['media', 'alta']) Object.assign(NIVELES[n], ronda.nivel);
    if (ronda.texturas) texturas = ronda.texturas;
  }
  if (probar) {
    estado = leerPrueba() || { resultados: [], nivel: nivelCalidad === 'baja' ? 'media' : nivelCalidad };
    ronda = siguienteRonda(estado.resultados) || RONDAS[0];
    nivelCalidad = ronda.nivelDe || estado.nivel; Object.assign(NIVELES[nivelCalidad], ronda.nivel);
    texturas = ronda.texturas || texturasDe(nivelCalidad, { tactil, movil: esMovil(tactil), ligero: leerLigero() });
    document.body.classList.add('probando');
    cartel = document.createElement('div'); cartel.className = 'prueba-grafica'; document.body.append(cartel);
    const cabecera = `Prueba ${estado.resultados.length + 1} (${ronda.nombre}). No toques nada: se recarga sola. `;
    const contar = t => { cartel.textContent = cabecera + t; };
    contar('Cargando…');
    let acabada = false;
    acabarRonda = (ok, texto) => {
      if (acabada) return; acabada = true;
      estado.resultados.push({ id: ronda.id, nombre: ronda.nombre, ok, texto });
      const sigue = guardarPrueba(estado) && siguienteRonda(estado.resultados);
      mundo.dibujar = false; mundo.soltarGraficos();
      if (sigue) { contar(ok ? 'Aguanta.' : 'Se ha caído.'); setTimeout(() => location.reload(), 1500); return; }
      guardarPrueba(null); cartel.remove();
      const r = resumen(estado.resultados), queda = guardarAjuste(estado.resultados);
      if (queda) { olvidarPerdidas(); guardarPreferencia(estado.nivel); r.titulo += ` El juego ya queda así en este dispositivo, en calidad ${NIVELES[estado.nivel].nombre}.`; }
      fallo(r.titulo, [...r.lineas, `${grafica} · ${NIVELES[estado.nivel].nombre} · ${lugar} · ${lienzo()}. Haz una captura de esta pantalla.`]);
    };
    seguirPrueba = () => {
      if (acabada) return;
      if (ronda.vigilada) {
        testigo.fino = false;
        prueba = new PruebaGrafica(mundo, {
          alPaso: ({ n, total, grupo }) => contar(`Mapa por partes: ${n} de ${total} · ${grupo}`),
          alAcabar: (texto, ok) => acabarRonda(ok, texto)
        });
        mundo.alFotograma(() => prueba.actualizar());
        window.__cronicas.prueba = prueba; mundo.dibujar = true; // desde aquí decide ella qué se ve
      } else { // el mapa entero, como al jugar
        contar('Dibujando el mapa entero…'); mundo.dibujar = true;
        setTimeout(() => acabarRonda(true, `aguanta cargando y 12 s dibujando ${(triangulos / 1e6).toFixed(1)} M de triángulos`), 12000);
      }
    };
  }
  // El dispositivo se ha quedado sin gráfica: se guarda y se vuelve a entrar gastando menos memoria (calidad.js)
  const alPerderGraficos = ({ oculta }) => {
    if (probar) { if (prueba) prueba.perdido(); else if (testigo) testigo.caer(); else acabarRonda(false, `se cae ${juego && juego.estado === 'titulo' ? 'al dibujar' : 'al cargar' + faseCarga}`); return; }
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
    texturas, ajustes: ronda && ronda.ajustes
  });
  grafica = nombreGrafica(mundo.renderer);
  // recargar soltando antes la gráfica: si no, los dos mundos comparten memoria un momento y un móvil no puede con ellos
  const recargar = () => { mundo.soltarGraficos(); setTimeout(() => location.reload(), 250); };
  mundo.escena.o.alFasePreparar = n => { faseCarga = ` (tras ${n})`; };
  if (ronda) Object.assign(mundo.escena.o, ronda.motor);
  if (probar) {
    if (ronda.vigilada) testigo = new TestigoGrafico(mundo, { alPaso: n => { cartel.dataset.paso = n; }, alCaer: donde => acabarRonda(false, `se cae al cargar${faseCarga}, en ${donde}`) });
  }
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
    dibujar: v => { mundo.dibujar = v && !probar; }, // la prueba decide cuándo
    avisoNavegador: avisoSitioOrdenador(tactil, escalaPagina()),
    quieto: esMovil(tactil) && !probar, // en un teléfono, detrás del título hay una foto fija: no gasta gráfica ni batería
    ajuste: !probar && ronda ? ronda.nombre : '', // lo que se quita en este dispositivo para que no se pare la gráfica
    nivelCalidad,                      // nivel con el que se creó el mundo (js/calidad.js)
    recargar, // cambiar la calidad base exige recrear el mundo
    alSalir: recargar   // volver al título = recargar la app (la partida ya está guardada)
  });
  // triángulos de todo el fotograma, sombras incluidas (info.render solo guarda los de la última pasada)
  let suma = 0; const info = mundo.renderer.info, apuntar = info.update;
  info.update = function (n, modo, veces) { if (modo === 4) suma += n / 3 * veces; return apuntar.apply(this, arguments); };
  mundo.alFotograma(dt => { if (juego.activo) juego.actualizar(dt); if (suma > 1000) triangulos = suma; suma = 0; });
  aviso.remove();
  await juego.entrar();
  window.__cronicas = { mundo, juego };   // depuración y pruebas automatizadas
  if (probar) seguirPrueba();
}

// Página en blanco con un aviso. detalle: letra pequeña (un texto o varios); buscar: ofrece la prueba que busca la causa
function fallo(texto, detalle, buscar) {
  aviso.classList.add('error'); aviso.classList.toggle('lista', Array.isArray(detalle)); aviso.textContent = '';
  const poner = (tipo, t, ir) => { const e = document.createElement(tipo); e.textContent = t; if (ir) e.addEventListener('click', ir); aviso.append(e); };
  poner('p', texto); for (const d of [].concat(detalle || [])) poner('small', d);
  poner('button', 'Volver al juego', () => { location.href = location.pathname; });
  if (buscar) poner('button', 'Buscar qué falla (unos minutos)', () => { location.href = location.pathname + '?prueba-grafica'; });
  // lo que se ve de verdad: en un móvil la página puede haber quedado más ancha que la pantalla
  const ajustar = () => { const v = window.visualViewport; if (v) Object.assign(aviso.style, { inset: 'auto', left: v.offsetLeft + 'px', top: v.offsetTop + 'px', width: v.width + 'px', height: v.height + 'px' }); };
  ajustar(); if (window.visualViewport) window.visualViewport.addEventListener('resize', ajustar);
  document.body.append(aviso);
}
iniciar().catch(err => {
  console.error('[Crónicas]', err);
  const m = String(err && err.message || err);
  // Tras una caída, Chrome puede negar los gráficos a la página un par de minutos: la prueba espera y sigue
  const p = new URLSearchParams(location.search).has('prueba-grafica') && leerPrueba();
  if (/webgl context/i.test(m) && p && (p.esperas = (p.esperas || 0) + 1) <= 40) {
    guardarPrueba(p); for (const c of document.querySelectorAll('.prueba-grafica')) c.textContent = 'El navegador ha apartado los gráficos un momento tras la caída. La prueba sigue sola; no toques nada.';
    setTimeout(() => location.reload(), 15000); return;
  }
  if (/webgl context/i.test(m)) fallo(TEXTO_PERDIDA.parar, '', true); else fallo('No se pudo iniciar el juego: ' + m);
});
