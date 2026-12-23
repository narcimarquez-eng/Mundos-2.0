// Física 2D del juego de plataformas 2.5D. El cuerpo vive en el plano del carril: X (a lo largo) e Y (altura).
// El mundo es el que devuelve Plataformas25D.extraerMundo2D(): el suelo es el propio terreno del motor (su altura en el
// carril) y encima van plataformas de un sentido, bloques sólidos, setas-trampolín, géiseres, corrientes de aire y
// zonas de agua donde se nada (el robot flota en la superficie, bucea con ↓ y sale del agua de un salto), lava que quema,
// tirolinas (se agarra el cable saltando y se baja colgado; Espacio o ↓ sueltan) y el doble salto de la pluma.
// Sin Three.js ni DOM: la usan el juego (js/juego25d/juego.js) y los tests (test/juego25d.test.js).

export const AJUSTES = {
  gravedad: 38, multCaida: 1.3, vCaidaMax: 30,     // m/s² y m/s; al caer pesa un poco más (saltos más firmes)
  vSalto: 17.4, cortarSalto: 0.45, bonusSalto: 0.1, // salto de ~4 m; soltar pronto lo corta; correr da algo más
  vAndar: 7.5, vCorrer: 13, vMax: 19,               // en las cuestas abajo se pasa de vCorrer hasta vMax
  acelAndar: 30, acelCorrer: 20, frenoSuelo: 38, giroSuelo: 70, frenoExceso: 6, acelAire: 24, frenoAire: 7,
  vPlaneo: 2.6, vPlaneoX: 10,                       // planeo con las alas: cae despacio
  vPicado: 26,                                      // golpe en picado
  // impulso alado: un tirón recto en el aire (uno por salto; se recupera al pisar, rebotar, agarrar un cable o nadar)
  vImpulso: 24, tImpulso: 0.2, vTrasImpulso: 13,
  pendienteAcel: 0.6, pendienteMax: 1.0,            // tangente máxima de una cuesta que se puede pisar (45°)
  ancho: 0.9, alto: 1.9, altoAgachado: 1.15, sensor: 0.3, paso: 0.55,
  coyote: 0.1, bufferSalto: 0.13,
  // nado: flota con el pecho en la superficie; ↓ bucea; Espacio da una brazada o, asomado, salta fuera del agua
  vNado: 5, vNadoRapido: 7.5, acelNado: 14, frenoNado: 6, hundir: 14, flotar: 18, frenoVertNado: 3,
  vBrazada: 6, vSubirMax: 6, vBajarMax: 5, vSaltoAgua: 15.5, margenSalida: 0.75, pecho: 0.55,
  // tirolina: los pies cuelgan 'colgar' m bajo el cable; se agarra si el cable pasa entre agarre0 y agarre1 m sobre los pies
  colgar: 2.15, agarre0: 1.5, agarre1: 2.7, vTirMin: 4, vTirMax: 16, acelTir: 0.6, vSoltar: 12,
  // hielo: se acelera, se frena y se gira mucho peor (se patina); el viento lateral también empuja en el suelo
  hieloAcel: 0.3, hieloFreno: 0.06, hieloGiro: 0.22, vientoSuelo: 0.5, vientoFrena: 0.3,
  vDobleSalto: 16                                   // segundo salto en el aire (con la pluma)
};

export const TERRENO = { id: 'terreno', tipo: 'terreno' };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const PASO_FIJO = 1 / 120;

// Desplazamiento de una plataforma móvil en el instante t (misma fórmula que el dibujo del motor)
export function desplazamiento(mov, t) {
  if (!mov) return [0, 0, 0];
  const w = 2 * Math.PI * (t / mov.periodo + (mov.fase || 0));
  if (mov.tipo === 'circular') return [mov.amplitud * Math.cos(w), 0, mov.amplitud * Math.sin(w)];
  const e = mov.eje || [1, 0, 0], k = mov.amplitud * Math.sin(w);
  return [e[0] * k, e[1] * k, e[2] * k];
}

export function crearCuerpo(x, y) {
  return { x, y, vx: 0, vy: 0, dir: 1, enSuelo: true, soporte: TERRENO, coyote: 0, buffer: 0, saltando: false,
    planeando: false, picado: false, agachado: false, vAireMax: 0, vySuelo: 0, enViento: false,
    nadando: false, agua: null, tSalida: 0, colgado: null, tCable: 0, dobleSalto: false, usoDoble: false,
    tImpulso: 0, usoImpulso: false };
}

// Altura del cable de una tirolina en x (curva cuadrática con el punto de control en medio, como su dibujo) y su pendiente
export function alturaCable(tr, x) {
  const u = (x - tr.x0) / (tr.x1 - tr.x0);
  return (1 - u) * (1 - u) * tr.y0 + 2 * u * (1 - u) * tr.ym + u * u * tr.y1;
}
export function pendienteCable(tr, x) {
  const u = (x - tr.x0) / (tr.x1 - tr.x0);
  return (2 * (1 - u) * (tr.ym - tr.y0) + 2 * u * (tr.y1 - tr.ym)) / (tr.x1 - tr.x0);
}

export class Fisica2D {
  constructor(mundo, ajustes) {
    this.m = mundo;
    this.A = Object.assign({}, AJUSTES, ajustes || {});
    this.t = 0;
    this.actualizarPlataformas(0, true);
  }

  // Coloca las plataformas móviles en el instante t (guarda dónde estaban para arrastrar al que va encima)
  actualizarPlataformas(t, inicial) {
    this.t = t;
    for (const p of this.m.plataformas) {
      const o = desplazamiento(p.mov, t);
      if (inicial) { p.dx = o[0]; p.dy = o[1]; }
      p.pdx = p.dx; p.pdy = p.dy; p.py1 = p.y1 + p.dy;
      p.dx = o[0]; p.dy = o[1];
      p.cx0 = p.x0 + p.dx; p.cx1 = p.x1 + p.dx; p.cy0 = p.y0 + p.dy; p.cy1 = p.y1 + p.dy;
    }
  }

  // Altura del terreno pisable en x (si la cuesta es más empinada que pendienteMax, es pared: no sostiene)
  pisable(x) {
    const s = this.m.suelo, e = 0.02;
    const pend = Math.abs(s(x + e) - s(x - e)) / (2 * e);
    return pend <= this.A.pendienteMax ? s(x) : -Infinity;
  }
  pendiente(x) {
    const s = this.m.suelo;
    return clamp((s(x + 0.25) - s(x - 0.25)) / 0.5, -this.A.pendienteMax, this.A.pendienteMax);
  }

  // Apoyo más alto bajo el cuerpo con la cara de arriba entre yMin e yMax
  soporte(x, yMin, yMax) {
    let mejor = null, yb = -Infinity;
    const s = this.A.sensor;
    for (const xs of [x - s, x, x + s]) {
      const h = this.pisable(xs);
      if (h >= yMin && h <= yMax && h > yb) { yb = h; mejor = TERRENO; }
    }
    const hx = this.A.ancho * 0.42;
    for (const p of this.m.plataformas) {
      if (p.inactiva || x + hx < p.cx0 || x - hx > p.cx1) continue;
      if (p.cy1 >= yMin && p.cy1 <= yMax && p.cy1 > yb) { yb = p.cy1; mejor = p; }
    }
    return mejor ? { y: yb, p: mejor } : null;
  }

  // Al caer de yPrev a yNew: ¿dónde se aterriza?
  aterrizaje(x, yPrev, yNew) {
    let mejor = null, yb = -Infinity;
    const s = this.A.sensor;
    for (const xs of [x - s, x, x + s]) {
      const h = this.pisable(xs);
      if (h >= yNew && h <= yPrev + this.A.paso && h > yb) { yb = h; mejor = TERRENO; }
    }
    const hx = this.A.ancho * 0.42;
    for (const p of this.m.plataformas) {
      if (p.inactiva || x + hx < p.cx0 || x - hx > p.cx1) continue;
      if (p.cy1 >= yNew && yPrev >= p.py1 - 0.03 && p.cy1 > yb) { yb = p.cy1; mejor = p; }
    }
    return mejor ? { y: yb, p: mejor } : null;
  }

  // Zona de agua en la que está el punto (x, y) (por debajo de su superficie), o null
  aguaEn(x, y) {
    for (const a of this.m.aguas || []) if (x >= a.x0 && x <= a.x1 && y < a.y && y > a.y - 60) return a;
    return null;
  }

  // Al subir: ¿la cabeza da contra la cara de abajo de un bloque sólido?
  techo(x, cabezaPrev, cabezaNew) {
    const hx = this.A.ancho * 0.36;
    let mejor = null;
    for (const p of this.m.plataformas) {
      if (p.tipo !== 'solido' || p.inactiva || x + hx < p.cx0 || x - hx > p.cx1) continue;
      if (p.cy0 >= cabezaPrev - 0.03 && p.cy0 < cabezaNew && (!mejor || p.cy0 < mejor.cy0)) mejor = p;
    }
    return mejor;
  }

  // Saca el cuerpo de los bloques sólidos y de las paredes del terreno empujando en X
  resolverParedes(c) {
    const A = this.A, hw = A.ancho / 2, alto = c.agachado ? A.altoAgachado : A.alto;
    let choco = false;
    for (const p of this.m.plataformas) {
      if (p.tipo !== 'solido' || p.inactiva) continue;
      if (c.y >= p.cy1 - 0.05 || c.y + alto <= p.cy0 + 0.03) continue;
      if (c.x + hw <= p.cx0 || c.x - hw >= p.cx1) continue;
      if (c.x + hw - p.cx0 < p.cx1 - (c.x - hw)) { c.x = p.cx0 - hw; if (c.vx > 0) c.vx = 0; }
      else { c.x = p.cx1 + hw; if (c.vx < 0) c.vx = 0; }
      choco = true;
    }
    const s = this.m.suelo, lim = c.y + A.paso;
    if (s(c.x + hw) > lim) {
      let d = 0; while (d < 3 && s(c.x + hw - d) > lim) d += 0.02;
      c.x -= d; if (c.vx > 0) c.vx = 0; choco = true;
    }
    if (s(c.x - hw) > lim) {
      let d = 0; while (d < 3 && s(c.x - hw + d) > lim) d += 0.02;
      c.x += d; if (c.vx < 0) c.vx = 0; choco = true;
    }
    return choco;
  }

  // ¿Está el punto (x, y) metido en la lava? Devuelve la zona o null
  lavaEn(x, y) {
    for (const l of this.m.lavas || []) if (x > l.x0 + 0.2 && x < l.x1 - 0.2 && y < l.y - 0.15 && y > l.y - 60) return l;
    return null;
  }

  // Avanza dt segundos (en pasos fijos de 1/120 s). entrada: { izq, der, saltar, saltarPulsado, correr, abajo,
  // abajoPulsado, impulsoPulsado }. Devuelve los sucesos: salto, impulso (tirón en el aire), aterrizar, rebote, cabezazo, picado, golpe, geiser, caida, lava,
  // chapuzon, brazada, tirolina (se agarra el cable) y soltar (se llega al final del cable).
  avanzar(c, entrada, dt, t) {
    const sucesos = [];
    const n = Math.max(1, Math.ceil(dt / PASO_FIJO - 1e-6)), h = dt / n;
    for (let k = 0; k < n; k++) {
      const e = k === 0 ? entrada : Object.assign({}, entrada, { saltarPulsado: false, abajoPulsado: false, impulsoPulsado: false });
      this.paso(c, e, h, t - dt + h * (k + 1), sucesos);
    }
    return sucesos;
  }

  paso(c, e, dt, t, ev) {
    const A = this.A, m = this.m, hw = A.ancho / 2;
    this.actualizarPlataformas(t);
    c.tCable = Math.max(0, (c.tCable || 0) - dt);
    // 0. colgado de una tirolina
    if (c.colgado) {
      this._colgar(c, e, dt, ev);
      { const lv = this.lavaEn(c.x, c.y); if (lv) ev.push({ tipo: 'lava', x: c.x, y: c.y, helada: !!lv.helada }); }
      return;
    }
    this._caidizas(c, dt, ev);
    // 1. lo que va encima de una plataforma móvil se mueve con ella
    if (c.enSuelo && c.soporte && c.soporte.mov) {
      const p = c.soporte;
      c.x += p.dx - p.pdx; c.y = p.cy1;
    }
    // 1b. agua: al meter el pecho bajo la superficie se pasa a nadar (salvo justo después de saltar fuera)
    c.tSalida = Math.max(0, (c.tSalida || 0) - dt);
    const aw = this.aguaEn(c.x, c.y + A.alto * A.pecho);
    if (aw && !c.nadando && !(c.tSalida > 0 && c.vy > 0)) {
      ev.push({ tipo: 'chapuzon', x: c.x, y: aw.y, vy: c.vy });
      c.nadando = true; c.enSuelo = false; c.soporte = null; c.picado = false; c.planeando = false; c.saltando = false; c.agachado = false;
      c.vy *= 0.3; c.vx *= 0.7; c.usoDoble = false; c.usoImpulso = false; c.tImpulso = 0;
    } else if (!aw && c.nadando) { c.nadando = false; c.agua = null; }
    if (c.nadando) {
      this._nadar(c, e, dt, t, aw, ev);
      if (c.y < m.muerteY) ev.push({ tipo: 'caida', x: c.x, y: c.y });
      return;
    }
    c.agua = null;
    // 1c. impulso alado: mientras dura, vuela recto (sin gravedad ni viento); un choque o ↓ lo cortan
    if (e.impulsoPulsado && !c.enSuelo && !c.usoImpulso && !c.picado) {
      const d = (e.der ? 1 : 0) - (e.izq ? 1 : 0);
      if (d) c.dir = d;
      c.tImpulso = A.tImpulso; c.usoImpulso = true; c.vy = 0; c.saltando = false; c.planeando = false; c.coyote = 0;
      ev.push({ tipo: 'impulso', x: c.x, y: c.y, dir: c.dir });
    }
    if (c.tImpulso > 0 && !c.enSuelo) {
      c.tImpulso = Math.max(0, c.tImpulso - dt);
      if (e.abajoPulsado) c.tImpulso = 0;
      else {
        c.buffer = e.saltarPulsado ? A.bufferSalto : Math.max(0, c.buffer - dt);
        this._volarRecto(c, e, dt, ev);
        if (c.tImpulso <= 0 && !c.enSuelo) { c.vx = clamp(c.vx, -A.vTrasImpulso, A.vTrasImpulso); c.vy = 0; c.vAireMax = A.vTrasImpulso; }
        return;
      }
    }
    // 2. relojes de salto
    c.coyote = c.enSuelo ? A.coyote : Math.max(0, c.coyote - dt);
    c.buffer = e.saltarPulsado ? A.bufferSalto : Math.max(0, c.buffer - dt);
    // 3. movimiento horizontal
    const dirIn = (e.der ? 1 : 0) - (e.izq ? 1 : 0);
    if (dirIn) c.dir = dirIn;
    // viento lateral (ventisca): contra él se va más despacio y a favor más deprisa
    let vientoX = 0;
    for (const w of m.vientos || []) if (w.fx && c.x >= w.x0 && c.x <= w.x1 && c.y + 1 >= w.y0 && c.y <= w.y1) vientoX += w.fx;
    c.vientoX = vientoX;
    const vObj = Math.max(2.5, (e.correr ? A.vCorrer : A.vAndar) + (dirIn ? dirIn * vientoX * A.vientoFrena : 0));
    const frenar = f => { const v = Math.abs(c.vx) - f * dt; c.vx = v > 0 ? Math.sign(c.vx) * v : 0; };
    if (c.enSuelo) {
      const hielo = c.enHielo = this.enHielo(c);
      const fA = hielo ? A.hieloAcel : 1, fF = hielo ? A.hieloFreno : 1, fG = hielo ? A.hieloGiro : 1;
      c.agachado = !!e.abajo && Math.abs(c.vx) < A.vCorrer * 0.9;
      if (c.agachado) frenar(A.frenoSuelo * 0.6 * fF);
      else if (dirIn) {
        if (c.vx * dirIn < 0) c.vx += dirIn * A.giroSuelo * fG * dt;
        else if (Math.abs(c.vx) < vObj) c.vx = dirIn * Math.min(vObj, Math.abs(c.vx) + (e.correr ? A.acelCorrer : A.acelAndar) * fA * dt);
        else c.vx = dirIn * Math.max(vObj, Math.abs(c.vx) - A.frenoExceso * fF * dt);
      } else frenar(A.frenoSuelo * fF);
      if (c.soporte === TERRENO) { // en las cuestas se gana o se pierde velocidad (en el hielo se resbala aunque no se ande)
        const s = this.pendiente(c.x);
        if (Math.abs(s) > (hielo ? 0.03 : 0.08) && (hielo || dirIn || Math.abs(c.vx) > 1)) c.vx += -A.gravedad * s / Math.sqrt(1 + s * s) * A.pendienteAcel * dt;
      }
      // el viento lateral (ventisca) también empuja al que va andando
      c.enViento = false;
      for (const w of m.vientos || []) {
        if (!w.fx || c.x < w.x0 || c.x > w.x1 || c.y + 1 < w.y0 || c.y > w.y1) continue;
        c.vx += w.fx * A.vientoSuelo * dt; c.enViento = true;
      }
      c.vx = clamp(c.vx, -A.vMax, A.vMax);
    } else {
      c.agachado = false;
      const vm = c.planeando ? A.vPlaneoX : Math.max(vObj, c.vAireMax);
      if (dirIn) { // acelera hasta vm; si ya iba más rápido (lanzado por una cuesta), no frena
        const v = c.vx + dirIn * A.acelAire * dt;
        if (dirIn * v <= vm) c.vx = v; else if (dirIn * c.vx < vm) c.vx = dirIn * vm;
      } else frenar(A.frenoAire);
      if (c.planeando && Math.abs(c.vx) > A.vPlaneoX) frenar(A.frenoAire);
    }
    // 4. salto (con margen tras dejar el suelo y pulsación anticipada)
    if (c.buffer > 0 && (c.enSuelo || c.coyote > 0) && !c.picado) {
      c.vy = A.vSalto + Math.abs(c.vx) * A.bonusSalto + Math.max(0, c.enSuelo ? c.vySuelo : 0) * 0.5;
      c.enSuelo = false; c.soporte = null; c.coyote = 0; c.buffer = 0; c.saltando = true; c.agachado = false;
      c.vAireMax = Math.max(A.vAndar, Math.abs(c.vx));
      ev.push({ tipo: 'salto', x: c.x, y: c.y });
    } else if (c.buffer > 0 && !c.enSuelo && c.dobleSalto && !c.usoDoble && !c.picado) {
      // doble salto (con la pluma): un segundo impulso en el aire
      c.vy = A.vDobleSalto; c.buffer = 0; c.usoDoble = true; c.saltando = true; c.planeando = false;
      c.vAireMax = Math.max(A.vAndar, Math.abs(c.vx));
      ev.push({ tipo: 'salto', x: c.x, y: c.y, doble: true });
    }
    if (!c.enSuelo && c.saltando && !e.saltar && c.vy > 0) { c.vy *= A.cortarSalto; c.saltando = false; }
    if (c.vy <= 0) c.saltando = false;
    // 5. picado y planeo (en el aire)
    if (!c.enSuelo && e.abajoPulsado && !c.picado) {
      c.picado = true; c.planeando = false; c.vx *= 0.2; c.vy = -A.vPicado;
      ev.push({ tipo: 'picado', x: c.x, y: c.y });
    }
    c.planeando = !c.enSuelo && !c.picado && !!e.saltar && c.vy < 0;
    // 6. gravedad, corrientes de aire y géiseres
    if (!c.enSuelo) {
      c.enViento = false;
      let subida = false;
      c.vy -= A.gravedad * (c.vy < 0 ? A.multCaida : 1) * dt;
      for (const w of m.vientos || []) {
        if (c.x < w.x0 || c.x > w.x1 || c.y + 1 < w.y0 || c.y > w.y1) continue;
        c.vy += w.fy * dt * (c.planeando ? 1.7 : 1); c.vx += w.fx * dt; c.enViento = true;
        if (w.fy > 0) subida = true;
      }
      if (c.planeando) c.vy = Math.max(c.vy, -A.vPlaneo);
      if (c.picado) c.vy = -A.vPicado;
      c.vy = clamp(c.vy, -A.vCaidaMax, subida ? 9 : 40); // en una corriente que sube no se sale disparado
    }
    this._geiseres(c, t, ev);
    // 7. moverse en X y chocar
    const yPrev = c.y;
    c.x += c.vx * dt;
    const L = m.limites;
    if (L) {
      if (c.x < L.x0 + hw) { c.x = L.x0 + hw; if (c.vx < 0) c.vx = 0; }
      if (c.x > L.x1 - hw) { c.x = L.x1 - hw; if (c.vx > 0) c.vx = 0; }
    }
    this.resolverParedes(c);
    // 8. moverse en Y: seguir el suelo, aterrizar o dar con la cabeza
    if (c.enSuelo) {
      const sp = this.soporte(c.x, c.y - (0.25 + Math.abs(c.vx) * dt * 1.6), c.y + A.paso);
      if (sp) {
        c.y = sp.y; c.soporte = sp.p;
        c.vySuelo = sp.p === TERRENO ? c.vx * this.pendiente(c.x) : (sp.p.dy - sp.p.pdy) / dt;
        if (sp.p.tipo === 'trampolin') this._rebotar(c, sp.p, e, ev);
      } else {
        c.enSuelo = false; c.soporte = null;
        c.vy = clamp(c.vySuelo, -10, 12); c.coyote = A.coyote; c.vAireMax = Math.max(A.vAndar, Math.abs(c.vx));
      }
    } else {
      c.y += c.vy * dt;
      const alto = A.alto;
      if (c.vy <= 0) {
        const at = this.aterrizaje(c.x, yPrev, c.y);
        if (at) {
          c.y = at.y;
          if (at.p.tipo === 'trampolin') this._rebotar(c, at.p, e, ev);
          else {
            ev.push({ tipo: c.picado ? 'golpe' : 'aterrizar', x: c.x, y: c.y, vy: c.vy, soporte: at.p });
            c.enSuelo = true; c.soporte = at.p; c.vy = 0; c.picado = false; c.planeando = false; c.saltando = false;
            c.vySuelo = 0; c.usoDoble = false; c.usoImpulso = false; c.tImpulso = 0;
          }
        }
      } else {
        const tc = this.techo(c.x, yPrev + alto, c.y + alto);
        if (tc) { c.y = tc.cy0 - alto; c.vy = Math.min(0, c.vy) - 0.5; c.saltando = false; ev.push({ tipo: 'cabezazo', x: c.x, y: c.y, bloque: tc }); }
      }
      this.resolverParedes(c);
      if (!c.enSuelo) this._agarrar(c, ev);
    }
    { const lv = this.lavaEn(c.x, c.y); if (lv) ev.push({ tipo: 'lava', x: c.x, y: c.y, helada: !!lv.helada }); }
    if (c.y < m.muerteY) ev.push({ tipo: 'caida', x: c.x, y: c.y });
  }

  // ¿Pisa hielo? (tramos de hielo del carril o plataformas de hielo)
  enHielo(c) {
    if (!c.enSuelo || !c.soporte) return false;
    if (c.soporte !== TERRENO) return !!c.soporte.hielo;
    for (const h of this.m.hielos || []) if (c.x >= h.x0 && c.x <= h.x1) return true;
    return false;
  }

  // Plataformas que se caen (props.cae: segundos desde que se pisan): crujen, caen y vuelven al rato
  _caidizas(c, dt, ev) {
    const lista = this._listaCaidizas || (this._listaCaidizas = this.m.plataformas.filter(p => p.cae > 0));
    for (const p of lista) {
      if (!p.estadoCae && c.enSuelo && c.soporte === p) {
        p.estadoCae = 'cruje'; p.tCae = p.cae;
        ev.push({ tipo: 'cruje', id: p.id, x: c.x, y: c.y });
      } else if (p.estadoCae === 'cruje') {
        p.tCae -= dt;
        if (p.tCae <= 0) {
          p.estadoCae = 'caida'; p.inactiva = true; p.tVuelve = p.vuelve || 5;
          if (c.soporte === p) { c.enSuelo = false; c.soporte = null; c.vy = Math.min(c.vy, 0); c.coyote = this.A.coyote; }
          ev.push({ tipo: 'cae', id: p.id, x: (p.cx0 + p.cx1) / 2, y: p.cy1 });
        }
      } else if (p.estadoCae === 'caida') {
        p.tVuelve -= dt;
        const dentro = c.x + this.A.ancho / 2 > p.cx0 && c.x - this.A.ancho / 2 < p.cx1 && c.y < p.cy1 + 0.2 && c.y + this.A.alto > p.cy0;
        if (p.tVuelve <= 0 && !dentro) { p.estadoCae = null; p.inactiva = false; ev.push({ tipo: 'vuelve', id: p.id }); }
      }
    }
  }
  // Deja todas las plataformas que se caen en su sitio (al empezar o reaparecer)
  reiniciarCaidizas() {
    for (const p of this.m.plataformas) if (p.cae > 0) { p.estadoCae = null; p.inactiva = false; p.tCae = 0; p.tVuelve = 0; }
  }

  // En el aire: si el cable de una tirolina pasa a la altura de las manos, se agarra (y va hacia donde baja el cable)
  _agarrar(c, ev) {
    const A = this.A;
    if (c.tCable > 0 || c.picado) return false;
    for (const tr of this.m.tirolinas || []) {
      const dir = Math.sign(tr.x1 - tr.x0), xa = Math.min(tr.x0, tr.x1), xb = Math.max(tr.x0, tr.x1);
      // no se agarra en el último tramo (donde se suelta) ni justo junto al primer poste
      const lejos = dir > 0 ? xb - c.x : c.x - xa, cerca = dir > 0 ? c.x - xa : xb - c.x;
      if (lejos < 1.4 || cerca < 0.3) continue;
      const yc = alturaCable(tr, c.x), sobre = yc - c.y;
      if (sobre < A.agarre0 || sobre > A.agarre1) continue;
      c.colgado = tr; c.y = yc - A.colgar; c.vy = 0;
      c.vx = dir * Math.max(A.vTirMin, c.vx * dir); c.dir = dir;
      c.enSuelo = false; c.soporte = null; c.planeando = false; c.saltando = false; c.usoDoble = false; c.usoImpulso = false; c.tImpulso = 0; c.coyote = 0; c.buffer = 0;
      ev.push({ tipo: 'tirolina', x: c.x, y: c.y, tirolina: tr });
      return true;
    }
    return false;
  }

  // Un paso del impulso alado: recto, con choques, cables, lava y repisas que se pisan al subirles un poco los pies
  _volarRecto(c, e, dt, ev) {
    const A = this.A, L = this.m.limites, hw = A.ancho / 2;
    c.vx = c.dir * A.vImpulso; c.vy = 0; c.x += c.vx * dt;
    if (L) c.x = clamp(c.x, L.x0 + hw, L.x1 - hw);
    const x = c.x;
    const choco = this.resolverParedes(c);
    if (choco && Math.abs(c.x - x) > 1e-6) { c.tImpulso = 0; c.vx = 0; return; }
    // el terreno sube bajo los pies: se posa en la cuesta
    const s = this.pisable(c.x);
    if (s > c.y) {
      c.y = s; c.enSuelo = true; c.soporte = TERRENO; c.vx = c.dir * A.vCorrer; c.tImpulso = 0; c.usoImpulso = false; c.usoDoble = false; c.vySuelo = 0;
      ev.push({ tipo: 'aterrizar', x: c.x, y: c.y, vy: 0, soporte: TERRENO });
      return;
    }
    if (this._agarrar(c, ev)) return;
    const lv = this.lavaEn(c.x, c.y);
    if (lv) ev.push({ tipo: 'lava', x: c.x, y: c.y, helada: !!lv.helada });
  }

  // Un paso colgado del cable: baja ganando velocidad; Espacio suelta con un salto, ↓ suelta sin más; al final se suelta
  _colgar(c, e, dt, ev) {
    const A = this.A, tr = c.colgado, dir = Math.sign(tr.x1 - tr.x0);
    let v = c.vx * dir - A.gravedad * pendienteCable(tr, c.x) * dir * A.acelTir * dt;
    v = clamp(v, A.vTirMin, A.vTirMax);
    c.vx = v * dir; c.x += c.vx * dt;
    c.y = alturaCable(tr, c.x) - A.colgar; c.vy = 0;
    const soltar = (vy, tipo) => {
      c.colgado = null; c.vy = vy; c.tCable = 0.5; c.saltando = vy > 0; c.vAireMax = Math.max(A.vAndar, Math.abs(c.vx));
      ev.push({ tipo, x: c.x, y: c.y, tirolina: tr });
    };
    if (e.saltarPulsado) { c.vx *= 0.7; return soltar(A.vSoltar, 'salto'); }
    if (e.abajoPulsado) return soltar(0, 'soltar');
    if (dir * (tr.x1 - c.x) < 0.9) return soltar(1, 'soltar');
    // si el suelo sube hasta los pies, se aterriza
    const s = this.pisable(c.x);
    if (s >= c.y) {
      c.colgado = null; c.y = s; c.enSuelo = true; c.soporte = TERRENO; c.vy = 0; c.tCable = 0.5;
      ev.push({ tipo: 'aterrizar', x: c.x, y: c.y, vy: 0, soporte: TERRENO });
    }
  }

  // Géiseres activos bajo el cuerpo: lanzan hacia arriba (también desde el fondo de una poza)
  _geiseres(c, t, ev) {
    const A = this.A;
    for (const g of this.m.geiseres || []) {
      const u = ((t / g.periodo + g.fase) % 1 + 1) % 1;
      if (u * g.periodo >= g.activo || Math.abs(c.x - g.x) > g.radio + 0.2 || c.y > g.y + 1.2 || c.y < g.y - 0.6 || c.vy > 2) continue;
      c.vy = Math.sqrt(2 * A.gravedad * g.impulso); c.enSuelo = false; c.soporte = null; c.saltando = false; c.picado = false;
      c.usoImpulso = false; c.tImpulso = 0;
      c.vAireMax = Math.max(A.vAndar, Math.abs(c.vx));
      if (c.nadando) { c.nadando = false; c.agua = null; c.tSalida = 0.6; }
      ev.push({ tipo: 'geiser', x: c.x, y: c.y });
      return true;
    }
    return false;
  }

  // Un paso nadando: flota con el pecho en la superficie, ↓ bucea, Espacio da una brazada o, asomado, salta fuera
  _nadar(c, e, dt, t, aw, ev) {
    const A = this.A, m = this.m, hw = A.ancho / 2;
    c.agua = aw; c.coyote = 0; c.buffer = 0;
    const dirIn = (e.der ? 1 : 0) - (e.izq ? 1 : 0);
    if (dirIn) c.dir = dirIn;
    const obj = dirIn * (e.correr ? A.vNadoRapido : A.vNado), acel = dirIn ? A.acelNado : A.frenoNado;
    c.vx += clamp(obj - c.vx, -acel * dt, acel * dt);
    if (aw.corriente) c.vx += aw.corriente * dt;
    const prof = aw.y - (c.y + A.alto * A.pecho); // > 0: el pecho está bajo el agua
    if (e.saltarPulsado) {
      if (prof < A.margenSalida) { // asomado: salto fuera del agua
        c.vy = A.vSaltoAgua; c.nadando = false; c.agua = null; c.tSalida = 0.35; c.saltando = true;
        c.vAireMax = Math.max(A.vAndar, Math.abs(c.vx));
        ev.push({ tipo: 'salto', x: c.x, y: c.y, agua: true });
      } else {
        c.vy = Math.min(A.vBrazada, Math.max(c.vy, 0) + A.vBrazada * 0.8);
        ev.push({ tipo: 'brazada', x: c.x, y: c.y });
      }
    }
    if (c.nadando) {
      const ay = e.abajo ? -A.hundir - c.vy * 1.5 : clamp(prof * A.flotar, -12, 16) - c.vy * A.frenoVertNado;
      c.vy = clamp(c.vy + ay * dt, -A.vBajarMax, A.vSubirMax);
      if (this._geiseres(c, t, ev)) { /* lanzado fuera del agua */ }
    }
    c.x += c.vx * dt;
    const L = m.limites;
    if (L) {
      if (c.x < L.x0 + hw) { c.x = L.x0 + hw; if (c.vx < 0) c.vx = 0; }
      if (c.x > L.x1 - hw) { c.x = L.x1 - hw; if (c.vx > 0) c.vx = 0; }
    }
    this.resolverParedes(c);
    c.y += c.vy * dt;
    // fondo: el terreno (o una plataforma hundida) no deja bajar más
    let fondo = -Infinity;
    for (const xs of [c.x - hw * 0.8, c.x, c.x + hw * 0.8]) fondo = Math.max(fondo, m.suelo(xs));
    for (const p of m.plataformas) {
      if (p.inactiva || c.x + hw * 0.84 < p.cx0 || c.x - hw * 0.84 > p.cx1) continue;
      if (p.cy1 <= c.y + 0.6 && p.cy1 > fondo) fondo = p.cy1;
    }
    if (c.y < fondo) { c.y = fondo; if (c.vy < 0) c.vy = 0; }
  }

  _rebotar(c, p, e, ev) {
    c.vy = Math.sqrt(2 * this.A.gravedad * p.impulso) * (e.saltar ? 1.08 : 1);
    c.enSuelo = false; c.soporte = null; c.saltando = false; c.picado = false; c.planeando = false;
    c.usoImpulso = false; c.tImpulso = 0;
    c.vAireMax = Math.max(this.A.vAndar, Math.abs(c.vx));
    ev.push({ tipo: 'rebote', x: c.x, y: c.y, plataforma: p });
  }

  // Rebote al pisar a un enemigo (más alto si se mantiene el salto)
  rebotar(c, conSalto) {
    c.vy = conSalto ? 15 : 10.5; c.usoImpulso = false; c.tImpulso = 0; c.enSuelo = false; c.soporte = null; c.saltando = false; c.picado = false;
    c.vAireMax = Math.max(this.A.vAndar, Math.abs(c.vx));
  }
  // Empujón al recibir un golpe
  empujar(c, dir) {
    c.vx = dir * 7; c.vy = 8.5; c.tImpulso = 0; c.enSuelo = false; c.soporte = null; c.saltando = false; c.picado = false; c.planeando = false;
    c.vAireMax = 7;
  }
}
