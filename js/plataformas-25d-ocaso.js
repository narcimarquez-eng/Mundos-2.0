/*
 * plataformas-25d-ocaso.js — Nivel 3 del juego 2.5D: «Ruinas del Ocaso».
 *
 * Se juega al atardecer y se hace de noche mientras se avanza (esc.juego.horas: la hora según el punto del carril).
 * Un campamento con hoguera, colinas con un círculo de menhires, una peña con una tirolina que cruza un barranco (con
 * una corriente de aire en medio y la gema 1 en lo alto), un templo en ruinas con braseros, llamaradas y una pluma de
 * doble salto (gema 2 sobre una columna), un campo de lava a los pies de un volcán con una cascada de lava, un puente de
 * piedra sobre una grieta de lava, un bosque de cristales con luciérnagas y un cofre (gema 3), péndulos con hachas y,
 * al final, una puerta rúnica en la roca que se abre al llegar.
 *
 * - registrar(E): añade la plantilla 'plataformas_25d_ocaso' (window.Escenario o require('./escenario-core.js')).
 * - aplicarNivel(E, esc): construye el nivel sobre un escenario vacío.
 * Necesita js/plataformas-25d.js (window.Plataformas25D o require). Funciona en el navegador y en Node.
 */
(function (raiz, fabrica) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./plataformas-25d.js'));
  else {
    raiz.Plataformas25DOcaso = fabrica(raiz.Plataformas25D);
    if (raiz.Escenario) raiz.Plataformas25DOcaso.registrar(raiz.Escenario);
  }
})(typeof window !== 'undefined' ? window : globalThis, function (P) {
  'use strict';
  const { suave, crearPerfil } = P;

  const TAM = 640, RES = 513;
  const CARRIL = { z: 0, medio: 4 };
  const AGUA = -6;                       // río del fondo del barranco (caer ahí = perder una vida)
  const FOSO = -18;
  const LIMITES = { x0: -240, x1: 236 };
  // Hora del día según el punto del carril: [x, hora]. Empieza en la hora dorada y acaba en plena noche.
  const HORAS = [[-240, 16.9], [-150, 17.45], [-100, 17.8], [-45, 18.05], [-5, 18.25], [40, 18.6], [90, 19.6], [236, 20.8]];

  // Suelo del carril sin las cuencas: [x, altura, modo]
  const SUELO = [
    [-330, 4], [-200, 4, 'l'],                                                     // A · campamento
    [-190, 6.5, 's'], [-180, 4.5, 's'], [-170, 6, 's'], [-163, 5, 's'],            // B · colinas de los menhires
    [-161.75, 8, 'l'], [-158, 8, 'l'], [-156.75, 11, 'l'], [-153, 11, 'l'],        // C · peña del vigía (terrazas)
    [-151.75, 14, 'l'], [-146, 14, 'l'],
    [-104, 8, 'l'], [-96, 8, 'l'], [-88, 6, 's'], [-50, 6, 'l'],                   // (barranco) D · templo en ruinas
    [-44, 4, 's'], [14, 4, 'l'], [20, 6, 's'],                                     // E · campo de lava
    [56, 6, 'l'], [64, 6, 'l'], [76, 8, 's'], [90, 6, 's'], [150, 6, 'l'],          // (grieta) G · bosque de cristales
    [151.25, 8.5, 'l'], [155, 8.5, 'l'], [156.25, 11, 'l'], [160, 11, 'l'],        // H · escalinata y plaza de la puerta
    [161.25, 13.5, 'l'], [330, 13.5, 'l']
  ];
  const suelo = crearPerfil(SUELO);
  // Cuencas del carril: barranco (al río), lago de lava y grieta de lava
  const CUENCAS = [
    { id: 'barranco', x0: -146, x1: -104, fondo: FOSO, borde: 0.8, atras: 40, lava: null },
    { id: 'lava', x0: -42, x1: -8, fondo: -2.5, borde: 1.4, atras: 14, lava: 0.6 },
    { id: 'grieta', x0: 22, x1: 52, fondo: FOSO, borde: 0.8, atras: 36, lava: -4.5 }
  ];
  // Montes y paredes detrás del carril
  const MONTES = [
    { x0: -200, x1: -160, alto: 18, e0: 34 },   // lomas detrás del campamento
    { x0: -150, x1: -100, alto: 30, e0: 40 },   // pared del fondo del barranco
    { x0: -44, x1: -6, alto: 26, e0: 15 },      // pared de la cascada de lava
    { x0: 18, x1: 56, alto: 24, e0: 34 },       // pared del fondo de la grieta
    { x0: 92, x1: 132, alto: 22, e0: 15 },      // farallón del portal
    { x0: 186, x1: 252, alto: 44, e0: 7 }       // la roca de la puerta rúnica
  ];
  const VOLCAN = { x: -22, e: 105, radio: 95, alto: 92, crater: 14 };
  const ZONA_VOLCANICA = { x0: -56, x1: 60 }; // suelo de ceniza y roca oscura

  const ventana = (x, a, b, w) => suave(1 - Math.max(a - x, x - b, 0) / w);

  function carril(x) {
    const G = suelo(x);
    for (const c of CUENCAS) {
      if (x <= c.x0 || x >= c.x1) continue;
      const d = Math.min(x - c.x0, c.x1 - x);
      return G + (c.fondo - G) * suave(d / c.borde);
    }
    return G;
  }

  function alturaDiseno(x, z, N) {
    const W = CARRIL.medio, L = carril(x);
    if (z >= -W && z <= W) return L;
    if (z > W) return L + (FOSO - L) * suave((z - W) / 7);
    const e = -z - W, G = suelo(x);
    const colinas = (N.fbm(x / 110, z / 110, 4) * 0.5 + 0.5) * (3 + e * 0.22) * suave(e / 40);
    const lejos = Math.pow(N.crestas(x / 260, z / 260, 5), 1.5) * 85 * suave((e - 70) / 150);
    const lados = suave((Math.abs(x) - 215) / 60) * 70 * suave((e - 25) / 60);
    let B = G + 0.4 + colinas + lejos + lados;
    for (const mo of MONTES) {
      const fx = ventana(x, mo.x0, mo.x1, 10);
      if (fx <= 0) continue;
      const hm = mo.alto + N.fbm(x / 35, z / 35, 3) * 5;
      B = Math.max(B, G + (hm - G) * fx * suave((e - mo.e0) / 7));
    }
    // el volcán: un cono con estrías y un cráter
    const dv = Math.hypot(x - VOLCAN.x, e - VOLCAN.e);
    if (dv < VOLCAN.radio) {
      const u = 1 - dv / VOLCAN.radio;
      let hv = VOLCAN.alto * Math.pow(u, 1.35) * (1 + N.fbm(x / 18, z / 18, 3) * 0.08);
      if (dv < VOLCAN.crater) hv -= (1 - dv / VOLCAN.crater) * 16;
      B = Math.max(B, hv);
    }
    let h = L + (B - L) * suave(e / 3);
    for (const c of CUENCAS) {
      if (!c.atras || x <= c.x0 || x >= c.x1) continue;
      h = Math.min(h, L + (B - L) * suave((e - c.atras) / 8));
    }
    return h;
  }

  function aplicarNivel(E, esc) {
    const t = esc.terreno, r = t.res, paso = t.tam / (r - 1), m = t.tam / 2;
    const N = E.crearRuido((t.gen && t.gen.semilla ? t.gen.semilla : 1) * 7919 + 47);
    t.gen = Object.assign({}, t.gen, { tipo: 'plano', altura: 0 });
    t.bordes = 'infinito';
    t.agua = { activa: true, nivel: AGUA, color: null };
    t.hierbaAuto = 0.55;
    t.praderaAuto = { hierba: true, flores: true, hierbaAlta: true, juncos: true, trigo: false, bambu: false };
    for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) {
      const x = -m + i * paso, z = -m + j * paso;
      t.alturas[j * r + i] = alturaDiseno(x, z, N);
    }
    if (E.olvidarRango) E.olvidarRango(esc);
    // Suelos: ceniza y roca oscura en la zona volcánica y en el volcán (sin hierba), senda de tierra en el resto del carril
    const j0 = Math.round((CARRIL.z + m) / paso);
    for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) {
      const x = -m + i * paso, z = -m + j * paso, k = j * r + i, e = -z - CARRIL.medio;
      const borde = N.fbm(x / 9, z / 9, 2) * 6;
      const volcanica = x > ZONA_VOLCANICA.x0 + borde && x < ZONA_VOLCANICA.x1 + borde && z > -70;
      const enVolcan = Math.hypot(x - VOLCAN.x, e - VOLCAN.e) < VOLCAN.radio * 0.92 + borde * 2;
      if (!volcanica && !enVolcan) continue;
      const dh = Math.abs(t.alturas[k + (i < r - 1 ? 1 : 0)] - t.alturas[k - (i > 0 ? 1 : 0)]) / (2 * paso);
      t.materiales[k] = dh > 0.9 || enVolcan && !volcanica ? 19 : 11;
    }
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = 1; i < r - 1; i++) {
      const x = -m + i * paso, h = t.alturas[j * r + i], dh = Math.abs(t.alturas[j * r + i + 1] - t.alturas[j * r + i - 1]) / (2 * paso);
      const volc = x > ZONA_VOLCANICA.x0 && x < ZONA_VOLCANICA.x1;
      if (h > 2 && dh < 0.7) t.materiales[j * r + i] = volc ? 11 : 3;
    }

    const poner = (tipo, x, z, props, yAbs, extra) => {
      const el = E.crearElemento(esc, tipo, x, z, props || {});
      if (yAbs != null) el.y = yAbs - E.alturaEn(esc, x, z || 0);
      if (extra) Object.assign(el, extra);
      return el;
    };
    const ids = {};
    const plataforma = (x, top, ancho, estilo, extra) => {
      const grosor = estilo === 'madera' ? 0.4 : 1;
      const props = Object.assign({ ancho, fondo: estilo === 'madera' ? 2.4 : 3.4, grosor, estilo, color: '#8c7a6b', borde: '#5fa04a' }, extra || {});
      return poner('plataforma', x, 0, props, top - grosor);
    };
    const moneda = (x, y) => poner('moneda', x, 0, { color: '#f1c40f', tam: 0.8 }, y - 1);
    const lineaMonedas = (x0, x1, n, sobre) => { for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * (n === 1 ? 0.5 : k / (n - 1)); moneda(x, carril(x) + (sobre || 1.5)); } };
    const arcoMonedas = (x0, x1, y0, alto, n) => { for (let k = 0; k < n; k++) { const u = k / (n - 1); moneda(x0 + (x1 - x0) * u, y0 + alto * 4 * u * (1 - u)); } };
    const caja = (x, yBase, ancho, alto, extra) => poner('caja', x, 0, Object.assign({ ancho, alto, fondo: ancho, color: '#ffffff', textura: 'piedra/t05' }, extra || {}), yBase);
    const columna = (x, alto, radio, extra) => poner('cilindro', x, 0, Object.assign({ radio: radio || 1.1, alto, color: '#ffffff', textura: 'piedra/t01' }, extra || {}));
    const patrulla = (xa, xb, y, fase, aspecto, extra) => {
      const amp = (xb - xa) / 2, vel = (extra && extra.vel) || 2.2;
      return poner('peligro', (xa + xb) / 2, 0, Object.assign({
        clase: 'patrulla', aspecto: aspecto || 'escarabajo', radio: 0.75, alto: 0.95, vel, suelo: y, fase: fase || 0,
        a: { x: xa, y, z: 0 }, b: { x: xb, y, z: 0 },
        movimiento: { tipo: 'vaiven', eje: [1, 0, 0], amplitud: amp, periodo: 2 * Math.PI * amp / vel, fase: fase || 0 }
      }, extra || {}));
    };
    const llamarada = (x, fase, extra) => poner('peligro', x, 0, Object.assign({ clase: 'llamarada', aspecto: 'fuego', radio: 0.9, alto: 3.2, suelo: carril(x),
      ciclo: { periodo: 3, fuera: 0.4, fase } }, extra || {}));
    const antorcha = (x, z, estilo, extra) => poner('antorcha', x, z, Object.assign({ estilo: estilo || 'pie', tam: 1, intensidad: 6.5, alcance: 22, chispas: true }, extra || {}));
    const C = id => CUENCAS.find(c => c.id === id);
    // Lámina de lava de una cuenca (de x0 a x1, desde detrás hasta el corte de delante)
    const lava = (c, extra) => {
      const zDetras = -(CARRIL.medio + c.atras + 4), zDelante = 4.5;
      return poner('agua', (c.x0 + c.x1) / 2, (zDetras + zDelante) / 2, Object.assign({ ancho: c.x1 - c.x0 + 1.5, largo: zDelante - zDetras,
        color: '#ff5a1f', corriente: 0.25, lava: true, nadable: false }, extra || {}), c.lava);
    };

    // A · Campamento: salida junto a la hoguera
    poner('inicio', -230, 0, { color: '#2ecc71' }, null, { rotY: 90 });
    poner('cartel', -222, -2.6, { texto: 'Ruinas del Ocaso →', color: '#8b5a2b' });
    ids.hoguera = poner('hoguera', -226, -7, { estilo: 'campamento', tam: 1.2, intensidad: 11, alcance: 26, caldero: true, asientos: true, humo: true, semilla: 4 }).id;
    lineaMonedas(-218, -204, 6, 1.6);
    poner('adorno', -212, -6.5, { tipo: 'carro', semilla: 2 }, null, { rotY: 20 });
    poner('adorno', -234, -6, { tipo: 'farol', semilla: 3 });
    poner('adorno', -206, -6, { tipo: 'farol', semilla: 5 });
    poner('adorno', -220, -11, { tipo: 'banderines', largo: 10, semilla: 6 });

    // B · Colinas del círculo de menhires
    arcoMonedas(-195, -185, 8.4, 2.6, 5);
    patrulla(-182, -174, 4.6, 0.2);
    caja(-171, 10, 2, 2, { textura: 'madera/t05' });
    caja(-169, 10, 2, 2, { textura: 'madera/t02', color: '#ffd56b', sorpresa: 6 });
    caja(-167, 10, 2, 2, { textura: 'madera/t05' });

    // C · Peña del vigía y tirolina sobre el barranco (con una corriente de aire en medio: gema 1)
    poner('cartel', -165, -2.6, { texto: 'Salta al cable de la tirolina', color: '#8b5a2b' });
    lineaMonedas(-160, -158.5, 2, 1.5); lineaMonedas(-155.5, -154, 2, 1.5);
    const TIR = { x: -148, base: 14, alto: 4, hasta: { x: -101, y: 11.4, z: 0 } };
    ids.tirolina = poner('tirolina', TIR.x, 0, { alto: TIR.alto, hasta: Object.assign({}, TIR.hasta) }).id;
    // monedas a lo largo del cable, a la altura del cuerpo del que va colgado
    const yCable = x => { const u = (x - TIR.x) / (TIR.hasta.x - TIR.x), y0 = TIR.base + TIR.alto, y1 = TIR.hasta.y, ym = (y0 + y1) / 2 - 0.4; return (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * ym + u * u * y1; };
    for (const x of [-142, -137, -132, -117, -112, -107]) moneda(x, yCable(x) - 1.3);
    poner('viento', -124.5, 0, { ancho: 7, largo: 4, radio: 0, alto: 36, direccion: [0, 1, 0], fuerza: 45 }, AGUA);
    for (const y of [17.5, 20, 22.5]) moneda(-124.5, y);
    poner('gema', -124.5, 0, { orden: 1, color: '#ffb03a', tam: 1 }, 25.5);
    poner('agua', -125, -16, { ancho: 44, largo: 52, color: '#3a6f80', corriente: 1.2, nadable: false }, AGUA + 0.1);
    ids.cascada = poner('cascada', -118, -44, { ancho: 8, alto: 30, salto: 3, estiloAgua: 'espumosa', bruma: 0.9, poza: true, rocas: true, cantidadRocas: 14, semilla: 21 }, AGUA).id;

    // D · Templo en ruinas: braseros, llamaradas, la pluma del doble salto y la gema 2 sobre una columna
    poner('checkpoint', -96, 0, { orden: 1, ancho: 9, alto: 5.5, color: '#3498db' }, null, { rotY: 90 });
    poner('cartel', -92, -2.6, { texto: 'Templo del Sol Poniente', color: '#8b5a2b' });
    antorcha(-99, -3.2, 'pie'); antorcha(-89, -3.2, 'pie');
    ids.pluma = poner('potenciador', -84, 0, { tipo: 'doble_salto', duracion: 30 }, 6 + 0.9).id;
    poner('cartel', -86.5, -2.6, { texto: 'Pluma: doble salto', color: '#8b5a2b' });
    llamarada(-79, 0);
    ids.col1 = columna(-74, 2.6).id;
    ids.col2 = columna(-70, 4.4).id;
    antorcha(-66, -3.4, 'brasero', { tam: 0.9, intensidad: 6, alcance: 18 });
    llamarada(-66, 0.5);
    ids.col3 = columna(-62, 6.5, 1.3).id;
    // la gema 2 flota muy alta sobre la columna mayor: solo se alcanza con el doble salto
    poner('gema', -62, 0, { orden: 2, color: '#ff5d8f', tam: 1 }, 12.5 + 8.6);
    for (const y of [15.2, 17.4]) moneda(-62, y);
    arcoMonedas(-76, -68, 9, 2, 5);
    patrulla(-59, -52, 6, 0.4, 'erizo');
    antorcha(-55, -3.2, 'pie');

    // E · Campo de lava: islotes de basalto, una losa que va y viene, llamaradas y una cascada de lava al fondo
    poner('cartel', -47, -2.6, { texto: '¡No toques la lava!', color: '#8b5a2b' });
    llamarada(-46, 0.2);
    ids.lava = lava(C('lava')).id;
    ids.basalto1 = plataforma(-35, 3.4, 4, 'islote', { piedra: 'oscura' }).id;
    ids.losa = plataforma(-25.5, 3.6, 3.6, 'piedra', { piedra: 'oscura', movimiento: { tipo: 'vaiven', eje: [1, 0, 0], amplitud: 3, periodo: 5, fase: 0 } }).id;
    ids.basalto2 = plataforma(-15.5, 3.8, 4, 'islote', { piedra: 'oscura' }).id;
    moneda(-35, 5.2); moneda(-25.5, 5.4); moneda(-15.5, 5.6);
    arcoMonedas(-41, -37, 5, 2.4, 3); arcoMonedas(-13, -8, 5.4, 2.4, 3);
    ids.cascadaLava = poner('cascada', -25, -20, { ancho: 7, alto: 22, salto: 2.4, estiloAgua: 'lava', lava: true, bruma: 0.6, poza: true, rocas: true, piedra: 'oscura', cantidadRocas: 14, semilla: 13 }, 0.6).id;
    poner('fumarola_lava', -2, -10, { estilo: 'grieta_lava', largo: 12, ancho: 2.4, intensidad: 1.3, humo: true, cenizas: true, luz: true, semilla: 3 }, null, { rotY: 10 });
    poner('fumarola_lava', -52, -14, { estilo: 'fumarola', largo: 6, ancho: 3, intensidad: 1.1, humo: true, cenizas: true, luz: true, semilla: 5 });
    llamarada(1, 0.1); llamarada(9, 0.6);
    lineaMonedas(-4, 14, 6, 1.5);

    // F · Puente de piedra sobre la grieta de lava
    ids.grieta = lava(C('grieta')).id;
    ids.puente = poner('puente_colgante', 37, 0, { estilo: 'piedra_enana', largo: 32, ancho: 3.6, flecha: 1.6, antorchas: true, semilla: 8 }, 6, { rotY: 90 }).id;
    for (let k = 0; k < 7; k++) { const u = (k + 1) / 8; moneda(21 + 32 * u, 6 + 3.6 * u * (1 - u) + 1.6); }
    // resplandor de la lava (luces naranjas sobre el lago y la grieta)
    poner('luz', -25, -5, { color: '#ff7a2a', intensidad: 45, alcance: 30 }, 1.5);
    poner('luz', 37, -6, { color: '#ff6a1a', intensidad: 50, alcance: 34 }, -2);

    // G · Bosque de cristales: luciérnagas, un portal antiguo, un cofre en lo alto (gema 3) y péndulos con hachas
    poner('checkpoint', 60, 0, { orden: 2, ancho: 9, alto: 5.5, color: '#3498db' }, null, { rotY: 90 });
    arcoMonedas(78, 88, 10, 2.5, 5);
    ids.ascensor = plataforma(95, 10, 3.4, 'piedra', { piedra: 'gris', movimiento: { tipo: 'vaiven', eje: [0, 1, 0], amplitud: 3, periodo: 4.4, fase: 0.75 } }).id;
    ids.repisa = plataforma(102.5, 14, 6, 'piedra', { piedra: 'gris' }).id;
    ids.cofre = poner('cofre_tesoro', 103.5, 0, { estilo: 'enano', tam: 1.1, botin: 'gemas', abierto: false, luz: true, semilla: 5 }, 14, { rotY: -20 }).id;
    poner('gema', 103.5, 0, { orden: 3, color: '#7d5cff', tam: 1, cofre: ids.cofre }, 14 + 1.9);
    poner('cartel', 91, -2.6, { texto: 'El cofre guarda la gema 3', color: '#8b5a2b' });
    poner('portal_magico', 118, -11, { estilo: 'feerico', color: '#7d5cff', ancho: 4, alto: 6, luz: true, semilla: 2 });
    const cristales = [[66, -6, 'mithril'], [84, -7, 'amatista'], [108, -6, 'esmeralda'], [126, -7, 'mithril'], [140, -6, 'amatista']];
    cristales.forEach(([x, z, color], k) => poner('cristal_magico', x, z, { color, tam: 1.4, cantidad: 8, brillo: 1.7, luz: true, alcance: 18, semilla: 11 + k }));
    poner('fauna', 100, -6, { especie: 'luciernagas', cantidad: 40, radio: 30, altura: 3, semilla: 4 });
    poner('fauna', 175, -6, { especie: 'luciernagas', cantidad: 30, radio: 26, altura: 3, semilla: 7 });
    patrulla(108, 118, 6, 0.1);
    for (const [x, fase] of [[131, 0], [140, 0.5]]) {
      const pivY = carril(x) + 7.2;
      poner('peligro', x, 0, { clase: 'pendulo', aspecto: 'hacha', pivote: { x, y: pivY, z: 0 }, largo: 6.2, amplitud: 1.05, periodo: 3, fase, plano: [0, 0, -1], radio: 0.55, poste: 6 });
      moneda(x, carril(x) + 1.4);
    }
    antorcha(127, -3.2, 'pie'); antorcha(144, -3.2, 'pie');

    // H · Escalinata, plaza de los guardianes y puerta rúnica (la meta)
    lineaMonedas(151.5, 154.5, 2, 1.5); lineaMonedas(156.5, 159.5, 2, 1.5);
    poner('checkpoint', 166, 0, { orden: 3, ancho: 9, alto: 5.5, color: '#3498db' }, null, { rotY: 90 });
    patrulla(172, 182, 13.5, 0.5);
    llamarada(188, 0.3); llamarada(196, 0.8);
    lineaMonedas(200, 212, 5, 1.5);
    for (const x of [176, 192, 206]) antorcha(x, -3.4, 'brasero', { tam: 1.1, intensidad: 7, alcance: 22 });
    poner('monolito', 203, -7.5, { estilo: 'estatua_guardian', tam: 1.3, colorRunas: '#ffb03a', musgo: 0.4, luz: true, semilla: 3 });
    poner('monolito', 233, -7.5, { estilo: 'estatua_guardian', tam: 1.3, colorRunas: '#ffb03a', musgo: 0.4, luz: true, semilla: 4 });
    ids.puerta = poner('puerta_monumental', 218, -9.5, { estilo: 'enana', ancho: 7, alto: 8.5, grosor: 2.2, modoApertura: 'manual', abierta: false,
      velocidad: 0.7, runasBrillo: 1.6, antorchas: true, sonido: true, semilla: 2, meta: true }, null, { nombre: 'Puerta Rúnica' }).id;

    decorar(E, esc, poner);

    Object.assign(esc.ambiente, { hora: HORAS[0][1], acimutSol: 45, luna: 0.8, niebla: 0.3, nubes: 0.35, cielo: 'dinamico', clima: 'despejado', viento: 0.25 });

    esc.juego = {
      tipo: 'plataformas_25d', nivel: 3, version: 1,
      carril: Object.assign({}, CARRIL), limites: Object.assign({}, LIMITES), agua: AGUA,
      horas: HORAS.map(h => h.slice()),
      saltos: [
        { desde: { x: -42.4, y: 4 }, hasta: ids.basalto1 },
        { desde: { x: -13.8, y: 3.8 }, hasta: 'suelo', x0: -8, x1: -2, y: 4 }
      ],
      ids
    };
    return esc;
  }

  function decorar(E, esc, poner) {
    poner('casa_pueblo', -238, -22, { modelo: 'cabana' });
    poner('arco_roca', -183, -24, { vano: 16, alto: 11, grosor: 4, espesor: 2.6, piedra: 'estratos', musgo: true, semilla: 3 });
    poner('monolito', -176, -12, { estilo: 'menhir_circulo', tam: 1.3, colorRunas: '#7fe0ff', musgo: 0.8, luz: true, semilla: 2 });
    poner('monolito', -196, -10, { estilo: 'obelisco_runico', tam: 1.1, colorRunas: '#7fe0ff', musgo: 0.6, luz: true, semilla: 5 });
    const arboles = [[-236, -12, 'arce_rojo'], [-214, -14, 'roble_real'], [-200, -12, 'arce_rojo'], [-166, -13, 'abedul_real'],
      [-92, -13, 'arce_rojo'], [-78, -14, 'roble_real'], [72, -12, 'abedul_real'], [96, -12, 'roble_real'], [150, -13, 'arce_rojo'], [184, -12, 'abedul_real']];
    arboles.forEach(([x, z, especie], k) => poner('arbol', x, z, { especie, alto: 0, semilla: 31 + k * 7, variacion: 0.8 }, null, { rotY: (k * 61) % 360 }));
    const bosques = [[-220, -48, 'pinsapo'], [-170, -60, 'pino_pinonero'], [-80, -40, 'pinsapo'], [80, -45, 'pinsapo'], [140, -40, 'liquidambar'], [200, -40, 'pinsapo']];
    bosques.forEach(([x, z, especie], k) => poner('bosque', x, z, { radio: 24, especie, densidad: 4, sotobosque: 'natural', variacion: 0.8, semilla: 17 + k * 11 }));
    poner('ruina', -82, -12, { estilo: 'arco_roto', ancho: 11, alto: 9, musgo: 0.7, hiedra: true, escombros: true });
    poner('ruina', -60, -13, { estilo: 'arco_roto', ancho: 9, alto: 7.5, musgo: 0.6, hiedra: true, escombros: true });
    poner('adorno', -73, -7, { tipo: 'ruina', largo: 8, semilla: 4 });
    poner('monolito', -90, -13, { estilo: 'fuente_antigua', tam: 1.1, colorRunas: '#ffb03a', musgo: 0.7, luz: true, semilla: 6 });
    poner('riscos', 2, -54, { radio: 16, cantidad: 9, altoMin: 6, altoMax: 16, piedra: 'oscura', pendiente: true, semilla: 4 });
    poner('rocas', -48, -22, { radio: 10, cantidad: 10, tamMin: 0.6, tamMax: 2.2, piedra: 'oscura', semilla: 7 });
    poner('rocas', 12, -18, { radio: 10, cantidad: 10, tamMin: 0.6, tamMax: 2.4, piedra: 'oscura', semilla: 9 });
    poner('adorno', 6, -6, { tipo: 'huesos', semilla: 2 });
    poner('rocas', 168, -22, { radio: 10, cantidad: 9, tamMin: 0.6, tamMax: 2.2, piedra: 'granito', semilla: 3 });
    poner('fauna', -150, -40, { especie: 'pajaros', cantidad: 10, radio: 36, altura: 30 });
    poner('fauna', 110, -30, { especie: 'murcielagos', cantidad: 10, radio: 20, altura: 16, semilla: 5 });
    poner('fauna', 205, -20, { especie: 'murcielagos', cantidad: 8, radio: 16, altura: 18, semilla: 8 });
  }

  // Hora del día en el punto x del carril (interpola esc.juego.horas)
  function horaEn(horas, x) {
    if (!horas || !horas.length) return null;
    if (x <= horas[0][0]) return horas[0][1];
    for (let k = 1; k < horas.length; k++) {
      if (x <= horas[k][0]) { const [x0, h0] = horas[k - 1], [x1, h1] = horas[k]; return h0 + (h1 - h0) * (x - x0) / (x1 - x0); }
    }
    return horas[horas.length - 1][1];
  }

  let registrado = false;
  function registrar(E) {
    if (!E || registrado || (E.PLANTILLAS && E.PLANTILLAS.plataformas_25d_ocaso)) { registrado = true; return; }
    registrado = true;
    E.registrarPlantilla({
      id: 'plataformas_25d_ocaso', nombre: 'Plataformas 2.5D · Ruinas del Ocaso', icono: '🌅', bioma: 'templado', disenado: true,
      fijo: { tam: TAM, res: RES },
      desc: 'Nivel 3 del juego juego-25d.html: del atardecer a la noche. Campamento, menhires, tirolina sobre un barranco, templo en ruinas con doble salto, campo de lava con cascada de lava, puente de piedra, bosque de cristales con cofre y una puerta rúnica como meta.',
      aplicar(esc) { return aplicarNivel(E, esc); }
    });
  }

  return { registrar, aplicarNivel, alturaDiseno, carril, suelo, horaEn, CUENCAS, MONTES, VOLCAN, HORAS, TAM, RES, CARRIL, AGUA, FOSO, LIMITES };
});
