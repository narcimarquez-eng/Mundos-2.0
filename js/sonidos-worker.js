// Calcula los sonidos fuera del hilo principal (hasta medio segundo cada uno): js/sonido-lugares.js le pide y él devuelve
import { sintetizar, sintetizarVoz } from './sonidos-sintesis.js';

self.onmessage = e => {
  const { id, tipo, texto, opciones } = e.data;
  try { const d = tipo === 'voz' ? sintetizarVoz(texto, opciones) : sintetizar(tipo, opciones); self.postMessage({ id, d }, [d.buffer]); }
  catch (err) { self.postMessage({ id, error: String(err && err.message) }); }
};
