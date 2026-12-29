// Texturas reales del suelo y de los caminos, en una sola textura por capas (DataArrayTexture):
//   - celdas del atlas de terreno de ambientCG (assets/terreno/celda-NN.webp, CC0; tools/preparar-celdas-suelo.mjs)
//   - fotos de la biblioteca del Creador de Pueblos (assets/texturas/suelo/…) para caminos y baldosa
// El terreno mezcla las capas con un «mapa de mezcla» (pesos por punto de la rejilla, filtrados para que las
// transiciones sean suaves) y los caminos llevan su capa por vértice. Se repiten en metros y se muestrean dos veces
// a escalas distintas para que no se note la repetición.
import { definicionesSuelo } from './ajustes-grafica.js';
import { cantidadDetalle, calva, bosquesConHojas, hojarasca, firmaDetalle } from './detalle-suelo.js';
import * as THREE from 'three';

const E = window.Escenario;
const rutaMundos = r => (typeof r === 'string' && r && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(r) ? (globalThis.MUNDOS_BASE || '') : '') + r; // MUNDOS_BASE: carpeta de esta copia (p. ej. 'vendor/mundos/')

// Fuentes de cada capa: { hd: 'nombre' } (512px PBR + mapa normal), { roca: 'nombre' }, { atlas: celda } o { foto: 'grupo/tNN' }
export const CAPAS = [
  { hd: 'hierba' },      // 0 hierba HD
  { hd: 'hierba_seca' }, // 1 hierba seca HD
  { hd: 'tierra' },      // 2 tierra HD
  { roca: 'granito' },   // 3 roca HD
  { atlas: 41 },         // 4 arena
  { atlas: 90 },         // 5 nieve
  { atlas: 79 },         // 6 asfalto
  { atlas: 25 },         // 7 barro
  { hd: 'grava' },       // 8 grava HD
  { hd: 'musgo' },       // 9 musgo HD
  { atlas: 63 },         // 10 ceniza
  { hd: 'hielo' },       // 11 hielo HD
  { hd: 'camino_adoquin' }, // 12 baldosa / adoquín HD
  { hd: 'camino_grava' }, // 13 camino de grava HD: guijarros sueltos
  { hd: 'tierra' },      // 14 camino de tierra HD
  { hd: 'camino_losas' }, // 15 empedrado HD: losas grandes e irregulares
  // 16–22: rocas HD con mapa normal PBR (assets/rocas/, las mismas que las rocas 3D): paredes, riscos y cumbres
  { roca: 'granito' }, { roca: 'gris' }, { roca: 'musgo' }, { roca: 'estratos' }, { roca: 'ocre' }, { roca: 'oscura' }, { roca: 'nevada' },
  { hd: 'hojarasca' } // 23 hojas caídas bajo los árboles (js/detalle-suelo.js)
];
// Capas de la mezcla del terreno: 6 texturas RGBA = 24 pesos por punto
const CAPAS_MEZCLA = 6;
// Material del suelo (id de Escenario.MATERIALES) → capa
export const CAPA_MATERIAL = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8, 10: 9, 11: 10, 12: 11, 13: 12, 14: 16, 15: 17, 16: 18, 17: 19, 18: 20, 19: 21, 20: 22 };
// Tipo de camino → capa y metros que ocupa cada repetición de la textura
export const CAPA_CAMINO = { tierra: [14, 4], grava: [13, 3.2], asfalto: [6, 3], piedra: [15, 3.5], arena: [4, 4], barro: [7, 4], nieve: [5, 4], adoquin: [12, 3.2] };
const ESCALA_TERRENO = 4; // m por repetición en el terreno
const GANANCIA_ROCA = { granito: 1.04, gris: 1.06, musgo: 1.08, estratos: 1.04, ocre: 1.06, oscura: 1.18, nevada: 1.04 };
// Rugosidad física base por capa (0..22): hielo/barro/asfalto más suaves, hierba/arena/tierra/roca más mates
const RUGOSIDAD_CAPA = [
  0.88, 0.90, 0.92, 0.84, 0.91, 0.72, 0.66, 0.48, 0.86, 0.88, 0.94, 0.24,
  0.76, 0.86, 0.90, 0.78, 0.82, 0.84, 0.86, 0.82, 0.84, 0.80, 0.78, 0.92
];
// Fuerza del relieve normal por capa (más acusado en rocas, adoquines, grava y caminos de tierra)
const RELIEVE_CAPA = [
  2.2, 2.3, 3.6, 4.4, 2.0, 1.8, 2.2, 2.6, 4.0, 2.8, 3.0, 2.4,
  3.8, 3.8, 4.2, 4.4, 4.6, 4.6, 4.2, 4.8, 4.4, 4.6, 4.6, 3.2
];

function cargarImagen(src) {
  return new Promise((ok, mal) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => mal(new Error('No se pudo cargar ' + src)); im.src = rutaMundos(src); });
}

// Archivos de una capa: { foto, normal } (la normal es opcional: sin ella el relieve sale de la foto)
function archivosCapa(c) {
  if (c.atlas != null) return { foto: 'assets/terreno/celda-' + c.atlas + '.webp' };
  if (c.hd) return { foto: 'assets/texturas/terreno_hd/' + c.hd + '.jpg', normal: 'assets/texturas/terreno_hd/' + c.hd + '_n.jpg' };
  if (c.roca) return { foto: 'assets/rocas/' + c.roca + '.jpg', normal: 'assets/rocas/' + c.roca + '_n.jpg' };
  return { foto: 'assets/texturas/' + c.foto + '.jpg' };
}
// Capas que los shaders muestrean en cualquier mundo: hierba, hierba seca, tierra, grava, musgo y roca
const CAPAS_BASE = [0, 1, 2, 3, 8, 9];

let promesa = null;
// Prepara las texturas una vez: Promise<{ capas: DataArrayTexture (RGB=albedo, A=altura), normales: DataArrayTexture
// (RG=normal, B=roughness, A=AO), pedirCapas(indices), atlasCelda(i) }>
// Se resuelve con las capas básicas; las demás (nieve, hielo, arena, otras rocas…) se descargan con pedirCapas() la
// primera vez que el mundo las usa. Mientras llegan se ven con el color plano del material.
export function cargarSuelos(tam) {
  if (promesa) return promesa;
  tam = tam || 512;
  promesa = (async () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = tam;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    const tamCapa = tam * tam * 4;
    const datos = new Uint8Array(tamCapa * CAPAS.length);
    const datosNorm = new Uint8Array(tamCapa * CAPAS.length);
    const alturaTmp = new Float32Array(tam * tam);

    // Color plano (y relieve neutro) hasta que llegue la foto
    const plano = new THREE.Color();
    CAPAS.forEach((c, i) => {
      const id = Object.keys(CAPA_MATERIAL).find(k => CAPAS[CAPA_MATERIAL[k]] === c || archivosCapa(CAPAS[CAPA_MATERIAL[k]]).foto === archivosCapa(c).foto);
      const mat = E.MATERIALES.find(m => m.id === +id);
      const hex = plano.set(mat ? mat.color : '#7a8a5a').getHex(THREE.SRGBColorSpace);
      const r = hex >> 16, g = (hex >> 8) & 255, b = hex & 255, rug = Math.round((RUGOSIDAD_CAPA[i] ?? 0.86) * 255);
      new Uint32Array(datos.buffer, i * tamCapa, tam * tam).fill(((128 << 24) | (b << 16) | (g << 8) | r) >>> 0);
      new Uint32Array(datosNorm.buffer, i * tamCapa, tam * tam).fill(((201 << 24) | (rug << 16) | (128 << 8) | 128) >>> 0);
    });

    const pintarCapa = (i, foto, normal) => {
      const c = CAPAS[i];
      ctx.clearRect(0, 0, tam, tam);
      if (c.roca) ctx.filter = 'brightness(' + (GANANCIA_ROCA[c.roca] || 1) + ')';
      ctx.drawImage(foto, 0, 0, tam, tam);
      ctx.filter = 'none';

      const img = ctx.getImageData(0, 0, tam, tam).data;
      const baseOff = i * tamCapa;
      // 1) Calcula mapa de altura normalizado (luminancia + contraste local) y guárdalo en el canal Alpha de uCapas
      let minL = 1, maxL = 0;
      for (let k = 0; k < tam * tam; k++) {
        const o = k * 4;
        const l = (img[o] * 0.299 + img[o + 1] * 0.587 + img[o + 2] * 0.114) / 255;
        alturaTmp[k] = l;
        if (l < minL) minL = l;
        if (l > maxL) maxL = l;
      }
      const invR = 1 / Math.max(0.08, maxL - minL);
      for (let k = 0; k < tam * tam; k++) {
        const o = k * 4;
        const h = Math.max(0, Math.min(1, (alturaTmp[k] - minL) * invR));
        alturaTmp[k] = h;
        datos[baseOff + o] = img[o];
        datos[baseOff + o + 1] = img[o + 1];
        datos[baseOff + o + 2] = img[o + 2];
        datos[baseOff + o + 3] = Math.round(h * 255); // canal A = altura para height-blending
      }

      // 2) Empaqueta PBR (R=normalX, G=normalY, B=roughness, A=AO de cavidad) en datosNorm
      let normReal = null;
      if (normal) {
        ctx.clearRect(0, 0, tam, tam);
        ctx.drawImage(normal, 0, 0, tam, tam);
        normReal = ctx.getImageData(0, 0, tam, tam).data;
      }
      const roughBase = RUGOSIDAD_CAPA[i] != null ? RUGOSIDAD_CAPA[i] : 0.86;
      const fuerza = RELIEVE_CAPA[i] != null ? RELIEVE_CAPA[i] : 2.8;
      const hAt = (x, y) => alturaTmp[((y + tam) % tam) * tam + ((x + tam) % tam)];

      for (let y = 0; y < tam; y++) {
        for (let x = 0; x < tam; x++) {
          const k = y * tam + x, o = k * 4;
          const h = alturaTmp[k];
          let nxB, nyB;
          if (normReal) {
            nxB = normReal[o];
            nyB = normReal[o + 1];
          } else {
            const tl = hAt(x - 1, y - 1), t = hAt(x, y - 1), tr = hAt(x + 1, y - 1);
            const l = hAt(x - 1, y), r = hAt(x + 1, y);
            const bl = hAt(x - 1, y + 1), b = hAt(x, y + 1), br = hAt(x + 1, y + 1);
            const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
            const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
            const nx = -dx * fuerza, ny = dy * fuerza, nz = 1.0;
            const inv = 1 / Math.hypot(nx, ny, nz);
            nxB = Math.round((nx * inv * 0.5 + 0.5) * 255);
            nyB = Math.round((ny * inv * 0.5 + 0.5) * 255);
          }
          // Rugosidad modulada por micro-relieve (cavidades más mates, crestas ligeramente más pulidas)
          const rough = Math.max(0.22, Math.min(0.99, roughBase + (0.5 - h) * 0.22));
          // AO de cavidad derivado de la altura local
          const ao = Math.max(0.42, Math.min(1.0, 0.58 + h * 0.42));
          datosNorm[baseOff + o] = nxB;
          datosNorm[baseOff + o + 1] = nyB;
          datosNorm[baseOff + o + 2] = Math.round(rough * 255);
          datosNorm[baseOff + o + 3] = Math.round(ao * 255);
        }
      }
    };

    const crearArrayTex = arr => {
      const t = new THREE.DataArrayTexture(arr, tam, tam, CAPAS.length);
      t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true; t.anisotropy = 4;
      t.colorSpace = THREE.NoColorSpace;
      t.needsUpdate = true;
      return t;
    };
    const tex = crearArrayTex(datos);
    const texNorm = crearArrayTex(datosNorm);

    // Descarga las capas que falten. Las que comparten foto (tierra del suelo y de los caminos) llegan juntas, y cada
    // tanda sube la textura a la tarjeta una sola vez.
    const pedidas = new Map(); // foto → promesa
    const pedirCapas = async (indices, exigir) => {
      const nuevas = [], espera = [];
      for (const i of indices) {
        if (!CAPAS[i]) continue;
        const { foto, normal } = archivosCapa(CAPAS[i]);
        if (pedidas.has(foto)) { espera.push(pedidas.get(foto)); continue; }
        const p = Promise.all([cargarImagen(foto), normal ? cargarImagen(normal).catch(() => null) : null]);
        pedidas.set(foto, p); espera.push(p);
        nuevas.push([foto, p]);
      }
      let pintadas = 0;
      for (const [foto, p] of nuevas) {
        try {
          const [im, nor] = await p;
          CAPAS.forEach((c, i) => { if (archivosCapa(c).foto === foto) pintarCapa(i, im, nor); });
          pintadas++;
        } catch (e) {
          pedidas.delete(foto); // se podrá reintentar
          if (exigir) throw e;
          console.warn('Textura del suelo:', e.message);
        }
      }
      if (pintadas) { tex.needsUpdate = true; texNorm.needsUpdate = true; }
      await Promise.allSettled(espera);
    };
    await pedirCapas(CAPAS_BASE, true);

    // Una celda del atlas como textura suelta (islotes): se rellena al llegar la imagen
    const cacheCelda = {};
    const atlasCelda = i => {
      if (cacheCelda[i]) return cacheCelda[i];
      const t = new THREE.TextureLoader().load(rutaMundos(archivosCapa({ atlas: i }).foto));
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      return (cacheCelda[i] = t);
    };
    return { capas: tex, normales: texNorm, pedirCapas, atlasCelda };
  })();
  promesa.catch(e => { console.warn('Texturas del suelo:', e); promesa = null; });
  return promesa;
}

// Ruido de los shaders del suelo: 256 × 256 casillas al azar; cada texel guarda su valor y los de las casillas de al lado
// (derecha, abajo, diagonal). Una lectura en vez de cuatro senos por píxel, e igual en todas las gráficas.
let ruido = null;
export function texturaRuido() {
  if (ruido) return ruido;
  const N = 256, azar = new Uint8Array(N * N), datos = new Uint8Array(N * N * 4);
  let s = 20261223;
  for (let i = 0; i < azar.length; i++) { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; azar[i] = (s ^ (s >>> 13)) >>> 11 & 255; }
  const en = (x, y) => azar[(y & 255) * N + (x & 255)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) datos.set([en(x, y), en(x + 1, y), en(x, y + 1), en(x + 1, y + 1)], (y * N + x) * 4);
  ruido = new THREE.DataTexture(datos, N, N, THREE.RGBAFormat); // vecino más próximo y sin mipmaps: lo interpola el shader
  ruido.needsUpdate = true;
  return ruido;
}

// Trozo de GLSL común: mezcla dos escalas UV distintas mediante ruido orgánico (rompe la repetición visual)
const GLSL_CAPA = /* glsl */`
  uniform highp sampler2DArray uCapas;
  uniform highp sampler2DArray uCapasNorm;
  vec3 aLineal(vec3 c) { return pow(c, vec3(2.2)); }
  uniform highp sampler2D uRuido; // js/suelos.js, texturaRuido: las cuatro esquinas de cada casilla en una sola lectura
  float ruidoSuelo(vec2 p) {
    vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
    vec4 h = texelFetch(uRuido, ivec2(i) & 255, 0);
    return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
  }
  // Pendiente del ruido en p (cuánto cambia por casilla en cada eje)
  vec2 pendienteRuido(vec2 p) {
    vec2 i = floor(p), f = p - i, s = f * f * (3.0 - 2.0 * f), d = 6.0 * f * (1.0 - f);
    vec4 h = texelFetch(uRuido, ivec2(i) & 255, 0);
    return d * vec2(mix(h.y - h.x, h.w - h.z, s.y), mix(h.z - h.x, h.w - h.y, s.x));
  }
  float fbmSuelo(vec2 p) {
    return ruidoSuelo(p) * 0.62 + ruidoSuelo(p * 2.13 + vec2(7.3, 13.1)) * 0.38;
  }
  // Metros reales que abarca cada foto frente a los 4 m de la escala general: sin esto saldrían briznas y piedras gigantes.
  // 0 hierba 1,5 m · 1 hierba seca 2 m · 2 y 14 tierra 2 m · 8 grava 3 m · 9 musgo 2 m · 12 adoquín 2,5 m · 13 grava de camino 0,95 m
  float escalaCapa(float capa) {
    if (capa < 0.5) return 2.6;
    if (capa < 2.5 || abs(capa - 9.0) < 0.5 || abs(capa - 14.0) < 0.5) return 2.0;
    if (abs(capa - 13.0) < 0.5) return 3.4;
    return abs(capa - 8.0) < 0.5 ? 1.33 : abs(capa - 12.0) < 0.5 ? 1.6 : 1.0;
  }
  // Dos escalas de la misma capa, mezcladas con ruido: dónde se lee la segunda y cuánto pesa
  void rupturaCapa(vec2 uv, out vec2 uv2, out mat2 giro, out float peso) {
    giro = mat2(0.8, -0.6, 0.6, 0.8);
    vec2 warp = (vec2(ruidoSuelo(uv * 0.19 + 3.1), ruidoSuelo(uv * 0.19 - 8.7)) - 0.5) * 0.42;
    uv2 = giro * (uv * 0.31 + warp) + vec2(0.37, 0.19);
    peso = mix(0.16, 0.84, smoothstep(0.18, 0.82, fbmSuelo(uv * 0.22 + vec2(5.4, -2.9))));
  }
  vec4 muestraCapaH(float capa, vec2 uv, vec2 dx, vec2 dy, float ruptura) {
    float eC = escalaCapa(capa); uv *= eC; dx *= eC; dy *= eC;
    vec4 a = textureGrad(uCapas, vec3(uv, capa), dx, dy);
    if (ruptura < 0.5) return vec4(aLineal(a.rgb), a.a);
    vec2 uv2; mat2 giro; float peso;
    rupturaCapa(uv, uv2, giro, peso);
    a = mix(a, textureGrad(uCapas, vec3(uv2, capa), giro * dx * 0.31, giro * dy * 0.31), peso);
    return vec4(aLineal(a.rgb), a.a);
  }
  // Color + altura y relieve (RG normal, B rugosidad, A oclusión) de una capa: comparten sitio y mezcla, que es lo caro
  void muestraCompleta(float capa, vec2 uv, vec2 dx, vec2 dy, float ruptura, bool conRelieve, out vec4 ch, out vec4 np) {
    float eC = escalaCapa(capa); uv *= eC; dx *= eC; dy *= eC;
    if (abs(capa - 12.0) < 0.5 || abs(capa - 15.0) < 0.5) ruptura = 0.0; // piedras colocadas: dos escalas mezcladas las emborronan
    // Vistas de refilón, cada lectura con el filtro completo cuesta como cuatro. Se deja en la foto principal; el relieve
    // usa la mitad y la segunda escala, que es borrosa de por sí, uno sencillo
    float lx = length(dx), ly = length(dy), mayor = max(max(lx, ly), 1e-7);
    ch = textureGrad(uCapas, vec3(uv, capa), dx, dy);
    np = vec4(0.0);
    bool cerca = mayor < 0.4; // más lejos el relieve ya es un promedio: basta la segunda escala
    if (conRelieve && (cerca || ruptura < 0.5)) {
      float medio = mayor * 0.5;
      np = textureGrad(uCapasNorm, vec3(uv, capa), dx * max(1.0, medio / max(lx, 1e-7)), dy * max(1.0, medio / max(ly, 1e-7)));
    }
    if (ruptura >= 0.5) {
      vec2 uv2; mat2 giro; float peso;
      rupturaCapa(uv, uv2, giro, peso);
      float g = max(sqrt(lx * ly), mayor * 0.5) * 0.31;
      if (abs(capa - 13.0) < 0.5) { uv2 = giro * uv * 0.83 + vec2(0.37, 0.19); g *= 2.7; peso = smoothstep(0.35, 0.65, peso); } // guijarros: girados, del mismo tamaño
      ch = mix(ch, textureGrad(uCapas, vec3(uv2, capa), vec2(g, 0.0), vec2(0.0, g)), peso);
      if (conRelieve) np = mix(np, textureGrad(uCapasNorm, vec3(uv2, capa), vec2(g, 0.0), vec2(0.0, g)), cerca ? peso : 1.0);
    }
    ch.rgb = aLineal(ch.rgb);
  }
  vec3 muestraCapa(float capa, vec2 uv, vec2 dx, vec2 dy, float ruptura) {
    return muestraCapaH(capa, uv, dx, dy, ruptura).rgb;
  }`;

// --- Terreno: mapa de mezcla (6 capas RGBA = 24 pesos por punto de la rejilla) ---
export function crearMezcla(res) {
  const datos = new Uint8Array(res * res * 4 * CAPAS_MEZCLA);
  const t = new THREE.DataArrayTexture(datos, res, res, CAPAS_MEZCLA);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  t.userData.capas = new Set(); // capas con algún peso: las que hay que tener descargadas
  return t;
}
// Escribe en la mezcla el material de cada punto de la región (uno de los 24 canales a 255)
const SIN_DETALLE = new Set([3, 7, 8, 9, 13]); // tierra de las sendas, asfalto, barro, grava, baldosa
function _hash2M(ix, iz) {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function _ruidoMezcla(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx);
  fz = fz * fz * (3 - 2 * fz);
  const a = _hash2M(ix, iz), b = _hash2M(ix + 1, iz);
  const c = _hash2M(ix, iz + 1), d = _hash2M(ix + 1, iz + 1);
  return (a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz;
}

// Materiales que en la naturaleza no acaban en una raya: hierbas, roca, arena, nieve, musgo, ceniza y las piedras
const NATURAL = new Set([1, 2, 4, 5, 6, 10, 11, 14, 15, 16, 17, 18, 19, 20]), VERDE = new Set([1, 2, 10]);
const TRANSICION = 3; // m que entra un suelo en el de al lado, a lenguas
// Mezcla en el límite entre dos suelos automáticos: [[material, peso 0–255], …], o null si alrededor todo es igual.
// matEn(i, j) → material, o 0 si está pintado a mano (eso no se toca: conserva su borde)
export function mezclaBorde(matEn, i, j, p, x, z, pendiente) {
  const mat = matEn(i, j), R = Math.max(2, Math.round(TRANSICION / p));
  if (!NATURAL.has(mat)) return null;
  let igual = true;
  for (let a = -R; a <= R && igual; a += R) for (let b = -R; b <= R; b += R) if (matEn(i + a, j + b) !== mat) { igual = false; break; }
  if (igual) return null;
  const A = Math.max(TRANSICION, p * 1.6) * 2.6;
  const dx = (_ruidoMezcla(x * 0.17 + 3.1, z * 0.17 - 8.7) * 0.62 + _ruidoMezcla(x * 0.52 - 4.4, z * 0.52 + 1.9) * 0.38 - 0.5) * A;
  const dz = (_ruidoMezcla(x * 0.17 - 21.3, z * 0.17 + 14.2) * 0.62 + _ruidoMezcla(x * 0.52 + 9.6, z * 0.52 - 7.3) * 0.38 - 0.5) * A;
  const pesos = new Map(), aro = Math.max(0.7, 1.1 / p);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + 0.6;
    let m = matEn(Math.round(i + dx / p + Math.cos(a) * aro), Math.round(j + dz / p + Math.sin(a) * aro));
    if (!NATURAL.has(m) || (pendiente > 1.05 && VERDE.has(m))) m = mat; // en la pared no crece un prado
    pesos.set(m, Math.min(255, (pesos.get(m) || 0) + 64));
  }
  return [...pesos];
}

const CAPA_HOJAS = 23, CON_CALVAS = new Set([1, 2]), CON_HOJAS = new Set([1, 2, 3, 10]);
export function actualizarMezcla(mezcla, esc, reg, rango) {
  const t = esc.terreno, r = t.res, d = mezcla.image.data, capa = r * r * 4, h = t.alturas, p = E.paso(esc);
  const usadas = mezcla.userData.capas || (mezcla.userData.capas = new Set());
  const pon = (k, ci, w) => { usadas.add(ci); const o = (ci >> 2) * capa + k * 4 + (ci & 3); d[o] = Math.min(255, d[o] + w); };
  const CAPA_TIERRA = CAPA_MATERIAL[3], CAPA_GRAVA = CAPA_MATERIAL[9], CAPA_SECA = CAPA_MATERIAL[2], CAPA_ARENA = CAPA_MATERIAL[5], CAPA_NIEVE = CAPA_MATERIAL[6], CAPA_CENIZA = CAPA_MATERIAL[11];
  // Con el borde irregular, lo que se retoca cambia también a sus vecinos
  const M = Math.max(4, Math.ceil(TRANSICION * 2 / p));
  reg = { i0: Math.max(0, reg.i0 - M), i1: Math.min(r - 1, reg.i1 + M), j0: Math.max(0, reg.j0 - M), j1: Math.min(r - 1, reg.j1 + M) };
  const g0 = Math.max(0, reg.i0 - M), g1 = Math.min(r - 1, reg.i1 + M), f0 = Math.max(0, reg.j0 - M), f1 = Math.min(r - 1, reg.j1 + M), gw = g1 - g0 + 1;
  const auto = new Uint8Array(gw * (f1 - f0 + 1));
  for (let j = f0; j <= f1; j++) for (let i = g0; i <= g1; i++) if (!t.materiales[j * r + i]) auto[(j - f0) * gw + i - g0] = E.materialEn(esc, i, j, rango);
  const matEn = (i, j) => auto[(Math.max(f0, Math.min(f1, j)) - f0) * gw + Math.max(g0, Math.min(g1, i)) - g0];
  // Calvas de tierra en el prado (no en césped segado) y hojas bajo los árboles
  const detalle = cantidadDetalle(esc), dCalva = (t.hierbaAlto || 1) < 0.6 ? 0 : detalle, bosques = bosquesConHojas(esc), agua = t.agua && t.agua.activa ? t.agua.nivel + 0.3 : -Infinity;
  const cubre = (k, w, ...capas) => { for (let o = k * 4, c = 0; c < CAPAS_MEZCLA; c++, o += capa) for (let q = 0; q < 4; q++) d[o + q] = Math.round(d[o + q] * (1 - w)); for (const [ci, f] of capas) pon(k, ci, Math.round(255 * w * f)); };
  if (reg.i0 === 0 && reg.j0 === 0 && reg.i1 === r - 1 && reg.j1 === r - 1) mezcla.userData.firma = firmaDetalle(esc);
  for (let j = reg.j0; j <= reg.j1; j++) for (let i = reg.i0; i <= reg.i1; i++) {
    const k = j * r + i;
    for (let c = 0; c < CAPAS_MEZCLA; c++) { const o = c * capa + k * 4; d[o] = d[o + 1] = d[o + 2] = d[o + 3] = 0; }
    const mat = t.materiales[k] || matEn(i, j), borde = t.materiales[k] ? null : mezclaBorde(matEn, i, j, p, i * p - t.tam / 2, j * p - t.tam / 2, E.pendienteIdx(esc, i, j));
    if (borde) for (const [m, w] of borde) pon(k, CAPA_MATERIAL[m] ?? 0, w);
    else pon(k, CAPA_MATERIAL[mat] ?? 0, 255);
    if (detalle && !t.materiales[k] && h[k] > agua) {
      const x = i * p - t.tam / 2, z = j * p - t.tam / 2;
      const hojas = bosques.length && CON_HOJAS.has(mat) ? hojarasca(bosques, x, z) : 0, tierra = dCalva && CON_CALVAS.has(mat) ? calva(x, z, dCalva, p) * (1 - hojas) : 0;
      if (tierra > 0.02) cubre(k, tierra * 0.62, [CAPA_TIERRA, 0.5], [CAPA_GRAVA, 0.5]); // a medio peso: el shader la deshace en claros pequeños entre la hierba
      if (hojas > 0.02) cubre(k, hojas, [CAPA_HOJAS, 1]);
    }
    if (SIN_DETALLE.has(mat) || mat >= 14 || i < 3 || j < 3 || i > r - 4 || j > r - 4) continue;
    const s0 = E.pendienteIdx(esc, i, j);
    if (s0 > 0.75) continue;
    let pie = 0, sum = 0, n = 0;
    for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) {
      const kk = (j + b) * r + i + a, dh = h[kk] - h[k];
      if (dh > p * 2.5 && E.pendienteIdx(esc, i + a, j + b) > 0.9) pie = Math.max(pie, Math.min(1, (dh - p * 2.5) / (p * 4)));
      sum += h[kk]; n++;
    }
    if (pie > 0) pon(k, CAPA_GRAVA, Math.round(200 * pie));
    const cresta = h[k] - sum / n;
    if ((mat === 1 || mat === 10) && cresta > 0.3) pon(k, CAPA_SECA, Math.round(Math.min(1, (cresta - 0.3) / 1.2) * 150));
  }

  // Franja orgánica irregular de tierra/gravilla alrededor de caminos (no ríos) y bajo la base de fuentes
  const rw = reg.i1 - reg.i0 + 1, rh = reg.j1 - reg.j0 + 1;
  const pesoTierra = new Float32Array(rw * rh);
  const m0 = -t.tam / 2;
  const xMin = m0 + reg.i0 * p, xMax = m0 + reg.i1 * p;
  const zMin = m0 + reg.j0 * p, zMax = m0 + reg.j1 * p;
  let hayFranja = false;

  const caminos = esc.caminos || [];
  for (let ci = 0; ci < caminos.length; ci++) {
    const c = caminos[ci];
    if (!c || !c.puntos || c.puntos.length < 2 || E.esRio(c)) continue;
    const mu = E.muestrearCamino(c, 2.0);
    if (mu.length < 2) continue;
    const puentes = E.puentesDeCamino ? E.puentesDeCamino(esc, c) : [];
    const halfW = (c.ancho || 4) * 0.5;
    const rMax = halfW + 3.4;
    for (let s = 0; s < mu.length - 1; s++) {
      const a = mu[s], b = mu[s + 1];
      if (puentes.length) {
        const dm = (a.d + b.d) * 0.5;
        if (puentes.some(pt => dm > pt.d0 + 0.4 && dm < pt.d1 - 0.4)) continue;
      }
      const sx0 = Math.min(a.x, b.x) - rMax, sx1 = Math.max(a.x, b.x) + rMax;
      const sz0 = Math.min(a.z, b.z) - rMax, sz1 = Math.max(a.z, b.z) + rMax;
      if (sx1 < xMin || sx0 > xMax || sz1 < zMin || sz0 > zMax) continue;
      const ii0 = Math.max(reg.i0, Math.floor((sx0 - m0) / p));
      const ii1 = Math.min(reg.i1, Math.ceil((sx1 - m0) / p));
      const jj0 = Math.max(reg.j0, Math.floor((sz0 - m0) / p));
      const jj1 = Math.min(reg.j1, Math.ceil((sz1 - m0) / p));
      const abx = b.x - a.x, abz = b.z - a.z;
      const ab2 = Math.max(1e-5, abx * abx + abz * abz);
      for (let j = jj0; j <= jj1; j++) {
        const wz = m0 + j * p;
        const rowOff = (j - reg.j0) * rw;
        for (let i = ii0; i <= ii1; i++) {
          const wx = m0 + i * p;
          const proj = Math.max(0, Math.min(1, ((wx - a.x) * abx + (wz - a.z) * abz) / ab2));
          const dx = wx - (a.x + abx * proj), dz = wz - (a.z + abz * proj);
          const dist = Math.hypot(dx, dz);
          const distBorde = dist - halfW;
          if (distBorde > 3.25) continue;
          const n1 = _ruidoMezcla(wx * 0.24, wz * 0.24);
          const n2 = _ruidoMezcla(wx * 0.62 + 13.7, wz * 0.62 - 8.3);
          const alcance = 1.10 + (n1 * 0.64 + n2 * 0.36) * 2.05;
          if (distBorde >= alcance) continue;
          const u = distBorde <= 0.14 ? 1.0 : Math.max(0, 1 - (distBorde - 0.14) / Math.max(0.35, alcance - 0.14));
          const w = u * u * (3 - 2 * u);
          const idxL = rowOff + (i - reg.i0);
          if (w > pesoTierra[idxL]) { pesoTierra[idxL] = w; hayFranja = true; }
        }
      }
    }
  }

  const elems = esc.elementos || [];
  for (let ei = 0; ei < elems.length; ei++) {
    const el = elems[ei];
    if (!el) continue;
    const esFuente = el.tipo === 'fuente' || (el.tipo === 'monolito' && el.props && el.props.estilo === 'fuente_antigua');
    if (!esFuente) continue;
    const tam = (el.props && el.props.tam != null) ? el.props.tam : 1.2;
    const rBase = 3.05 * tam * (el.escala || 1) * 1.26;
    const rMax = rBase + 3.4;
    if (el.x + rMax < xMin || el.x - rMax > xMax || el.z + rMax < zMin || el.z - rMax > zMax) continue;
    const ii0 = Math.max(reg.i0, Math.floor((el.x - rMax - m0) / p));
    const ii1 = Math.min(reg.i1, Math.ceil((el.x + rMax - m0) / p));
    const jj0 = Math.max(reg.j0, Math.floor((el.z - rMax - m0) / p));
    const jj1 = Math.min(reg.j1, Math.ceil((el.z + rMax - m0) / p));
    for (let j = jj0; j <= jj1; j++) {
      const wz = m0 + j * p;
      const rowOff = (j - reg.j0) * rw;
      for (let i = ii0; i <= ii1; i++) {
        const wx = m0 + i * p;
        const dist = Math.hypot(wx - el.x, wz - el.z);
        const distBorde = dist - rBase * 1.02;
        if (distBorde > 3.25) continue;
        const n1 = _ruidoMezcla(wx * 0.28 + 5.3, wz * 0.28 - 4.1);
        const n2 = _ruidoMezcla(wx * 0.72 - 9.2, wz * 0.72 + 11.4);
        const alcance = 1.20 + (n1 * 0.60 + n2 * 0.40) * 1.95;
        if (distBorde >= alcance) continue;
        const u = distBorde <= 0.20 ? 1.0 : Math.max(0, 1 - (distBorde - 0.20) / Math.max(0.35, alcance - 0.20));
        const w = u * u * (3 - 2 * u);
        const idxL = rowOff + (i - reg.i0);
        if (w > pesoTierra[idxL]) { pesoTierra[idxL] = w; hayFranja = true; }
      }
    }
  }

  if (hayFranja) {
    const aguaActiva = !!(t.agua && t.agua.activa);
    const nivelAgua = aguaActiva ? t.agua.nivel + 0.15 : -Infinity, propia = TIERRA_CAMINO[t.bioma] ? TIERRA_CAMINO[t.bioma][0] : 0;
    for (let j = reg.j0; j <= reg.j1; j++) {
      const wz = m0 + j * p;
      const rowOff = (j - reg.j0) * rw;
      for (let i = reg.i0; i <= reg.i1; i++) {
        const w = pesoTierra[rowOff + (i - reg.i0)];
        if (w <= 0.02) continue;
        const k = j * r + i;
        if (aguaActiva && h[k] < nivelAgua) continue;
        if (E.pendienteIdx(esc, i, j) > 0.78) continue;
        const wx = m0 + i * p;
        const gMix = _ruidoMezcla(wx * 0.55 - 2.9, wz * 0.55 + 6.7);
        // el camino deja «tierra» pintada debajo de él: donde el bioma tiene otro suelo, asoma ese
        if (propia && w > 0.6 && t.materiales[k] === 3) { d[(CAPA_TIERRA >> 2) * capa + k * 4 + (CAPA_TIERRA & 3)] = 0; pon(k, propia, 255); }
        // en la arena, la nieve y la ceniza no hay tierra que asome: la franja se queda en lo suyo con algo de grava
        const peso = ci => d[(ci >> 2) * capa + k * 4 + (ci & 3)] / 255, arena = Math.min(1, peso(CAPA_ARENA) + peso(CAPA_NIEVE) * 0.9 + peso(CAPA_CENIZA));
        const aten = 1.0 - Math.min(0.92, w * 0.94) * (1 - arena * 0.75);
        for (let c = 0; c < CAPAS_MEZCLA; c++) {
          const o = c * capa + k * 4;
          d[o] = Math.round(d[o] * aten);
          d[o + 1] = Math.round(d[o + 1] * aten);
          d[o + 2] = Math.round(d[o + 2] * aten);
          d[o + 3] = Math.round(d[o + 3] * aten);
        }
        pon(k, CAPA_TIERRA, Math.round(255 * w * (0.64 + (1 - gMix) * 0.28) * (1 - arena)));
        pon(k, CAPA_GRAVA, Math.round(255 * w * (0.24 + gMix * 0.42) * (1 - arena * 0.6)));
      }
    }
  }
  mezcla.needsUpdate = true;
}

// MEJORA 3: Terreno Triplanar PBR completo (normal + roughness + AO + mezcla por altura / height-blending)
// Búsqueda en el mapa de sombras de nubes de AllWeatherJS (copia de shadowLookup en js/vendor/allweatherjs/clouds/sunbeams.js).
// Sin cielo volumétrico uNubesAW = 0 y no se muestrea; el muestreador lleva una textura vacía para que el programa valga.
const GLSL_SOMBRA_NUBES_AW = `
uniform sampler2D cloudShadeMap;
uniform vec3 cloudCentre, cloudAxisU, cloudAxisV;
uniform float cloudStrength;
float cloudShadow(vec3 p) {
  vec3 v = p - cloudCentre;
  vec2 uv = vec2(dot(v, cloudAxisU), dot(v, cloudAxisV));
  float nearGrid = 1. - smoothstep(.428, .495, max(abs(uv.x), abs(uv.y)));
  return cloudStrength * nearGrid * textureLod(cloudShadeMap, uv + .5, .65).r;
}
`;

// opts: { calidad, montes, sombraArboles: vegetacion.sombras (js/vegetacion.js) }
let sinHuella = null;
// Roca mojada alrededor de las cascadas: 0 seca … 1 empapada. Baja a chorretones, más ancha cuanto más abajo
export const MAX_MOJADAS = 4;
const GLSL_MOJADA = `
      uniform vec4 uMojada[${MAX_MOJADAS}];
      float rocaMojada(vec3 p) {
        float m = 0.0;
        for (int i = 0; i < ${MAX_MOJADAS}; i++) {
          vec4 c = uMojada[i];
          float baja = c.w - p.y, d = length(p.xz - c.xy);
          if (c.w < -9e4 || baja < -1.5 || d > c.z * 2.2) continue;
          float r = c.z * (0.75 + 0.30 * clamp(baja / 14.0, 0.0, 1.0)) + (ruidoSuelo(vec2((p.x + p.z) * 0.8, p.y * 0.07)) - 0.5) * c.z * 0.75;
          m = max(m, (1.0 - smoothstep(r * 0.72, r * 1.12, d)) * smoothstep(-1.5, 1.0, baja));
        }
        return m;
      }`;

export function materialTerreno(suelos, mezcla, esc, opts) {
  if (!sinHuella) { sinHuella = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat); sinHuella.needsUpdate = true; }
  const arb = (opts && opts.sombraArboles) || { uArbHuella: { value: null }, uArb: { value: new THREE.Vector3() } };
  if (!arb.uArbHuella.value) arb.uArbHuella.value = sinHuella;
  const baja = opts && opts.calidad === 'baja';
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 1.55 });
  const u = {
    uArbHuella: arb.uArbHuella, uArb: arb.uArb, // sombra de los árboles lejanos
    uRuido: { value: texturaRuido() },
    uCapas: { value: suelos.capas },
    uCapasNorm: { value: suelos.normales },
    uMezcla: { value: mezcla },
    uTam: { value: esc.terreno.tam },
    uRes: { value: esc.terreno.res },
    uEscala: { value: ESCALA_TERRENO },
    uTiempo: { value: 0 },
    uSombraNubes: { value: 0 },
    // Sombras de las nubes del cielo volumétrico (AllWeatherJS): la escena copia aquí cada fotograma el mapa de sombras
    uNubesAW: { value: 0 },
    cloudShadeMap: { value: null },
    cloudCentre: { value: new THREE.Vector3() },
    cloudAxisU: { value: new THREE.Vector3(1, 0, 0) },
    cloudAxisV: { value: new THREE.Vector3(0, 0, 1) },
    cloudStrength: { value: 0 },
    uPbrActivo: { value: 1 },
    uRuptura: { value: 1 },
    // Matas pintadas a lo lejos: tantas como hierba automática tenga el mapa (se lee en marcha: el editor la cambia)
    uMatas: { get value() { return Math.min(1, (esc.terreno.hierbaAuto || 0) * 1.3); } },
    // Nivel del mar: por encima, una franja de arena mojada (js/orilla.js). Sin mar, o helado, queda muy abajo
    uMojada: { value: Array.from({ length: MAX_MOJADAS }, () => new THREE.Vector4(0, 0, 0, -1e5)) }, // cascadas: x, z, radio mojado, altura del labio (Escena3D._mojarParedes)
    uMar: { get value() { const a = esc.terreno.agua; return a && a.activa && !a.congelada ? a.nivel : -1e5; } },
    uReboteActivo: { value: 1 },
    uDirSol: { value: new THREE.Vector3(0.3, 0.8, 0.3) },
    uRebote: { value: new THREE.Color('#6e5846') },
    uNeblinaCalida: { value: 0.65 },
    uColorBrumaCalida: { value: new THREE.Color('#b6c8d6') },
    uBaseAltura: { value: 4.5 },
    uHumidoLadera: { value: (esc && esc.terreno && (esc.terreno.bioma === 'desierto' || esc.terreno.bioma === 'volcanico')) ? 0.12 : 1.0 },
    uNumCuevas: { value: 0 },
    uCuevaPos: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uCuevaDim: { value: Array.from({ length: 8 }, () => new THREE.Vector4(1, 1, 1, 0)) },
    uNumCuevaCams: { value: 0 },
    uCuevaCamPos: { value: Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, 0, 1)) },
    uCuevaCamH: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) }
  };
  m.userData.u = u;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    // sh.defines es el objeto del propio material: si se modifica, Three.js lo toma por otro y compila el programa dos veces
    if (opts && opts.montes) sh.defines = Object.assign({}, sh.defines, { BORDE_MONTES: 1 });
    sh.defines = Object.assign({}, sh.defines, definicionesSuelo(baja)); // js/ajustes-grafica.js
    sh.vertexShader = 'varying vec3 vPosMundo;\nvarying vec3 vNormMundo;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vPosMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;\n vNormMundo = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = `varying vec3 vPosMundo; varying vec3 vNormMundo;
      uniform highp sampler2DArray uMezcla;
      uniform float uTam, uRes, uEscala, uTiempo, uSombraNubes, uPbrActivo, uRuptura, uReboteActivo;
      uniform float uNubesAW, uMatas, uMar;
      float tMojado;
      uniform sampler2D uArbHuella;
      uniform vec3 uArb;
      ${GLSL_SOMBRA_NUBES_AW}
      uniform float uNeblinaCalida, uBaseAltura, uHumidoLadera;
      uniform highp float uNumCuevas;
      uniform highp vec4 uCuevaPos[8];
      uniform highp vec4 uCuevaDim[8];
      uniform highp float uNumCuevaCams;
      uniform highp vec4 uCuevaCamPos[24];
      uniform highp vec4 uCuevaCamH[6];
      uniform vec3 uDirSol, uRebote, uColorBrumaCalida;
      vec3 tNormPert;
      vec3 tNormTri;
      float tRoughPbr;
      ${GLSL_CAPA}
      ${GLSL_MOJADA}
    ` + sh.fragmentShader
      .replace('#include <map_fragment>', `
      float delanteBoca = 0.0; // 1 en el suelo de fuera, pegado a la boca de una cueva
      if (uNumCuevas > 0.5) {
        for (int ci = 0; ci < 8; ci++) {
          if (float(ci) >= uNumCuevas) break;
          highp vec4 cp = uCuevaPos[ci];
          highp vec4 cd = uCuevaDim[ci];
          highp vec2 dC = vPosMundo.xz - cp.xz;
          if (dot(dC, dC) > (cd.x * cd.x + cd.z * cd.z) * 1.1 + 40.0) continue;
          highp float cs = cos(cp.w), sn = sin(cp.w);
          highp float lx = dC.x * cs - dC.y * sn;
          highp float lz = dC.x * sn + dC.y * cs;
          if (lz > 0.0 && lz < cd.x * 1.6 && abs(lx) < cd.x * 1.6) delanteBoca = 1.0;
          highp float zMin = cd.w > 0.5 ? (-cd.z - 0.85) : (-cd.z + 0.35);
          if (lz <= 1.65 && lz >= zMin && abs(lx) < cd.x * 1.04) {
            highp float uC = lx / max(0.5, cd.x * 1.04);
            highp float yTecho = cd.w > 1.5
              ? (cp.y + cd.y * (0.64 + 0.42 * pow(max(0.0, 1.0 - abs(uC)), 0.72)))
              : (cp.y + cd.y * 1.06 * pow(max(0.0, 1.0 - uC * uC), 0.50));
            // delante de la boca solo se quita lo que sobresale: el suelo tiene que llegar hasta el de la cueva
            if (vPosMundo.y >= cp.y - (lz > 0.0 ? -0.14 : 0.85) && vPosMundo.y <= yTecho) discard;
          }
        }
      }
      if (uNumCuevaCams > 0.5) {
        for (int ci = 0; ci < 24; ci++) {
          if (float(ci) >= uNumCuevaCams) break;
          highp vec4 cc = uCuevaCamPos[ci];
          highp float dd = length(vPosMundo.xz - cc.xz);
          if (dd < cc.w * 1.04) {
            highp float uR = dd / max(0.5, cc.w * 1.04);
            int pIdx = ci / 4;
            int sub = ci - pIdx * 4;
            highp vec4 hPack = uCuevaCamH[pIdx];
            highp float rawH = sub == 0 ? hPack.x : (sub == 1 ? hPack.y : (sub == 2 ? hPack.z : hPack.w));
            highp float hCam = abs(rawH);
            highp float yT = rawH < 0.0
              ? (cc.y + hCam * (0.66 + 0.40 * pow(max(0.0, 1.0 - uR), 0.72)))
              : (cc.y + hCam * 1.05 * pow(max(0.0, 1.0 - uR * uR), 0.48));
            if (vPosMundo.y >= cc.y + (delanteBoca > 0.5 ? 0.14 : -0.85) && vPosMundo.y <= yT) discard; // fuera, el suelo se queda
          }
        }
      }
      tNormPert = vec3(0.0);
      tRoughPbr = 0.94;
      {
        // Proyección Triplanar completa (ejes X, Y, Z) basada en la normal geométrica real del triángulo
        // cuando la cara es casi vertical o junto a saltos bruscos de altura (p. ej. fosos de 20 m en una celda),
        // eliminando cualquier estiramiento vertical en hielo HD, nieve, tierra y roca.
        vec3 nW = normalize(vNormMundo);
        vec3 nGeoRaw = cross(dFdx(vPosMundo), dFdy(vPosMundo));
        float nGeoLen = length(nGeoRaw);
        vec3 nGeo = nGeoLen > 1e-6 ? nGeoRaw / nGeoLen : nW;
        float divNorm = clamp(1.0 - abs(dot(nW, nGeo)), 0.0, 1.0);
        float usarGeo = max(smoothstep(0.06, 0.22, divNorm), 1.0 - smoothstep(0.24, 0.50, abs(nGeo.y)));
        vec3 nTri = normalize(mix(nW, nGeo, usarGeo));
        tNormTri = nTri;
        vec3 tri = pow(abs(nTri), vec3(6.0));
        tri /= max(1e-4, tri.x + tri.y + tri.z);
        #ifdef TERRENO_BAJA
        // En calidad baja: colapsar al eje dominante cuando supera 0.72 para mantener triplanar en paredes con ~1 muestreo
        if (tri.y > 0.72) tri = vec3(0.0, 1.0, 0.0);
        else if (tri.x > 0.72) tri = vec3(1.0, 0.0, 0.0);
        else if (tri.z > 0.72) tri = vec3(0.0, 0.0, 1.0);
        #endif
        float pared = smoothstep(0.35, 0.68, 1.0 - abs(nTri.y));

        vec2 q = vPosMundo.xz;
        vec2 qTri = vPosMundo.xz * tri.y + vPosMundo.zy * tri.x + vPosMundo.xy * tri.z;
        vec2 ruido = (vec2(ruidoSuelo(q * 0.21), ruidoSuelo(q * 0.21 + 17.3)) - 0.5) * uRuptura * (1.0 - pared * 0.85);
        vec2 su = (q + uTam * 0.5) / uTam * (uRes - 1.0) / uRes + 0.5 / uRes + ruido * 1.4 / uRes;
        vec4 w0 = texture(uMezcla, vec3(su, 0.0)), w1 = texture(uMezcla, vec3(su, 1.0)), w2 = texture(uMezcla, vec3(su, 2.0)), w3 = texture(uMezcla, vec3(su, 3.0));
        vec4 w4 = texture(uMezcla, vec3(su, 4.0)), w5 = texture(uMezcla, vec3(su, 5.0));
        highp float pesos[24];
        pesos[0] = w0.r; pesos[1] = w0.g; pesos[2] = w0.b; pesos[3] = w0.a;
        pesos[4] = w1.r; pesos[5] = w1.g; pesos[6] = w1.b; pesos[7] = w1.a;
        pesos[8] = w2.r; pesos[9] = w2.g; pesos[10] = w2.b; pesos[11] = w2.a;
        pesos[12] = w3.r; pesos[13] = w3.g; pesos[14] = w3.b; pesos[15] = w3.a;
        pesos[16] = w4.r; pesos[17] = w4.g; pesos[18] = w4.b; pesos[19] = w4.a;
        pesos[20] = w5.r; pesos[21] = w5.g; pesos[22] = w5.b; pesos[23] = w5.a;

        // Ruptura orgánica de alta frecuencia en el borde entre césped y tierra, gravilla, roca o arena
        float wTG = pesos[2] + pesos[8] + pesos[3] + pesos[4] + pesos[16] + pesos[17] + pesos[18] + pesos[19] + pesos[20] + pesos[21] + pesos[23];
        float wPast = pesos[0] + pesos[1] + pesos[9];
        if (wTG > 0.01 && wPast > 0.01 && uRuptura > 0.5) {
          float nTrans = fbmSuelo(qTri * 0.85 + vec2(3.7, -5.2)) * 0.65 + ruidoSuelo(qTri * 2.35 - vec2(8.1, 4.3)) * 0.35;
          float sesgo = (nTrans - 0.5) * 0.56;
          float fT = clamp(wTG + sesgo * min(wTG, wPast) * 3.4, 0.0, wTG + wPast);
          float fP = max(0.0, wTG + wPast - fT);
          float escT = wTG > 1e-4 ? fT / wTG : 1.0;
          float escP = wPast > 1e-4 ? fP / wPast : 1.0;
          pesos[2] *= escT; pesos[8] *= escT; pesos[3] *= escT; pesos[4] *= escT;
          for (int i = 16; i < 22; i++) pesos[i] *= escT;
          pesos[23] *= escT;
          pesos[0] *= escP; pesos[1] *= escP; pesos[9] *= escP;
        }

        vec2 uvY = q / uEscala;
        float escPared = uEscala * 1.15;
        vec2 uvX = vPosMundo.zy / escPared;
        vec2 uvZ = vPosMundo.xy / escPared;
        vec2 dxY = dFdx(uvY), dyY = dFdy(uvY);
        vec2 dxX = dFdx(uvX), dyX = dFdy(uvX);
        vec2 dxZ = dFdx(uvZ), dyZ = dFdy(uvZ);

        // 1ª pasada: muestreo triplanar + cálculo de altura máxima para Height-Blending
        vec3 accCol = vec3(0.0);
        vec3 accNorm = vec3(0.0);
        float accRough = 0.0;
        float accAO = 0.0;
        float totW = 0.0;

        float maxScore = -1.0;
        highp vec4 cMuestras[4];
        highp vec4 nMuestras[4];
        highp float wMuestras[4];
        int nActivas = 0;

        // Selecciona las capas activas principales (máx 4 por fragmento: muy rápido y nítido)
        #ifdef TERRENO_BAJA
        const float TRI_MIN = 0.08;
        const float W_MIN = 0.04;
        #else
        const float TRI_MIN = 0.02;
        const float W_MIN = 0.015;
        #endif
        #ifdef RELIEVE_SUELO
        bool conRelieve = uPbrActivo > 0.5;
        #else
        const bool conRelieve = false;
        #endif
        // Una capa tan por debajo de la que manda que ni con toda su altura asomaría en la mezcla de abajo: no se lee
        float profundidad = mix(0.65, 0.16, uPbrActivo), wMax = 0.0;
        for (int i = 0; i < 24; i++) wMax = max(wMax, pesos[i]);
        float wMin = max(W_MIN, wMax - profundidad - (uPbrActivo > 0.5 ? 0.42 : 0.0));
        for (int i = 0; i < 24; i++) {
          float w = pesos[i];
          if (w <= wMin) continue;
          vec4 ch = vec4(0.0), np = vec4(0.0), chE, npE;
          vec3 nPertL = vec3(0.0);
          if (tri.y > TRI_MIN) {
            muestraCompleta(float(i), uvY, dxY, dyY, uRuptura, conRelieve, chE, npE);
            ch += chE * tri.y; np += npE * tri.y;
            vec2 g = conRelieve ? (npE.rg * 2.0 - 1.0) * tri.y : vec2(0.0);
            nPertL += vec3(g.x, 0.0, g.y);
          }
          if (tri.x > TRI_MIN) {
            muestraCompleta(float(i), uvX, dxX, dyX, uRuptura, conRelieve, chE, npE);
            ch += chE * tri.x; np += npE * tri.x;
            vec2 g = conRelieve ? (npE.rg * 2.0 - 1.0) * tri.x : vec2(0.0);
            nPertL += vec3(0.0, g.y, g.x);
          }
          if (tri.z > TRI_MIN) {
            muestraCompleta(float(i), uvZ, dxZ, dyZ, uRuptura, conRelieve, chE, npE);
            ch += chE * tri.z; np += npE * tri.z;
            vec2 g = conRelieve ? (npE.rg * 2.0 - 1.0) * tri.z : vec2(0.0);
            nPertL += vec3(g.x, g.y, 0.0);
          }
          #ifdef DETALLE_ROCA
          if (!conRelieve) np = vec4(0.5, 0.5, 0.94, 1.0);
          #else
          np = vec4(0.5, 0.5, 0.90, 1.0);
          #endif

          float score = w + (uPbrActivo > 0.5 ? ch.a * 0.42 : 0.0);
          if (score > maxScore) maxScore = score;
          if (nActivas < 4) {
            cMuestras[nActivas] = vec4(ch.rgb, score);
            nMuestras[nActivas] = vec4(nPertL.x, nPertL.y, nPertL.z, np.b);
            wMuestras[nActivas] = np.a; // guarda AO en wMuestras temporalmente
            nActivas++;
          } else {
            accCol += ch.rgb * w * w;
            accNorm += nPertL * w * w;
            accRough += np.b * w * w;
            accAO += np.a * w * w;
            totW += w * w;
          }
        }

        // Height-Blending real: la textura más alta sobresale con borde natural en lugar de un fundido borroso
        for (int k = 0; k < 4; k++) {
          if (k >= nActivas) break;
          float hw = max(cMuestras[k].a - (maxScore - profundidad), 0.0001);
          hw = hw * hw;
          accCol += cMuestras[k].rgb * hw;
          accNorm += nMuestras[k].xyz * hw;
          accRough += nMuestras[k].w * hw;
          accAO += wMuestras[k] * hw;
          totW += hw;
        }

        vec3 texBase = totW > 0.0 ? accCol / totW : vec3(0.5);
        tNormPert = totW > 0.0 ? accNorm / totW : vec3(0.0);
        tRoughPbr = totW > 0.0 ? clamp(accRough / totW, 0.25, 0.98) : 0.94;
        float aoTex = totW > 0.0 ? clamp(accAO / totW, 0.60, 1.0) : 1.0;

        // Césped: la foto es muy oscura (los huecos entre briznas mandan). Se aclara hacia el verde de las matas de
        // js/pradera.js, para que los claros y la pradera lejana, donde ya no se dibujan matas, no parezcan tierra
        float wHierba = clamp(pesos[0] + pesos[9] * 0.65, 0.0, 1.0);
        if (wHierba > 0.01 && uPbrActivo > 0.5) {
          vec3 oliva = mix(texBase, vec3(0.058, 0.070, 0.028), 0.30) * vec3(1.98, 2.14, 1.38);
          texBase = mix(texBase, oliva, wHierba);
        }

        // Laderas y montañas rocosas: corrige el tono marrón/arena uniforme hacia piedra gris-pizarra húmeda
        // y mezcla parches orgánicos de musgo/hierba oscura en las caras orientadas hacia arriba (normal Y + pendiente)
        float wRocaPared = clamp(pesos[3] + pesos[16] + pesos[17] + pesos[18] + pesos[19] + pesos[20] + pesos[21] + pesos[22], 0.0, 1.0);
        float wRocaOGrava = clamp(wRocaPared + pesos[8] * 0.45, 0.0, 1.0);
        float ladera = smoothstep(0.14, 0.48, 1.0 - abs(nTri.y));
        float noArido = clamp(1.0 - pesos[4] - pesos[5] - pesos[11] - pesos[22], 0.0, 1.0);
        if (uPbrActivo > 0.5 && (wRocaOGrava > 0.04 || (ladera > 0.05 && pesos[2] > 0.08))) {
          float varMin1 = fbmSuelo(qTri * 0.042 + vec2(vPosMundo.y * 0.028, 3.7));
          float varMin2 = ruidoSuelo(qTri * 0.145 - vec2(vPosMundo.y * 0.06, -5.2));
          float lumR = dot(texBase, vec3(0.2126, 0.7152, 0.0722));
          // Piedra gris-pizarra natural con vetas frías y cálidas sutiles (elimina el marrón plano uniforme)
          vec3 pizarraFria = mix(texBase, vec3(lumR), 0.56) * mix(vec3(0.76, 0.82, 0.90), vec3(0.95, 0.96, 0.97), varMin1);
          vec3 pizarraVeta = mix(pizarraFria, pizarraFria * vec3(1.06, 1.02, 0.96), smoothstep(0.55, 0.88, varMin2) * 0.55);
          float fPizarra = clamp((wRocaOGrava * (0.58 + 0.36 * ladera) + pesos[2] * ladera * 0.52) * uHumidoLadera * noArido, 0.0, 0.90);
          texBase = mix(texBase, pizarraVeta, fPizarra);
          tRoughPbr = mix(tRoughPbr, clamp(tRoughPbr * 0.88, 0.64, 0.92), fPizarra * 0.45);

          // Parches orgánicos de musgo y hierba oscura en caras orientadas hacia arriba (repisas y laderas medias)
          float nMusgo1 = fbmSuelo(qTri * 0.11 + vec2(8.3, -4.7));
          float nMusgo2 = ruidoSuelo(qTri * 0.34 - vec2(3.1, 11.4));
          float parcheMusgo = smoothstep(0.32, 0.74, nMusgo1 * 0.68 + nMusgo2 * 0.32);
          float caraArriba = smoothstep(0.46, 0.86, nTri.y + (nMusgo1 - 0.5) * 0.24);
          float bandaLadera = smoothstep(0.08, 0.24, 1.0 - abs(nTri.y)) * (1.0 - smoothstep(0.62, 0.86, 1.0 - abs(nTri.y)));
          float pesoMusgo = clamp(caraArriba * (0.42 + 0.58 * bandaLadera) * parcheMusgo * clamp(wRocaOGrava + pesos[2] * 0.65, 0.0, 1.0) * uHumidoLadera * noArido, 0.0, 0.78);
          if (pesoMusgo > 0.015) {
            vec3 texMusgo = muestraCapa(9.0, uvY * 1.15, dxY, dyY, uRuptura);
            float lumM = dot(texMusgo, vec3(0.2126, 0.7152, 0.0722));
            vec3 musgoOsc = mix(texMusgo, vec3(lumM), 0.18) * mix(vec3(0.66, 0.80, 0.60), vec3(0.84, 0.92, 0.68), nMusgo2);
            texBase = mix(texBase, musgoOsc, pesoMusgo);
            tRoughPbr = mix(tRoughPbr, 0.91, pesoMusgo * 0.65);
          }
        }

        // Roca con nieve (capa 22): acumulación natural de nieve blanca en repisas/caras superiores manteniendo grietas oscuras en vertical
        if (pesos[22] > 0.01 && uPbrActivo > 0.5) {
          float nNieveT = (ruidoSuelo(qTri * 0.35 + 1.9) - 0.5) * 0.22;
          float repisaNieve = smoothstep(0.44, 0.82, nTri.y + nNieveT) * clamp(pesos[22], 0.0, 1.0);
          texBase = mix(texBase, vec3(0.90, 0.94, 0.98), repisaNieve * 0.65);
          tRoughPbr = mix(tRoughPbr, 0.68, repisaNieve * 0.45);
        }

        diffuseColor.rgb *= mix(vec3(0.52), texBase, 0.28 + 0.72 * uPbrActivo);

        // Estratos rocosos, contraste macro de grietas/concavidades y oclusión ambiental de micro-cavidades
        if (uPbrActivo > 0.5) {
          float pesoMacro = max(pared, ladera * 0.82) * (0.45 + 0.55 * wRocaOGrava);
          if (pesoMacro > 0.002) {
            float estrato = 0.84 + 0.24 * smoothstep(-0.38, 0.38, sin(vPosMundo.y * 0.58 + ruidoSuelo(qTri * 0.032) * 5.2)) + 0.07 * sin(vPosMundo.y * 2.15);
            vec2 pMacro = abs(nTri.x) > abs(nTri.z) ? vPosMundo.zy : vPosMundo.xy;
            float macroOnd = fbmSuelo(pMacro * 0.034 + vec2(vPosMundo.x * 0.016 - vPosMundo.z * 0.016, 2.4));
            float grietaMacro = fbmSuelo(vec2(pMacro.x * 0.105 + macroOnd * 1.55, pMacro.y * 0.062 - macroOnd * 1.0) + vec2(7.3, -4.1));
            float fractura = ruidoSuelo(pMacro * 0.26 + vec2(macroOnd * 2.1, -grietaMacro * 1.8));
            float cavidadMacro = mix(0.64, 1.20, smoothstep(0.18, 0.82, macroOnd))
                               * mix(0.68, 1.08, smoothstep(0.12, 0.54, grietaMacro))
                               * mix(0.84, 1.12, smoothstep(0.22, 0.78, fractura));
            diffuseColor.rgb *= mix(1.0, estrato * cavidadMacro, pesoMacro);
          }
          float aoMicro = (0.86 + 0.18 * ruidoSuelo(qTri * 0.65 + 4.2)) * mix(1.0, aoTex, 0.74);
          diffuseColor.rgb *= aoMicro;
        }
        // Variación cromática a gran escala (ruptura de repetición en llanuras y laderas)
        if (uRuptura > 0.5) {
          float mg = ruidoSuelo(qTri * 0.009 + 11.0) * 0.6 + ruidoSuelo(qTri * 0.018 - 4.0) * 0.4;
          vec3 tFrioVar = mix(vec3(0.92, 0.93, 0.95), vec3(0.88, 0.92, 0.97), uHumidoLadera * ladera * 0.65);
          vec3 tCalVar = mix(vec3(1.08, 1.03, 0.94), vec3(1.04, 1.03, 0.98), uHumidoLadera * ladera * 0.65);
          diffuseColor.rgb *= mix(tFrioVar, tCalVar, mg);
        }
        // Praderas y colinas, sobre todo a lo lejos, donde ya no hay matas (js/pradera.js): manchas de pasto seco y frondoso,
        // y matojos con su lado de luz y su lado de sombra. Cada escala se apaga cuando ya no cabe en un píxel
        {
          vec2 pP = vPosMundo.xz;
          vec2 dxP = dFdx(pP), dyP = dFdy(pP);
          float huellaP = max(length(dxP), length(dyP)), distP = max(0.01, length(cameraPosition - vPosMundo));
          float wPrado = clamp(pesos[0] + pesos[1] + pesos[9], 0.0, 1.0);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.42, 1.30, 1.06), pesos[0] * (1.0 - smoothstep(20.0, 90.0, distP))); // de cerca, el césped de la foto a juego con las briznas
          if (wPrado > 0.02) {
            float lejosP = smoothstep(18.0, 110.0, distP);
            vec2 pW = pP + (vec2(ruidoSuelo(pP * 0.021 + 3.7), ruidoSuelo(pP * 0.021 - 8.3)) - 0.5) * 26.0;
            float nA = fbmSuelo(pW * 0.027 + 1.9), nB = fbmSuelo(pW * 0.061 - 4.4) + (ruidoSuelo(pP * 0.31 + 5.3) - 0.5) * 0.30 + (ruidoSuelo(pP * 0.83 - 2.1) - 0.5) * 0.16; // borde deshilachado
            float seca = smoothstep(0.50, 0.74, nA * 0.62 + nB * 0.38 + (1.0 - abs(nTri.y)) * 0.9); // las cuestas escurren y se secan antes
            float frondosa = smoothstep(0.52, 0.76, nB * 0.65 + (1.0 - nA) * 0.35);
            vec3 tonoP = mix(vec3(1.0), vec3(1.62, 1.26, 0.98), seca * 0.8);
            tonoP = mix(tonoP, vec3(0.62, 0.74, 0.66), frondosa * 0.75);
            #ifdef MATAS_SUELO
            vec2 solP = normalize(uDirSol.xz + vec2(0.0001));
            float fA = 1.0 - smoothstep(0.35, 1.0, huellaP * 0.42), fB = 1.0 - smoothstep(0.35, 1.0, huellaP * 0.13);
            float rA = ruidoSuelo(pP * 0.42), rB = ruidoSuelo(pP * 0.13 + 7.7);
            float luzP = (rA - ruidoSuelo(pP * 0.42 + solP * 0.35)) * fA + (rB - ruidoSuelo(pP * 0.13 + 7.7 + solP * 0.35)) * fB;
            float mataP = smoothstep(0.56, 0.80, rA * 0.6 + rB * 0.4) * fA;
            tonoP *= (1.0 + luzP * 0.6) * (1.0 - mataP * 0.30);
            // Matas dibujadas en el suelo, donde acaban las de verdad: cada una se estira hacia el fondo según lo rasante
            // que se mira, así que parece de pie. Base oscura, punta clara
            vec3 haciaP = (vPosMundo - cameraPosition) / distP;
            float cenitP = abs(dot(haciaP, nTri)); // vistas desde arriba serían puntitos: ahí no se pintan
            float matasP = uMatas * smoothstep(70.0, 135.0, distP) * (1.0 - smoothstep(0.30, 0.52, cenitP));
            if (matasP > 0.01) {
              vec2 fondoP = normalize(haciaP.xz + vec2(0.0001)), ladoP = vec2(-fondoP.y, fondoP.x);
              float rasP = max(cenitP, 0.22);
              float finoP = 1.0 - smoothstep(0.35, 1.1, sqrt(length(dxP) * length(dyP)));
              float luzMata = 0.0, hayMata = 0.0;
              for (int k = 0; k < 2; k++) {
                float tamC = k == 0 ? 2.1 : 3.4;
                vec2 cP = pP / tamC + float(k) * vec2(17.3, 9.1), iP = floor(cP);
                vec3 aP = fract(sin(vec3(dot(iP, vec2(127.1, 311.7)), dot(iP, vec2(269.5, 183.3)), dot(iP, vec2(419.2, 371.9)))) * 43758.5453);
                vec2 dP = (fract(cP) - 0.22 - aP.xy * 0.56) * tamC;
                float altoM = (0.34 + 0.42 * aP.z) * (k == 0 ? 1.0 : 1.5), uM = dot(dP, fondoP) * rasP / altoM; // 0 raíz … 1 punta
                float anchoM = altoM * 0.75 * (1.0 - 0.45 * uM);
                float m = smoothstep(-0.12, 0.04, uM) * (1.0 - smoothstep(0.75, 1.05, uM)) * (1.0 - smoothstep(anchoM * 0.55, anchoM, abs(dot(dP, ladoP))));
                m *= step(aP.x * 0.6 + aP.z * 0.4, 0.22 + 0.62 * nB);
                luzMata = mix(luzMata, uM, m); hayMata = max(hayMata, m);
              }
              tonoP *= mix(vec3(1.0), mix(vec3(0.58, 0.60, 0.60), vec3(2.15, 2.25, 1.55), smoothstep(0.05, 0.7, luzMata)), hayMata * matasP * finoP * 0.9);
            }
            #endif
            diffuseColor.rgb *= mix(vec3(1.0), tonoP, wPrado * mix(0.35, 1.0, lejosP));
          }
        }
        // Sombra de los árboles que ya no la proyectan (lejanos; en calidad baja, todos): bajo la copa y estirada desde el sol
        if (uArb.x > 0.5) {
          vec2 uvArb = vPosMundo.xz / (2.0 * uArb.x) + 0.5, gxArb = dFdx(uvArb), gyArb = dFdy(uvArb);
          float vArb = uArb.z * (uArb.y < 1.0 ? 1.0 : smoothstep(uArb.y * 0.82, uArb.y * 1.12, length(cameraPosition - vPosMundo)));
          if (vArb > 0.01) {
            vec2 solArb = uDirSol.xz / max(uDirSol.y, 0.45) / (2.0 * uArb.x);
            float sArb = max(textureGrad(uArbHuella, uvArb, gxArb, gyArb).r * 0.9, max(textureGrad(uArbHuella, uvArb + solArb * 4.5, gxArb, gyArb).r, textureGrad(uArbHuella, uvArb + solArb * 9.0, gxArb, gyArb).r * 0.8));
            diffuseColor.rgb *= 1.0 - 0.70 * sArb * vArb;
          }
        }
        // Arena (o roca) mojada donde llega el agua: más oscura y brillante, con el filo irregular
        tMojado = 0.0;
        float sobreMar = vPosMundo.y - uMar;
        if (sobreMar < 0.7 && sobreMar > -1.2) {
          float tope = 0.16 + 0.2 * ruidoSuelo(q * 0.22);
          tMojado = (1.0 - smoothstep(tope, tope + 0.12, sobreMar)) * smoothstep(-1.2, -0.3, sobreMar);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60, 0.56, 0.52), tMojado);
        }
        if (pared > 0.05) {
          float moja = rocaMojada(vPosMundo) * pared;
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.53, 0.57), moja);
          tMojado = max(tMojado, moja);
        }
        // Sombras de las nubes en movimiento
        if (uSombraNubes > 0.01) {
          vec2 qn = q * 0.0035 + uTiempo * vec2(0.012, 0.005);
          float nn = ruidoSuelo(qn) * 0.55 + ruidoSuelo(qn * 2.3 + 5.1) * 0.3 + ruidoSuelo(qn * 5.2 - 2.7) * 0.15;
          diffuseColor.rgb *= mix(1.0, 0.6, smoothstep(0.5, 0.66, nn) * uSombraNubes);
        }
        // Nubes volumétricas: la sombra real de las nubes del cielo (proyectada desde el sol)
        if (uNubesAW > 0.5) diffuseColor.rgb *= 1.0 - 0.62 * cloudShadow(vPosMundo);
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(mix(0.95, tRoughPbr, uPbrActivo), 0.42, tMojado * 0.62);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef DETALLE_ROCA
      if (uPbrActivo > 0.5) {
        // 1) Normal triplanar real desde uCapasNorm (intensificada desde laderas medias para quitar el aspecto liso)
        vec3 nW = tNormTri;
        float prN = smoothstep(0.12, 0.52, 1.0 - abs(nW.y));
        vec3 pert = tNormPert * mix(0.84, 1.72, prN);
        // 2) Relieve procedural multi-escala (facetas macro + micro-grietas) desde colinas medias hasta acantilados
        float pr = smoothstep(0.15, 0.56, 1.0 - abs(nW.y));
        if (pr > 0.01) {
          bool ejeX = abs(nW.x) > abs(nW.z);
          vec2 pq = (ejeX ? vPosMundo.zy : vPosMundo.xy) * 0.85;
          vec2 dn = pendienteRuido(pq) + 1.35 * pendienteRuido(pq * 2.7 + 3.1), dm = pendienteRuido(pq * 0.26 + vec2(4.1, -2.3));
          vec3 T = ejeX ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), B = vec3(0.0, 1.0, 0.0);
          // Lo que ya no cabe en un píxel se apaga: si no, la roca lejana sale granulada
          float huellaN = max(length(dFdx(vPosMundo)), length(dFdy(vPosMundo)));
          pert += ((T * dn.x + B * dn.y) * 0.50 * (1.0 - smoothstep(0.12, 0.55, huellaN)) + (T * dm.x + B * dm.y) * 0.28 * (1.0 - smoothstep(0.6, 2.2, huellaN))) * pr;
        }
        normal = normalize(normal - mat3(viewMatrix) * pert);
      }
      #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef DETALLE_ROCA
      if (uReboteActivo > 0.5) {
        vec3 nW = tNormTri;
        float contra = clamp(-dot(nW, normalize(uDirSol)), 0.0, 1.0) * smoothstep(0.2, 0.7, 1.0 - abs(nW.y));
        totalEmissiveRadiance += diffuseColor.rgb * uRebote * (0.20 * smoothstep(0.32, 0.78, 1.0 - abs(nW.y)) + contra * 0.62);
      }
      #endif`)
      .replace('#include <fog_fragment>', `#include <fog_fragment>
      {
        if (uNeblinaCalida > 0.001) {
          float dCamB = length(cameraPosition - vPosMundo);
          float fDistB = smoothstep(32.0, 140.0, dCamB);
          float altRelB = smoothstep(5.0, 42.0, vPosMundo.y - uBaseAltura);
          #ifdef USE_FOG
            vec3 colAtm = mix(fogColor, uColorBrumaCalida, 0.32);
          #else
            vec3 colAtm = uColorBrumaCalida;
          #endif
          float brumaC = clamp((fDistB * 0.24 + fDistB * altRelB * 0.22) * uNeblinaCalida, 0.0, 0.42);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, colAtm, brumaC);
          // Fusión gradual de las colinas 3D medias y lejanas con el horizonte brumoso del cielo/skybox
          float fLejosH = smoothstep(72.0, 310.0, dCamB);
          float altHorizH = smoothstep(3.0, 52.0, vPosMundo.y - uBaseAltura);
          float brumaHorizH = clamp(pow(fLejosH, 1.15) * (0.42 + 0.36 * altHorizH) * smoothstep(0.0, 0.38, uNeblinaCalida) * (0.62 + 0.38 * uNeblinaCalida), 0.0, 0.78);
          #ifdef USE_FOG
            vec3 colHorizH = mix(uColorBrumaCalida, fogColor, 0.84);
          #else
            vec3 colHorizH = uColorBrumaCalida;
          #endif
          gl_FragColor.rgb = mix(gl_FragColor.rgb, colHorizH, brumaHorizH);
        }
        #if defined(BORDE_MONTES) && defined(USE_FOG)
          // Sierra del borde (js/montes-borde.js): cuanto más al fondo, más se funde con el cielo, sea cual sea el tamaño del mapa
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 0.62 * smoothstep(0.12, 0.95, length(cameraPosition - vPosMundo) / (uTam * 0.5)));
        #endif
      }`);
  };
  m.customProgramCacheKey = () => 'terreno-triplanar-pbr-28' + (baja ? 'b' : '') + (opts && opts.montes ? 'm' : '');
  return m;
}

// Material PBR triplanar para formaciones rocosas de acantilado (InstancedMesh):
// Comparte EXACTAMENTE las mismas texturas, escala, tintes, relieve normal, rebote solar y bruma que materialTerreno
// para que los contrafuertes y salientes se fundan orgánicamente con la pared de la montaña.
const ESTILO_FORMACION_ID = {
  caliza_estratificada: 0,
  granito_anguloso: 1,
  basalto_columnar: 2,
  volcanica_obsidiana: 3
};

export function materialFormacionAcantilado(terrenoMat, estilo, capaDefecto) {
  const estId = ESTILO_FORMACION_ID[estilo] != null ? ESTILO_FORMACION_ID[estilo] : 1;
  const esObsidiana = estId === 3;
  const esBasalto = estId === 2;
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: esObsidiana ? 0.24 : (esBasalto ? 0.64 : 0.92),
    metalness: esObsidiana ? 0.16 : (esBasalto ? 0.04 : 0.0),
    envMapIntensity: esObsidiana ? 2.15 : (esBasalto ? 1.65 : 1.55)
  });
  const srcU = terrenoMat && terrenoMat.userData && terrenoMat.userData.u;
  if (!srcU) return m;

  const uForm = {
    uEstiloFormacion: { value: estId },
    uCapaRocaDef: { value: capaDefecto != null ? capaDefecto : 16 }
  };
  m.userData.u = srcU;
  m.userData.uFormacion = uForm;

  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, srcU, uForm);
    sh.defines = Object.assign({}, sh.defines, definicionesSuelo(false)); // js/ajustes-grafica.js
    sh.vertexShader = 'varying vec3 vPosMundo;\nvarying vec3 vNormMundo;\n' + sh.vertexShader.replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
      {
        vec4 wpF = vec4(transformed, 1.0);
        vec3 wnF = objectNormal;
        #ifdef USE_INSTANCING
          wpF = instanceMatrix * wpF;
          wnF = mat3(instanceMatrix) * wnF;
        #endif
        vPosMundo = (modelMatrix * wpF).xyz;
        vNormMundo = normalize(mat3(modelMatrix) * wnF);
      }`
    );
    sh.fragmentShader = `varying vec3 vPosMundo; varying vec3 vNormMundo;
      uniform highp sampler2DArray uMezcla;
      uniform float uTam, uRes, uEscala, uTiempo, uSombraNubes, uPbrActivo, uRuptura, uReboteActivo;
      uniform float uNubesAW;
      ${GLSL_SOMBRA_NUBES_AW}
      uniform float uNeblinaCalida, uBaseAltura, uHumidoLadera, uEstiloFormacion, uCapaRocaDef;
      uniform vec3 uDirSol, uRebote, uColorBrumaCalida;
      vec3 tNormPert;
      float tRoughPbr, tMojado;
      ${GLSL_CAPA}
      ${GLSL_MOJADA}
    ` + sh.fragmentShader
      .replace('#include <map_fragment>', `
      tNormPert = vec3(0.0);
      tRoughPbr = 0.90;
      {
        vec2 q = vPosMundo.xz;
        vec2 ruido = (vec2(ruidoSuelo(q * 0.21), ruidoSuelo(q * 0.21 + 17.3)) - 0.5) * uRuptura;
        vec2 su = (q + uTam * 0.5) / uTam * (uRes - 1.0) / uRes + 0.5 / uRes + ruido * 1.4 / uRes;
        vec4 w0 = texture(uMezcla, vec3(su, 0.0));
        vec4 w4 = texture(uMezcla, vec3(su, 4.0));
        vec4 w5 = texture(uMezcla, vec3(su, 5.0));

        // Muestreamos únicamente las capas de roca presentes en la pared del acantilado (3 y 16..22)
        // para que nunca se filtre césped o tierra del valle sobre las caras del contrafuerte.
        float rCapas[8];
        float rPesos[8];
        rCapas[0] = 3.0;  rPesos[0] = w0.a;
        rCapas[1] = 16.0; rPesos[1] = w4.r;
        rCapas[2] = 17.0; rPesos[2] = w4.g;
        rCapas[3] = 18.0; rPesos[3] = w4.b;
        rCapas[4] = 19.0; rPesos[4] = w4.a;
        rCapas[5] = 20.0; rPesos[5] = w5.r;
        rCapas[6] = 21.0; rPesos[6] = w5.g;
        rCapas[7] = 22.0; rPesos[7] = w5.b;

        float sumR = rPesos[0] + rPesos[1] + rPesos[2] + rPesos[3] + rPesos[4] + rPesos[5] + rPesos[6] + rPesos[7];
        float wDef = max(0.0, 0.35 - sumR);
        float totR = sumR + wDef;

        vec3 nW = normalize(vNormMundo);
        // En el canto de una repisa la normal suavizada mira a otro lado que la cara: manda la cara, o la foto se estira
        vec3 nGeo = normalize(cross(dFdx(vPosMundo), dFdy(vPosMundo)));
        nGeo *= sign(dot(nGeo, nW) + 1e-5);
        vec3 tri = pow(abs(normalize(mix(nW, nGeo, smoothstep(0.05, 0.25, 1.0 - dot(nW, nGeo))))), vec3(4.0));
        tri /= max(1e-4, tri.x + tri.y + tri.z);

        float escPared = uEscala * 1.38;
        vec2 uvY = q / escPared;
        vec2 uvX = vPosMundo.zy / escPared;
        vec2 uvZ = vPosMundo.xy / escPared;
        vec2 dxY = dFdx(uvY), dyY = dFdy(uvY);
        vec2 dxX = dFdx(uvX), dyX = dFdy(uvX);
        vec2 dxZ = dFdx(uvZ), dyZ = dFdy(uvZ);

        vec3 accCol = vec3(0.0);
        vec3 accNorm = vec3(0.0);
        float accRough = 0.0;
        float accAO = 0.0;
        float totW = 0.0;

        float maxScore = -1.0;
        highp vec4 cMuestras[4];
        highp vec4 nMuestras[4];
        highp float wMuestras[4];
        int nActivas = 0;

        #ifdef RELIEVE_SUELO
        bool conRelieve = uPbrActivo > 0.5;
        #else
        const bool conRelieve = false;
        #endif
        for (int idx = 0; idx < 9; idx++) {
          float capa = idx < 8 ? rCapas[idx] : uCapaRocaDef;
          float w = (idx < 8 ? rPesos[idx] : wDef) / max(0.0001, totR);
          if (w <= 0.02) continue;
          vec4 ch = vec4(0.0), np = vec4(0.0), chE, npE;
          vec3 nPertL = vec3(0.0);
          if (tri.y > 0.02) {
            muestraCompleta(capa, uvY, dxY, dyY, uRuptura, conRelieve, chE, npE);
            ch += chE * tri.y; np += npE * tri.y;
            vec2 g = conRelieve ? (npE.rg * 2.0 - 1.0) * tri.y : vec2(0.0);
            nPertL += vec3(g.x, 0.0, g.y);
          }
          if (tri.x > 0.02) {
            muestraCompleta(capa, uvX, dxX, dyX, uRuptura, conRelieve, chE, npE);
            ch += chE * tri.x; np += npE * tri.x;
            vec2 g = conRelieve ? (npE.rg * 2.0 - 1.0) * tri.x : vec2(0.0);
            nPertL += vec3(0.0, g.y, g.x);
          }
          if (tri.z > 0.02) {
            muestraCompleta(capa, uvZ, dxZ, dyZ, uRuptura, conRelieve, chE, npE);
            ch += chE * tri.z; np += npE * tri.z;
            vec2 g = conRelieve ? (npE.rg * 2.0 - 1.0) * tri.z : vec2(0.0);
            nPertL += vec3(g.x, g.y, 0.0);
          }
          if (!conRelieve) np = vec4(0.5, 0.5, 0.94, 1.0);

          float score = w + (uPbrActivo > 0.5 ? ch.a * 0.42 : 0.0);
          if (score > maxScore) maxScore = score;
          if (nActivas < 4) {
            cMuestras[nActivas] = vec4(ch.rgb, score);
            nMuestras[nActivas] = vec4(nPertL.x, nPertL.y, nPertL.z, np.b);
            wMuestras[nActivas] = np.a;
            nActivas++;
          } else {
            accCol += ch.rgb * w * w;
            accNorm += nPertL * w * w;
            accRough += np.b * w * w;
            accAO += np.a * w * w;
            totW += w * w;
          }
        }

        float profundidad = mix(0.65, 0.16, uPbrActivo);
        for (int k = 0; k < 4; k++) {
          if (k >= nActivas) break;
          float hw = max(cMuestras[k].a - (maxScore - profundidad), 0.0001);
          hw = hw * hw;
          accCol += cMuestras[k].rgb * hw;
          accNorm += nMuestras[k].xyz * hw;
          accRough += nMuestras[k].w * hw;
          accAO += wMuestras[k] * hw;
          totW += hw;
        }

        vec3 texBase = totW > 0.0 ? accCol / totW : vec3(0.5);
        tNormPert = totW > 0.0 ? accNorm / totW : vec3(0.0);
        tRoughPbr = totW > 0.0 ? clamp(accRough / totW, 0.25, 0.98) : 0.92;
        float aoTex = totW > 0.0 ? clamp(accAO / totW, 0.62, 1.0) : 1.0;

        // Igualar exactamente el balance mineral gris-pizarra y parches de musgo superior del acantilado
        if (uPbrActivo > 0.5) {
          float varMineral = fbmSuelo(vPosMundo.xy * 0.045 + vec2(vPosMundo.z * 0.035, 3.7));
          float lumF = dot(texBase, vec3(0.2126, 0.7152, 0.0722));
          vec3 pizarraF = mix(texBase, vec3(lumF), 0.52) * mix(vec3(0.78, 0.84, 0.92), vec3(0.96, 0.97, 0.98), varMineral);
          float wNevadaF = (rPesos[7] + (uCapaRocaDef > 21.5 ? wDef : 0.0)) / max(0.0001, totR);
          texBase = mix(texBase, pizarraF, uHumidoLadera * (1.0 - clamp(wNevadaF, 0.0, 1.0)) * 0.82);

          // Musgo orgánico en las caras superiores de los contrafuertes
          float nMusgoF = fbmSuelo(q * 0.14 + vec2(6.1, -3.9));
          float repisaMusgoF = smoothstep(0.48, 0.86, nW.y + (nMusgoF - 0.5) * 0.25) * smoothstep(0.30, 0.72, nMusgoF) * uHumidoLadera * (1.0 - clamp(wNevadaF, 0.0, 1.0));
          if (repisaMusgoF > 0.02) {
            vec3 texMusgoF = muestraCapa(9.0, uvY * 1.2, dxY, dyY, uRuptura) * vec3(0.74, 0.86, 0.64);
            texBase = mix(texBase, texMusgoF, repisaMusgoF * 0.68);
            tRoughPbr = mix(tRoughPbr, 0.90, repisaMusgoF * 0.55);
          }
          if (wNevadaF > 0.02) {
            float nNieveF = (ruidoSuelo(q * 0.35 + 1.9) - 0.5) * 0.22;
            float repisaNieveF = smoothstep(0.42, 0.80, nW.y + nNieveF) * clamp(wNevadaF, 0.0, 1.0);
            texBase = mix(texBase, vec3(0.90, 0.94, 0.98), repisaNieveF * 0.68);
            tRoughPbr = mix(tRoughPbr, 0.68, repisaNieveF * 0.45);
          }
        }

        // Carácter geológico según el tipo de formación elegido
        if (uEstiloFormacion > 1.5 && uEstiloFormacion < 2.5) {
          // Basalto columnar: prismas oscuros gris-pizarra con rugosidad más compacta
          float lumB = dot(texBase, vec3(0.2126, 0.7152, 0.0722));
          vec3 basalto = mix(texBase, vec3(lumB), 0.55) * vec3(0.58, 0.60, 0.67);
          texBase = mix(texBase, basalto, 0.78);
          tRoughPbr = clamp(tRoughPbr * 0.68, 0.44, 0.74);
        } else if (uEstiloFormacion > 2.5) {
          // Roca volcánica / obsidiana: oscura, vítrea y de baja rugosidad con aristas brillantes
          float lumO = dot(texBase, vec3(0.2126, 0.7152, 0.0722));
          vec3 obsidiana = mix(texBase, vec3(lumO), 0.70) * vec3(0.32, 0.33, 0.39);
          texBase = mix(texBase, obsidiana, 0.86);
          tRoughPbr = clamp(0.18 + (tRoughPbr - 0.5) * 0.22, 0.16, 0.30);
        }

        diffuseColor.rgb *= mix(vec3(0.52), texBase, 0.28 + 0.72 * uPbrActivo);

        if (uPbrActivo > 0.5) {
          float estrato = 0.84 + 0.24 * smoothstep(-0.38, 0.38, sin(vPosMundo.y * 0.58 + ruidoSuelo(q * 0.032) * 5.2)) + 0.07 * sin(vPosMundo.y * 2.15);
          if (uEstiloFormacion < 0.5) {
            // Caliza estratificada: capas horizontales más definidas
            float capaCaliza = 0.84 + 0.22 * smoothstep(-0.25, 0.25, sin(vPosMundo.y * 1.35 + ruidoSuelo(q * 0.04) * 3.5)) + 0.07 * sin(vPosMundo.y * 3.8);
            estrato = mix(estrato, capaCaliza, 0.65);
          } else if (uEstiloFormacion > 1.5 && uEstiloFormacion < 2.5) {
            // Basalto columnar: grietas verticales en lugar de estratos horizontales
            float estriaV = 0.92 + 0.10 * sin((vPosMundo.x + vPosMundo.z) * 1.85);
            estrato = mix(estrato, estriaV, 0.55);
          }
          vec2 pMacro = abs(vNormMundo.x) > abs(vNormMundo.z) ? vPosMundo.zy : vPosMundo.xy;
          float macroOnd = fbmSuelo(pMacro * 0.034 + vec2(vPosMundo.x * 0.016 - vPosMundo.z * 0.016, 2.4));
          float grietaMacro = fbmSuelo(vec2(pMacro.x * 0.105 + macroOnd * 1.55, pMacro.y * 0.062 - macroOnd * 1.0) + vec2(7.3, -4.1));
          float cavidadMacro = mix(0.64, 1.20, smoothstep(0.18, 0.82, macroOnd))
                             * mix(0.68, 1.08, smoothstep(0.12, 0.54, grietaMacro));
          diffuseColor.rgb *= estrato * cavidadMacro;
          float aoMicro = (0.87 + 0.17 * ruidoSuelo(q * 0.65 + 4.2)) * mix(1.0, aoTex, 0.72);
          diffuseColor.rgb *= aoMicro;
        }
        if (uRuptura > 0.5) {
          float mg = ruidoSuelo(q * 0.009 + 11.0) * 0.6 + ruidoSuelo(q * 0.018 - 4.0) * 0.4;
          diffuseColor.rgb *= mix(vec3(0.90, 0.92, 0.96), vec3(1.05, 1.03, 0.96), mg);
        }
        tMojado = rocaMojada(vPosMundo);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.53, 0.57), tMojado);
        if (uSombraNubes > 0.01) {
          vec2 qn = q * 0.0035 + uTiempo * vec2(0.012, 0.005);
          float nn = ruidoSuelo(qn) * 0.55 + ruidoSuelo(qn * 2.3 + 5.1) * 0.3 + ruidoSuelo(qn * 5.2 - 2.7) * 0.15;
          diffuseColor.rgb *= mix(1.0, 0.6, smoothstep(0.5, 0.66, nn) * uSombraNubes);
        }
        // Nubes volumétricas: la sombra real de las nubes del cielo (proyectada desde el sol)
        if (uNubesAW > 0.5) diffuseColor.rgb *= 1.0 - 0.62 * cloudShadow(vPosMundo);
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(uEstiloFormacion > 2.5 ? 0.26 : 0.92, tRoughPbr, uPbrActivo) * (1.0 - 0.45 * tMojado);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef DETALLE_ROCA
      if (uPbrActivo > 0.5) {
        float escNorm = uEstiloFormacion > 2.5 ? 0.68 : 1.62;
        vec3 pert = tNormPert * escNorm;
        vec3 nW = normalize(vNormMundo);
        float pr = smoothstep(0.14, 0.56, 1.0 - abs(nW.y));
        if (pr > 0.01) {
          bool ejeX = abs(nW.x) > abs(nW.z);
          vec2 pq = (ejeX ? vPosMundo.zy : vPosMundo.xy) * 0.85;
          vec2 dn = pendienteRuido(pq) + 1.35 * pendienteRuido(pq * 2.7 + 3.1), dm = pendienteRuido(pq * 0.26 + vec2(4.1, -2.3));
          vec3 T = ejeX ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), B = vec3(0.0, 1.0, 0.0);
          float fMicro = uEstiloFormacion > 2.5 ? 0.20 : 0.48;
          float fMacro = uEstiloFormacion > 2.5 ? 0.10 : 0.26;
          pert += ((T * dn.x + B * dn.y) * fMicro + (T * dm.x + B * dm.y) * fMacro) * pr;
        }
        normal = normalize(normal - mat3(viewMatrix) * pert);
      }
      #endif`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #ifdef DETALLE_ROCA
      {
        // Suelo mínimo de luz ambiental/IBL en caras en sombra del acantilado conservando el relieve del normalMap
        vec3 nPertW = normalize((vec4(geometryNormal, 0.0) * viewMatrix).xyz);
        float relieveSky = clamp(0.56 + 0.44 * (nPertW.y * 0.68 + 0.32), 0.36, 1.12);
        float relieveFacet = 0.86 + 0.24 * clamp(dot(nPertW, normalize(vec3(0.45, 0.75, -0.48))) * 0.5 + 0.5, 0.0, 1.0);
        float facRelieve = relieveSky * relieveFacet;
        vec3 cieloRef = vec3(0.24, 0.28, 0.34);
        #if ( NUM_HEMI_LIGHTS > 0 )
          cieloRef = max(hemisphereLights[ 0 ].skyColor * 0.55 + hemisphereLights[ 0 ].groundColor * 0.45, vec3(0.05));
        #endif
        float luzDirL = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
        float enSombra = 1.0 - smoothstep(0.02, 0.32, luzDirL);
        vec3 pisoAmb = cieloRef * (0.50 * facRelieve);
        irradiance = max(irradiance, pisoAmb * (0.65 + 0.35 * enSombra));
        iblIrradiance = max(iblIrradiance, pisoAmb * (0.40 + 0.34 * enSombra));
      }
      #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef DETALLE_ROCA
      if (uReboteActivo > 0.5) {
        vec3 nW = normalize(vNormMundo);
        vec3 nPertReb = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
        float relReb = clamp(0.62 + 0.48 * (nPertReb.y * 0.55 + 0.45), 0.45, 1.15);
        float contra = clamp(-dot(nPertReb, normalize(uDirSol)), 0.0, 1.0) * smoothstep(0.2, 0.7, 1.0 - abs(nW.y));
        totalEmissiveRadiance += diffuseColor.rgb * uRebote * relReb * (0.20 * smoothstep(0.32, 0.78, 1.0 - abs(nW.y)) + contra * 0.62);
      }
      #endif`)
      .replace('#include <fog_fragment>', `#include <fog_fragment>
      {
        if (uNeblinaCalida > 0.001) {
          float dCamB = length(cameraPosition - vPosMundo);
          float fDistB = smoothstep(32.0, 140.0, dCamB);
          float altRelB = smoothstep(5.0, 42.0, vPosMundo.y - uBaseAltura);
          #ifdef USE_FOG
            vec3 colAtm = mix(fogColor, uColorBrumaCalida, 0.32);
          #else
            vec3 colAtm = uColorBrumaCalida;
          #endif
          float brumaC = clamp((fDistB * 0.24 + fDistB * altRelB * 0.22) * uNeblinaCalida, 0.0, 0.42);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, colAtm, brumaC);
          // Fusión gradual de contrafuertes y montañas lejanas con el horizonte brumoso del cielo/skybox
          float fLejosH = smoothstep(72.0, 310.0, dCamB);
          float altHorizH = smoothstep(3.0, 52.0, vPosMundo.y - uBaseAltura);
          float brumaHorizH = clamp(pow(fLejosH, 1.15) * (0.42 + 0.36 * altHorizH) * smoothstep(0.0, 0.38, uNeblinaCalida) * (0.62 + 0.38 * uNeblinaCalida), 0.0, 0.78);
          #ifdef USE_FOG
            vec3 colHorizH = mix(uColorBrumaCalida, fogColor, 0.84);
          #else
            vec3 colHorizH = uColorBrumaCalida;
          #endif
          gl_FragColor.rgb = mix(gl_FragColor.rgb, colHorizH, brumaHorizH);
        }
      }`);
  };
  m.customProgramCacheKey = () => 'formacion-acantilado-pbr-11-' + estId;
  return m;
}

// --- Caminos: pesos de cada superficie por vértice (aPesosA/aPesosB, en el orden de Escenario.TIPOS_CAMINO, así la
// transición entre tramos se interpola bien), aExtra.y = línea blanca, aExtra.z = opacidad (borde difuminado), aExtra.w = ancho en metros
// La tierra que asoma entre las piedras y en los bordes: la del suelo de cada bioma. [capa, tinte]
const TIERRA_CAMINO = { desierto: [4, [0.94, 0.90, 0.84]], nevado: [5, [0.80, 0.82, 0.86]], volcanico: [10, [0.92, 0.90, 0.88]] }, TIERRA_NORMAL = [2, [1, 1, 1]];
export const capaTierraCamino = bioma => (TIERRA_CAMINO[bioma] || TIERRA_NORMAL)[0];
export function setTierraCamino(m, bioma) { const [capa, tinte] = TIERRA_CAMINO[bioma] || TIERRA_NORMAL; m.userData.u.uTierra.value.set(tinte[0], tinte[1], tinte[2], capa); }
export function materialCamino(suelos) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, alphaHash: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const capas = E.TIPOS_CAMINO.map(t => capaCamino(t[0])).concat([0]).slice(0, 8);
  const u = { uRuido: { value: texturaRuido() }, uCapas: { value: suelos.capas }, uCapasNorm: { value: suelos.normales }, uCapaTipo: { value: capas }, uRuptura: { value: 1 }, uAlto: { value: new THREE.Vector2(0.26, 3.1) }, uTierra: { value: new THREE.Vector4(1, 1, 1, 2) } }; // uAlto: de la altura de la foto a 0–1
  m.userData.u = u;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = `attribute vec4 aPesosA; attribute vec4 aPesosB; attribute vec4 aExtra; varying vec4 vPa; varying vec4 vPb; varying vec4 vExtra; varying vec2 vUvCam; varying vec3 vPosCam;
    ` + sh.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vPa = aPesosA; vPb = aPesosB; vExtra = aExtra; vUvCam = uv;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vPosCam = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec4 vPa; varying vec4 vPb; varying vec4 vExtra; varying vec2 vUvCam; varying vec3 vPosCam;
      uniform highp float uCapaTipo[8];
      uniform highp float uRuptura;
      uniform vec2 uAlto;
      uniform highp vec4 uTierra; // tinte y capa de la tierra que asoma
      vec2 cNormPert;
      float cRoughPbr;
      float cPesoTierra;
      float cCharco;
      ${GLSL_CAPA}
    ` + sh.fragmentShader
      .replace('#include <map_fragment>', `
        cNormPert = vec2(0.0);
        cRoughPbr = 0.90;
        cPesoTierra = 0.0;
        cCharco = 0.0;
        {
          highp float pw[8];
          pw[0] = vPa.x; pw[1] = vPa.y; pw[2] = vPa.z; pw[3] = vPa.w;
          pw[4] = vPb.x; pw[5] = vPb.y; pw[6] = vPb.z; pw[7] = vPb.w;
          vec3 acc = vec3(0.0); float accH = 0.0; vec2 accN = vec2(0.0); float accR = 0.0; float accAO = 0.0; float tot = 0.0; float suelto = 0.0, pesoGrava = 0.0;
          vec2 cdx = dFdx(vUvCam), cdy = dFdy(vUvCam);
          for (int i = 0; i < 8; i++) {
            if (pw[i] > 0.01) {
              float capI = uCapaTipo[i];
              vec4 ch, np;
              muestraCompleta(capI, vUvCam, cdx, cdy, uRuptura, true, ch, np);
              acc += ch.rgb * pw[i];
              accH += ch.a * pw[i];
              accN += (np.rg * 2.0 - 1.0) * pw[i];
              accR += np.b * pw[i];
              accAO += np.a * pw[i];
              if (abs(capI - 14.0) < 0.5 || abs(capI - 2.0) < 0.5) cPesoTierra += pw[i];
              if (capI > 12.5 && capI < 14.5 || abs(capI - 7.0) < 0.5) suelto += pw[i]; // tierra, grava y barro
              if (abs(capI - 13.0) < 0.5) pesoGrava += pw[i];
              tot += pw[i];
            }
          }
          vec3 colCam = tot > 0.0 ? acc / tot : vec3(0.5);
          float fusion = max(0.0, -vExtra.y);
          float hPiedra = tot > 0.0 ? accH / tot : 0.5;
          cNormPert = tot > 0.0 ? accN / tot : vec2(0.0);
          cRoughPbr = tot > 0.0 ? clamp(accR / tot, 0.35, 0.98) : 0.90;
          float aoCam = tot > 0.0 ? clamp(accAO / tot, 0.58, 1.0) : 1.0;
          cPesoTierra = tot > 0.0 ? clamp(cPesoTierra / tot, 0.0, 1.0) : 0.0;
          float alfa = vExtra.z;

          // Detalle cercano en caminos de tierra: variación cromática orgánica, huellas/humedad y gravilla fina
          if (cPesoTierra > 0.02) {
            vec2 wp = vPosCam.xz;
            float manchaHum = fbmSuelo(wp * 0.34 + vec2(3.7, -8.1));
            float rodada = smoothstep(0.10, 0.72, abs(vExtra.x));
            // Parches de gravilla fina (capa 8 a mayor frecuencia) repartidos con ruido natural
            float nGrav = fbmSuelo(wp * 0.95 - vec2(5.4, 2.8));
            float gravMask = smoothstep(0.36, 0.74, nGrav + rodada * 0.22) * cPesoTierra;
            vec2 uvGrav = vUvCam * 2.15;
            vec4 chGrav, npGrav;
            muestraCompleta(8.0, uvGrav, cdx * 2.15, cdy * 2.15, uRuptura, true, chGrav, npGrav);
            // Granos individuales de piedrecilla clara y tierra húmeda oscura
            float granoFino = ruidoSuelo(wp * 11.5 + vec2(1.9, -4.3));
            float piedrecilla = smoothstep(0.70, 0.92, granoFino) * (0.45 + 0.55 * gravMask);
            vec3 tierraVar = colCam * mix(vec3(0.76, 0.74, 0.72), vec3(1.16, 1.11, 1.04), manchaHum);
            tierraVar *= mix(1.06, 0.88, rodada * 0.65);
            tierraVar = mix(tierraVar, chGrav.rgb * vec3(0.92, 0.90, 0.86), gravMask * 0.44);
            tierraVar = mix(tierraVar, tierraVar * 1.24 + vec3(0.05, 0.048, 0.044), piedrecilla * 0.48 * cPesoTierra);
            colCam = mix(colCam, tierraVar, cPesoTierra);
            cNormPert = mix(cNormPert, cNormPert * 1.35 + (npGrav.rg * 2.0 - 1.0) * (0.45 + 0.55 * gravMask), cPesoTierra);
            cRoughPbr = mix(cRoughPbr, mix(0.95, 0.78, gravMask * 0.6 + piedrecilla * 0.4), cPesoTierra);
            aoCam = mix(aoCam, aoCam * mix(0.84, 1.06, chGrav.a * 0.55 + granoFino * 0.45), cPesoTierra);
          }

          // Piedra colocada: tono distinto por zonas, para que la foto no se note repetida
          if (vExtra.x > -0.5 && suelto < 0.5) colCam *= mix(vec3(0.82, 0.83, 0.84), vec3(1.15, 1.12, 1.06), fbmSuelo(vPosCam.xz * 0.21 + 6.3)) * mix(1.06, 0.88, smoothstep(0.35, 0.95, vExtra.x));
          // Tierra, grava y barro: dos rodadas hundidas, con charcos a trozos, y hierba en medio donde nadie pisa
          if (vExtra.x > -0.5 && suelto > 0.02) {
            vec2 wr = vPosCam.xz;
            float nR = fbmSuelo(wr * 0.37 + vec2(8.2, 1.7)), nL = fbmSuelo(wr * 0.13 - vec2(3.9, 6.4));
            float dEje = vExtra.x * vExtra.w * 0.5 + (nR - 0.5) * 0.34, carro = smoothstep(1.9, 2.6, vExtra.w) * suelto; // metros al eje; por una senda estrecha no pasan carros
            float rod = (1.0 - smoothstep(0.10, 0.34, abs(dEje - max(0.72, vExtra.w * 0.2)))) * carro * smoothstep(0.10, 0.36, nL);
            colCam *= mix(vec3(1.0), vec3(0.60, 0.57, 0.54), rod);
            float charco = smoothstep(0.55, 0.9, rod) * smoothstep(0.71, 0.77, ruidoSuelo(wr * 0.55 + vec2(1.3, 9.6)) - hPiedra * 0.06) * (suelto - pesoGrava); // la grava drena
            colCam *= mix(1.0, 0.48, charco);
            cRoughPbr = mix(cRoughPbr, 0.12, charco);
            cNormPert *= 1.0 - charco * 0.92;
            cCharco = charco;
            float medio = (1.0 - smoothstep(0.12, 0.42, dEje + (ruidoSuelo(wr * 3.1) - 0.5) * 0.30)) * carro * smoothstep(0.40, 0.58, nL);
            if (medio > 0.02 && uTierra.w < 2.5) { // en la nieve, la arena y la ceniza no crece
              vec3 hierbaMedio = muestraCapa(0.0, wr * 0.25, dFdx(wr) * 0.25, dFdy(wr) * 0.25, 0.0) * vec3(1.45, 1.30, 1.05);
              colCam = mix(colCam, hierbaMedio, smoothstep(0.25, 0.75, medio + (0.5 - hPiedra) * 0.35) * 0.9);
            }
          }

          // Bordes orgánicos e irregulares en caminos naturales (empedrado, adoquín, grava, tierra):
          // las losas sobresalen con ruido y mapa de altura mientras los huecos ceden a la tierra/gravilla inferior
          if (fusion > 0.01 && vExtra.x > -0.5) {
            // Fundido con el terreno: la tierra sube y tapa las juntas, luego las piedras bajas, y solo asoman las altas; fuera del
            // borde quedan piedras sueltas. donde: metros desde el borde (negativo, dentro)
            vec2 wf = vPosCam.xz;
            float donde = (vExtra.x - 1.0) * vExtra.w * 0.5;
            float nA = fbmSuelo(wf * 0.17 + vec2(2.6, 9.4)), nM = fbmSuelo(wf * 0.62 + vec2(4.1, -7.3)), nF = ruidoSuelo(wf * 2.6 + vec2(-2.9, 6.1));
            float dentro = min(2.2, vExtra.w * 0.5);
            float tapa = smoothstep(-dentro, 1.0, donde + (nM - 0.5) * 3.4 * fusion + (nF - 0.5) * 0.7);
            tapa = max(tapa, smoothstep(0.44, 0.62, nA + (nM - 0.5) * 0.55) * (uTierra.w > 4.5 && uTierra.w < 5.5 ? 0.42 : 0.86) * fusion); // calvas de tierra por el medio; en la nieve, menos: se perdería el camino
            float alto = clamp((hPiedra - uAlto.x) * uAlto.y, 0.0, 1.0), corte = tapa * 1.2 - 0.1;
            float asoma = smoothstep(corte - 0.07, corte + 0.07, alto + (nF - 0.5) * 0.16);
            float suelo = 1.0 - smoothstep(0.60, 0.74, tapa + (nF - 0.5) * 0.3 + (nM - 0.5) * 0.45); // más allá, el propio terreno
            vec3 tierraF = muestraCapa(uTierra.w, wf * 0.25, dFdx(wf) * 0.25, dFdy(wf) * 0.25, uRuptura) * uTierra.rgb * mix(0.72, 1.08, nM);
            float hundida = mix(1.0, smoothstep(-0.02, 0.34, alto - corte) * 0.5 + 0.5, smoothstep(0.02, 0.2, tapa)); // sombra donde la piedra entra en la tierra
            colCam = mix(tierraF * mix(1.0, 0.82, smoothstep(0.2, 0.0, abs(alto - corte))), colCam * hundida, asoma);
            cNormPert *= mix(0.25, 1.0, asoma);
            cRoughPbr = mix(0.96, cRoughPbr, asoma);
            aoCam = mix(1.0, aoCam, asoma);
            alfa *= max(asoma, suelo);
          } else if (vExtra.x > -0.5 && vExtra.y < 0.01 && uRuptura > 0.5) {
            float nB = fbmSuelo(vPosCam.xz * 0.72 + vec2(4.1, -7.3));
            float nF = ruidoSuelo(vPosCam.xz * 2.25 + vec2(-2.9, 6.1));
            float borde = vExtra.x + (nB - 0.5) * mix(0.36, 0.62, suelto) + (nF - 0.5) * mix(0.14, 0.24, suelto) - (hPiedra - 0.48) * 0.30;
            float polvo = smoothstep(0.66, 1.06, borde) * 0.52;
            vec3 tierraBorde = muestraCapa(uTierra.w, vPosCam.xz * 0.25, cdx * 0.5, cdy * 0.5, uRuptura) * uTierra.rgb;
            colCam = mix(colCam, tierraBorde, polvo);
            float mascaraBorde = 1.0 - smoothstep(0.84, 1.12, borde);
            alfa *= mascaraBorde;
          }
          diffuseColor.rgb *= colCam * mix(1.0, aoCam, 0.65);
          diffuseColor.a *= alfa;
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = cRoughPbr;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          // Micro-relieve PBR real + grano fino de gravilla a ras de suelo (especialmente visible en modo Paseo)
          float escCam = mix(1.22, 1.85, cPesoTierra);
          vec3 pertW = vec3(cNormPert.x, 0.0, cNormPert.y) * escCam;
          if (cPesoTierra > 0.02) {
            vec2 gp = vPosCam.xz * 5.8;
            vec2 dG = pendienteRuido(gp) * 0.62 + pendienteRuido(gp * 2.6 + vec2(4.3, -2.1)) * 0.988;
            pertW += vec3(dG.x, 0.0, dG.y) * 0.42 * cPesoTierra * (1.0 - cCharco);
          }
          normal = normalize(normal - mat3(viewMatrix) * pertW);
        }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86), clamp(vExtra.y, 0.0, 1.0));');
  };
  m.customProgramCacheKey = () => 'camino-capas-11';
  return m;
}
export const escalaCamino = tipo => (CAPA_CAMINO[tipo] || CAPA_CAMINO.tierra)[1];
export const capaCamino = tipo => (CAPA_CAMINO[tipo] || CAPA_CAMINO.tierra)[0];

// UV en metros para formas básicas (proyección según la normal de cada cara): la textura no se estira con el tamaño
// También genera uv2 para que aoMap funcione en Three.js.
export function uvEnMetros(geo, metros) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  if (!p || !n) return geo;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let a, b;
    if (ay >= ax && ay >= az) { a = p.getX(i); b = p.getZ(i); } else if (ax >= az) { a = p.getZ(i); b = p.getY(i); } else { a = p.getX(i); b = p.getY(i); }
    uv[i * 2] = a / metros; uv[i * 2 + 1] = b / metros;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv), 2));
  return geo;
}
