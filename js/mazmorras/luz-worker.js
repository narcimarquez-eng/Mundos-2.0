// Calcula una parte de la luz de una mazmorra fuera del hilo principal. Rehace el plano (sale siempre igual) y devuelve
// las texturas con solo sus trozos rellenos; js/mazmorras/mazmorra.js las junta.
import { Rejilla } from './rejilla.js';
import { LuzHorneada, repartir, hornear } from './luz.js';
import { levantarSuperficies } from './superficies.js';
import { ponerObstaculos } from './piezas.js';
import { ESTILOS } from './estilos.js';

self.onmessage = async ({ data: { plano, parte, partes } }) => {
  try {
    const rej = new Rejilla(plano), estilo = ESTILOS[plano.estilo] || ESTILOS.cripta; ponerObstaculos(rej);
    const luz = new LuzHorneada(rej, estilo), { rects } = levantarSuperficies(rej), medida = repartir(rects);
    const h = await hornear(luz, rects.filter((_, i) => i % partes === parte), medida, { ms: 120, alAvanzar: avance => self.postMessage({ avance }) });
    self.postMessage({ color: h.color, dir: h.dir }, [h.color.buffer, h.dir.buffer]);
  } catch (e) { self.postMessage({ error: String((e && e.message) || e) }); }
};
