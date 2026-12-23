/*
 * plataformas-25d-cumbres.js — Nivel 4 del juego 2.5D: «Cumbres Heladas» (bioma nevado).
 *
 * Se juega de la noche al amanecer (esc.juego.horas) y nieva más o menos según el tramo (esc.juego.clima).
 * Un refugio de montaña con hoguera bajo la luna, una cuesta con bolas de nieve que ruedan hacia el jugador, un tobogán
 * de hielo que lanza a un lago helado con un agujero de agua helada que se cruza saltando por placas de hielo que se
 * hunden al pisarlas (gema 2 encima), unas fuentes termales con una poza templada en la que se nada y un géiser que lanza
 * a una repisa (gema 1), un paso con ventisca que frena y empuja hacia atrás (se sube a un bloque y a un pilar de hielo;
 * gema 3 encima), un puente de cuerda sobre una grieta del glaciar, una rampa de hielo que solo se sube con carrerilla (y por la
 * que bajan bolas de nieve) y, en la cumbre, con el sol ya fuera, la puerta del monasterio como meta.
 *
 * - registrar(E): añade la plantilla 'plataformas_25d_cumbres' (window.Escenario o require('./escenario-core.js')).
 * - aplicarNivel(E, esc): construye el nivel sobre un escenario vacío.
 * Necesita js/plataformas-25d.js (window.Plataformas25D o require). Funciona en el navegador y en Node.
 */
(function (raiz, fabrica) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./plataformas-25d.js'));
  else {
    raiz.Plataformas25DCumbres = fabrica(raiz.Plataformas25D);
    if (raiz.Escenario) raiz.Plataformas25DCumbres.registrar(raiz.Escenario);
  }
})(typeof window !== 'undefined' ? window : globalThis, function (P) {
  'use strict';
  const { suave, crearPerfil } = P;

  const TAM = 640, RES = 513;
  const CARRIL = { z: 0, medio: 4 };
  const AGUA = -6;
  const FOSO = -18;
  const LIMITES = { x0: -240, x1: 236 };
  // Hora según el punto del carril: de noche cerrada (con luna) a media mañana; el sol sale hacia x = -50
  const HORAS = [[-240, 5.45], [-160, 5.75], [-100, 6], [-50, 6.2], [0, 6.45], [70, 6.9], [150, 7.7], [236, 8.7]];
  // Nevada según el punto del carril: [x, intensidad 0-1, viento 0-1]. Ventisca en el paso (de 9 a 69).
  const CLIMA = [[-240, 0.35, 0.15], [-60, 0.3, 0.2], [0, 0.45, 0.4], [8, 1, 1], [70, 1, 1], [84, 0.35, 0.3], [150, 0.15, 0.15], [236, 0.04, 0.05]];

  // Suelo del carril sin las cuencas: [x, altura, modo]
  const SUELO = [
    [-330, 6], [-205, 6, 'l'],                                        // A · refugio
    [-198, 7, 's'], [-168, 19, 'l'], [-162, 20, 's'], [-146, 20, 'l'], // B · cuesta de la avalancha y mirador
    [-127, 4, 'l'], [-62, 4, 'l'],                                    // C · tobogán de hielo y lago helado
    [-54, 6, 's'], [-2, 6, 'l'],                                      // D · fuentes termales
    [4, 9, 's'], [70, 9, 'l'],                                        // E · paso de la ventisca
    [82, 12, 's'], [116, 12, 'l'],                                    // F · glaciar (grieta con puente de cuerda)
    [134, 15, 's'], [140, 15, 'l'], [158, 22, 'l'], [162, 22.5, 's'], // G · rampa de hielo
    [330, 22.5, 'l']                                                  //     y cumbre del monasterio
  ];
  const suelo = crearPerfil(SUELO);
  // Cuencas del carril: el agujero del lago (agua helada), la poza termal (se nada), las grietas de la ventisca y el glaciar
  const CUENCAS = [
    { id: 'agujero', x0: -99, x1: -76, fondo: FOSO, borde: 0.4, atras: 10, agua: 2.8, helada: true },
    { id: 'poza', x0: -46, x1: -32, fondo: 1.2, borde: 1.4, atras: 9, agua: 5.2 },
    { id: 'grieta1', x0: 19, x1: 25, fondo: FOSO, borde: 0.5, atras: 30 },
    { id: 'grieta2', x0: 60, x1: 66, fondo: FOSO, borde: 0.5, atras: 30 },
    { id: 'glaciar', x0: 88, x1: 114, fondo: FOSO, borde: 0.8, atras: 40 }
  ];
  // Tramos de hielo del carril (se patina)
  const HIELOS = [[-146, -99], [-76, -64], [140, 158]];
  // El lago helado detrás del carril (llano a la altura del hielo) y su pared con la cascada helada
  const LAGO = { x0: -130, x1: -62, e1: 52, y: 4 };
  // Montes y paredes detrás del carril
  const MONTES = [
    { x0: -236, x1: -200, alto: 22, e0: 30 },  // lomas tras el refugio
    { x0: -125, x1: -84, alto: 34, e0: 56 },   // pared de la cascada helada (al fondo del lago)
    { x0: -50, x1: -28, alto: 16, e0: 11 },    // peña de la fuente termal
    { x0: 18, x1: 68, alto: 30, e0: 34 },      // laderas del paso
    { x0: 86, x1: 116, alto: 40, e0: 42 },     // el glaciar
    { x0: 190, x1: 250, alto: 40, e0: 9 }      // la roca del monasterio
  ];
  // Grandes picos nevados del fondo (el sol sale por detrás del de la derecha)
  const PICOS = [
    { x: -150, e: 190, radio: 120, alto: 150 },
    { x: 20, e: 230, radio: 140, alto: 190 },
    { x: 190, e: 170, radio: 110, alto: 140 }
  ];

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
    const lomas = (N.fbm(x / 90, z / 90, 4) * 0.5 + 0.5) * (3 + e * 0.25) * suave(e / 36);
    const lejos = Math.pow(N.crestas(x / 220, z / 220, 5), 1.4) * 95 * suave((e - 60) / 140);
    const lados = suave((Math.abs(x) - 215) / 60) * 80 * suave((e - 25) / 60);
    let B = G + 0.4 + lomas + lejos + lados;
    for (const mo of MONTES) {
      const fx = ventana(x, mo.x0, mo.x1, 10);
      if (fx <= 0) continue;
      const hm = mo.alto + N.fbm(x / 30, z / 30, 3) * 6;
      B = Math.max(B, G + (hm - G) * fx * suave((e - mo.e0) / 7));
    }
    for (const pc of PICOS) { // picos con aristas (crestas) y la punta afilada
      const d = Math.hypot(x - pc.x, e - pc.e);
      if (d >= pc.radio) continue;
      const u = 1 - d / pc.radio;
      B = Math.max(B, pc.alto * Math.pow(u, 1.6) * (0.85 + 0.3 * N.crestas(x / 40, z / 40, 4)));
    }
    // el lago helado: llano a su altura hasta su orilla del fondo
    const fl = ventana(x, LAGO.x0, LAGO.x1, 6) * (1 - suave((e - LAGO.e1) / 8));
    if (fl > 0) B = B + (LAGO.y - B) * fl;
    let h = L + (B - L) * suave(e / 3);
    if (fl > 0.5) h = Math.min(h, LAGO.y + (h - LAGO.y) * (1 - fl));
    // bajo la capa de hielo del lago el fondo baja: así el hielo (agua congelada del motor) tiene hondura y color
    if (fl > 0) h -= 2.2 * fl * suave((e - 3) / 16) * (1 - suave((e - LAGO.e1 + 8) / 7));
    for (const c of CUENCAS) {
      if (!c.atras || x <= c.x0 || x >= c.x1) continue;
      h = Math.min(h, L + (B - L) * suave((e - c.atras) / 6));
    }
    return h;
  }

  function aplicarNivel(E, esc) {
    const t = esc.terreno, r = t.res, paso = t.tam / (r - 1), m = t.tam / 2;
    const N = E.crearRuido((t.gen && t.gen.semilla ? t.gen.semilla : 1) * 7919 + 61);
    t.gen = Object.assign({}, t.gen, { tipo: 'plano', altura: 0 });
    t.bordes = 'infinito';
    t.bioma = 'nevado';
    t.rocaPared = 'nevada'; // paredes, riscos y laderas de roca con nieve en las repisas
    // el motor adorna los riscos con bloques de roca: ninguno sobre el carril ni entre el carril y la cámara
    t.sinBloques = [[-TAM / 2, TAM / 2, -(CARRIL.medio + 8), 40], [LAGO.x0, LAGO.x1, -(CARRIL.medio + LAGO.e1 - 10), CARRIL.medio]]; // sin bloques de roca sobre el lago helado
    t.agua = { activa: true, nivel: AGUA, color: null };
    t.hierbaAuto = 0;
    t.praderaAuto = { hierba: false, flores: false, hierbaAlta: false, juncos: false, trigo: false, bambu: false };
    for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) {
      const x = -m + i * paso, z = -m + j * paso;
      t.alturas[j * r + i] = alturaDiseno(x, z, N);
    }
    if (E.olvidarRango) E.olvidarRango(esc);
    // Suelos: nieve en el carril, hielo en los tramos de hielo y en el lago, grava mojada junto a la poza termal
    const j0 = Math.round((CARRIL.z + m) / paso);
    const enHielo = x => HIELOS.some(([a, b]) => x >= a && x <= b);
    for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) {
      const x = -m + i * paso, z = -m + j * paso, k = j * r + i, e = -z - CARRIL.medio;
      const borde = N.fbm(x / 7, z / 7, 2) * 3;
      if (x > LAGO.x0 + borde && x < LAGO.x1 - borde && e > 0 && e < LAGO.e1 + borde && Math.abs(t.alturas[k] - LAGO.y) < 0.6) t.materiales[k] = 12;
      else if (Math.hypot(x + 39, (e - 4) * 1.4) < 15 + borde && t.alturas[k] < 9) t.materiales[k] = 9;
    }
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = 1; i < r - 1; i++) {
      const x = -m + i * paso, h = t.alturas[j * r + i], dh = Math.abs(t.alturas[j * r + i + 1] - t.alturas[j * r + i - 1]) / (2 * paso);
      if (h < 2 || dh > 1.1) continue;
      t.materiales[j * r + i] = enHielo(x) ? 12 : (x > -48 && x < -30 ? 9 : 6);
    }
    // los bordes de los cortes (agujero del lago, grietas, glaciar) quedan en automático: el motor pone roca en la pared
    for (const c of CUENCAS) for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) {
      const x = -m + i * paso, e = -(-m + j * paso) - CARRIL.medio;
      if (e > (c.atras || 0) + 7) continue;
      if ((x > c.x0 - 1.6 && x < c.x0 + 0.8) || (x > c.x1 - 0.8 && x < c.x1 + 1.6)) t.materiales[j * r + i] = 0;
    }

    const poner = (tipo, x, z, props, yAbs, extra) => {
      const el = E.crearElemento(esc, tipo, x, z, props || {});
      if (yAbs != null) el.y = yAbs - E.alturaEn(esc, x, z || 0);
      if (extra) Object.assign(el, extra);
      return el;
    };
    const ids = {};
    const plataforma = (x, top, ancho, estilo, extra) => {
      const grosor = (extra && extra.grosor) || (estilo === 'madera' ? 0.4 : 1);
      const props = Object.assign({ ancho, fondo: 3.4, grosor, estilo, color: '#8c7a6b', borde: '#eef4fa' }, extra || {});
      return poner('plataforma', x, 0, props, top - grosor);
    };
    const moneda = (x, y) => poner('moneda', x, 0, { color: '#f1c40f', tam: 0.8 }, y - 1);
    const lineaMonedas = (x0, x1, n, sobre) => { for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * (n === 1 ? 0.5 : k / (n - 1)); moneda(x, carril(x) + (sobre || 1.5)); } };
    const arcoMonedas = (x0, x1, y0, alto, n) => { for (let k = 0; k < n; k++) { const u = k / (n - 1); moneda(x0 + (x1 - x0) * u, y0 + alto * 4 * u * (1 - u)); } };
    const hielo = (x, yBase, ancho, alto, extra) => poner('caja', x, 0, Object.assign({ ancho, alto, fondo: ancho, color: '#cfe8f6', material: 'hielo' }, extra || {}), yBase);
    const enemigo = (criatura, xa, xb, y, fase, extra) => poner('peligro', (xa + xb) / 2, 0, P.propsEnemigo(criatura, xa, xb, y, fase, extra));
    const pinchos = (x, fase, extra) => poner('peligro', x, 0, Object.assign({ clase: 'pinchos', aspecto: 'hielo', ancho: 2.4, fondo: 3, alto: 0.8, suelo: carril(x),
      ciclo: { periodo: 2.6, fuera: 0.45, fase } }, extra || {}));
    // bolas de nieve que bajan rodando por el carril de xa (arriba) a xb (abajo)
    const bolas = (xa, xb, vel, fases, radio) => {
      const puntos = [], dirx = Math.sign(xb - xa);
      for (let x = xa; dirx > 0 ? x <= xb : x >= xb; x += dirx * 2) puntos.push({ x, y: carril(x), z: 0 });
      let largo = 0;
      for (let k = 1; k < puntos.length; k++) largo += Math.hypot(puntos[k].x - puntos[k - 1].x, puntos[k].y - puntos[k - 1].y);
      return fases.map(fase => poner('peligro', xa, 0, { clase: 'rodante', aspecto: 'bola_nieve', radio: radio || 0.85, vel, largo,
        periodo: largo / vel + 2.4, fase, puntos: puntos.map(q => Object.assign({}, q)) }).id);
    };
    const antorcha = (x, z, estilo, extra) => poner('antorcha', x, z, Object.assign({ estilo: estilo || 'pie', tam: 1, intensidad: 6.5, alcance: 22, chispas: true }, extra || {}));
    const C = id => CUENCAS.find(c => c.id === id);
    // Lámina de agua de una cuenca, de detrás hasta el corte de delante
    const aguaCuenca = (c, extra) => {
      const zDetras = -(CARRIL.medio + c.atras + 3), zDelante = 4.5;
      return poner('agua', (c.x0 + c.x1) / 2, (zDetras + zDelante) / 2, Object.assign({ ancho: c.x1 - c.x0 + 1.5, largo: zDelante - zDetras }, extra || {}), c.agua);
    };

    // A · Refugio de montaña, de noche y con luna
    poner('inicio', -232, 0, { color: '#2ecc71' }, null, { rotY: 90 });
    poner('cartel', -224, -2.6, { texto: 'Cumbres Heladas →', color: '#6b4a2b' });
    ids.hoguera = poner('hoguera', -218, -7, { estilo: 'campamento', tam: 1.15, intensidad: 12, alcance: 28, caldero: true, asientos: true, humo: true, semilla: 9 }).id;
    poner('adorno', -228, -6, { tipo: 'farol', semilla: 3 });
    poner('adorno', -208, -6, { tipo: 'farol', semilla: 5 });
    poner('adorno', -212, -9, { tipo: 'tronco', semilla: 2 });
    lineaMonedas(-214, -204, 5, 1.6);

    // B · Cuesta de la avalancha: bolas de nieve que bajan hacia el jugador; arriba, el mirador
    poner('cartel', -202, -2.6, { texto: '¡Avalancha! Salta las bolas', color: '#6b4a2b' });
    ids.bolas1 = bolas(-166, -204, 7.5, [0, 0.5], 0.85);
    arcoMonedas(-196, -190, 9.5, 2.4, 4); arcoMonedas(-184, -178, 13.4, 2.4, 4);
    enemigo('lobo', -161, -149, 20, 0.3);
    poner('adorno', -155, -5.5, { tipo: 'hito', semilla: 4 });
    poner('cartel', -151, -2.6, { texto: 'Lago helado ↓ ¡se patina!', color: '#6b4a2b' });

    // C · Tobogán de hielo, lago helado y el agujero de agua helada con placas que se hunden (gema 2 encima)
    for (const [a, b] of HIELOS) poner('zona_deslizar', (a + b) / 2, 0, { ancho: b - a, largo: 8, radio: 0, superficie: 'hielo' });
    lineaMonedas(-142, -131, 5, 1.4);
    lineaMonedas(-122, -104, 6, 1.4);
    const ag = C('agujero');
    ids.agujero = aguaCuenca(ag, { color: '#2f6f8c', corriente: 0, nadable: false, helada: true }).id;
    // la capa de hielo del lago (agua congelada del motor), detrás del carril y alrededor del agujero
    const capaHielo = (x0, x1, e0) => poner('agua', (x0 + x1) / 2, -(CARRIL.medio + (e0 + LAGO.e1) / 2),
      { ancho: x1 - x0, largo: LAGO.e1 - e0, color: '#5b9cc0', corriente: 0, nadable: false, congelada: true, escarcha: 0.45 }, LAGO.y + 0.02);
    ids.lagoHelado = [capaHielo(LAGO.x0 - 4, ag.x0 - 0.6, 2).id, capaHielo(ag.x1 + 0.6, LAGO.x1 + 4, 2).id, capaHielo(ag.x0 - 0.6, ag.x1 + 0.6, ag.atras + 3).id];
    ids.placas = [];
    [-95.2, -89.8, -84.4, -79].forEach((x, k) => {
      ids.placas.push(plataforma(x, 4.3, 3.2, 'color', { grosor: 0.6, fondo: 3, color: '#dcedf7', borde: '#f4fbff', material: 'hielo', cae: 0.8, vuelve: 4, hielo: true }).id);
      moneda(x, 5.8);
      void k;
    });
    ids.gema2 = poner('gema', -87.1, 0, { orden: 2, color: '#7fc8f0', tam: 1 }, 10.6).id;
    pinchos(-69, 0);
    ids.cascadaHelada = poner('cascada', -104, -62, { ancho: 9, alto: 28, salto: 2, estiloAgua: 'hielo', bruma: 0.2, poza: false, rocas: true, cantidadRocas: 12, semilla: 7 }, LAGO.y).id;

    // D · Fuentes termales: poza templada (se nada), una cascada termal y un géiser que lanza a la repisa de la gema 1
    poner('checkpoint', -59, -2.7, { orden: 1, color: '#8fd8ff', estilo: 'faro' });
    poner('cartel', -50, -2.6, { texto: 'Fuentes termales: el agua está templada', color: '#6b4a2b' });
    const pz = C('poza');
    ids.poza = aguaCuenca(pz, { color: '#4fb8b0', corriente: 0.2 }).id;
    ids.cascadaTermal = poner('cascada', -39, -14, { ancho: 5, alto: 9, salto: 1.6, estiloAgua: 'termal', bruma: 1, poza: true, rocas: true, cantidadRocas: 10, semilla: 5 }, pz.agua).id;
    arcoMonedas(-45, -33, 6.5, 2.2, 5);
    for (const [x, z, fase] of [[-43, -8, 0.3], [-35, -10, 0.7]]) poner('geiser', x, z, { radio: 0.9, impulso: 5, periodo: 3.5, activo: 1.2, fase, agua: true });
    poner('cartel', -26, -2.6, { texto: 'Súbete al géiser', color: '#6b4a2b' });
    ids.geiser = poner('geiser', -20, 0, { radio: 1.2, impulso: 15, periodo: 4.5, activo: 1.8, fase: 0, agua: true }).id;
    for (const y of [11, 14.5, 18]) moneda(-20, y);
    ids.repisaGeiser = plataforma(-16.4, 20, 5, 'piedra', { piedra: 'gris' }).id; // se atraviesa desde abajo
    ids.gema1 = poner('gema', -16.4, 0, { orden: 1, color: '#ffb03a', tam: 1 }, 21.8).id;
    lineaMonedas(-10, -3, 4, 1.5);

    // E · Paso de la ventisca: el viento frena y empuja hacia atrás; dos grietas y péndulos de troncos helados.
    // El paso: un bloque de hielo (escalón) y el pilar. Gema 3: salta desde lo alto del pilar y el viento te lleva hasta ella.
    poner('cartel', 4, -2.6, { texto: '¡Ventisca! Corre para saltar', color: '#6b4a2b' });
    ids.ventisca = poner('viento', 39, 0, { ancho: 60, largo: 10, radio: 0, alto: 20, direccion: [-1, 0, 0], fuerza: 14 }, 8).id;
    lineaMonedas(9, 16, 3, 1.5);
    arcoMonedas(18, 26, 10.5, 2.8, 4);
    for (const [x, fase] of [[31, 0], [38, 0.5]]) {
      const pivY = carril(x) + 7.2;
      poner('peligro', x, 0, { clase: 'pendulo', aspecto: 'tronco_helado', pivote: { x, y: pivY, z: 0 }, largo: 6.2, amplitud: 1.05, periodo: 3.2, fase, plano: [0, 0, -1], radio: 0.6, poste: 6 });
      moneda(x, carril(x) + 1.4);
    }
    ids.bloque = hielo(43.6, 9, 4, 3).id;
    ids.pilar = poner('cilindro', 48.2, 0, { radio: 1.7, alto: 6.5, color: '#cfe8f6', material: 'hielo' }).id;
    ids.gema3 = poner('gema', 47.2, 0, { orden: 3, color: '#b07dff', tam: 1 }, 21.4).id;
    arcoMonedas(59, 67, 10.5, 2.8, 4);

    // F · Glaciar: puente de cuerda sobre la grieta
    poner('checkpoint', 74, -2.7, { orden: 2, color: '#8fd8ff', estilo: 'faro' });
    ids.puente = poner('puente_colgante', 101, 0, { estilo: 'cuerda', largo: 28, ancho: 2.6, flecha: 1.8, antorchas: false, semilla: 6 }, 12, { rotY: 90 }).id;
    for (let k = 0; k < 6; k++) { const u = (k + 1) / 7; moneda(87 + 28 * u, 12 - 4 * 1.8 * u * (1 - u) + 1.6); }
    enemigo('lobo', 117, 127, carril(122), 0.2);

    // G · Rampa de hielo (con carrerilla; bajan bolas de nieve) y la cumbre del monasterio con el sol ya fuera
    poner('checkpoint', 130, -2.7, { orden: 3, color: '#8fd8ff', estilo: 'faro' });
    poner('cartel', 135, -2.6, { texto: 'Rampa helada: coge carrerilla', color: '#6b4a2b' });
    ids.bolas2 = bolas(160, 136, 6, [0.15], 0.75);
    lineaMonedas(143, 155, 4, 1.6);
    enemigo('oso', 165, 178, 22.5, 0.5);
    // la dragona de hielo guarda la puerta (js/juego25d/jefe.mjs): arena llana entre el último faro y el monasterio
    poner('checkpoint', 181, -2.7, { orden: 4, color: '#8fd8ff', estilo: 'faro' });
    lineaMonedas(200, 210, 4, 1.5);
    for (const x of [184, 204, 232]) antorcha(x, -3.4, 'brasero', { tam: 1.1, intensidad: 7, alcance: 22 });
    poner('adorno', 176, -8, { tipo: 'banderines', largo: 12, semilla: 3 });
    poner('adorno', 210, -8, { tipo: 'banderines', largo: 10, semilla: 8 });
    poner('monolito', 200, -8, { estilo: 'obelisco_runico', tam: 1.1, colorRunas: '#9fd8ff', musgo: 0.1, luz: true, semilla: 2 });
    ids.puerta = poner('puerta_monumental', 218, -9.5, { estilo: 'fortaleza', ancho: 7, alto: 8.5, grosor: 2.2, modoApertura: 'manual', abierta: false,
      velocidad: 0.7, runasBrillo: 1.2, antorchas: true, sonido: true, semilla: 4, meta: true }, null, { nombre: 'Puerta del Monasterio' }).id;

    decorar(E, esc, poner);

    Object.assign(esc.ambiente, { hora: HORAS[0][1], acimutSol: 170, luna: 1.8, niebla: 0.28, nubes: 0.3, cielo: 'dinamico',
      clima: 'nieve', climaIntensidad: CLIMA[0][1], viento: CLIMA[0][2] });

    esc.juego = {
      tipo: 'plataformas_25d', nivel: 4, version: 1,
      carril: Object.assign({}, CARRIL), limites: Object.assign({}, LIMITES), agua: AGUA,
      horas: HORAS.map(h => h.slice()),
      clima: { tipo: 'nieve', tramos: CLIMA.map(c => c.slice()) },
      jefe: { x0: 185, x1: 215.5, y: 22.5, xEspera: 208, titulo: 'Dragona de hielo', nombre: '¡La dragona guarda la puerta!', tinte: '#5aa9e6' },
      saltos: [
        { desde: { x: -99.4, y: 4 }, hasta: ids.placas[0] },
        { desde: { x: -93.8, y: 4.3 }, hasta: ids.placas[1] },
        { desde: { x: -88.4, y: 4.3 }, hasta: ids.placas[2] },
        { desde: { x: -83, y: 4.3 }, hasta: ids.placas[3] },
        { desde: { x: -77.6, y: 4.3 }, hasta: 'suelo', x0: -75, x1: -71, y: 4 },
        // la ventisca: del suelo al bloque de hielo y del bloque al pilar (el paso obligado, contra el viento)
        { desde: { x: 39.6, y: 9 }, hasta: ids.bloque },
        { desde: { x: 44.8, y: 12 }, hasta: ids.pilar }
      ],
      ids
    };
    return esc;
  }

  function decorar(E, esc, poner) {
    poner('casa_pueblo', -224, -18, { modelo: 'madera_cabana', semilla: 3 }, null, { rotY: 10 });
    poner('casa_pueblo', 232, -20, { modelo: 'piedra_torre', plantas: 3, semilla: 5 });
    poner('casa_pueblo', 196, -22, { modelo: 'piedra_enana', semilla: 7 }, null, { rotY: -8 });
    const arboles = [[-236, -11, 'abeto'], [-206, -12, 'pinsapo'], [-188, -12, 'abeto'], [-172, -11, 'pinsapo'], [-140, -12, 'abeto'],
      [-56, -12, 'pinsapo'], [-6, -11, 'abeto'], [78, -12, 'pinsapo'], [124, -12, 'abeto'], [166, -11, 'pinsapo']];
    arboles.forEach(([x, z, especie], k) => poner('arbol', x, z, { especie, alto: 0, semilla: 41 + k * 7, variacion: 0.8 }, null, { rotY: (k * 53) % 360 }));
    const bosques = [[-215, -45, 'pinsapo'], [-170, -50, 'abeto'], [-30, -40, 'pinsapo'], [40, -55, 'abeto'], [140, -40, 'pinsapo'], [180, -45, 'abeto']];
    bosques.forEach(([x, z, especie], k) => poner('bosque', x, z, { radio: 22, especie, densidad: 4, sotobosque: 'nada', variacion: 0.8, semilla: 23 + k * 11 }));
    poner('riscos', 40, -48, { radio: 18, cantidad: 10, altoMin: 6, altoMax: 18, piedra: 'nevada', pendiente: true, semilla: 6 });
    poner('riscos', 100, -52, { radio: 16, cantidad: 9, altoMin: 8, altoMax: 20, piedra: 'nevada', pendiente: true, semilla: 8 });
    poner('rocas', -60, -16, { radio: 9, cantidad: 9, tamMin: 0.6, tamMax: 2, piedra: 'granito', semilla: 5 });
    poner('rocas', 10, -18, { radio: 10, cantidad: 10, tamMin: 0.6, tamMax: 2.4, piedra: 'nevada', semilla: 7 });
    poner('rocas', 150, -18, { radio: 9, cantidad: 8, tamMin: 0.6, tamMax: 2.2, piedra: 'nevada', semilla: 9 });
    poner('cristal_magico', -118, -20, { color: 'mithril', tam: 1.3, cantidad: 7, brillo: 1.3, luz: true, alcance: 16, semilla: 3 }, LAGO.y); // asoman del hielo
    poner('cristal_magico', -70, -24, { color: 'mithril', tam: 1.1, cantidad: 6, brillo: 1.2, luz: true, alcance: 14, semilla: 4 }, LAGO.y);
    poner('fauna', -100, -40, { especie: 'pajaros', cantidad: 8, radio: 30, altura: 26, semilla: 2 });
    poner('fauna', 205, -30, { especie: 'pajaros', cantidad: 12, radio: 36, altura: 30, semilla: 6 });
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
    if (!E || registrado || (E.PLANTILLAS && E.PLANTILLAS.plataformas_25d_cumbres)) { registrado = true; return; }
    registrado = true;
    E.registrarPlantilla({
      id: 'plataformas_25d_cumbres', nombre: 'Plataformas 2.5D · Cumbres Heladas', icono: '🏔', bioma: 'nevado', disenado: true,
      fijo: { tam: TAM, res: RES },
      desc: 'Nivel 4 del juego juego-25d.html: de la noche al amanecer en la nieve. Refugio, avalancha de bolas de nieve, tobogán de hielo, lago helado con placas que se hunden, fuentes termales con géiser, paso con ventisca, puente de cuerda sobre un glaciar, rampa helada y la puerta de un monasterio en la cumbre.',
      aplicar(esc) { return aplicarNivel(E, esc); }
    });
  }

  return { registrar, aplicarNivel, alturaDiseno, carril, suelo, horaEn, CUENCAS, HIELOS, MONTES, PICOS, HORAS, CLIMA, TAM, RES, CARRIL, AGUA, FOSO, LIMITES };
});
