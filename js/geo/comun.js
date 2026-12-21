// Utilidades, texturas PBR cacheadas y geometrías auxiliares compartidas por los módulos de js/geo/
import * as THREE from 'three';

export const E = typeof window !== 'undefined' ? window.Escenario : null;
export const _rutaMundosGeo = r => (typeof r === 'string' && r && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(r) ? (globalThis.MUNDOS_BASE || '') : '') + r;

// Texturas PBR fotorrealistas de musgo y hiedra colgante (cacheadas globalmente para ruinas, monolitos y monumentos)
let _TEX_MUSGO_CACHE = null;
export function _texturasMusgoReal() {
  if (_TEX_MUSGO_CACHE) return _TEX_MUSGO_CACHE;
  const loader = new THREE.TextureLoader();
  const cargar = (ruta, srgb, repetir) => {
    const t = loader.load(_rutaMundosGeo(ruta));
    t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repetir) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
    } else {
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    }
    return t;
  };
  _TEX_MUSGO_CACHE = {
    parche: cargar('assets/texturas/musgo/musgo_parche.webp', true, false),
    parcheN: cargar('assets/texturas/musgo/musgo_parche_n.jpg', false, false),
    pbr: cargar('assets/texturas/musgo/musgo_pbr.jpg', true, true),
    pbrN: cargar('assets/texturas/musgo/musgo_pbr_n.jpg', false, true),
    hiedra: cargar('assets/texturas/musgo/hiedra_colgante.webp', true, false),
    hiedraN: cargar('assets/texturas/musgo/hiedra_colgante_n.jpg', false, false)
  };
  return _TEX_MUSGO_CACHE;
}

export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

// Proyecta UVs en metros según la normal de cada vértice y garantiza uv2 + color blanco (para Poly Haven PBR y materialRoca)
export function prepararGeoDetalle(geo, metros, brillo) {
  const p = geo.attributes.position;
  if (!p) return geo;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const esc = Math.max(0.4, metros || 2.0);
  const uv = new Float32Array(p.count * 2);
  const col = new Float32Array(p.count * 3);
  const b = brillo == null ? 0.92 : brillo;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = px / esc; v = pz / esc; }
    else if (ax >= az) { u = pz / esc; v = py / esc; }
    else { u = px / esc; v = py / esc; }
    uv[i * 2] = u; uv[i * 2 + 1] = v;
    col[i * 3] = b; col[i * 3 + 1] = b * 0.99; col[i * 3 + 2] = b * 0.97;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv), 2));
  if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// Igual que prepararGeoDetalle pero añade oscurecimiento orgánico de suciedad/musgo en la base donde la piedra toca el suelo
export function prepararGeoBaseMusgo(geo, metros, brillo, yOffset, alturaMusgo, semilla) {
  const p = geo.attributes.position;
  if (!p) return geo;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const esc = Math.max(0.4, metros || 2.0);
  const uv = new Float32Array(p.count * 2);
  const col = new Float32Array(p.count * 3);
  const bBase = brillo == null ? 0.94 : brillo;
  const yOff = yOffset || 0;
  const hMusgo = Math.max(0.35, alturaMusgo || 1.1);
  const ruido = crearRuido3((semilla || 37) * 29 + 13);

  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    let u, v;
    if (ay >= ax && ay >= az) { u = px / esc; v = pz / esc; }
    else if (ax >= az) { u = pz / esc; v = (py + yOff) / esc; }
    else { u = px / esc; v = (py + yOff) / esc; }
    uv[i * 2] = u; uv[i * 2 + 1] = v;

    const yMundo = py + yOff;
    const n1 = ruido(px * 1.15, yMundo * 1.05, pz * 1.15) * 0.5 + 0.5;
    const n2 = ruido(px * 2.6 + 7.1, yMundo * 2.1 - 3.4, pz * 2.6 + 5.2) * 0.5 + 0.5;
    const alcance = hMusgo * (0.68 + n1 * 0.62);
    // Humedad/suciedad pegada al suelo (más intensa en los primeros centímetros y en grietas)
    const suciedad = 1.0 - clamp(yMundo / Math.max(0.25, alcance), 0, 1);
    const s2 = suciedad * suciedad;
    const musgoPatch = clamp(suciedad * (0.55 + n2 * 0.75) * (0.75 + Math.max(0, ny) * 0.45), 0, 1);
    const osc = 1.0 - s2 * 0.40 - suciedad * 0.14;
    const varMin = 0.92 + n1 * 0.14;
    const r = clamp(bBase * varMin * osc * (1.0 - musgoPatch * 0.16), 0.32, 1.06);
    const g = clamp(bBase * varMin * osc * (0.99 - musgoPatch * 0.03), 0.34, 1.06);
    const b = clamp(bBase * varMin * osc * (0.96 - musgoPatch * 0.25), 0.26, 1.04);
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv), 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

export function crearRnd(semilla) {
  let s = ((semilla || 1) | 0) ^ 0x6d2b79f5;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function crearRuido3(semilla) {
  const h = (x, y, z) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + semilla * 19.37) * 43758.5453;
    return s - Math.floor(s);
  };
  const n = (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let fx = x - ix, fy = y - iy, fz = z - iz;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const l = (a, b, t) => a + (b - a) * t;
    return l(
      l(l(h(ix, iy, iz), h(ix + 1, iy, iz), fx), l(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), fx), fy),
      l(l(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), fx), l(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), fx), fy),
      fz
    ) * 2 - 1;
  };
  return (x, y, z) => n(x, y, z) * 0.62 + n(x * 2.13, y * 2.13, z * 2.13) * 0.26 + n(x * 4.5, y * 4.5, z * 4.5) * 0.12;
}

export function piedraDeBioma(esc, prop) {
  if (prop && prop !== 'auto' && prop !== 'mezcla') return prop;
  const bio = esc && esc.terreno && esc.terreno.bioma;
  const def = E && E.BIOMAS && E.BIOMAS[bio];
  if (def && def.rocas && def.rocas.length) return def.rocas[0];
  return 'granito';
}

// Textura circular suave para sprites de bruma y humo (cacheada una sola vez)
let _texBruma = null;
export function texturaBruma() {
  if (_texBruma) return _texBruma;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,0.90)');
  g.addColorStop(0.45, 'rgba(235,246,252,0.48)');
  g.addColorStop(0.78, 'rgba(220,238,248,0.12)');
  g.addColorStop(1, 'rgba(220,238,248,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  _texBruma = new THREE.CanvasTexture(c);
  return _texBruma;
}

// Textura nítida de gota / racimo de salpicadura para partículas balísticas al chocar con rocas
let _texGotaSalpicadura = null;
export function texturaGotaSalpicadura() {
  if (_texGotaSalpicadura) return _texGotaSalpicadura;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  // Núcleo central luminoso + pequeñas microgotas satélite alrededor para sensación de chorro roto
  const puntos = [
    { x: 32, y: 30, r: 15, a: 0.96 },
    { x: 20, y: 24, r: 6.5, a: 0.72 },
    { x: 45, y: 26, r: 5.5, a: 0.68 },
    { x: 27, y: 44, r: 6.0, a: 0.64 },
    { x: 41, y: 42, r: 4.8, a: 0.56 }
  ];
  for (const pt of puntos) {
    const g = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, pt.r);
    g.addColorStop(0, `rgba(255,255,255,${pt.a})`);
    g.addColorStop(0.45, `rgba(235,248,255,${(pt.a * 0.62).toFixed(2)})`);
    g.addColorStop(1, 'rgba(220,242,255,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  _texGotaSalpicadura = new THREE.CanvasTexture(c);
  return _texGotaSalpicadura;
}

// Textura circular con degradado radial muy difuso (soft alpha) para bruma y espuma fina en salpicaduras de fuente
let _texSalpicaduraSuave = null;
export function texturaSalpicaduraSuave() {
  if (_texSalpicaduraSuave) return _texSalpicaduraSuave;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(255,255,255,0.76)');
  g.addColorStop(0.24, 'rgba(244,251,255,0.48)');
  g.addColorStop(0.52, 'rgba(232,246,252,0.18)');
  g.addColorStop(0.80, 'rgba(220,240,250,0.04)');
  g.addColorStop(1.0, 'rgba(215,238,250,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _texSalpicaduraSuave = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) _texSalpicaduraSuave.colorSpace = THREE.SRGBColorSpace;
  return _texSalpicaduraSuave;
}


// Aplica UVs métricos triplanares (uv + uv2 para aoMap PBR) y oscurecimiento orgánico en la base/juntas
export function prepararGeoPuerta(geo, metros, brilloBase, yOffset, alturaRef, semilla) {
  const p = geo.attributes.position;
  if (!p) return geo;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const esc = Math.max(0.45, metros || 2.2);
  const uv = new Float32Array(p.count * 2);
  const col = new Float32Array(p.count * 3);
  const bBase = brilloBase == null ? 0.94 : brilloBase;
  const yOff = yOffset || 0;
  const hRef = Math.max(2.0, alturaRef || 7.0);
  const ruido = crearRuido3((semilla || 19) * 31 + 7);

  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = px / esc; v = pz / esc; }
    else if (ax >= az) { u = pz / esc; v = (py + yOff) / esc; }
    else { u = px / esc; v = (py + yOff) / esc; }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;

    // Envejecimiento natural: humedad/suciedad cerca del suelo y ligera variación mineral
    const yMundo = py + yOff;
    const aoSuelo = 0.72 + 0.28 * clamp(yMundo / Math.min(2.2, hRef * 0.32), 0, 1);
    const mancha = 0.92 + 0.14 * (ruido(px * 0.65, yMundo * 0.55, pz * 0.65) * 0.5 + 0.5);
    const b = clamp(bBase * aoSuelo * mancha, 0.45, 1.05);
    col[i * 3] = b;
    col[i * 3 + 1] = b * 0.99;
    col[i * 3 + 2] = b * 0.97;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv), 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// Generador PBR 256x256 de metal forjado / bronce envejecido a martillo (cero cuadrículas de ladrillo)
const _CACHE_METAL_PBR = {};
export function _crearMaterialMetalForjado(tipo) {
  const clave = tipo || 'hierro';
  if (_CACHE_METAL_PBR[clave]) return _CACHE_METAL_PBR[clave];

  const cfg = {
    hierro:  { base: [56, 60, 68],   osc: [24, 27, 32],   rMin: 0.44, rMax: 0.72, metal: 0.80, rough: 0.64, ns: 0.95, sem: 401 },
    bronce:  { base: [176, 134, 68], osc: [76, 54, 24],   rMin: 0.30, rMax: 0.58, metal: 0.84, rough: 0.50, ns: 0.85, sem: 509 },
    mithril: { base: [168, 188, 206],osc: [84, 98, 114],  rMin: 0.26, rMax: 0.52, metal: 0.86, rough: 0.44, ns: 0.75, sem: 613 },
    cuerda:  { base: [138, 112, 74], osc: [68, 52, 30],   rMin: 0.82, rMax: 0.98, metal: 0.02, rough: 0.95, ns: 1.30, sem: 727 }
  }[clave] || { base: [56, 60, 68], osc: [24, 27, 32], rMin: 0.44, rMax: 0.72, metal: 0.80, rough: 0.64, ns: 0.95, sem: 401 };

  if (typeof document === 'undefined') {
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.base[0] / 255, cfg.base[1] / 255, cfg.base[2] / 255),
      roughness: cfg.rough,
      metalness: cfg.metal,
      vertexColors: true
    });
    return (_CACHE_METAL_PBR[clave] = m);
  }

  const S = 256;
  const cD = document.createElement('canvas'); cD.width = cD.height = S;
  const cN = document.createElement('canvas'); cN.width = cN.height = S;
  const cR = document.createElement('canvas'); cR.width = cR.height = S;
  const xD = cD.getContext('2d'), xN = cN.getContext('2d'), xR = cR.getContext('2d');
  const imD = xD.createImageData(S, S), imN = xN.createImageData(S, S), imR = xR.createImageData(S, S);
  const alt = new Float32Array(S * S);

  // Ruido periódico suave para golpes de martillo, cepillado fino y pátina en micro-huecos
  const h2 = (ix, iy, p, s) => {
    const x = ((ix % p) + p) % p, y = ((iy % p) + p) % p;
    const v = Math.sin(x * 127.1 + y * 311.7 + s * 41.3) * 43758.5453;
    return v - Math.floor(v);
  };
  const vPer = (u, v, freq, s) => {
    const fx = u * freq, fy = v * freq;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = h2(ix, iy, freq, s), b = h2(ix + 1, iy, freq, s);
    const c = h2(ix, iy + 1, freq, s), d = h2(ix + 1, iy + 1, freq, s);
    return (a + (b - a) * tx) + ((c + (d - c) * tx) - (a + (b - a) * tx)) * ty;
  };

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const k = y * S + x;
      let h;
      if (clave === 'cuerda') {
        const trenza = Math.sin((u * 16 + v * 16) * Math.PI * 2) * 0.32 + Math.sin((u * 32 - v * 8) * Math.PI * 2) * 0.14;
        const fibra = vPer(u, v, 24, cfg.sem + 3) * 0.35 + vPer(u, v, 48, cfg.sem + 7) * 0.2;
        h = clamp(0.5 + trenza * 0.55 + (fibra - 0.27), 0, 1);
      } else {
        // Metal forjado: marcas de martillo suaves + cepillado direccional fino + micro-poros
        const martillo = vPer(u, v, 8, cfg.sem) * 0.45 + vPer(u, v, 16, cfg.sem + 5) * 0.32;
        const cepillo = vPer(u * 0.25, v * 2.0, 32, cfg.sem + 11) * 0.16;
        const micro = vPer(u, v, 48, cfg.sem + 19) * 0.12;
        h = clamp(martillo + cepillo + micro - 0.04, 0, 1);
      }
      alt[k] = h;
      const o = k * 4;
      const r = cfg.osc[0] + (cfg.base[0] - cfg.osc[0]) * h;
      const g = cfg.osc[1] + (cfg.base[1] - cfg.osc[1]) * h;
      const b = cfg.osc[2] + (cfg.base[2] - cfg.osc[2]) * h;
      imD.data[o] = r; imD.data[o + 1] = g; imD.data[o + 2] = b; imD.data[o + 3] = 255;

      const rg = Math.round((cfg.rMax + (cfg.rMin - cfg.rMax) * h) * 255);
      imR.data[o] = imR.data[o + 1] = imR.data[o + 2] = rg; imR.data[o + 3] = 255;
    }
  }

  const hAt = (x, y) => alt[((y + S) % S) * S + ((x + S) % S)];
  const str = clave === 'cuerda' ? 2.4 : 1.6;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (hAt(x + 1, y - 1) + 2 * hAt(x + 1, y) + hAt(x + 1, y + 1)) - (hAt(x - 1, y - 1) + 2 * hAt(x - 1, y) + hAt(x - 1, y + 1));
      const dy = (hAt(x - 1, y + 1) + 2 * hAt(x, y + 1) + hAt(x + 1, y + 1)) - (hAt(x - 1, y - 1) + 2 * hAt(x, y - 1) + hAt(x + 1, y - 1));
      const nx = -dx * str, ny = dy * str, nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const o = (y * S + x) * 4;
      imN.data[o] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      imN.data[o + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      imN.data[o + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      imN.data[o + 3] = 255;
    }
  }
  xD.putImageData(imD, 0, 0);
  xN.putImageData(imN, 0, 0);
  xR.putImageData(imR, 0, 0);

  const mkTex = (cv, srgb) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.needsUpdate = true;
    return t;
  };

  const mat = new THREE.MeshStandardMaterial({
    map: mkTex(cD, true),
    normalMap: mkTex(cN, false),
    normalScale: new THREE.Vector2(cfg.ns, cfg.ns),
    roughnessMap: mkTex(cR, false),
    roughness: cfg.rough,
    metalness: cfg.metal,
    vertexColors: true
  });
  return (_CACHE_METAL_PBR[clave] = mat);
}

export function _prepararGeoTubo(geo, repU, brillo) {
  const pos = geo.attributes.position;
  if (!pos) return geo;
  const uv = geo.attributes.uv;
  if (uv && repU && repU !== 1) {
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * repU);
    uv.needsUpdate = true;
  }
  if (uv) geo.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv.array), 2));
  const b = brillo == null ? 0.94 : brillo;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    col[i * 3] = b;
    col[i * 3 + 1] = b * 0.98;
    col[i * 3 + 2] = b * 0.95;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

let _geoMusgoRuina = null;
let _geoHiedraRuina = null;
export function _geosVegetacionRuina() {
  if (!_geoMusgoRuina) {
    // Manta orgánica bicapa de musgo aterciopelado con bordes caídos (evita bloques poligonales duros)
    const seg = 6;
    const pos = [], norm = [], uv = [], idx = [];
    const capas = [
      { escala: 1.48, alto: 0.16, yBase: 0.01, giro: 0.0 },
      { escala: 1.16, alto: 0.24, yBase: 0.045, giro: 0.68 }
    ];
    for (let c = 0; c < capas.length; c++) {
      const cp = capas[c];
      const baseV = pos.length / 3;
      const cs = Math.cos(cp.giro), sn = Math.sin(cp.giro);
      for (let j = 0; j <= seg; j++) {
        for (let i = 0; i <= seg; i++) {
          const u = i / seg, v = j / seg;
          const lx = (u - 0.5) * cp.escala;
          const lz = (v - 0.5) * cp.escala;
          const rx = lx * cs - lz * sn;
          const rz = lx * sn + lz * cs;
          const rNorm = Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 2.0);
          const domo = Math.pow(Math.max(0, Math.cos(rNorm * Math.PI * 0.5)), 1.35);
          const onda = 0.025 * Math.sin(rx * 7.5 + rz * 6.2 + c * 1.9);
          // Borde exterior ligeramente curvado hacia abajo para abrazar cornisas y sillares sin flotar
          const bordeCaido = rNorm > 0.72 ? -0.055 * ((rNorm - 0.72) / 0.28) : 0;
          const y = cp.yBase + cp.alto * domo + onda * domo + bordeCaido;
          pos.push(rx, y, rz);
          norm.push(rx * 0.35, 1.0, rz * 0.35);
          uv.push(u, 1 - v);
        }
      }
      for (let j = 0; j < seg; j++) {
        for (let i = 0; i < seg; i++) {
          const a = baseV + j * (seg + 1) + i;
          const b = a + 1;
          const d = a + (seg + 1);
          const e = d + 1;
          idx.push(a, d, b, b, d, e);
        }
      }
    }
    const gm = new THREE.BufferGeometry();
    gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gm.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    gm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    gm.setIndex(idx);
    gm.computeVertexNormals();
    _geoMusgoRuina = gm;
  }
  if (!_geoHiedraRuina) {
    // Cortina orgánica bicapa de hiedra y musgo colgante (anclada en y = 0 hacia abajo -Y, UV con v=1 arriba y v=0 abajo)
    const segY = 7, segX = 3;
    const pos = [], uv = [], idx = [];
    const capas = [
      { ancho: 1.08, zBase: 0.055, arco: 0.08, giroY: 0.0, uFlip: false },
      { ancho: 0.86, zBase: 0.115, arco: 0.11, giroY: 0.16, uFlip: true }
    ];
    for (let c = 0; c < capas.length; c++) {
      const cp = capas[c];
      const baseV = pos.length / 3;
      const cs = Math.cos(cp.giroY), sn = Math.sin(cp.giroY);
      for (let ky = 0; ky <= segY; ky++) {
        const ty = ky / segY; // 0 arriba, 1 abajo
        const y = -ty;
        const abombado = Math.sin(ty * Math.PI) * cp.arco;
        for (let kx = 0; kx <= segX; kx++) {
          const tx = kx / segX; // 0 izq, 1 der
          const lx = (tx - 0.5) * cp.ancho;
          // Ligera curvatura cilíndrica para volumen botánico al mirarla de perfil
          const curvaX = (1 - Math.pow((tx - 0.5) * 2, 2)) * 0.055;
          const lz = cp.zBase + abombado + curvaX + Math.sin(ty * Math.PI * 2.5 + tx * 3.1 + c) * 0.025;
          const rx = lx * cs + lz * sn;
          const rz = -lx * sn + lz * cs;
          pos.push(rx, y, rz);
          uv.push(cp.uFlip ? (1 - tx) : tx, 1 - ty);
        }
      }
      for (let ky = 0; ky < segY; ky++) {
        for (let kx = 0; kx < segX; kx++) {
          const a = baseV + ky * (segX + 1) + kx;
          const b = a + 1;
          const d = a + (segX + 1);
          const e = d + 1;
          idx.push(a, d, b, b, d, e);
        }
      }
    }
    const gh = new THREE.BufferGeometry();
    gh.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    gh.setIndex(idx);
    gh.computeVertexNormals();
    _geoHiedraRuina = gh;
  }
  return { musgo: _geoMusgoRuina, hiedra: _geoHiedraRuina };
}
