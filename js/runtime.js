// Runtime del motor Mundos 3D: carga y ejecuta un mundo SIN el editor, para que cualquier aplicación (juegos,
// recorridos, experiencias) lo use como base. El motor crea y exporta mundos (editor + WorldAPI → .blueprint.json /
// .escenario.json); las aplicaciones viven aparte (carpeta apps/) y solo hablan con el motor a través de este módulo.
//
// Requisitos de la página que lo importe (ver apps/cronicas/index.html):
//  · importmap de «three» y «three/addons/» (Three.js 0.187.0)
//  · scripts clásicos del motor, en este orden: escenario-core.js, rally-disenado.js, pradera-atlas.js,
//    texturas-lib.js, catalogo-rpg.js, almacen.js
//
// Uso:
//   import { crearMundo } from '<ruta-del-motor>/js/runtime.js';
//   const mundo = await crearMundo({ contenedor: document.getElementById('vista') });
//   await mundo.cargarBlueprint('mundos/mi-mundo.blueprint.json');
//   mundo.alFotograma(dt => { /* lógica de la aplicación */ });
import * as THREE from 'three';
import { ponerAjustes } from './ajustes-grafica.js';
import { leerSombrasConLod } from './sombra-sol.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Escena3D } from './escena-3d.js';
import { crearMundoAPI } from './api.js';
import { escalaPagina } from './escala-pagina.js';
import { limitarTexturas, soltarGraficos, graficosSoltados } from './memoria-grafica.js';
import { calidadDispositivo } from './calidad-dispositivo.js';

export const VERSION_RUNTIME = '1.0.0';

const SCRIPTS_REQUERIDOS = ['Escenario', 'Almacen'];

export async function crearMundo(opciones) {
  const o = Object.assign({
    contenedor: null,        // elemento donde se inserta el canvas (obligatorio)
    calidad: 'media',        // 'baja' | 'media' | 'alta' | 'auto' (la que midió la prueba de rendimiento; js/calidad-dispositivo.js)
    pradera: true,           // hierba orgánica
    pueblosReales: true,     // pueblos 3D completos cerca de la cámara
    texturasSuelo: true,
    arbolesRealistas: true,
    orbita: false,           // crea unos OrbitControls (desactivados si la app controla la cámara)
    fov: 60,
    antialias: true,         // bordes suaves al dibujar directo. Con efectos (bloom, SSAO) no actúa y gasta mucha memoria: ponlo en false
    texturas: 0,             // tamaño máximo de las fotos que se repiten, para gastar menos memoria (js/memoria-grafica.js); 0, sin límite
    ajustes: null,           // { sinRelieve: true… } para una gráfica que no puede con el suelo completo (js/ajustes-grafica.js)
    alPerderGraficos: null,  // ({ oculta }) el dispositivo ha retirado la gráfica: guarda y recarga la página. Sin ella, recarga el motor
    alAviso: null,           // (texto) avisos del motor
    alCargarModelos: null    // (n) modelos .glb pendientes de cargar
  }, opciones || {});
  if (!o.contenedor) throw new Error('crearMundo: falta «contenedor»');
  for (const g of SCRIPTS_REQUERIDOS) {
    if (!window[g]) throw new Error(`crearMundo: falta window.${g}. Incluye los scripts clásicos del motor (escenario-core.js, almacen.js…) antes del módulo de la aplicación.`);
  }
  if (o.calidad === 'auto') {
    const nivel = calidadDispositivo({ tactil: matchMedia('(pointer: coarse)').matches });
    o.calidad = nivel === 'baja' ? 'baja' : 'media'; // la «Alta» de la prueba es la base media con más resolución
  }
  const E = window.Escenario, A = window.Almacen;

  if (ponerAjustes(o.ajustes).sombraLod) leerSombrasConLod();
  const renderer = new THREE.WebGLRenderer({ antialias: o.antialias !== false });
  limitarTexturas(renderer, o.texturas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, o.calidad === 'alta' ? 2 : 1.5) * escalaPagina());
  renderer.shadowMap.enabled = o.calidad !== 'baja';
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  o.contenedor.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(o.fov, 1, 0.3, 30000);
  const orbita = o.orbita ? new OrbitControls(camara, renderer.domElement) : null;
  if (orbita) { orbita.enableDamping = true; orbita.dampingFactor = 0.08; orbita.maxPolarAngle = Math.PI * 0.495; }

  function redimensionar() {
    const r = o.contenedor.getBoundingClientRect();
    renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
    camara.aspect = r.width / Math.max(1, r.height);
    camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(redimensionar);
  observador.observe(o.contenedor);
  redimensionar();

  const escena = new Escena3D({
    scene, renderer, editor: false, calidad: o.calidad, controles: orbita,
    recorteLejano: o.recorteLejano !== false, maxLuces: o.maxLuces, resolucionDinamica: o.resolucionDinamica,
    arbolesRealistas: o.arbolesRealistas, texturasSuelo: o.texturasSuelo, pueblosReales: o.pueblosReales, pradera: o.pradera,
    etiquetas: false, mostrarAreas: false,
    cargarModeloLocal: id => A.cargarModelo(id),
    alAviso: t => { if (o.alAviso) setTimeout(() => o.alAviso(t), 0); },
    alCargar: n => { if (o.alCargarModelos) o.alCargarModelos(n); }
  });

  let esc = null;
  // Abre un escenario en memoria (lo usan WorldAPI.loadBlueprint y cargarEscenario). Nunca lo guarda en el
  // almacén del editor: la aplicación no ensucia la lista de escenarios del usuario.
  function abrir(nuevo) {
    esc = nuevo;
    escena.construir(esc);
    escena.setMostrarAreas(false);
    const tam = esc.terreno.tam;
    camara.far = Math.max(8000, tam * 10);
    camara.updateProjectionMatrix();
    if (orbita) { orbita.maxDistance = tam * 3; orbita.update(); }
  }

  const api = crearMundoAPI({
    modo: 'runtime', E, A, THREE,
    getEsc: () => esc,
    getEscena: () => escena,
    camara, orbita,
    abrir, redimensionar
  });

  // Bucle: primero la aplicación (cámara, jugador…), luego el motor (LOD, vegetación, agua) y el render
  const suscriptores = new Set();
  let tPrev = performance.now(), vivo = true, raf = 0, tFoco = 0;
  function bucle(t) {
    if (!vivo) return;
    const dt = Math.min(0.05, (t - tPrev) / 1000); tPrev = t;
    if (esc) {
      for (const fn of suscriptores) {
        try { fn(dt); } catch (err) { console.error('[runtime] error en alFotograma', err); }
      }
      if (orbita && orbita.enabled) orbita.update();
      if (!mundo.dibujar) { raf = requestAnimationFrame(bucle); return; } // cargando: ni se calcula ni se dibuja el mundo
      escena.actualizar(dt, camara);
      tFoco += dt;
      if (tFoco > 0.25) {
        tFoco = 0;
        const alto = Math.max(0, camara.position.y - E.sueloEn(esc, camara.position.x, camara.position.z));
        escena.setFoco(camara.position.x, camara.position.z, THREE.MathUtils.clamp(alto * 2 + 80, 60, 700));
      }
      escena.render(camara);
    }
    raf = requestAnimationFrame(bucle);
  }
  raf = requestAnimationFrame(bucle);

  // El dispositivo retira la gráfica (falta de memoria, o la página lleva un rato en segundo plano): ya no se puede dibujar
  let tOculta = document.hidden ? performance.now() : -1e9;
  const alCambiarVista = () => { tOculta = performance.now(); };
  const alPerder = () => {
    if (graficosSoltados(renderer)) return;
    parar();
    const oculta = document.hidden || performance.now() - tOculta < 4000;
    console.warn('[runtime] El dispositivo ha retirado la gráfica' + (oculta ? ' en segundo plano' : ' en marcha (falta de memoria o un fallo al dibujar)'));
    if (o.alPerderGraficos) { o.alPerderGraficos({ oculta }); return; }
    // sin nadie que lo atienda: se recarga, salvo que acabe de pasar (no entrar en un bucle)
    let ultima = 0; try { ultima = +sessionStorage.getItem('mundos.graficos') || 0; sessionStorage.setItem('mundos.graficos', Date.now()); } catch (e) { return; }
    if (Date.now() - ultima > 60000) setTimeout(() => location.reload(), 600);
  };
  // Al irse a otra página se devuelve la memoria enseguida; si se vuelve con «atrás», hay que empezar de nuevo
  const alIrse = () => { parar(); soltarGraficos(renderer); };
  const alVolver = ev => { if (ev.persisted) location.reload(); };
  function parar() { vivo = false; cancelAnimationFrame(raf); }
  renderer.domElement.addEventListener('webglcontextlost', alPerder);
  document.addEventListener('visibilitychange', alCambiarVista);
  addEventListener('pagehide', alIrse); addEventListener('pageshow', alVolver);

  const mundo = {
    version: VERSION_RUNTIME,
    THREE, E, renderer, scene, camara, orbita, escena,
    get esc() { return esc; },
    get sdk() { return escena.sdk; },
    get worldApi() { return api.world; },
    redimensionar,
    // Con `false` el mundo no se actualiza ni se dibuja (alFotograma sigue): para la pantalla de carga de una app
    dibujar: true,
    // Compila los materiales y sube las texturas sin congelar la página; ver Escena3D.preparar
    preparar: opciones => escena.preparar(camara, opciones),
    alturaEn: (x, z) => (esc ? E.alturaEn(esc, x, z) : 0),

    // Carga un Blueprint (objeto o URL) con WorldAPI.loadBlueprint. Devuelve el resultado de loadBlueprint.
    async cargarBlueprint(fuente) {
      let bp = fuente;
      if (typeof fuente === 'string') {
        const r = await fetch(fuente, { cache: 'no-store' });
        if (!r.ok) throw new Error(`No se pudo leer el mundo «${fuente}» (HTTP ${r.status})`);
        bp = await r.json();
      }
      const res = api.world.loadBlueprint(bp);
      if (!res || !res.ok) throw new Error((res && res.error) || 'loadBlueprint falló');
      if (!escena.sdk && escena.reconstruirSDK) escena.reconstruirSDK();
      return res;
    },

    // Carga un .escenario.json exportado desde el editor (objeto, texto o URL)
    async cargarEscenario(fuente) {
      let datos = fuente;
      if (typeof fuente === 'string' && !fuente.trim().startsWith('{')) {
        const r = await fetch(fuente, { cache: 'no-store' });
        if (!r.ok) throw new Error(`No se pudo leer el escenario «${fuente}» (HTTP ${r.status})`);
        datos = await r.json();
      } else if (typeof fuente === 'string') datos = JSON.parse(fuente);
      abrir(E.deserializar(datos).escenario);
      if (!escena.sdk && escena.reconstruirSDK) escena.reconstruirSDK();
      return esc;
    },

    // Registra la lógica de la aplicación; se llama cada fotograma con dt (s). Devuelve la función para quitarla.
    alFotograma(fn) { suscriptores.add(fn); return () => suscriptores.delete(fn); },

    // Deja de dibujar y devuelve la memoria de la gráfica: llámalo antes de recargar la página
    soltarGraficos() { parar(); soltarGraficos(renderer); },

    destruir() {
      parar();
      document.removeEventListener('visibilitychange', alCambiarVista);
      removeEventListener('pagehide', alIrse); removeEventListener('pageshow', alVolver);
      suscriptores.clear();
      observador.disconnect();
      if (orbita) orbita.dispose();
      renderer.dispose();
      soltarGraficos(renderer);
      renderer.domElement.remove();
    }
  };
  return mundo;
}
