/*
 * plataformas-25d-rio.js — Nivel 2 del juego 2.5D: «Río de las Cascadas».
 *
 * Como el nivel 1 (js/plataformas-25d.js), es un escenario normal del motor jugado en el carril z = 0, pero con agua:
 * pozas y un lago donde el robot nada (con peces), una garganta que se cruza por un puente colgante con una cascada al
 * fondo, una cueva-túnel que atraviesa la montaña (vista en corte, con un abismo y su puente dentro), una gran cascada
 * con un géiser bajo el agua, un río con un puente de madera y una última cascada junto a la meta.
 *
 * - registrar(E): añade la plantilla 'plataformas_25d_rio' (window.Escenario o require('./escenario-core.js')).
 * - aplicarNivel(E, esc): construye el nivel sobre un escenario vacío.
 * Necesita js/plataformas-25d.js (window.Plataformas25D o require). Funciona en el navegador y en Node.
 */
(function (raiz, fabrica) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./plataformas-25d.js'));
  else {
    raiz.Plataformas25DRio = fabrica(raiz.Plataformas25D);
    if (raiz.Escenario) raiz.Plataformas25DRio.registrar(raiz.Escenario);
  }
})(typeof window !== 'undefined' ? window : globalThis, function (P) {
  'use strict';
  const { clamp, suave, crearPerfil } = P;

  const TAM = 640, RES = 513;
  const CARRIL = { z: 0, medio: 4 };
  const AGUA = -6;                       // río del fondo de las gargantas (caer ahí = perder una vida)
  const FOSO = -18;
  const LIMITES = { x0: -240, x1: 236 };

  // Cueva: boca en x = -56 mirando hacia la izquierda; el túnel va hacia +x (rotY -90) y sale hacia x ≈ +9
  const CUEVA = {
    x: -56 + 0.55, suelo: 10,
    props: {
      ancho: 7.5, alto: 6.5, tunel: true, numBovedas: 3, perfilBoveda: 'organica', suelo: 'natural',
      bovedas: [
        { nombre: 'Gruta de entrada', ancho: 10, alto: 8.5, largo: 12, giro: 0, suelo: 'natural' },
        { nombre: 'Sima del puente', ancho: 13, alto: 11, largo: 22, giro: 0, suelo: 'abismo_colgante' },
        { nombre: 'Salón de los cristales', ancho: 11, alto: 9.5, largo: 16, giro: 0, suelo: 'natural' }
      ],
      columnas: 'ninguna', detallesPared: 'raices_cristales', estalactitas: true, gotas: true, intensidadGotas: 0.6,
      hierbas: true, densidadHierbas: 0.6, puentesAbismo: true, iluminacion: 'antorchas', intensidadAntorchas: 1.25,
      alcanceAntorchas: 1.2, densidadAntorchas: 1.2, luzPuerta: 1.4, luzAmbienteCueva: 0.14, semilla: 3
    }
  };

  // Suelo (orillas) sin las cuencas: [x, altura, modo]
  const SUELO = [
    [-330, 4], [-66, 4, 'l'], [-58, 10, 'l'],          // pueblo del río … rampa a la cueva
    [24, 10, 'l'], [56, 5, 'l'], [330, 5, 'l']          // repisa de salida · (gran poza) · orilla y recta final
  ];
  const suelo = crearPerfil(SUELO);
  // Cuencas excavadas en el carril: fondo, ancho de la pared (borde), cuánto entran hacia el fondo (atras) y su agua
  const CUENCAS = [
    { id: 'poza1', x0: -204, x1: -178, fondo: -0.5, borde: 2.2, atras: 10, agua: 3.0 },
    { id: 'garganta', x0: -156, x1: -132, fondo: FOSO, borde: 0.8, atras: 40, agua: null },
    { id: 'lago', x0: -108, x1: -70, fondo: -3, borde: 3, atras: 14, agua: 2.2 },
    { id: 'poza2', x0: 24, x1: 56, fondo: -2, borde: 1, atras: 12, agua: 4.0 },
    { id: 'canal', x0: 82, x1: 98, fondo: -2, borde: 1, atras: 30, agua: 3.2 }
  ];
  // Charcas detrás del carril (decorado): x, distancia detrás del carril (e) y fondo
  const ENSENADAS = [
    { x0: -236, x1: -206, e0: 6, e1: 16, fondo: 1.5, agua: 3 },
    { x0: 200, x1: 236, e0: 4, e1: 20, fondo: 2, agua: 4 }
  ];
  // Montañas y paredes detrás del carril: de x0 a x1, a partir de e0 metros detrás del carril, hasta 'alto'
  const MONTES = [
    { x0: -162, x1: -126, alto: 30, e0: 40 },   // pared del fondo de la garganta (cascada)
    { x0: -106, x1: -72, alto: 24, e0: 15 },    // acantilado del lago (cascada)
    { x0: -60, x1: 14, alto: 44, e0: 2.5 },     // la montaña de la cueva
    { x0: 22, x1: 60, alto: 42, e0: 14 },       // la Gran Cascada
    { x0: 80, x1: 100, alto: 16, e0: 30 },      // nacimiento del río del puente
    { x0: 198, x1: 238, alto: 28, e0: 20 }      // cascada de la meta
  ];

  const ventana = (x, a, b, w) => suave(1 - Math.max(a - x, x - b, 0) / w);

  // Altura del carril (con las cuencas y el abismo de la cueva)
  function crearCarril(abismos) {
    const cuencas = CUENCAS.concat(abismos.map((a, k) => ({ id: 'abismo' + k, x0: a.x0, x1: a.x1, fondo: FOSO, borde: 0.4, atras: 0, agua: null })));
    const carril = x => {
      const G = suelo(x);
      for (const c of cuencas) {
        if (x <= c.x0 || x >= c.x1) continue;
        const d = Math.min(x - c.x0, c.x1 - x);
        return G + (c.fondo - G) * suave(d / c.borde);
      }
      return G;
    };
    return { carril, cuencas };
  }

  function alturaDiseno(x, z, N, carril, cuencas) {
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
    let h = L + (B - L) * suave(e / 3); // detrás del carril, en 3 m se pasa del carril al terreno de fondo
    for (const c of cuencas) { // las cuencas entran hacia el fondo (ríos, lagos y gargantas)
      if (!c.atras || x <= c.x0 || x >= c.x1) continue;
      h = Math.min(h, L + (B - L) * suave((e - c.atras) / 8));
    }
    for (const en of ENSENADAS) {
      const fx = suave(Math.min(x - en.x0, en.x1 - x) / 3), fe = suave(Math.min(e - en.e0, en.e1 - e) / 3);
      if (fx <= 0 || fe <= 0) continue;
      h = Math.min(h, en.fondo + (h - en.fondo) * (1 - fx * fe));
    }
    return h;
  }

  function aplicarNivel(E, esc) {
    const t = esc.terreno, r = t.res, paso = t.tam / (r - 1), m = t.tam / 2;
    const N = E.crearRuido((t.gen && t.gen.semilla ? t.gen.semilla : 1) * 7919 + 29);
    t.gen = Object.assign({}, t.gen, { tipo: 'plano', altura: 0 });
    // el motor adorna los riscos con bloques de roca: ninguno sobre el carril ni entre el carril y la cámara
    t.sinBloques = [[-TAM / 2, TAM / 2, -(CARRIL.medio + 8), 40]];
    t.bordes = 'infinito';
    t.agua = { activa: true, nivel: AGUA, color: null };
    t.hierbaAuto = 0.6;
    t.praderaAuto = { hierba: true, flores: true, hierbaAlta: true, juncos: true, trigo: false, bambu: false };

    const poner = (tipo, x, z, props, yAbs, extra) => {
      const el = E.crearElemento(esc, tipo, x, z, props || {});
      if (yAbs != null) el.y = yAbs - E.alturaEn(esc, x, z || 0);
      if (extra) Object.assign(el, extra);
      return el;
    };

    // La cueva primero: su espina dice dónde están la salida y el abismo (que se excava en el carril)
    const cueva = poner('cueva', CUEVA.x, 0, JSON.parse(JSON.stringify(CUEVA.props)), null, { rotY: -90, nombre: 'Cueva del Eco' });
    const cv = P.cuevaEnCarril(cueva, E, CUEVA.suelo, 0);
    const { carril, cuencas } = crearCarril(cv ? cv.abismos : []);
    for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) {
      const x = -m + i * paso, z = -m + j * paso;
      t.alturas[j * r + i] = alturaDiseno(x, z, N, carril, cuencas);
    }
    if (E.olvidarRango) E.olvidarRango(esc);
    const j0 = Math.round((CARRIL.z + m) / paso);
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = 1; i < r - 1; i++) {
      const h = t.alturas[j * r + i], dh = Math.abs(t.alturas[j * r + i + 1] - t.alturas[j * r + i - 1]) / (2 * paso);
      if (h > 3.5 && dh < 0.7) t.materiales[j * r + i] = 3; // senda de tierra
    }
    // Fondo de arena bajo el agua de las pozas y charcas (sin hierba sumergida)
    const fondos = CUENCAS.filter(c => c.agua != null).map(c => ({ x0: c.x0, x1: c.x1, z0: -(CARRIL.medio + c.atras + 8), z1: CARRIL.medio + 0.5, agua: c.agua }))
      .concat(ENSENADAS.map(en => ({ x0: en.x0, x1: en.x1, z0: -(CARRIL.medio + en.e1), z1: -(CARRIL.medio + en.e0), agua: en.agua })));
    for (const f of fondos) {
      const i0 = Math.max(0, Math.floor((f.x0 + m) / paso)), i1 = Math.min(r - 1, Math.ceil((f.x1 + m) / paso));
      const k0 = Math.max(0, Math.floor((f.z0 + m) / paso)), k1 = Math.min(r - 1, Math.ceil((f.z1 + m) / paso));
      for (let j = k0; j <= k1; j++) for (let i = i0; i <= i1; i++) if (t.alturas[j * r + i] < f.agua - 0.15) t.materiales[j * r + i] = 5;
    }
    // y roca en la caída de delante de las pozas (se ve de frente, bajo la cara del agua)
    for (const c of CUENCAS) {
      if (c.agua == null) continue;
      const i0 = Math.max(0, Math.floor((c.x0 + m) / paso)), i1 = Math.min(r - 1, Math.ceil((c.x1 + m) / paso));
      const k0 = Math.max(0, Math.floor((CARRIL.medio + 0.6 + m) / paso)), k1 = Math.min(r - 1, Math.ceil((CARRIL.medio + 12 + m) / paso));
      for (let j = k0; j <= k1; j++) for (let i = i0; i <= i1; i++) if (t.alturas[j * r + i] < c.agua) t.materiales[j * r + i] = 4;
    }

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
    const patrulla = (xa, xb, y, fase, aspecto, extra) => {
      const amp = (xb - xa) / 2, vel = (extra && extra.vel) || 2.2, pez = aspecto === 'pez';
      return poner('peligro', (xa + xb) / 2, 0, Object.assign({
        clase: 'patrulla', aspecto: aspecto || 'escarabajo', radio: pez ? 0.7 : 0.75, alto: pez ? 0.8 : 0.95, vel, suelo: y, fase: fase || 0,
        a: { x: xa, y, z: 0 }, b: { x: xb, y, z: 0 },
        movimiento: { tipo: 'vaiven', eje: [1, 0, 0], amplitud: amp, periodo: 2 * Math.PI * amp / vel, fase: fase || 0 }
      }, extra || {}), pez ? y : null);
    };
    const enemigo = (criatura, xa, xb, y, fase, extra) => poner('peligro', (xa + xb) / 2, 0, P.propsEnemigo(criatura, xa, xb, y, fase, extra));
    // Lámina de agua de una cuenca: de x0 a x1 y desde detrás (atras) hasta el corte de delante (z = 4,5)
    const agua = (c, extra) => {
      const zDetras = -(CARRIL.medio + c.atras + 4), zDelante = 4.5;
      return poner('agua', (c.x0 + c.x1) / 2, (zDetras + zDelante) / 2, Object.assign({ ancho: c.x1 - c.x0 + 1.5, largo: zDelante - zDetras, color: '#2f7f8f', corriente: 0 }, extra || {}), c.agua);
    };
    const cascada = (x, z, base, props) => poner('cascada', x, z, Object.assign({ estiloAgua: 'cristalina', bruma: 0.9, poza: true, rocas: true, semilla: Math.round(Math.abs(x)) }, props), base);
    const C = id => CUENCAS.find(c => c.id === id);

    // A · Pueblo del río: salida, noria y charca
    poner('inicio', -230, 0, { color: '#2ecc71' }, null, { rotY: 90 });
    poner('cartel', -222, -2.6, { texto: '¡Al río! →', color: '#8b5a2b' });
    lineaMonedas(-218, -208, 5, 1.6);
    poner('agua', -221, -15, { ancho: 32, largo: 14, color: '#2f7f8f', corriente: 0.4, nadable: false }, ENSENADAS[0].agua);
    poner('molino', -213, -11.5, { estilo: 'noria', alto: 9, radioAspas: 3.4, velocidad: 0.7 }, null, { rotY: 90 });

    // B · Poza 1: aprender a nadar
    poner('cartel', -208, -2.6, { texto: 'Nada: Espacio bracea · ↓ bucea', color: '#8b5a2b' });
    ids.poza1 = agua(C('poza1')).id;
    for (const [x, y] of [[-198, 0.9], [-195, 0.5], [-192, 0.4], [-189, 0.5], [-186, 0.9]]) moneda(x, y);
    arcoMonedas(-200, -182, 4.2, 2.4, 5);

    // C · Pradera
    enemigo('jabali', -174, -162, 4, 0.2);
    lineaMonedas(-174, -162, 4, 1.5);

    // D · Garganta con puente colgante y una cascada al fondo
    ids.puente1 = poner('puente_colgante', -144, 0, { estilo: 'cuerda', largo: 27, ancho: 3.4, flecha: 1.5, antorchas: true, balanceo: false, semilla: 5 }, 4, { rotY: 90 }).id;
    for (let k = 0; k < 7; k++) { const u = (k + 1) / 8, x = -157.5 + 27 * u; moneda(x, 4 - 4 * 1.5 * u * (1 - u) + 1.4); }
    poner('agua', -144, -15, { ancho: 26, largo: 58, color: '#3a8c9a', corriente: 1.4, nadable: false }, AGUA + 0.1);
    ids.cascada1 = cascada(-144, -37, AGUA, { alto: 29, ancho: 9, salto: 3.2, cantidadRocas: 18 }).id;

    // E · Pradera, bloques y primer punto de control
    poner('checkpoint', -121, -2.7, { orden: 1, color: '#5fe0c0', estilo: 'faro' });
    caja(-116, 8, 2, 2, { textura: 'madera/t05' });
    caja(-114, 8, 2, 2, { textura: 'madera/t02', color: '#ffd56b', sorpresa: 6 });
    caja(-112, 8, 2, 2, { textura: 'madera/t05' });

    // F · Lago con troncos flotantes, peces y la gema 1 en el fondo; una cascada lo alimenta
    poner('cartel', -110, -2.6, { texto: 'Cuidado con los peces', color: '#8b5a2b' });
    ids.lago = agua(C('lago')).id;
    const tronco = (x, mov) => plataforma(x, 2.65, 3.4, 'madera', { fondo: 2.2, movimiento: mov }).id;
    ids.tronco1 = tronco(-101, { tipo: 'vaiven', eje: [0, 1, 0], amplitud: 0.2, periodo: 2.6, fase: 0 });
    ids.tronco2 = tronco(-94, { tipo: 'vaiven', eje: [1, 0, 0], amplitud: 2.5, periodo: 5, fase: 0 });
    ids.tronco3 = tronco(-87, { tipo: 'vaiven', eje: [0, 1, 0], amplitud: 0.2, periodo: 2.9, fase: 0.3 });
    ids.tronco4 = tronco(-80, { tipo: 'vaiven', eje: [1, 0, 0], amplitud: 2, periodo: 4.4, fase: 0.5 });
    ids.tronco5 = tronco(-75, { tipo: 'vaiven', eje: [0, 1, 0], amplitud: 0.2, periodo: 2.4, fase: 0.6 });
    for (const x of [-101, -94, -87, -80, -75]) moneda(x, 4.6);
    patrulla(-104, -92, -1.4, 0, 'pez', { vel: 2.6 });
    patrulla(-86, -74, 0.1, 0.4, 'pez', { vel: 2.4 });
    for (const [x, y] of [[-91, -0.8], [-88, -1.4], [-85, -1.9]]) moneda(x, y);
    poner('gema', -81.5, 0, { orden: 1, color: '#3fb6c8', tam: 1 }, -1.7);
    ids.cascada2 = cascada(-89, -14, 2.2, { alto: 18, ancho: 7, salto: 2.5 }).id;

    // G · Rampa hasta la cueva
    lineaMonedas(-66, -59, 4, 1.5);
    poner('cartel', -63, -2.6, { texto: 'Cueva del Eco', color: '#8b5a2b' });

    // H · Cueva: túnel con antorchas, cristales, murciélagos, escarabajos, pinchos y un abismo con puente colgante
    ids.cueva = cueva.id;
    if (cv) {
      const esp = E.calcularEspinaCueva(cueva, { conEscala: true }), boca = cv.x0;
      const tramo = k => { const b = esp.camaras[k]; return [boca + b.distInicio, boca + b.distFin]; };
      const [v1a, v1b] = tramo(0), [v3a, v3b] = tramo(2);
      enemigo('bestia', v1a + 2, v1b - 2, CUEVA.suelo, 0.1, { conducta: 'patrulla' });
      lineaMonedas(v1a + 1, v1b - 1, 4, 1.5);
      for (const pb of cv.puentes) for (let k = 1; k <= 5; k++) { const u = k / 6, x = pb.xa + (pb.xb - pb.xa) * u; moneda(x, CUEVA.suelo - 4 * pb.flecha * u * (1 - u) + 1.5); }
      poner('peligro', (v3a + v3b) / 2 - 3, 0, { clase: 'pinchos', aspecto: 'obsidiana', ancho: 2.4, fondo: 3, alto: 0.7, suelo: CUEVA.suelo, ciclo: { periodo: 2.4, fuera: 0.45, fase: 0 } });
      caja(v3b - 5, CUEVA.suelo, 2.2, 2.4, { textura: 'piedra/t02' });
      ids.repisaCueva = plataforma(v3b - 8.5, CUEVA.suelo + 5, 3.4, 'piedra').id;
      poner('gema', v3b - 8.5, 0, { orden: 2, color: '#e0559b', tam: 1 }, CUEVA.suelo + 6.4);
      const cristales = [[v1a + 4, 'mithril'], [(v1b + v3a) / 2, 'amatista'], [v3a + 3, 'esmeralda'], [v3b - 2, 'mithril']];
      cristales.forEach(([x, color], k) => poner('cristal_magico', x, -4.3, { color, tam: 1.1, cantidad: 7, brillo: 1.6, luz: true, alcance: 16, semilla: 7 + k }, CUEVA.suelo));
      poner('fauna', (v1b + v3a) / 2, -1.5, { especie: 'murcielagos', cantidad: 10, radio: 7, altura: 7, semilla: 3 });
      ids.salidaCueva = cv.x1;
    }

    // I · Salida de la cueva y punto de control
    const xSalida = cv ? cv.x1 : 9;
    poner('checkpoint', Math.min(20, xSalida + 6), -2.7, { orden: 2, color: '#5fe0c0', estilo: 'faro' });
    poner('cartel', 22, -2.6, { texto: 'La Gran Cascada', color: '#8b5a2b' });

    // J · Gran poza bajo la Gran Cascada: nenúfares de piedra, un géiser en el fondo (gema 3) y un pez
    ids.poza2 = agua(C('poza2')).id;
    ids.nenufar1 = plataforma(30, 6.5, 3.2, 'islote').id;
    ids.nenufar2 = plataforma(37, 6.2, 3.2, 'madera', { movimiento: { tipo: 'vaiven', eje: [0, 1, 0], amplitud: 0.8, periodo: 3.4, fase: 0 } }).id;
    ids.nenufar3 = plataforma(44, 6.5, 3.2, 'islote').id;
    ids.nenufar4 = plataforma(50.5, 6, 3.2, 'islote').id;
    for (const x of [30, 37, 44, 50.5]) moneda(x, 8.2);
    poner('geiser', 40.5, 0, { radio: 1.2, impulso: 15, periodo: 3.5, activo: 1.4, fase: 0, agua: true });
    for (const y of [6.5, 9, 11.5]) moneda(40.5, y);
    poner('gema', 40.5, 0, { orden: 3, color: '#9b59ff', tam: 1 }, 13.6);
    patrulla(27, 35, 0.6, 0.2, 'pez', { vel: 2.2 });
    ids.cascada3 = cascada(40, -13, 4, { alto: 34, ancho: 12, salto: 4, bruma: 1, cantidadRocas: 22 }).id;

    // K · Orilla
    enemigo('bestia', 60, 73, 5, 0.5);
    arcoMonedas(60, 72, 7, 2.5, 5);

    // L · Río con puente de madera (y un pez); su cascada nace al fondo
    ids.canal = agua(C('canal'), { corriente: 0.6 }).id;
    ids.puente2 = poner('puente', 90, 0, { modelo: 'madera', largo: 18, ancho: 3.6 }, 5 - 1.18).id;
    for (let k = 0; k < 5; k++) { const u = (k + 1) / 6; moneda(81 + 18 * u, 5 + 0.82 * Math.sin(Math.PI * u) + 1.5); }
    patrulla(84, 96, 0.3, 0.1, 'pez', { vel: 2 });
    ids.cascada4 = cascada(90, -30, 3.2, { alto: 11, ancho: 6, salto: 2 }).id;

    // M · Recta final: bloques, seta, géiseres, punto de control y la cascada de la meta
    caja(112, 9, 2, 2, { textura: 'madera/t05' });
    caja(114, 9, 2, 2, { textura: 'madera/t02', color: '#ffd56b', sorpresa: 5 });
    caja(116, 9, 2, 2, { textura: 'madera/t05' });
    caja(118, 9, 2, 2, { textura: 'madera/t02', color: '#ffd56b', sorpresa: 3 });
    enemigo('jabali', 121, 134, 5, 0.3);
    poner('trampolin', 138, 0, { radio: 1.3, alto: 0.6, impulso: 9, forma: 'seta' });
    for (const y of [10, 12, 14]) moneda(138, y);
    poner('checkpoint', 150, -2.7, { orden: 3, color: '#5fe0c0', estilo: 'faro' });
    poner('geiser', 160, 0, { radio: 1.2, impulso: 8, periodo: 3, activo: 1.2, fase: 0, agua: true });
    poner('geiser', 168, 0, { radio: 1.2, impulso: 8, periodo: 3, activo: 1.2, fase: 0.5, agua: true });
    arcoMonedas(158, 170, 8, 4, 6);
    enemigo('bestia', 174, 188, 5, 0.6); enemigo('jabali', 194, 208, 5, 0.2);
    lineaMonedas(190, 212, 6, 1.5);
    poner('agua', 218, -16, { ancho: 38, largo: 18, color: '#2f7f8f', corriente: 0.3, nadable: false }, ENSENADAS[1].agua);
    ids.cascada5 = cascada(218, -21, ENSENADAS[1].agua, { alto: 20, ancho: 8, salto: 2.6 }).id;
    ids.portal = poner('portal_magico', 226, -4.2, { estilo: 'feerico', color: '#5fe0c0', ancho: 4.4, alto: 6.4, canal: 'meta', luz: true, semilla: 5, meta: true }, null, { nombre: 'Portal de la Cascada' }).id;

    decorar(E, esc, poner);

    Object.assign(esc.ambiente, { hora: 11, acimutSol: 200, niebla: 0.25, nubes: 0.4, cielo: 'dinamico', clima: 'despejado', viento: 0.25 });

    esc.juego = {
      tipo: 'plataformas_25d', nivel: 2, version: 1,
      carril: Object.assign({}, CARRIL), limites: Object.assign({}, LIMITES), agua: AGUA,
      // Saltos sobre el vacío que no son de plataformas móviles (el test los hace con la física del juego)
      saltos: [
        { desde: { x: 23.5, y: 10 }, hasta: ids.nenufar1 },
        { desde: { x: 45.6, y: 6.5 }, hasta: ids.nenufar4 },
        { desde: { x: 52.1, y: 6 }, hasta: 'suelo', x0: 56.5, x1: 60, y: 5 }
      ],
      // Pozas: se sale del agua de un salto por la orilla de la derecha
      salidasAgua: [
        { agua: ids.poza1, x: -180, hasta: -176 },
        { agua: ids.lago, x: -72, hasta: -68 },
        { agua: ids.poza2, x: 54, hasta: 58 },
        { agua: ids.canal, x: 96, hasta: 100 }
      ],
      ids
    };
    return esc;
  }

  function decorar(E, esc, poner) {
    const arboles = [[-238, -12, 'cerezo'], [-198, -22, 'abedul_real'], [-170, -13, 'roble_real'], [-116, -13, 'arce_rojo'], [-64, -13, 'abedul_real'],
      [64, -13, 'roble_real'], [74, -15, 'cerezo'], [106, -12, 'arce_rojo'], [128, -14, 'abedul_real'], [146, -13, 'roble_real'], [176, -14, 'cerezo'], [194, -12, 'arce_rojo']];
    arboles.forEach(([x, z, especie], k) => poner('arbol', x, z, { especie, alto: 0, semilla: 21 + k * 7, variacion: 0.8 }, null, { rotY: (k * 53) % 360 }));
    const bosques = [[-215, -45, 'pino_pinonero'], [-185, -62, 'pinsapo'], [-95, -60, 'pinsapo'], [-20, -80, 'pino_pinonero'], [75, -55, 'liquidambar'],
      [130, -45, 'liquidambar'], [165, -58, 'pinsapo']];
    bosques.forEach(([x, z, especie], k) => poner('bosque', x, z, { radio: 26, especie, densidad: 4, sotobosque: 'natural', variacion: 0.8, semilla: 9 + k * 11 }));
    poner('casa_pueblo', -232, -24, { modelo: 'cabana' });
    poner('casa_pueblo', -196, -30, { modelo: 'casa_rustica' });
    poner('rocas', -168, -20, { radio: 10, cantidad: 9, tamMin: 0.6, tamMax: 2.2, piedra: 'musgo', semilla: 4 });
    poner('rocas', 70, -24, { radio: 10, cantidad: 9, tamMin: 0.6, tamMax: 2.4, piedra: 'granito', semilla: 8 });
    poner('ruina', 140, -22, { estilo: 'arco_roto', ancho: 10, alto: 8, musgo: 0.9, hiedra: true, escombros: true });
    poner('fauna', -150, -40, { especie: 'pajaros', cantidad: 10, radio: 36, altura: 30 });
    poner('fauna', 40, -8, { especie: 'peces', cantidad: 8, radio: 6, altura: 0, semilla: 6 });
    poner('fauna', 160, -40, { especie: 'pajaros', cantidad: 8, radio: 30, altura: 26, semilla: 2 });
  }

  let registrado = false;
  function registrar(E) {
    if (!E || registrado || (E.PLANTILLAS && E.PLANTILLAS.plataformas_25d_rio)) { registrado = true; return; }
    registrado = true;
    E.registrarPlantilla({
      id: 'plataformas_25d_rio', nombre: 'Plataformas 2.5D · Río de las Cascadas', icono: '💦', bioma: 'templado', disenado: true,
      fijo: { tam: TAM, res: RES },
      desc: 'Nivel 2 del juego juego-25d.html: pozas y un lago donde se nada (con peces), garganta con puente colgante y cascada, cueva-túnel con abismo y puente, Gran Cascada con géiser bajo el agua, río con puente de madera y cascada en la meta.',
      aplicar(esc) { return aplicarNivel(E, esc); }
    });
  }

  return { registrar, aplicarNivel, alturaDiseno, suelo, CUENCAS, ENSENADAS, MONTES, CUEVA, TAM, RES, CARRIL, AGUA, FOSO, LIMITES };
});
