// Fuego, iluminación y volcanismo 3D: antorchas, braseros, hogueras, cristales luminosos y fumarolas de lava
import * as THREE from 'three';
import { geoRocaForma, materialRoca } from '../rocas.js';
import { crearMaterialPolyHaven } from '../fotorrealismo.js';
import { E, clamp, prepararGeoDetalle, prepararGeoPuerta, _prepararGeoTubo, _crearMaterialMetalForjado, crearRnd, texturaBruma } from './comun.js';

// ---------------------------------------------------------------------------
// 2b. ANTORCHAS Y BRASEROS HIPERREALISTAS (hierro forjado, brasas, llama GLSL volumétrica, chispas y luz parpadeante)
// ---------------------------------------------------------------------------
let TEX_HALO_FUEGO = null;
function texturaHaloFuego() {
  if (TEX_HALO_FUEGO) return TEX_HALO_FUEGO;
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255,244,195,0.95)');
  g.addColorStop(0.28, 'rgba(255,162,48,0.58)');
  g.addColorStop(0.62, 'rgba(225,72,14,0.20)');
  g.addColorStop(1.0, 'rgba(180,30,0,0.0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return (TEX_HALO_FUEGO = t);
}

let TEX_CHISPA = null;
export function texturaChispa() {
  if (TEX_CHISPA) return TEX_CHISPA;
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255,252,225,1)');
  g.addColorStop(0.35, 'rgba(255,180,55,0.9)');
  g.addColorStop(0.75, 'rgba(235,75,15,0.35)');
  g.addColorStop(1.0, 'rgba(180,30,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return (TEX_CHISPA = t);
}

let GEO_LLAMA_VOL = null;
function geoLlamaVolumetrica() {
  if (GEO_LLAMA_VOL) return GEO_LLAMA_VOL;
  // 3 planos cruzados (0°, 60°, 120°) subdivididos en altura para que la llama tenga volumen real desde cualquier ángulo
  const pos = [], uv = [], idx = [];
  const segY = 7;
  let vOff = 0;
  for (let p = 0; p < 3; p++) {
    const ang = (p * Math.PI) / 3;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let iy = 0; iy <= segY; iy++) {
      const v = iy / segY;
      // Silueta de gota de fuego: ancha en base-media y afinada en punta
      const halfW = 0.5 * Math.sin(Math.pow(v, 0.65) * Math.PI * 0.94 + 0.14) * (1 - v * 0.25);
      for (let ix = 0; ix <= 1; ix++) {
        const s = ix === 0 ? -1 : 1;
        pos.push(s * halfW * ca, v, s * halfW * sa);
        uv.push(ix, v);
      }
    }
    for (let iy = 0; iy < segY; iy++) {
      const a = vOff + iy * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
    vOff += (segY + 1) * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return (GEO_LLAMA_VOL = g);
}

export const MAT_HIERRO_FORJADO = new THREE.MeshStandardMaterial({ color: '#222429', metalness: 0.84, roughness: 0.42 });
export const MAT_BRONCE_ENANO = new THREE.MeshStandardMaterial({ color: '#6b5638', metalness: 0.76, roughness: 0.36 });
const MAT_MADERA_QUEMADA = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.94, metalness: 0.02 });
const MAT_TELA_ACEITE = new THREE.MeshStandardMaterial({ color: '#241712', roughness: 0.96, metalness: 0.0 });
const MAT_PIEDRA_PEDESTAL = new THREE.MeshStandardMaterial({ color: '#4c5159', roughness: 0.84, metalness: 0.05 });

function crearMaterialLlamaReal(colorHex, fase, tiempoUniform) {
  const cMid = new THREE.Color(colorHex || '#ff8a24');
  const cTip = cMid.clone().multiplyScalar(0.55);
  cTip.r = Math.min(1, cTip.r * 1.35);
  const cCore = cMid.clone().lerp(new THREE.Color('#fffbe0'), 0.78);
  return new THREE.ShaderMaterial({
    uniforms: {
      uTiempo: tiempoUniform || { value: 0 },
      uFase: { value: fase || 0 },
      uCore: { value: cCore },
      uMid: { value: cMid },
      uTip: { value: cTip }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTiempo;
      uniform float uFase;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float h = uv.y;
        float t = uTiempo * 7.5 + uFase;
        // Oscilación orgánica de la lengua de fuego con el aire
        float swayX = (sin(t + h * 4.8) * 0.10 + sin(t * 1.83 - h * 7.2) * 0.055) * h * h;
        float swayZ = (cos(t * 1.17 + h * 4.3) * 0.09 + cos(t * 2.11 - h * 6.5) * 0.045) * h * h;
        p.x += swayX;
        p.z += swayZ;
        p.y *= 0.93 + 0.11 * sin(t * 1.45 + uFase * 2.1);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTiempo;
      uniform float uFase;
      uniform vec3 uCore;
      uniform vec3 uMid;
      uniform vec3 uTip;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float x = (vUv.x - 0.5) * 2.0; // -1..1
        float y = vUv.y;               // 0..1
        float t = uTiempo * 4.2 + uFase;

        float n1 = vnoise(vec2(x * 2.8 + sin(t * 0.7) * 0.3, y * 4.2 - t * 1.9));
        float n2 = vnoise(vec2(x * 5.6 - t * 0.4, y * 8.4 - t * 3.4));
        float turb = n1 * 0.65 + n2 * 0.35;

        // Forma esculpida de la llama: base redonda, cuerpo estrechándose y lenguas vivas arriba
        float ancho = mix(0.86, 0.12, pow(y, 0.85)) + (turb - 0.48) * 0.48 * smoothstep(0.12, 0.95, y);
        float d = abs(x) / max(0.08, ancho);
        float baseFade = smoothstep(0.0, 0.14, y);
        float topFade = 1.0 - smoothstep(0.62, 1.0, y + (0.5 - turb) * 0.28);
        float mask = smoothstep(1.0, 0.18, d) * baseFade * topFade;
        if (mask < 0.02) discard;

        // Temperatura del fuego: núcleo blanco-dorado en base/centro -> naranja vivo -> puntas carmesí
        float calor = smoothstep(0.76, 0.08, y) * smoothstep(0.75, 0.0, d) + turb * 0.18;
        vec3 col = mix(uTip, uMid, smoothstep(0.12, 0.56, calor));
        col = mix(col, uCore, smoothstep(0.58, 0.96, calor));
        float brillo = 1.15 + 0.25 * sin(uTiempo * 13.0 + uFase * 3.0);
        gl_FragColor = vec4(col * brillo, clamp(mask * 0.96, 0.0, 1.0));
      }
    `
  });
}

// Construye un conjunto de antorcha o brasero realista (reutilizable dentro de cuevas y como elemento independiente 'antorcha')
export function construirModeloAntorcha(opts) {
  opts = opts || {};
  const estilo = opts.estilo || 'pared'; // 'pared' | 'pie' | 'brasero' | 'pilar_moria'
  const colorLlama = opts.colorLlama || '#ff8a24';
  const tam = clamp(opts.tam == null ? 1.0 : opts.tam, 0.35, 3.5);
  const fase = opts.fase || 0;
  const tiempoUniform = opts.tiempoUniform || null;
  const incluirLuz = opts.incluirLuz !== false;
  const incluirChispas = opts.incluirChispas !== false;

  const grp = new THREE.Group();
  const brilloVis = clamp(opts.brilloVisual == null ? 1.0 : opts.brilloVisual, 0.0, 2.0);
  const matBrasa = new THREE.MeshStandardMaterial({
    color: '#3a1206', emissive: new THREE.Color(colorLlama).lerp(new THREE.Color('#ff3204'), 0.55),
    emissiveIntensity: 2.0 * clamp(brilloVis, 0, 1.4), roughness: 0.72
  });

  let yFuego = 1.45, zFuego = 0, wLlama = 0.34, hLlama = 0.62;

  if (estilo === 'pared') {
    // Placa de hierro forjado anclada al muro + brazo diagonal + aro sujetador + mango quemado + jaula de fuego
    const placa = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.05), MAT_HIERRO_FORJADO);
    placa.position.set(0, 0, 0.02);
    const brazo = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.36, 6), MAT_HIERRO_FORJADO);
    brazo.position.set(0, -0.05, 0.16);
    brazo.rotation.x = Math.PI * 0.32;
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 6, 12), MAT_HIERRO_FORJADO);
    aro.position.set(0, 0.08, 0.25);
    aro.rotation.x = Math.PI * 0.5 - 0.32;

    const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.032, 0.86, 8), MAT_MADERA_QUEMADA);
    palo.position.set(0, 0.12, 0.27);
    palo.rotation.x = 0.32;

    // Cabeza envuelta en tela aceitada + jaula de hierro + brasas
    const cabeza = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.054, 0.22, 8), MAT_TELA_ACEITE);
    cabeza.position.set(0, 0.46, 0.38);
    cabeza.rotation.x = 0.32;
    const aroTop = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 6, 10), MAT_HIERRO_FORJADO);
    aroTop.position.set(0, 0.54, 0.41);
    aroTop.rotation.x = Math.PI * 0.5 + 0.32;
    const brasa = new THREE.Mesh(new THREE.DodecahedronGeometry(0.078, 0), matBrasa);
    brasa.position.set(0, 0.55, 0.42);
    brasa.scale.set(1.0, 0.78, 1.0);

    grp.add(placa, brazo, aro, palo, cabeza, aroTop, brasa);
    yFuego = 0.55; zFuego = 0.42; wLlama = 0.34; hLlama = 0.62;
  } else if (estilo === 'brasero' || estilo === 'pilar_moria') {
    let yBase = 0;
    if (estilo === 'pilar_moria') {
      // Pedestal octogonal escalonado estilo enano de Moria
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.30, 1.18), MAT_PIEDRA_PEDESTAL);
      p1.position.y = 0.15;
      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.92, 8), MAT_PIEDRA_PEDESTAL);
      p2.position.y = 0.76;
      const banda = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.10, 8), MAT_BRONCE_ENANO);
      banda.position.y = 1.14;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.18, 1.04), MAT_PIEDRA_PEDESTAL);
      cap.position.y = 1.28;
      p1.castShadow = p2.castShadow = cap.castShadow = true;
      p1.receiveShadow = p2.receiveShadow = cap.receiveShadow = true;
      grp.add(p1, p2, banda, cap);
      yBase = 1.36;
    } else {
      // 4 patas forjadas angulares con aro de refuerzo
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) * 0.5 + Math.PI * 0.25;
        const pata = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.88, 0.07), MAT_HIERRO_FORJADO);
        pata.position.set(Math.cos(a) * 0.34, 0.42, Math.sin(a) * 0.34);
        pata.rotation.set(-Math.sin(a) * 0.16, 0, Math.cos(a) * 0.16);
        pata.castShadow = true;
        grp.add(pata);
      }
      const aroInf = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 8), MAT_BRONCE_ENANO);
      aroInf.rotation.x = Math.PI * 0.5;
      aroInf.position.y = 0.38;
      grp.add(aroInf);
      yBase = 0.76;
    }
    // Cuenco octogonal de hierro forjado con borde en bronce y montón de brasas ardientes
    const cuenco = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.34, 0.34, 8), MAT_HIERRO_FORJADO);
    cuenco.position.y = yBase + 0.16;
    cuenco.castShadow = true; cuenco.receiveShadow = true;
    const borde = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.036, 6, 8), MAT_BRONCE_ENANO);
    borde.rotation.x = Math.PI * 0.5;
    borde.position.y = yBase + 0.33;
    const brasas = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), matBrasa);
    brasas.scale.set(1.08, 0.42, 1.08);
    brasas.position.y = yBase + 0.31;
    grp.add(cuenco, borde, brasas);
    yFuego = yBase + 0.33; zFuego = 0; wLlama = 0.76; hLlama = 1.18;
  } else {
    // 'pie': antorcha alta de pie en hierro forjado con trípode y cesto de fuego
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.12, 8), MAT_HIERRO_FORJADO);
    base.position.y = 0.06;
    const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.056, 1.65, 8), MAT_MADERA_QUEMADA);
    asta.position.y = 0.92;
    asta.castShadow = true;
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 10), MAT_BRONCE_ENANO);
    anillo.rotation.x = Math.PI * 0.5;
    anillo.position.y = 1.66;
    const cesto = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.28, 8, 1, true), MAT_HIERRO_FORJADO);
    cesto.position.y = 1.80;
    const brasa = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), matBrasa);
    brasa.position.y = 1.82;
    brasa.scale.set(1.0, 0.75, 1.0);
    grp.add(base, asta, anillo, cesto, brasa);
    yFuego = 1.83; zFuego = 0; wLlama = 0.42; hLlama = 0.74;
  }

  // Llama volumétrica GLSL animada
  const matLlama = crearMaterialLlamaReal(colorLlama, fase, tiempoUniform);
  const llama = new THREE.Mesh(geoLlamaVolumetrica(), matLlama);
  llama.position.set(0, yFuego - 0.03, zFuego);
  const escLlama = brilloVis <= 0.02 ? 0.001 : clamp(0.45 + 0.55 * Math.sqrt(brilloVis), 0.35, 1.45);
  llama.scale.set(wLlama * escLlama, hLlama * escLlama, wLlama * escLlama);
  llama.visible = brilloVis > 0.02;
  llama.renderOrder = 5;
  grp.add(llama);

  // Halo atmosférico suave alrededor del fuego
  const texHalo = texturaHaloFuego();
  let halo = null;
  if (texHalo) {
    const matHalo = new THREE.SpriteMaterial({
      map: texHalo, color: colorLlama, transparent: true, opacity: 0.48 * clamp(brilloVis, 0, 1.4),
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    halo = new THREE.Sprite(matHalo);
    halo.position.set(0, yFuego + hLlama * 0.38, zFuego);
    halo.scale.set(wLlama * 3.1 * escLlama, hLlama * 2.1 * escLlama, 1);
    halo.visible = brilloVis > 0.02;
    halo.renderOrder = 4;
    grp.add(halo);
  }

  // Chispas ascendentes individuales (si se piden para antorcha suelta)
  let chispasAnim = null;
  if (incluirChispas) {
    const nCh = estilo === 'brasero' || estilo === 'pilar_moria' ? 14 : 8;
    const posCh = new Float32Array(nCh * 3);
    const semCh = [];
    const rndC = crearRnd(Math.round(fase * 997 + 19));
    for (let i = 0; i < nCh; i++) {
      semCh.push({
        f0: rndC(),
        r: (0.04 + rndC() * (wLlama * 0.42)),
        ang: rndC() * 6.283,
        vel: 0.65 + rndC() * 0.75,
        hMax: hLlama * (1.6 + rndC() * 1.4),
        giro: (rndC() - 0.5) * 3.2
      });
    }
    const geoCh = new THREE.BufferGeometry();
    geoCh.setAttribute('position', new THREE.BufferAttribute(posCh, 3));
    const matCh = new THREE.PointsMaterial({
      map: texturaChispa(), color: colorLlama, size: 0.14 * tam,
      transparent: true, opacity: 0.92, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true
    });
    const ptsCh = new THREE.Points(geoCh, matCh);
    ptsCh.position.set(0, yFuego, zFuego);
    ptsCh.renderOrder = 6;
    ptsCh.frustumCulled = false;
    grp.add(ptsCh);
    chispasAnim = (t) => {
      const a = geoCh.attributes.position.array;
      for (let i = 0; i < nCh; i++) {
        const s = semCh[i];
        const u = (t * s.vel + s.f0) % 1;
        const ang = s.ang + u * s.giro;
        const rad = s.r * (0.6 + u * 1.5);
        a[i * 3] = Math.cos(ang) * rad;
        a[i * 3 + 1] = u * s.hMax;
        a[i * 3 + 2] = Math.sin(ang) * rad;
      }
      geoCh.attributes.position.needsUpdate = true;
    };
    chispasAnim(0);
  }

  let luz = null;
  const intBase = opts.intensidad != null ? opts.intensidad : 6.0;
  const intLuz = intBase * 5.6;
  if (incluirLuz && intBase > 0.01) {
    luz = new THREE.PointLight(colorLlama, intLuz, Math.max(24, (opts.alcance || 28) * 1.25), 1.30);
    luz.position.set(0, yFuego + hLlama * 0.55, zFuego);
    grp.add(luz);
  }

  grp.scale.setScalar(tam);
  const animar = (t) => {
    if (!tiempoUniform) matLlama.uniforms.uTiempo.value = t;
    const flick = 0.88 + Math.sin(t * 9.3 + fase) * 0.08 + Math.sin(t * 17.7 + fase * 1.7) * 0.05 + Math.cos(t * 27.1 + fase * 2.3) * 0.025;
    matBrasa.emissiveIntensity = (brilloVis <= 0.02 ? 0.05 : (1.95 + flick * 0.75) * clamp(brilloVis, 0.2, 1.7));
    if (halo && halo.visible) {
      halo.material.opacity = clamp((0.44 + flick * 0.18) * clamp(brilloVis, 0, 1.4), 0.0, 0.78);
      halo.scale.set(wLlama * escLlama * (3.0 + flick * 0.45), hLlama * escLlama * (1.95 + flick * 0.35), 1);
    }
    if (luz) luz.intensity = intLuz * flick;
    if (chispasAnim) chispasAnim(t);
  };
  return { grupo: grp, animar, matLlama, puntoFuegoLocal: { x: 0, y: (yFuego + hLlama * 0.4) * tam, z: zFuego * tam } };
}

export function crearAntorchaReal(el, ctx) {
  const p = el.props || {};
  const fase = ((el.x || 0) * 0.37 + (el.z || 0) * 0.71) % 10;
  const res = construirModeloAntorcha({
    estilo: p.estilo || 'pie',
    colorLlama: p.colorLlama || '#ff8a24',
    tam: p.tam == null ? 1.0 : p.tam,
    intensidad: p.intensidad == null ? 6.5 : p.intensidad,
    alcance: p.alcance == null ? 26 : p.alcance,
    incluirLuz: true,
    incluirChispas: p.chispas !== false,
    fase,
    tiempoUniform: ctx && ctx.tiempoAgua ? ctx.tiempoAgua : null
  });
  res.grupo.userData.animar = res.animar;
  res.animar(0);
  return res.grupo;
}


// ============================================================================
// 6. HOGUERA VIVA DE CAMPAMENTO / BRASERO / PIRA (llamas, brasas, humo, caldero)
// ============================================================================

export function crearHogueraReal(el, ctx) {
  const p = el.props || {};
  const estilo = p.estilo || 'campamento';
  const tam = clamp(p.tam || 1.15, 0.5, 3.2);
  const intensidadLuz = clamp(p.intensidad == null ? 11 : p.intensidad, 0, 35);
  const alcanceLuz = clamp(p.alcance || 28, 6, 80);
  const semilla = p.semilla || 1;
  const rnd = crearRnd(semilla * 173 + 29);

  const g = new THREE.Group();
  g.name = 'Hoguera_' + estilo;

  const colLlama = new THREE.Color(p.colorLlama || '#ff7a1c');
  const colNucleo = colLlama.clone().lerp(new THREE.Color('#fff4b8'), 0.72);
  const colExterior = colLlama.clone().lerp(new THREE.Color('#d92e08'), 0.42);

  const matRoca = crearMaterialPolyHaven(estilo === 'brasero_piedra' ? 'stone_wall' : 'rock_wall_04', {
    vertexColors: true,
    color: estilo === 'brasero_piedra' ? '#a6a098' : '#8a857e',
    roughness: 0.94,
    normalScale: 1.7,
    aoMapIntensity: 0.90,
    fallbackCategoria: 'roca'
  });
  const matLena = crearMaterialPolyHaven('dark_wood', {
    vertexColors: true,
    color: '#4c382a',
    roughness: 0.93,
    normalScale: 1.5,
    aoMapIntensity: 0.90,
    fallbackCategoria: 'madera'
  });
  const matAsiento = crearMaterialPolyHaven('dark_wood', {
    vertexColors: true,
    color: '#9c7d5c',
    roughness: 0.88,
    normalScale: 1.4,
    aoMapIntensity: 0.86,
    fallbackCategoria: 'madera'
  });
  const matHierro = _crearMaterialMetalForjado('hierro');

  // 1) Lecho de ceniza y tierra calcinada + brasas incandescentes
  const ceniza = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78 * tam, 1.08 * tam, 0.18 * tam, 14),
    new THREE.MeshStandardMaterial({ color: '#262220', roughness: 0.98, metalness: 0.0 })
  );
  ceniza.position.y = 0.05 * tam;
  ceniza.receiveShadow = true;
  g.add(ceniza);

  const matBrasas = new THREE.MeshStandardMaterial({
    color: '#2a120a',
    emissive: new THREE.Color('#ff3e08'),
    emissiveIntensity: 2.1,
    roughness: 0.90,
    metalness: 0.05
  });
  const camaBrasas = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56 * tam, 1), matBrasas);
  camaBrasas.scale.set(1.05, 0.28, 1.05);
  camaBrasas.position.y = 0.14 * tam;
  g.add(camaBrasas);

  // 2) Círculo de rocas naturales (o anillo tallado de brasero de piedra)
  if (estilo === 'brasero_piedra') {
    const lados = 8;
    const radB = 0.96 * tam;
    for (let i = 0; i < lados; i++) {
      const ang = (i / lados) * Math.PI * 2;
      const segW = 2 * radB * Math.tan(Math.PI / lados) + 0.08 * tam;
      const bloq = new THREE.Mesh(
        prepararGeoPuerta(new THREE.BoxGeometry(segW, 0.62 * tam, 0.34 * tam), 1.4, 0.88, 0.25 * tam, 2.0, semilla + i),
        matRoca
      );
      bloq.position.set(Math.cos(ang) * radB, 0.26 * tam, Math.sin(ang) * radB);
      bloq.rotation.y = -ang + Math.PI * 0.5;
      bloq.castShadow = true; bloq.receiveShadow = true;
      g.add(bloq);
    }
    const aroH = new THREE.Mesh(
      prepararGeoPuerta(new THREE.TorusGeometry(radB + 0.12 * tam, 0.045 * tam, 6, 20), 1.0, 0.92, 0.4, 2.0, semilla + 20),
      matHierro
    );
    aroH.rotation.x = Math.PI * 0.5;
    aroH.position.y = 0.44 * tam;
    g.add(aroH);
  } else {
    const nPiedras = estilo === 'gran_pira' ? 14 : 11;
    const radAnillo = (estilo === 'gran_pira' ? 1.24 : 0.92) * tam;
    for (let i = 0; i < nPiedras; i++) {
      const ang = (i / nPiedras) * Math.PI * 2 + (rnd() - 0.5) * 0.18;
      const r = radAnillo * (0.94 + rnd() * 0.14);
      const sc = (0.24 + rnd() * 0.12) * tam;
      const geoR = prepararGeoPuerta(geoRocaForma(i % 2 === 0 ? 'canto' : 'bloque', i % 3).clone(), 1.2, 0.82, 0.1, 2.0, semilla + 30 + i);
      const rM = new THREE.Mesh(geoR, matRoca);
      rM.position.set(Math.cos(ang) * r, 0.08 * tam, Math.sin(ang) * r);
      rM.scale.set(sc * 1.2, sc * 0.85, sc);
      rM.rotation.set((rnd() - 0.5) * 0.4, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.4);
      rM.castShadow = true; rM.receiveShadow = true;
      g.add(rM);
    }
  }

  // 3) Troncos apilados en tipi o pira cruzada
  const nTroncos = estilo === 'gran_pira' ? 9 : 6;
  const escPira = estilo === 'gran_pira' ? 1.38 : 1.0;
  for (let i = 0; i < nTroncos; i++) {
    const ang = (i / nTroncos) * Math.PI * 2 + (rnd() - 0.5) * 0.25;
    const rLog = (0.075 + rnd() * 0.03) * tam * escPira;
    const lLog = (0.92 + rnd() * 0.26) * tam * escPira;
    const geoL = prepararGeoPuerta(new THREE.CylinderGeometry(rLog * 0.82, rLog, lLog, 8), 1.2, 0.74, 0.3, 2.0, semilla + 50 + i);
    const tronco = new THREE.Mesh(geoL, matLena);
    const dist = 0.24 * tam * escPira;
    tronco.position.set(Math.cos(ang) * dist, 0.28 * tam * escPira, Math.sin(ang) * dist);
    tronco.rotation.order = 'YXZ';
    tronco.rotation.y = -ang + Math.PI * 0.5;
    tronco.rotation.x = 0.68 + rnd() * 0.28;
    tronco.castShadow = true; tronco.receiveShadow = true;
    g.add(tronco);
  }

  // 4) Trípode de hierro forjado y caldero colgante (opcional en estilo campamento)
  if (p.caldero !== false && estilo === 'campamento') {
    const hTri = 1.95 * tam;
    const rPie = 1.16 * tam;
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.4;
      const pBase = new THREE.Vector3(Math.cos(ang) * rPie, -0.05, Math.sin(ang) * rPie);
      const pCima = new THREE.Vector3(Math.cos(ang) * 0.05 * tam, hTri, Math.sin(ang) * 0.05 * tam);
      const curva = new THREE.LineCurve3(pBase, pCima);
      const pata = new THREE.Mesh(
        _prepararGeoTubo(new THREE.TubeGeometry(curva, 4, 0.028 * tam, 6, false), 1, 0.90),
        matHierro
      );
      pata.castShadow = true;
      g.add(pata);
    }
    // Cadena central
    const cad = new THREE.Mesh(
      _prepararGeoTubo(new THREE.CylinderGeometry(0.016 * tam, 0.016 * tam, 0.72 * tam, 6), 1, 0.88),
      matHierro
    );
    cad.position.y = hTri - 0.36 * tam;
    g.add(cad);

    // Caldero forjado (LatheGeometry)
    const ptsCald = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.22 * tam, 0.03 * tam),
      new THREE.Vector2(0.36 * tam, 0.18 * tam),
      new THREE.Vector2(0.35 * tam, 0.38 * tam),
      new THREE.Vector2(0.28 * tam, 0.48 * tam),
      new THREE.Vector2(0.33 * tam, 0.52 * tam),
      new THREE.Vector2(0.26 * tam, 0.52 * tam)
    ];
    const caldero = new THREE.Mesh(
      prepararGeoPuerta(new THREE.LatheGeometry(ptsCald, 16), 1.0, 0.92, 0.8 * tam, 2.0, semilla + 77),
      matHierro
    );
    caldero.position.y = hTri - 1.18 * tam;
    caldero.castShadow = true; caldero.receiveShadow = true;
    g.add(caldero);

    const guiso = new THREE.Mesh(
      new THREE.CircleGeometry(0.26 * tam, 14),
      new THREE.MeshStandardMaterial({ color: '#5c361a', roughness: 0.25, metalness: 0.05, emissive: '#331406', emissiveIntensity: 0.35 })
    );
    guiso.rotation.x = -Math.PI * 0.5;
    guiso.position.y = hTri - 0.72 * tam;
    g.add(guiso);
  }

  // 5) Troncos de asiento rústicos alrededor de la hoguera (opcional)
  if (p.asientos !== false) {
    const nAsientos = estilo === 'gran_pira' ? 3 : 2;
    const distAs = (estilo === 'gran_pira' ? 2.85 : 2.35) * tam;
    for (let i = 0; i < nAsientos; i++) {
      const ang = (i / nAsientos) * Math.PI * 1.45 + 0.55;
      const geoAs = prepararGeoPuerta(new THREE.CylinderGeometry(0.22 * tam, 0.24 * tam, 1.85 * tam, 10), 1.4, 0.88, 0.2, 2.0, semilla + 90 + i);
      geoAs.rotateZ(Math.PI * 0.5);
      const as = new THREE.Mesh(geoAs, matAsiento);
      as.position.set(Math.cos(ang) * distAs, 0.21 * tam, Math.sin(ang) * distAs);
      as.rotation.y = -ang + Math.PI * 0.5;
      as.castShadow = true; as.receiveShadow = true;
      g.add(as);
    }
  }

  // 6) Llamas volumétricas multicapa animadas
  const llamas = [];
  const escLlama = (estilo === 'gran_pira' ? 1.55 : (estilo === 'brasero_piedra' ? 1.15 : 1.0)) * tam;
  const capasLlama = [
    { r: 0.44, h: 1.18, col: colExterior, op: 0.72, x: 0, z: 0, f: 1.0 },
    { r: 0.32, h: 0.96, col: colLlama, op: 0.86, x: 0.08, z: -0.06, f: 1.35 },
    { r: 0.28, h: 0.88, col: colLlama, op: 0.82, x: -0.09, z: 0.07, f: 1.62 },
    { r: 0.20, h: 0.68, col: colNucleo, op: 0.94, x: 0, z: 0, f: 1.95 }
  ];
  for (let i = 0; i < capasLlama.length; i++) {
    const cL = capasLlama[i];
    const geoF = new THREE.ConeGeometry(cL.r * escLlama, cL.h * escLlama, 7, 3);
    geoF.translate(0, cL.h * escLlama * 0.46, 0);
    const matF = new THREE.MeshBasicMaterial({
      color: cL.col,
      transparent: true,
      opacity: cL.op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const mF = new THREE.Mesh(geoF, matF);
    mF.position.set(cL.x * escLlama, 0.20 * tam, cL.z * escLlama);
    g.add(mF);
    mF.userData.movil = true; // baila (js/unir-piezas.js)
    llamas.push({ mesh: mF, baseH: 1, fase: i * 1.7 + semilla * 0.4, vel: cL.f });
  }

  // 7) Chispas ascendentes incandescentes
  const nChispas = estilo === 'gran_pira' ? 28 : 18;
  const posCh = new Float32Array(nChispas * 3);
  const semCh = new Float32Array(nChispas * 3);
  for (let i = 0; i < nChispas; i++) {
    semCh[i * 3] = rnd() * Math.PI * 2;
    semCh[i * 3 + 1] = 0.55 + rnd() * 0.85;
    semCh[i * 3 + 2] = rnd();
  }
  const geoCh = new THREE.BufferGeometry();
  geoCh.setAttribute('position', new THREE.BufferAttribute(posCh, 3));
  const matCh = new THREE.PointsMaterial({
    color: '#ffb448',
    size: 0.11 * tam,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const ptsCh = new THREE.Points(geoCh, matCh);
  ptsCh.frustumCulled = false;
  g.add(ptsCh);

  // 8) Columna suave de humo ascendente (sprites con texturaBruma)
  const humos = [];
  if (p.humo !== false) {
    const texH = texturaBruma();
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: texH,
        color: '#6e6a66',
        transparent: true,
        opacity: 0.24,
        depthWrite: false
      }));
      g.add(sp);
      humos.push({ sp, fase: i / 5, giro: (rnd() - 0.5) * 0.6 });
    }
  }

  // 9) Luz cálida parpadeante
  let luz = null;
  if (intensidadLuz > 0.05) {
    luz = new THREE.PointLight(colLlama, intensidadLuz, alcanceLuz, 1.55);
    luz.position.set(0, 1.05 * escLlama, 0);
    g.add(luz);
  }

  const fase0 = (semilla % 73) * 0.53;
  g.userData.animar = (t) => {
    const flick = 0.88
      + 0.08 * Math.sin(t * 7.3 + fase0)
      + 0.06 * Math.sin(t * 13.7 + fase0 * 1.9)
      + 0.04 * Math.cos(t * 21.1 + fase0 * 0.7);

    matBrasas.emissiveIntensity = 1.65 + 0.55 * flick;
    if (luz) {
      luz.intensity = intensidadLuz * flick;
      luz.position.x = Math.sin(t * 6.4 + fase0) * 0.08 * tam;
      luz.position.z = Math.cos(t * 5.8 + fase0) * 0.08 * tam;
    }

    for (let i = 0; i < llamas.length; i++) {
      const L = llamas[i];
      const sY = 0.86 + 0.24 * Math.sin(t * (7.5 * L.vel) + L.fase) + 0.10 * Math.cos(t * 15.2 + L.fase);
      const sXZ = 0.90 + 0.12 * Math.cos(t * (6.2 * L.vel) + L.fase);
      L.mesh.scale.set(sXZ, Math.max(0.55, sY), sXZ);
      L.mesh.rotation.y = t * (0.65 + i * 0.35) + L.fase;
      L.mesh.rotation.z = Math.sin(t * 4.8 + L.fase) * 0.11;
    }

    const attr = geoCh.attributes.position;
    for (let i = 0; i < nChispas; i++) {
      const ang = semCh[i * 3];
      const spd = semCh[i * 3 + 1];
      const off = semCh[i * 3 + 2];
      const ciclo = (t * 0.42 * spd + off) % 1;
      const rad = (0.14 + ciclo * 0.52) * escLlama;
      const a = ang + t * 1.15 + ciclo * 2.4;
      attr.setXYZ(i, Math.cos(a) * rad, (0.28 + ciclo * 2.55) * escLlama, Math.sin(a) * rad);
    }
    attr.needsUpdate = true;

    for (let i = 0; i < humos.length; i++) {
      const H = humos[i];
      const u = (t * 0.18 + H.fase) % 1;
      const sc = (0.65 + u * 2.35) * escLlama;
      H.sp.position.set(
        Math.sin(t * 0.7 + H.fase * 6.28) * (0.25 + u * 0.85) * tam,
        (1.05 + u * 3.4) * escLlama,
        Math.cos(t * 0.55 + H.fase * 6.28) * (0.22 + u * 0.65) * tam
      );
      H.sp.scale.set(sc, sc, 1);
      H.sp.material.opacity = Math.sin(u * Math.PI) * 0.24;
    }
  };
  g.userData.animar(0);

  return g;
}


// ============================================================================
// 7. VETA DE CRISTALES LUMINOSOS (mithril, amatista, esmeralda, ámbar, rubí)
// ============================================================================

const PRESETS_CRISTAL = {
  mithril:   { base: '#7cd8ff', emisivo: '#2aa6ff', luz: '#5ec8ff', nucleo: '#e0f7ff' },
  amatista:  { base: '#b56bff', emisivo: '#7b2cff', luz: '#a25cff', nucleo: '#f1d6ff' },
  esmeralda: { base: '#42e695', emisivo: '#12a85b', luz: '#38e088', nucleo: '#d2ffea' },
  ambar:     { base: '#ffbe47', emisivo: '#e07a00', luz: '#ffaa2b', nucleo: '#fff1c2' },
  rubi:      { base: '#ff4f6d', emisivo: '#c91234', luz: '#ff425e', nucleo: '#ffd4dc' }
};

function _crearGeometriaPrismaCristal(radio, altura) {
  const hCuerpo = altura * 0.74;
  const hPunta = altura * 0.26;
  const lados = 6;
  const pos = [];
  const rBase = radio * 1.12;
  const rTop = radio * 0.84;

  const pushTri = (a, b, c) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  for (let i = 0; i < lados; i++) {
    const a0 = (i / lados) * Math.PI * 2;
    const a1 = ((i + 1) / lados) * Math.PI * 2;
    const b0 = [Math.cos(a0) * rBase, 0, Math.sin(a0) * rBase];
    const b1 = [Math.cos(a1) * rBase, 0, Math.sin(a1) * rBase];
    const t0 = [Math.cos(a0) * rTop, hCuerpo, Math.sin(a0) * rTop];
    const t1 = [Math.cos(a1) * rTop, hCuerpo, Math.sin(a1) * rTop];
    const tip = [0, hCuerpo + hPunta, 0];

    // Caras hexagonales del prisma (normales hacia fuera)
    pushTri(b0, t0, t1);
    pushTri(b0, t1, b1);
    // Facetas de la punta piramidal
    pushTri(t0, tip, t1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export function crearCristalMagicoReal(el) {
  const p = el.props || {};
  const presetKey = PRESETS_CRISTAL[p.color] ? p.color : 'mithril';
  const pal = PRESETS_CRISTAL[presetKey];
  const tam = clamp(p.tam || 1.6, 0.4, 5.0);
  const cantidad = Math.round(clamp(p.cantidad || 9, 4, 16));
  const brillo = clamp(p.brillo == null ? 1.5 : p.brillo, 0.2, 3.5);
  const alcance = clamp(p.alcance || 22, 6, 70);
  const semilla = p.semilla || 1;
  const rnd = crearRnd(semilla * 197 + 41);

  const g = new THREE.Group();
  g.name = 'CristalMagico_' + presetKey;

  // 1) Afloramiento de roca oscura Poly Haven enraizando los cristales al suelo
  const matRoca = crearMaterialPolyHaven('volcanic_rock', {
    vertexColors: true,
    color: '#6b6d75',
    roughness: 0.93,
    normalScale: 1.75,
    aoMapIntensity: 0.92,
    fallbackCategoria: 'roca'
  });
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + rnd() * 0.5;
    const dist = i === 0 ? 0 : (0.34 + rnd() * 0.24) * tam;
    const sc = (i === 0 ? 0.62 : 0.34 + rnd() * 0.22) * tam;
    const geoR = prepararGeoPuerta(geoRocaForma(i % 2 === 0 ? 'bloque' : 'aguja', i % 3).clone(), 1.5, 0.76, 0.0, 2.5, semilla + i * 5);
    const roca = new THREE.Mesh(geoR, matRoca);
    roca.position.set(Math.cos(ang) * dist, -0.06 * tam, Math.sin(ang) * dist);
    roca.scale.set(sc * 1.15, sc * 0.65, sc);
    roca.rotation.y = rnd() * Math.PI * 2;
    roca.castShadow = true; roca.receiveShadow = true;
    g.add(roca);
  }

  // 2) Material cristalino facetado translúcido + núcleo interior luminoso
  const matCristal = new THREE.MeshPhysicalMaterial({
    color: pal.base,
    emissive: pal.emisivo,
    emissiveIntensity: 0.72 * brillo,
    roughness: 0.14,
    metalness: 0.16,
    clearcoat: 0.9,
    clearcoatRoughness: 0.10,
    transparent: true,
    opacity: 0.86,
    flatShading: true
  });
  const matNucleo = new THREE.MeshBasicMaterial({
    color: pal.nucleo,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  // 3) Grupo orgánico de prismas hexagonales inclinados radialmente
  for (let i = 0; i < cantidad; i++) {
    const esCentral = i === 0;
    const ang = (i / Math.max(1, cantidad - 1)) * Math.PI * 2 + (rnd() - 0.5) * 0.35;
    const alt = (esCentral ? 1.95 : (0.65 + rnd() * 1.05)) * tam;
    const rad = (esCentral ? 0.26 : (0.12 + rnd() * 0.12)) * tam;
    const dist = esCentral ? 0 : (0.14 + rnd() * 0.42) * tam;
    const tilt = esCentral ? (rnd() - 0.5) * 0.12 : (0.22 + rnd() * 0.52);

    const piv = new THREE.Group();
    piv.position.set(Math.cos(ang) * dist, 0.08 * tam, Math.sin(ang) * dist);
    piv.rotation.order = 'YXZ';
    piv.rotation.y = -ang + Math.PI * 0.5;
    piv.rotation.x = tilt;

    const prisma = new THREE.Mesh(_crearGeometriaPrismaCristal(rad, alt), matCristal);
    prisma.castShadow = true;
    piv.add(prisma);

    if (i < 4) {
      const nucleo = new THREE.Mesh(_crearGeometriaPrismaCristal(rad * 0.46, alt * 0.78), matNucleo);
      nucleo.position.y = alt * 0.08;
      piv.add(nucleo);
    }
    g.add(piv);
  }

  // 4) Motas luminosas flotando suavemente alrededor de la veta
  const nMotas = 14;
  const posM = new Float32Array(nMotas * 3);
  const semM = new Float32Array(nMotas * 3);
  for (let i = 0; i < nMotas; i++) {
    semM[i * 3] = rnd() * Math.PI * 2;
    semM[i * 3 + 1] = 0.45 + rnd() * 0.65;
    semM[i * 3 + 2] = rnd();
  }
  const geoM = new THREE.BufferGeometry();
  geoM.setAttribute('position', new THREE.BufferAttribute(posM, 3));
  const ptsM = new THREE.Points(geoM, new THREE.PointsMaterial({
    color: pal.nucleo,
    size: 0.09 * tam,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  ptsM.frustumCulled = false;
  g.add(ptsM);

  // 5) Luz puntual mineral
  let luz = null;
  if (p.luz !== false) {
    luz = new THREE.PointLight(pal.luz, 4.8 * brillo, alcance, 1.6);
    luz.position.set(0, 1.25 * tam, 0);
    g.add(luz);
  }

  const fase0 = (semilla % 61) * 0.41;
  g.userData.animar = (t) => {
    const pulso = 0.84 + 0.16 * Math.sin(t * 1.9 + fase0) + 0.06 * Math.sin(t * 3.7 + fase0 * 1.4);
    matCristal.emissiveIntensity = 0.72 * brillo * pulso;
    matNucleo.opacity = clamp(0.68 + 0.24 * pulso, 0.35, 0.96);
    if (luz) luz.intensity = 4.8 * brillo * pulso;

    const attr = geoM.attributes.position;
    for (let i = 0; i < nMotas; i++) {
      const ang = semM[i * 3] + t * 0.35 * semM[i * 3 + 1];
      const u = (t * 0.14 * semM[i * 3 + 1] + semM[i * 3 + 2]) % 1;
      const rad = (0.45 + Math.sin(u * Math.PI) * 0.55) * tam;
      attr.setXYZ(i, Math.cos(ang) * rad, (0.35 + u * 2.15) * tam, Math.sin(ang) * rad);
    }
    attr.needsUpdate = true;
  };
  g.userData.animar(0);

  return g;
}


// ============================================================================
// 11. VOLCANES, FUMAROLAS Y GRIETAS DE LAVA (Plan 2.2)
// ============================================================================
function _crearMaterialMagmaVivo(tiempoUniform, intensidad, modo) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: modo === 1,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTiempo: tiempoUniform || { value: 0 },
      uIntensidad: { value: intensidad },
      uModo: { value: modo } // 0: grieta, 1: cráter, 2: fumarola
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPosL;
      void main() {
        vUv = uv;
        vPosL = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTiempo;
      uniform float uIntensidad;
      uniform float uModo;
      varying vec2 vUv;
      varying vec3 vPosL;
      float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise2(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        return noise2(p) * 0.55 + noise2(p * 2.13 + 4.2) * 0.30 + noise2(p * 4.41 + 9.7) * 0.15;
      }
      void main() {
        float t = uTiempo;
        float mascara = 1.0;
        vec2 p = vUv * vec2(4.0, 4.0);
        if (uModo < 0.5) {
          // Grieta lineal con borde irregular roto
          float c = abs(vUv.x - 0.5) * 2.0;
          float bR = fbm(vec2(vUv.y * 8.5, 1.3)) * 0.36;
          float punta = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
          mascara = smoothstep(1.0, 0.32, c + bR) * punta;
          p = vec2(vUv.x * 3.5, vUv.y * 10.5 - t * 0.22);
        } else {
          // Disco radial (cráter o garganta de fumarola)
          float r = length((vUv - 0.5) * 2.0);
          mascara = smoothstep(1.0, 0.62, r);
          p = (vUv - 0.5) * 6.5 + vec2(sin(t * 0.14), cos(t * 0.11)) * 0.8;
        }
        if (mascara < 0.02) discard;

        float n1 = fbm(p + vec2(t * 0.10, -t * 0.16));
        float n2 = fbm(p * 2.1 - vec2(n1 * 1.4, t * 0.24));
        float pulso = 0.82 + 0.18 * sin(t * 2.4 + n1 * 6.283);
        float calor = clamp(smoothstep(0.24, 0.78, n1 * 0.55 + n2 * 0.58) * pulso, 0.0, 1.0);

        // Costra basáltica oscura + grietas incandescentes rojo -> naranja -> amarillo vivo
        vec3 colCostra = vec3(0.08, 0.04, 0.03);
        vec3 colRojo = vec3(0.95, 0.18, 0.02);
        vec3 colNaranja = vec3(1.45, 0.56, 0.06);
        vec3 colAmarillo = vec3(2.10, 1.42, 0.42);
        if (uModo > 1.5) {
          // Garganta de fumarola con tonos azufre/brasa
          colNaranja = vec3(1.35, 0.82, 0.12);
          colAmarillo = vec3(1.85, 1.55, 0.45);
        }
        vec3 col = mix(colCostra, colRojo, smoothstep(0.15, 0.48, calor));
        col = mix(col, colNaranja, smoothstep(0.42, 0.74, calor));
        col = mix(col, colAmarillo, smoothstep(0.70, 0.96, calor));
        col *= (0.78 + uIntensidad * 0.42);

        gl_FragColor = vec4(col, clamp(mascara * 0.98, 0.0, 1.0));
      }
    `
  });
}

export function crearFumarolaLavaReal(el, ctx) {
  const p = el.props || {};
  const estilo = p.estilo || 'grieta_lava';
  const largo = clamp(Number(p.largo) || 12, 4, 34);
  const ancho = clamp(Number(p.ancho) || 2.8, 1.2, 12);
  const intensidad = clamp(Number(p.intensidad) || 1.35, 0.3, 2.8);
  const conHumo = p.humo !== false;
  const conCenizas = p.cenizas !== false;
  const semilla = (Number(p.semilla) || 1) + Math.round((el.x || 0) * 11 + (el.z || 0) * 19);
  const rnd = crearRnd(semilla);

  const esc = ctx && ctx.esc;
  const rot = el.rotY || 0, cR = Math.cos(rot), sR = Math.sin(rot);
  const baseY = ctx && ctx.baseY != null ? ctx.baseY : (esc && E ? E.alturaEn(esc, el.x, el.z) : 0);
  const hLocal = (lx, lz) => {
    if (!esc || !E) return 0;
    const wx = el.x + lx * cR + lz * sR;
    const wz = el.z - lx * sR + lz * cR;
    return E.alturaEn(esc, wx, wz) - baseY;
  };

  const g = new THREE.Group();
  const tiempoU = ctx && ctx.tiempoAgua ? ctx.tiempoAgua : { value: 0 };
  const matBasalto = crearMaterialPolyHaven('volcanic_rock', {
    vertexColors: true, roughness: 0.92, metalness: 0.04, normalScale: 1.45, fallbackCategoria: 'roca'
  });
  matBasalto.color.set('#443c38');

  const rocas = [];
  const emisoresHumo = [];
  let yLuz = 1.6;
  let colorLuz = '#ff5412';
  let alcanceLuz = clamp(Math.max(largo, ancho) * 2.1, 14, 36);

  if (estilo === 'grieta_lava') {
    // 1) Cinta de magma serpenteante pegada al terreno real
    const segZ = 24, segX = 5;
    const pos = [], uv = [], idx = [];
    const centroX = (t) => Math.sin(t * Math.PI * 2.2 + semilla * 0.37) * ancho * 0.36 + Math.sin(t * Math.PI * 5.1) * ancho * 0.14;
    for (let kz = 0; kz <= segZ; kz++) {
      const tz = kz / segZ;
      const lz = (tz - 0.5) * largo;
      const cx = centroX(tz);
      const envW = Math.sin(tz * Math.PI);
      const wAct = ancho * (0.28 + 0.72 * Math.pow(envW, 0.65));
      for (let kx = 0; kx <= segX; kx++) {
        const tx = kx / segX;
        const lx = cx + (tx - 0.5) * wAct;
        const hundir = (1 - Math.abs(tx - 0.5) * 2) * 0.08;
        pos.push(lx, hLocal(lx, lz) + 0.06 + hundir, lz);
        uv.push(tx, tz);
      }
      if (kz > 0) {
        const row = segX + 1;
        for (let kx = 0; kx < segX; kx++) {
          const a = (kz - 1) * row + kx, b = a + 1, c = kz * row + kx, d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
    }
    const geoMagma = new THREE.BufferGeometry();
    geoMagma.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geoMagma.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geoMagma.setIndex(idx);
    geoMagma.computeVertexNormals();
    const mMagma = new THREE.Mesh(geoMagma, _crearMaterialMagmaVivo(tiempoU, intensidad, 0));
    mMagma.renderOrder = 2;
    g.add(mMagma);

    // 2) Bordes fracturados de basalto negro flanqueando la grieta, bien hundidos en el suelo
    const nPares = Math.max(8, Math.min(20, Math.round(largo * 1.15)));
    for (let i = 0; i < nPares; i++) {
      const tz = (i + 0.5) / nPares;
      const lz = (tz - 0.5) * largo;
      const cx = centroX(tz);
      const envW = Math.sin(tz * Math.PI);
      const wAct = ancho * (0.28 + 0.72 * Math.pow(envW, 0.65));
      for (const lado of [-1, 1]) {
        if (rnd() < 0.18) continue;
        const rBase = (0.45 + rnd() * 0.55) * clamp(ancho * 0.32, 0.55, 1.8);
        const lx = cx + lado * (wAct * 0.48 + rBase * 0.35);
        const yl = hLocal(lx, lz);
        rocas.push({
          x: lx, y: yl + rBase * 0.12 - 0.15, z: lz + (rnd() - 0.5) * 0.6,
          sx: rBase * (0.9 + rnd() * 0.5), sy: rBase * (0.55 + rnd() * 0.45), sz: rBase * (0.9 + rnd() * 0.5),
          ry: rnd() * Math.PI * 2, rx: (rnd() - 0.5) * 0.35, rz: -lado * (0.15 + rnd() * 0.25),
          tono: 0.52 + rnd() * 0.28
        });
      }
      if (i % 3 === 1) emisoresHumo.push({ x: cx, y: hLocal(cx, lz) + 0.35, z: lz, r: ancho * 0.38 });
    }
    yLuz = hLocal(0, 0) + 1.4;
  } else if (estilo === 'fumarola') {
    // Chimenea hidrotermal volcánica con costra de azufre y garganta humeante
    const rBase = clamp(ancho * 0.92, 1.3, 5.2);
    const altChim = clamp(largo * 0.36, 1.8, 7.5);
    const geoCono = new THREE.CylinderGeometry(rBase * 0.34, rBase * 1.12, altChim + 1.2, 16, 6, true);
    const pC = geoCono.attributes.position;
    const colC = new Float32Array(pC.count * 3);
    for (let i = 0; i < pC.count; i++) {
      let x = pC.getX(i), y = pC.getY(i), z = pC.getZ(i);
      const ang = Math.atan2(z, x);
      const hN = clamp((y + (altChim + 1.2) * 0.5) / (altChim + 1.2), 0, 1);
      const rug = 1 + 0.16 * Math.sin(ang * 5 + hN * 4.5 + semilla) + 0.08 * Math.cos(ang * 9 - hN * 7);
      x *= rug; z *= rug;
      const yT = hN < 0.25 ? hLocal(x, z) - 0.9 * (1 - hN * 4) : (altChim * hN + hLocal(0, 0) * (1 - hN));
      pC.setXYZ(i, x, yT, z);
      // Basalto oscuro en la base y costra mineral sulfurosa ocre-amarillenta en la boca
      const azufre = Math.pow(clamp((hN - 0.45) / 0.55, 0, 1), 1.4);
      colC[i * 3]     = THREE.MathUtils.lerp(0.32, 0.88, azufre);
      colC[i * 3 + 1] = THREE.MathUtils.lerp(0.28, 0.76, azufre);
      colC[i * 3 + 2] = THREE.MathUtils.lerp(0.26, 0.24, azufre);
    }
    geoCono.setAttribute('color', new THREE.BufferAttribute(colC, 3));
    prepararGeoDetalle(geoCono, 2.2, 0.92);
    // Restaurar tintado sulfuroso tras prepararGeoDetalle (prepararGeoDetalle conserva color existente!)
    geoCono.computeVertexNormals();
    const mChim = new THREE.Mesh(geoCono, matBasalto);
    mChim.castShadow = true; mChim.receiveShadow = true;
    g.add(mChim);

    // Garganta luminosa interior
    const mBoca = new THREE.Mesh(
      new THREE.CircleGeometry(rBase * 0.34, 16),
      _crearMaterialMagmaVivo(tiempoU, intensidad * 0.88, 2)
    );
    mBoca.rotation.x = -Math.PI / 2;
    mBoca.position.y = altChim * 0.88;
    g.add(mBoca);

    // Rocas basálticas ancladas alrededor de la base
    const nR = 10;
    for (let i = 0; i < nR; i++) {
      const a = (i / nR) * Math.PI * 2 + (rnd() - 0.5) * 0.3;
      const dist = rBase * (0.95 + rnd() * 0.45);
      const lx = Math.cos(a) * dist, lz = Math.sin(a) * dist;
      const s = rBase * (0.34 + rnd() * 0.32);
      rocas.push({
        x: lx, y: hLocal(lx, lz) + s * 0.12 - 0.18, z: lz,
        sx: s * 1.15, sy: s * 0.72, sz: s, ry: rnd() * Math.PI * 2, rx: 0, rz: 0, tono: 0.56 + rnd() * 0.25
      });
    }
    emisoresHumo.push({ x: 0, y: altChim * 0.94, z: 0, r: rBase * 0.42, alta: true });
    yLuz = altChim + 0.9;
    colorLuz = '#ff7d24';
  } else {
    // 'crater_lava': cráter volcánico rodeado de escollera basáltica con lago de lava burbujeante
    const R = clamp(largo * 0.45, 2.8, 15.5);
    const geoPoza = new THREE.CircleGeometry(R * 0.88, 28);
    geoPoza.rotateX(-Math.PI / 2);
    const pP = geoPoza.attributes.position;
    let yMinBorde = Infinity;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      yMinBorde = Math.min(yMinBorde, hLocal(Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78));
    }
    const yLava = Math.max(hLocal(0, 0) + 0.18, yMinBorde + 0.22);
    for (let i = 0; i < pP.count; i++) {
      const lx = pP.getX(i), lz = pP.getZ(i);
      const rN = clamp(Math.hypot(lx, lz) / (R * 0.88), 0, 1);
      pP.setY(i, yLava + Math.sin(rN * Math.PI) * 0.12);
    }
    geoPoza.computeVertexNormals();
    const mPoza = new THREE.Mesh(geoPoza, _crearMaterialMagmaVivo(tiempoU, intensidad * 1.15, 1));
    mPoza.renderOrder = 2;
    g.add(mPoza);

    // Anillo escarpado de basalto formando el labio del cráter (siempre hundido en el terreno)
    const nBorde = Math.max(14, Math.min(26, Math.round(R * 2.4)));
    for (let i = 0; i < nBorde; i++) {
      const a = (i / nBorde) * Math.PI * 2 + (rnd() - 0.5) * 0.16;
      const dist = R * (0.86 + rnd() * 0.22);
      const lx = Math.cos(a) * dist, lz = Math.sin(a) * dist;
      const s = clamp(R * (0.28 + rnd() * 0.22), 0.9, 4.2);
      const yT = hLocal(lx, lz);
      const yTop = Math.max(yLava + s * 0.65, yT + s * 0.75);
      rocas.push({
        x: lx, y: (yT - 0.9 + yTop) * 0.5, z: lz,
        sx: s * (1.05 + rnd() * 0.35), sy: Math.max(s * 0.85, (yTop - (yT - 0.9)) * 0.65), sz: s * (0.95 + rnd() * 0.35),
        ry: -a + (rnd() - 0.5) * 0.5, rx: (rnd() - 0.5) * 0.2, rz: (rnd() - 0.5) * 0.2, tono: 0.45 + rnd() * 0.26
      });
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      emisoresHumo.push({ x: Math.cos(a) * R * 0.32, y: yLava + 0.3, z: Math.sin(a) * R * 0.32, r: R * 0.45, alta: true });
    }
    yLuz = yLava + Math.min(3.5, R * 0.45);
    alcanceLuz = clamp(R * 4.2, 18, 46);
  }

  // Instanciar todas las rocas basálticas en 1 solo draw call
  if (rocas.length) {
    const geoR = geoRocaForma('bloque', ((p.semilla || 1) | 0) % 3).clone();
    prepararGeoDetalle(geoR, 2.0, 0.85);
    const imR = new THREE.InstancedMesh(geoR, matBasalto, rocas.length);
    const dummy = new THREE.Object3D();
    const cInst = new THREE.Color();
    for (let i = 0; i < rocas.length; i++) {
      const r = rocas[i];
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(r.rx, r.ry, r.rz);
      dummy.scale.set(r.sx, r.sy, r.sz);
      dummy.updateMatrix();
      imR.setMatrixAt(i, dummy.matrix);
      cInst.setRGB(r.tono * 1.05, r.tono * 0.96, r.tono * 0.92);
      imR.setColorAt(i, cInst);
    }
    imR.castShadow = true;
    imR.receiveShadow = true;
    imR.computeBoundingSphere();
    g.add(imR);
  }

  // Humo / vapor volcánico ascendente
  const spritesHumo = [];
  if (conHumo && emisoresHumo.length) {
    const texH = texturaBruma();
    const esVapor = estilo === 'fumarola';
    const colHumo = esVapor ? '#d8d2be' : '#4a4340';
    const nHumo = estilo === 'crater_lava' ? 14 : (esVapor ? 14 : 10);
    for (let i = 0; i < nHumo; i++) {
      const em = emisoresHumo[i % emisoresHumo.length];
      const matH = new THREE.SpriteMaterial({
        map: texH, color: colHumo, transparent: true, opacity: 0.32, depthWrite: false
      });
      const sp = new THREE.Sprite(matH);
      sp.renderOrder = 5;
      g.add(sp);
      spritesHumo.push({
        sp, em,
        f0: i / nHumo + rnd() * 0.08,
        vel: (esVapor ? 0.24 : 0.14) + rnd() * 0.08,
        hMax: (em.alta ? 11.5 : 5.8) + rnd() * 4.5,
        tam0: Math.max(1.1, em.r * (0.9 + rnd() * 0.5)),
        derivaX: (rnd() - 0.35) * 2.8,
        derivaZ: (rnd() - 0.5) * 2.2,
        opMax: esVapor ? 0.36 : 0.28
      });
    }
  }

  // Cenizas y brasas flotando hacia el cielo (1 draw call)
  let geoCen = null, semCen = null;
  if (conCenizas) {
    const nCen = estilo === 'crater_lava' ? 42 : 28;
    const posC = new Float32Array(nCen * 3);
    semCen = [];
    for (let i = 0; i < nCen; i++) {
      const em = emisoresHumo.length ? emisoresHumo[i % emisoresHumo.length] : { x: 0, y: 0.3, z: 0, r: ancho * 0.5 };
      semCen.push({
        x0: em.x + (rnd() - 0.5) * em.r * 1.9,
        y0: em.y,
        z0: em.z + (rnd() - 0.5) * em.r * 1.9,
        f0: rnd(),
        vel: 0.12 + rnd() * 0.18,
        hMax: (estilo === 'crater_lava' ? 12.5 : 7.5) + rnd() * 4.5,
        osc: 0.5 + rnd() * 1.1,
        fase: rnd() * 6.283
      });
    }
    geoCen = new THREE.BufferGeometry();
    geoCen.setAttribute('position', new THREE.BufferAttribute(posC, 3));
    const matCen = new THREE.PointsMaterial({
      map: texturaChispa(), color: '#ff8a2b', size: estilo === 'crater_lava' ? 0.34 : 0.24,
      transparent: true, opacity: 0.90, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true
    });
    const ptsCen = new THREE.Points(geoCen, matCen);
    ptsCen.renderOrder = 6;
    ptsCen.frustumCulled = false;
    g.add(ptsCen);
  }

  // Luz puntual naranja cálida (gestionada dinámicamente por Escena3D._aplicarPresupuestoLuces)
  let luz = null;
  const baseLuz = (estilo === 'crater_lava' ? 42 : (estilo === 'fumarola' ? 18 : 28)) * intensidad;
  if (p.luz !== false) {
    luz = new THREE.PointLight(colorLuz, baseLuz, alcanceLuz, 1.38);
    luz.position.set(0, yLuz, 0);
    g.add(luz);
  }

  const fase0 = (semilla % 97) * 0.29;
  g.userData.animar = (t) => {
    const pulso = 0.86 + 0.14 * Math.sin(t * 3.1 + fase0) + 0.06 * Math.cos(t * 7.3 + fase0 * 1.7);
    if (luz) luz.intensity = baseLuz * pulso;
    for (let i = 0; i < spritesHumo.length; i++) {
      const h = spritesHumo[i];
      const u = (t * h.vel + h.f0) % 1;
      h.sp.position.set(
        h.em.x + h.derivaX * u * u + Math.sin(t * 0.9 + h.f0 * 12) * 0.35 * u,
        h.em.y + u * h.hMax,
        h.em.z + h.derivaZ * u * u + Math.cos(t * 0.8 + h.f0 * 9) * 0.35 * u
      );
      const escS = h.tam0 * (0.75 + u * 2.65);
      h.sp.scale.set(escS, escS * 0.92, 1);
      h.sp.material.opacity = h.opMax * Math.sin(u * Math.PI) * (1 - u * 0.35);
    }
    if (geoCen && semCen) {
      const arr = geoCen.attributes.position.array;
      for (let i = 0; i < semCen.length; i++) {
        const s = semCen[i];
        const u = (t * s.vel + s.f0) % 1;
        arr[i * 3]     = s.x0 + Math.sin(t * 1.1 + s.fase + u * 4.5) * s.osc * (0.3 + u);
        arr[i * 3 + 1] = s.y0 + u * s.hMax;
        arr[i * 3 + 2] = s.z0 + Math.cos(t * 0.95 + s.fase + u * 3.8) * s.osc * (0.3 + u);
      }
      geoCen.attributes.position.needsUpdate = true;
    }
  };
  g.userData.animar(0);

  return g;
}

