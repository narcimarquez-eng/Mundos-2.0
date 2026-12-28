// Generador PBR de muralla perimetral medieval/fantasía realista para pueblos (village_cluster / pueblo).
// - Planta poligonal fortificada ligeramente irregular (tramos rectos entre torres angulares)
// - Zócalo en talud ensanchado enterrado >= 3 m bajo groundY (cero flotación en laderas)
// - Lienzo grueso (2.7 m), contrafuertes exteriores, cornisa con ménsulas/matacanes, almenas con albardillas y saeteras
// - Adarve (paso de ronda) transitable con barandilla y escaleras interiores de acceso desde el pueblo
// - Torres defensivas robustas (octogonales/cilíndricas) con impostas, saeteras y remate almenado o pizarra gris oscura
// - Puertas monumentales fortificadas (Gatehouse) con torres gemelas, arco de dovelas, rastrillo semi-levantado,
//   portones de roble con herrajes abiertos hacia dentro y antorchas cálidas
// - Materiales PBR locales (assets/texturas/pbr/*) con adaptación automática al bioma y desgaste vertical (weathering)

const BIOME_PROFILES = {
  templado: {
    wallPbr: 'medieval_blocks_05',
    trimPbr: 'stone_wall',
    wallTint: '#c2beb5',
    trimTint: '#b4afa6',
    roofTint: '#555a62',
    baseColor: [0.30, 0.36, 0.24], // humedad + musgo sutil
    mossMix: 0.42,
    snowMix: 0.0,
    roughness: 0.90
  },
  tropical: {
    wallPbr: 'medieval_blocks_05',
    trimPbr: 'rustic_stone_wall_02',
    wallTint: '#bab9af',
    trimTint: '#adaaa0',
    roofTint: '#4f555c',
    baseColor: [0.24, 0.34, 0.20], // musgo húmedo frondoso (Pandora / selva)
    mossMix: 0.54,
    snowMix: 0.0,
    roughness: 0.91
  },
  otono: {
    wallPbr: 'medieval_blocks_05',
    trimPbr: 'stone_wall',
    wallTint: '#c2b9ac',
    trimTint: '#b3a99b',
    roofTint: '#56585e',
    baseColor: [0.34, 0.31, 0.23],
    mossMix: 0.30,
    snowMix: 0.0,
    roughness: 0.90
  },
  volcanico: {
    wallPbr: 'volcanic_rock',
    trimPbr: 'dark_brick_wall',
    wallTint: '#6c6866',
    trimTint: '#5f5c5a',
    roofTint: '#3e4045',
    baseColor: [0.16, 0.15, 0.15], // hollín y basalto oscuro
    mossMix: 0.32,
    snowMix: 0.0,
    roughness: 0.93
  },
  desierto: {
    wallPbr: 'sandstone_blocks_05',
    trimPbr: 'sandstone_blocks_05',
    wallTint: '#d0b890',
    trimTint: '#c2a67d',
    roofTint: '#6c6053',
    baseColor: [0.66, 0.56, 0.40], // polvo de arenisca en la base
    mossMix: 0.34,
    snowMix: 0.0,
    roughness: 0.91
  },
  nevado: {
    wallPbr: 'medieval_blocks_05',
    trimPbr: 'limestone_rock',
    wallTint: '#b4bbc2',
    trimTint: '#bfc5cc',
    roofTint: '#4f5660',
    baseColor: [0.36, 0.39, 0.43], // piedra húmeda fría
    mossMix: 0.22,
    snowMix: 0.82, // nieve en remates superiores
    roughness: 0.89
  }
};

function normalizarBioma(raw) {
  const k = String(raw || 'templado').toLowerCase().trim();
  if (BIOME_PROFILES[k]) return k;
  if (/pandora|jungle|selva|fantas|island/.test(k)) return 'tropical';
  if (/volcan|basalt|lava|obsid/.test(k)) return 'volcanico';
  if (/desiert|desert|arid|sand|duna/.test(k)) return 'desierto';
  if (/nevad|snow|alpin|arctic|winter|hielo/.test(k)) return 'nevado';
  if (/oton|autumn|fall/.test(k)) return 'otono';
  return 'templado';
}

function rutaRecurso(rel) {
  if (typeof rel === 'string' && rel && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(rel)) {
    return (globalThis.MUNDOS_BASE || '') + rel;
  }
  return rel;
}

// --- Fábrica cacheada de materiales PBR de muralla fortificada (por kit y bioma) ---
export function crearFabricaMaterialesMuralla(THREE) {
  const texCache = new Map();
  const matSetCache = new Map();

  function cargarTex(relPath, isLinear) {
    const key = relPath + (isLinear ? '|lin' : '|srgb');
    if (texCache.has(key)) return texCache.get(key);
    if (!THREE || !THREE.TextureLoader) return null;
    const tex = new THREE.TextureLoader().load(rutaRecurso(relPath), t => { t.needsUpdate = true; });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    if (!isLinear && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    if (isLinear && THREE.NoColorSpace) tex.colorSpace = THREE.NoColorSpace;
    texCache.set(key, tex);
    return tex;
  }

  function cargarSetPbr(pbrId) {
    const base = `assets/texturas/pbr/${pbrId}`;
    return {
      map: cargarTex(`${base}/diff.jpg`, false),
      normalMap: cargarTex(`${base}/nor.jpg`, true),
      armMap: cargarTex(`${base}/arm.jpg`, true)
    };
  }

  function aplicarWeatheringShader(mat, opts) {
    const snowMix = opts.snowMix || 0;
    const rainStrength = opts.rainStrength != null ? opts.rainStrength : 0.22;
    const macroStrength = opts.macroStrength != null ? opts.macroStrength : 0.16;
    const key = 'fort-wall-w2' + (snowMix > 0.01 ? '-nieve' : ''); // las cantidades van en un uniform: un solo programa
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uDesgaste = { value: new THREE.Vector3(macroStrength, rainStrength, snowMix) };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vFortWorldPos;\nvarying vec3 vFortWorldNrm;'
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vec4 fortWp = modelMatrix * vec4(transformed, 1.0);
          vFortWorldPos = fortWp.xyz;
          vFortWorldNrm = normalize(mat3(modelMatrix) * objectNormal);`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vFortWorldPos;
          varying vec3 vFortWorldNrm;
          uniform vec3 uDesgaste;
          float fortHash(vec2 p) {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 43.21);
            return fract(p.x * p.y);
          }
          float fortNoise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(fortHash(i), fortHash(i + vec2(1.0, 0.0)), u.x),
              mix(fortHash(i + vec2(0.0, 1.0)), fortHash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          // Variación macro en espacio mundo para eliminar cualquier repetición de sillería
          float fMacro = fortNoise(vFortWorldPos.xz * 0.14 + vec2(vFortWorldPos.y * 0.11, 2.7)) * 0.65
                       + fortNoise(vFortWorldPos.xz * 0.42 - vec2(1.3, vFortWorldPos.y * 0.35)) * 0.35;
          diffuseColor.rgb *= (1.0 - uDesgaste.x * 0.5) + fMacro * uDesgaste.x;

          // Sutiles escorrentías verticales de lluvia en paredes verticales (proyectadas sobre la tangente del lienzo)
          float wallVert = 1.0 - abs(vFortWorldNrm.y);
          vec2 wallTan = normalize(vec2(-vFortWorldNrm.z, vFortWorldNrm.x) + vec2(1e-4, 0.0));
          float streakCoord = dot(vFortWorldPos.xz, wallTan) * 1.35;
          float streak = fortNoise(vec2(streakCoord, vFortWorldPos.y * 0.14)) * fortNoise(vec2(streakCoord * 2.7, vFortWorldPos.y * 0.38));
          float rainDark = smoothstep(0.42, 0.85, streak) * wallVert * uDesgaste.y;
          diffuseColor.rgb *= (1.0 - rainDark);

          // Acumulación de nieve en remates superiores para bioma nevado
          ${snowMix > 0.01 ? `
          float snowMask = smoothstep(0.58, 0.86, vFortWorldNrm.y + (fMacro - 0.5) * 0.16) * uDesgaste.z;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.90, 0.94), snowMask);
          ` : ''}`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor, 0.82, 0.96);`
        );
    };
  }

  // `perfil` ({ id, wallPbr, wallTint, trimPbr… }): otra piedra que la del bioma (js/pueblo-murallas.js); del bioma quedan la nieve y el musgo
  function obtenerMateriales(biomeRaw, perfil) {
    const biome = normalizarBioma(biomeRaw), clave = biome + (perfil ? '|' + perfil.id : '');
    if (matSetCache.has(clave)) return matSetCache.get(clave);
    const prof = Object.assign({}, BIOME_PROFILES[biome] || BIOME_PROFILES.templado, perfil);

    const wallPbr = cargarSetPbr(prof.wallPbr);
    const trimPbr = cargarSetPbr(prof.trimPbr);
    const roofPbr = cargarSetPbr(prof.roofPbr || 'roof_slates_02');
    const oakPbr = cargarSetPbr(prof.oakPbr || 'weathered_brown_planks');
    const ironPbr = cargarSetPbr('metal_plate');

    const matStoneWall = new THREE.MeshStandardMaterial({
      color: prof.wallTint,
      map: wallPbr.map,
      normalMap: wallPbr.normalMap,
      normalScale: new THREE.Vector2(1.55, 1.55),
      roughnessMap: wallPbr.armMap,
      roughness: prof.roughness,
      metalness: 0.02,
      vertexColors: true
    });
    aplicarWeatheringShader(matStoneWall, { snowMix: prof.snowMix, rainStrength: 0.24, macroStrength: 0.18 });

    const matStoneTrim = new THREE.MeshStandardMaterial({
      color: prof.trimTint,
      map: trimPbr.map,
      normalMap: trimPbr.normalMap,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: trimPbr.armMap,
      roughness: Math.max(0.84, prof.roughness - 0.02),
      metalness: 0.03,
      vertexColors: true
    });
    aplicarWeatheringShader(matStoneTrim, { snowMix: Math.min(0.92, prof.snowMix * 1.08), rainStrength: 0.18, macroStrength: 0.14 });

    const matSlateRoof = new THREE.MeshStandardMaterial({
      color: prof.roofTint,
      map: roofPbr.map,
      normalMap: roofPbr.normalMap,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughnessMap: roofPbr.armMap,
      roughness: 0.87,
      metalness: 0.06,
      vertexColors: true
    });
    aplicarWeatheringShader(matSlateRoof, { snowMix: prof.snowMix * 0.92, rainStrength: 0.12, macroStrength: 0.12 });

    const matOakWood = new THREE.MeshStandardMaterial({
      color: prof.oakTint || '#8f7254',
      map: oakPbr.map,
      normalMap: oakPbr.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: oakPbr.armMap,
      roughness: 0.89,
      metalness: 0.02,
      vertexColors: true
    });

    const matForgedIron = new THREE.MeshStandardMaterial({
      color: '#34373c',
      map: ironPbr.map,
      normalMap: ironPbr.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: ironPbr.armMap,
      roughness: 0.58,
      metalness: 0.78
    });

    const matSlitDark = new THREE.MeshStandardMaterial({
      color: '#121316',
      roughness: 0.96,
      metalness: 0.0
    });

    const matTorchFlame = new THREE.MeshStandardMaterial({
      color: '#ffb44c',
      emissive: '#ff7a18',
      emissiveIntensity: 2.3,
      roughness: 0.45,
      metalness: 0.0
    });

    const set = {
      biome,
      profile: prof,
      matStoneWall,
      matStoneTrim,
      matSlateRoof,
      matOakWood,
      matForgedIron,
      matSlitDark,
      matTorchFlame
    };
    matSetCache.set(clave, set);
    return set;
  }

  function dispose() {
    matSetCache.forEach(s => {
      [s.matStoneWall, s.matStoneTrim, s.matSlateRoof, s.matOakWood, s.matForgedIron, s.matSlitDark, s.matTorchFlame].forEach(m => {
        if (m) m.dispose();
      });
    });
    matSetCache.clear();
    texCache.forEach(t => { if (t) t.dispose(); });
    texCache.clear();
  }

  return { obtenerMateriales, dispose };
}

// --- Utilidades de geometría métrica (UV en metros + colores de vértice por desgaste vertical) ---
function aplicarUVMetricoCaja(geo, tileM = 2.8) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !nrm || !uv) return geo;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
    if (ny > nx && ny > nz) {
      uv.setXY(i, x / tileM, z / tileM);
    } else if (nx > nz) {
      uv.setXY(i, z / tileM, y / tileM);
    } else {
      uv.setXY(i, x / tileM, y / tileM);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function aplicarUVMetricoCilindro(geo, radius, height, tileM = 2.8) {
  const uv = geo.attributes.uv;
  if (!uv) return geo;
  const circ = Math.max(2, Math.PI * 2 * radius);
  const repU = Math.max(1, Math.round(circ / tileM));
  const repV = Math.max(0.5, height / tileM);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * repU, uv.getY(i) * repV);
  }
  uv.needsUpdate = true;
  return geo;
}

// Prisma trapezoidal en talud (eje X = largo, eje Y = altura, eje Z = grosor; +Z exterior, -Z interior)
function crearPrismaTalud(THREE, len, height, zOutBot, zInBot, zOutTop, zInTop, tileM = 2.8) {
  const g = new THREE.BoxGeometry(len, height, 1, Math.max(1, Math.round(len / 4)), 2, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ty = (y + height * 0.5) / Math.max(0.001, height); // 0 abajo .. 1 arriba
    if (z > 0) {
      pos.setZ(i, zOutBot + (zOutTop - zOutBot) * ty);
    } else {
      pos.setZ(i, -(zInBot + (zInTop - zInBot) * ty));
    }
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  aplicarUVMetricoCaja(g, tileM);
  return g;
}

// Hornea desgaste vertical (AO/humedad/musgo en base + manchas sutiles bajo almenas) usando la cota real del terreno
function pintarDesgasteVertical(THREE, mesh, invParentMatrix, getGroundY, profile, wallHeightRef = 7.4) {
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  if (!pos) return;
  const colors = new Float32Array(pos.count * 3);
  const vL = new THREE.Vector3();
  const mLocal = new THREE.Matrix4().multiplyMatrices(invParentMatrix, mesh.matrixWorld);
  const baseR = profile.baseColor[0], baseG = profile.baseColor[1], baseB = profile.baseColor[2];
  const mossMix = profile.mossMix || 0.35;

  for (let i = 0; i < pos.count; i++) {
    vL.fromBufferAttribute(pos, i).applyMatrix4(mLocal);
    const gy = getGroundY(vL.x, vL.z);
    const h = vL.y - gy;

    // 1. Oscurecimiento AO + musgo/humedad en los primeros 1.45 m desde el suelo
    const tGround = Math.max(0, Math.min(1, 1 - h / 1.45));
    const aoBase = 1 - 0.36 * tGround * tGround;
    const mossAmt = mossMix * tGround * (0.65 + 0.35 * Math.sin(vL.x * 0.37 + vL.z * 0.41));

    // 2. Ligera pátina de lluvia justo debajo de la cornisa/almenas (entre 5.5 m y 7.3 m)
    const dCrest = Math.abs(h - (wallHeightRef - 0.85));
    const rainBand = Math.max(0, 1 - dCrest / 1.15) * 0.11;

    // 3. Suave variación horizontal para quitar uniformidad artificial
    const varTone = 0.95 + 0.08 * Math.sin(vL.x * 0.17 - vL.z * 0.21);

    // 4. Ligerísima aclaración en caras horizontales superiores (luz celeste)
    const ny = nrm ? nrm.getY(i) : 0;
    const topBoost = ny > 0.7 ? 1.05 : (ny < -0.6 ? 0.84 : 1.0);

    let r = (1.0 - mossAmt) * 1.0 + mossAmt * baseR;
    let g = (1.0 - mossAmt) * 1.0 + mossAmt * baseG;
    let b = (1.0 - mossAmt) * 1.0 + mossAmt * baseB;

    const mul = aoBase * (1 - rainBand) * varTone * topBoost;
    colors[i * 3] = Math.max(0.18, Math.min(1.08, r * mul));
    colors[i * 3 + 1] = Math.max(0.18, Math.min(1.08, g * mul));
    colors[i * 3 + 2] = Math.max(0.18, Math.min(1.08, b * mul));
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

// --- Planta poligonal fortificada ligeramente irregular ---
// Gira la planta lo justo para que los caminos del mapa la crucen por mitad de un lienzo y no por una torre.
// caminos: [{ pts: [{ x, z }], width }] en coordenadas del pueblo
export function giroParaCaminos(verts, caminos) {
  const nv = verts.length, paso = Math.PI * 2 / nv, lado = (vs, k) => [vs[k], vs[(k + 1) % nv]];
  const girar = g => verts.map(v => ({ x: v.x * Math.cos(g) - v.z * Math.sin(g), z: v.x * Math.sin(g) + v.z * Math.cos(g), r: v.r, ang: v.ang + g }));
  let mejor = null;
  for (let i = 0; i < 48; i++) {
    const vs = girar((i % 2 ? 1 : -1) * Math.ceil(i / 2) / 48 * paso); // de menos a más giro
    let holgura = 99, suma = 0;
    for (const c of caminos) for (let q = 1; q < c.pts.length; q++) for (let k = 0; k < nv; k++) {
      const [a, b] = lado(vs, k), h = intersectarSegmentos2D(c.pts[q - 1], c.pts[q], a, b);
      if (h) { const d = Math.min(Math.hypot(h.x - a.x, h.z - a.z), Math.hypot(h.x - b.x, h.z - b.z), 14); holgura = Math.min(holgura, d); suma += d; }
    }
    const nota = holgura * 100 + suma;
    if (!mejor || nota > mejor.nota + 1e-6) mejor = { nota, vs };
  }
  return mejor.vs;
}

function generarPoligonoMuralla(townRadius, seed) {
  const nVerts = townRadius >= 64 ? 14 : (townRadius >= 44 ? 12 : 10);
  const verts = [];
  let s = ((seed || 1337) ^ 0x51f23b11) >>> 0;
  const rand = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const baseAngleOffset = rand() * (Math.PI * 2 / nVerts) * 0.6;
  for (let i = 0; i < nVerts; i++) {
    const jitterAng = (rand() - 0.5) * (Math.PI * 2 / nVerts) * 0.16;
    const ang = baseAngleOffset + (i / nVerts) * Math.PI * 2 + jitterAng;
    // Siempre ligeramente hacia fuera (+0.8 a +4.2 m) para no invadir casas interiores
    const rMod = townRadius + 1.0 + rand() * 3.1;
    verts.push({
      x: Math.cos(ang) * rMod,
      z: Math.sin(ang) * rMod,
      r: rMod,
      ang
    });
  }
  return verts;
}

// Intersección 2D entre segmento (p0->p1) y segmento (q0->q1)
function intersectarSegmentos2D(p0, p1, q0, q1) {
  const rx = p1.x - p0.x, rz = p1.z - p0.z;
  const sx = q1.x - q0.x, sz = q1.z - q0.z;
  const denom = rx * sz - rz * sx;
  if (Math.abs(denom) < 1e-6) return null;
  const qpx = q0.x - p0.x, qpz = q0.z - p0.z;
  const t = (qpx * sz - qpz * sx) / denom;
  const u = (qpx * rz - qpz * rx) / denom;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return { t, u, x: p0.x + rx * t, z: p0.z + rz * t };
  }
  return null;
}

// Recorta un intervalo [0, L] con una lista de huecos [a, b]
function recortarSegmento1D(L, huecos) {
  let tramos = [[0, L]];
  for (const [h0, h1] of huecos) {
    const a = Math.max(0, h0), b = Math.min(L, h1);
    if (b <= a) continue;
    const next = [];
    for (const [s0, s1] of tramos) {
      if (b <= s0 || a >= s1) {
        next.push([s0, s1]);
      } else {
        if (a > s0) next.push([s0, a]);
        if (b < s1) next.push([b, s1]);
      }
    }
    tramos = next;
  }
  return tramos;
}

// --- Constructor principal de la muralla fortificada ---
export function construirMurallaFortificada(THREE, ctx) {
  const {
    wallGroup,
    cfg,
    townRadius,
    edit,
    styleObj,
    streets,
    exitPaths,
    getTerrainHeight,
    getRiverX,
    riverWidth,
    colliders,
    editablesWalls,
    matsFactory,
    construirTablero
  } = ctx;

  const mats = matsFactory.obtenerMateriales(cfg.biome || cfg.bioma || 'templado');
  const {
    profile,
    matStoneWall,
    matStoneTrim,
    matSlateRoof,
    matOakWood,
    matForgedIron,
    matSlitDark,
    matTorchFlame
  } = mats;

  const addMalla = (parent, geo, mat, x, y, z, opts = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rz) m.rotation.z = opts.rz;
    m.castShadow = opts.cast !== false;
    m.receiveShadow = opts.recv !== false;
    parent.add(m);
    return m;
  };

  // Medidas arquitectónicas realistas (grosor 2.7 m, adarve 6.45 m, cresta almenas 8.7 m)
  const WALL_THICK = 2.7;
  const WALL_HALF_T = WALL_THICK * 0.5; // 1.35 m
  const PLINTH_EXTRA_OUT = 0.85;
  const PLINTH_EXTRA_IN = 0.40;
  const PLINTH_H = 2.45;
  const DEEP_EMBED = 3.2; // >= 3 m bajo groundY para cero flotación en laderas
  const ADARVE_H = 6.45;
  const PARAPET_WALL_H = 1.10; // parapeto continuo sobre adarve (hasta 7.55 m)
  const MERLON_H = 1.08;       // cresta final ~8.65 m

  // 1. Generar polígono fortificado irregular
  const caminos = cfg.caminosMapa || []; // caminos del escenario que llegan al pueblo (props.puertasCaminos)
  let verts = generarPoligonoMuralla(townRadius, cfg.seed);
  if (caminos.length) verts = giroParaCaminos(verts, caminos);
  const nEdges = verts.length;

  const edges = [];
  for (let i = 0; i < nEdges; i++) {
    const v0 = verts[i];
    const v1 = verts[(i + 1) % nEdges];
    const dx = v1.x - v0.x, dz = v1.z - v0.z;
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len, uz = dz / len;
    // Normal saliente (apuntando hacia fuera del pueblo)
    let outX = uz, outZ = -ux;
    const midX = (v0.x + v1.x) * 0.5, midZ = (v0.z + v1.z) * 0.5;
    if (outX * midX + outZ * midZ < 0) {
      outX = -outX; outZ = -outZ;
    }
    // Rotación Y para grupo local donde +X = a lo largo de la muralla y +Z = hacia el exterior
    const rotY = Math.atan2(outX, outZ);
    // Comprobar dirección +X local en mundo: local(1,0,0) -> (cos(rotY), -sin(rotY))
    const lxX = Math.cos(rotY), lxZ = -Math.sin(rotY);
    const aligned = lxX * ux + lxZ * uz >= 0;
    const pStart = aligned ? v0 : v1;
    const pEnd = aligned ? v1 : v0;
    edges.push({
      id: i,
      p0: pStart,
      p1: pEnd,
      len,
      ux: aligned ? ux : -ux,
      uz: aligned ? uz : -uz,
      outX,
      outZ,
      rotY,
      midX,
      midZ
    });
  }

  // 2. Detectar intersecciones reales de calles y caminos de salida con los lienzos del polígono
  const wallGates = [];
  const pushGate = (cand) => {
    if (cfg.hasRiver && Math.abs(cand.x - getRiverX(cand.z)) < riverWidth * 0.9) return;
    if (wallGates.some(g => Math.hypot(g.x - cand.x, g.z - cand.z) < 16.5)) return;
    wallGates.push(cand);
  };

  const intersectarPolilineaConPoligono = (pts, roadWidth) => {
    if (!pts || pts.length < 2) return;
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1];
      for (const e of edges) {
        const hit = intersectarSegmentos2D(a, b, e.p0, e.p1);
        if (hit) {
          pushGate({
            edgeId: e.id,
            s: hit.u * e.len,
            x: hit.x,
            z: hit.z,
            outX: e.outX,
            outZ: e.outZ,
            rotY: e.rotY,
            width: roadWidth || cfg.roadWidth || 5.4
          });
        }
      }
    }
  };

  caminos.forEach(c => intersectarPolilineaConPoligono(c.pts, c.width)); // primero: ninguna calle les quita el sitio
  (streets || []).forEach(st => {
    if (!st || (st.id && st.id.startsWith('acceso-'))) return;
    intersectarPolilineaConPoligono(st.pts, st.width);
  });
  (exitPaths || []).forEach(p => {
    intersectarPolilineaConPoligono(p.points, (cfg.roadWidth || 5.4) * 0.95);
  });

  // 3. Detectar cruces de río sobre el polígono (si cfg.hasRiver)
  const riverCutsByEdge = new Map();
  const wallRiverCrossings = [];
  if (cfg.hasRiver) {
    const bankHalf = riverWidth * 0.80;
    for (const e of edges) {
      let sMin = null, sMax = null;
      const steps = Math.max(8, Math.ceil(e.len / 1.0));
      for (let st = 0; st <= steps; st++) {
        const s = (st / steps) * e.len;
        const px = e.p0.x + e.ux * s, pz = e.p0.z + e.uz * s;
        if (Math.abs(px - getRiverX(pz)) < bankHalf) {
          if (sMin === null) sMin = s;
          sMax = s;
        }
      }
      if (sMin !== null && sMax !== null && (sMax - sMin) >= riverWidth * 0.9) {
        const a = Math.max(0, sMin - 0.5);
        const b = Math.min(e.len, sMax + 0.5);
        if (!riverCutsByEdge.has(e.id)) riverCutsByEdge.set(e.id, []);
        riverCutsByEdge.get(e.id).push([a, b]);
        wallRiverCrossings.push({
          pA: { x: e.p0.x + e.ux * a, z: e.p0.z + e.uz * a },
          pB: { x: e.p0.x + e.ux * b, z: e.p0.z + e.uz * b }
        });
      }
    }
  }

  // 4. Registrar huecos de puertas en los tramos (dejando espacio exacto para torres gemelas del Gatehouse)
  const gateCutsByEdge = new Map();
  wallGates.forEach(g => {
    g.halfClear = Math.max(4.5, g.width * 0.58);
    g.towerR = 3.45;
    // El lienzo se detiene justo en el centro de cada torre gemela para empalme sin grietas
    const cutHalf = g.halfClear + g.towerR * 0.85;
    if (!gateCutsByEdge.has(g.edgeId)) gateCutsByEdge.set(g.edgeId, []);
    gateCutsByEdge.get(g.edgeId).push([g.s - cutHalf, g.s + cutHalf]);
  });

  // Helper: construir saetera/aspillera vertical rehundida
  const agregarSaetera = (parent, x, y, zFace, faceSign, hSlit = 1.38) => {
    const zIn = zFace - faceSign * 0.03;
    const zOut = zFace + faceSign * 0.04;
    addMalla(parent, new THREE.BoxGeometry(0.22, hSlit, 0.14), matSlitDark, x, y, zIn, { cast: false });
    // Cruz horizontal central de ballestera
    addMalla(parent, new THREE.BoxGeometry(0.56, 0.16, 0.12), matSlitDark, x, y + 0.16, zIn, { cast: false });
    // Jambas y dintel de piedra labrada
    addMalla(parent, aplicarUVMetricoCaja(new THREE.BoxGeometry(0.22, hSlit + 0.24, 0.16), 2.2), matStoneTrim, x - 0.21, y, zOut, { cast: false });
    addMalla(parent, aplicarUVMetricoCaja(new THREE.BoxGeometry(0.22, hSlit + 0.24, 0.16), 2.2), matStoneTrim, x + 0.21, y, zOut, { cast: false });
    addMalla(parent, aplicarUVMetricoCaja(new THREE.BoxGeometry(0.68, 0.22, 0.18), 2.2), matStoneTrim, x, y + hSlit * 0.5 + 0.12, zOut, { cast: false });
    addMalla(parent, aplicarUVMetricoCaja(new THREE.BoxGeometry(0.68, 0.20, 0.18), 2.2), matStoneTrim, x, y - hSlit * 0.5 - 0.10, zOut, { cast: false });
  };

  // Helper: construir antorcha medieval cálida con soporte de hierro forjado
  const agregarAntorchaMuro = (parent, x, y, zFace, faceSign) => {
    addMalla(parent, new THREE.BoxGeometry(0.14, 0.42, 0.10), matForgedIron, x, y - 0.18, zFace + faceSign * 0.05, { cast: false });
    addMalla(parent, new THREE.CylinderGeometry(0.05, 0.04, 0.48, 6), matForgedIron, x, y - 0.05, zFace + faceSign * 0.24, { rx: faceSign * 0.52, cast: false });
    addMalla(parent, new THREE.CylinderGeometry(0.13, 0.08, 0.24, 7), matForgedIron, x, y + 0.18, zFace + faceSign * 0.36, { cast: false });
    addMalla(parent, new THREE.OctahedronGeometry(0.17, 0), matTorchFlame, x, y + 0.42, zFace + faceSign * 0.36, { cast: false, recv: false });
  };

  // Helper: construir torre defensiva robusta (octogonal o cilíndrica, sin tejados azul brillante)
  const construirTorreDefensiva = (tx, tz, opts = {}) => {
    const sides = opts.sides || 8;
    const shaftR = opts.shaftR || 3.65;
    const plinthR = shaftR + 0.85;
    const gy = getTerrainHeight(tx, tz);
    // Muestreo en cruz alrededor de la torre para hundir el zócalo bajo la cota más baja
    const gyMin = Math.min(
      gy,
      getTerrainHeight(tx + plinthR, tz),
      getTerrainHeight(tx - plinthR, tz),
      getTerrainHeight(tx, tz + plinthR),
      getTerrainHeight(tx, tz - plinthR)
    );
    const yBot = gyMin - DEEP_EMBED;
    const shaftTop = gy + (opts.height || 10.6); // 3–4 m más alta que el lienzo
    const plinthTop = gy + PLINTH_H + 0.35;
    const plinthH = Math.max(2.6, plinthTop - yBot);
    const shaftH = Math.max(4.0, shaftTop - plinthTop);
    const hasRoof = opts.hasRoof !== undefined ? opts.hasRoof : true;
    const rotY = opts.rotY || 0;

    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    tGroup.rotation.y = rotY;

    // Zócalo en talud ensanchado y profundamente enterrado
    const gPlinth = aplicarUVMetricoCilindro(new THREE.CylinderGeometry(shaftR + 0.08, plinthR, plinthH, sides), plinthR, plinthH, 2.8);
    addMalla(tGroup, gPlinth, matStoneWall, 0, yBot + plinthH * 0.5, 0);

    // Fuste macizo principal
    const gShaft = aplicarUVMetricoCilindro(new THREE.CylinderGeometry(shaftR, shaftR + 0.08, shaftH, sides), shaftR, shaftH, 2.8);
    addMalla(tGroup, gShaft, matStoneWall, 0, plinthTop + shaftH * 0.5, 0);

    // Anillos de imposta de piedra labrada
    [plinthTop + 0.15, plinthTop + shaftH * 0.52].forEach(ry => {
      const gRing = aplicarUVMetricoCilindro(new THREE.CylinderGeometry(shaftR + 0.24, shaftR + 0.18, 0.38, sides), shaftR + 0.24, 0.4, 2.2);
      addMalla(tGroup, gRing, matStoneTrim, 0, ry, 0);
    });

    // Ménsulas / matacanes alrededor de la corona superior
    const crownY = shaftTop;
    const crownR = shaftR + 0.48;
    const nCorbels = sides === 8 ? 8 : 12;
    for (let ci = 0; ci < nCorbels; ci++) {
      const ca = (ci / nCorbels) * Math.PI * 2 + (sides === 8 ? Math.PI / 8 : 0);
      const cx = Math.sin(ca) * (shaftR + 0.18);
      const cz = Math.cos(ca) * (shaftR + 0.18);
      const gCorb = aplicarUVMetricoCaja(new THREE.BoxGeometry(0.42, 0.72, 0.62), 2.0);
      addMalla(tGroup, gCorb, matStoneTrim, cx, crownY - 0.36, cz, { ry: ca });
    }

    // Cornisa / plataforma superior saliente
    const gCrown = aplicarUVMetricoCilindro(new THREE.CylinderGeometry(crownR, shaftR + 0.14, 0.62, sides), crownR, 0.62, 2.4);
    addMalla(tGroup, gCrown, matStoneTrim, 0, crownY + 0.18, 0);

    // Parapeto almenado real con albardillas alrededor de la torre
    const nMerl = sides === 8 ? 8 : 10;
    const parapetBase = crownY + 0.48;
    const gParRing = aplicarUVMetricoCilindro(new THREE.CylinderGeometry(crownR - 0.04, crownR, 0.78, sides), crownR, 0.78, 2.5);
    addMalla(tGroup, gParRing, matStoneWall, 0, parapetBase + 0.39, 0);

    for (let mi = 0; mi < nMerl; mi++) {
      const ma = (mi / nMerl) * Math.PI * 2;
      const mr = crownR - 0.34;
      const mx = Math.sin(ma) * mr, mz = Math.cos(ma) * mr;
      const mW = (Math.PI * 2 * mr / nMerl) * 0.56;
      addMalla(tGroup, aplicarUVMetricoCaja(new THREE.BoxGeometry(mW, 0.96, 0.68), 2.4), matStoneWall, mx, parapetBase + 1.22, mz, { ry: ma });
      addMalla(tGroup, aplicarUVMetricoCaja(new THREE.BoxGeometry(mW + 0.14, 0.22, 0.80), 2.0), matStoneTrim, mx, parapetBase + 1.78, mz, { ry: ma });
    }

    // Aspilleras / saeteras verticales en 4 caras exteriores
    const nSlits = 4;
    for (let si = 0; si < nSlits; si++) {
      const sa = (si / nSlits) * Math.PI * 2;
      const slitDist = shaftR - 0.02;
      const sG = new THREE.Group();
      sG.rotation.y = sa;
      agregarSaetera(sG, 0, plinthTop + shaftH * 0.68, slitDist, 1, 1.45);
      if (shaftH > 6.5) agregarSaetera(sG, 0, plinthTop + shaftH * 0.28, slitDist, 1, 1.25);
      tGroup.add(sG);
    }

    if (hasRoof) {
      // Tejado cónico/piramidal de pizarra gris oscura envejecida (NUNCA azul saturado)
      const roofH = opts.roofH || 4.8;
      const roofR = crownR + 0.28;
      const gRoof = aplicarUVMetricoCilindro(new THREE.ConeGeometry(roofR, roofH, sides), roofR, roofH, 2.2);
      const roofY = parapetBase + 1.38 + roofH * 0.5;
      addMalla(tGroup, gRoof, matSlateRoof, 0, roofY, 0);

      // Remate de hierro forjado en la cúspide
      addMalla(tGroup, new THREE.CylinderGeometry(0.05, 0.10, 1.35, 6), matForgedIron, 0, parapetBase + 1.38 + roofH + 0.55, 0);
      addMalla(tGroup, new THREE.SphereGeometry(0.18, 6, 6), matForgedIron, 0, parapetBase + 1.38 + roofH + 0.25, 0);
    } else {
      // Terraza almenada abierta con brasero de hierro y garita de piedra
      addMalla(tGroup, new THREE.CylinderGeometry(0.62, 0.42, 0.85, 8), matForgedIron, 0, parapetBase + 1.15, 0);
      addMalla(tGroup, new THREE.OctahedronGeometry(0.46, 0), matTorchFlame, 0, parapetBase + 1.78, 0, { cast: false, recv: false });
    }

    wallGroup.add(tGroup);
    if (!opts.skipCollider) {
      colliders.push({
        type: 'circle',
        x: tx,
        z: tz,
        r: shaftR + 0.35,
        h: (opts.height || 10.6) + 2.0,
        wall: true
      });
    }
    return tGroup;
  };

  // Helper: construir puerta monumental fortificada (Gatehouse con 2 torres gemelas, dovelas, rastrillo y portones)
  const construirGatehouse = (gate) => {
    const gx = gate.x, gz = gate.z;
    const rotY = gate.rotY;
    const halfW = gate.halfClear; // ancho libre total = 2 * halfW (>= 9 m)
    const towerR = gate.towerR || 3.45;
    const towerOffX = halfW + towerR * 0.86;
    const gy = getTerrainHeight(gx, gz);

    const gGate = new THREE.Group();
    gGate.position.set(gx, 0, gz);
    gGate.rotation.y = rotY;

    // 1. Dos torres gemelas robustas flanqueando el paso (colisionadores solo en las torres, centro 100% libre)
    [-1, 1].forEach(sd => {
      const lx = sd * towerOffX;
      const wx = gx + lx * Math.cos(rotY);
      const wz = gz - lx * Math.sin(rotY);
      construirTorreDefensiva(wx, wz, {
        sides: 8,
        shaftR: towerR,
        height: 11.4,
        hasRoof: true,
        roofH: 4.9,
        rotY
      });
      // Antorchas cálidas en caras exterior e interior junto al vano
      const torchX = sd * (halfW + 0.85);
      agregarAntorchaMuro(gGate, torchX, gy + 3.4, 2.25, 1);
      agregarAntorchaMuro(gGate, torchX, gy + 3.4, -2.25, -1);
    });

    // 2. Jambas gruesas de piedra encastradas en las torres (fuera de halfW)
    const archSpringY = gy + 4.35;
    const archRise = Math.min(2.6, halfW * 0.54);
    const gateDepth = 4.2; // cuerpo de guardia más profundo que el lienzo
    [-1, 1].forEach(sd => {
      const jW = 1.45;
      const jX = sd * (halfW + jW * 0.5);
      const jBase = gy - DEEP_EMBED;
      const jH = (archSpringY + 0.4) - jBase;
      addMalla(gGate, aplicarUVMetricoCaja(new THREE.BoxGeometry(jW, jH, gateDepth), 2.4), matStoneTrim, jX, jBase + jH * 0.5, 0);
      // Imposta saliente donde arranca el arco
      addMalla(gGate, aplicarUVMetricoCaja(new THREE.BoxGeometry(jW + 0.32, 0.36, gateDepth + 0.32), 2.0), matStoneTrim, jX - sd * 0.08, archSpringY + 0.1, 0);
    });

    // 3. Arco grueso de dovelas de piedra sobre la calzada (paso libre de altura >= 5.3 m en clave)
    const archR = halfW + 0.45;
    const nVoussoirs = 11;
    for (let s = 0; s < nVoussoirs; s++) {
      const a = ((s + 0.5) / nVoussoirs) * Math.PI;
      const isKey = s === Math.floor(nVoussoirs / 2);
      const vx = Math.cos(a) * archR;
      const vy = archSpringY + Math.sin(a) * archRise;
      const tangAngle = Math.atan2(archRise * Math.cos(a), -archR * Math.sin(a));
      const vLen = (Math.PI * archR) / nVoussoirs + 0.28;
      const vH = isKey ? 1.48 : 1.18;
      const vD = isKey ? gateDepth + 0.28 : gateDepth + 0.08;
      addMalla(gGate, aplicarUVMetricoCaja(new THREE.BoxGeometry(vLen, vH, vD), 2.2), matStoneTrim, vx, vy, 0, { rz: tangAngle });
    }

    // 4. Muro tímpano / cuerpo superior del cuerpo de guardia conectando ambas torres
    const bridgeW = towerOffX * 2 - towerR * 0.6;
    const bridgeBotY = archSpringY + archRise + 0.35;
    const bridgeTopY = gy + 9.1;
    const bridgeH = Math.max(1.8, bridgeTopY - bridgeBotY);
    addMalla(gGate, aplicarUVMetricoCaja(new THREE.BoxGeometry(bridgeW, bridgeH, gateDepth - 0.15), 2.8), matStoneWall, 0, bridgeBotY + bridgeH * 0.5, 0);

    // Enjutas laterales rellenando el hueco entre el arco y el puente superior
    [-1, 1].forEach(sd => {
      const spW = halfW * 0.62;
      const spH = archRise + 0.3;
      addMalla(gGate, aplicarUVMetricoCaja(new THREE.BoxGeometry(spW, spH, gateDepth - 0.32), 2.8), matStoneWall, sd * (halfW - spW * 0.12), archSpringY + spH * 0.5 + 0.15, 0);
    });

    // Saeteras en el cuerpo superior del Gatehouse
    agregarSaetera(gGate, 0, bridgeBotY + bridgeH * 0.52, (gateDepth - 0.15) * 0.5, 1, 1.3);
    if (bridgeW > 11) {
      agregarSaetera(gGate, -2.5, bridgeBotY + bridgeH * 0.52, (gateDepth - 0.15) * 0.5, 1, 1.2);
      agregarSaetera(gGate, 2.5, bridgeBotY + bridgeH * 0.52, (gateDepth - 0.15) * 0.5, 1, 1.2);
    }

    // Cornisa con matacanes y almenas con albardillas en lo alto del Gatehouse
    const nCorb = Math.max(5, Math.floor(bridgeW / 1.55));
    for (let ci = 0; ci < nCorb; ci++) {
      const cx = -bridgeW * 0.44 + (ci / Math.max(1, nCorb - 1)) * (bridgeW * 0.88);
      addMalla(gGate, aplicarUVMetricoCaja(new THREE.BoxGeometry(0.40, 0.68, 0.62), 2.0), matStoneTrim, cx, bridgeTopY - 0.28, gateDepth * 0.5 + 0.12);
    }
    addMalla(gGate, aplicarUVMetricoCaja(new THREE.BoxGeometry(bridgeW + 0.4, 0.44, gateDepth + 0.58), 2.4), matStoneTrim, 0, bridgeTopY + 0.22, 0.12);

    const nMerlG = Math.max(4, Math.floor(bridgeW / 2.2));
    const stepG = bridgeW / nMerlG;
    for (let mi = 0; mi < nMerlG; mi++) {
      const mx = -bridgeW * 0.5 + (mi + 0.5) * stepG;
      const mW = Math.min(1.38, stepG * 0.58);
      addMalla(gGate, aplicarUVMetricoCaja(new THREE.BoxGeometry(mW, 1.08, 0.78), 2.4), matStoneWall, mx, bridgeTopY + 0.96, gateDepth * 0.5 - 0.16);
      addMalla(gGate, aplicarUVMetricoCaja(new THREE.BoxGeometry(mW + 0.16, 0.22, 0.92), 2.0), matStoneTrim, mx, bridgeTopY + 1.60, gateDepth * 0.5 - 0.16);
    }

    // 5. Rastrillo de hierro oscuro semi-levantado (púas inferiores a +3.75 m para paso 100% libre)
    const portcullisBotY = gy + 3.75;
    const portcullisTopY = archSpringY + archRise + 0.35;
    const portcullisH = Math.max(1.5, portcullisTopY - portcullisBotY);
    const portcullisW = halfW * 1.94;
    const portcullisZ = 0.72;
    const nBars = Math.max(7, Math.round(portcullisW / 0.88));
    for (let bi = 0; bi < nBars; bi++) {
      const bx = -portcullisW * 0.48 + (bi / Math.max(1, nBars - 1)) * (portcullisW * 0.96);
      addMalla(gGate, new THREE.CylinderGeometry(0.065, 0.065, portcullisH, 6), matForgedIron, bx, portcullisBotY + portcullisH * 0.5, portcullisZ);
      // Púa inferior del rastrillo
      addMalla(gGate, new THREE.ConeGeometry(0.085, 0.38, 5), matForgedIron, bx, portcullisBotY - 0.18, portcullisZ, { rx: Math.PI });
    }
    const nCross = 3;
    for (let ci = 0; ci < nCross; ci++) {
      const cy = portcullisBotY + 0.25 + (ci / Math.max(1, nCross - 1)) * (portcullisH - 0.5);
      addMalla(gGate, new THREE.BoxGeometry(portcullisW, 0.13, 0.15), matForgedIron, 0, cy, portcullisZ);
    }

    // 6. Portones pesados de madera de roble con herrajes de hierro, abiertos hacia DENTRO (-Z = interior del pueblo)
    const doorW = Math.min(halfW - 0.25, 4.4);
    const doorH = Math.min(4.75, archSpringY - gy + 0.4);
    [-1, 1].forEach(sd => {
      const pivot = new THREE.Group();
      // Bisagra en el lado interior del vano (-Z), abriendo ~78 grados hacia el interior del pueblo
      pivot.position.set(sd * (halfW - 0.06), gy, -gateDepth * 0.44);
      pivot.rotation.y = -sd * (Math.PI * 0.44);
      const hoja = addMalla(pivot, aplicarUVMetricoCaja(new THREE.BoxGeometry(doorW, doorH, 0.36), 2.2), matOakWood, -sd * (doorW * 0.5), doorH * 0.5, 0);
      hoja.castShadow = hoja.receiveShadow = true;
      // Marco perimetral y travesaños de roble
      addMalla(pivot, aplicarUVMetricoCaja(new THREE.BoxGeometry(doorW, 0.26, 0.44), 2.0), matOakWood, -sd * (doorW * 0.5), doorH - 0.16, 0);
      addMalla(pivot, aplicarUVMetricoCaja(new THREE.BoxGeometry(doorW, 0.26, 0.44), 2.0), matOakWood, -sd * (doorW * 0.5), 0.18, 0);
      // Herrajes horizontales de hierro forjado + clavos
      [0.85, doorH * 0.5, doorH - 0.85].forEach(hy => {
        addMalla(pivot, new THREE.BoxGeometry(doorW * 0.92, 0.22, 0.48), matForgedIron, -sd * (doorW * 0.5), hy, 0);
      });
      // Argolla de hierro
      addMalla(pivot, new THREE.TorusGeometry(0.18, 0.04, 6, 10), matForgedIron, -sd * (doorW * 0.80), doorH * 0.44, 0.26);
      gGate.add(pivot);
    });

    wallGroup.add(gGate);
  };

  // Helper: construir escalera de piedra/madera adosada a la cara interior para subir al adarve
  const construirEscaleraInterior = (parent, offsetX, wy, dirSign, edgeRef, sCenter) => {
    const stairRun = 7.8;
    const stairW = 1.65;
    const zInnerStart = -(WALL_HALF_T + 0.15);
    const zStairCenter = zInnerStart - stairW * 0.5;
    const nSteps = 14;
    const stepLen = stairRun / nSteps;
    const stepRise = ADARVE_H / nSteps;

    // Relleno macizo de piedra bajo la escalera + peldaños de roble
    for (let k = 0; k < nSteps; k++) {
      const frac = (k + 0.5) / nSteps;
      const sx = offsetX + dirSign * (frac * stairRun - stairRun * 0.5);
      const topY = wy + (k + 1) * stepRise;
      const botY = wy - 2.2;
      const hBlock = Math.max(0.4, topY - botY);
      // Base de piedra
      addMalla(parent, aplicarUVMetricoCaja(new THREE.BoxGeometry(stepLen + 0.06, hBlock, stairW), 2.4), matStoneWall, sx, botY + hBlock * 0.5, zStairCenter);
      // Huella de roble
      addMalla(parent, aplicarUVMetricoCaja(new THREE.BoxGeometry(stepLen + 0.08, 0.12, stairW + 0.06), 1.8), matOakWood, sx, topY + 0.05, zStairCenter);

      // Colisionadores transitables agrupados en 4 rellanos para permitir subir andando al adarve
      if (k % 3 === 1 || k === nSteps - 1) {
        const sWorld = sCenter + sx;
        const wx = edgeRef.p0.x + edgeRef.ux * sWorld + edgeRef.outX * zStairCenter;
        const wz = edgeRef.p0.z + edgeRef.uz * sWorld + edgeRef.outZ * zStairCenter;
        colliders.push({
          type: 'obb',
          cx: wx,
          cz: wz,
          ux: edgeRef.ux,
          uz: edgeRef.uz,
          hu: stepLen * 1.65,
          hv: stairW * 0.55,
          yMinLocal: topY - 1.2,
          yMaxLocal: topY + 0.14,
          transitable: true,
          superficie: 'madera',
          wall: true
        });
      }
    }

    // Murete / barandilla lateral exterior de la escalera
    const railLen = Math.hypot(stairRun, ADARVE_H);
    const railAng = Math.atan2(ADARVE_H, stairRun) * dirSign;
    addMalla(
      parent,
      aplicarUVMetricoCaja(new THREE.BoxGeometry(railLen, 0.20, 0.18), 2.0),
      matOakWood,
      offsetX,
      wy + ADARVE_H * 0.5 + 0.95,
      zStairCenter - stairW * 0.45,
      { rz: railAng }
    );
    // Postes de barandilla
    [-0.45, 0, 0.45].forEach(f => {
      const px = offsetX + dirSign * f * stairRun;
      const py = wy + (f + 0.5) * ADARVE_H;
      addMalla(parent, new THREE.BoxGeometry(0.16, 1.05, 0.16), matOakWood, px, py + 0.52, zStairCenter - stairW * 0.45);
    });
  };

  // 5. Construir todos los lienzos rectos del polígono fortificado
  let stairsPlaced = 0;
  for (let i = 0; i < nEdges; i++) {
    const e = edges[i];
    if (edit.removedWalls.has(i)) continue;

    editablesWalls.push({ id: i, x: e.midX, z: e.midZ });

    // Recortar huecos de puertas y río en este lienzo
    const cuts = [];
    if (gateCutsByEdge.has(i)) cuts.push(...gateCutsByEdge.get(i));
    if (riverCutsByEdge.has(i)) cuts.push(...riverCutsByEdge.get(i));

    // Puerta manual editada si no hay ya una puerta automática
    if (edit.gates.has(i) && cuts.length === 0) {
      const manualGate = {
        edgeId: i,
        s: e.len * 0.5,
        x: e.midX,
        z: e.midZ,
        outX: e.outX,
        outZ: e.outZ,
        rotY: e.rotY,
        halfClear: 4.6,
        towerR: 3.3
      };
      cuts.push([manualGate.s - (manualGate.halfClear + manualGate.towerR * 0.85), manualGate.s + (manualGate.halfClear + manualGate.towerR * 0.85)]);
      construirGatehouse(manualGate);
    }

    const tramos = recortarSegmento1D(e.len, cuts);
    for (const [sa, sb] of tramos) {
      const segLen = sb - sa;
      if (segLen < 1.4) continue;
      const sMid = (sa + sb) * 0.5;
      const mx = e.p0.x + e.ux * sMid;
      const mz = e.p0.z + e.uz * sMid;
      const wy = getTerrainHeight(mx, mz);

      // Muestreo de terreno a lo largo del tramo para hundir siempre >= 3 m bajo el punto más bajo
      let yMin = wy, yMax = wy;
      const nSamp = Math.max(3, Math.ceil(segLen / 3.5));
      for (let k = 0; k <= nSamp; k++) {
        const s = sa + (k / nSamp) * segLen;
        const sx = e.p0.x + e.ux * s, sz = e.p0.z + e.uz * s;
        const hC = getTerrainHeight(sx, sz);
        const hOut = getTerrainHeight(sx + e.outX * (WALL_HALF_T + PLINTH_EXTRA_OUT), sz + e.outZ * (WALL_HALF_T + PLINTH_EXTRA_OUT));
        const hIn = getTerrainHeight(sx - e.outX * (WALL_HALF_T + PLINTH_EXTRA_IN), sz - e.outZ * (WALL_HALF_T + PLINTH_EXTRA_IN));
        yMin = Math.min(yMin, hC, hOut, hIn);
        yMax = Math.max(yMax, hC);
      }

      const wBase = yMin - DEEP_EMBED;
      const plinthTop = wy + PLINTH_H;
      const adarveY = Math.max(wy + ADARVE_H, yMax + 4.8);
      const parapetTop = adarveY + PARAPET_WALL_H;
      const overlapLen = segLen + 0.55; // solape limpio con torres adyacentes

      const segGroup = new THREE.Group();
      segGroup.position.set(mx, 0, mz);
      segGroup.rotation.y = e.rotY;

      // A. Zócalo en talud ensanchado enterrado >= 3 m bajo groundY
      const plinthH = Math.max(2.6, plinthTop - wBase);
      const gPlinth = crearPrismaTalud(
        THREE,
        overlapLen,
        plinthH,
        WALL_HALF_T + PLINTH_EXTRA_OUT,
        WALL_HALF_T + PLINTH_EXTRA_IN,
        WALL_HALF_T,
        WALL_HALF_T,
        2.8
      );
      addMalla(segGroup, gPlinth, matStoneWall, 0, wBase + plinthH * 0.5, 0);

      // Moldura divisoria del zócalo (baquetón de piedra)
      addMalla(
        segGroup,
        aplicarUVMetricoCaja(new THREE.BoxGeometry(overlapLen, 0.24, WALL_THICK + 0.22), 2.4),
        matStoneTrim,
        0,
        plinthTop + 0.08,
        0.04
      );

      // B. Lienzo grueso principal (2.7 m de grosor hasta el nivel del adarve)
      const bodyH = Math.max(2.2, adarveY - plinthTop);
      addMalla(
        segGroup,
        aplicarUVMetricoCaja(new THREE.BoxGeometry(overlapLen, bodyH, WALL_THICK), 2.9),
        matStoneWall,
        0,
        plinthTop + bodyH * 0.5,
        0
      );

      // C. Contrafuertes exteriores verticales salientes cada 8–10 m (enterrados bajo groundY)
      if (segLen >= 5.5) {
        const nBut = Math.max(1, Math.floor(segLen / 8.8));
        for (let bi = 0; bi < nBut; bi++) {
          const bx = -segLen * 0.5 + ((bi + 0.5) / nBut) * segLen;
          const bTopLower = wy + 3.4;
          const bTopUpper = adarveY - 0.55;
          const bLowH = Math.max(2.2, bTopLower - wBase);
          const bUpH = Math.max(1.5, bTopUpper - bTopLower);

          // Cuerpo inferior del contrafuerte (en talud, más saliente)
          const gButLow = crearPrismaTalud(THREE, 1.32, bLowH, 1.25, 0.1, 0.92, 0.1, 2.5);
          addMalla(segGroup, gButLow, matStoneWall, bx, wBase + bLowH * 0.5, WALL_HALF_T);

          // Cuerpo superior escalonado
          addMalla(segGroup, aplicarUVMetricoCaja(new THREE.BoxGeometry(1.16, bUpH, 0.86), 2.5), matStoneWall, bx, bTopLower + bUpH * 0.5, WALL_HALF_T + 0.36);

          // Remate inclinado (albardilla) del contrafuerte
          const gButCap = crearPrismaTalud(THREE, 1.26, 0.42, 0.88, 0.08, 0.12, 0.08, 2.0);
          addMalla(segGroup, gButCap, matStoneTrim, bx, bTopUpper + 0.21, WALL_HALF_T);
        }
      }

      // D. Cornisa exterior saliente con ménsulas/matacanes de piedra
      const corniceOverhang = 0.42;
      const nCorb = Math.max(2, Math.floor(segLen / 1.75));
      for (let ci = 0; ci < nCorb; ci++) {
        const cx = -segLen * 0.5 + ((ci + 0.5) / nCorb) * segLen;
        addMalla(segGroup, aplicarUVMetricoCaja(new THREE.BoxGeometry(0.36, 0.68, 0.56), 1.8), matStoneTrim, cx, adarveY - 0.34, WALL_HALF_T + corniceOverhang * 0.48);
      }
      addMalla(
        segGroup,
        aplicarUVMetricoCaja(new THREE.BoxGeometry(overlapLen, 0.36, WALL_THICK + corniceOverhang + 0.16), 2.4),
        matStoneTrim,
        0,
        adarveY + 0.12,
        corniceOverhang * 0.45
      );

      // E. Parapeto exterior continuo + almenas 3D gruesas con albardillas + saeteras
      const parThick = 0.82;
      const parZ = WALL_HALF_T + corniceOverhang - parThick * 0.5;
      addMalla(
        segGroup,
        aplicarUVMetricoCaja(new THREE.BoxGeometry(overlapLen, PARAPET_WALL_H, parThick), 2.5),
        matStoneWall,
        0,
        adarveY + PARAPET_WALL_H * 0.5,
        parZ
      );

      const nMerl = Math.max(1, Math.floor(segLen / 2.35));
      const mStep = segLen / nMerl;
      for (let mi = 0; mi < nMerl; mi++) {
        const mxOff = -segLen * 0.5 + (mi + 0.5) * mStep;
        const mW = Math.min(1.42, mStep * 0.58);
        // Merlón grueso 3D
        addMalla(segGroup, aplicarUVMetricoCaja(new THREE.BoxGeometry(mW, MERLON_H, parThick), 2.4), matStoneWall, mxOff, parapetTop + MERLON_H * 0.5, parZ);
        // Albardilla superior inclinada/biselada de piedra labrada
        const gCap = crearPrismaTalud(THREE, mW + 0.16, 0.24, parThick * 0.5 + 0.08, parThick * 0.5 + 0.08, parThick * 0.34, parThick * 0.34, 2.0);
        addMalla(segGroup, gCap, matStoneTrim, mxOff, parapetTop + MERLON_H + 0.12, parZ);
        // Saetera vertical rehundida en merlones alternos
        if (mi % 2 === 0 && mW >= 1.05) {
          agregarSaetera(segGroup, mxOff, parapetTop + MERLON_H * 0.22, parZ + parThick * 0.5, 1, 0.92);
        }
      }

      // Saeteras a media altura del lienzo (entre contrafuertes)
      if (segLen >= 7.0) {
        const nWallSlits = Math.max(1, Math.floor(segLen / 9.5));
        for (let si = 0; si < nWallSlits; si++) {
          const sx = -segLen * 0.5 + ((si + 0.5) / nWallSlits) * segLen;
          agregarSaetera(segGroup, sx, plinthTop + bodyH * 0.55, WALL_HALF_T, 1, 1.35);
        }
      }

      // F. Adarve (paso de ronda) transitable en la cara interior + barandilla de seguridad
      const walkW = WALL_THICK - parThick + 0.18;
      const walkZ = -(WALL_HALF_T - walkW * 0.5) - 0.06;
      addMalla(segGroup, aplicarUVMetricoCaja(new THREE.BoxGeometry(segLen, 0.16, walkW), 2.2), matOakWood, 0, adarveY + 0.32, walkZ);
      // Barandilla interior (lado pueblo)
      const railZ = -(WALL_HALF_T + 0.02);
      addMalla(segGroup, aplicarUVMetricoCaja(new THREE.BoxGeometry(segLen, 0.14, 0.16), 2.2), matOakWood, 0, adarveY + 1.18, railZ);
      const nPosts = Math.max(2, Math.floor(segLen / 3.4) + 1);
      for (let pi = 0; pi < nPosts; pi++) {
        const px = -segLen * 0.48 + (pi / Math.max(1, nPosts - 1)) * (segLen * 0.96);
        addMalla(segGroup, new THREE.BoxGeometry(0.14, 0.96, 0.14), matOakWood, px, adarveY + 0.72, railZ);
      }

      // G. Escalera interior de acceso al adarve en tramos despejados (cada ~3 lienzos)
      if (segLen >= 12.5 && i % 3 === 1 && stairsPlaced < 4) {
        construirEscaleraInterior(segGroup, 0, wy, (i % 2 === 0 ? 1 : -1), e, sMid);
        stairsPlaced++;
      }

      wallGroup.add(segGroup);

      // H. Colisionadores precisos OBB (cuerpo principal con adarve transitable + parapeto exterior sólido)
      const colWallZ = parZ - 0.16;
      colliders.push({
        type: 'obb',
        cx: mx + e.outX * 0.22,
        cz: mz + e.outZ * 0.22,
        ux: e.ux,
        uz: e.uz,
        hu: segLen * 0.5,
        hv: WALL_HALF_T + 0.22,
        yMinLocal: wBase,
        yMaxLocal: adarveY + 0.36,
        transitable: true,
        superficie: 'piedra',
        wall: true
      });
      colliders.push({
        type: 'obb',
        cx: mx + e.outX * colWallZ,
        cz: mz + e.outZ * colWallZ,
        ux: e.ux,
        uz: e.uz,
        hu: segLen * 0.5,
        hv: 0.48,
        yMinLocal: adarveY,
        yMaxLocal: parapetTop + MERLON_H + 0.5,
        transitable: false,
        superficie: 'piedra',
        wall: true
      });
    }
  }

  // 6. Torres defensivas robustas en los vértices del polígono (salvo junto a puertas o cruces de río)
  for (let i = 0; i < nEdges; i++) {
    const prevIdx = (i - 1 + nEdges) % nEdges;
    if (edit.removedWalls.has(i) && edit.removedWalls.has(prevIdx)) continue;
    const v = verts[i];
    const nearGate = wallGates.some(g => Math.hypot(v.x - g.x, v.z - g.z) < g.halfClear + g.towerR + 5.0);
    const nearRiver = wallRiverCrossings.some(rc =>
      Math.hypot(v.x - rc.pA.x, v.z - rc.pA.z) < 6.0 || Math.hypot(v.x - rc.pB.x, v.z - rc.pB.z) < 6.0
    );
    if (nearGate || nearRiver) continue;

    // Alterna torres octogonales con tejado de pizarra oscura y torres cilíndricas almenadas abiertas
    const isCrenelOpen = (i % 3 === 0) || (styleObj && styleObj.towerStyle === 'square');
    construirTorreDefensiva(v.x, v.z, {
      sides: isCrenelOpen ? 10 : 8,
      shaftR: isCrenelOpen ? 3.85 : 3.65,
      height: isCrenelOpen ? 10.4 : 10.9,
      hasRoof: !isCrenelOpen,
      roofH: 4.8,
      rotY: Math.atan2(v.x, v.z)
    });
  }

  // 7. Construir Puertas Monumentales Fortificadas (Gatehouses) en todas las entradas de caminos
  wallGates.forEach(construirGatehouse);

  // 8. Puentes fortificados sobre cruces de río (si cfg.hasRiver) con los mismos materiales PBR
  wallRiverCrossings.forEach((rc) => {
    const pA = rc.pA, pB = rc.pB;
    const dx = pB.x - pA.x, dz = pB.z - pA.z;
    const L = Math.hypot(dx, dz) || 1;
    const angBridge = -Math.atan2(dz, dx);
    const yGroundA = getTerrainHeight(pA.x, pA.z);
    const yGroundB = getTerrainHeight(pB.x, pB.z);
    const yDeckA = yGroundA + ADARVE_H;
    const yDeckB = yGroundB + ADARVE_H;

    construirTorreDefensiva(pA.x, pA.z, { sides: 8, shaftR: 3.1, height: 10.2, hasRoof: false, rotY: angBridge });
    construirTorreDefensiva(pB.x, pB.z, { sides: 8, shaftR: 3.1, height: 10.2, hasRoof: false, rotY: angBridge });

    if (typeof construirTablero === 'function') {
      construirTablero(wallGroup, pA, pB, {
        ancho: WALL_THICK, hA: yDeckA, hB: yDeckB, arco: -0.45, grosor: 0.42, tramos: 10, mat: matOakWood
      });
    }
  });

  // 9. Hornear desgaste vertical (humedad/musgo en base + manchas de lluvia bajo almenas) en coordenadas locales del pueblo
  wallGroup.updateMatrixWorld(true);
  const invWallMatrix = new THREE.Matrix4().copy(wallGroup.matrixWorld).invert();
  wallGroup.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.vertexColors) return;
    pintarDesgasteVertical(THREE, o, invWallMatrix, getTerrainHeight, profile, ADARVE_H + PARAPET_WALL_H);
  });

  return { verts, edges, wallGates };
}
