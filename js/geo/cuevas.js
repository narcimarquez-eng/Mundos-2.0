// Cuevas transitables multi-bóveda: arquitectura, suelos PBR, gotas, flora interior y puentes sobre abismo
import * as THREE from 'three';
import { geoRocaForma, materialRoca } from '../rocas.js';
import { crearMaterialPolyHaven, asegurarUV2 } from '../fotorrealismo.js';
import { E, clamp, prepararGeoDetalle, crearRnd, crearRuido3, piedraDeBioma, texturaBruma } from './comun.js';
import { MAT_HIERRO_FORJADO, MAT_BRONCE_ENANO, construirModeloAntorcha, texturaChispa } from './fuego.js';
import { crearPuenteColganteReal } from './puentes.js';

// ---------------------------------------------------------------------------
// 2. CUEVA MULTIBÓVEDA TRANSITABLE REAL (bóvedas curvas, suelos naturales/baldosas, Poly Haven PBR)
// ---------------------------------------------------------------------------
const CACHE_SUELO_CUEVA = new Map();

function crearTexturasSueloProcedural(tipo) {
  if (typeof document === 'undefined') return null;
  const tam = 512;
  const cvC = document.createElement('canvas'); cvC.width = cvC.height = tam;
  const ctxC = cvC.getContext('2d');
  const cvH = document.createElement('canvas'); cvH.width = cvH.height = tam;
  const ctxH = cvH.getContext('2d');
  const rnd = crearRnd(tipo.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 17));

  if (tipo === 'baldosas' || tipo === 'marmol' || tipo === 'losas_enanas') {
    const esMarmol = tipo === 'marmol';
    const esEnana = tipo === 'losas_enanas';
    // Fondo de junta / mortero
    ctxC.fillStyle = esMarmol ? '#4d4a46' : (esEnana ? '#14171c' : '#2a2623');
    ctxC.fillRect(0, 0, tam, tam);
    ctxH.fillStyle = '#141414';
    ctxH.fillRect(0, 0, tam, tam);

    const filas = esMarmol ? 4 : (esEnana ? 4 : 6);
    const cols = esMarmol ? 4 : (esEnana ? 4 : 6);
    const wCel = tam / cols, hCel = tam / filas;
    const junta = esMarmol ? 4 : (esEnana ? 5 : 6);

    for (let fy = 0; fy < filas; fy++) {
      const desp = (!esMarmol && (fy % 2 === 1)) ? wCel * 0.5 : 0;
      for (let fx = -1; fx <= cols; fx++) {
        const x0 = fx * wCel + desp + junta * 0.5;
        const y0 = fy * hCel + junta * 0.5;
        const w = wCel - junta, h = hCel - junta;
        const v = (rnd() - 0.5) * (esMarmol ? 18 : (esEnana ? 20 : 26));
        const r = clamp(Math.round((esMarmol ? 214 : (esEnana ? 74 : 136)) + v), 34, 240);
        const g = clamp(Math.round((esMarmol ? 206 : (esEnana ? 78 : 128)) + v * 0.96), 34, 236);
        const b = clamp(Math.round((esMarmol ? 194 : (esEnana ? 86 : 116)) + v * 0.92), 36, 228);

        ctxC.fillStyle = `rgb(${r},${g},${b})`;
        ctxC.fillRect(x0, y0, w, h);

        // Bisel claro y altura de la losa
        const altLosa = Math.round((esEnana ? 198 : 188) + (rnd() - 0.5) * 24);
        ctxH.fillStyle = `rgb(${altLosa},${altLosa},${altLosa})`;
        ctxH.fillRect(x0 + 2, y0 + 2, w - 4, h - 4);
        ctxH.strokeStyle = 'rgb(110,110,110)';
        ctxH.lineWidth = 3;
        ctxH.strokeRect(x0 + 1, y0 + 1, w - 2, h - 2);

        // Vetas y grano mineral dentro de cada losa
        if (esMarmol) {
          ctxC.save();
          ctxC.beginPath(); ctxC.rect(x0, y0, w, h); ctxC.clip();
          for (let k = 0; k < 5; k++) {
            ctxC.strokeStyle = k % 2 === 0 ? 'rgba(130,118,104,0.28)' : 'rgba(245,240,232,0.34)';
            ctxC.lineWidth = 1.2 + rnd() * 2.4;
            ctxC.beginPath();
            let vx = x0 + rnd() * w, vy = y0;
            ctxC.moveTo(vx, vy);
            for (let s = 1; s <= 4; s++) {
              vx += (rnd() - 0.45) * w * 0.42;
              vy = y0 + (s / 4) * h;
              ctxC.lineTo(vx, vy);
            }
            ctxC.stroke();
          }
          ctxC.restore();
        } else if (esEnana) {
          // Cenefa geométrica tallada en bajorrelieve estilo Khazad-dûm + ligeros reflejos húmedos
          ctxC.strokeStyle = 'rgba(28,32,38,0.58)';
          ctxC.lineWidth = 2;
          ctxC.strokeRect(x0 + 10, y0 + 10, w - 20, h - 20);
          ctxC.strokeStyle = 'rgba(148,158,172,0.22)';
          ctxC.lineWidth = 1;
          ctxC.strokeRect(x0 + 13, y0 + 13, w - 26, h - 26);
          ctxH.strokeStyle = 'rgb(88,88,88)';
          ctxH.lineWidth = 2.5;
          ctxH.strokeRect(x0 + 10, y0 + 10, w - 20, h - 20);
          // Esquinas en rombo enano
          const cr = 7;
          ctxC.fillStyle = 'rgba(122,132,146,0.22)';
          ctxC.fillRect(x0 + 6, y0 + 6, cr, cr);
          ctxC.fillRect(x0 + w - 6 - cr, y0 + h - 6 - cr, cr, cr);
          for (let k = 0; k < 22; k++) {
            const px = x0 + rnd() * w, py = y0 + rnd() * h;
            const rad = 1 + rnd() * 3.5;
            ctxC.fillStyle = rnd() < 0.5 ? 'rgba(18,22,26,0.22)' : 'rgba(165,178,195,0.14)';
            ctxC.fillRect(px, py, rad, rad);
          }
        } else {
          // Desgaste sutil y motas de piedra tallada
          for (let k = 0; k < 28; k++) {
            const px = x0 + rnd() * w, py = y0 + rnd() * h;
            const rad = 1 + rnd() * 4.5;
            ctxC.fillStyle = rnd() < 0.5 ? 'rgba(35,32,28,0.16)' : 'rgba(215,205,190,0.14)';
            ctxC.fillRect(px, py, rad, rad);
          }
        }
      }
    }
  } else if (tipo === 'adoquin') {
    ctxC.fillStyle = '#2d2925';
    ctxC.fillRect(0, 0, tam, tam);
    ctxH.fillStyle = '#222222';
    ctxH.fillRect(0, 0, tam, tam);
    const filas = 10, cols = 8;
    const hCel = tam / filas, wCel = tam / cols;
    for (let fy = 0; fy < filas; fy++) {
      const desp = (fy % 2) * (wCel * 0.5);
      for (let fx = -1; fx <= cols; fx++) {
        const x0 = fx * wCel + desp + 3;
        const y0 = fy * hCel + 3;
        const w = wCel - 6, h = hCel - 6;
        const t = (rnd() - 0.5) * 34;
        const r = clamp(Math.round(118 + t), 55, 185);
        const g = clamp(Math.round(112 + t * 0.94), 52, 178);
        const b = clamp(Math.round(104 + t * 0.88), 48, 170);
        ctxC.fillStyle = `rgb(${r},${g},${b})`;
        ctxC.beginPath(); ctxC.roundRect(x0, y0, w, h, 8); ctxC.fill();
        const ah = Math.round(180 + (rnd() - 0.5) * 36);
        ctxH.fillStyle = `rgb(${ah},${ah},${ah})`;
        ctxH.beginPath(); ctxH.roundRect(x0 + 2, y0 + 2, w - 4, h - 4, 7); ctxH.fill();
      }
    }
  } else if (tipo === 'agua') {
    const gr = ctxC.createLinearGradient(0, 0, tam, tam);
    gr.addColorStop(0, '#133a44');
    gr.addColorStop(0.5, '#194954');
    gr.addColorStop(1, '#11333d');
    ctxC.fillStyle = gr;
    ctxC.fillRect(0, 0, tam, tam);
    ctxH.fillStyle = '#808080';
    ctxH.fillRect(0, 0, tam, tam);
    for (let k = 0; k < 220; k++) {
      const x = rnd() * tam, y = rnd() * tam, r = 6 + rnd() * 24;
      const g2 = ctxH.createRadialGradient(x, y, 1, x, y, r);
      g2.addColorStop(0, 'rgba(205,205,205,0.22)');
      g2.addColorStop(1, 'rgba(128,128,128,0)');
      ctxH.fillStyle = g2;
      ctxH.fillRect(x - r, y - r, r * 2, r * 2);
      ctxC.fillStyle = 'rgba(145,215,225,0.06)';
      ctxC.beginPath(); ctxC.arc(x, y, r * 0.65, 0, Math.PI * 2); ctxC.fill();
    }
  } else {
    // 'tierra' húmeda de caverna con gravilla
    ctxC.fillStyle = '#4e4135';
    ctxC.fillRect(0, 0, tam, tam);
    ctxH.fillStyle = '#7c7c7c';
    ctxH.fillRect(0, 0, tam, tam);
    for (let k = 0; k < 900; k++) {
      const x = rnd() * tam, y = rnd() * tam, r = 2 + rnd() * 11;
      const v = Math.round(62 + rnd() * 48);
      ctxC.fillStyle = `rgba(${v + 12},${v + 2},${v - 8},0.28)`;
      ctxC.beginPath(); ctxC.arc(x, y, r, 0, Math.PI * 2); ctxC.fill();
      const hv = Math.round(90 + rnd() * 110);
      ctxH.fillStyle = `rgba(${hv},${hv},${hv},0.24)`;
      ctxH.beginPath(); ctxH.arc(x, y, r * 0.85, 0, Math.PI * 2); ctxH.fill();
    }
  }

  // Sobel normalMap + roughnessMap + aoMap derivados de cvH
  const hData = ctxH.getImageData(0, 0, tam, tam).data;
  const cvN = document.createElement('canvas'); cvN.width = cvN.height = tam;
  const ctxN = cvN.getContext('2d');
  const imgN = ctxN.createImageData(tam, tam);
  const cvR = document.createElement('canvas'); cvR.width = cvR.height = tam;
  const ctxR = cvR.getContext('2d');
  const imgR = ctxR.createImageData(tam, tam);
  const cvA = document.createElement('canvas'); cvA.width = cvA.height = tam;
  const ctxA = cvA.getContext('2d');
  const imgA = ctxA.createImageData(tam, tam);

  const fuerza = tipo === 'agua' ? 1.15 : (tipo === 'marmol' ? 1.8 : (tipo === 'losas_enanas' ? 3.5 : 3.2));
  const roughBase = tipo === 'agua' ? 0.14 : (tipo === 'marmol' ? 0.34 : (tipo === 'losas_enanas' ? 0.58 : (tipo === 'baldosas' ? 0.74 : (tipo === 'adoquin' ? 0.80 : 0.92))));
  const hAt = (x, y) => hData[(((y + tam) % tam) * tam + ((x + tam) % tam)) * 4] / 255;

  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      const o = (y * tam + x) * 4;
      const h = hAt(x, y);
      const tl = hAt(x - 1, y - 1), t = hAt(x, y - 1), tr = hAt(x + 1, y - 1);
      const l = hAt(x - 1, y), r = hAt(x + 1, y);
      const bl = hAt(x - 1, y + 1), b = hAt(x, y + 1), br = hAt(x + 1, y + 1);
      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      const nx = -dx * fuerza, ny = dy * fuerza, nz = 1;
      const inv = 1 / Math.hypot(nx, ny, nz);
      imgN.data[o] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      imgN.data[o + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      imgN.data[o + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      imgN.data[o + 3] = 255;

      const rg = Math.round(clamp(roughBase + (0.6 - h) * (tipo === 'agua' ? 0.08 : 0.28), 0.08, 0.99) * 255);
      imgR.data[o] = imgR.data[o + 1] = imgR.data[o + 2] = rg;
      imgR.data[o + 3] = 255;

      const ao = Math.round(clamp(0.48 + h * 0.52, 0.35, 1.0) * 255);
      imgA.data[o] = imgA.data[o + 1] = imgA.data[o + 2] = ao;
      imgA.data[o + 3] = 255;
    }
  }
  ctxN.putImageData(imgN, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  ctxA.putImageData(imgA, 0, 0);

  const mk = (cv, esColor) => {
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = esColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  return { map: mk(cvC, true), normalMap: mk(cvN, false), roughnessMap: mk(cvR, false), aoMap: mk(cvA, false), roughBase };
}

const FOTOS_SUELO_CUEVA = {
  empedrado:      { ruta: 'suelo/t08',  fuerza: 4.2, rough: 0.80 }, // Senda empedrada (camino)
  grava:          { ruta: 'suelo/t03',  fuerza: 3.8, rough: 0.88 }, // Camino de grava
  tierra_piedras: { ruta: 'suelo/t07',  fuerza: 3.6, rough: 0.90 }, // Camino de tierra con piedras
  lajas:          { ruta: 'suelo/t09',  fuerza: 4.4, rough: 0.78 }, // Lajas irregulares de piedra
  rocas_sueltas:  { ruta: 'msuelo/t08', fuerza: 4.6, rough: 0.86 }, // Rocas y gravilla de caverna
  losas_enanas:   { ruta: 'msuelo/t01', fuerza: 4.2, rough: 0.76 }, // Losas antiguas desgastadas
  baldosas:       { ruta: 'msuelo/t03', fuerza: 3.8, rough: 0.78 }, // Baldosas agrietadas
  adoquin:        { ruta: 'suelo/t02',  fuerza: 4.0, rough: 0.78 }, // Adoquín de camino
  tierra:         { ruta: 'msuelo/t05', fuerza: 3.6, rough: 0.91 }  // Tierra húmeda y cascotes
};

function derivarPBRDesdeImagen(im, fuerza, roughBase) {
  if (typeof document === 'undefined' || !im) return null;
  const tam = 256;
  const cv = document.createElement('canvas'); cv.width = cv.height = tam;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(im, 0, 0, tam, tam);
  const src = ctx.getImageData(0, 0, tam, tam).data;
  const lum = new Float32Array(tam * tam);
  let minL = 1, maxL = 0;
  for (let i = 0; i < tam * tam; i++) {
    const o = i * 4;
    const l = (src[o] * 0.299 + src[o + 1] * 0.587 + src[o + 2] * 0.114) / 255;
    lum[i] = l;
    if (l < minL) minL = l;
    if (l > maxL) maxL = l;
  }
  const invR = 1 / Math.max(0.08, maxL - minL);
  const hAt = (x, y) => (lum[((y + tam) % tam) * tam + ((x + tam) % tam)] - minL) * invR;

  const cvN = document.createElement('canvas'); cvN.width = cvN.height = tam;
  const ctxN = cvN.getContext('2d');
  const imgN = ctxN.createImageData(tam, tam);
  const cvR = document.createElement('canvas'); cvR.width = cvR.height = tam;
  const ctxR = cvR.getContext('2d');
  const imgR = ctxR.createImageData(tam, tam);
  const cvA = document.createElement('canvas'); cvA.width = cvA.height = tam;
  const ctxA = cvA.getContext('2d');
  const imgA = ctxA.createImageData(tam, tam);

  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      const o = (y * tam + x) * 4;
      const h = hAt(x, y);
      const tl = hAt(x - 1, y - 1), t = hAt(x, y - 1), tr = hAt(x + 1, y - 1);
      const l = hAt(x - 1, y), r = hAt(x + 1, y);
      const bl = hAt(x - 1, y + 1), b = hAt(x, y + 1), br = hAt(x + 1, y + 1);
      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      const nx = -dx * fuerza, ny = dy * fuerza, nz = 1;
      const inv = 1 / Math.hypot(nx, ny, nz);
      imgN.data[o] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      imgN.data[o + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      imgN.data[o + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      imgN.data[o + 3] = 255;

      const rg = Math.round(clamp(roughBase + (0.55 - h) * 0.24, 0.25, 0.99) * 255);
      imgR.data[o] = imgR.data[o + 1] = imgR.data[o + 2] = rg;
      imgR.data[o + 3] = 255;

      const ao = Math.round(clamp(0.54 + h * 0.46, 0.42, 1.0) * 255);
      imgA.data[o] = imgA.data[o + 1] = imgA.data[o + 2] = ao;
      imgA.data[o + 3] = 255;
    }
  }
  ctxN.putImageData(imgN, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  ctxA.putImageData(imgA, 0, 0);

  const mk = (c) => {
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  return { normalMap: mk(cvN), roughnessMap: mk(cvR), aoMap: mk(cvA) };
}

function materialFotoSueloCueva(clave, def) {
  const k = 'foto_suelo_' + clave;
  if (CACHE_SUELO_CUEVA.has(k)) return CACHE_SUELO_CUEVA.get(k);
  const base = (typeof globalThis !== 'undefined' && globalThis.MUNDOS_BASE) ? globalThis.MUNDOS_BASE : '';
  const url = base + 'assets/texturas/' + def.ruta + '.jpg';
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: def.rough,
    metalness: 0.03,
    normalScale: new THREE.Vector2(1.25, 1.25),
    aoMapIntensity: 0.68
  });
  const tex = new THREE.TextureLoader().load(url, (loaded) => {
    if (loaded && loaded.image) {
      const pbr = derivarPBRDesdeImagen(loaded.image, def.fuerza, def.rough);
      if (pbr) {
        mat.normalMap = pbr.normalMap;
        mat.roughnessMap = pbr.roughnessMap;
        mat.aoMap = pbr.aoMap;
        mat.needsUpdate = true;
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  mat.map = tex;
  CACHE_SUELO_CUEVA.set(k, mat);
  return mat;
}

function _esSueloAbismo(s) {
  return s === 'abismo_viaducto' || s === 'abismo_colgante' || s === 'abismo_hierro';
}

function _factorAbismoMuestra(m, puentesCueva) {
  if (!m || !puentesCueva || !puentesCueva.length) return { f: 0, prof: 0, puente: null };
  const d = m.dist;
  const smooth = (t) => {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  };
  for (let i = 0; i < puentesCueva.length; i++) {
    const pb = puentesCueva[i];
    const ini = pb.dIni + 0.25;
    const fin = pb.dFin - 0.25;
    if (d <= ini || d >= fin) continue;
    const rampa = Math.min(1.85, (fin - ini) * 0.22);
    const fIn = smooth((d - ini) / Math.max(0.4, rampa));
    const fOut = smooth((fin - d) / Math.max(0.4, rampa));
    const f = Math.min(fIn, fOut);
    if (f > 0.001) return { f, prof: pb.profAbismo || 18, puente: pb };
  }
  return { f: 0, prof: 0, puente: null };
}

function materialSueloCueva(tipo, props, piedra, escalaTex) {
  const t = tipo || 'empedrado';
  if (_esSueloAbismo(t)) return materialRoca(piedra || 'pizarra', Math.max(1.8, (escalaTex || 3.2) * 1.15));
  if (t === 'natural') return materialRoca(piedra, escalaTex);
  if (t === 'polyhaven') {
    const phId = (props && props.sueloPolyHaven) || 'floor_tiles_06';
    return crearMaterialPolyHaven(phId, { vertexColors: true, roughness: 0.82, normalScale: 1.30, fallbackCategoria: 'suelo' });
  }
  if (FOTOS_SUELO_CUEVA[t]) {
    return materialFotoSueloCueva(t, FOTOS_SUELO_CUEVA[t]);
  }
  const clave = 'suelo_' + t;
  if (CACHE_SUELO_CUEVA.has(clave)) return CACHE_SUELO_CUEVA.get(clave);
  const set = crearTexturasSueloProcedural(t);
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    map: set ? set.map : null,
    normalMap: set ? set.normalMap : null,
    normalScale: new THREE.Vector2(t === 'agua' ? 0.55 : 1.15, t === 'agua' ? 0.55 : 1.15),
    roughnessMap: set ? set.roughnessMap : null,
    roughness: set ? set.roughBase : 0.82,
    metalness: t === 'agua' ? 0.22 : (t === 'marmol' ? 0.08 : 0.02),
    aoMap: set ? set.aoMap : null,
    aoMapIntensity: 0.72
  });
  CACHE_SUELO_CUEVA.set(clave, mat);
  return mat;
}

// Respaldo de espina local por si E.calcularEspinaCueva no estuviera cargado
function obtenerEspinaCueva(el) {
  if (E && E.calcularEspinaCueva) return E.calcularEspinaCueva(el, { conEscala: false });
  const p = el.props || {};
  const hw = Math.max(3, p.ancho || 6) * 0.5;
  const al = Math.max(2.5, p.alto || 4.8);
  const fondo = Math.max(6, p.fondo || 18);
  const seg = 16;
  const muestras = [];
  for (let i = 0; i <= seg; i++) {
    const f = i / seg;
    muestras.push({
      x: 0, z: 0.55 - f * (fondo + 0.55), tx: 0, tz: -1, nx: 1, nz: 0,
      halfW: hw * (1 + Math.sin(f * Math.PI) * 0.14), alto: al, dist: f * fondo,
      camIdx: 0, esCuello: i === 0, suelo: p.suelo || 'natural'
    });
  }
  return { muestras, camaras: [{ idx: 0, nombre: 'Bóveda 1', cx: 0, cz: -fondo * 0.5, halfW: hw, alto: al, largo: fondo, theta: 0, distInicio: 0, distFin: fondo, suelo: p.suelo || 'natural' }], longitudTotal: fondo, bocaSalida: muestras[muestras.length - 1] };
}

// Perfil transversal de bóveda compartido entre paredes y nervaduras: 'organica', 'ojival' o 'moria'
function calcularSeccionBoveda(u, wAct, hAct, perfil) {
  const sDist = Math.abs(u - 0.5) * 2; // 0 = clave, 1 = pies de pared
  const lado = u < 0.5 ? -1 : 1;
  if (perfil === 'moria') {
    // Muros verticales monumentales tallados hasta ~62% + hombro biselado + bóveda ojival facetada
    if (sDist >= 0.62) {
      const fPared = clamp((1 - sDist) / 0.38, 0, 1);
      // Ligero retranqueo arquitectónico en la cornisa superior
      const bisel = fPared > 0.84 ? (fPared - 0.84) * 0.22 : 0;
      return { lat: lado * wAct * (1 - bisel), y: fPared * hAct * 0.62 };
    }
    const fArco = clamp(sDist / 0.62, 0, 1); // 0 en la clave, 1 en el hombro
    const lat = lado * wAct * Math.pow(fArco, 0.88) * 0.965;
    const y = hAct * (0.62 + 0.38 * Math.pow(Math.max(0, 1 - fArco), 0.74));
    return { lat, y };
  }
  if (perfil === 'ojival') {
    const fArco = clamp(sDist, 0, 1);
    const lat = lado * wAct * Math.pow(Math.sin(fArco * Math.PI * 0.5), 0.82);
    const y = hAct * Math.pow(Math.max(0, 1 - Math.pow(fArco, 1.55)), 0.72);
    return { lat, y };
  }
  const ang = Math.PI * (1 - u);
  return { lat: Math.cos(ang) * wAct, y: Math.pow(Math.max(0, Math.sin(ang)), 0.84) * hAct };
}

// Paredes y techo abovedado 3D de doble cáscara a lo largo de toda la espina multibóveda, con UVs métricas (sin estiramiento para Poly Haven)
function construirParedesCueva(esp, tunel, semilla, escalaTex, perfilBoveda, puentesCueva) {
  const N = crearRuido3(semilla * 11 + 3);
  const ms = esp.muestras;
  const segV = ms.length - 1;
  const segU = perfilBoveda === 'moria' ? 20 : 18; // arco desde pie izquierdo (-halfW) pasando por la clave hasta pie derecho (+halfW)
  const esc = Math.max(1.2, escalaTex || 3.2);
  const totDist = Math.max(1, esp.longitudTotal);
  const esMoria = perfilBoveda === 'moria';

  const pos = [], col = [], uv = [], idx = [];

  const puntoArco = (m, iv, u, exterior, ab) => {
    const fz = clamp(m.dist / totDist, 0, 1);
    const espPared = clamp(m.halfW * 0.34, 1.15, 2.8);
    const wAct = m.halfW + (exterior ? espPared : 0);
    const hAct = m.alto + (exterior ? espPared * 0.90 : 0);

    const sec = calcularSeccionBoveda(u, wAct, hAct, perfilBoveda || 'organica');
    const lat = sec.lat;
    let y = sec.y;
    const esFalda = u < 0.04 || u > 0.96;
    // Baja las faldas para encajar por debajo del suelo sin rendijas (y desploma paredes dentro del abismo)
    if (esFalda) {
      y -= exterior ? 1.35 : 0.42;
      if (ab && ab.f > 0.005) y -= ab.f * (ab.prof + 2.4);
    }

    let px = m.x + m.nx * lat;
    let pz = m.z + m.nz * lat;

    // Relieve rocoso 3D (muy contenido y cincelado en Moria; más orgánico en cuevas naturales)
    const fBoca = tunel ? Math.sin(clamp(fz, 0, 1) * Math.PI) : clamp(fz * 4.5, 0.22, 1);
    const factorRuido = esMoria ? (exterior ? 0.55 : 0.16) : 1.0;
    const amp = (exterior ? 0.50 : 0.30) * (0.45 + 0.55 * fBoca) * factorRuido;
    const rn1 = N(px * 0.23, y * 0.25, pz * 0.23);
    const rn2 = N(px * 0.23 + 11.7, y * 0.25, pz * 0.23 - 5.3);
    const rLat = rn1 * amp * Math.min(2.0, m.halfW * 0.32);
    const rY = rn2 * amp * Math.min(1.5, m.alto * 0.24);
    px += m.nx * rLat;
    pz += m.nz * rLat;
    y = esFalda ? y : Math.max(-0.25, y + rY);
    return { x: px, y, z: pz };
  };

  const agregarCascara = (exterior) => {
    const baseV = pos.length / 3;
    const stride = segU + 1;
    for (let iv = 0; iv <= segV; iv++) {
      const m = ms[iv];
      const ab = _factorAbismoMuestra(m, puentesCueva);
      const fz = clamp(m.dist / totDist, 0, 1);
      const distBoca = tunel ? Math.min(fz, 1 - fz) * 2 : fz;
      // Penumbra cálida moderada que mantiene visibles las texturas Poly Haven en toda la cueva
      const luzInt = exterior ? 0.94 : (0.96 - 0.16 * Math.pow(clamp(distBoca * 1.1, 0, 1), 0.72));
      let sArc = 0;
      let prev = null;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const pt = puntoArco(m, iv, u, exterior, ab);
        if (prev) sArc += Math.hypot(pt.x - prev.x, pt.y - prev.y, pt.z - prev.z);
        prev = pt;
        pos.push(pt.x, pt.y, pt.z);
        uv.push(sArc / esc, m.dist / esc);
        const varC = 0.94 + N(pt.x * 0.45, pt.y * 0.45, pt.z * 0.45) * 0.12;
        // Sutil oclusión ambiental en las uniones de pared con el suelo y oscurecimiento al caer al abismo
        const esFalda = u < 0.04 || u > 0.96;
        const aoPie = esFalda && ab.f > 0.01
          ? clamp(0.88 - ab.f * 0.62, 0.20, 0.88)
          : ((u < 0.12 || u > 0.88) ? 0.88 : 1.0);
        const cf = clamp(luzInt * varC * aoPie, esFalda && ab.f > 0.1 ? 0.18 : 0.58, 1.06);
        col.push(cf, cf * 0.99, cf * 0.97);
      }
    }
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = baseV + iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        // Exterior apunta hacia afuera (+Y en la clave); interior apunta hacia adentro (-Y en la clave)
        if (exterior) idx.push(a, b, c, b, d, c);
        else idx.push(a, c, b, b, c, d);
      }
    }
    return { baseV, stride };
  };

  const tInt = agregarCascara(false);
  const tExt = agregarCascara(true);

  // Anillos de unión sólidos en boca frontal (y boca de salida si es túnel)
  const coserAnillo = (iv, invertir) => {
    const oInt = tInt.baseV + iv * tInt.stride;
    const oExt = tExt.baseV + iv * tExt.stride;
    for (let iu = 0; iu < segU; iu++) {
      const a = oInt + iu, b = a + 1;
      const c = oExt + iu, d = c + 1;
      if (invertir) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  };
  coserAnillo(0, false);
  if (tunel) {
    coserAnillo(segV, true);
  } else {
    const mLast = ms[segV];
    // Pared del fondo: anillos que van del último arco al centro de su base. Así queda cerrada también la parte de abajo
    // (con un abanico a media altura quedaba un hueco triangular entre los pies del arco) y la foto no sale en remolino.
    const cerrarFondo = (baseRow, invertir, empuje, brillo) => {
      const ANILLOS = 5, fin = baseRow + segU;
      const cx = (pos[baseRow * 3] + pos[fin * 3]) / 2, cy = Math.min(pos[baseRow * 3 + 1], pos[fin * 3 + 1]), cz = (pos[baseRow * 3 + 2] + pos[fin * 3 + 2]) / 2;
      const base = pos.length / 3;
      for (let a = 0; a <= ANILLOS; a++) {
        const s = 1 - a / ANILLOS;
        for (let iu = 0; iu <= segU; iu++) {
          const o = (baseRow + iu) * 3;
          const dx = pos[o] - cx, dz = pos[o + 2] - cz, y = cy + (pos[o + 1] - cy) * s;
          const lat = (dx * mLast.nx + dz * mLast.nz) * s;
          const hondo = empuje * (1 - s * s) + (a === 0 ? 0 : N(lat * 0.5, y * 0.5, s * 3) * 0.28);
          pos.push(cx + dx * s + mLast.tx * hondo, y, cz + dz * s + mLast.tz * hondo);
          uv.push(lat / esc, y / esc);
          const b = brillo * (y < 0.5 ? 0.9 : 1);
          col.push(b, b * 0.98, b * 0.96);
        }
      }
      for (let a = 0; a < ANILLOS; a++) for (let iu = 0; iu < segU; iu++) {
        const p = base + a * (segU + 1) + iu, q = p + segU + 1; // p: anillo de fuera, q: el de dentro
        if (invertir) idx.push(p, p + 1, q, p + 1, q + 1, q);
        else idx.push(p, q, p + 1, p + 1, q, q + 1);
      }
    };
    cerrarFondo(tInt.baseV + segV * tInt.stride, false, 1.35, 0.78);
    cerrarFondo(tExt.baseV + segV * tExt.stride, true, 2.8, 0.88);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return asegurarUV2(geo);
}

// Suelo transitable independiente por cámara: texturas reales de caminos/caverna, relieve orgánico irregular, abismos profundos y piedras sueltas en los bordes
function construirSueloCueva(esp, semilla, escalaTex, props, piedra, puentesCueva) {
  const N = crearRuido3(semilla * 17 + 9);
  const rnd = crearRnd(semilla * 43 + 19);
  const ms = esp.muestras;
  const segV = ms.length - 1;
  const segF = 14;
  const esc = Math.max(1.2, escalaTex || 3.2);
  const totDist = Math.max(1, esp.longitudTotal);

  const pos = [], col = [], uv = [];
  const stride = segF + 1;

  for (let iv = 0; iv <= segV; iv++) {
    const m = ms[iv];
    const ab = _factorAbismoMuestra(m, puentesCueva);
    const fz = clamp(m.dist / totDist, 0, 1);
    const luz = 0.96 - 0.10 * Math.pow(clamp(fz, 0, 1), 0.75);
    const tipoS = m.suelo || 'empedrado';
    const esAgua = tipoS === 'agua';
    const esMarmol = tipoS === 'marmol';
    const esAbismo = _esSueloAbismo(tipoS);
    const esRustico = esAbismo || tipoS === 'natural' || tipoS === 'grava' || tipoS === 'tierra' || tipoS === 'tierra_piedras' || tipoS === 'rocas_sueltas';
    const wSuelo = m.halfW + 0.65; // se mete bajo las paredes para evitar juntas abiertas

    for (let iu = 0; iu <= segF; iu++) {
      const t = iu / segF; // 0 = izquierda (-w), 1 = derecha (+w)
      const lat = (t * 2 - 1) * wSuelo;
      const px = m.x + m.nx * lat;
      const pz = m.z + m.nz * lat;
      const absCentro = Math.abs(t - 0.5) * 2;
      const borde = Math.pow(absCentro, 2.5);
      // Ruido multiescala para romper cualquier sensación de plano artificial
      const nMacro = N(px * 0.16, 0.3, pz * 0.16);
      const nMed = N(px * 0.44 + 7.1, 0.8, pz * 0.44 - 3.9);
      const nFino = N(px * 0.95 - 2.3, 1.4, pz * 0.95 + 5.7);
      const onda = nMacro * 0.55 + nMed * 0.32 + nFino * 0.13;

      let py = 0.02;
      if (ab.f > 0.005) {
        // Sima rocosa profunda bajo el puente: acantilado abrupto al borde y garganta escarpada en el fondo
        const caida = ab.f * ab.prof;
        const relieveAbismo = (nMacro * 1.15 + nMed * 0.65) * ab.f + borde * 2.1 * ab.f;
        py = 0.02 - caida + relieveAbismo;
      } else if (esAgua) {
        py = -0.02 + borde * 0.18 + Math.max(0, nMed) * borde * 0.08;
      } else if (esMarmol) {
        py = 0.025 + borde * 0.07 + onda * 0.028;
      } else if (esRustico) {
        // Suelo irregular de caverna/senda: ligero desgaste en el centro y lomos rocosos hacia las paredes
        const sendaDesg = (1 - Math.min(1, absCentro * 1.4)) * -0.035;
        py = 0.03 + sendaDesg + borde * (0.24 + Math.max(0, nMed) * 0.14) + onda * (0.11 + borde * 0.07);
      } else {
        // Empedrado / lajas / adoquín / losas desgastadas: asentamiento irregular y bordes rotos hacia la roca
        const sendaDesg = (1 - Math.min(1, absCentro * 1.35)) * -0.02;
        py = 0.025 + sendaDesg + borde * (0.17 + Math.max(0, nMed) * 0.10) + onda * (0.068 + borde * 0.05);
      }
      pos.push(px, py, pz);

      // Ligera distorsión orgánica de UV en suelos rústicos/empedrados para evitar mosaico repetitivo
      const warpUV = esAgua || esMarmol ? 0 : (esRustico ? 0.22 : 0.11);
      const uVal = px / esc + (warpUV ? nMacro * warpUV : 0);
      const vVal = (pz + (ab.f > 0.01 ? py * 0.65 : 0)) / esc + (warpUV ? nMed * warpUV : 0);
      uv.push(uVal, vVal);

      // Variación cromática orgánica por vértice: tierra, humedad y oscuridad abisal profunda
      const aoBorde = 1 - borde * 0.24;
      const aoProf = ab.f > 0.005 ? clamp(1 - ab.f * 0.76, 0.18, 1.0) : 1.0;
      const mancha = 0.88 + nMacro * 0.12 + nMed * 0.07;
      const calidez = (nMacro * 0.5 + 0.5) * 0.05;
      const cf = clamp(luz * aoBorde * aoProf * mancha, ab.f > 0.1 ? 0.14 : 0.44, 1.04);
      col.push(
        clamp(cf * (1.0 + calidez), 0.12, 1.05),
        clamp(cf * (0.985 + calidez * 0.4), 0.12, 1.04),
        clamp(cf * (0.955 - calidez * 0.5), 0.13, 1.02)
      );
    }
  }

  // Agrupa los triángulos de cada franja según el tipo de suelo de su cámara
  const grupos = new Map();
  for (let iv = 0; iv < segV; iv++) {
    const tipoS = ms[iv].suelo || 'empedrado';
    let arr = grupos.get(tipoS);
    if (!arr) { arr = []; grupos.set(tipoS, arr); }
    for (let iu = 0; iu < segF; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      arr.push(a, b, c, b, d, c);
    }
  }

  const idxFinal = [];
  const materiales = [];
  const geo = new THREE.BufferGeometry();
  let matIdx = 0;
  for (const [tipoS, lista] of grupos.entries()) {
    const start = idxFinal.length;
    for (let k = 0; k < lista.length; k++) idxFinal.push(lista[k]);
    geo.addGroup(start, lista.length, matIdx++);
    materiales.push(materialSueloCueva(tipoS, props, piedra, esc));
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idxFinal);
  geo.computeVertexNormals();
  asegurarUV2(geo);

  // Piedras sueltas, cascotes y lajas bajas en los bordes y rincones (1 solo draw call InstancedMesh, 100% caminable por encima)
  let piedras = null;
  const matrices = [];
  const coloresP = [];
  const mTmp = new THREE.Matrix4();
  const qTmp = new THREE.Quaternion();
  const eTmp = new THREE.Euler();
  const pTmp = new THREE.Vector3();
  const sTmp = new THREE.Vector3();
  const cTmp = new THREE.Color();

  for (let iv = 1; iv < segV; iv++) {
    const m = ms[iv];
    if (m.suelo === 'agua' || _factorAbismoMuestra(m, puentesCueva).f > 0.04) continue;
    const nPiedras = m.halfW > 7 ? 3 : 2;
    for (let k = 0; k < nPiedras; k++) {
      if (matrices.length >= 220) break;
      if (rnd() > 0.72) continue;
      const lado = rnd() < 0.5 ? -1 : 1;
      // Mayor densidad junto a los zócalos de la pared, algunas aisladas más adentro
      const enOrilla = rnd() < 0.78;
      const fracLat = enOrilla ? (0.72 + rnd() * 0.27) : (0.35 + rnd() * 0.36);
      const lat = lado * m.halfW * fracLat;
      const px = m.x + m.nx * lat + (rnd() - 0.5) * 1.1;
      const pz = m.z + m.nz * lat + (rnd() - 0.5) * 1.1;
      const rx = enOrilla ? (0.18 + rnd() * 0.42) : (0.10 + rnd() * 0.22);
      const rz = rx * (0.68 + rnd() * 0.62);
      const ry = enOrilla ? (0.06 + rnd() * 0.14) : (0.03 + rnd() * 0.06);
      pTmp.set(px, ry * 0.38, pz);
      eTmp.set((rnd() - 0.5) * 0.28, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.28);
      qTmp.setFromEuler(eTmp);
      sTmp.set(rx, ry, rz);
      mTmp.compose(pTmp, qTmp, sTmp);
      matrices.push(mTmp.clone());
      const v = 0.62 + rnd() * 0.34;
      cTmp.setRGB(v, v * (0.96 + rnd() * 0.03), v * (0.91 + rnd() * 0.05));
      coloresP.push(cTmp.clone());
    }
  }
  if (matrices.length) {
    const geoPiedra = geoRocaForma(1, 0, semilla * 71 + 3);
    const matPiedra = materialRoca(piedra || 'granito', 1.4);
    piedras = new THREE.InstancedMesh(geoPiedra, matPiedra, matrices.length);
    for (let i = 0; i < matrices.length; i++) {
      piedras.setMatrixAt(i, matrices[i]);
      piedras.setColorAt(i, coloresP[i]);
    }
    piedras.instanceMatrix.needsUpdate = true;
    if (piedras.instanceColor) piedras.instanceColor.needsUpdate = true;
    piedras.receiveShadow = true;
  }

  return { geo, material: materiales.length === 1 ? materiales[0] : materiales, piedras };
}


// ---------------------------------------------------------------------------
// 2c. GOTAS DE AGUA CAYENDO DEL TECHO CON ANILLOS DE SALPICADURA EN EL SUELO (InstancedMesh sin GC)
// ---------------------------------------------------------------------------
let TEX_ONDA_GOTA = null;
function texturaOndaGota() {
  if (TEX_ONDA_GOTA) return TEX_ONDA_GOTA;
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, 128, 128);
  const dibAnillo = (r, w, a) => {
    c.beginPath();
    c.arc(64, 64, r, 0, Math.PI * 2);
    c.strokeStyle = `rgba(215,244,255,${a})`;
    c.lineWidth = w;
    c.stroke();
  };
  dibAnillo(54, 4.5, 0.85);
  dibAnillo(38, 2.8, 0.50);
  dibAnillo(22, 1.8, 0.25);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return (TEX_ONDA_GOTA = t);
}

const _m4Gota = new THREE.Matrix4();
const _vPosGota = new THREE.Vector3();
const _qIdentGota = new THREE.Quaternion();
const _vEscGota = new THREE.Vector3();
const _colGota = new THREE.Color();

function crearSistemaGotasCueva(esp, perfilBoveda, intensidad, semilla, puentesCueva) {
  const ms = esp.muestras;
  if (!ms || ms.length < 3) return null;
  const rnd = crearRnd(semilla * 211 + 83);
  const nGotas = clamp(Math.round(esp.longitudTotal * 1.15 * clamp(intensidad || 0.6, 0.1, 1.6)), 14, 130);

  const gotas = [];
  for (let i = 0; i < nGotas; i++) {
    const m = ms[Math.min(ms.length - 2, Math.max(1, Math.floor((0.05 + rnd() * 0.90) * ms.length)))];
    const ab = _factorAbismoMuestra(m, puentesCueva);
    const uLat = 0.16 + rnd() * 0.68;
    const sec = calcularSeccionBoveda(uLat, m.halfW * 0.92, m.alto * 0.95, perfilBoveda || 'organica');
    const wx = m.x + m.nx * sec.lat;
    const wz = m.z + m.nz * sec.lat;
    const yTop = Math.max(2.2, sec.y - 0.15);
    const esAgua = m.suelo === 'agua';
    const ySuelo = ab.f > 0.15 ? (-ab.prof * ab.f + 0.5) : (esAgua ? 0.04 : 0.055);
    const tCaida = Math.sqrt((2 * Math.max(1.5, yTop - ySuelo)) / 9.8);
    const periodo = 1.6 + tCaida + rnd() * 3.4;
    gotas.push({
      x: wx, z: wz, yTop, ySuelo, tCaida, periodo,
      fase: rnd() * periodo,
      esAgua: esAgua && ab.f <= 0.15,
      enAbismo: ab.f > 0.15,
      radioGota: 0.026 + rnd() * 0.018
    });
  }

  // 1) Malla instanciada de gotas alargadas con brillo especular de agua
  const geoGota = new THREE.SphereGeometry(1, 6, 5);
  geoGota.scale(0.62, 1.75, 0.62);
  const matGota = new THREE.MeshStandardMaterial({
    color: '#d8f4ff', emissive: '#4d92b0', emissiveIntensity: 0.35,
    roughness: 0.06, metalness: 0.12, transparent: true, opacity: 0.84
  });
  const imGotas = new THREE.InstancedMesh(geoGota, matGota, nGotas);
  imGotas.frustumCulled = false;
  imGotas.renderOrder = 4;

  // 2) Anillos de salpicadura en el suelo al impactar cada gota
  const geoOnda = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI * 0.5);
  const matOnda = new THREE.MeshBasicMaterial({
    map: texturaOndaGota(), color: '#d8f6ff', transparent: true, opacity: 0.72,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  const imOndas = new THREE.InstancedMesh(geoOnda, matOnda, nGotas);
  imOndas.frustumCulled = false;
  imOndas.renderOrder = 3;

  const grp = new THREE.Group();
  grp.add(imGotas, imOndas);

  const animar = (t) => {
    for (let i = 0; i < nGotas; i++) {
      const g = gotas[i];
      const tc = (t + g.fase) % g.periodo;
      const tHinchar = 0.38;
      const tImpacto = tHinchar + g.tCaida;
      const durOnda = g.esAgua ? 0.85 : 0.48;

      if (tc < tHinchar) {
        // La gota se forma y cuelga un instante en la punta de la bóveda/estalactita
        const u = tc / tHinchar;
        const sc = g.radioGota * (0.45 + 0.65 * u);
        _vPosGota.set(g.x, g.yTop - u * 0.08, g.z);
        _vEscGota.set(sc, sc * (0.85 + 0.45 * u), sc);
        _m4Gota.compose(_vPosGota, _qIdentGota, _vEscGota);
        imGotas.setMatrixAt(i, _m4Gota);
      } else if (tc < tImpacto) {
        // Caída libre acelerada por gravedad (9.8 m/s²), estirándose con la velocidad
        const tf = tc - tHinchar;
        const y = Math.max(g.ySuelo, g.yTop - 0.08 - 4.9 * tf * tf);
        const vel = 9.8 * tf;
        const estiro = 1.0 + Math.min(3.8, vel * 0.26);
        _vPosGota.set(g.x, y, g.z);
        _vEscGota.set(g.radioGota * 0.88, g.radioGota * estiro, g.radioGota * 0.88);
        _m4Gota.compose(_vPosGota, _qIdentGota, _vEscGota);
        imGotas.setMatrixAt(i, _m4Gota);
      } else {
        _vPosGota.set(g.x, -999, g.z);
        _vEscGota.set(0.0001, 0.0001, 0.0001);
        _m4Gota.compose(_vPosGota, _qIdentGota, _vEscGota);
        imGotas.setMatrixAt(i, _m4Gota);
      }

      // Onda concéntrica de salpicadura en el suelo tras el impacto (oculta si cae al abismo)
      const to = tc - tImpacto;
      if (!g.enAbismo && to >= 0 && to < durOnda) {
        const u = to / durOnda;
        const rMax = g.esAgua ? 0.92 : 0.44;
        const rad = 0.07 + rMax * Math.pow(u, 0.65);
        _vPosGota.set(g.x, g.ySuelo, g.z);
        _vEscGota.set(rad, 1, rad);
        _m4Gota.compose(_vPosGota, _qIdentGota, _vEscGota);
        imOndas.setMatrixAt(i, _m4Gota);
        const fade = (1 - u) * (1 - u);
        _colGota.setRGB(fade * 0.85, fade * 0.96, fade);
        imOndas.setColorAt(i, _colGota);
      } else {
        _vPosGota.set(g.x, -999, g.z);
        _vEscGota.set(0.0001, 0.0001, 0.0001);
        _m4Gota.compose(_vPosGota, _qIdentGota, _vEscGota);
        imOndas.setMatrixAt(i, _m4Gota);
      }
    }
    imGotas.instanceMatrix.needsUpdate = true;
    imOndas.instanceMatrix.needsUpdate = true;
    if (imOndas.instanceColor) imOndas.instanceColor.needsUpdate = true;
  };
  animar(0);
  return { grupo: grp, animar };
}

// ---------------------------------------------------------------------------
// 2d. FLORA DE CUEVA (helechos de gruta, hierba húmeda de grieta y musgo frondoso — 1 solo draw call InstancedMesh)
// ---------------------------------------------------------------------------
let _texHierbaCuevaCompartida = null;

function crearHierbasCueva(esp, columnasGeneradas, tunel, densidad, semilla, tiempoUniform, puentesCueva) {
  const L = typeof window !== 'undefined' ? window.PraderaAtlasLib : null;
  if (!L || typeof L.crearCapaPradera !== 'function') return null;
  const ms = esp && esp.muestras;
  if (!ms || ms.length < 2) return null;

  const dens = clamp(densidad == null ? 0.75 : densidad, 0, 1.8);
  if (dens <= 0.02) return null;

  const rnd = crearRnd(semilla * 173 + 61);
  const insts = [];
  const MAX_INST = Math.min(540, Math.max(80, Math.round(esp.longitudTotal * 3.4 * dens)));

  const empujar = (x, y, z, sx, sy, rotY, tiltX, tiltZ, cellIdx, r, g, b, conCompaneras = true) => {
    if (insts.length >= MAX_INST) return;
    insts.push({ x, y, z, sx, sy, rotY, tiltX, tiltZ, cellIdx, r, g, b });
    // Agrupar 1–2 matas satélite más bajas junto a la principal para formar corros naturales de helechos y musgo 3D
    if (conCompaneras && sx >= 0.45 && insts.length < MAX_INST) {
      const nComp = sx > 0.78 && rnd() < 0.65 ? 2 : (rnd() < 0.72 ? 1 : 0);
      for (let c = 0; c < nComp && insts.length < MAX_INST; c++) {
        const angC = rnd() * Math.PI * 2;
        const distC = (0.30 + rnd() * 0.42) * sx;
        const escC = sx * (0.56 + rnd() * 0.28);
        const syC = sy * (0.52 + rnd() * 0.30);
        const briC = 0.88 + rnd() * 0.20;
        insts.push({
          x: x + Math.cos(angC) * distC,
          y: y - 0.01,
          z: z + Math.sin(angC) * distC,
          sx: escC,
          sy: syC,
          rotY: rnd() * Math.PI * 2,
          tiltX: tiltX + (rnd() - 0.5) * 0.08,
          tiltZ: tiltZ + (rnd() - 0.5) * 0.08,
          cellIdx: (cellIdx + c + 1) & 3,
          r: r * briC,
          g: g * briC,
          b: b * briC
        });
      }
    }
  };

  const segV = ms.length - 1;
  // 1) Boca de entrada (y salida si es túnel): frondosos helechos 3D y musgo alcanzando la luz exterior
  const poblarBoca = (iInicio, dir) => {
    const pasos = Math.min(7, segV);
    for (let k = 0; k < pasos; k++) {
      const iv = clamp(iInicio + dir * k, 0, segV);
      const m = ms[iv];
      if (_factorAbismoMuestra(m, puentesCueva).f > 0.05) continue;
      const luzBoca = 1.0 - k / pasos;
      const nLado = Math.max(1, Math.round((2.4 + luzBoca * 2.6) * dens));
      for (const lado of [-1, 1]) {
        for (let j = 0; j < nLado; j++) {
          const fracLat = 0.62 + rnd() * 0.36;
          const lat = lado * m.halfW * fracLat;
          const px = m.x + m.nx * lat + (rnd() - 0.5) * 1.1;
          const pz = m.z + m.nz * lat + (rnd() - 0.5) * 1.1;
          const yBase = m.suelo === 'agua' ? 0.02 : (0.01 + Math.max(0, fracLat - 0.72) * 0.22);
          const sc = (0.72 + luzBoca * 0.58 + rnd() * 0.35);
          const sy = sc * (0.85 + rnd() * 0.38);
          const rCell = rnd();
          const cellIdx = rCell < 0.38 ? 0 : (rCell < 0.72 ? 1 : (rCell < 0.88 ? 2 : 3));
          const bri = 0.82 + luzBoca * 0.24 + rnd() * 0.16;
          empujar(
            px, yBase, pz, sc, sy, rnd() * Math.PI * 2,
            (rnd() - 0.5) * 0.18, -lado * (0.08 + rnd() * 0.14),
            cellIdx, bri * (0.94 + luzBoca * 0.08), bri * 1.04, bri * 0.88
          );
        }
      }
    }
  };
  poblarBoca(0, 1);
  if (tunel) poblarBoca(segV, -1);

  // 2) Zócalos de paredes, orillas de bóvedas con agua y grietas laterales entre las piedras del suelo
  for (let iv = 2; iv < segV; iv++) {
    const m = ms[iv];
    if (_factorAbismoMuestra(m, puentesCueva).f > 0.05) continue;
    const esAgua = m.suelo === 'agua';
    const esIrregular = ['empedrado', 'lajas', 'grava', 'tierra_piedras', 'rocas_sueltas', 'losas_enanas', 'tierra', 'natural'].includes(m.suelo || 'empedrado');
    const probPared = (esAgua ? 0.92 : 0.68) * Math.min(1.25, dens);
    for (const lado of [-1, 1]) {
      if (rnd() > probPared) continue;
      // Racimo de 1–3 matas junto al zócalo rocoso
      const nRac = esAgua ? (1 + (rnd() < 0.72 ? 1 : 0) + (rnd() < 0.45 ? 1 : 0)) : (1 + (rnd() < 0.48 ? 1 : 0));
      const baseLat = lado * m.halfW * (esAgua ? (0.80 + rnd() * 0.16) : (0.75 + rnd() * 0.20));
      const cx = m.x + m.nx * baseLat;
      const cz = m.z + m.nz * baseLat;
      for (let k = 0; k < nRac; k++) {
        const px = cx + (rnd() - 0.5) * 1.25;
        const pz = cz + (rnd() - 0.5) * 1.25;
        const yBase = esAgua ? 0.03 : (0.01 + rnd() * 0.08);
        const sc = (esAgua ? 0.78 : 0.56) + rnd() * (esAgua ? 0.52 : 0.44);
        const sy = sc * (0.80 + rnd() * 0.40);
        const rC = rnd();
        // Junto al agua predominan los helechos (0 y 3); en pared seca, hierba de grieta (1) y musgo (2)
        const cellIdx = esAgua
          ? (rC < 0.48 ? 0 : (rC < 0.72 ? 3 : (rC < 0.88 ? 2 : 1)))
          : (rC < 0.30 ? 0 : (rC < 0.62 ? 1 : (rC < 0.86 ? 2 : 3)));
        const bri = (esAgua ? 0.78 : 0.70) + rnd() * 0.22;
        empujar(
          px, yBase, pz, sc, sy, rnd() * Math.PI * 2,
          (rnd() - 0.5) * 0.16, -lado * (0.06 + rnd() * 0.14),
          cellIdx, bri * 0.90, bri * 1.05, bri * 0.92
        );
      }
    }

    // Pequeños brotes de grieta entre adoquines/lajas/grava (a los lados de la senda central)
    if (!esAgua && esIrregular && rnd() < 0.48 * dens) {
      const lado = rnd() < 0.5 ? -1 : 1;
      const lat = lado * m.halfW * (0.28 + rnd() * 0.44);
      const px = m.x + m.nx * lat + (rnd() - 0.5) * 0.9;
      const pz = m.z + m.nz * lat + (rnd() - 0.5) * 0.9;
      const sc = 0.34 + rnd() * 0.26;
      const sy = sc * (0.72 + rnd() * 0.32);
      const cellIdx = rnd() < 0.58 ? 1 : 2;
      const bri = 0.68 + rnd() * 0.22;
      empujar(
        px, -0.01, pz, sc, sy, rnd() * Math.PI * 2,
        (rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.12,
        cellIdx, bri * 0.92, bri * 1.02, bri * 0.86
      );
    }
  }

  // 3) Matas de helechos y musgo abrazando la base de las columnas interiores
  if (columnasGeneradas && columnasGeneradas.length) {
    for (let ci = 0; ci < columnasGeneradas.length; ci++) {
      const col = columnasGeneradas[ci];
      const nCol = Math.max(1, Math.round((1.5 + rnd() * 2.0) * dens));
      for (let k = 0; k < nCol; k++) {
        const ang = rnd() * Math.PI * 2;
        const rad = (col.radio || 0.7) * (1.15 + rnd() * 0.55);
        const px = col.x + Math.cos(ang) * rad;
        const pz = col.z + Math.sin(ang) * rad;
        const sc = 0.48 + rnd() * 0.40;
        const sy = sc * (0.82 + rnd() * 0.36);
        const rC = rnd();
        const cellIdx = rC < 0.36 ? 0 : (rC < 0.68 ? 2 : (rC < 0.88 ? 1 : 3));
        const bri = 0.72 + rnd() * 0.22;
        empujar(
          px, 0.0, pz, sc, sy, rnd() * Math.PI * 2,
          Math.sin(ang) * 0.10, -Math.cos(ang) * 0.10,
          cellIdx, bri * 0.92, bri * 1.04, bri * 0.90
        );
      }
    }
  }

  if (!insts.length) return null;

  const optsCapa = {
    sinFadeDistancia: true,
    castShadow: false,
    swayAmp: 0.026
  };
  if (_texHierbaCuevaCompartida) optsCapa.texCompartida = _texHierbaCuevaCompartida;
  const mesh = L.crearCapaPradera(
    THREE,
    'hierbaCueva',
    insts.length,
    { uTime: tiempoUniform || { value: 0 } },
    null,
    optsCapa
  );
  if (!_texHierbaCuevaCompartida && mesh.userData && mesh.userData.atlasTex) {
    _texHierbaCuevaCompartida = mesh.userData.atlasTex;
  }

  const m4 = new THREE.Matrix4();
  const posV = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const scV = new THREE.Vector3();
  const colV = new THREE.Color();
  const aCellArr = mesh.geometry.attributes.aCell.array;

  for (let i = 0; i < insts.length; i++) {
    const it = insts[i];
    eul.set(it.tiltX, it.rotY, it.tiltZ);
    q.setFromEuler(eul);
    m4.compose(posV.set(it.x, it.y, it.z), q, scV.set(it.sx, it.sy, it.sx));
    mesh.setMatrixAt(i, m4);
    colV.setRGB(it.r, it.g, it.b);
    mesh.setColorAt(i, colV);
    aCellArr[i * 2] = it.cellIdx & 1;
    aCellArr[i * 2 + 1] = it.cellIdx < 2 ? 1 : 0;
  }
  mesh.count = insts.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.geometry.attributes.aCell.needsUpdate = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.name = 'HierbasCueva';
  return mesh;
}

export function crearCuevaReal(el, ctx) {
  const p = el.props || {};
  const tunel = !!p.tunel;
  const semilla = p.semilla || 1;
  const piedra = piedraDeBioma(ctx.esc, p.piedra);
  const escalaTex = Math.max(1.2, p.escalaTex || 3.2);
  const iluminacion = p.iluminacion || 'antorchas';
  const perfilBoveda = p.perfilBoveda || 'organica';
  const esMoria = perfilBoveda === 'moria' || p.detallesPared === 'moria' || p.columnas === 'moria';
  const rnd = crearRnd(semilla * 97 + Math.round((el.x || 0) * 7 + (el.z || 0) * 13));

  const esp = obtenerEspinaCueva(el);
  const puentesCueva = (E && E.calcularPuentesCueva) ? E.calcularPuentesCueva(el, esp) : [];
  const g = new THREE.Group();
  const animadores = [];

  // Material de paredes: cualquier textura PBR de Poly Haven o piedra local del bioma
  const paredModo = p.paredModo || (p.paredPolyHaven ? 'polyhaven' : 'piedra');
  const matPared = (paredModo === 'polyhaven' && p.paredPolyHaven)
    ? crearMaterialPolyHaven(p.paredPolyHaven, { vertexColors: true, roughness: 0.88, normalScale: 1.35, fallbackCategoria: 'roca' })
    : materialRoca(piedra, escalaTex);
  const matRocaBoca = materialRoca(piedra, 2.8);

  // 1) Paredes y techo abovedado 3D (doble cáscara con perfil orgánica / ojival / Moria, UVs métricas y faldas abisales)
  const geoParedes = construirParedesCueva(esp, tunel, semilla, escalaTex, perfilBoveda, puentesCueva);
  const mallaParedes = new THREE.Mesh(geoParedes, matPared);
  mallaParedes.castShadow = true;
  mallaParedes.receiveShadow = true;
  g.add(mallaParedes);

  // 2) Suelo transitable independiente (y simas profundas bajo puentes y viaductos subterráneos)
  const sueloRes = construirSueloCueva(esp, semilla, escalaTex, p, piedra, puentesCueva);
  const mallaSuelo = new THREE.Mesh(sueloRes.geo, sueloRes.material);
  mallaSuelo.castShadow = false;
  mallaSuelo.receiveShadow = true;
  g.add(mallaSuelo);
  if (sueloRes.piedras) g.add(sueloRes.piedras);

  // 2b) Puentes y viaductos interiores cruzando los abismos subterráneos + bruma y resplandor abisal
  if (puentesCueva.length) {
    const texBrumaAb = texturaBruma();
    for (let pi = 0; pi < puentesCueva.length; pi++) {
      const pb = puentesCueva[pi];
      const puenteObj = crearPuenteColganteReal({
        id: (el.id || 'cue') + '_pb_' + pb.camIdx,
        props: {
          estilo: pb.estilo,
          ancho: pb.ancho,
          largo: pb.largo,
          flecha: pb.flecha,
          maderaPolyHaven: 'dark_wood',
          piedraPolyHaven: (paredModo === 'polyhaven' && p.paredPolyHaven) ? p.paredPolyHaven : (pb.estilo === 'piedra_enana' ? 'medieval_blocks_05' : 'stone_wall'),
          antorchas: true,
          sinLuzPropia: true,
          balanceo: pb.estilo !== 'piedra_enana',
          semilla: semilla + pb.camIdx * 17 + 5
        }
      }, ctx);
      puenteObj.position.set(pb.cx, 0.04, pb.cz);
      puenteObj.rotation.y = pb.rotY;
      g.add(puenteObj);
      if (puenteObj.userData && typeof puenteObj.userData.animar === 'function') {
        animadores.push(puenteObj.userData.animar);
      }

      // Atmósfera del abismo profundo bajo el puente (niebla fría o grieta incandescente en puente de hierro)
      const esFuegoAbismo = pb.suelo === 'abismo_hierro';
      const yFondoAb = -pb.profAbismo + 2.2;
      const wAb = Math.max(pb.ancho * 2.4, ((pb.pIni.halfW + pb.pFin.halfW) * 0.92));
      const lAb = Math.max(pb.largo * 0.92, 6);
      const planoAb = new THREE.Mesh(
        new THREE.PlaneGeometry(wAb, lAb).rotateX(-Math.PI * 0.5),
        new THREE.MeshBasicMaterial({
          color: esFuegoAbismo ? '#381108' : '#08131d',
          transparent: true,
          opacity: esFuegoAbismo ? 0.78 : 0.84,
          depthWrite: false
        })
      );
      planoAb.position.set(pb.cx, yFondoAb, pb.cz);
      planoAb.rotation.y = pb.rotY;
      planoAb.renderOrder = 2;
      g.add(planoAb);

      // Brumas ascendentes dentro de la sima para percibir la caída vertical al cruzar
      const brumas = [];
      const nBrumas = 6;
      const dirX = Math.sin(pb.rotY), dirZ = Math.cos(pb.rotY);
      const latX = Math.cos(pb.rotY), latZ = -Math.sin(pb.rotY);
      for (let bi = 0; bi < nBrumas; bi++) {
        const spMat = new THREE.SpriteMaterial({
          map: texBrumaAb,
          color: esFuegoAbismo ? '#c84b18' : '#3a627a',
          transparent: true,
          opacity: esFuegoAbismo ? 0.24 : 0.22,
          depthWrite: false,
          blending: esFuegoAbismo ? THREE.AdditiveBlending : THREE.NormalBlending
        });
        const sp = new THREE.Sprite(spMat);
        const fL = (bi / Math.max(1, nBrumas - 1) - 0.5) * lAb * 0.72;
        const fW = (rnd() - 0.5) * wAb * 0.45;
        const y0 = -pb.profAbismo * (0.45 + rnd() * 0.35);
        const escB = Math.max(5.5, pb.ancho * (1.7 + rnd() * 0.9));
        sp.scale.set(escB, escB * 0.62, 1);
        sp.position.set(pb.cx + dirX * fL + latX * fW, y0, pb.cz + dirZ * fL + latZ * fW);
        sp.renderOrder = 3;
        g.add(sp);
        brumas.push({ sp, y0, fase: bi * 1.37 + pi, amp: 1.1 + rnd() * 0.9 });
      }
      animadores.push((t) => {
        for (let bi = 0; bi < brumas.length; bi++) {
          const b = brumas[bi];
          b.sp.position.y = b.y0 + Math.sin(t * 0.55 + b.fase) * b.amp;
        }
      });

      // Resplandor sutil que sube desde el fondo de la sima e ilumina la cara inferior del viaducto
      const luzAbismo = new THREE.PointLight(
        esFuegoAbismo ? '#ff5518' : '#2a7da8',
        esFuegoAbismo ? 28 : 16,
        Math.max(22, pb.profAbismo * 1.45),
        1.5
      );
      luzAbismo.position.set(pb.cx, -pb.profAbismo * 0.58, pb.cz);
      g.add(luzAbismo);
      if (esFuegoAbismo) {
        animadores.push((t) => {
          luzAbismo.intensity = 28 * (0.86 + Math.sin(t * 3.1 + pi * 2.0) * 0.14);
        });
      }
    }
  }

  // Material de piedra tallada para detalles arquitectónicos y portada de Moria
  const matTallado = p.detallePolyHaven
    ? crearMaterialPolyHaven(p.detallePolyHaven, { vertexColors: true, roughness: 0.84, normalScale: 1.3, fallbackCategoria: 'piedra' })
    : (p.columnaPolyHaven
      ? crearMaterialPolyHaven(p.columnaPolyHaven, { vertexColors: true, roughness: 0.84, normalScale: 1.3, fallbackCategoria: 'piedra' })
      : (paredModo === 'polyhaven' && p.paredPolyHaven ? matPared : matRocaBoca));

  // 3) Marco de boca: Puertas monumentales talladas estilo Moria (Puertas de Durin) o arco rocoso natural
  const enmarcarBoca = (mBoca, avance) => {
    const nArco = 9;
    for (let i = 0; i < nArco; i++) {
      const t = i / (nArco - 1);
      const ang = Math.PI * (1 - t);
      const lat = Math.cos(ang) * (mBoca.halfW * (esMoria ? 1.24 : 1.12) + 0.5);
      const ry = Math.max(0.1, Math.sin(ang) * (mBoca.alto * (esMoria ? 1.08 : 0.98) + 0.45));
      const av = avance + (rnd() - 0.5) * 0.85;
      const rx = mBoca.x + mBoca.nx * lat + mBoca.tx * av;
      const rz = mBoca.z + mBoca.nz * lat + mBoca.tz * av;
      const sc = Math.max(1.2, mBoca.halfW * 0.44) * (0.78 + rnd() * 0.48);
      const m = new THREE.Mesh(geoRocaForma(i === 0 || i === nArco - 1 ? 'bloque' : 'risco', i % 3), matRocaBoca);
      m.position.set(rx, ry, rz);
      m.scale.set(sc * 1.05, sc * (i === 0 || i === nArco - 1 ? 1.18 : 0.78), sc * 1.12);
      m.rotation.set((rnd() - 0.5) * 0.35, rnd() * 6.28, (rnd() - 0.5) * 0.30);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }

    if (esMoria) {
      // Portada monumental tallada en la roca (estilo Puertas de Durin)
      const grpPort = new THREE.Group();
      grpPort.position.set(mBoca.x + mBoca.tx * (avance - 0.15), 0, mBoca.z + mBoca.tz * (avance - 0.15));
      grpPort.rotation.y = Math.atan2(-mBoca.tx, mBoca.tz);
      const wP = mBoca.halfW;
      const hP = mBoca.alto;
      const wJamba = clamp(wP * 0.24, 1.1, 2.2);
      const hJamba = hP * 0.72;
      for (const sx of [-1, 1]) {
        const jamba = new THREE.Mesh(
          prepararGeoDetalle(new THREE.BoxGeometry(wJamba, hJamba, 1.65).translate(0, hJamba * 0.5, 0), escalaTex * 0.65, 0.88),
          matTallado
        );
        jamba.position.set(sx * (wP + wJamba * 0.42), 0, 0);
        jamba.castShadow = true; jamba.receiveShadow = true;
        // Basa y capitel escalonados de la jamba
        const basaJ = new THREE.Mesh(
          prepararGeoDetalle(new THREE.BoxGeometry(wJamba * 1.28, 0.75, 2.05).translate(0, 0.375, 0), escalaTex * 0.6, 0.84),
          matTallado
        );
        basaJ.position.set(sx * (wP + wJamba * 0.42), 0, 0);
        const capJ = new THREE.Mesh(
          prepararGeoDetalle(new THREE.BoxGeometry(wJamba * 1.32, 0.65, 2.15).translate(0, hJamba + 0.25, 0), escalaTex * 0.6, 0.90),
          matTallado
        );
        capJ.position.set(sx * (wP + wJamba * 0.42), 0, 0);
        grpPort.add(jamba, basaJ, capJ);
      }
      // Dintel escalonado + frontón trapezoidal + clave tallada + línea rúnica plateada sutil
      const dintel = new THREE.Mesh(
        prepararGeoDetalle(new THREE.BoxGeometry(wP * 2 + wJamba * 2.5, 1.25, 1.95), escalaTex * 0.7, 0.88),
        matTallado
      );
      dintel.position.set(0, hP * 0.98, 0);
      dintel.castShadow = true; dintel.receiveShadow = true;
      const clave = new THREE.Mesh(
        prepararGeoDetalle(new THREE.BoxGeometry(wJamba * 1.1, 1.75, 2.25), escalaTex * 0.6, 0.94),
        matTallado
      );
      clave.position.set(0, hP * 1.02, 0.12);
      const matRuna = new THREE.MeshStandardMaterial({
        color: '#9ad8ff', emissive: '#4da8e8', emissiveIntensity: 0.75, roughness: 0.28, metalness: 0.4
      });
      const lineaRuna = new THREE.Mesh(new THREE.BoxGeometry(wP * 1.85, 0.08, 0.08), matRuna);
      lineaRuna.position.set(0, hP * 0.96, 1.0);
      grpPort.add(dintel, clave, lineaRuna);
      g.add(grpPort);
    }
  };
  enmarcarBoca(esp.muestras[0], -0.15);
  if (tunel && esp.bocaSalida) enmarcarBoca(esp.bocaSalida, 0.20);

  // 4) Estalactitas en el techo y estalagmitas en los bordes de todas las bóvedas (dejando libre el paso central)
  if (p.estalactitas !== false) {
    const ms = esp.muestras;
    const nEst = clamp(Math.round(esp.longitudTotal * (esMoria ? 0.75 : 1.35)), 12, 96);
    const geoCono = new THREE.ConeGeometry(1, 1, 6, 1);
    const colEst = new Float32Array(geoCono.attributes.position.count * 3).fill(0.62);
    geoCono.setAttribute('color', new THREE.BufferAttribute(colEst, 3));
    const im = new THREE.InstancedMesh(geoCono, matRocaBoca, nEst);
    const m4 = new THREE.Matrix4(), posV = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), eul = new THREE.Euler();
    let idxI = 0;
    for (let i = 0; i < nEst; i++) {
      const m = ms[Math.min(ms.length - 2, Math.max(1, Math.floor((0.06 + rnd() * 0.88) * ms.length)))];
      const esTecho = esMoria || _esSueloAbismo(m.suelo) ? true : (i < Math.round(nEst * 0.68));
      const largo = esTecho
        ? (0.45 + rnd() * Math.min(2.3, m.alto * 0.24))
        : (0.35 + rnd() * Math.min(1.6, m.alto * 0.22));
      const rad = largo * (0.13 + rnd() * 0.10);
      let lat, y;
      if (esTecho) {
        const uLat = 0.16 + rnd() * 0.68;
        const secT = calcularSeccionBoveda(uLat, m.halfW * 0.90, m.alto, perfilBoveda);
        lat = secT.lat;
        y = secT.y - largo * 0.42;
        eul.set(Math.PI + (rnd() - 0.5) * 0.12, rnd() * 6.28, (rnd() - 0.5) * 0.12);
      } else {
        const lado = rnd() < 0.5 ? -1 : 1;
        lat = lado * m.halfW * (0.76 + rnd() * 0.18);
        y = largo * 0.42;
        eul.set((rnd() - 0.5) * 0.12, rnd() * 6.28, (rnd() - 0.5) * 0.12);
      }
      const rx = m.x + m.nx * lat;
      const rz = m.z + m.nz * lat;
      q.setFromEuler(eul);
      m4.compose(posV.set(rx, y, rz), q, sc.set(rad, largo, rad));
      im.setMatrixAt(idxI++, m4);
    }
    im.count = idxI;
    im.castShadow = true;
    im.receiveShadow = true;
    im.instanceMatrix.needsUpdate = true;
    g.add(im);
  }

  // 4b) Columnas interiores (pilares naturales, templo, ruinas, mixto o monumentales de Moria — con soporte Poly Haven PBR)
  const modoCols = p.columnas || 'ninguna';
  const columnasGeneradas = (modoCols !== 'ninguna' && E && E.calcularColumnasCueva) ? E.calcularColumnasCueva(el, esp) : [];
  if (columnasGeneradas.length) {
    const matColumna = p.columnaPolyHaven
      ? crearMaterialPolyHaven(p.columnaPolyHaven, { vertexColors: true, roughness: 0.84, normalScale: 1.3, fallbackCategoria: 'piedra' })
      : (paredModo === 'polyhaven' && p.paredPolyHaven ? matPared : matRocaBoca);
    const Ncol = crearRuido3(semilla * 41 + 19);

    for (let ci = 0; ci < columnasGeneradas.length; ci++) {
      const c = columnasGeneradas[ci];
      const grpCol = new THREE.Group();
      grpCol.position.set(c.x, 0, c.z);
      grpCol.rotation.y = -(c.rotY || 0);

      if (c.estilo === 'pilares_roca') {
        // Pilar natural de piedra (estalactita-estalagmita fusionada con perfil reloj de arena + ruido 3D)
        const segH = 14, segR = 12;
        const geoP = new THREE.CylinderGeometry(c.radio, c.radio, c.alto, segR, segH, false);
        geoP.translate(0, c.alto * 0.5, 0);
        const posP = geoP.attributes.position;
        const colP = new Float32Array(posP.count * 3);
        for (let i = 0; i < posP.count; i++) {
          let x = posP.getX(i), y = posP.getY(i), z = posP.getZ(i);
          const fy = clamp(y / Math.max(0.5, c.alto), 0, 1);
          const cintura = 0.78 + 0.58 * Math.pow(Math.abs(fy - 0.5) * 2, 1.7);
          const rn = Ncol(x * 1.4 + ci * 3.1, y * 0.75, z * 1.4 - ci * 2.3);
          const escR = cintura * (1 + rn * 0.24);
          x *= escR; z *= escR;
          posP.setXYZ(i, x, y, z);
          const ao = clamp(0.68 + Math.sin(fy * Math.PI) * 0.28 + rn * 0.10, 0.45, 1.0);
          colP[i * 3] = ao; colP[i * 3 + 1] = ao * 0.98; colP[i * 3 + 2] = ao * 0.95;
        }
        geoP.setAttribute('color', new THREE.BufferAttribute(colP, 3));
        geoP.computeVertexNormals();
        prepararGeoDetalle(geoP, Math.max(1.4, escalaTex * 0.65), 0.9);
        const mP = new THREE.Mesh(geoP, matColumna);
        mP.castShadow = true; mP.receiveShadow = true;
        grpCol.add(mP);
      } else if (c.estilo === 'moria') {
        // Columna monumental de Khazad-dûm: doble plinto escalonado + fuste octogonal con contrafuertes y aros de bronce + capitel abanicado
        const r = c.radio;
        const hP1 = Math.min(0.65, c.alto * 0.08);
        const hP2 = Math.min(0.52, c.alto * 0.06);
        const hCap = Math.min(1.85, c.alto * 0.15);
        const hFuste = Math.max(1.2, c.alto - hP1 - hP2 - hCap);

        const p1 = new THREE.Mesh(
          prepararGeoDetalle(new THREE.BoxGeometry(r * 2.85, hP1, r * 2.85).translate(0, hP1 * 0.5, 0), escalaTex * 0.65, 0.82),
          matColumna
        );
        p1.castShadow = true; p1.receiveShadow = true;
        const p2 = new THREE.Mesh(
          prepararGeoDetalle(new THREE.CylinderGeometry(r * 1.32, r * 1.56, hP2, 8).translate(0, hP1 + hP2 * 0.5, 0), escalaTex * 0.6, 0.88),
          matColumna
        );
        p2.castShadow = true; p2.receiveShadow = true;

        // Fuste octogonal monolítico
        const fuste = new THREE.Mesh(
          prepararGeoDetalle(new THREE.CylinderGeometry(r * 0.92, r * 1.06, hFuste, 8).translate(0, hP1 + hP2 + hFuste * 0.5, 0), escalaTex * 0.72, 0.92),
          matColumna
        );
        fuste.castShadow = true; fuste.receiveShadow = true;

        // 4 nervios verticales (contrafuertes cincelados) en las caras cardinales del pilar
        const nervioGeo = prepararGeoDetalle(new THREE.BoxGeometry(r * 0.34, hFuste * 0.96, r * 2.08), escalaTex * 0.65, 0.86);
        const n1 = new THREE.Mesh(nervioGeo, matColumna);
        n1.position.y = hP1 + hP2 + hFuste * 0.5;
        const n2 = new THREE.Mesh(nervioGeo, matColumna);
        n2.position.y = hP1 + hP2 + hFuste * 0.5;
        n2.rotation.y = Math.PI * 0.5;

        // Dos abrazaderas de bronce/hierro enano rodeando el fuste
        const yB1 = hP1 + hP2 + hFuste * 0.30;
        const yB2 = hP1 + hP2 + hFuste * 0.68;
        const banda1 = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.16, 8), MAT_BRONCE_ENANO);
        banda1.position.y = yB1;
        const banda2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.16, 8), MAT_BRONCE_ENANO);
        banda2.position.y = yB2;

        // Capitel abanicado enano que se abre hacia la bóveda + gran ábaco cuadrado
        const yCap0 = hP1 + hP2 + hFuste;
        const abanico = new THREE.Mesh(
          prepararGeoDetalle(new THREE.CylinderGeometry(r * 1.95, r * 0.96, hCap * 0.65, 8).translate(0, yCap0 + hCap * 0.325, 0), escalaTex * 0.65, 0.88),
          matColumna
        );
        abanico.castShadow = true; abanico.receiveShadow = true;
        const abaco = new THREE.Mesh(
          prepararGeoDetalle(new THREE.BoxGeometry(r * 3.4, hCap * 0.38, r * 3.4).translate(0, yCap0 + hCap * 0.82, 0), escalaTex * 0.65, 0.82),
          matColumna
        );
        abaco.castShadow = true; abaco.receiveShadow = true;

        grpCol.add(p1, p2, fuste, n1, n2, banda1, banda2, abanico, abaco);
      } else {
        // Columna arquitectónica tallada (templo / ruinas): plinto escalonado + basa + fuste acanalado + capitel con ábaco
        const r = c.radio;
        const hPlinto = Math.min(0.42, c.alto * 0.14);
        const hBasa = Math.min(0.28, c.alto * 0.08);
        const hCap = c.rota ? 0 : Math.min(0.58, c.alto * 0.14);
        const hFuste = Math.max(0.6, c.alto - hPlinto - hBasa - hCap);

        const plinto = new THREE.Mesh(
          prepararGeoDetalle(new THREE.BoxGeometry(r * 2.55, hPlinto, r * 2.55).translate(0, hPlinto * 0.5, 0), escalaTex * 0.55, 0.86),
          matColumna
        );
        plinto.castShadow = true; plinto.receiveShadow = true;
        grpCol.add(plinto);

        const basa = new THREE.Mesh(
          prepararGeoDetalle(new THREE.CylinderGeometry(r * 1.12, r * 1.32, hBasa, 12).translate(0, hPlinto + hBasa * 0.5, 0), escalaTex * 0.55, 0.90),
          matColumna
        );
        basa.castShadow = true; basa.receiveShadow = true;
        grpCol.add(basa);

        const geoF = new THREE.CylinderGeometry(r * 0.90, r * 1.02, hFuste, 12, c.rota ? 4 : 2);
        geoF.translate(0, hPlinto + hBasa + hFuste * 0.5, 0);
        if (c.rota) {
          const fp = geoF.attributes.position;
          const yTop = hPlinto + hBasa + hFuste;
          for (let i = 0; i < fp.count; i++) {
            const py = fp.getY(i);
            if (py > yTop - 0.18) {
              const ang = Math.atan2(fp.getZ(i), fp.getX(i));
              fp.setY(i, py + Math.sin(ang * 2.0 + ci) * r * 0.42 + Math.cos(ang * 3.0) * r * 0.18);
            }
          }
        }
        geoF.computeVertexNormals();
        prepararGeoDetalle(geoF, escalaTex * 0.65, 0.94);
        const fuste = new THREE.Mesh(geoF, matColumna);
        fuste.castShadow = true; fuste.receiveShadow = true;
        grpCol.add(fuste);

        if (!c.rota) {
          const yCap0 = hPlinto + hBasa + hFuste;
          const equino = new THREE.Mesh(
            prepararGeoDetalle(new THREE.CylinderGeometry(r * 1.36, r * 0.94, hCap * 0.58, 12).translate(0, yCap0 + hCap * 0.29, 0), escalaTex * 0.55, 0.90),
            matColumna
          );
          equino.castShadow = true; equino.receiveShadow = true;
          const abaco = new THREE.Mesh(
            prepararGeoDetalle(new THREE.BoxGeometry(r * 2.75, hCap * 0.48, r * 2.75).translate(0, yCap0 + hCap * 0.78, 0), escalaTex * 0.55, 0.86),
            matColumna
          );
          abaco.castShadow = true; abaco.receiveShadow = true;
          grpCol.add(equino, abaco);
        } else {
          const tambor = new THREE.Mesh(
            prepararGeoDetalle(new THREE.CylinderGeometry(r * 0.88, r * 0.94, r * 2.2, 10).rotateZ(Math.PI * 0.5), escalaTex * 0.6, 0.84),
            matColumna
          );
          tambor.position.set(c.lado * r * 1.35, r * 0.88, (rnd() - 0.5) * 1.4);
          tambor.rotation.y = (rnd() - 0.5) * 1.2;
          tambor.castShadow = true; tambor.receiveShadow = true;
          grpCol.add(tambor);
        }
      }
      g.add(grpCol);
    }
  }

  // 4c) Detalles tallados y naturales en las paredes (arcos fajones, nervaduras de Moria, hornacinas, frisos, estratos, raíces y cristales)
  const modoDet = p.detallesPared || 'ninguno';
  if (modoDet !== 'ninguno' && esp.muestras && esp.muestras.length >= 4) {
    const matDetalle = matTallado;
    const ms = esp.muestras;

    // A) Arcos fajones / nervaduras ojivales siguiendo el perfil exacto de la bóveda
    if (modoDet === 'arcos_costilla' || modoDet === 'santuario' || modoDet === 'moria') {
      const esDetMoria = modoDet === 'moria';
      const pasoArco = esDetMoria ? 5.6 : 6.4;
      let ultArco = 2.2;
      const ptsEspinaClave = [];

      for (let iv = 2; iv < ms.length - 2; iv++) {
        const m = ms[iv];
        if (m.dist - ultArco < pasoArco) continue;
        ultArco = m.dist;
        ptsEspinaClave.push(m);

        const segRib = esDetMoria ? 18 : 14;
        const anchoRib = clamp(m.halfW * (esDetMoria ? 0.10 : 0.11), 0.45, esDetMoria ? 1.15 : 0.78);
        const grosorRib = clamp(m.halfW * (esDetMoria ? 0.08 : 0.08), 0.30, esDetMoria ? 0.82 : 0.52);
        const posR = [], uvR = [], colR = [], idxR = [];
        const perfiles = [
          [-anchoRib * 0.5, -grosorRib * 0.5],
          [ anchoRib * 0.5, -grosorRib * 0.5],
          [ anchoRib * 0.5,  grosorRib * 0.5],
          [-anchoRib * 0.5,  grosorRib * 0.5]
        ];
        const ringStride = 4;
        let sArc = 0, prevPt = null;
        for (let iu = 0; iu <= segRib; iu++) {
          const u = iu / segRib;
          const sec = calcularSeccionBoveda(u, m.halfW - grosorRib * 0.25, m.alto - grosorRib * 0.22, perfilBoveda);
          const cx = m.x + m.nx * sec.lat;
          const py = sec.y;
          const cz = m.z + m.nz * sec.lat;
          if (prevPt) sArc += Math.hypot(cx - prevPt.x, py - prevPt.y, cz - prevPt.z);
          prevPt = { x: cx, y: py, z: cz };
          const ang = Math.PI * (1 - u);
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const rx = m.nx * ca, ry = sa, rz = m.nz * ca;
          const rl = Math.hypot(rx, ry, rz) || 1;
          const urx = rx / rl, ury = ry / rl, urz = rz / rl;
          for (let ip = 0; ip < 4; ip++) {
            const [dT, dR] = perfiles[ip];
            posR.push(
              cx + m.tx * dT + urx * dR,
              Math.max(-0.15, py + ury * dR),
              cz + m.tz * dT + urz * dR
            );
            uvR.push(sArc / Math.max(1.2, escalaTex * 0.65), (ip / 4) * 1.2);
            const ao = 0.78 + 0.18 * sa;
            colR.push(ao, ao * 0.98, ao * 0.96);
          }
        }
        for (let iu = 0; iu < segRib; iu++) {
          const b0 = iu * ringStride, b1 = b0 + ringStride;
          for (let ip = 0; ip < 4; ip++) {
            const ip2 = (ip + 1) % 4;
            idxR.push(b0 + ip, b0 + ip2, b1 + ip, b0 + ip2, b1 + ip2, b1 + ip);
          }
        }
        const geoRib = new THREE.BufferGeometry();
        geoRib.setAttribute('position', new THREE.Float32BufferAttribute(posR, 3));
        geoRib.setAttribute('uv', new THREE.Float32BufferAttribute(uvR, 2));
        geoRib.setAttribute('uv2', new THREE.Float32BufferAttribute(new Float32Array(uvR), 2));
        geoRib.setAttribute('color', new THREE.Float32BufferAttribute(colR, 3));
        geoRib.setIndex(idxR);
        geoRib.computeVertexNormals();
        const meshRib = new THREE.Mesh(geoRib, matDetalle);
        meshRib.castShadow = true; meshRib.receiveShadow = true;
        g.add(meshRib);
      }

      // En Moria añadimos viga longitudinal en la clave (espina de la bóveda) y cornisas laterales corridas
      if (esDetMoria && ptsEspinaClave.length >= 2) {
        for (let k = 0; k < ptsEspinaClave.length - 1; k++) {
          const a = ptsEspinaClave[k], b = ptsEspinaClave[k + 1];
          const dx = b.x - a.x, dz = b.z - a.z, dy = b.alto - a.alto;
          const len = Math.hypot(dx, dy, dz);
          if (len < 0.5) continue;
          const viga = new THREE.Mesh(
            prepararGeoDetalle(new THREE.BoxGeometry(0.68, 0.56, len + 0.2), escalaTex * 0.65, 0.84),
            matDetalle
          );
          viga.position.set((a.x + b.x) * 0.5, (a.alto + b.alto) * 0.5 - 0.34, (a.z + b.z) * 0.5);
          viga.lookAt(b.x, b.alto - 0.34, b.z);
          g.add(viga);

          // Cornisa geométrica enana recorriendo los muros laterales al 60% de altura
          for (const lado of [-1, 1]) {
            const ax = a.x + a.nx * lado * (a.halfW - 0.25), az = a.z + a.nz * lado * (a.halfW - 0.25);
            const bx = b.x + b.nx * lado * (b.halfW - 0.25), bz = b.z + b.nz * lado * (b.halfW - 0.25);
            const ay = a.alto * 0.60, by = b.alto * 0.60;
            const lenC = Math.hypot(bx - ax, by - ay, bz - az);
            if (lenC < 0.5) continue;
            const cornisa = new THREE.Mesh(
              prepararGeoDetalle(new THREE.BoxGeometry(0.48, 0.42, lenC + 0.15), escalaTex * 0.6, 0.86),
              matDetalle
            );
            cornisa.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
            cornisa.lookAt(bx, by, bz);
            g.add(cornisa);
          }
        }
      }
    }

    // B) Hornacinas talladas, cornisas, marcos de piedra y braseros en los muros de las bóvedas
    if (modoDet === 'hornacinas' || modoDet === 'santuario' || modoDet === 'moria') {
      const esDetMoria = modoDet === 'moria';
      const matFondoNicho = new THREE.MeshStandardMaterial({ color: '#0d0e12', roughness: 0.98, metalness: 0.0 });
      const matRelieve = new THREE.MeshStandardMaterial({ color: esDetMoria ? '#4f545d' : '#6c6252', roughness: 0.88, metalness: 0.04 });
      const matBrasa = new THREE.MeshStandardMaterial({ color: '#3b2418', emissive: '#ff6a18', emissiveIntensity: 1.5, roughness: 0.68 });
      const cams = esp.camaras || [];

      for (let ci = 0; ci < cams.length; ci++) {
        const cam = cams[ci];
        if (cam.largo < 6.5) continue;
        const tx = Math.sin(cam.theta || 0), tz = -Math.cos(cam.theta || 0);
        const nx = -tz, nz = tx;
        const nNichos = cam.largo > 22 ? 3 : (cam.largo > 13 ? 2 : 1);

        for (let k = 0; k < nNichos; k++) {
          const av = nNichos === 1 ? 0 : (-cam.largo * 0.28 + (k / (nNichos - 1)) * cam.largo * 0.56);
          for (const lado of [-1, 1]) {
            const lat = lado * (cam.halfW * (esDetMoria ? 0.94 : 0.91));
            const wx = cam.cx + nx * lat + tx * av;
            const wz = cam.cz + nz * lat + tz * av;
            const hNicho = esDetMoria ? clamp(cam.alto * 0.36, 3.2, 5.2) : clamp(cam.alto * 0.34, 1.8, 2.7);
            const wNicho = esDetMoria ? 2.1 : 1.35;

            const grpN = new THREE.Group();
            grpN.position.set(wx, 0, wz);
            grpN.rotation.y = Math.atan2(-nx * lado, -nz * lado);

            const repisa = new THREE.Mesh(
              prepararGeoDetalle(new THREE.BoxGeometry(wNicho + 0.62, 0.30, 0.66), escalaTex * 0.5, 0.90),
              matDetalle
            );
            repisa.position.set(0, 0.92, 0.14);
            const dintel = new THREE.Mesh(
              prepararGeoDetalle(new THREE.BoxGeometry(wNicho + 0.72, 0.36, 0.64), escalaTex * 0.5, 0.88),
              matDetalle
            );
            dintel.position.set(0, 0.92 + hNicho + 0.14, 0.12);
            const jambaGeo = prepararGeoDetalle(new THREE.BoxGeometry(0.30, hNicho, 0.50), escalaTex * 0.5, 0.88);
            const jIzq = new THREE.Mesh(jambaGeo, matDetalle);
            jIzq.position.set(-wNicho * 0.5 - 0.10, 0.92 + hNicho * 0.5, 0.08);
            const jDer = new THREE.Mesh(jambaGeo, matDetalle);
            jDer.position.set(wNicho * 0.5 + 0.10, 0.92 + hNicho * 0.5, 0.08);

            const fondo = new THREE.Mesh(new THREE.BoxGeometry(wNicho - 0.06, hNicho - 0.06, 0.12), matFondoNicho);
            fondo.position.set(0, 0.92 + hNicho * 0.5, -0.06);
            const estela = new THREE.Mesh(new THREE.BoxGeometry(wNicho * 0.48, hNicho * 0.62, 0.14), matRelieve);
            estela.position.set(0, 0.92 + hNicho * 0.52, 0.04);

            grpN.add(repisa, dintel, jIzq, jDer, fondo, estela);

            if (esDetMoria) {
              // Remate angular enano (rombo tallado + placa de bronce en la clave)
              const rombo = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.22), MAT_BRONCE_ENANO);
              rombo.rotation.z = Math.PI * 0.25;
              rombo.position.set(0, 0.92 + hNicho + 0.48, 0.24);
              grpN.add(rombo);
            }
            if (modoDet === 'santuario' || esDetMoria) {
              const cuenco = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.22, 8), MAT_HIERRO_FORJADO);
              cuenco.position.set(0, 1.18, 0.26);
              const brasa = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 5), matBrasa);
              brasa.scale.set(1, 0.55, 1);
              brasa.position.set(0, 1.28, 0.26);
              grpN.add(cuenco, brasa);
            }
            g.add(grpN);
          }
        }
      }
    }

    // C) Estratos rocosos salientes, raíces colgantes y vetas de cristal incrustadas en los muros
    if (modoDet === 'raices_cristales') {
      const matRaiz = new THREE.MeshStandardMaterial({ color: '#4c3824', roughness: 0.94 });
      const matVeta = new THREE.MeshStandardMaterial({ color: '#58e2f5', emissive: '#169cb8', emissiveIntensity: 1.15, roughness: 0.22, metalness: 0.2 });

      for (let iv = 2; iv < ms.length - 2; iv += 3) {
        const m = ms[iv];
        const lado = (iv % 6 === 2) ? -1 : 1;
        const lat = lado * (m.halfW * 0.92);
        const yEst = 0.9 + rnd() * Math.max(0.8, m.alto * 0.45);
        const losa = new THREE.Mesh(geoRocaForma('losa', iv % 3), matDetalle);
        losa.position.set(m.x + m.nx * lat, yEst, m.z + m.nz * lat);
        losa.scale.set(0.9 + rnd() * 0.7, 0.45 + rnd() * 0.35, 1.2 + rnd() * 0.9);
        losa.rotation.set((rnd() - 0.5) * 0.16, Math.atan2(m.tx, -m.tz), (rnd() - 0.5) * 0.14);
        losa.castShadow = true; losa.receiveShadow = true;
        g.add(losa);

        const nRaices = 2 + (iv % 2);
        for (let k = 0; k < nRaices; k++) {
          const uLat = 0.15 + rnd() * 0.70;
          const secR = calcularSeccionBoveda(uLat, m.halfW * 0.85, m.alto, perfilBoveda);
          const largoR = 0.9 + rnd() * Math.min(2.6, m.alto * 0.34);
          const raiz = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.015, largoR, 5), matRaiz);
          raiz.position.set(m.x + m.nx * secR.lat, secR.y - largoR * 0.45, m.z + m.nz * secR.lat);
          raiz.rotation.set((rnd() - 0.5) * 0.3, rnd() * 6.28, (rnd() - 0.5) * 0.3);
          g.add(raiz);
        }

        const latC = -lado * (m.halfW * 0.90);
        const yC = 1.0 + rnd() * Math.max(0.8, m.alto * 0.42);
        for (let k = 0; k < 3; k++) {
          const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 + rnd() * 0.16, 0), matVeta);
          cr.scale.set(0.8, 2.2, 0.8);
          cr.position.set(m.x + m.nx * latC + (rnd() - 0.5) * 0.45, yC + (rnd() - 0.5) * 0.4, m.z + m.nz * latC + (rnd() - 0.5) * 0.45);
          cr.rotation.set((rnd() - 0.5) * 0.8, rnd() * 6.28, -lado * (0.4 + rnd() * 0.5));
          g.add(cr);
        }
      }
    }
  }

  // 5) Iluminación interior graduable: luz exterior direccional desde la puerta (con sombras + rebote + haz volumétrico),
  //    antorchas/braseros con luz localizada en las llamas reales, cristales y relleno ambiental sutil
  const camaras = esp.camaras && esp.camaras.length ? esp.camaras : [{ cx: 0, cz: -8, halfW: 3, alto: 4.5, largo: 12, theta: 0 }];
  const luzPuerta = p.luzPuerta != null
    ? clamp(Number(p.luzPuerta), 0, 2.5)
    : (iluminacion === 'oscura' ? 0 : (iluminacion === 'puerta' ? 1.65 : 1.25));
  const alcancePuerta = clamp(Number(p.alcanceLuzPuerta) || 32, 6, 85);
  const hazPuertaActivo = p.hazPuerta !== false;
  const intAntorchas = p.intensidadAntorchas != null ? clamp(Number(p.intensidadAntorchas), 0, 2.5) : 1.0;
  const alcAntorchas = p.alcanceAntorchas != null ? clamp(Number(p.alcanceAntorchas), 0.4, 2.2) : 1.0;
  const densAntorchas = p.densidadAntorchas != null ? clamp(Number(p.densidadAntorchas), 0.25, 2.0) : 1.0;
  const luzAmbCueva = p.luzAmbienteCueva != null
    ? clamp(Number(p.luzAmbienteCueva), 0, 1.5)
    : (iluminacion === 'oscura' || iluminacion === 'puerta' ? 0 : (iluminacion === 'natural' ? 0.48 : 0.06));

  // 5A) Luz direccional entrando claramente desde la puerta (con proyección de sombras de columnas hacia el fondo)
  const lucesPuerta = [];
  const agregarLuzDesdeBoca = (idxBoca, pasoIn) => {
    if (luzPuerta <= 0.01 || !esp.muestras || esp.muestras.length < 2) return;
    const ms = esp.muestras;
    const mBoca = ms[idxBoca];
    const idxInt = clamp(idxBoca + pasoIn * 3, 0, ms.length - 1);
    const mInt = ms[idxInt];
    let inX = mInt.x - mBoca.x, inZ = mInt.z - mBoca.z;
    const lenIn = Math.hypot(inX, inZ);
    if (lenIn > 1e-4) { inX /= lenIn; inZ /= lenIn; }
    else { inX = mBoca.tx * pasoIn; inZ = mBoca.tz * pasoIn; }

    // Foco exterior situado lejos de la boca y con cono estrecho para atravesar el vano abierto sin quemar las rocas del dintel
    const offsetExt = clamp(mBoca.halfW * 1.25, 5.2, 10.5);
    const profObj = Math.min(alcancePuerta * 0.76, Math.max(9.5, esp.longitudTotal * 0.58));
    const baseSpot = (78 + mBoca.halfW * 4.8 + mBoca.alto * 2.4) * luzPuerta;
    const distSpot = Math.max(18, alcancePuerta * 1.25 + offsetExt);
    const angSpot = clamp(Math.atan2(mBoca.halfW * 0.72, offsetExt + 4.5), 0.30, Math.PI * 0.26);

    // Foco direccional con sombra real en la entrada principal para ver claramente de dónde llega la luz exterior
    const spot = new THREE.SpotLight('#fff4e2', baseSpot, distSpot, angSpot, 0.58, 1.32);
    spot.position.set(
      mBoca.x - inX * offsetExt,
      Math.max(2.0, mBoca.alto * 0.64),
      mBoca.z - inZ * offsetExt
    );
    spot.target.position.set(
      mBoca.x + inX * profObj,
      0.12,
      mBoca.z + inZ * profObj
    );
    if (idxBoca === 0 && luzPuerta > 0.1) {
      spot.castShadow = true;
      spot.shadow.mapSize.set(512, 512);
      spot.shadow.bias = -0.0012;
      spot.shadow.normalBias = 0.06;
      spot.shadow.camera.near = Math.max(2.0, offsetExt * 0.55);
      spot.shadow.camera.far = distSpot;
    }
    g.add(spot, spot.target);

    // Rebote suave del cielo sobre el suelo del umbral (bajo y adentrado para que no ilumine artificialmente las piedras del arco)
    const profReb = clamp(mBoca.halfW * 0.85, 3.0, 6.8);
    const baseReb = (20 + mBoca.halfW * 1.5) * luzPuerta;
    const distReb = Math.max(12, alcancePuerta * 0.65);
    const rebote = new THREE.PointLight('#d8e8ff', baseReb, distReb, 1.50);
    rebote.position.set(
      mBoca.x + inX * profReb,
      Math.min(2.6, Math.max(1.25, mBoca.alto * 0.32)),
      mBoca.z + inZ * profReb
    );
    g.add(rebote);

    // Haz volumétrico visible entrando limpiamente por el hueco libre de la puerta (sin tocar el dintel ni las rocas del techo)
    let matHaz = null;
    if (hazPuertaActivo && luzPuerta > 0.08) {
      const largoHaz = clamp(alcancePuerta * 0.46, 6.5, Math.min(24, esp.longitudTotal * 0.50));
      const pIni = new THREE.Vector3(mBoca.x + inX * 0.65, Math.max(1.5, mBoca.alto * 0.52), mBoca.z + inZ * 0.65);
      const pFin = new THREE.Vector3(mBoca.x + inX * largoHaz, 0.16, mBoca.z + inZ * largoHaz);
      const vecHaz = pFin.clone().sub(pIni);
      const distHaz = vecHaz.length();
      if (distHaz > 2.5) {
        const rTop = clamp(mBoca.halfW * 0.36, 0.9, 3.8);
        const rBot = clamp(mBoca.halfW * 0.68, 1.8, 7.2);
        const geoHaz = new THREE.CylinderGeometry(rTop, rBot, distHaz, 22, 1, true);
        matHaz = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          uniforms: {
            uColor: { value: new THREE.Color('#fff2d6') },
            uOpacidad: { value: 0.13 },
            uTiempo: ctx && ctx.tiempoAgua ? ctx.tiempoAgua : { value: 0 }
          },
          vertexShader: `
            varying vec2 vUv;
            varying vec3 vNormalV;
            varying vec3 vPosV;
            void main() {
              vUv = uv;
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              vPosV = mv.xyz;
              vNormalV = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            uniform vec3 uColor;
            uniform float uOpacidad;
            uniform float uTiempo;
            varying vec2 vUv;
            varying vec3 vNormalV;
            varying vec3 vPosV;
            void main() {
              vec3 viewDir = normalize(-vPosV);
              float borde = pow(clamp(abs(dot(normalize(vNormalV), viewDir)), 0.0, 1.0), 1.65);
              float axial = smoothstep(0.0, 0.34, vUv.y) * smoothstep(1.0, 0.42, vUv.y);
              float polvo = 0.84 + 0.16 * sin(vUv.x * 18.84 + uTiempo * 0.45) * cos(vUv.y * 10.0 - uTiempo * 0.32);
              float a = borde * axial * polvo * uOpacidad;
              if (a < 0.002) discard;
              gl_FragColor = vec4(uColor, a);
            }
          `
        });
        const mallaHaz = new THREE.Mesh(geoHaz, matHaz);
        mallaHaz.position.copy(pIni).add(pFin).multiplyScalar(0.5);
        // En CylinderGeometry el eje +Y apunta de abajo hacia arriba (de pFin hacia pIni)
        const dirY = pIni.clone().sub(pFin).normalize();
        mallaHaz.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirY);
        mallaHaz.renderOrder = 3;
        g.add(mallaHaz);
      }
    }

    lucesPuerta.push({ spot, rebote, baseSpot, baseReb, matHaz });
  };
  agregarLuzDesdeBoca(0, 1);
  if (tunel && esp.muestras && esp.muestras.length > 2) {
    agregarLuzDesdeBoca(esp.muestras.length - 1, -1);
  }

  // 5B) Antorchas reales, braseros de Moria o cristales: la luz nace EXACTAMENTE en las llamas reales
  let escalaAntorchas = 1.0;
  const lucesFuegoAnim = [];
  if (iluminacion === 'antorchas' || iluminacion === 'braseros_moria') {
    const esBraserosMoria = iluminacion === 'braseros_moria';
    const puntosChispas = [];
    const focosFuego = [];
    let idxAnt = 0;

    // A) Antorchas de muro realistas en las paredes de cada cámara
    camaras.forEach((cam, ci) => {
      const tx = Math.sin(cam.theta || 0), tz = -Math.cos(cam.theta || 0);
      const nx = -tz, nz = tx;
      const baseEnCam = cam.largo > 22 ? 4 : (cam.halfW > 4.2 ? 2 : 1);
      const nEnCam = Math.max(0, Math.min(8, Math.round(baseEnCam * densAntorchas)));
      for (let k = 0; k < nEnCam; k++) {
        const lado = (ci + k) % 2 === 0 ? -1 : 1;
        const fracL = nEnCam === 1 ? 0 : (-0.34 + (k / (nEnCam - 1)) * 0.68);
        const desplT = fracL * cam.largo;
        const lat = lado * (cam.halfW * 0.94);
        const px = cam.cx + nx * lat + tx * desplT;
        const pz = cam.cz + nz * lat + tz * desplT;
        const y = Math.min(cam.alto * 0.44, esBraserosMoria ? 3.2 : 2.35);

        const ant = construirModeloAntorcha({
          estilo: 'pared',
          colorLlama: '#ff8a24',
          tam: esBraserosMoria ? 1.25 : 1.05,
          brilloVisual: intAntorchas,
          incluirLuz: false,
          incluirChispas: false,
          fase: (idxAnt++) * 2.17,
          tiempoUniform: ctx && ctx.tiempoAgua ? ctx.tiempoAgua : null
        });
        ant.grupo.position.set(px, y, pz);
        // Apunta la antorcha (+Z local) desde el muro hacia el interior de la sala
        ant.grupo.rotation.y = Math.atan2(-nx * lado, -nz * lado);
        g.add(ant.grupo);
        animadores.push(ant.animar);

        const dirInX = -nx * lado, dirInZ = -nz * lado;
        const lxF = px + dirInX * 0.62;
        const lyF = y + 0.72;
        const lzF = pz + dirInZ * 0.62;
        if (intAntorchas > 0.05) {
          puntosChispas.push({ x: px + dirInX * 0.45, y: y + 0.65, z: pz + dirInZ * 0.45, escala: 0.75 });
        }
        focosFuego.push({ x: lxF, y: lyF, z: lzF, tipo: 'pared', camIdx: ci, halfW: cam.halfW, prioridad: 1 });
      }

      // B) En modo 'braseros_moria': braseros enanos monumentales flanqueando la nave central (no flotan sobre abismos)
      if (esBraserosMoria && !_esSueloAbismo(cam.suelo) && cam.halfW >= 5.2 && densAntorchas >= 0.4) {
        const nParesBr = Math.max(1, Math.min(3, Math.round((cam.largo > 24 ? 2 : 1) * Math.min(1.5, densAntorchas))));
        for (let b = 0; b < nParesBr; b++) {
          const avB = nParesBr === 1 ? 0 : (-0.26 + (b / (nParesBr - 1)) * 0.52) * cam.largo;
          const latBr = Math.max(2.9, Math.min(cam.halfW * 0.32, cam.halfW - 1.8));
          for (const lado of [-1, 1]) {
            const bx = cam.cx + nx * lado * latBr + tx * avB;
            const bz = cam.cz + nz * lado * latBr + tz * avB;
            const esPilar = cam.halfW > 9;
            const br = construirModeloAntorcha({
              estilo: esPilar ? 'pilar_moria' : 'brasero',
              colorLlama: '#ff821c',
              tam: esPilar ? 1.15 : 0.95,
              brilloVisual: intAntorchas,
              incluirLuz: false,
              incluirChispas: false,
              fase: (idxAnt++) * 1.73,
              tiempoUniform: ctx && ctx.tiempoAgua ? ctx.tiempoAgua : null
            });
            br.grupo.position.set(bx, 0.03, bz);
            g.add(br.grupo);
            animadores.push(br.animar);
            const yBr = esPilar ? 2.45 : 1.55;
            if (intAntorchas > 0.05) {
              puntosChispas.push({ x: bx, y: esPilar ? 2.1 : 1.25, z: bz, escala: 1.35 });
            }
            focosFuego.push({ x: bx, y: yBr, z: bz, tipo: 'brasero', camIdx: ci, halfW: cam.halfW, prioridad: 3 });
          }
        }
      }
    });

    // D) Antorchas montadas directamente en las columnas interiores de Moria
    if (esBraserosMoria && columnasGeneradas.length && densAntorchas >= 0.5) {
      const pasoCol = densAntorchas >= 1.35 ? 1 : 2;
      for (let ci = 0; ci < columnasGeneradas.length; ci++) {
        const col = columnasGeneradas[ci];
        if (!col.filaInterior || (col.indicePar % pasoCol !== 0)) continue;
        const rot = col.rotY || 0;
        const nx = Math.cos(rot), nz = Math.sin(rot);
        const dirInX = -nx * col.lado, dirInZ = -nz * col.lado;
        const px = col.x + dirInX * (col.radio * 0.98);
        const pz = col.z + dirInZ * (col.radio * 0.98);
        const antC = construirModeloAntorcha({
          estilo: 'pared',
          colorLlama: '#ff8a24',
          tam: 1.12,
          brilloVisual: intAntorchas,
          incluirLuz: false,
          incluirChispas: false,
          fase: (idxAnt++) * 1.39,
          tiempoUniform: ctx && ctx.tiempoAgua ? ctx.tiempoAgua : null
        });
        antC.grupo.position.set(px, 2.55, pz);
        antC.grupo.rotation.y = Math.atan2(dirInX, dirInZ);
        g.add(antC.grupo);
        animadores.push(antC.animar);
        if (intAntorchas > 0.05) {
          puntosChispas.push({ x: px + dirInX * 0.42, y: 3.15, z: pz + dirInZ * 0.42, escala: 0.75 });
        }
        focosFuego.push({ x: px + dirInX * 0.60, y: 3.25, z: pz + dirInZ * 0.60, tipo: 'columna', camIdx: col.camIdx || 0, halfW: 9, prioridad: 2 });
      }
    }

    // C) Seleccionar hasta 12 llamas bien espaciadas y colocar los PointLights REALES sobre cada llama
    //    (con caída física clara para ver pools cálidos naciendo de cada antorcha/brasero y penumbra entre ellas)
    if (intAntorchas > 0.01 && focosFuego.length) {
      const maxLuces = esBraserosMoria ? 9 : 7;
      const seleccionados = [];
      // 1ª pasada: asegurar al menos 1 llama real por cámara (priorizando braseros y luego antorchas)
      const ordenados = focosFuego.slice().sort((a, b) => b.prioridad - a.prioridad);
      const camCubierta = new Set();
      for (let i = 0; i < ordenados.length && seleccionados.length < maxLuces; i++) {
        const f = ordenados[i];
        if (!camCubierta.has(f.camIdx)) {
          camCubierta.add(f.camIdx);
          seleccionados.push(f);
        }
      }
      // 2ª pasada: completar hasta maxLuces eligiendo las llamas más separadas espacialmente (greedy farthest-point)
      while (seleccionados.length < maxLuces && seleccionados.length < ordenados.length) {
        let mejor = null, mejorD2 = -1;
        for (let i = 0; i < ordenados.length; i++) {
          const cand = ordenados[i];
          if (seleccionados.includes(cand)) continue;
          let minD2 = Infinity;
          for (let j = 0; j < seleccionados.length; j++) {
            const s = seleccionados[j];
            const d2 = (cand.x - s.x) * (cand.x - s.x) + (cand.z - s.z) * (cand.z - s.z);
            if (d2 < minD2) minD2 = d2;
          }
          const score = minD2 * (0.75 + cand.prioridad * 0.22);
          if (score > mejorD2) { mejorD2 = score; mejor = cand; }
        }
        if (!mejor || mejorD2 < 16) break;
        seleccionados.push(mejor);
      }

      const factorDens = 0.82 + 0.22 * Math.min(1.5, densAntorchas);
      for (let i = 0; i < seleccionados.length; i++) {
        const f = seleccionados[i];
        const esBr = f.tipo === 'brasero';
        const radioLuz = clamp((esBr ? 24.5 : 20.0 + (f.halfW || 5) * 1.1) * alcAntorchas, 14.0, 44.0);
        const baseInt = (esBr ? 76.0 : 52.0) * intAntorchas * factorDens;
        const colFuego = esBr ? '#ff8224' : '#ff9438';
        const luz = new THREE.PointLight(colFuego, baseInt, radioLuz, 1.28);
        luz.position.set(f.x, f.y, f.z);
        g.add(luz);
        lucesFuegoAnim.push({ l: luz, fase: i * 1.93 + 0.4, base: baseInt, baseDist: radioLuz });
      }
    }

    // E) Sistema unificado de chispas ascendentes para todas las antorchas y braseros de la cueva (1 solo draw call)
    if (puntosChispas.length) {
      const chPorFuego = 4;
      const nCh = Math.min(140, puntosChispas.length * chPorFuego);
      const posCh = new Float32Array(nCh * 3);
      const semCh = [];
      for (let i = 0; i < nCh; i++) {
        const orig = puntosChispas[i % puntosChispas.length];
        semCh.push({
          x: orig.x, y: orig.y, z: orig.z,
          f0: rnd(),
          r: (0.05 + rnd() * 0.22) * orig.escala,
          ang: rnd() * 6.283,
          vel: 0.55 + rnd() * 0.65,
          hMax: (1.1 + rnd() * 1.4) * orig.escala,
          giro: (rnd() - 0.5) * 3.0
        });
      }
      const geoCh = new THREE.BufferGeometry();
      geoCh.setAttribute('position', new THREE.BufferAttribute(posCh, 3));
      const matCh = new THREE.PointsMaterial({
        map: texturaChispa(), color: '#ff9e38', size: 0.16,
        transparent: true, opacity: clamp(0.90 * Math.min(1.2, intAntorchas), 0.15, 0.95), depthWrite: false,
        blending: THREE.AdditiveBlending, sizeAttenuation: true
      });
      const ptsCh = new THREE.Points(geoCh, matCh);
      ptsCh.renderOrder = 6;
      ptsCh.frustumCulled = false;
      g.add(ptsCh);
      animadores.push((t) => {
        const a = geoCh.attributes.position.array;
        for (let i = 0; i < nCh; i++) {
          const s = semCh[i];
          const u = (t * s.vel + s.f0) % 1;
          const ang = s.ang + u * s.giro;
          const rad = s.r * (0.5 + u * 1.6);
          a[i * 3] = s.x + Math.cos(ang) * rad;
          a[i * 3 + 1] = s.y + u * s.hMax;
          a[i * 3 + 2] = s.z + Math.sin(ang) * rad;
        }
        geoCh.attributes.position.needsUpdate = true;
      });
    }

    if (lucesFuegoAnim.length) {
      animadores.push((t) => {
        for (const lu of lucesFuegoAnim) {
          lu.l.intensity = lu.base * escalaAntorchas * (0.85 + Math.sin(t * 8.6 + lu.fase) * 0.10 + Math.sin(t * 15.7 + lu.fase) * 0.05 + Math.cos(t * 23.1 + lu.fase) * 0.025);
        }
      });
    }
  } else if (iluminacion === 'cristales') {
    const matCristal = new THREE.MeshStandardMaterial({
      color: '#46e0f5', emissive: '#14b8d4', emissiveIntensity: clamp(1.5 * Math.max(0.15, intAntorchas), 0.1, 3.2),
      roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.90
    });
    let lucesRestantes = 8;

    camaras.forEach((cam, ci) => {
      const tx = Math.sin(cam.theta || 0), tz = -Math.cos(cam.theta || 0);
      const nx = -tz, nz = tx;
      const nGrupos = Math.max(1, Math.min(4, Math.round(2 * densAntorchas)));
      for (let j = 0; j < nGrupos; j++) {
        const lado = (ci + j) % 2 === 0 ? -1 : 1;
        const lat = lado * (cam.halfW * 0.84);
        const av = nGrupos === 1 ? 0 : (-0.28 + (j / (nGrupos - 1)) * 0.56) * cam.largo;
        const px = cam.cx + nx * lat + tx * av;
        const pz = cam.cz + nz * lat + tz * av;
        const y = 0.45 + rnd() * Math.min(1.8, cam.alto * 0.34);
        for (let k = 0; k < 3; k++) {
          const hC = 0.55 + rnd() * 0.95;
          const c = new THREE.Mesh(new THREE.OctahedronGeometry(hC * 0.24, 0), matCristal);
          c.scale.set(1, 2.4, 1);
          c.position.set(px - nx * lado * (0.1 + rnd() * 0.28), y + hC * 0.28, pz - nz * lado * (0.1 + rnd() * 0.28));
          c.rotation.set((rnd() - 0.5) * 0.6, rnd() * 6.28, lado * (0.3 + rnd() * 0.45));
          g.add(c);
        }
        if (lucesRestantes > 0 && intAntorchas > 0.01 && j < 2) {
          lucesRestantes--;
          const baseC = 24.0 * intAntorchas;
          const distC = clamp((13.0 + cam.halfW * 0.95) * alcAntorchas, 10, 28);
          const luz = new THREE.PointLight('#4ee4ff', baseC, distC, 1.55);
          luz.position.set(px - nx * lado * 0.55, y + 0.85, pz - nz * lado * 0.55);
          g.add(luz);
          lucesFuegoAnim.push({ l: luz, fase: ci * 2.4 + j * 1.3, base: baseC, baseDist: distC });
        }
      }
    });

    if (lucesFuegoAnim.length) {
      animadores.push((t) => {
        for (const lu of lucesFuegoAnim) lu.l.intensity = lu.base * escalaAntorchas * (0.88 + Math.sin(t * 2.2 + lu.fase) * 0.14);
      });
    }
  }

  // 5C) Luz ambiental interior de relleno graduable (0 = oscuridad subterránea real, solo puerta y antorchas)
  const lucesAmb = [];
  if (luzAmbCueva > 0.02) {
    const pasoCam = Math.max(1, Math.ceil(camaras.length / 2));
    for (let ci = 0; ci < camaras.length && lucesAmb.length < 2; ci += pasoCam) {
      const cam = camaras[ci];
      const baseAmb = (6.0 + cam.halfW * 0.35) * luzAmbCueva;
      const distAmb = Math.max(18, cam.halfW * 3.0, cam.largo * 1.3);
      const luzA = new THREE.PointLight('#94a2b4', baseAmb, distAmb, 1.35);
      luzA.position.set(cam.cx, Math.min(cam.alto * 0.62, 6.2), cam.cz);
      g.add(luzA);
      lucesAmb.push({ l: luzA, base: baseAmb });
    }
  }

  // Acoplamiento en vivo con la hora del día y la graduación global del mundo
  let ultimoEstadoDia = (ctx && ctx.estadoLuzDia) || { dia: 1, ocaso: 0, intensidadSol: 1, intensidadAmbiente: 1 };
  let escalaPuerta = 1.0;
  let escalaAmb = 1.0;

  const actualizarLuzDia = (estado) => {
    if (estado) ultimoEstadoDia = estado;
    const e = ultimoEstadoDia || { dia: 1, ocaso: 0, intensidadSol: 1, intensidadAmbiente: 1 };
    const dia = e.dia == null ? 1 : clamp(e.dia, 0, 1);
    const ocaso = e.ocaso == null ? 0 : clamp(e.ocaso, 0, 1);
    const mSol = e.intensidadSol == null ? 1 : clamp(e.intensidadSol, 0, 2.5);
    const mAmb = e.intensidadAmbiente == null ? 1 : clamp(e.intensidadAmbiente, 0, 2.5);
    const factorDia = 0.08 + 0.92 * dia;
    const factorSol = clamp(0.24 * mAmb + 0.76 * mSol, 0.06, 2.4);

    const colPuerta = new THREE.Color('#fff5e4')
      .lerp(new THREE.Color('#ffaa5c'), ocaso * 0.9)
      .lerp(new THREE.Color('#6a8fd0'), (1 - dia) * 0.88);
    const colReb = new THREE.Color('#d8eaff')
      .lerp(new THREE.Color('#ffb87a'), ocaso * 0.65)
      .lerp(new THREE.Color('#425b8c'), (1 - dia) * 0.85);

    for (let i = 0; i < lucesPuerta.length; i++) {
      const lp = lucesPuerta[i];
      lp.spot.color.copy(colPuerta);
      lp.spot.intensity = lp.baseSpot * escalaPuerta * factorDia * factorSol;
      lp.rebote.color.copy(colReb);
      lp.rebote.intensity = lp.baseReb * escalaPuerta * factorDia * clamp(0.45 * mSol + 0.55 * mAmb, 0.08, 2.2);
      if (lp.matHaz) {
        lp.matHaz.uniforms.uColor.value.copy(colPuerta);
        const opHaz = clamp(dia * (0.25 + 0.75 * Math.min(1.6, mSol)) * Math.min(1.8, luzPuerta * escalaPuerta) * 0.16, 0, 0.28);
        lp.matHaz.uniforms.uOpacidad.value = opHaz;
      }
    }
    const factorAmb = clamp(0.40 + 0.60 * mAmb, 0.15, 2.0) * (0.50 + 0.50 * dia);
    for (let i = 0; i < lucesAmb.length; i++) {
      lucesAmb[i].l.intensity = lucesAmb[i].base * escalaAmb * factorAmb;
    }
  };
  g.userData.actualizarLuzDia = actualizarLuzDia;
  g.userData.actualizarGraduacionLuz = (np) => {
    if (!np) return;
    if (np.luzPuerta != null && luzPuerta > 0.01) {
      escalaPuerta = clamp(Number(np.luzPuerta), 0, 2.5) / luzPuerta;
    }
    if (np.alcanceLuzPuerta != null && lucesPuerta.length) {
      const alc = clamp(Number(np.alcanceLuzPuerta) || 32, 6, 85);
      for (const lp of lucesPuerta) {
        lp.spot.distance = Math.max(14, alc * 1.15);
        if (lp.spot.shadow && lp.spot.shadow.camera) {
          lp.spot.shadow.camera.far = lp.spot.distance;
          lp.spot.shadow.camera.updateProjectionMatrix();
        }
        lp.rebote.distance = Math.max(12, alc * 0.65);
      }
    }
    if (np.luzAmbienteCueva != null && luzAmbCueva > 0.02) {
      escalaAmb = clamp(Number(np.luzAmbienteCueva), 0, 1.5) / luzAmbCueva;
    }
    if (np.intensidadAntorchas != null && intAntorchas > 0.01) {
      escalaAntorchas = clamp(Number(np.intensidadAntorchas), 0, 2.5) / intAntorchas;
      for (const lf of lucesFuegoAnim) lf.l.intensity = lf.base * escalaAntorchas;
    }
    if ((np.alcanceAntorchas != null) && alcAntorchas > 0.01) {
      const escAlc = clamp(Number(np.alcanceAntorchas), 0.4, 2.2) / alcAntorchas;
      for (const lf of lucesFuegoAnim) lf.l.distance = Math.max(8, lf.baseDist * escAlc);
    }
    actualizarLuzDia(ultimoEstadoDia);
  };
  actualizarLuzDia(ctx && ctx.estadoLuzDia ? ctx.estadoLuzDia : null);

  // 6) Gotas de agua cayendo desde el techo / estalactitas con anillos de salpicadura en el suelo
  if (p.gotas !== false && (p.intensidadGotas == null || p.intensidadGotas > 0.05)) {
    const sisGotas = crearSistemaGotasCueva(esp, perfilBoveda, p.intensidadGotas == null ? 0.55 : p.intensidadGotas, semilla, puentesCueva);
    if (sisGotas) {
      g.add(sisGotas.grupo);
      animadores.push(sisGotas.animar);
    }
  }

  // 7) Flora de cueva: helechos, musgo frondoso y hierbas húmedas en boca, paredes, columnas y grietas del suelo
  if (p.hierbas !== false) {
    const mallaHierbas = crearHierbasCueva(
      esp,
      columnasGeneradas,
      tunel,
      p.densidadHierbas == null ? 0.75 : p.densidadHierbas,
      semilla,
      ctx && ctx.tiempoAgua ? ctx.tiempoAgua : null,
      puentesCueva
    );
    if (mallaHierbas) g.add(mallaHierbas);
  }

  if (animadores.length) {
    g.userData.animar = (t, dt) => {
      for (let i = 0; i < animadores.length; i++) animadores[i](t, dt);
    };
    g.userData.animar(0, 0);
  }

  return g;
}

