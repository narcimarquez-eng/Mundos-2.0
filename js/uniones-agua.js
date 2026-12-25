// Uniones del agua: cómo desemboca un río en el mar o en un lago, cómo entra un afluente en otro río y cómo nace
// de una cascada. Solo afecta a lo que se dibuja (cinta, color, espuma): el nivel del agua para la física sigue
// siendo el de E.nivelesRio. Sin Three.js, para poder probarlo en node.

const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const suave = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
const SOBRE = 0.02; // el río se dibuja 2 cm por encima del agua que lo recibe

// Mar y lagos que pueden recibir un río: { nivel, color, hondura(x, z) } (hondura ≤ 0: ahí no hay agua)
export function aguasQuietas(E, esc) {
  const r = [], a = esc.terreno.agua, alt = (x, z) => E.alturaEn(esc, x, z);
  if (a && a.activa && !a.congelada) {
    const B = E.BIOMAS[esc.terreno.bioma] || E.BIOMAS.templado;
    r.push({ tipo: 'mar', nivel: a.nivel, color: a.color || B.agua, k: 0.5, hondura: (x, z) => (E.dentro(esc, x, z) ? a.nivel - alt(x, z) : 5) });
  }
  for (const el of esc.elementos || []) {
    if (el.tipo !== 'lago' || el.props.lava || el.props.congelada) continue;
    const nivel = alt(el.x, el.z) + (el.y || 0) + (el.props.nivel || 0) + 0.05, R = (el.props.radio || 30) * 1.28;
    r.push({ tipo: 'lago', id: el.id, nivel, color: el.props.color || '#2f6f8f', k: 0.45,
      hondura: (x, z) => (Math.hypot(x - el.x, z - el.z) < R ? nivel - alt(x, z) : -1) });
  }
  return r;
}

function tangentes(mu) {
  return mu.map((m, k) => {
    const a = mu[Math.max(0, k - 1)], b = mu[Math.min(mu.length - 1, k + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    return { dx: dx / l, dz: dz / l };
  });
}

// Espuma de los rápidos por muestra (0–1), según lo que cae el agua: no se corta donde acaba la cuesta, se deshace río abajo
export function espumaRapidos(mu, niv) {
  const r = [];
  for (let k = 0; k < mu.length; k++) {
    const a = Math.max(0, k - 1), b = Math.min(mu.length - 1, k + 1), caida = (niv[a] - niv[b]) / Math.max(0.5, mu[b].d - mu[a].d);
    r.push(Math.max(suave((caida - 0.028) / 0.132), k ? r[k - 1] * Math.exp(-(mu[k].d - mu[k - 1].d) / 4.5) : 0));
  }
  for (let k = mu.length - 2; k >= 0; k--) r[k] = Math.max(r[k], r[k + 1] * Math.exp(-(mu[k + 1].d - mu[k].d) / 1.6)); // y empieza poco a poco
  return r;
}

// El río `o` en el que termina (o del que sale) el punto p; null si no lo toca o si solo empalma con su punta
function rioQueRecibe(E, esc, c, p, nivel) {
  let mejor = null, empalme = false;
  for (const o of esc.caminos || []) {
    if (o === c || o.id === c.id || !E.esRio(o) || !o.puntos || o.puntos.length < 2) continue;
    const mu = E.muestrearCamino(o, 1.35), pr = E.proyectarEnCamino(o, p.x, p.z, mu);
    if (!pr || pr.dist > o.ancho * 0.5 + c.ancho * 0.25) continue;
    if (!o.cerrado && (pr.d < 3 || pr.d > mu[mu.length - 1].d - 3)) { empalme = true; continue; }
    const niv = E.nivelesRio(esc, o, mu);
    const esp = espumaRapidos(mu, niv);
    const lee = (v, d) => { let k = 1; while (k < mu.length - 1 && mu[k].d < d) k++; const a = mu[k - 1], b = mu[k], t = lim((d - a.d) / ((b.d - a.d) || 1), 0, 1); return v[k - 1] + (v[k] - v[k - 1]) * t; };
    const nivelEn = d => lee(niv, d);
    if (Math.abs(nivelEn(pr.d) - nivel) > 2.5) continue;
    if (!mejor || pr.dist < mejor.pr.dist) mejor = { o, mu, pr, nivelEn, espumaEn: d => lee(esp, d), en: (x, z) => E.proyectarEnCamino(o, x, z, mu) };
  }
  return { rio: mejor, empalme };
}

/**
 * Prepara la cinta de un río para dibujarla. mu y niv: sus muestras y niveles (E.muestrearCamino, E.nivelesRio).
 * pies: [{ x, z, ancho }] pies de cascada. Devuelve por muestra: mu, tang, niv, borra (0–1, cuánto se desvanece),
 * dentro (0–1, avance en el agua que lo recibe), mezcla (0–1, color), color, abre (ancho relativo) y espuma;
 * y cubre(k, x, z): si ese punto ya es agua del que recibe.
 */
export function unirRio(E, esc, c, mu0, niv0, pies = []) {
  let mu = mu0.map(m => ({ x: m.x, z: m.z })), niv = Array.from(niv0);
  const quietas = aguasQuietas(E, esc), ancho = c.ancho, L0 = lim(ancho * 1.5, 5, 18);
  const recibe = mu.map(() => null); // agua que manda en cada muestra: { ref, nivel }
  const puntas = { ini: false, fin: false }; // punta que no hay que afilar (ya se funde o empalma)
  let afluente = null;

  // 1) Afluente: la cola gira río abajo dentro del grande y se desvanece en él
  if (!c.cerrado) {
    const u = mu.length - 1, fin = rioQueRecibe(E, esc, c, mu[u], niv[u]), ini = rioQueRecibe(E, esc, c, mu[0], niv[0]);
    if (fin.empalme) puntas.fin = true;
    if (ini.empalme) puntas.ini = true;
    if (fin.rio) {
      const R = fin.rio, A = R.o.ancho;
      let k = u;
      while (k > 2 && R.en(mu[k - 1].x, mu[k - 1].z).dist < A * 0.5) k--;
      const t = tangentes(mu)[k], p0 = mu[k], pr = R.en(p0.x, p0.z), dF = Math.min(R.mu[R.mu.length - 1].d - 0.5, pr.d + Math.max(A, ancho) * 1.7);
      let j = 1; while (j < R.mu.length - 1 && R.mu[j].d < dF) j++;
      const eje = R.mu[j], te = tangentes(R.mu)[j], lado = pr.lado * A * 0.16;
      const p2 = { x: eje.x - te.dz * lado, z: eje.z + te.dx * lado }, p1 = { x: p0.x + t.dx * A * 0.38, z: p0.z + t.dz * A * 0.38 };
      mu.length = k + 1; niv.length = k + 1; recibe.length = k + 1;
      const n = Math.max(4, Math.ceil(Math.hypot(p2.x - p0.x, p2.z - p0.z) / 1.2));
      for (let q = 1; q <= n; q++) {
        const s = q / n, x = (1 - s) ** 2 * p0.x + 2 * s * (1 - s) * p1.x + s * s * p2.x, z = (1 - s) ** 2 * p0.z + 2 * s * (1 - s) * p1.z + s * s * p2.z;
        mu.push({ x, z }); recibe.push(null); niv.push(niv[k]);
      }
      const ref = { tipo: 'rio', id: R.o.id, hondura: (x, z) => (R.en(x, z).dist < A * 0.56 ? 1 : -1) };
      for (let q = k; q < mu.length; q++) { const d = R.en(mu[q].x, mu[q].z).d; recibe[q] = { ref, nivel: R.nivelEn(d), espuma: R.espumaEn(d) }; }
      afluente = R.o.id; puntas.fin = true;
    }
    if (ini.rio) { // un brazo que sale de otro río
      const R = ini.rio, A = R.o.ancho, ref = { tipo: 'rio', id: R.o.id, hondura: (x, z) => (R.en(x, z).dist < A * 0.56 ? 1 : -1) };
      for (let k = 0; k < mu.length && !recibe[k]; k++) { const p = R.en(mu[k].x, mu[k].z); if (p.dist > A * 0.5) break; recibe[k] = { ref, nivel: R.nivelEn(p.d), espuma: R.espumaEn(p.d) }; }
      puntas.ini = true;
    }
  }

  // 2) Mar y lagos. `abierta`: hay agua también a los lados (fuera ya del cauce); en el cauce manda la cinta
  const mirar = (x, z, y) => { let m = null; for (const q of quietas) if (y - q.nivel < 0.3 && q.nivel - y < 2.5 && q.hondura(x, z) > 0.1 && (!m || q.nivel > m.nivel)) m = q; return m; };
  const tang0 = tangentes(mu), sube = niv.slice();
  for (let k = 0; k < mu.length; k++) {
    if (recibe[k]) continue;
    const q = mirar(mu[k].x, mu[k].z, niv[k]);
    if (!q) continue;
    sube[k] = Math.max(niv[k], q.nivel + SOBRE);
    const { dx, dz } = tang0[k], w = ancho * 0.9;
    if (q.hondura(mu[k].x - dz * w, mu[k].z + dx * w) > 0.05 && q.hondura(mu[k].x + dz * w, mu[k].z - dx * w) > 0.05) recibe[k] = { ref: q, nivel: q.nivel };
  }
  niv = sube;
  // Si se acaba nada más entrar, sigue un poco agua adentro para tener dónde desvanecerse
  const alargar = alFinal => {
    const n = mu.length, e = alFinal ? n - 1 : 0, s = alFinal ? -1 : 1;
    if (!recibe[e] || recibe[e].ref.tipo === 'rio') return;
    let hay = 0;
    for (let k = e; recibe[k + s] && recibe[k + s].ref === recibe[e].ref; k += s) hay += Math.hypot(mu[k + s].x - mu[k].x, mu[k + s].z - mu[k].z);
    const q = recibe[e], a = mu[e], b = mu[e + s], l = Math.hypot(a.x - b.x, a.z - b.z) || 1, dx = (a.x - b.x) / l, dz = (a.z - b.z) / l;
    for (let m = 1.35; hay < L0; m += 1.35, hay += 1.35) {
      const p = { x: a.x + dx * m, z: a.z + dz * m };
      if (q.ref.hondura(p.x, p.z) < 0.1) break;
      if (alFinal) { mu.push(p); niv.push(q.nivel + SOBRE); recibe.push(q); } else { mu.unshift(p); niv.unshift(q.nivel + SOBRE); recibe.unshift(q); }
    }
    puntas[alFinal ? 'fin' : 'ini'] = true;
  };
  if (!c.cerrado) { alargar(true); alargar(false); }

  // 3) Pie de cascada: si el río empieza junto a él, nace en la poza; si pasa por debajo, la espuma sale de allí
  const saltos = [];
  for (const p of pies) {
    let k = 0, best = Infinity;
    for (let q = 0; q < mu.length; q++) { const d = Math.hypot(mu[q].x - p.x, mu[q].z - p.z); if (d < best) { best = d; k = q; } }
    if (k === 0 && !recibe[0] && !c.cerrado && best < Math.max(14, ancho * 1.6)) {
      const a = mu[0], n = Math.ceil(best / 1.2), extra = [];
      for (let q = n; q >= 1; q--) { const s = q / n; extra.push({ x: a.x + (p.x - a.x) * s, z: a.z + (p.z - a.z) * s }); }
      mu = extra.concat(mu); niv = extra.map(() => niv[0]).concat(niv); recibe.unshift(...extra.map(() => null));
      for (const s of saltos) s.k += extra.length;
      saltos.push({ k: 0, ancho: p.ancho });
    } else if (best < ancho * 0.6 + 2) saltos.push({ k, ancho: p.ancho });
  }

  // 4) Medidas a lo largo de la cinta ya completa
  const N = mu.length, tang = tangentes(mu);
  mu[0].d = 0;
  for (let k = 1; k < N; k++) mu[k].d = mu[k - 1].d + Math.hypot(mu[k].x - mu[k - 1].x, mu[k].z - mu[k - 1].z);
  const borra = new Array(N).fill(0), dentro = new Array(N).fill(0), mezcla = new Array(N).fill(0), abre = new Array(N).fill(1), espuma = new Array(N).fill(0), color = new Array(N).fill(null);
  const nivel = niv.slice();
  for (let a = 0; a < N; a++) {
    if (!recibe[a]) continue;
    let b = a; while (b + 1 < N && recibe[b + 1] && recibe[b + 1].ref === recibe[a].ref) b++;
    const ref = recibe[a].ref, desde = a > 0, hasta = b < N - 1, largo = mu[b].d - mu[a].d;
    const L = Math.max(0.5, Math.min(ref.tipo === 'rio' ? 60 : L0, desde && hasta ? largo / 2 : largo * 0.96));
    for (let k = a; k <= b; k++) {
      const m = Math.min(desde ? mu[k].d - mu[a].d : Infinity, hasta ? mu[b].d - mu[k].d : Infinity), t = m === Infinity ? 1 : lim(m / L, 0, 1);
      dentro[k] = t; borra[k] = suave(ref.tipo === 'rio' ? t * 1.7 : t); abre[k] = 1 + (ref.tipo === 'rio' ? 0.35 : 0.9) * t;
      nivel[k] = recibe[k].nivel + SOBRE;
      if (recibe[k].espuma) espuma[k] = 0.8 * recibe[k].espuma; // la misma espuma que lleva el río grande
    }
    // Antes de llegar (y al salir de un lago): baja o sube hasta el nivel del que recibe y toma su color
    const Z = ref.tipo === 'rio' ? lim(ancho * 1.4, 4, 10) : L0;
    const acercar = (k, dist, q) => {
      const t = suave(1 - dist / Z);
      if (t <= 0) return false;
      nivel[k] += (Math.max(q.nivel + SOBRE, Math.min(nivel[k], q.nivel + SOBRE + 1.5)) - nivel[k]) * t;
      if (ref.color) { mezcla[k] = Math.max(mezcla[k], 0.5 * t); color[k] = ref; }
      return true;
    };
    if (desde) for (let k = a - 1; k >= 0 && !recibe[k] && acercar(k, mu[a].d - mu[k].d, recibe[a]); k--);
    if (hasta) for (let k = b + 1; k < N && !recibe[k] && acercar(k, mu[k].d - mu[b].d, recibe[b]); k++);
    if (ref.color) for (let k = a; k <= b; k++) { mezcla[k] = 0.5 + 0.5 * suave(dentro[k] * 1.6); color[k] = ref; }
    a = b;
  }
  for (const s of saltos) for (let k = 0; k < N; k++) {
    const d = mu[k].d - mu[s.k].d;
    if (d < -3) continue;
    espuma[k] = Math.max(espuma[k], (d < 0 ? 1 + d / 3 : Math.exp(-d / lim(s.ancho * 0.9, 3.5, 9))) * (1 - borra[k]));
    if (s.k === 0) abre[k] = Math.max(abre[k], 1 + Math.max(0, s.ancho * 1.15 / ancho - 1) * suave(1 - d / 9));
  }
  // Puntas en seco (un manantial, un río que se pierde): se afinan en vez de acabar en un corte recto
  if (!c.cerrado) {
    const P = lim(ancho * 0.5, 1.5, 4), T = mu[N - 1].d;
    for (let k = 0; k < N; k++) {
      if (!puntas.ini && mu[k].d < P) borra[k] = Math.max(borra[k], 1 - suave(mu[k].d / P));
      if (!puntas.fin && T - mu[k].d < P) borra[k] = Math.max(borra[k], 1 - suave((T - mu[k].d) / P));
    }
  }
  return { mu, tang, niv: nivel, borra, dentro, mezcla, color, abre, espuma, afluente, cubre: (k, x, z) => !!recibe[k] && recibe[k].ref.hondura(x, z) > 0.03 };
}
