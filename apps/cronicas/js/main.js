// Punto de entrada de la app «Crónicas del Umbral Roto». El motor solo aporta el mundo (js/runtime.js);
// toda la lógica del juego vive en esta carpeta (apps/cronicas/).
import { crearMundo } from '../../../js/runtime.js';
import { ModoAventura } from './aventura.js';

const URL_EDITOR = new URL('../../../editor.html', import.meta.url).href;
const aviso = document.getElementById('arranque');

async function iniciar() {
  const mundo = await crearMundo({ contenedor: document.getElementById('vista'), calidad: 'media' });
  const juego = new ModoAventura({
    escena: mundo.escena, camara: mundo.camara, renderer: mundo.renderer, orbita: null,
    getEsc: () => mundo.esc,
    abrir: null,                       // la app no reabre escenarios del editor
    redimensionar: mundo.redimensionar,
    urlEditor: URL_EDITOR,             // enlace opcional «Editor de mundos» en el título
    alSalir: () => location.reload()   // volver al título = recargar la app (la partida ya está guardada)
  });
  mundo.alFotograma(dt => { if (juego.activo) juego.actualizar(dt); });
  aviso.remove();
  await juego.entrar();
  window.__cronicas = { mundo, juego };   // depuración y pruebas automatizadas
}

iniciar().catch(err => {
  console.error('[Crónicas]', err);
  aviso.classList.add('error');
  aviso.textContent = 'No se pudo iniciar el juego: ' + (err && err.message || err);
});
