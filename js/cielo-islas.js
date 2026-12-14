// Cielo PBR panorámico de islas flotantes (albedo + normales + rugosidad + profundidad):
// - Sol HDR dinámico alineado con hora/acimut del motor, ocluido por las islas usando el mapa de profundidad
// - Rayos crepusculares (god-rays) y contraluz alrededor de las siluetas y arcos rocosos
// - Reiluminación dinámica con normales en espacio tangente de la esfera celeste (islas + fase del planeta)
// - Brillos especulares del sol sobre cascadas y roca húmeda guiados por el mapa de rugosidad
// - Perspectiva aérea / niebla por profundidad + cielo nocturno estrellado en las zonas abiertas
// Compatible con EntornoAgua (IBL PMREM + reflejos del agua) y con MUNDOS_BASE.
import * as THREE from 'three';

const rutaMundos = r => (typeof r === 'string' && r && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(r) ? (globalThis.MUNDOS_BASE || '') : '') + r;

const MAPAS = [
  ['albedo', 'tAlbedo', true],
  ['normal', 'tNormal', false],
  ['roughness', 'tRough', false],
  ['depth', 'tDepth', false]
];

const VS = /* glsl */`
  varying highp vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 100.0, 1.0);
    gl_Position = p.xyww;
  }`;

const FS = /* glsl */`
  precision highp float;

  uniform sampler2D tAlbedo;
  uniform sampler2D tNormal;
  uniform sampler2D tRough;
  uniform sampler2D tDepth;

  uniform float uTiempo;
  uniform float uDia;
  uniform float uOcaso;
  uniform float uHoraDorada;
  uniform float uNiebla;
  uniform float uBrillo;
  uniform float uRealismo;
  uniform float uGiro;
  uniform vec3 uDirSol;
  uniform vec3 uColorSol;
  uniform vec3 uHorizonte;

  varying highp vec3 vDir;

  const float PI = 3.14159265359;
  const float TAU = 6.28318530718;

  // Mapeo equirectangular calibrado para 16:9 con las islas elevadas en el cielo:
  // elev=0° -> v=0.24 (mar de nubes bajo las islas), elev=+30° -> v=0.49 (islas flotando en altura),
  // elev=+53° -> v=0.675 (planeta circular), elev=+90° -> v=0.98
  vec2 dirAUV(vec3 d) {
    float u = fract(atan(d.z, d.x) / TAU + 0.5 + uGiro);
    float elev = asin(clamp(d.y, -1.0, 1.0));
    float v = clamp(0.24 + elev * 0.47, 0.004, 0.996);
    return vec2(u, v);
  }

  float hash31(vec3 p) {
    p = fract(p * vec3(443.8975, 397.2973, 491.1871));
    p += dot(p, p.yxz + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  vec3 estrellasNoche(vec3 d, float t, float noche) {
    if (noche <= 0.01 || d.y < -0.02) return vec3(0.0);
    vec3 res = vec3(0.0);
    vec3 g1 = floor(d * 185.0);
    float h1 = hash31(g1);
    if (h1 > 0.9915) {
      vec3 c = normalize(g1 + 0.5 + (vec3(hash31(g1 + 1.1), hash31(g1 + 2.3), hash31(g1 + 3.7)) - 0.5) * 0.58);
      float dist = length(d - c) * 185.0;
      float pto = smoothstep(0.42, 0.0, dist);
      float parp = 0.72 + 0.28 * sin(t * (1.7 + fract(h1 * 71.3) * 3.1) + h1 * 120.0);
      vec3 col = mix(vec3(0.76, 0.88, 1.0), vec3(1.0, 0.90, 0.76), fract(h1 * 37.9));
      res += col * pto * parp * 1.45;
    }
    vec3 g2 = floor(d * 320.0);
    float h2 = hash31(g2 + 17.7);
    if (h2 > 0.9945) {
      vec3 c = normalize(g2 + 0.5);
      float pto = smoothstep(0.44, 0.0, length(d - c) * 320.0);
      res += vec3(0.82, 0.90, 1.0) * pto * 0.65;
    }
    return res * noche * smoothstep(0.02, 0.24, d.y);
  }

  void main() {
    vec3 d = normalize(vDir);
    vec3 sol = normalize(uDirSol);
    float cosSol = dot(d, sol);

    // Base tangente exacta en la esfera celeste interior:
    // T = derecha en pantalla (+u), B = arriba en pantalla (+v), N_base = hacia la cámara (-d)
    vec3 horizVec = vec3(-d.z, 0.0, d.x);
    float lenH = length(horizVec);
    vec3 T = lenH > 0.0001 ? horizVec / lenH : vec3(1.0, 0.0, 0.0);
    vec3 N_base = -d;
    vec3 B = normalize(cross(N_base, T));

    // Coordenadas UV exactas sin desplazamiento por profundidad (evita dobles siluetas
    // y halos al desplazar píxeles sobre lianas finas o bordes de islas al caminar)
    vec2 uv = dirAUV(d);

    // Muestreo de los 4 mapas PBR (albedo llega linealizado desde SRGBColorSpace)
    vec3 albedo = texture2D(tAlbedo, uv).rgb;
    vec3 nmRaw = texture2D(tNormal, uv).xyz * 2.0 - 1.0;
    float rough = clamp(texture2D(tRough, uv).r, 0.04, 1.0);
    float depth = texture2D(tDepth, uv).r;

    // Región espacial acotada del planeta anillado y sus dos lunas para que ninguna liana
    // ni borde de isla pueda clasificarse nunca como astro ni recibir su halo atmosférico
    float zLunaIzq = smoothstep(1.15, 0.85, length((uv - vec2(0.343, 0.752)) / vec2(0.028, 0.048)));
    float zLunaDer = smoothstep(1.15, 0.85, length((uv - vec2(0.715, 0.753)) / vec2(0.024, 0.040)));
    float zPlaneta = smoothstep(1.08, 0.90, length((uv - vec2(0.595, 0.675)) / vec2(0.102, 0.155)));
    vec2 pAnillo = uv - vec2(0.570, 0.672);
    vec2 rAnillo = vec2(dot(pAnillo, vec2(0.8335, -0.5525)) / 0.222, dot(pAnillo, vec2(0.5525, 0.8335)) / 0.068);
    float zAnillo = smoothstep(1.12, 0.88, length(rAnillo));
    float zonaAstro = max(max(zLunaIzq, zLunaDer), max(zPlaneta, zAnillo));

    // Separación limpia de capas:
    // - mIsla: islas flotantes, arcos, lianas, árboles y mar de nubes
    // - mAstro: planeta anillado y lunas (restringido estrictamente a zonaAstro)
    // - mCielo: cielo abierto detrás de todo
    float curvaNorm = length(nmRaw.xy);
    float mDepth = smoothstep(0.04, 0.18, depth);
    float tieneGeo = max(1.0 - smoothstep(0.87, 0.965, rough), smoothstep(0.04, 0.12, curvaNorm));
    float enZonaCielo = smoothstep(0.43, 0.50, uv.y);
    float mIsla = mDepth * mix(1.0, tieneGeo, enZonaCielo);

    // Lianas finas que el mapa de profundidad atenúe pero siguen nítidas en rugosidad y albedo oscuro
    float lumaAlb = dot(albedo, vec3(0.299, 0.587, 0.114));
    float esLianaFina = (1.0 - zonaAstro) * enZonaCielo * (1.0 - smoothstep(0.74, 0.88, rough)) * smoothstep(0.30, 0.12, lumaAlb);
    mIsla = max(mIsla, esLianaFina);

    // Limpieza del sangrado de cielo azul diurno en los bordes antialiasing de lianas y siluetas
    float esCascadaMask = smoothstep(0.38, 0.12, rough);
    float esColorCielo = smoothstep(0.015, 0.095, albedo.b - max(albedo.r, albedo.g * 0.94)) * smoothstep(0.08, 0.24, albedo.b);
    float bordeSilueta = enZonaCielo * max(1.0 - smoothstep(0.18, 0.55, depth), smoothstep(0.75, 0.94, rough));
    float haloDia = esColorCielo * bordeSilueta * (1.0 - esCascadaMask);
    mIsla *= (1.0 - haloDia * 0.90);

    float siluetaAstro = 1.0 - smoothstep(0.955, 0.992, rough);
    float mAstro = (1.0 - mIsla) * zonaAstro * max(smoothstep(0.035, 0.10, curvaNorm), siluetaAstro);
    float mCielo = clamp(1.0 - mIsla - mAstro, 0.0, 1.0);

    // Normales en espacio mundo reconstruidas con el marco TBN de la esfera:
    // - N_isla amplifica el relieve tangencial para esculpir aristas, grietas y voladizos de roca
    // - N_astro mantiene la curvatura esférica exacta del planeta y sus lunas
    vec2 nmXY = nmRaw.xy * 1.50;
    vec3 N_isla = normalize(T * nmXY.x + B * nmXY.y + N_base * max(nmRaw.z, 0.12));
    vec3 N_astro = normalize(T * nmRaw.x + B * nmRaw.y + N_base * max(nmRaw.z, 0.08));

    float dia = clamp(uDia, 0.0, 1.0);
    float noche = 1.0 - dia;
    float oro = clamp(max(uOcaso, uHoraDorada * 0.62), 0.0, 1.0);
    float solArriba = smoothstep(-0.07, 0.06, sol.y);

    // 1. Reiluminación 3D dinámica combinando los 4 mapas (albedo + normales + profundidad + rugosidad)
    // Dirección de luz activa: sol de día/atardecer, luna opuesta de noche
    vec3 dirLuna = normalize(vec3(-sol.x * 0.75 + 0.25, max(0.32, -sol.y * 0.7 + 0.36), -sol.z * 0.75 - 0.18));
    vec3 L = dia > 0.08 ? sol : dirLuna;

    // Autosombreado direccional y oclusión de cavidades desde el mapa de profundidad (sin deformar UVs ni crear halos)
    float sombraRelieve = 1.0;
    float aoRelieve = 1.0;
    if (mIsla > 0.04 && tieneGeo > 0.05) {
      vec2 dirLuzUV = vec2(dot(L, T), dot(L, B));
      float lenLuz = length(dirLuzUV);
      vec2 pasoLuz = (lenLuz > 0.02 ? dirLuzUV / lenLuz : vec2(0.0, 1.0)) * vec2(0.0018, 0.0032);
      float ocl = 0.0;
      float d1 = texture2D(tDepth, vec2(fract(uv.x + pasoLuz.x), clamp(uv.y + pasoLuz.y, 0.004, 0.996))).r;
      float d2 = texture2D(tDepth, vec2(fract(uv.x + pasoLuz.x * 2.6), clamp(uv.y + pasoLuz.y * 2.6, 0.004, 0.996))).r;
      float d3 = texture2D(tDepth, vec2(fract(uv.x + pasoLuz.x * 5.2), clamp(uv.y + pasoLuz.y * 5.2, 0.004, 0.996))).r;
      ocl += smoothstep(0.012, 0.12, d1 - depth) * 0.55;
      ocl += smoothstep(0.016, 0.14, d2 - depth) * 0.40;
      ocl += smoothstep(0.020, 0.16, d3 - depth) * 0.28;
      sombraRelieve = 1.0 - clamp(ocl, 0.0, 0.68) * tieneGeo;

      // Cavidades y crestas locales en profundidad ignorando píxeles de cielo abierto para no oscurecer bordes
      float cR = texture2D(tDepth, vec2(fract(uv.x + 0.0012), uv.y)).r;
      float cL = texture2D(tDepth, vec2(fract(uv.x - 0.0012), uv.y)).r;
      float cU = texture2D(tDepth, vec2(uv.x, clamp(uv.y + 0.0021, 0.004, 0.996))).r;
      float cD = texture2D(tDepth, vec2(uv.x, clamp(uv.y - 0.0021, 0.004, 0.996))).r;
      float wR = step(0.06, cR), wL = step(0.06, cL), wU = step(0.06, cU), wD = step(0.06, cD);
      float wSum = wR + wL + wU + wD;
      if (wSum > 0.5) {
        float avgD = (cR * wR + cL * wL + cU * wU + cD * wD) / wSum;
        aoRelieve = mix(1.0, clamp(1.0 + (depth - avgD) * 2.2, 0.74, 1.14), tieneGeo);
      }
    }

    float ndl = dot(N_isla, L);
    float luzDirecta = smoothstep(-0.18, 0.80, ndl) * sombraRelieve;
    // Iluminación hemisférica (caras superiores reciben cielo; voladizos inferiores caen en sombra)
    float hemi = clamp(N_isla.y * 0.5 + 0.5, 0.0, 1.0);
    float sombreadoIsla = mix(0.30, 1.34, luzDirecta) * mix(0.76, 1.12, hemi) * aoRelieve;

    vec3 tinteLuz = mix(vec3(1.02, 0.99, 0.95), uColorSol * 1.18, 0.55 + 0.45 * oro);
    tinteLuz = mix(vec3(0.42, 0.54, 0.82), tinteLuz, dia);
    vec3 tinteSombra = mix(vec3(0.09, 0.14, 0.27), vec3(0.56, 0.72, 0.94), dia);
    tinteSombra = mix(tinteSombra, vec3(0.50, 0.38, 0.56), oro * 0.55 * dia);

    // Neutraliza cualquier resto de tinte celeste diurno en los píxeles de borde durante ocaso y noche
    vec3 albedoIsla = mix(albedo, vec3(min(albedo.r, albedo.g)) * 0.55, haloDia * (0.85 * noche + 0.45 * oro));
    vec3 colIsla = albedoIsla * mix(tinteSombra, tinteLuz, luzDirecta) * sombreadoIsla;

    // Brillo especular GGX guiado por rugosidad (cascadas y roca húmeda) + centelleo del agua
    vec3 V = -d;
    vec3 H = normalize(L + V);
    float ndh = max(dot(N_isla, H), 0.0);
    float lisura = 1.0 - rough;
    float expSpec = mix(12.0, 210.0, lisura * lisura);
    float fuerzaSpec = pow(lisura, 2.0) * (0.24 + 1.55 * smoothstep(0.50, 0.90, lisura));
    float esCascada = esCascadaMask * mIsla;
    float centelleo = 0.80 + 0.28 * sin(uv.y * 190.0 + uTiempo * 6.5 + uv.x * 45.0);
    float spec = pow(ndh, expSpec) * fuerzaSpec * (0.30 + 0.70 * max(ndl, 0.0)) * sombraRelieve * mix(1.0, centelleo, esCascada);
    colIsla += uColorSol * spec * (0.25 + 1.35 * dia) * (0.65 + 0.55 * oro);

    // Contraluz cálido (rim light) en los bordes de islas y follaje cuando el sol está detrás
    float fresnelIsla = pow(1.0 - max(dot(N_isla, V), 0.0), 2.4);
    float contraSol = pow(max(cosSol, 0.0), 3.0) * solArriba;
    vec3 rimCol = mix(vec3(1.0, 0.92, 0.76), vec3(1.0, 0.56, 0.24), oro);
    colIsla += rimCol * fresnelIsla * contraSol * (0.35 + 0.75 * oro) * (0.35 + 0.65 * depth) * mIsla;

    // 2. Fase dinámica del planeta anillado y sus lunas usando su normal esférica exacta
    float ndlAstro = dot(N_astro, L);
    float fresnelAstro = pow(1.0 - max(dot(N_astro, V), 0.0), 2.4);
    float faseAstro = clamp((ndlAstro + 0.25) / 1.25, 0.0, 1.0);
    vec3 colAstro = albedo * mix(vec3(0.14, 0.20, 0.36), mix(vec3(1.05, 1.02, 0.98), uColorSol * 1.12, oro * 0.65), faseAstro);
    colAstro *= mix(0.45, 1.05, dia);
    // Borde atmosférico luminoso del planeta hacia el sol
    colAstro += mix(vec3(0.45, 0.78, 1.0), rimCol, oro * 0.7) * fresnelAstro * (0.25 + 0.55 * faseAstro) * 0.45;

    // 3. Cielo abierto adaptado a día, atardecer y noche + estrellas nocturnas
    vec3 cieloBase = albedo;
    // Tinte de atardecer/amanecer en el cielo abierto
    float elevPos = max(d.y, 0.0);
    vec3 cieloOcaso = mix(vec3(0.16, 0.22, 0.46), vec3(1.05, 0.52, 0.24), pow(1.0 - elevPos, 2.2) * (0.45 + 0.55 * smoothstep(-0.2, 0.9, cosSol)));
    cieloBase = mix(cieloBase, cieloBase * 0.42 + cieloOcaso * 0.68, oro * 0.78 * dia);
    // Noche profunda en el cielo abierto + estrellas
    vec3 cieloNoche = mix(vec3(0.015, 0.025, 0.065), vec3(0.04, 0.065, 0.13), pow(1.0 - elevPos, 2.0));
    cieloBase = mix(cieloNoche, cieloBase, smoothstep(0.0, 0.85, dia));

    // Sutil separación atmosférica por profundidad (sin niebla gris) para que las islas se sientan lejanas en altura
    vec3 veloLejano = mix(cieloNoche * 1.15, mix(vec3(0.46, 0.66, 0.86), vec3(0.88, 0.56, 0.36), oro * 0.7), dia);
    float fDistCielo = mix(0.08, 0.22, 1.0 - smoothstep(0.08, 0.92, depth)) * tieneGeo;
    colIsla = mix(colIsla, veloLejano, fDistCielo);

    cieloBase += estrellasNoche(d, uTiempo, noche);

    // Mezcla limpia de las 3 capas (cielo abierto + planeta + islas) y ajuste de radiancia
    vec3 color = (cieloBase * mCielo + colAstro * mAstro + colIsla * mIsla) * uBrillo;

    // 4. Perspectiva aérea coherente con la niebla real del escenario (uNiebla):
    // - En uNiebla = 0: sin niebla artificial (terreno e islas igualmente nítidos).
    // - En uNiebla > 0: TODAS las islas del cielo (incluso depth=1) están más lejos que el terreno 3D,
    //   por lo que reciben niebla base igual o mayor que el borde lejano del terreno (igualando uHorizonte),
    //   atenuada suavemente con la altura, más bruma extra en las islas más lejanas (depth bajo).
    float niebla01 = clamp(uNiebla, 0.0, 1.0);
    if (niebla01 > 0.001) {
      float altAten = mix(1.0, 0.42, smoothstep(0.0, 0.48, max(d.y, 0.0)));
      float profLejana = 1.0 - smoothstep(0.05, 0.88, depth);
      vec3 colNieblaAtm = mix(uHorizonte, mix(uHorizonte, vec3(1.0, 0.68, 0.40), 0.32), oro * 0.5 * dia);
      float nieblaBase = pow(niebla01, 0.78) * 0.76 * altAten;
      float nieblaProf = profLejana * (0.34 * niebla01 + 0.16 * oro * max(cosSol, 0.0)) * altAten;
      float fNieblaIsla = clamp(nieblaBase + nieblaProf, 0.0, 0.92) * mIsla;
      float fNieblaCielo = clamp(nieblaBase * 0.55 * (1.0 - smoothstep(0.0, 0.36, max(d.y, 0.0))), 0.0, 0.68) * (1.0 - mIsla);
      color = mix(color, colNieblaAtm, max(fNieblaIsla, fNieblaCielo));
    }

    // 5. Sol HDR dinámico + oclusión real detrás de las islas y planeta + rayos crepusculares
    if (solArriba > 0.001) {
      // Oclusión: el sol se ve solo en cielo abierto (detrás de islas y del cuerpo del planeta)
      float oclSol = clamp(1.0 - mIsla - mAstro * 0.92, 0.0, 1.0);

      // Disco solar HDR y corona interior (nítidos y bloqueados por las islas)
      float disco = smoothstep(0.9990, 0.99972, cosSol);
      float corona = pow(max(cosSol, 0.0), 120.0) * (0.75 + 0.85 * oro);
      float mieMedio = pow(max(cosSol, 0.0), 22.0) * (0.28 + 0.52 * oro);
      float mieAmplio = pow(max(cosSol, 0.0), 5.0) * (0.16 + 0.38 * oro);

      vec3 colHalo = mix(vec3(1.0, 0.95, 0.84), vec3(1.0, 0.54, 0.22), oro);

      // Rayos crepusculares ligeros (6 muestras hacia el sol solo en el cono solar)
      float rayos = 0.0;
      if (cosSol > 0.55 && uRealismo > 0.5) {
        vec2 uvSol = dirAUV(sol);
        vec2 delta = uvSol - uv;
        // Envoltura más corta en U por continuidad 360°
        if (delta.x > 0.5) delta.x -= 1.0;
        if (delta.x < -0.5) delta.x += 1.0;
        vec2 paso = delta * 0.12;
        vec2 q = uv;
        float peso = 0.26;
        for (int i = 0; i < 6; i++) {
          q = vec2(fract(q.x + paso.x), clamp(q.y + paso.y, 0.004, 0.996));
          float dM = texture2D(tDepth, q).r;
          float libre = 1.0 - smoothstep(0.03, 0.16, dM);
          rayos += libre * peso;
          peso *= 0.78;
        }
        rayos *= smoothstep(0.55, 0.96, cosSol) * (0.35 + 0.65 * oro);
      }

      float sobreHor = smoothstep(-0.04, 0.05, d.y);
      float atenSolNiebla = 1.0 - 0.42 * niebla01;
      // Halo atmosférico: intenso en cielo libre y con velo aéreo suave delante de islas lejanas
      float veloAereo = mix(oclSol, 1.0, (1.0 - depth) * 0.38);
      color += colHalo * (mieAmplio * veloAereo + mieMedio * mix(oclSol, 1.0, 0.22) + corona * oclSol) * solArriba * (0.38 + 0.62 * dia) * uBrillo * atenSolNiebla;
      color += colHalo * rayos * (0.42 + 0.55 * oro) * solArriba * (0.45 + 0.55 * dia) * sobreHor * uBrillo;
      // Disco solar HDR (activa Bloom suavemente cuando asoma entre islas o arcos)
      color += uColorSol * disco * (3.4 + 1.8 * oro) * oclSol * solArriba * sobreHor * uBrillo * atenSolNiebla;
    }

    // 6. Fusión con el horizonte solo cuando hay niebla activa; bajo el horizonte funde suavemente el fondo
    if (niebla01 > 0.001) {
      float brumaHoriz = smoothstep(-0.10, 0.12 + 0.18 * niebla01, d.y);
      color = mix(uHorizonte, color, mix(1.0 - 0.85 * pow(niebla01, 0.75), 1.0, brumaHoriz));
    }
    color = mix(uHorizonte, color, smoothstep(-0.36, -0.08, d.y));

    gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class CieloIslasPBR {
  constructor(ruta) {
    this.ruta = (ruta || 'assets/cielos/') + 'islas/';
    const neutro = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
    neutro.needsUpdate = true;
    const blanco = new THREE.DataTexture(new Uint8Array([220, 220, 220, 255]), 1, 1);
    blanco.needsUpdate = true;
    const negro = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    negro.needsUpdate = true;
    const cieloDef = new THREE.DataTexture(new Uint8Array([120, 175, 215, 255]), 1, 1);
    cieloDef.colorSpace = THREE.SRGBColorSpace;
    cieloDef.needsUpdate = true;

    this.uniforms = {
      tAlbedo: { value: cieloDef },
      tNormal: { value: neutro },
      tRough: { value: blanco },
      tDepth: { value: negro },
      uTiempo: { value: 0 },
      uDia: { value: 1 },
      uOcaso: { value: 0 },
      uHoraDorada: { value: 0 },
      uNiebla: { value: 0.35 },
      uBrillo: { value: 1.15 },
      uRealismo: { value: 1 },
      uGiro: { value: 0 },
      uDirSol: { value: new THREE.Vector3(0.45, 0.55, 0.55).normalize() },
      uColorSol: { value: new THREE.Color('#fff4e0') },
      uHorizonte: { value: new THREE.Color('#bcd3e6') }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VS,
      fragmentShader: FS,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: true
    });

    this.malla = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), mat);
    this.malla.frustumCulled = false;
    this.malla.renderOrder = -1000;
    this.malla.name = 'cielo-islas-pbr';
    this.cargadas = 0;
    this.firma = 'islas:0';
  }

  cargar(alListo) {
    if (this._cargando) return;
    this._cargando = true;
    const cargador = new THREE.TextureLoader();
    MAPAS.forEach(([nombre, uni, esColor]) => {
      cargador.load(
        rutaMundos(this.ruta + nombre + '.jpg'),
        t => {
          t.colorSpace = esColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.ClampToEdgeWrapping;
          t.minFilter = THREE.LinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.generateMipmaps = false; // evita la línea de costura en el salto de atan
          this.uniforms[uni].value = t;
          this.cargadas++;
          this._actualizarFirma();
          if (alListo) alListo();
        },
        undefined,
        () => console.warn('Cielo Islas PBR: no se pudo cargar ' + nombre)
      );
    });
  }

  _actualizarFirma() {
    const u = this.uniforms;
    this.firma = [
      'islas',
      this.cargadas,
      u.uDia.value.toFixed(2),
      u.uOcaso.value.toFixed(2),
      u.uDirSol.value.x.toFixed(2),
      u.uDirSol.value.y.toFixed(2)
    ].join(':');
  }

  ajustar(opts) {
    if (!opts) return;
    const u = this.uniforms;
    if (opts.dia != null) u.uDia.value = THREE.MathUtils.clamp(opts.dia, 0, 1);
    if (opts.ocaso != null) u.uOcaso.value = THREE.MathUtils.clamp(opts.ocaso, 0, 1);
    if (opts.horaDorada != null) u.uHoraDorada.value = THREE.MathUtils.clamp(opts.horaDorada, 0, 1);
    if (opts.niebla != null) u.uNiebla.value = THREE.MathUtils.clamp(opts.niebla, 0, 1);
    if (opts.brillo != null) u.uBrillo.value = opts.brillo;
    if (opts.realismo != null) u.uRealismo.value = opts.realismo ? 1 : 0;
    if (opts.giro != null) u.uGiro.value = opts.giro;
    if (opts.dirSol) u.uDirSol.value.copy(opts.dirSol).normalize();
    if (opts.colorSol) u.uColorSol.value.copy(opts.colorSol);
    if (opts.horizonte) u.uHorizonte.value.copy(opts.horizonte);
    this._actualizarFirma();
  }

  actualizar(tiempo) {
    this.uniforms.uTiempo.value = tiempo;
  }

  // Copia para reflejos del agua e IBL PMREM (comparte geometría y material)
  copia() {
    const m = new THREE.Mesh(this.malla.geometry, this.malla.material);
    m.frustumCulled = false;
    return m;
  }
}
