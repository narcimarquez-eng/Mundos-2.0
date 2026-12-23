// Luz calculada de una mazmorra: todas las antorchas se suman una sola vez, con sus sombras, y se guardan en una textura.
// Dibujar cuesta lo mismo con 10 que con 500. Sin Three.js.
import { ALTO_PISO } from './plano.js';

// Qué luz da cada objeto del plano: altura sobre su sitio, fuerza (1 = antorcha), alcance y color (o `null`: el del estilo)
export const LUCES = {
  antorcha: { alto: 0.5, sep: 0.34, fuerza: 1, alcance: 11, llama: 0.5 },
  brasero: { alto: 1.35, fuerza: 1.15, alcance: 12, llama: 0.75 },
  velas: { alto: 0.55, fuerza: 0.26, alcance: 5, llama: 0 },
  altar: { alto: 1.75, fuerza: 0.5, alcance: 7, llama: 0 },
  portal: { alto: 1.9, fuerza: 1.1, alcance: 11, llama: 0, color: 'portal' },
  resplandor: { alto: 1.2, fuerza: 2.4, alcance: 15, llama: 0, color: 'abismo' },
  lampara: { alto: 0.35, fuerza: 2.6, alcance: 24, llama: 0, halo: 3.4, caida: 0.07 },
  // luz que entra por las vidrieras: llega lejos y apenas pierde fuerza
  vidriera: { alto: 4.5, sep: 1.4, fuerza: 0.6, alcance: 34, llama: 0, halo: 0, caida: 0.008, color: 'cristal' },
  roseton: { alto: 0, sep: 1.6, fuerza: 1.1, alcance: 46, llama: 0, halo: 0, caida: 0.005, color: 'cristal' }
};
export const ESCALA_LUZ = 5; // lo más brillante que guarda la textura

export class LuzHorneada {
  constructor(rejilla, estilo) {
    this.rej = rejilla; this.estilo = estilo; this.luces = []; this.cubos = new Map();
    for (const o of rejilla.plano.objetos) this.poner(o);
    const area = rejilla.plano.espacios.map(e => e.rects.reduce((s, r) => s + (r[2] - r[0]) * (r[3] - r[1]), 0)), suma = area.map(() => [0, 0, 0]);
    for (const l of this.luces) for (let i = 0; i < 3; i++) suma[l.e][i] += l.color[i] * l.fuerza;
    // lo que rebota en paredes y techo: una luz pareja en cada sala según las que tenga
    this.ambiente = suma.map((s, i) => { const k = 2.6 / Math.pow(area[i] + 40, 0.82); return s.map((v, j) => estilo.ambiente[j] + v * k); });
  }
  poner(o) {
    const d = LUCES[o.t]; if (!d || o.sinLuz) return;
    const amplia = Math.pow(this.rej.plano.escala || 1, 0.6); // en salas más grandes cada luz llega más lejos
    const e = this.rej.plano.espacios[o.e], y0 = (o.t === 'antorcha' && e.tipo === 'escalera' ? 0 : -e.piso * ALTO_PISO) + (o.y || 0), a = (o.r || 0) * Math.PI / 180, g = (o.grande ? 1.5 : 1) * (o.floja ? 0.5 : 1);
    const l = { x: o.x + Math.sin(a) * (d.sep || 0), y: y0 + d.alto * (o.grande ? 1.35 : 1), z: o.z + Math.cos(a) * (d.sep || 0), fuerza: d.fuerza * g * Math.sqrt(amplia), alcance: d.alcance * (o.grande ? 1.25 : 1) * amplia, caida: (d.caida || 0.32) / amplia, halo: d.halo, color: this.estilo.colores[o.color || d.color || 'fuego'], e: o.e, llama: d.llama * g, tono: o.color || d.color || 'fuego' };
    this.luces.push(l);
    const R = l.alcance;
    for (let z = Math.floor((l.z - R) / 8); z <= Math.floor((l.z + R) / 8); z++) for (let x = Math.floor((l.x - R) / 8); x <= Math.floor((l.x + R) / 8); x++) { const c = x + z * 1000; if (!this.cubos.has(c)) this.cubos.set(c, []); this.cubos.get(c).push(l); }
  }
  // Luz que llega a un punto con normal n. Deja en `out`: [r, g, b, dx, dy, dz] (d: de dónde viene, menos larga cuanto más repartida)
  en(x, y, z, nx, ny, nz, out, blando = 0) {
    out[0] = out[1] = out[2] = out[3] = out[4] = out[5] = 0; let peso = 0;
    const lista = this.cubos.get(Math.floor(x / 8) + Math.floor(z / 8) * 1000); if (!lista) return out;
    for (const l of lista) {
      const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz, R = l.alcance; if (d2 > R * R) continue;
      const d = Math.sqrt(d2) || 1e-3, cos = nx || ny || nz ? (dx * nx + dy * ny + dz * nz) / d : 0.6; if (cos <= 0) continue;
      const v = 1 - (d2 * d2) / (R * R * R * R), i = l.fuerza * 3.4 * v * v / (1 + d2 * l.caida) * cos; if (i < 0.004) continue;
      const q = blando * d * 0.05;
      if (!this.rej.libre(x, y, z, l.x + (blando ? (azar2(x, z + y) - 0.5) * q : 0), l.y + (blando ? (azar2(z, x - y) - 0.5) * q : 0), l.z + (blando ? (azar2(y, x + z) - 0.5) * q : 0))) continue;
      out[0] += l.color[0] * i; out[1] += l.color[1] * i; out[2] += l.color[2] * i;
      out[3] += dx / d * i; out[4] += dy / d * i; out[5] += dz / d * i; peso += i;
    }
    if (peso > 0) { out[3] /= peso; out[4] /= peso; out[5] /= peso; }
    return out;
  }
}
// Donde se juntan muchas luces no se quema: factor que encoge lo muy brillante
export const suavizar = (r, g, b) => 1 / (1 + 0.42 * Math.max(r, g, b));
const azar2 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// Trabajo largo a ratos: `await pausa()` suelta el hilo si ya ha pasado el rato. Si la página va lenta (cada vuelta espera a
// que se dibuje un fotograma largo), los ratos crecen con ella y el trabajo no se eterniza.
export function crearPausa(ms = 14) {
  let t0 = performance.now(), rato = ms;
  return async (antes) => {
    const t = performance.now(); if (t - t0 < rato) return; if (antes) antes();
    await new Promise(f => setTimeout(f, 0)); t0 = performance.now(); rato = Math.max(ms, Math.min(250, t0 - t));
  };
}

// Reparte rectángulos (en téxeles, con 1 de margen) en una textura por estantes. Devuelve { ancho, alto } y pone x, y a cada uno
export function repartir(rects) {
  let area = 0; for (const r of rects) area += (r.w + 2) * (r.h + 2);
  const maxW = rects.reduce((m, r) => Math.max(m, r.w + 2), 0);
  let W = 256; while (W < maxW || W * W < area * 0.9) W *= 2;
  let x = 0, y = 0, fila = 0;
  for (const r of rects.slice().sort((a, b) => b.h - a.h)) { if (x + r.w + 2 > W) { x = 0; y += fila; fila = 0; } r.x = x + 1; r.y = y + 1; x += r.w + 2; fila = Math.max(fila, r.h + 2); }
  return { ancho: W, alto: Math.ceil((y + fila) / 4) * 4 };
}

// Rellena las dos texturas (luz y dirección) a trozos, soltando el hilo cada pocos milisegundos.
// Cada rect trae `punto(i, j, p)`: deja en p = [x, y, z, nx, ny, nz, sombraDeRincon] el sitio del téxel, o devuelve false.
export async function hornear(luz, rects, medida, { ms = 14, alAvanzar } = {}) {
  const { ancho: W, alto: H } = medida, color = new Uint8Array(W * H * 4), dir = new Uint8Array(W * H * 4), p = new Float64Array(7), o = new Float64Array(6);
  const pausa = crearPausa(ms), decir = () => { if (alAvanzar) alAvanzar(hechos / rects.length); }; let hechos = 0;
  const guardar = (k, r, g, b, x, y, z) => { const m = suavizar(r, g, b), c = v => Math.min(255, Math.sqrt(v * m / ESCALA_LUZ) * 255 + 0.5) | 0; color[k] = c(r); color[k + 1] = c(g); color[k + 2] = c(b); color[k + 3] = 255; dir[k] = x * 127 + 128; dir[k + 1] = y * 127 + 128; dir[k + 2] = z * 127 + 128; dir[k + 3] = 255; };
  for (const r of rects) {
    const amb = luz.ambiente[r.e], n = r.w * r.h, b = new Float32Array(n * 6), ok = new Uint8Array(n);
    for (let j = 0; j < r.h; j++) {
      for (let i = 0; i < r.w; i++) {
        if (!r.punto(i, j, p)) continue;
        const k = j * r.w + i; ok[k] = 1; luz.en(p[0], p[1], p[2], p[3], p[4], p[5], o, 1);
        const a = p[6]; b[k * 6] = o[0] + amb[0] * a; b[k * 6 + 1] = o[1] + amb[1] * a; b[k * 6 + 2] = o[2] + amb[2] * a; b[k * 6 + 3] = o[3]; b[k * 6 + 4] = o[4]; b[k * 6 + 5] = o[5];
      }
      await pausa(decir);
    }
    // suaviza el borde de las sombras y rellena margen y huecos con el vecino más cercano
    const v = new Float32Array(6);
    for (let j = -1; j <= r.h; j++) for (let i = -1; i <= r.w; i++) {
      v.fill(0); let s = 0;
      for (let y = Math.max(0, j - 1); y <= Math.min(r.h - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(r.w - 1, i + 1); x++) { const k = y * r.w + x; if (!ok[k]) continue; const q = x === i && y === j ? 4 : x === i || y === j ? 2 : 1; s += q; for (let c = 0; c < 6; c++) v[c] += b[k * 6 + c] * q; }
      if (s) for (let c = 0; c < 6; c++) v[c] /= s; else { v[0] = amb[0]; v[1] = amb[1]; v[2] = amb[2]; }
      guardar(((r.y + j) * W + r.x + i) * 4, v[0], v[1], v[2], v[3], v[4], v[5]);
    }
    hechos++;
  }
  return { ancho: W, alto: H, color, dir };
}
