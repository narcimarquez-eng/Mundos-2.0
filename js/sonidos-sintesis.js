// Síntesis de sonidos de ambiente y voces murmuradas, sin archivos ni servicios. Funciones puras: devuelven un Float32Array
// mono entre -1 y 1 y no tocan Web Audio, así que se prueban en Node (test/sonidos.test.js). Las reproduce y las coloca en el
// mapa js/sonido-lugares.js.
//   sintetizar('agua' | 'cascada' | 'fuego' | 'gentio' | 'grillos' | 'pajaros', { sr, semilla })   bucles: el final empalma con el principio
//   sintetizar('martillo' | 'campana', { sr, semilla, tono })             golpes sueltos
//   sintetizarVoz('Hola, forastero.', { sr, semilla, tono, garganta })     murmullo con el ritmo y las vocales del texto
import { azarDe } from './musica-generativa.js';

export const SR = 24000;
const TAU = Math.PI * 2;

// Filtro de dos polos (paso banda con ganancia 1 en el centro), con frecuencia que puede cambiar en marcha
class Banda {
  constructor(sr) { this.sr = sr; this.a = this.b = 0; this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  poner(f, q) { const w = TAU * Math.min(f, this.sr * 0.45) / this.sr, al = Math.sin(w) / (2 * q), a0 = 1 + al; this.b0 = al / a0; this.a1 = -2 * Math.cos(w) / a0; this.a2 = (1 - al) / a0; return this; }
  paso(x) { const y = this.b0 * (x - this.x2) - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}
const grave = (sr, f) => { const k = 1 - Math.exp(-TAU * f / sr); let y = 0; return x => (y += (x - y) * k); };

// Lleva el nivel medio a `rms` sin pasar de `tope`
function nivelar(d, rms, tope = 0.95) {
  let s = 0, m = 0; for (const v of d) { s += v * v; m = Math.max(m, Math.abs(v)); }
  if (!m) return d;
  const k = Math.min(rms / Math.sqrt(s / d.length), tope / m); for (let i = 0; i < d.length; i++) d[i] *= k;
  return d;
}
// Funde la cola con el principio para que el bucle no se note
function empalmar(d, n, cola) {
  const o = d.slice(0, n);
  for (let i = 0; i < cola; i++) { const k = i / cola; o[i] = d[i] * Math.sqrt(k) + d[n + i] * Math.sqrt(1 - k); }
  return o;
}

const BUCLES = {
  // Agua de fuente: un siseo suave y cientos de gotas, cada una un silbido breve que sube
  agua(sr, seg, az) {
    const n = sr * seg, d = new Float32Array(n), b1 = new Banda(sr).poner(900, 0.5), b2 = new Banda(sr).poner(3200, 0.6), ola = [az() * 6, az() * 6];
    for (let i = 0; i < n; i++) { const r = az() * 2 - 1, t = i / sr; d[i] = b1.paso(r) * (0.2 + 0.05 * Math.sin(t * 2.1 + ola[0])) + b2.paso(r) * (0.09 + 0.03 * Math.sin(t * 3.3 + ola[1])); }
    for (let k = 0; k < seg * 95; k++) {
      const i0 = Math.floor(az() * n), f = 420 + az() ** 2 * 2300, dur = 0.012 + az() * 0.05, v = 0.02 + az() ** 3 * 0.16, l = Math.min(n - i0, Math.floor(dur * 5 * sr)); let fase = 0;
      for (let i = 0; i < l; i++) { const t = i / sr; fase += TAU * f * (1 + t * 7) / sr; d[i0 + i] += Math.sin(fase) * v * Math.exp(-t / dur) * Math.min(1, t * 900); }
    }
    return nivelar(d, 0.16);
  },
  // Cascada: rugido grave de la masa de agua, siseo del rocío y golpes sueltos contra la poza
  cascada(sr, seg, az) {
    const n = sr * seg, d = new Float32Array(n), lp = grave(sr, 340), b1 = new Banda(sr).poner(620, 0.45), b2 = new Banda(sr).poner(2600, 0.5); let e = 0.8, ve = 0.8;
    for (let i = 0; i < n; i++) { if (i % 900 === 0) ve = 0.65 + az() * 0.4; e += (ve - e) * 0.0006; const r = az() * 2 - 1; d[i] = lp(r) * 1.5 * e + b1.paso(r) * 0.34 + b2.paso(az() * 2 - 1) * 0.13 * (1.5 - e); }
    for (let k = 0; k < seg * 16; k++) { const i0 = Math.floor(az() * n), f = 110 + az() * 190, dur = 0.05 + az() * 0.09, v = 0.05 + az() * 0.13, l = Math.min(n - i0, Math.floor(dur * 5 * sr)); for (let i = 0; i < l; i++) { const t = i / sr; d[i0 + i] += Math.sin(TAU * f * t) * v * Math.exp(-t / dur) * Math.min(1, t * 200); } }
    return nivelar(d, 0.16);
  },
  // Fuego: soplo grave que respira y chasquidos sueltos, a veces en racimo
  fuego(sr, seg, az) {
    const n = sr * seg, d = new Float32Array(n), lp = grave(sr, 230), b = new Banda(sr).poner(520, 0.5); let e = 0.6, ve = 0.6;
    for (let i = 0; i < n; i++) { if (i % 1200 === 0) ve = 0.35 + az() * 0.65; e += (ve - e) * 0.0004; const r = az() * 2 - 1; d[i] = (lp(r) * 1.1 + b.paso(r) * 0.16) * e; }
    for (let t = 0.05; t < seg - 0.1; t += 0.03 + az() ** 2 * 0.34) {
      const i0 = Math.floor(t * sr), f = new Banda(sr).poner(900 + az() * 3800, 1.4), v = 0.5 + az() ** 2 * 3.2, k = 0.0015 + az() * 0.006, l = Math.min(n - i0, Math.floor(k * 7 * sr));
      for (let i = 0; i < l; i++) d[i0 + i] += f.paso(az() * 2 - 1) * v * Math.exp(-i / sr / k);
    }
    return nivelar(d, 0.12);
  },
  // Gentío: muchas voces a la vez, tan mezcladas y apagadas que no se distingue ninguna
  gentio(sr, seg, az) {
    const n = sr * seg, d = new Float32Array(n), silabas = 'la que no se me da un pan mira tú lo de ayer y ven aquí ya va cuánto pide eso por dos anda vaya luego sí ni hablar buen tiempo hoy'.split(' ');
    for (let k = 0; k < 11; k++) {
      let i = Math.floor(az() * sr * 1.6) - Math.floor(sr * 0.4); const tono = (k % 2 ? 185 : 108) * (0.88 + az() * 0.3), v = 0.5 + az() * 0.5;
      while (i < n) {
        let frase = ''; for (let q = 4 + Math.floor(az() * 7); q--;) frase += silabas[Math.floor(az() * silabas.length)] + ' ';
        const voz = sintetizarVoz(frase + (az() < 0.3 ? '?' : '.'), { sr, tono, garganta: k % 2 ? 1.15 : 1, semilla: Math.floor(az() * 1e9) });
        for (let j = Math.max(0, -i); j < voz.length && i + j < n; j++) d[i + j] += voz[j] * v;
        i += voz.length + Math.floor(sr * (0.2 + az() * 1.4));
      }
    }
    const a = grave(sr, 1100), b = grave(sr, 1900); for (let i = 0; i < n; i++) d[i] = b(a(d[i]));
    return nivelar(d, 0.13);
  },
  // Grillos: tres, cada uno con su nota y su compás
  grillos(sr, seg, az) {
    const n = sr * seg, d = new Float32Array(n);
    for (let g = 0; g < 3; g++) {
      const f = 3900 + g * 420 + az() * 200, cada = 0.62 + g * 0.17, v = 0.5 - g * 0.12;
      for (let t = az() * cada; t < seg - 0.25; t += cada * (0.94 + az() * 0.12)) {
        const i0 = Math.floor(t * sr), l = Math.floor(0.16 * sr);
        for (let i = 0; i < l && i0 + i < n; i++) { const u = i / sr; d[i0 + i] += Math.sin(TAU * f * u) * v * Math.max(0, Math.sin(TAU * 25 * u)) ** 2 * Math.sin(Math.PI * i / l); }
      }
    }
    return nivelar(d, 0.08);
  },
  // Pájaros: cinco, cada uno con su frase (silbidos que suben, bajan o trinan) y sus silencios
  pajaros(sr, seg, az) {
    const n = sr * seg, d = new Float32Array(n);
    for (let g = 0; g < 5; g++) {
      const f = 2300 + az() * 2300, v = 0.35 + az() * 0.65, frase = Array.from({ length: 2 + Math.floor(az() * 4) }, () => [0.8 + az() * 0.5, (az() - 0.45) * 0.5, 0.05 + az() * 0.13, az() < 0.35 ? 26 + az() * 16 : 0]); // [nota, cuánto resbala, segundos, trino]
      for (let t = az() * 2.2; t < seg - 1.4; t += 1.1 + az() * 2.6) {
        let q = t; for (const [nota, resbala, dura, trino] of frase) {
          const i0 = Math.floor(q * sr), l = Math.floor(dura * sr); let fase = 0;
          for (let i = 0; i < l && i0 + i < n; i++) { const u = i / l; fase += TAU * f * nota * (1 + resbala * u + (trino ? 0.09 * Math.sin(TAU * trino * i / sr) : 0)) / sr; d[i0 + i] += (Math.sin(fase) + 0.14 * Math.sin(2 * fase)) * v * Math.sin(Math.PI * u) ** 0.7; }
          q += dura + 0.02 + az() * 0.05;
        }
      }
    }
    return nivelar(d, 0.07);
  }
};

// Golpes: parciales [proporción, fuerza, segundos] que se apagan
const GOLPES = {
  martillo: { f: 1480, seg: 0.9, p: [[1, 1, 0.16], [1.51, 0.5, 0.12], [2.32, 0.7, 0.2], [2.94, 0.3, 0.09], [4.1, 0.28, 0.07]], ruido: 0.5 },
  campana: { f: 392, seg: 5, p: [[0.5, 0.55, 2.2], [1, 0.8, 1.5], [1.19, 0.6, 1.1], [1.5, 0.28, 0.8], [2, 0.65, 0.9], [2.51, 0.24, 0.5], [3.01, 0.2, 0.35], [4.17, 0.12, 0.2]], ruido: 0.08 }
};

export function sintetizar(tipo, { sr = SR, semilla = 7, seg, tono = 1 } = {}) {
  const az = azarDe(semilla);
  if (BUCLES[tipo]) { const s = seg || { agua: 5, cascada: 7, fuego: 6, gentio: 9, grillos: 6, pajaros: 11 }[tipo], cola = Math.floor(sr * 0.4); return empalmar(BUCLES[tipo](sr, s + 0.5, az), Math.floor(sr * s), cola); }
  const G = GOLPES[tipo]; if (!G) throw new Error('Sonido desconocido: ' + tipo);
  const n = Math.floor(sr * G.seg), d = new Float32Array(n), hp = new Banda(sr).poner(3400, 0.7);
  for (const [r, v, s] of G.p) { const w = TAU * G.f * tono * r * (1 + (az() - 0.5) * 0.004) / sr, f0 = az() * TAU; for (let i = 0; i < n; i++) d[i] += Math.sin(w * i + f0) * v * Math.exp(-i / sr / s); }
  for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (d[i] + hp.paso(az() * 2 - 1) * G.ruido * 6 * Math.exp(-t / 0.006)) * Math.min(1, t * 1500) * Math.min(1, (G.seg - t) * 8); }
  return nivelar(d, 1, 0.8);
}

// ---- Voz ----
// Timbre de cada vocal: las tres resonancias de la boca (Hz) y su fuerza
const VOCAL = { a: [760, 1300, 2550], e: [480, 1850, 2550], i: [300, 2200, 2950], o: [490, 920, 2450], u: [330, 760, 2300] };
const NASAL = [270, 1050, 2200], LIQUIDA = [370, 1250, 2500];
const TILDE = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' };

// Trocea el texto en sonidos: { c: 'v' vocal | 's' sorda silbante | 'g' golpe | 'n' suave | 'p' pausa, f, seg, ac (acento), fin }
export function sonidosDe(texto) {
  const l = [], t = String(texto).toLowerCase(); let ult = null;
  for (let i = 0; i < t.length; i++) {
    const c = t[i], v = TILDE[c] || c;
    if (VOCAL[v]) {
      if (v === 'u' && (t[i - 1] === 'q' || (t[i - 1] === 'g' && /[eiéí]/.test(t[i + 1] || '')))) continue; // «que», «gui»: la u no suena
      l.push(ult = { c: 'v', f: VOCAL[v], seg: TILDE[c] ? 0.115 : 0.078, ac: TILDE[c] ? 1 : 0 });
    } else if (c === 'h' || c === '¿' || c === '¡' || c === '«' || c === '»') continue;
    else if (/[szfjxc]/.test(c)) { if (c === 'c' && !/[eiéíh]/.test(t[i + 1] || '')) l.push({ c: 'g', seg: 0.045, f: 1700 }); else l.push({ c: 's', seg: 0.06, f: /[jx]/.test(c) ? 1500 : c === 'f' ? 2600 : 4300 }); }
    else if (/[ptkqbdgv]/.test(c)) l.push({ c: 'g', seg: 0.042, f: /[pbv]/.test(c) ? 700 : /[td]/.test(c) ? 2700 : 1600 });
    else if (/[mnñ]/.test(c)) l.push({ c: 'n', seg: 0.05, f: NASAL });
    else if (/[lryw]/.test(c)) l.push({ c: 'n', seg: 0.042, f: LIQUIDA });
    else if (/[,;:]/.test(c)) l.push({ c: 'p', seg: 0.17 });
    else if (/[.!?…]/.test(c)) { if (ult) { ult.fin = c; ult.seg = Math.max(ult.seg, 0.13); } if (l.length && l[l.length - 1].c !== 'p') l.push({ c: 'p', seg: 0.27 }); }
  }
  // sin tildes, el acento cae cada dos o tres vocales: basta para que tenga ritmo de habla
  let desde = 0; for (const q of l) if (q.c === 'v') { desde++; if (q.ac) desde = 0; else if (desde >= 3) { q.ac = 0.7; desde = 0; } }
  return l;
}

// tono: Hz de la voz (90–130 grave, 180–240 aguda). garganta: 1 voz de hombre, 1,15 de mujer, 1,28 de niño.
// ritmo: 1 normal; más, habla más deprisa. temblor: 0–1, voz de anciano
export function sintetizarVoz(texto, { sr = SR, tono = 120, garganta = 1, ritmo = 1, temblor = 0, semilla = 3, maximo = 7 } = {}) {
  const az = azarDe(semilla), S = sonidosDe(texto), total = Math.min(maximo, S.reduce((a, q) => a + q.seg, 0) / ritmo) + 0.12, n = Math.floor(total * sr), d = new Float32Array(n);
  const R = [0, 1, 2].map(() => new Banda(sr)), aire = new Banda(sr).poner(2600, 1.3), F = [500, 1400, 2500], Q = [5, 9, 10], fuerza = [1, 0.62, 0.26], lp = grave(sr, 3600);
  let i = 0, fase = 0, voz = 0, soplo = 0, f0 = tono, enFrase = 0, deriva = 0;
  const largo = S.map(() => 0); { let a = 0; for (let k = S.length - 1; k >= 0; k--) { a = S[k].c === 'p' && S[k].seg > 0.2 ? 0 : a + 1; largo[k] = a; } } // sonidos que faltan para acabar la frase
  for (let k = 0; k < S.length && i < n; k++) {
    const q = S[k], N = Math.max(1, Math.floor(q.seg / ritmo * (0.9 + az() * 0.2) * sr)), sonora = q.c === 'v' || q.c === 'n';
    if (q.c === 'p') enFrase = 0; else enFrase++;
    const cae = 1.1 - 0.22 * enFrase / Math.max(1, enFrase + largo[k]), sube = q.fin === '?' ? 1.35 : q.fin === '!' ? 1.14 : q.fin ? 0.86 : 1; // la voz baja al avanzar; al preguntar, sube al final
    deriva = deriva * 0.6 + (az() - 0.5) * 0.05;
    const meta = tono * cae * sube * (1 + (q.ac || 0) * 0.13 + deriva), vv = q.c === 'v' ? 0.8 + (q.ac || 0) * 0.25 : q.c === 'n' ? 0.42 : 0, vs = q.c === 's' ? 0.2 : 0;
    if (!sonora && q.c !== 'p') aire.poner(q.f, 1.3);
    for (let j = 0; j < N && i < n; j++, i++) {
      if (j % 48 === 0) { if (sonora) for (let m = 0; m < 3; m++) { F[m] += (q.f[m] * garganta - F[m]) * 0.13; } for (let m = 0; m < 3; m++) R[m].poner(F[m], Q[m]); }
      const t = i / sr; f0 += (meta - f0) * 0.0012; voz += (vv - voz) * 0.004; soplo += (vs - soplo) * 0.006;
      fase += f0 * (1 + 0.008 * Math.sin(TAU * 5.1 * t) + temblor * 0.045 * Math.sin(TAU * 6.3 * t)) / sr; if (fase >= 1) fase -= 1;
      // pulso de las cuerdas vocales: se abre despacio, se cierra de golpe
      const pulso = fase < 0.42 ? 0.5 - 0.5 * Math.cos(Math.PI * fase / 0.42) : fase < 0.58 ? Math.cos(Math.PI / 2 * (fase - 0.42) / 0.16) : 0;
      const r = az() * 2 - 1, x = ((pulso - 0.31) + r * 0.05) * voz * (1 - temblor * 0.25 * (0.5 + 0.5 * Math.sin(TAU * 6.3 * t)));
      let y = 0; for (let m = 0; m < 3; m++) y += R[m].paso(x) * fuerza[m] * (m ? 1.8 : 1);
      const golpe = q.c === 'g' && j > N * 0.62 ? 0.3 * Math.exp(-(j - N * 0.62) / sr / 0.007) : 0;
      d[i] = lp(y * 2.2 + aire.paso(r) * (soplo + golpe));
    }
  }
  const util = d.slice(0, Math.min(n, i + Math.floor(sr * 0.1))), f = Math.floor(sr * 0.03);
  for (let j = 0; j < f && j < util.length; j++) { util[j] *= j / f; util[util.length - 1 - j] *= j / f; }
  return nivelar(util, 0.15, 0.85);
}
