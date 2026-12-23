/*
 * plataformas-25d.js — Nivel de plataformas 2.5D hecho con el motor de Mundos.
 *
 * El nivel es un escenario normal (.escenario.json): terreno, agua, elementos y ambiente. Se juega en un «carril» a lo
 * largo del eje X (z = 0): la cámara mira de lado (desde +z) y el personaje solo se mueve en X e Y. Todo lo demás del
 * mundo 3D (colinas y montañas del fondo, árboles, pueblo, cielo, agua, luz) es decorado con profundidad real.
 *
 * - registrar(E): añade la plantilla 'plataformas_25d' al núcleo (window.Escenario o require('./escenario-core.js')).
 *   Así el nivel aparece en el editor y el visor como cualquier otra plantilla, y se puede editar y guardar.
 * - extraerMundo2D(esc, E): lee cualquier escenario y devuelve lo que pisa y toca el juego en el carril
 *   (suelo del terreno, plataformas, bloques, setas, monedas, gemas, peligros, géiseres, viento, controles, meta,
 *   agua donde se nada, lava, tableros de puentes colgantes y de piedra, el techo y los abismos de las cuevas,
 *   tirolinas, potenciadores y cofres).
 * - Otros niveles (js/plataformas-25d-rio.js, js/plataformas-25d-ocaso.js) usan las utilidades de aquí: crearPerfil,
 *   suave, clamp…
 *
 * Funciona en el navegador (window.Plataformas25D) y en Node (module.exports), sin Three.js.
 */
(function (raiz, fabrica) {
  'use strict';
  const mod = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  else {
    raiz.Plataformas25D = mod;
    if (raiz.Escenario) mod.registrar(raiz.Escenario);
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Medidas del nivel
  // ---------------------------------------------------------------------------
  const TAM = 640, RES = 513;                 // 1,25 m entre puntos del terreno; z = 0 cae justo en una fila de la rejilla
  const CARRIL = { z: 0, medio: 4 };          // franja jugable: z ∈ [-4, 4] tiene la altura del perfil
  const AGUA = -2.5;                          // nivel del lago (caer al agua = perder una vida)
  const FOSO = -16;                           // fondo de los fosos y del lago de delante
  const LIMITES = { x0: -288, x1: 282 };

  // Perfil lateral del suelo: [x, altura, modo del tramo que acaba aquí] ('s' curva suave, 'l' recta)
  const PERFIL = [
    [-330, 4], [-232, 4, 'l'],                                    // A · pueblo de salida
    [-218, 6.5, 's'], [-204, 4, 's'], [-190, 7, 's'], [-176, 4, 's'], // B · colinas
    [-133.75, 4, 'l'], [-131.25, 10, 'l'],                        // D · escalón cubierto por la escalera de bloques
    [-92, 10, 'l'],                                               // E · meseta
    [-46, 0.5, 's'], [-27.5, 0.5, 'l'],                           // F · gran bajada hasta la orilla del lago
    [23.75, 5, 'l'],                                              // (fondo del lago) G · orilla de llegada
    [78, 5, 'l'], [102, 10, 's'],                                 // H · llano · I1 · cuesta con rocas rodantes
    [150, 10, 'l'], [151.5, 24, 'l'],                             // I2 · llano de los péndulos · J pared de la mesa
    [165, 24, 'l'], [208, 16, 's'],                               // K · mesa y (fondo del) cañón
    [220, 16, 'l'], [250, 7, 's'], [330, 7, 'l']                  // L · recta final
  ];
  // Fosos: dentro, el suelo baja a FOSO (y queda bajo el agua)
  const FOSOS = [[-170, -158], [-27.5, 23], [165, 208]];

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  // Perfil lateral a partir de puntos [x, altura, modo]: 's' curva suave, 'l' recta (para otros niveles)
  function crearPerfil(puntos) {
    return function (x) {
      if (x <= puntos[0][0]) return puntos[0][1];
      for (let k = 1; k < puntos.length; k++) {
        const [x1, h1, modo] = puntos[k];
        if (x <= x1) {
          const [x0, h0] = puntos[k - 1];
          let t = (x - x0) / Math.max(1e-6, x1 - x0);
          if (modo === 's') t = (1 - Math.cos(Math.PI * t)) / 2;
          return h0 + (h1 - h0) * t;
        }
      }
      return puntos[puntos.length - 1][1];
    };
  }

  function perfilBase(x) {
    if (x <= PERFIL[0][0]) return PERFIL[0][1];
    for (let k = 1; k < PERFIL.length; k++) {
      const [x1, h1, modo] = PERFIL[k];
      if (x <= x1) {
        const [x0, h0] = PERFIL[k - 1];
        let t = (x - x0) / Math.max(1e-6, x1 - x0);
        if (modo === 's') t = (1 - Math.cos(Math.PI * t)) / 2;
        return h0 + (h1 - h0) * t;
      }
    }
    return PERFIL[PERFIL.length - 1][1];
  }
  const enFoso = x => FOSOS.some(([a, b]) => x > a && x < b);
  const perfil = x => enFoso(x) ? FOSO : perfilBase(x);

  // Enemigos con modelo animado (js/criaturas.js) y conducta propia (js/juego25d/enemigos.mjs). Medidas de cada uno.
  const ENEMIGOS = {
    jabali: { radio: 0.85, alto: 1.15, vel: 1.8, conducta: 'embiste', velCarga: 9.5 },
    lobo: { radio: 0.8, alto: 1.15, vel: 2, conducta: 'embiste', velCarga: 11 },
    bestia: { radio: 0.9, alto: 1.35, vel: 1.9, conducta: 'embiste', velCarga: 9 },
    oso: { radio: 1.05, alto: 1.7, vel: 1.7, conducta: 'embiste', velCarga: 8.5, vida: 2 },
    orco: { radio: 0.65, alto: 1.8, vel: 1.6, conducta: 'embiste', velCarga: 6.5, vida: 2 },
    dragon: { radio: 0.75, alto: 1.2, vel: 2.6, conducta: 'vuela', vuelo: 4.4 }
  };
  // Propiedades de un peligro 'patrulla' con criatura que ronda de xa a xb (el dibujo del editor usa `movimiento`)
  function propsEnemigo(criatura, xa, xb, y, fase, extra) {
    const m = ENEMIGOS[criatura] || ENEMIGOS.jabali, vel = (extra && extra.vel) || m.vel, amp = (xb - xa) / 2;
    return Object.assign({ clase: 'patrulla', aspecto: 'escarabajo', criatura, suelo: y, fase: fase || 0, a: { x: xa, y, z: 0 }, b: { x: xb, y, z: 0 },
      movimiento: { tipo: 'vaiven', eje: [1, 0, 0], amplitud: amp, periodo: 2 * Math.PI * amp / vel, fase: fase || 0 } }, m, extra || {});
  }

  // Altura del terreno en (x, z): carril con el perfil, delante un cantil que cae al lago y detrás colinas y montañas
  function alturaDiseno(x, z, N) {
    const W = CARRIL.medio, L = perfil(x);
    if (z >= -W && z <= W) return L;
    if (z > W) return L + (FOSO - L) * suave((z - W) / 7);
    const e = -z - W;
    const e0 = enFoso(x) ? 12 : 0;                              // los fosos entran 12 m hacia el fondo, como una ría
    const fb = suave((e - e0) / 9);
    const colinas = (N.fbm(x / 110, z / 110, 4) * 0.5 + 0.5) * (3 + e * 0.22) * suave(e / 40);
    const montes = Math.pow(N.crestas(x / 260, z / 260, 5), 1.5) * 85 * suave((e - 70) / 150);
    const lados = suave((Math.abs(x) - 250) / 70) * 70 * suave((e - 25) / 60); // montañas que cierran los extremos
    const B = perfilBase(x) + 0.4 + colinas + montes + lados;
    return L + (B - L) * fb;
  }

  // ---------------------------------------------------------------------------
  // Construcción del nivel sobre un escenario vacío
  // ---------------------------------------------------------------------------
  function aplicarNivel(E, esc, rng, opts) {
    opts = opts || {};
    const t = esc.terreno, r = t.res, paso = t.tam / (r - 1), m = t.tam / 2;
    const N = E.crearRuido((t.gen && t.gen.semilla ? t.gen.semilla : 1) * 7919 + 13);
    t.gen = Object.assign({}, t.gen, { tipo: 'plano', altura: 0 });
    // el motor adorna los riscos con bloques de roca: ninguno sobre el carril ni entre el carril y la cámara
    t.sinBloques = [[-TAM / 2, TAM / 2, -(CARRIL.medio + 8), 40]];
    t.bordes = 'infinito';
    t.agua = { activa: true, nivel: AGUA, color: null };
    t.hierbaAuto = 0.55;
    t.praderaAuto = { hierba: true, flores: true, hierbaAlta: true, juncos: true, trigo: false, bambu: false };
    for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) {
      const x = -m + i * paso, z = -m + j * paso;
      t.alturas[j * r + i] = alturaDiseno(x, z, N);
    }
    if (E.olvidarRango) E.olvidarRango(esc);
    // Senda de tierra por el centro del carril (las filas z = -1,25 … 1,25), donde no es pared ni está bajo el agua
    const j0 = Math.round((CARRIL.z + m) / paso);
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = 1; i < r - 1; i++) {
      const h = t.alturas[j * r + i], dh = Math.abs(t.alturas[j * r + i + 1] - t.alturas[j * r + i - 1]) / (2 * paso);
      if (h > AGUA + 1.5 && dh < 0.7) t.materiales[j * r + i] = 3;
    }

    const alt = (x, z) => E.alturaEn(esc, x, z || 0);
    const poner = (tipo, x, z, props, yAbs, extra) => {
      const el = E.crearElemento(esc, tipo, x, z, props || {});
      if (yAbs != null) el.y = yAbs - alt(x, z);
      if (extra) Object.assign(el, extra);
      return el;
    };
    const ids = {};
    // Plataformas: top = altura de la cara de arriba
    const plataforma = (x, top, ancho, estilo, extra) => {
      const grosor = estilo === 'madera' ? 0.4 : 1;
      const props = Object.assign({ ancho, fondo: estilo === 'madera' ? 2.8 : 3.8, grosor, estilo, color: '#8c7a6b', borde: '#5fa04a' }, extra || {});
      return poner('plataforma', x, 0, props, top - grosor);
    };
    const moneda = (x, y) => poner('moneda', x, 0, { color: '#f1c40f', tam: 0.8 }, y - 1);
    const lineaMonedas = (x0, x1, n, sobre) => { for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * (n === 1 ? 0.5 : k / (n - 1)); moneda(x, perfil(x) + (sobre || 1.5)); } };
    const arcoMonedas = (x0, x1, y0, alto, n) => { for (let k = 0; k < n; k++) { const u = k / (n - 1); moneda(x0 + (x1 - x0) * u, y0 + alto * 4 * u * (1 - u)); } };
    const caja = (x, yBase, ancho, alto, extra) => poner('caja', x, 0, Object.assign({ ancho, alto, fondo: ancho, color: '#ffffff', textura: 'piedra/t05' }, extra || {}), yBase);
    const enemigo = (criatura, xa, xb, suelo, fase, extra) => poner('peligro', (xa + xb) / 2, 0, propsEnemigo(criatura, xa, xb, suelo, fase, extra));

    // A · Pueblo de salida
    poner('inicio', -280, 0, { color: '#2ecc71' }, null, { rotY: 90 });
    poner('cartel', -271, -2.6, { texto: '¡A la meta! →', color: '#8b5a2b' });
    lineaMonedas(-262, -246, 6, 1.6);
    // B · Colinas
    arcoMonedas(-224, -212, 7.2, 3.2, 5);
    arcoMonedas(-197, -183, 7.8, 3.2, 5);
    // C · Primer foso
    poner('cartel', -178, -2.6, { texto: 'Salta: Espacio', color: '#8b5a2b' });
    ids.islote1 = plataforma(-164, 5, 4, 'islote').id;
    arcoMonedas(-168, -160, 6.5, 3, 4);
    enemigo('jabali', -155, -145, 4, 0.1, { conducta: 'patrulla' }); // el primero solo pasea: para aprender a pisarlo
    poner('cartel', -150, -2.6, { texto: 'Písalo o gira: J', color: '#8b5a2b' });
    // D · Escalera de bloques hasta la meseta
    const escalones = [[-138.5, 5.5], [-136, 7], [-133.5, 8.5], [-131, 10]];
    for (const [x, top] of escalones) caja(x, 4, 2.5, top - 4);
    // E · Meseta: seta-trampolín con la gema 1, bloques de suministros y primer punto de control
    poner('trampolin', -124, 0, { radio: 1.3, alto: 0.6, impulso: 10, forma: 'seta' });
    for (const y of [14.5, 16.5]) moneda(-124, y);
    poner('gema', -124, 0, { orden: 1, color: '#3fb6c8', tam: 1 }, 19.8);
    caja(-114, 14, 2, 2, { textura: 'madera/t05' });
    caja(-112, 14, 2, 2, { textura: 'madera/t02', color: '#ffd56b', sorpresa: 6 });
    caja(-110, 14, 2, 2, { textura: 'madera/t05' });
    arcoMonedas(-115, -109, 17, 1.2, 4);
    poner('checkpoint', -100, -2.7, { orden: 1, color: '#46c8ff', estilo: 'faro' });
    // impulso alado: una fila de monedas en el aire que se recoge de un tirón
    poner('cartel', -97, -2.6, { texto: 'En el aire, J: ¡impulso!', color: '#8b5a2b' });
    for (let k = 0; k < 6; k++) moneda(-95 + k * 1.3, 14.2);
    // F · Gran bajada: velocidad
    lineaMonedas(-88, -50, 12, 1.4);
    enemigo('jabali', -44, -31, 0.5, 0.4);
    // G · Lago con plataformas: fijas, una de vaivén y un ascensor
    ids.lago1 = plataforma(-21, 2, 5, 'islote').id;
    ids.lago2 = plataforma(-10, 3.5, 5, 'madera', { movimiento: { tipo: 'vaiven', eje: [1, 0, 0], amplitud: 4.5, periodo: 4.6, fase: 0 } }).id;
    ids.lago3 = plataforma(1, 5, 4, 'islote').id;
    ids.lago4 = plataforma(9, 5, 4, 'madera', { movimiento: { tipo: 'vaiven', eje: [0, 1, 0], amplitud: 2.5, periodo: 4, fase: 0.25 } }).id;
    ids.lago5 = plataforma(16.5, 6, 5, 'islote').id;
    moneda(-21, 4); moneda(-10, 6); moneda(1, 7); moneda(9, 9.5); moneda(16.5, 8);
    // H · Llano del pueblo de los bloques
    poner('checkpoint', 28, -2.7, { orden: 2, color: '#46c8ff', estilo: 'faro' });
    caja(32, 5, 2, 2, { textura: 'madera/t05' });
    caja(37, 9, 2, 2, { textura: 'madera/t05' });
    caja(39, 9, 2, 2, { textura: 'madera/t02', color: '#ffd56b', sorpresa: 5 });
    caja(41, 9, 2, 2, { textura: 'madera/t05' });
    caja(43, 9, 2, 2, { textura: 'madera/t02', color: '#ffd56b', sorpresa: 3 });
    caja(45, 9, 2, 2, { textura: 'madera/t05' });
    poner('gema', 41, 0, { orden: 2, color: '#e0559b', tam: 1 }, 15.6);
    enemigo('jabali', 47.5, 53.8, 5, 0.3);
    poner('cilindro', 56, 0, { radio: 1.1, alto: 3, color: '#ffffff', textura: 'piedra/t02' });
    enemigo('jabali', 58.5, 64, 5, 0.65);
    poner('cilindro', 66, 0, { radio: 1.1, alto: 4.5, color: '#ffffff', textura: 'piedra/t02' });
    arcoMonedas(56, 66, 9.5, 2.5, 5);
    // I1 · Cuesta con rocas rodantes que bajan hacia el jugador
    const puntosCuesta = [];
    for (let x = 101; x >= 79; x -= 2) puntosCuesta.push({ x, y: perfil(x), z: 0 });
    let largo = 0;
    for (let k = 1; k < puntosCuesta.length; k++) { const a = puntosCuesta[k - 1], b = puntosCuesta[k]; largo += Math.hypot(b.x - a.x, b.y - a.y); }
    for (const fase of [0, 0.5]) {
      const vel = 6.5;
      poner('peligro', 101, 0, { clase: 'rodante', aspecto: 'roca', radio: 0.65, vel, largo, periodo: largo / vel + 2.6, fase, puntos: puntosCuesta.map(q => Object.assign({}, q)) });
    }
    lineaMonedas(82, 98, 5, 2.6);
    // I2 · Llano de los péndulos (troncos que barren el carril de delante a atrás) y pinchos que salen y se esconden
    for (const [x, fase] of [[112, 0], [122, 0.5]]) {
      const pivY = perfil(x) + 7.2;
      poner('peligro', x, 0, { clase: 'pendulo', aspecto: 'tronco', pivote: { x, y: pivY, z: 0 }, largo: 6.2, amplitud: 1.05, periodo: 3.2, fase, plano: [0, 0, -1], radio: 0.55, poste: 6 });
      moneda(x, perfil(x) + 1.4);
    }
    poner('peligro', 131, 0, { clase: 'pinchos', aspecto: 'madera', ancho: 2.6, fondo: 3, alto: 0.7, suelo: 10, ciclo: { periodo: 2.6, fuera: 0.45, fase: 0 } });
    // J · Pared de la mesa: repisas de madera en zigzag (y un géiser que lanza hacia arriba)
    ids.repisa1 = plataforma(144.5, 13.5, 3.5, 'madera').id;
    ids.repisa2 = plataforma(140.5, 17, 3.5, 'madera').id;
    ids.repisa3 = plataforma(144.5, 20.5, 3.5, 'madera').id;
    ids.repisa4 = plataforma(147.5, 24, 3.5, 'madera').id;
    poner('geiser', 136, 0, { radio: 1.2, impulso: 13, periodo: 4, activo: 1.6, fase: 0, agua: true });
    moneda(140.5, 18.8); moneda(144.5, 22.3); moneda(136, 20); moneda(136, 22.5);
    // K · Mesa, punto de control y cañón: se cruza por islotes o planeando (con una corriente de aire en medio)
    poner('checkpoint', 158, -2.7, { orden: 3, color: '#46c8ff', estilo: 'faro' });
    poner('cartel', 161, -2.6, { texto: 'Planea: mantén Espacio', color: '#8b5a2b' });
    ids.canon1 = plataforma(174, 21, 4.5, 'islote').id;
    ids.canon2 = plataforma(190, 18, 4.5, 'islote').id;
    ids.canon3 = plataforma(201, 16.5, 4.5, 'islote').id;
    poner('viento', 183.5, 0, { ancho: 5, largo: 4, radio: 0, alto: 44, direccion: [0, 1, 0], fuerza: 30 }, AGUA);
    poner('gema', 183.5, 0, { orden: 3, color: '#9b59ff', tam: 1 }, 33);
    for (const y of [24, 27, 30]) moneda(183.5, y);
    moneda(174, 23); moneda(190, 20); moneda(201, 18.5);
    // L · Recta final y meta
    lineaMonedas(212, 246, 8, 1.5);
    enemigo('jabali', 251, 263, 7, 0.2);
    arcoMonedas(255, 265, 9, 3, 5);
    ids.portal = poner('portal_magico', 270, -4.2, { estilo: 'arcano', color: '#46c8ff', ancho: 4.4, alto: 6.4, canal: 'meta', luz: true, semilla: 3, meta: true }, null, { nombre: 'Portal del Valle' }).id;

    decorar(E, esc, poner, alt);

    // Ambiente: tarde cálida con el sol detrás de la cámara
    Object.assign(esc.ambiente, { hora: 15.6, acimutSol: 205, niebla: 0.22, nubes: 0.45, cielo: 'dinamico', clima: 'despejado', viento: 0.3 });

    // Datos del juego (los lee js/juego25d/ y test/juego25d.test.js)
    esc.juego = {
      tipo: 'plataformas_25d', version: 1,
      carril: Object.assign({}, CARRIL), limites: Object.assign({}, LIMITES), agua: AGUA,
      // Saltos de la ruta principal sobre el vacío (los que no son de plataformas móviles): el test comprueba con la
      // física del juego que se pueden hacer con alguna velocidad de carrera
      saltos: [
        { desde: { x: -170, y: 4 }, hasta: ids.islote1 },
        { desde: { x: -162, y: 5 }, hasta: 'suelo', x0: -157.5, x1: -150, y: 4 },
        { desde: { x: -27.5, y: 0.5 }, hasta: ids.lago1 },
        { desde: { x: 19, y: 6 }, hasta: 'suelo', x0: 23.75, x1: 30, y: 5 },
        { desde: { x: 165, y: 24 }, hasta: ids.canon1 },
        { desde: { x: 176.25, y: 21 }, hasta: ids.canon2 },
        { desde: { x: 192.25, y: 18 }, hasta: ids.canon3 },
        { desde: { x: 203.25, y: 16.5 }, hasta: 'suelo', x0: 208.75, x1: 214, y: 16 }
      ],
      ids
    };
    return esc;
  }

  // Decorado del fondo (nada en el carril ni delante de él)
  function decorar(E, esc, poner) {
    // pueblo de salida
    poner('casa_pueblo', -283, -21, { modelo: 'casa_rustica' });
    poner('casa_pueblo', -266, -25, { modelo: 'cabana' });
    poner('casa_pueblo', -250, -20, { modelo: 'casa_entramado' });
    poner('casa_pueblo', -296, -34, { modelo: 'casa_dos_plantas' });
    // árboles sueltos cerca del carril (detrás)
    const arboles = [[-258, -11, 'cerezo'], [-238, -13, 'cerezo'], [-200, -14, 'roble_real'], [-150, -12, 'abedul_real'], [-118, -13, 'roble_real'],
      [-82, -12, 'abedul_real'], [-60, -15, 'cerezo'], [32, -13, 'arce_rojo'], [70, -12, 'roble_real'], [108, -14, 'arce_rojo'],
      [226, -13, 'abedul_real'], [262, -12, 'cerezo']];
    arboles.forEach(([x, z, especie], k) => poner('arbol', x, z, { especie, alto: 0, semilla: 11 + k * 7, variacion: 0.8 }, null, { rotY: (k * 67) % 360 }));
    // bosques más atrás
    const bosques = [[-235, -58, 'pino_pinonero'], [-160, -62, 'liquidambar'], [-75, -64, 'pinsapo'], [10, -70, 'liquidambar'], [95, -60, 'pino_pinonero'],
      [205, -66, 'pinsapo'], [262, -58, 'liquidambar']];
    bosques.forEach(([x, z, especie], k) => poner('bosque', x, z, { radio: 30, especie, densidad: 4.2, sotobosque: 'natural', variacion: 0.8, semilla: 5 + k * 13 }));
    // rocas, molino, ruinas y pájaros
    poner('rocas', -120, -24, { radio: 12, cantidad: 10, tamMin: 0.6, tamMax: 2.2, piedra: 'granito', semilla: 3 });
    poner('rocas', 120, -22, { radio: 12, cantidad: 10, tamMin: 0.6, tamMax: 2.4, piedra: 'musgo', semilla: 9 });
    poner('molino', -40, -40, { estilo: 'viento', alto: 12.5, radioAspas: 5.6, velocidad: 0.8 });
    poner('ruina', 238, -19, { estilo: 'arco_roto', ancho: 11, alto: 8.5, musgo: 0.9, hiedra: true, escombros: true });
    poner('fauna', 0, -55, { especie: 'pajaros', cantidad: 12, radio: 40, altura: 26 });
    poner('fauna', 190, -45, { especie: 'pajaros', cantidad: 8, radio: 30, altura: 34, semilla: 4 });
  }

  // ---------------------------------------------------------------------------
  // Del escenario al mundo 2D del juego
  // ---------------------------------------------------------------------------
  // Devuelve { carril, limites, agua, muerteY, suelo(x), plataformas, monedas, gemas, peligros, geiseres, vientos,
  //            controles, meta, inicio, aguas, lavas, cuevas, tirolinas, potenciadores, cofres, hielos }. plataformas: { id, tipo ('unaVia' | 'solido' | 'trampolin'), x0, x1, y0, y1,
  //            mov (props.movimiento o null), impulso, sorpresa, cae (s hasta caerse, 0 = fija), vuelve, hielo, el }.
  //            hielos: tramos del carril donde se patina (zona_deslizar con superficie 'hielo'). Las y son absolutas (m).
  function extraerMundo2D(esc, E) {
    const juego = esc.juego || {};
    const carril = Object.assign({ z: 0, medio: 4 }, juego.carril);
    const zc = carril.z;
    const base = el => E.alturaEn(esc, el.x, el.z) + (el.y || 0);
    const enCarril = (el, medioZ) => Math.abs(el.z - zc) <= Math.max(1.5, medioZ || 0);
    // medio ancho en X de un rectángulo ancho × fondo girado rotY (grados)
    const medioX = (el, ancho, fondo) => {
      const a = (el.rotY || 0) * Math.PI / 180, s = el.escala || 1;
      return (Math.abs(Math.cos(a)) * ancho + Math.abs(Math.sin(a)) * fondo) * 0.5 * s;
    };
    const medioZ = (el, ancho, fondo) => {
      const a = (el.rotY || 0) * Math.PI / 180, s = el.escala || 1;
      return (Math.abs(Math.sin(a)) * ancho + Math.abs(Math.cos(a)) * fondo) * 0.5 * s;
    };
    const out = { carril, plataformas: [], monedas: [], gemas: [], peligros: [], geiseres: [], vientos: [], controles: [], meta: null, inicio: null, carteles: [],
      aguas: [], lavas: [], cuevas: [], tirolinas: [], potenciadores: [], cofres: [], hielos: [] };
    // Tablero curvo (puentes): tramos cortos de un solo sentido que siguen y(u), u ∈ [0, 1] de xa a xb
    const tablero = (id, xa, xb, yDe, el, paso) => {
      const n = Math.max(2, Math.ceil(Math.abs(xb - xa) / (paso || 0.6)));
      for (let k = 0; k < n; k++) {
        const u0 = k / n, u1 = (k + 1) / n, y = yDe((u0 + u1) / 2);
        const a = xa + (xb - xa) * u0, b = xa + (xb - xa) * u1;
        out.plataformas.push({ id: id + '#' + k, tipo: 'unaVia', x0: Math.min(a, b), x1: Math.max(a, b), y0: y - 0.35, y1: y, mov: null, puente: id, el });
      }
    };
    for (const el of esc.elementos) {
      const p = el.props || {}, s = el.escala || 1;
      switch (el.tipo) {
        case 'plataforma': {
          if (!enCarril(el, medioZ(el, p.ancho, p.fondo))) break;
          const hx = medioX(el, p.ancho, p.fondo), y1 = base(el) + (p.grosor || 1) * s;
          const hondo = p.estilo === 'madera' ? 0.45 : p.estilo === 'piedra' ? Math.max(1.2, p.grosor * 1.6) : p.estilo === 'islote' ? Math.max(2.2, Math.min(p.ancho, p.fondo) * 0.75) : (p.grosor || 1);
          out.plataformas.push({ id: el.id, tipo: 'unaVia', x0: el.x - hx, x1: el.x + hx, y0: y1 - hondo, y1, mov: p.movimiento || null,
            cae: p.cae > 0 ? p.cae : 0, vuelve: p.vuelve || 5, hielo: !!p.hielo || p.suelo === 12, el });
          break;
        }
        case 'zona_deslizar': { // tramo de hielo del carril (se patina); las otras superficies no cambian nada en el juego
          if (p.superficie && p.superficie !== 'hielo') break;
          if (!enCarril(el, p.radio || medioZ(el, p.ancho || 8, p.largo || 8))) break;
          const hx = p.radio ? p.radio : medioX(el, p.ancho || 8, p.largo || 8);
          out.hielos.push({ id: el.id, x0: el.x - hx, x1: el.x + hx });
          break;
        }
        case 'caja': {
          if (!enCarril(el, medioZ(el, p.ancho, p.fondo))) break;
          const hx = medioX(el, p.ancho, p.fondo), y0 = base(el);
          out.plataformas.push({ id: el.id, tipo: 'solido', x0: el.x - hx, x1: el.x + hx, y0, y1: y0 + (p.alto || 4) * s, mov: null, sorpresa: p.sorpresa || 0, el });
          break;
        }
        case 'cilindro': {
          if (!enCarril(el, (p.radio || 2) * s)) break;
          const y0 = base(el), r = (p.radio || 2) * s;
          out.plataformas.push({ id: el.id, tipo: 'solido', x0: el.x - r, x1: el.x + r, y0, y1: y0 + (p.alto || 6) * s, mov: null, el });
          break;
        }
        case 'trampolin': {
          if (!enCarril(el, (p.radio || 1.4) * s)) break;
          const r = (p.radio || 1.4) * s, h = (p.alto || 0.6) * s, y0 = base(el);
          out.plataformas.push({ id: el.id, tipo: 'trampolin', x0: el.x - r * 0.85, x1: el.x + r * 0.85, y0, y1: y0 + h * 0.75 + 0.32 * r, impulso: p.impulso || 6, mov: null, el });
          break;
        }
        case 'moneda': if (enCarril(el)) out.monedas.push({ id: el.id, x: el.x, y: base(el) + 1 * s, r: 0.9 * (p.tam || 1) }); break;
        case 'gema': if (enCarril(el)) out.gemas.push({ id: el.id, x: el.x, y: base(el), r: 1.0, orden: p.orden || 1, color: p.color, cofre: p.cofre || null }); break;
        case 'checkpoint': if (enCarril(el, 6)) out.controles.push({ id: el.id, x: el.x, y: base(el), orden: p.orden || 1 }); break;
        case 'meta': if (enCarril(el, 8)) out.meta = { id: el.id, x: el.x, y: base(el) }; break;
        case 'puerta_monumental': // una puerta con props.meta (al fondo, de cara a la cámara) hace de meta y se abre al llegar
          if (p.meta) out.meta = { id: el.id, x: el.x, y: E.alturaEn(esc, el.x, zc), puerta: el.id };
          break;
        case 'portal_magico': // un portal con props.meta hace de meta
          if (p.meta) out.meta = { id: el.id, x: el.x, y: E.alturaEn(esc, el.x, zc), portal: el.id };
          break;
        case 'tirolina': { // cable de lo alto del poste (x, base + alto) a props.hasta, con la misma curva que su dibujo
          const h = p.hasta || {};
          if (!enCarril(el) || Math.abs((h.z || 0) - zc) > 1.5) break;
          const y0 = base(el) + (p.alto || 4) * s;
          out.tirolinas.push({ id: el.id, x0: el.x, y0, x1: h.x, y1: h.y, ym: (y0 + h.y) / 2 - 0.4 });
          break;
        }
        case 'potenciador': if (enCarril(el)) out.potenciadores.push({ id: el.id, x: el.x, y: base(el), tipo: p.tipo || 'velocidad', duracion: p.duracion || 15 }); break;
        case 'cofre_tesoro': if (enCarril(el, 3)) out.cofres.push({ id: el.id, x: el.x, y: base(el), abierto: !!p.abierto }); break;
        case 'inicio': out.inicio = { id: el.id, x: el.x, y: base(el) }; break;
        case 'peligro': if (enCarril(el, 8)) out.peligros.push({ id: el.id, clase: p.clase, el }); break;
        case 'geiser': if (enCarril(el)) out.geiseres.push({ id: el.id, x: el.x, y: base(el), radio: (p.radio || 1.4) * s, impulso: p.impulso || 6, periodo: p.periodo || 4, activo: p.activo || 2, fase: p.fase || 0 }); break;
        case 'viento': {
          if (!enCarril(el, p.radio || p.largo / 2)) break;
          const hx = p.radio ? p.radio : medioX(el, p.ancho, p.largo), y0 = base(el), d = p.direccion || [0, 1, 0];
          out.vientos.push({ id: el.id, x0: el.x - hx, x1: el.x + hx, y0, y1: y0 + (p.alto || 10), fx: d[0] * (p.fuerza || 6), fy: d[1] * (p.fuerza || 6) });
          break;
        }
        case 'cartel': if (enCarril(el, 4)) out.carteles.push({ x: el.x, texto: p.texto }); break;
        case 'agua': { // lámina de agua que cruza el carril: se nada en ella (salvo props.nadable === false); la de lava quema
          if (!enCarril(el, medioZ(el, p.ancho, p.largo))) break;
          const hx = medioX(el, p.ancho, p.largo), hz = medioZ(el, p.ancho, p.largo);
          // lava (quema) o agua helada (props.helada: congela): las dos matan al tocarlas
          if (p.lava || p.helada) out.lavas.push({ id: el.id, x0: el.x - hx, x1: el.x + hx, y: base(el), frente: el.z + hz, helada: !p.lava && !!p.helada, el });
          else if (p.nadable !== false) out.aguas.push({ id: el.id, x0: el.x - hx, x1: el.x + hx, y: base(el), corriente: p.empuje || 0, frente: el.z + hz, el });
          break;
        }
        case 'puente_colgante': { // tablero a lo largo de su Z local, con flecha; cuenta si cruza el carril a lo largo de X
          const a = (el.rotY || 0) * Math.PI / 180, ex = Math.sin(a);
          if (Math.abs(ex) < 0.9 || !enCarril(el, 3)) break;
          const L = clamp(p.largo || 22, 6, 120), f = flechaPuente(p.estilo, L, p.flecha), y0 = base(el), hl = L / 2 * s;
          tablero(el.id, el.x - ex * hl, el.x + ex * hl, u => y0 + (-4 * f * u * (1 - u) + 0.1) * s, el);
          break;
        }
        case 'puente': { // puente .glb (E.PUENTES): cruza a lo largo de su X local; tablero de 'extremo' a 'centro'
          const def = E.PUENTES && (E.PUENTES[p.modelo] || E.PUENTES.romano);
          const a = (el.rotY || 0) * Math.PI / 180, ex = Math.cos(a);
          if (!def || Math.abs(ex) < 0.9 || !enCarril(el, 3)) break;
          const hl = (p.largo || def.vano) / 2 * s, y0 = base(el);
          tablero(el.id, el.x - ex * hl, el.x + ex * hl, u => y0 + (def.extremo + (def.centro - def.extremo) * Math.sin(Math.PI * u)) * s, el);
          break;
        }
        case 'cueva': { // túnel a lo largo del carril: techo (bloques sólidos), abismos y sus puentes
          const cv = cuevaEnCarril(el, E, base(el), zc);
          if (!cv) break;
          out.cuevas.push(cv);
          cv.techo.forEach((q, k) => out.plataformas.push({ id: el.id + '#techo' + k, tipo: 'solido', x0: q.x0, x1: q.x1, y0: q.y, y1: q.y + 80, mov: null, techo: true, el }));
          for (const pb of cv.puentes) tablero(el.id + '#puente' + pb.idx, pb.xa, pb.xb, u => cv.suelo + (-4 * pb.flecha * u * (1 - u) + 0.1), el);
          break;
        }
        default: break;
      }
    }
    out.controles.sort((a, b) => a.orden - b.orden);
    if (!out.inicio) out.inicio = { x: -esc.terreno.tam / 2 + 10, y: E.alturaEn(esc, -esc.terreno.tam / 2 + 10, zc) };
    out.limites = Object.assign({ x0: -esc.terreno.tam / 2 + 2, x1: esc.terreno.tam / 2 - 2 }, juego.limites);
    const agua = esc.terreno.agua && esc.terreno.agua.activa ? esc.terreno.agua.nivel : null;
    out.agua = agua;
    let minH = Infinity;
    for (let x = out.limites.x0; x <= out.limites.x1; x += 2) minH = Math.min(minH, E.alturaEn(esc, x, zc));
    out.muerteY = agua != null ? Math.max(agua - 0.4, minH - 4) : minH - 6;
    out.suelo = x => E.alturaEn(esc, x, zc);
    return out;
  }

  // Flecha real del tablero de un puente colgante (la misma regla que su dibujo en js/accidentes-geo.js)
  function flechaPuente(estilo, largo, flecha) {
    const L = clamp(largo || 22, 6, 120);
    if (estilo === 'piedra_enana') return -clamp(Math.abs(flecha == null ? 1.2 : flecha), 0.1, Math.min(3.2, L * 0.12)) * 0.55;
    return clamp(flecha == null ? 1.8 : Math.abs(flecha), 0.15, Math.min(6.5, L * 0.22));
  }

  // Una cueva cuyo túnel va a lo largo del carril, vista en corte desde delante:
  // { id, x0 (boca), x1 (salida), suelo, zCorte, techo: [{ x0, x1, y }] (borde del corte, que es lo que se ve y lo que
  //   frena la cabeza), abismos: [{ x0, x1 }], puentes: [{ idx, xa, xb, flecha }], el }
  const FACTOR_TECHO = 0.8; // el corte se ve a esta fracción de la altura de la bóveda (y el techo de la física coincide)
  function cuevaEnCarril(el, E, suelo, zc) {
    if (!E.calcularEspinaCueva) return null;
    const esp = E.calcularEspinaCueva(el, { conEscala: true });
    if (!esp || !esp.muestras || esp.muestras.length < 3) return null;
    const a = (el.rotY || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    const mundo = q => ({ x: el.x + q.x * cs + q.z * sn, z: el.z - q.x * sn + q.z * cs });
    const ms = esp.muestras.map(q => Object.assign({}, q, mundo(q)));
    if (ms.some(q => Math.abs(q.z - zc) > 1.5)) return null; // no va a lo largo del carril
    const sentido = ms[ms.length - 1].x > ms[0].x ? 1 : -1;
    const minHw = Math.min(...ms.map(q => q.halfW));
    const zCorte = clamp(minHw * 0.42, 1.1, 2.4);
    const techo = [];
    for (let k = 0; k < ms.length - 1; k++) {
      const A = ms[k], B = ms[k + 1];
      techo.push({ x0: Math.min(A.x, B.x), x1: Math.max(A.x, B.x), y: suelo + Math.min(A.alto, B.alto) * FACTOR_TECHO });
    }
    const xDe = d => { // x del mundo a una distancia d a lo largo de la espina
      for (let k = 0; k < ms.length - 1; k++) if (ms[k + 1].dist >= d) { const A = ms[k], B = ms[k + 1], t = clamp((d - A.dist) / Math.max(1e-4, B.dist - A.dist), 0, 1); return A.x + (B.x - A.x) * t; }
      return ms[ms.length - 1].x;
    };
    const puentes = [], abismos = [];
    const lista = E.calcularPuentesCueva ? E.calcularPuentesCueva(el, esp) : [];
    lista.forEach((pb, idx) => {
      const xa = xDe(pb.dIni), xb = xDe(pb.dFin);
      puentes.push({ idx, xa, xb, flecha: flechaPuente(pb.estilo, pb.largo, pb.flecha), estilo: pb.estilo });
      const r0 = xDe(pb.dIni + 0.25 + Math.min(1.85, (pb.dFin - pb.dIni) * 0.22)), r1 = xDe(pb.dFin - 0.25 - Math.min(1.85, (pb.dFin - pb.dIni) * 0.22));
      abismos.push({ x0: Math.min(r0, r1), x1: Math.max(r0, r1) });
    });
    return { id: el.id, x0: ms[0].x, x1: ms[ms.length - 1].x, sentido, suelo, zCorte, techo, abismos, puentes, muestras: ms, el };
  }

  // Posición de una plataforma móvil en el instante t (misma fórmula que el dibujo del motor y docs/FORMATO-ESCENARIO.md)
  function desplazamiento(mov, t) {
    if (!mov) return [0, 0, 0];
    const w = 2 * Math.PI * (t / mov.periodo + (mov.fase || 0));
    if (mov.tipo === 'circular') return [mov.amplitud * Math.cos(w), 0, mov.amplitud * Math.sin(w)];
    const e = mov.eje || [1, 0, 0], k = mov.amplitud * Math.sin(w);
    return [e[0] * k, e[1] * k, e[2] * k];
  }

  let registrado = false;
  function registrar(E) {
    if (!E || registrado || (E.PLANTILLAS && E.PLANTILLAS.plataformas_25d)) { registrado = true; return; }
    registrado = true;
    E.registrarPlantilla({
      id: 'plataformas_25d', nombre: 'Plataformas 2.5D · Valle del Robot', icono: '🤖', bioma: 'templado', disenado: true,
      fijo: { tam: TAM, res: RES },
      desc: 'Nivel de plataformas de lado (2.5D) para el juego juego-25d.html: un carril en z = 0 con colinas, fosos, escalera de bloques, gran bajada, lago con plataformas móviles, rocas rodantes, péndulos, pared de repisas y un cañón que se cruza planeando. El resto del mundo es decorado 3D.',
      aplicar(esc, rng, opts) { return aplicarNivel(E, esc, rng, opts); }
    });
  }

  return { registrar, aplicarNivel, extraerMundo2D, propsEnemigo, ENEMIGOS, desplazamiento, perfil, perfilBase, enFoso, alturaDiseno, TAM, RES, CARRIL, AGUA, FOSO, FOSOS, LIMITES, PERFIL,
    crearPerfil, cuevaEnCarril, flechaPuente, FACTOR_TECHO, clamp, suave };
});
