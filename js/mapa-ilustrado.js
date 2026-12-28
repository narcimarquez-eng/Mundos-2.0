// Mapa ilustrado de un escenario, estilo pergamino, para enseñar al jugador: relieve sombreado con curvas de nivel, agua,
// caminos, bosques, pueblos y monumentos. Norte (z−) arriba. (Para medir y depurar, WorldAPI.captureMap.)
//   const mapa = dibujarMapa(window.Escenario, esc, { ancho: 1024 });
//   contenedor.appendChild(mapa.canvas);
//   const { u, v } = mapa.aMapa(x, z);  // 0–1 desde la esquina superior izquierda; mapa.aMundo(u, v) es la inversa
// Se dibuja una vez: guárdalo. Lo que cambia en la partida (jugador, objetivos) ponlo encima con aMapa.
import { medidorAgua } from './world-medicion.js';

const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const mezcla = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k);
// de lo bajo a lo alto
const TINTES = [[188, 178, 122], [214, 194, 142], [199, 168, 118], [226, 214, 190]];
const TINTA = '#4a3420', AGUA = [104, 142, 150], ORILLA = [58, 84, 92];
const CAMINO = { tierra: '#8a5f36', arena: '#8a5f36', barro: '#6b4a2c', grava: '#7d6a55', nieve: '#8b8f96' };

const crearLienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// azar con semilla: el mismo mundo da siempre el mismo dibujo
const azar = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

function tinte(k) {
  const p = lim(k, 0, 0.9999) * (TINTES.length - 1), i = Math.floor(p);
  return mezcla(TINTES[i], TINTES[i + 1], p - i);
}

function arbol(g, x, y, t, conifera) {
  g.beginPath();
  if (conifera) { g.moveTo(x, y - t * 1.5); g.lineTo(x + t * 0.6, y); g.lineTo(x - t * 0.6, y); g.closePath(); }
  else g.arc(x, y - t * 0.7, t * 0.62, 0, Math.PI * 2);
  g.fillStyle = conifera ? '#6f7f4b' : '#7f8a4e'; g.fill(); g.stroke();
}
function casa(g, x, y, t) {
  g.fillStyle = '#e8d6ae'; g.fillRect(x - t * 0.5, y - t * 0.6, t, t * 0.6); g.strokeRect(x - t * 0.5, y - t * 0.6, t, t * 0.6);
  g.beginPath(); g.moveTo(x - t * 0.68, y - t * 0.6); g.lineTo(x, y - t * 1.2); g.lineTo(x + t * 0.68, y - t * 0.6); g.closePath();
  g.fillStyle = '#a4573a'; g.fill(); g.stroke();
}
function columnas(g, x, y, t) { // ruinas
  g.fillStyle = '#d3c6a6';
  for (const [dx, h] of [[-0.55, 1.1], [0, 0.7], [0.55, 1.25]]) { g.fillRect(x + dx * t - t * 0.14, y - h * t, t * 0.28, h * t); g.strokeRect(x + dx * t - t * 0.14, y - h * t, t * 0.28, h * t); }
}
function arco(g, x, y, t) {
  g.lineWidth *= 2.4; g.beginPath(); g.moveTo(x - t * 0.6, y); g.lineTo(x - t * 0.6, y - t * 0.5); g.arc(x, y - t * 0.5, t * 0.6, Math.PI, 0); g.lineTo(x + t * 0.6, y); g.stroke(); g.lineWidth /= 2.4;
}
function pico(g, x, y, t) {
  g.beginPath(); g.moveTo(x - t * 0.7, y); g.lineTo(x - t * 0.1, y - t * 1.1); g.lineTo(x + t * 0.7, y); g.closePath(); g.fillStyle = '#c9b48b'; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x - t * 0.1, y - t * 1.1); g.lineTo(x + t * 0.12, y - t * 0.45); g.lineTo(x - t * 0.05, y); g.stroke();
}
function faro(g, x, y, t) {
  g.beginPath(); g.moveTo(x - t * 0.38, y); g.lineTo(x - t * 0.22, y - t * 1.35); g.lineTo(x + t * 0.22, y - t * 1.35); g.lineTo(x + t * 0.38, y); g.closePath(); g.fillStyle = '#efe4c8'; g.fill(); g.stroke();
  g.fillStyle = '#a4573a'; g.fillRect(x - t * 0.3, y - t * 0.85, t * 0.6, t * 0.3); g.beginPath(); g.arc(x, y - t * 1.4, t * 0.26, Math.PI, 0); g.fill(); g.stroke();
}
const SIMBOLO = {
  ruina: columnas, construccion: null, puerta_monumental: arco, arco_roca: arco, afloramiento: pico, casa_pueblo: casa, molino: casa, faro, vidriera: columnas
};

// opciones: { ancho (px, 1024), centro {x, z}, lado (m, todo el mundo), simbolos (true) }
export function dibujarMapa(E, esc, opciones = {}, crear = crearLienzo) {
  const T = esc.terreno.tam, lado = lim(Number(opciones.lado) || T, 16, T), c = opciones.centro || { x: 0, z: 0 };
  const W = lim(Math.round(Number(opciones.ancho) || 1024), 128, 2048), x0 = c.x - lado / 2, z0 = c.z - lado / 2;
  const aMapa = (x, z) => ({ u: (x - x0) / lado, v: (z - z0) / lado }), aMundo = (u, v) => ({ x: x0 + u * lado, z: z0 + v * lado });
  const canvas = crear(W, W), g = canvas.getContext('2d'), esPx = W / lado, px = x => (x - x0) * esPx, pz = z => (z - z0) * esPx;

  // 1) Relieve y agua, punto a punto
  const n = Math.min(640, W), cel = lado / n, hs = new Float32Array(n * n), agua = medidorAgua(E, esc), moj = new Uint8Array(n * n);
  let mn = Infinity, mx = -Infinity;
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const x = x0 + (i + 0.5) * cel, z = z0 + (j + 0.5) * cel, h = hs[k] = E.alturaEn(esc, x, z);
    if (agua(x, z) > h) moj[k] = 1;
    if (h < mn) mn = h;
    if (h > mx) mx = h;
  }
  const rango = Math.max(4, mx - mn), cota = [1, 2, 4, 5, 10, 20, 50, 100].find(q => rango / q <= 12) || 200;
  const im = g.createImageData(n, n), d = im.data, rnd = azar(esc.semilla || 7);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const h = hs[k], kx = i < n - 1 ? k + 1 : k, kz = j < n - 1 ? k + n : k, grano = (rnd() - 0.5) * 9;
    let col;
    if (moj[k]) {
      const borde = !moj[kx] || !moj[kz] || (i > 0 && !moj[k - 1]) || (j > 0 && !moj[k - n]);
      col = borde ? ORILLA : AGUA;
    } else {
      const luz = lim(1 + ((hs[kx] - h) + (hs[kz] - h)) / cel * 0.42, 0.58, 1.2); // luz del noroeste
      col = tinte((h - mn) / rango).map(v => v * luz);
      // curva de nivel suavizada: cuántas celdas falta para la cota más cercana, según la pendiente
      // (en lo llano no hay curva: una explanada justo en la cota saldría entera pintada)
      const q = h / cota, sube = Math.hypot(hs[kx] - h, hs[kz] - h), dist = Math.abs(q - Math.round(q)) * cota / (sube + 1e-6);
      if (sube > cel * 0.008 && dist < 1.3) { const f = 1 - 0.2 * lim(1.3 - dist, 0, 1); col = col.map(v => v * f); }
    }
    d[k * 4] = col[0] + grano; d[k * 4 + 1] = col[1] + grano; d[k * 4 + 2] = col[2] + grano; d[k * 4 + 3] = 255;
  }
  const tmp = crear(n, n); tmp.getContext('2d').putImageData(im, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(tmp, 0, 0, W, W);

  // 2) Caminos: trazo oscuro y relleno claro
  g.lineCap = g.lineJoin = 'round';
  for (const cam of esc.caminos || []) {
    if (E.esRio(cam) || !cam.puntos || cam.puntos.length < 2) continue;
    const mu = E.muestrearCamino(cam, 3), a = lim(cam.ancho * esPx * 0.55, W / 340, W / 110);
    for (const [ancho, color] of [[a + W / 340, CAMINO[cam.tipo] || '#6f5a42'], [a, '#e9d9b0']]) {
      g.strokeStyle = color; g.lineWidth = ancho; g.beginPath();
      mu.forEach((q, k) => (k ? g.lineTo(px(q.x), pz(q.z)) : g.moveTo(px(q.x), pz(q.z)))); g.stroke();
    }
  }

  // 3) Símbolos, de norte a sur para que se tapen bien
  if (opciones.simbolos !== false) {
    const t = W / 62, l = [];
    for (const el of esc.elementos || []) {
      const p = el.props || {};
      if (el.tipo === 'bosque') {
        const R = p.radio || 30, cuantos = lim(Math.round(R * R / 26 * (lado > 300 ? 1 : 2)), 6, 90), r = azar((p.semilla || 1) * 7 + 3);
        for (let k = 0; k < cuantos; k++) {
          const a = r() * 6.283, q = Math.sqrt(r()) * R, x = el.x + Math.cos(a) * q, z = el.z + Math.sin(a) * q, con = r() < 0.55, tt = t * (0.55 + r() * 0.25);
          if (agua(x, z) <= E.alturaEn(esc, x, z)) l.push([pz(z), () => arbol(g, px(x), pz(z), tt, con)]);
        }
      } else if (el.tipo === 'pueblo') {
        const R = (p.radio || 40) * 0.72, r = azar(((p.cfg && p.cfg.seed) || 1) + 11), puestos = [];
        for (let k = 0; k < 160 && puestos.length < 16; k++) {
          const x = el.x + (r() * 2 - 1) * R, z = el.z + (r() * 2 - 1) * R;
          if (puestos.some(q => Math.hypot(q[0] - x, q[1] - z) * esPx < t * 1.25)) continue;
          puestos.push([x, z]); l.push([pz(z), () => casa(g, px(x), pz(z), t * 0.85)]);
        }
      } else if (SIMBOLO[el.tipo]) l.push([pz(el.z), () => SIMBOLO[el.tipo](g, px(el.x), pz(el.z), t * 0.9)]);
      else if (el.tipo === 'monolito') l.push([pz(el.z), () => { g.fillStyle = '#b9ab8c'; g.fillRect(px(el.x) - t * 0.17, pz(el.z) - t, t * 0.34, t); g.strokeRect(px(el.x) - t * 0.17, pz(el.z) - t, t * 0.34, t); }]);
      else if (el.tipo === 'cascada') l.push([pz(el.z), () => { g.save(); g.strokeStyle = '#eef6f6'; g.lineWidth = t * 0.13; for (const s of [-0.3, 0, 0.3]) { g.beginPath(); g.moveTo(px(el.x) + s * t, pz(el.z) - t * 0.9); g.lineTo(px(el.x) + s * t, pz(el.z) + t * 0.2); g.stroke(); } g.restore(); }]);
    }
    g.strokeStyle = TINTA; g.lineWidth = Math.max(1, W / 900);
    l.sort((a, b) => a[0] - b[0]);
    for (const [, pintar] of l) pintar();
  }

  // 4) Bordes de pergamino oscurecidos
  const v = g.createRadialGradient(W / 2, W / 2, W * 0.42, W / 2, W / 2, W * 0.74);
  v.addColorStop(0, 'rgba(70,44,20,0)'); v.addColorStop(1, 'rgba(58,34,14,0.75)');
  g.fillStyle = v; g.fillRect(0, 0, W, W);
  return { canvas, lado, centro: { x: c.x, z: c.z }, aMapa, aMundo };
}
