import { mallaFormacion } from './formaciones-malla.js';
self.onmessage = ({ data: { n, plan } }) => {
  try { const m = mallaFormacion(plan); self.postMessage({ n, m }, [m.positions.buffer, m.normals.buffer, m.colors.buffer, m.indices.buffer]); }
  catch (e) { self.postMessage({ n, error: String(e && e.message || e) }); }
};
