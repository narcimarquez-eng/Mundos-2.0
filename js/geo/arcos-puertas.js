// Arcos naturales de roca y puertas monumentales interactivas (Durin, enanas, fortaleza y roble)
import * as THREE from 'three';
import { geoRocaForma, geoBoulderAcantilado, materialRoca } from '../rocas.js';
import { crearMaterialPolyHaven } from '../fotorrealismo.js';
import { Silleria, materialPiedraTallada } from './silleria.js';
import { Carpinteria, ROBLE } from './carpinteria.js';
import { E, clamp, prepararGeoDetalle, prepararGeoPuerta, _crearMaterialMetalForjado, crearRnd, crearRuido3, piedraDeBioma } from './comun.js';
import { construirModeloAntorcha } from './fuego.js';

// ---------------------------------------------------------------------------
// Curva compartida del Arco Natural de Roca (la usa también MundoSDK para caminar encima y por debajo)
// ---------------------------------------------------------------------------
export function perfilArcoRoca(vano, alto, espesor, lx) {
  const halfSpan = Math.max(2.5, vano * 0.48);
  const halfOuter = Math.max(halfSpan + 1.8, vano * 0.68);
  const ax = Math.abs(lx);
  if (ax > halfOuter) return null;
  const s = clamp(ax / halfOuter, 0, 1);
  const yTop = (alto + espesor) * Math.pow(Math.max(0, 1 - s * s), 0.72);
  const u = ax / halfSpan;
  const yBajo = u < 1 ? alto * Math.pow(Math.max(0, 1 - u * u), 0.78) : -3.5;
  return { yTop, yBajo, enVano: u < 0.94, s };
}


// ---------------------------------------------------------------------------
// 3. ARCO NATURAL DE ROCA (esculpido PBR, transitable por debajo y por encima)
// ---------------------------------------------------------------------------
function construirGeometriaArco(vano, alto, grosor, espesor, semilla) {
  const N = crearRuido3(semilla * 23 + 7);
  const segX = 34;
  const segR = 20;
  const halfOuter = Math.max(vano * 0.48 + 1.8, vano * 0.68);
  const pos = [], col = [], idx = [];

  for (let ix = 0; ix <= segX; ix++) {
    const fx = ix / segX;
    const lx = (fx * 2 - 1) * halfOuter;
    const pf = perfilArcoRoca(vano, alto, espesor, lx);
    const s = pf.s;
    const yTop = pf.yTop;
    const yBot = pf.yBajo;
    const yMid = (yTop + yBot) * 0.5;
    const halfH = Math.max(0.55, (yTop - yBot) * 0.5);
    // Pilares más anchos y robustos hacia las bases para aspecto geológico real
    const halfZ = (grosor * 0.5) * (0.94 + Math.pow(s, 1.55) * 0.65);

    for (let ir = 0; ir <= segR; ir++) {
      const ang = (ir / segR) * Math.PI * 2; // 0 = +Z, π/2 = arriba, π = -Z, 3π/2 = abajo
      const cz = Math.cos(ang), sy = Math.sin(ang);
      // Aplana ligeramente la cara superior para ofrecer una pasarela natural caminable
      const syFlat = sy > 0.35 ? Math.min(1, sy * 1.04) : sy;
      let y = yMid + syFlat * halfH;
      let z = cz * halfZ;

      // Relieve rocoso 3D (más marcado en costados y vientre inferior, muy suave en el lomo transitable)
      const esLomo = sy > 0.68 && Math.abs(cz) < 0.7;
      const amp = esLomo ? 0.12 : 0.42;
      const rN = N(lx * 0.22, y * 0.24, z * 0.26);
      const rN2 = N(lx * 0.55 + 12.3, y * 0.55, z * 0.55);
      z += Math.sign(cz || 1) * (rN * 0.72 + rN2 * 0.28) * amp * Math.min(1.6, grosor * 0.28);
      y += (rN * 0.68 + rN2 * 0.32) * amp * (esLomo ? 0.45 : 0.95);

      pos.push(lx, y, z);
      // Sombreado por vértice: vientre bajo el arco más oscuro (AO), cresta superior más iluminada
      const ao = clamp(0.52 + (sy * 0.5 + 0.5) * 0.48 + rN * 0.08, 0.38, 1.06);
      col.push(ao, ao * 0.98, ao * 0.95);
    }
  }

  const stride = segR + 1;
  for (let ix = 0; ix < segX; ix++) {
    for (let ir = 0; ir < segR; ir++) {
      const a = ix * stride + ir, b = a + 1, c = a + stride, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return prepararGeoDetalle(geo, 3.0, 1.0);
}

// Dovela individual biselada con labrado orgánico en piedra para arcos de mampostería
function crearGeometriaDovela(anchoArco, altoRadial, fondoZ, cuna, bisel, tono, semilla, yMundoRef) {
  const b = clamp(bisel, 0.04, Math.min(anchoArco, altoRadial, fondoZ) * 0.16);
  const wTop = Math.max(0.18, anchoArco * (1 + cuna) - b * 2);
  const wBot = Math.max(0.14, anchoArco * (1 - cuna) - b * 2);
  const h = Math.max(0.20, altoRadial - b * 2);
  const d = Math.max(0.20, fondoZ - b * 2);

  const shape = new THREE.Shape();
  shape.moveTo(-wBot * 0.5, -h * 0.5);
  shape.lineTo(wBot * 0.5, -h * 0.5);
  shape.lineTo(wTop * 0.5, h * 0.5);
  shape.lineTo(-wTop * 0.5, h * 0.5);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 1,
    steps: 2
  });
  geo.translate(0, 0, -d * 0.5);

  const pos = geo.attributes.position;
  const N = crearRuido3(semilla * 41 + 19);
  const amp = Math.min(0.14, Math.min(anchoArco, altoRadial) * 0.065);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n1 = N(x * 1.15 + semilla * 0.37, y * 1.15, z * 1.15);
    const n2 = N(x * 2.7 - 5.1, y * 2.7 + 3.2, z * 2.7);
    const disp = (n1 * 0.72 + n2 * 0.28) * amp;
    // Pequeñas muescas e irregularidades de piedra tallada a mano sin deshacer los biseles
    x += disp * 0.55;
    y += disp * 0.75;
    z += disp * 0.95;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();

  // UVs triplanares en metros + color por vértice con variación tonal de la dovela, AO en el intradós y musgo/suciedad cerca del suelo
  const n = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  const col = new Float32Array(pos.count * 3);
  const esc = 2.6;
  const sucBase = clamp(1.0 - (yMundoRef || 0) / 2.2, 0, 1);

  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    let u, v;
    if (ay >= ax && ay >= az) { u = px / esc; v = pz / esc; }
    else if (ax >= az) { u = pz / esc; v = py / esc; }
    else { u = px / esc; v = py / esc; }
    uv[i * 2] = u + semilla * 0.13;
    uv[i * 2 + 1] = v + semilla * 0.07;

    // Intradós (cara inferior local y < 0) ligeramente más sombreado por AO natural; aristas biseladas algo más claras
    const intrados = clamp(0.76 + (py / Math.max(0.25, altoRadial * 0.5) * 0.5 + 0.5) * 0.26, 0.66, 1.06);
    const grano = 0.94 + N(px * 1.9 + 2.1, py * 1.9, pz * 1.9 - 4.3) * 0.12;
    const oscBase = 1.0 - sucBase * 0.24;
    const r = clamp(tono[0] * intrados * grano * oscBase * (1.0 - sucBase * 0.08), 0.36, 1.15);
    const gCol = clamp(tono[1] * intrados * grano * oscBase * (1.0 - sucBase * 0.02), 0.36, 1.15);
    const bCol = clamp(tono[2] * intrados * grano * oscBase * (1.0 - sucBase * 0.14), 0.32, 1.12);
    col[i * 3] = r; col[i * 3 + 1] = gCol; col[i * 3 + 2] = bCol;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv), 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

export function crearArcoRocaReal(el, ctx) {
  const p = el.props || {};
  const vano = Math.max(6, p.vano || 16);
  const alto = Math.max(3, p.alto || 10);
  const grosor = Math.max(1.8, p.grosor || 4.5);
  const espesor = Math.max(1.0, p.espesor || 2.6);
  const semilla = p.semilla || 1;
  const piedra = piedraDeBioma(ctx.esc, p.piedra);
  const rnd = crearRnd(semilla * 53 + Math.round((el.x || 0) * 11 + (el.z || 0) * 17));

  const g = new THREE.Group();
  const matPiedra = p.polyHaven
    ? crearMaterialPolyHaven(p.polyHaven, { vertexColors: true, roughness: 0.88, normalScale: 1.65, fallbackCategoria: 'roca' })
    : materialRoca(piedra, 2.8);

  // 1) Curva del arco alineada con perfilArcoRoca (transitable por debajo y por encima sin romper colisionadores)
  const halfSpan = Math.max(2.5, vano * 0.48);
  const halfOuter = Math.max(halfSpan + 1.8, vano * 0.68);
  const rxCentro = (halfSpan + halfOuter) * 0.5;
  const ryCentro = alto + espesor * 0.46;

  // Muestreamos la línea central de la bóveda para distribuir las dovelas con longitud de arco uniforme
  const nMuestras = 120;
  const pts = [];
  const distAcum = [0];
  const angIni = -0.09, angFin = Math.PI + 0.09; // se hunde ligeramente bajo y = 0 para asentar en el terreno
  for (let i = 0; i <= nMuestras; i++) {
    const a = angIni + (i / nMuestras) * (angFin - angIni);
    const sa = Math.sin(a);
    const x = -Math.cos(a) * rxCentro;
    const y = sa >= 0 ? Math.pow(sa, 0.74) * ryCentro : sa * (ryCentro * 0.52);
    pts.push({ x, y, a });
    if (i > 0) {
      distAcum.push(distAcum[i - 1] + Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y));
    }
  }
  const longTotal = distAcum[distAcum.length - 1];
  const muestrear = s => {
    const t = clamp(s, 0, longTotal);
    let lo = 0, hi = distAcum.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (distAcum[mid] <= t) lo = mid; else hi = mid;
    }
    const seg = Math.max(1e-5, distAcum[hi] - distAcum[lo]);
    const f = (t - distAcum[lo]) / seg;
    return {
      x: pts[lo].x + (pts[hi].x - pts[lo].x) * f,
      y: pts[lo].y + (pts[hi].y - pts[lo].y) * f
    };
  };

  // 19 o 21 dovelas individuales (rango 18–22, impar para dovela clave centrada en la corona)
  const nDovelas = vano < 12 ? 19 : 21;
  const idxClave = Math.floor(nDovelas / 2);
  const anchoPaso = longTotal / nDovelas;
  const cunaBase = clamp((espesor * 0.5) / Math.max(3.5, Math.min(rxCentro, ryCentro)) * 0.62, 0.05, 0.14);

  for (let i = 0; i < nDovelas; i++) {
    const sC = (i + 0.5) * anchoPaso;
    const pC = muestrear(sC);
    const pA = muestrear(sC - anchoPaso * 0.35);
    const pB = muestrear(sC + anchoPaso * 0.35);
    const tx = pB.x - pA.x, ty = pB.y - pA.y;
    const lT = Math.hypot(tx, ty) || 1;
    const angTang = Math.atan2(ty / lT, tx / lT);
    const nxOut = -ty / lT, nyOut = tx / lT;

    const esClave = i === idxClave;
    const uPie = clamp(Math.abs(pC.x) / rxCentro, 0, 1);

    // Variación orgánica individual por dovela (escala, rotación, tono y leve desplazamiento)
    const escW = (esClave ? 1.04 : 0.94) * (0.96 + rnd() * 0.08);
    const escH = (esClave ? 1.14 : (1.0 + Math.pow(uPie, 1.45) * 0.22)) * (0.94 + rnd() * 0.12);
    const escZ = (0.96 + Math.pow(uPie, 1.5) * 0.32) * (0.93 + rnd() * 0.14);

    const wDov = anchoPaso * escW;
    const hDov = espesor * escH;
    const dDov = grosor * escZ;
    const bisel = clamp(Math.min(wDov, hDov) * 0.11, 0.06, 0.22);

    // Tono mineral individual por dovela (piedra cálida, grisácea o ligeramente envejecida)
    const lum = (esClave ? 1.03 : 0.95) + (rnd() - 0.5) * 0.20;
    const cal = (rnd() - 0.5) * 0.09;
    const tono = [
      clamp(lum + cal, 0.72, 1.12),
      clamp(lum + cal * 0.35, 0.72, 1.10),
      clamp(lum - cal * 0.55, 0.68, 1.08)
    ];

    const geoDov = crearGeometriaDovela(
      wDov, hDov, dDov,
      esClave ? cunaBase * 1.25 : cunaBase,
      bisel, tono, semilla * 97 + i * 17 + 3,
      Math.max(0, pC.y)
    );
    const dov = new THREE.Mesh(geoDov, matPiedra);
    const offRad = (esClave ? hDov * 0.06 : 0) + (rnd() - 0.5) * hDov * 0.06;
    const offZ = (rnd() - 0.5) * dDov * 0.07;
    dov.position.set(pC.x + nxOut * offRad, pC.y + nyOut * offRad, offZ);
    dov.rotation.set(
      (rnd() - 0.5) * 0.07,
      (rnd() - 0.5) * 0.065,
      angTang + (rnd() - 0.5) * 0.045
    );
    dov.castShadow = true;
    dov.receiveShadow = true;
    g.add(dov);
  }

  // 2) 4 rocas grandes orgánicas incrustadas en cada base del arco para anclarlo visualmente al terreno
  const geoBoulder = geoBoulderAcantilado();
  const xBase = rxCentro;
  const dispBase = [
    { dx: 0.42, dz: 0.52, sc: 1.18, sy: 0.78, y: -0.22 },   // piedra grande frontal-exterior
    { dx: -0.34, dz: 0.46, sc: 0.96, sy: 0.72, y: -0.28 },  // piedra frontal junto al paso (sin invadir el centro)
    { dx: 0.48, dz: -0.44, sc: 1.14, sy: 0.84, y: -0.20 },  // piedra trasera-exterior robusta
    { dx: -0.18, dz: -0.52, sc: 0.92, sy: 0.70, y: -0.26 }  // contrafuerte trasero
  ];
  for (const lado of [-1, 1]) {
    for (let k = 0; k < dispBase.length; k++) {
      const cfg = dispBase[k];
      const scBase = Math.max(1.25, grosor * 0.44) * cfg.sc * (0.86 + rnd() * 0.28);
      const geoR = k % 2 === 0 ? geoBoulder : geoRocaForma(k === 1 ? 'bloque' : 'canto', (k + semilla) % 3);
      const r = new THREE.Mesh(geoR, matPiedra);
      r.position.set(
        lado * (xBase + cfg.dx * grosor * 0.55) + (rnd() - 0.5) * 0.35,
        cfg.y + rnd() * 0.45,
        cfg.dz * grosor * 0.68 + (rnd() - 0.5) * 0.35
      );
      r.scale.set(
        scBase * (0.98 + rnd() * 0.28),
        scBase * cfg.sy * (0.85 + rnd() * 0.26),
        scBase * (0.90 + rnd() * 0.26)
      );
      r.rotation.set((rnd() - 0.5) * 0.35, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.32);
      r.castShadow = true;
      r.receiveShadow = true;
      g.add(r);
    }
  }

  return g;
}

// ===========================================================================
// 4. PUERTAS Y PORTONES MONUMENTALES INTERACTIVOS (PBR Poly Haven 2K + Relieve 3D)
//    (Puertas de Durin en piedra tallada + ithildin grabado, Portón Enano, Verja de Fortaleza, Portón de Roble)
// ===========================================================================
const _CACHE_TEX_PUERTA = {};


// Capa fina de grabado en ithildin (plata azulada) desgastado por el grano de la roca para superponer sobre piedra Poly Haven real
function _texturaRunasDurinInlay() {
  if (_CACHE_TEX_PUERTA.durinInlay) return _CACHE_TEX_PUERTA.durinInlay;
  if (typeof document === 'undefined') return null;

  const W = 768, H = 1152;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  ctx.save();
  ctx.strokeStyle = 'rgba(205, 240, 255, 0.95)';
  ctx.fillStyle = 'rgba(218, 246, 255, 0.95)';
  ctx.shadowColor = 'rgba(72, 185, 255, 0.85)';
  ctx.shadowBlur = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const cx = W * 0.5;
  // 1) Fino doble arco ojival tallado en piedra (trazo delicado, nada grueso ni caricaturesco)
  const trazarArco = (pad, yBase, lw) => {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(pad, yBase);
    ctx.lineTo(pad, H * 0.36);
    ctx.quadraticCurveTo(pad, H * 0.085, cx, pad * 0.88);
    ctx.quadraticCurveTo(W - pad, H * 0.085, W - pad, H * 0.36);
    ctx.lineTo(W - pad, yBase);
    ctx.stroke();
  };
  trazarArco(44, H - 52, 3.0);
  trazarArco(78, H - 70, 1.8);

  // 2) Caligrafía rúnica fina grabada en la banda interior del arco
  ctx.lineWidth = 1.9;
  const nRunas = 30;
  for (let i = 0; i <= nRunas; i++) {
    const t = i / nRunas;
    const ang = Math.PI + t * Math.PI;
    const rx = cx + Math.cos(ang) * (W * 0.405);
    const ry = H * 0.345 + Math.sin(ang) * (H * 0.272);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(ang + Math.PI * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(0, 10);
    if (i % 4 === 0) { ctx.moveTo(0, -7); ctx.lineTo(6, -2); ctx.moveTo(0, 3); ctx.lineTo(-6, 8); }
    else if (i % 4 === 1) { ctx.moveTo(-5, -6); ctx.lineTo(5, 4); ctx.moveTo(5, -6); ctx.lineTo(0, 0); }
    else if (i % 4 === 2) { ctx.moveTo(-5, -2); ctx.lineTo(0, -9); ctx.lineTo(5, -2); ctx.moveTo(0, 1); ctx.lineTo(5, 8); }
    else { ctx.moveTo(-4, -8); ctx.lineTo(4, -3); ctx.lineTo(-4, 4); ctx.lineTo(4, 9); }
    ctx.stroke();
    ctx.restore();
  }

  // 3) Pilares gemelos de los árboles de plata (líneas estilizadas grabadas a cincel)
  for (const lado of [-1, 1]) {
    const tx = cx + lado * (W * 0.245);
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(tx, H - 92);
    ctx.bezierCurveTo(tx + lado * 12, H * 0.72, tx - lado * 10, H * 0.55, tx - lado * 4, H * 0.40);
    ctx.stroke();

    ctx.lineWidth = 1.6;
    for (let r = -1; r <= 1; r += 2) {
      ctx.beginPath();
      ctx.moveTo(tx, H - 106);
      ctx.quadraticCurveTo(tx + r * 28, H - 84, tx + r * 58, H - 68);
      ctx.stroke();
    }
    for (let b = 0; b < 6; b++) {
      const by = H * (0.41 + b * 0.048);
      const dirB = (b % 2 === 0 ? 1 : -1) * lado;
      const lenB = 58 + (5 - b) * 9;
      ctx.beginPath();
      ctx.moveTo(tx, by);
      ctx.bezierCurveTo(tx + dirB * lenB * 0.42, by - 34, tx + dirB * lenB * 0.78, by - 28, tx + dirB * lenB, by - 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(tx + dirB * lenB * 0.74, by - 22, 2.4, 0, Math.PI * 2);
      ctx.arc(tx + dirB * lenB, by - 10, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4) Estrella de ocho puntas, siete estrellas, corona y yunque
  const cyStar = H * 0.56;
  ctx.lineWidth = 2.2;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const rad = k % 2 === 0 ? 74 : 40;
    ctx.beginPath();
    ctx.moveTo(cx, cyStar);
    ctx.lineTo(cx + Math.cos(a) * rad, cyStar + Math.sin(a) * rad);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(cx, cyStar, 16, 0, Math.PI * 2); ctx.stroke();

  for (let s = 0; s < 7; s++) {
    const u = (s / 6 - 0.5) * 1.45;
    const sx = cx + Math.sin(u) * 136;
    const sy = H * 0.365 - Math.cos(u) * 62;
    ctx.beginPath(); ctx.arc(sx, sy, s === 3 ? 5.2 : 3.4, 0, Math.PI * 2); ctx.fill();
  }

  const yCor = H * 0.435;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(cx - 58, yCor + 20);
  ctx.lineTo(cx - 44, yCor - 16);
  ctx.lineTo(cx - 18, yCor + 5);
  ctx.lineTo(cx, yCor - 24);
  ctx.lineTo(cx + 18, yCor + 5);
  ctx.lineTo(cx + 44, yCor - 16);
  ctx.lineTo(cx + 58, yCor + 20);
  ctx.closePath();
  ctx.stroke();

  const yYun = H * 0.735;
  ctx.beginPath();
  ctx.moveTo(cx - 56, yYun); ctx.lineTo(cx + 56, yYun);
  ctx.lineTo(cx + 34, yYun + 26); ctx.lineTo(cx + 46, yYun + 56);
  ctx.lineTo(cx - 46, yYun + 56); ctx.lineTo(cx - 34, yYun + 26);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Erosión mineral orgánica: perfora sutilmente los trazos para que parezcan incrustados en roca rugosa y antigua
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const rnd = crearRnd(9187);
  for (let i = 0; i < 2400; i++) {
    const gx = rnd() * W, gy = rnd() * H;
    const a = 0.14 + rnd() * 0.42;
    ctx.fillStyle = `rgba(0,0,0,${a.toFixed(2)})`;
    ctx.fillRect(gx, gy, 1.5 + rnd() * 5.5, 1.2 + rnd() * 3.8);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return (_CACHE_TEX_PUERTA.durinInlay = tex);
}

export function crearPuertaMonumentalReal(el, ctx) {
  const p = el.props || {};
  const estilo = p.estilo || 'durin';
  const ancho = clamp(p.ancho || 6.5, 2.4, 24);
  const alto = clamp(p.alto || 7.8, 2.6, 26);
  const grosor = clamp(p.grosor || 2.2, 0.8, 8.0);
  const modoApertura = p.modoApertura || 'manual';
  const velocidad = clamp(p.velocidad || 0.9, 0.25, 2.8);
  const runasBrillo = p.runasBrillo == null ? 1.35 : clamp(p.runasBrillo, 0, 2.8);
  const conAntorchas = p.antorchas !== false;
  const semilla = p.semilla || 1;
  const rnd = crearRnd(semilla * 97 + 13);
  const esVerja = estilo === 'fortaleza';

  const g = new THREE.Group();
  g.name = 'PuertaMonumental_' + estilo;

  // Materiales 100% PBR Poly Haven 2K (piedra/roca/madera) + metal forjado a martillo sin patrones de ladrillo
  const defMarcoPH = estilo === 'enana'
    ? 'medieval_blocks_05'
    : (estilo === 'fortaleza' ? 'rustic_stone_wall_02' : 'stone_wall');
  const idMarcoPH = p.marcoPolyHaven || defMarcoPH;
  const idPiedraOscPH = 'rock_08';

  const matSillar = materialPiedraTallada(idMarcoPH);
  const matNucleo = materialRoca('gris', 1.6, new THREE.Color('#857a69'), 0.4); // relleno, tras los sillares
  const matPiedraOscura = crearMaterialPolyHaven(idPiedraOscPH, {
    vertexColors: true,
    color: estilo === 'durin' ? '#a9afb8' : (estilo === 'enana' ? '#c4bdb0' : '#b8b0a2'),
    roughness: 0.93, normalScale: 1.5, aoMapIntensity: 0.90, fallbackCategoria: 'roca'
  });
  const matHierro = _crearMaterialMetalForjado('hierro');
  const matBronce = _crearMaterialMetalForjado(estilo === 'durin' ? 'mithril' : 'bronce');

  const halfW = ancho * 0.5;
  const anchoPilar = clamp(ancho * 0.23, 0.92, 2.9);
  const altoArco = estilo === 'durin' ? alto * 0.34 : (estilo === 'enana' ? alto * 0.22 : alto * 0.28);
  const yImposta = Math.max(alto * 0.58, alto - altoArco);
  const altoDintel = clamp(ancho * 0.25, 1.3, 3.4);
  const wTotal = ancho + anchoPilar * 2;
  const hTotal = alto + altoDintel;
  const escTex = clamp(ancho * 0.42, 2.0, 3.6);

  const evalArcoY = (u) => {
    if (estilo === 'durin') {
      const d = Math.abs(u - 0.5) * 2;
      return yImposta + altoArco * Math.pow(Math.max(0, 1 - d * d * 0.92), 0.62);
    }
    if (estilo === 'enana') {
      const d = Math.abs(u - 0.5) * 2;
      return d < 0.48 ? alto : yImposta + altoArco * (1 - (d - 0.48) / 0.52);
    }
    return yImposta + altoArco * Math.pow(Math.sin(u * Math.PI), 0.72);
  };

  const S = new Silleria(rnd);
  const halfExt = wTotal * 0.5;
  // Perfil de arriba: a dos aguas (Durin), en tronco de pirámide (enana) o plano
  const techo = x => {
    const f = Math.min(1, Math.abs(x) / halfExt);
    if (estilo === 'durin') return hTotal + altoDintel * 0.56 - f * altoDintel * 1.04;
    if (estilo === 'enana') return hTotal + 0.35 - Math.max(0, f - 0.64) / 0.36 * (altoDintel * 0.28 + 0.35);
    return hTotal;
  };

  // 1) Umbral enterrado y losas de paso
  const umbral = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(wTotal + 0.9, 0.9, grosor + 1.15), 2, 0.5), matNucleo);
  umbral.position.y = -0.46;
  umbral.receiveShadow = true;
  g.add(umbral);
  const nLosa = Math.max(3, Math.round((wTotal + 1) / 1.25)), wLosa = (wTotal + 1) / nLosa;
  for (let i = 0; i < nLosa; i++) for (const l of [-1, 1]) S.sillar(wLosa, 0.3, (grosor + 1.3) / 2, (i + 0.5 - nLosa / 2) * wLosa, -0.05 + rnd() * 0.02, l * (grosor + 1.3) / 4);

  // 2) Jambas de sillares sobre un zócalo, con imposta moldurada, y contrafuertes en talud
  for (const lado of [-1, 1]) {
    const px = lado * (halfW + anchoPilar * 0.5);
    S.muro({ x: px, ancho: anchoPilar * 1.2, fondo: grosor * 1.22, y0: -0.5, cima: () => 0.95, mella: 0, tono: 0.92 });
    S.muro({ x: px, ancho: anchoPilar, fondo: grosor, y0: 0.95, cima: () => yImposta, mella: 0 });
    S.poner('cornisa', anchoPilar * 1.24, 0.5, grosor * 1.24, px, yImposta + 0.05, 0);
    const nucleo = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(anchoPilar * 0.88, yImposta, grosor * 0.88), 2, 0.4), matNucleo);
    nucleo.position.set(px, yImposta * 0.5, 0);
    nucleo.castShadow = true;
    g.add(nucleo);

    const wC = anchoPilar * 0.5, cx = lado * (halfExt + wC * 0.5), hC = yImposta * 0.72;
    S.muro({ x: cx, ancho: wC, fondo: grosor * 0.82, y0: -0.6, cima: u => hC * (0.86 - lado * u / wC * 0.5), mella: 0, tono: 0.94 });

    if (estilo === 'durin' || estilo === 'enana') { // columnas acanaladas en las dos caras
      const rCol = Math.min(anchoPilar * 0.17, 0.42);
      for (const z of [-1, 1]) S.columna(rCol, yImposta - 1.0 - rCol * 0.4, px - lado * anchoPilar * 0.2, 0.32, z * (grosor * 0.5 + rCol * 0.8), true);
    }
    for (let k = 0; k < 3; k++) { // piedras caídas al pie
      const t = 0.35 + rnd() * 0.5;
      S.sillar(t * 1.3, t * 0.7, t, lado * (halfExt + wC + rnd() * 0.7), t * 0.12, (k - 1) * grosor * 0.4, (rnd() - 0.5) * 0.4, rnd() * 6.28, (rnd() - 0.5) * 0.4, 0.92);
    }
  }

  // 3) Arco de dovelas y muro de encima. El relleno lleva el hueco exacto del arco
  const formaMarco = new THREE.Shape();
  const dentro = 0.1;
  formaMarco.moveTo(halfW, yImposta);
  formaMarco.lineTo(halfExt - dentro, yImposta);
  for (const f of [1, 0.64, 0, -0.64, -1]) formaMarco.lineTo(f * (halfExt - dentro), techo(f * halfExt) - 0.16);
  formaMarco.lineTo(-halfExt + dentro, yImposta);
  const segArc = 28, curva = [[-halfW, yImposta]];
  for (let i = 0; i <= segArc; i++) {
    const u = i / segArc, q = [-halfW + u * ancho, evalArcoY(u)];
    if (q[1] > curva[curva.length - 1][1] + 0.01 || i) curva.push(q);
  }
  curva.push([halfW, yImposta]);
  for (const [x, y] of curva.slice(0, -1)) formaMarco.lineTo(x, y);
  formaMarco.closePath();
  const geoArcoSup = new THREE.ExtrudeGeometry(formaMarco, { depth: grosor * 0.88, bevelEnabled: false });
  geoArcoSup.translate(0, 0, -grosor * 0.44);
  const mallaArcoSup = new THREE.Mesh(prepararGeoDetalle(geoArcoSup, 2, 0.4), matNucleo);
  mallaArcoSup.castShadow = mallaArcoSup.receiveShadow = true;
  g.add(mallaArcoSup);

  // Dovelas: reparto por igual a lo largo de la curva, con la clave en el centro
  const largos = [0];
  for (let i = 1; i < curva.length; i++) largos.push(largos[i - 1] + Math.hypot(curva[i][0] - curva[i - 1][0], curva[i][1] - curva[i - 1][1]));
  const total = largos[largos.length - 1];
  const enCurva = d => {
    let i = 1;
    while (i < curva.length - 1 && largos[i] < d) i++;
    const f = clamp((d - largos[i - 1]) / Math.max(1e-6, largos[i] - largos[i - 1]), 0, 1);
    return [curva[i - 1][0] + (curva[i][0] - curva[i - 1][0]) * f, curva[i - 1][1] + (curva[i][1] - curva[i - 1][1]) * f];
  };
  const altoD = clamp(altoDintel * 0.42, 0.5, 1.05), nDov = clamp(Math.round(total / 0.55), 11, 31) | 1, trasdos = [];
  for (let i = 0; i < nDov; i++) {
    const [x0, y0] = enCurva(total * i / nDov), [x1, y1] = enCurva(total * (i + 1) / nDov), [xm, ym] = enCurva(total * (i + 0.5) / nDov);
    const largo = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / largo, ny = (x1 - x0) / largo, clave = i === (nDov - 1) / 2;
    const h = altoD * (clave ? 1.35 : 1), r = h * 0.5 - 0.05;
    S.poner('dovela', h, largo * (clave ? 1.25 : 1.12), grosor * (clave ? 1.16 : 1.08), xm + nx * r, ym + ny * r, 0, 0, 0, Math.atan2(ny, nx), clave ? 1.06 : 1);
    for (const [x, y] of [[x0, y0], [xm, ym], [x1, y1]]) trasdos.push([x + nx * altoD * 0.8, y + ny * altoD * 0.8]);
  }
  // Hiladas a los lados y por encima del arco
  const yAlto = techo(0), nH = Math.max(1, Math.round((yAlto - yImposta - 0.28) / 0.56)), hH = (yAlto - yImposta - 0.28) / nH;
  for (let f = 0; f < nH; f++) {
    const y = yImposta + 0.28 + (f + 0.5) * hH;
    let libre = 0, hasta = halfExt;
    for (const [x, yt] of trasdos) if (yt > y - hH * 0.25) libre = Math.max(libre, Math.abs(x));
    while (hasta > 0 && techo(hasta) < y + hH * 0.4) hasta -= 0.05;
    const tramo = (a, b) => {
      const n = Math.max(1, Math.round((b - a) / 1.0)), corte = [a];
      for (let k = 1; k < n; k++) corte.push(a + (b - a) * (k + (f % 2 ? 0.3 : -0.12) + (rnd() - 0.5) * 0.2) / n);
      corte.push(b);
      for (let k = 0; k < n; k++) S.sillar((corte[k + 1] - corte[k]) * 1.01, hH * 1.015, grosor * (0.98 + rnd() * 0.04), (corte[k] + corte[k + 1]) / 2, y, 0);
    };
    if (libre < 0.05) { if (hasta > 0.3) tramo(-hasta, hasta); }
    else if (hasta - libre > 0.25) { tramo(-hasta, -libre); tramo(libre, hasta); }
  }
  // Remate: albardilla que sigue el perfil; en la fortaleza, canecillos y almenas
  const quiebros = estilo === 'durin' ? [-1, 0, 1] : (estilo === 'enana' ? [-1, -0.64, 0.64, 1] : [-1, 1]);
  for (let i = 0; i + 1 < quiebros.length; i++) {
    const xa = quiebros[i] * halfExt * 1.02, xb = quiebros[i + 1] * halfExt * 1.02, ya = techo(xa), yb = techo(xb);
    const L = Math.hypot(xb - xa, yb - ya), n = Math.max(1, Math.round(L / 1.5)), giro = Math.atan2(yb - ya, xb - xa);
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n;
      S.poner('cornisa', L / n * 1.04, 0.42, grosor * 1.26, xa + (xb - xa) * f, ya + (yb - ya) * f + 0.02, 0, 0, 0, giro);
    }
  }
  if (estilo === 'fortaleza') {
    const nCan = Math.max(5, Math.round(wTotal / 1.15));
    for (let i = 0; i < nCan; i++) for (const z of [-1, 1]) S.sillar(0.32, 0.42, 0.4, (i + 0.5 - nCan / 2) * wTotal / nCan, hTotal - 0.38, z * grosor * 0.54, 0, 0, 0, 0.95);
    const nAlm = Math.max(4, Math.round(wTotal / 1.55)), pasoA = wTotal / nAlm;
    for (let i = 0; i < nAlm; i++) {
      const x = (i + 0.5 - nAlm / 2) * pasoA;
      S.sillar(pasoA * 0.58, 0.52, grosor * 0.44, x, hTotal + 0.46, grosor * 0.34);
      S.sillar(pasoA * 0.56, 0.46, grosor * 0.43, x, hTotal + 0.94, grosor * 0.34);
    }
  }
  g.add(S.grupo(matSillar));

  // 4) HOJAS BATIENTES PBR CON RELIEVE 3D (Durin / Enana / Madera) o VERJA LEVADIZA FORJADA (Fortaleza)
  let pivotIzq = null, pivotDer = null, grupoReja = null;
  let matRunasOverlay = null, luzRunas = null;
  const alturaLibreHoja = alto - 0.04;
  const yAperturaMax = Math.max(2.2, alto * 0.84);

  if (esVerja) {
    // Verja levadiza de hierro forjado PBR con placas remachadas y cadenas de eslabones reales
    grupoReja = new THREE.Group();
    grupoReja.userData.movil = true; // sube y baja (js/unir-piezas.js)
    const nBarV = Math.max(5, Math.round(ancho / 0.52));
    const rBar = clamp(ancho * 0.012, 0.048, 0.095);
    const geoBarV = prepararGeoPuerta(new THREE.CylinderGeometry(rBar, rBar, alturaLibreHoja, 8), 1.2, 0.92, alturaLibreHoja * 0.5, alto, semilla + 80);
    const geoPunta = prepararGeoPuerta(new THREE.ConeGeometry(rBar * 1.48, 0.38, 6), 1.0, 0.86, 0.2, alto, semilla + 81);
    const xsBar = [];
    for (let i = 0; i < nBarV; i++) {
      const bx = -halfW + 0.24 + (i / Math.max(1, nBarV - 1)) * (ancho - 0.48);
      xsBar.push(bx);
      const bar = new THREE.Mesh(geoBarV, matHierro);
      bar.position.set(bx, alturaLibreHoja * 0.5 + 0.18, 0);
      bar.castShadow = true; bar.receiveShadow = true;
      grupoReja.add(bar);

      const pua = new THREE.Mesh(geoPunta, matHierro);
      pua.rotation.x = Math.PI;
      pua.position.set(bx, 0.16, 0);
      pua.castShadow = true;
      grupoReja.add(pua);
    }
    const nBarH = Math.max(3, Math.round(alturaLibreHoja / 1.42));
    const geoBarH = prepararGeoPuerta(new THREE.BoxGeometry(ancho + 0.14, rBar * 2.6, rBar * 3.0), 1.4, 0.90, alto * 0.5, alto, semilla + 82);
    const geoPlaca = prepararGeoPuerta(new THREE.BoxGeometry(rBar * 3.8, rBar * 3.8, rBar * 3.5), 0.8, 0.96, alto * 0.5, alto, semilla + 83);
    for (let j = 0; j < nBarH; j++) {
      const by = 0.58 + (j / Math.max(1, nBarH - 1)) * (alturaLibreHoja - 0.95);
      const trav = new THREE.Mesh(geoBarH, matHierro);
      trav.position.set(0, by, 0);
      trav.castShadow = true; trav.receiveShadow = true;
      grupoReja.add(trav);

      // Placas de unión forjadas con remaches en cada cruce de barras
      for (let i = 0; i < xsBar.length; i += 2) {
        const pl = new THREE.Mesh(geoPlaca, matBronce);
        pl.position.set(xsBar[i], by, 0);
        grupoReja.add(pl);
      }
    }
    // Dos cadenas de eslabones 3D reales de hierro forjado
    const geoEslabon = prepararGeoPuerta(new THREE.TorusGeometry(0.10, 0.028, 6, 12), 0.6, 0.92, alto, alto, semilla + 84);
    for (const lado of [-1, 1]) {
      const cxCad = lado * halfW * 0.58;
      const nEsl = Math.max(5, Math.round((alto * 0.42) / 0.15));
      for (let k = 0; k < nEsl; k++) {
        const esl = new THREE.Mesh(geoEslabon, matHierro);
        esl.position.set(cxCad, alturaLibreHoja + k * 0.15, 0);
        esl.rotation.y = (k % 2) * (Math.PI * 0.5);
        grupoReja.add(esl);
      }
    }
    g.add(grupoReja);
  } else {
    // Dos hojas monumentales de piedra PBR o roble envejecido PBR con relieves 3D y herrajes forjados
    const wHoja = halfW - 0.025;
    const espHoja = clamp(grosor * 0.19, 0.26, 0.64);

    const defHojaPH = estilo === 'durin'
      ? 'rock_boulder_dry'
      : (estilo === 'enana' ? 'rock_boulder_dry' : 'dark_wood');
    const idHojaPH = p.hojaPolyHaven || defHojaPH;
    const conTablas = estilo === 'madera';

    const matHoja = crearMaterialPolyHaven(idHojaPH, {
      vertexColors: true,
      color: estilo === 'durin' ? '#8f97a3' : (estilo === 'enana' ? '#a39c90' : ROBLE),
      roughness: 1,
      metalness: 0,
      normalScale: estilo === 'madera' ? 1.75 : 1.65,
      aoMapIntensity: 0.88,
      fallbackCategoria: estilo === 'madera' ? 'madera' : 'roca'
    });

    if (estilo === 'durin') {
      const txInlay = _texturaRunasDurinInlay();
      matRunasOverlay = new THREE.MeshBasicMaterial({
        map: txInlay,
        color: new THREE.Color('#9ce2ff'),
        transparent: true,
        opacity: clamp(runasBrillo * 0.55, 0, 0.95),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      luzRunas = new THREE.PointLight('#74d4ff', runasBrillo * 1.9, Math.max(10, ancho * 1.75), 1.65);
      luzRunas.position.set(0, alto * 0.52, grosor * 0.62);
      g.add(luzRunas);
    }

    const geoRemache = prepararGeoPuerta(new THREE.SphereGeometry(clamp(ancho * 0.012, 0.04, 0.09), 7, 6), 0.6, 0.95, 1.0, alto, semilla + 91);

    const construirHoja = (lado) => {
      const piv = new THREE.Group();
      piv.position.set(lado * halfW, 0.04, 0);

      // Perfil de media hoja recortado siguiendo la curva exacta del arco
      const sh = new THREE.Shape();
      const xBis = 0;
      const xCen = -lado * wHoja;
      sh.moveTo(xBis, 0);
      sh.lineTo(xCen, 0);
      sh.lineTo(xCen, alto - 0.06);
      const pasosH = 10;
      for (let i = 1; i <= pasosH; i++) {
        const f = i / pasosH;
        const uGlob = lado < 0 ? (0.5 - f * 0.5) : (0.5 + f * 0.5);
        const lx = xCen + (xBis - xCen) * f;
        sh.lineTo(lx, Math.max(yImposta - 0.05, evalArcoY(uGlob) - 0.05));
      }
      sh.closePath();

      const geoH = new THREE.ExtrudeGeometry(sh, {
        depth: espHoja,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 2
      });
      geoH.translate(0, 0, -espHoja * 0.5);
      // UVs métricos reales para que el grano PBR de piedra/madera de Poly Haven no se estire nunca
      prepararGeoPuerta(geoH, estilo === 'madera' ? clamp(ancho * 0.34, 1.6, 2.8) : escTex * 0.85, 0.92, 0.04, alto, semilla + (lado < 0 ? 101 : 102));

      // Espesor real de la hoja incluyendo el bisel frontal y trasero (0.05 × 2 = 0.10) para evitar cualquier z-fighting
      const espTotalHoja = espHoja + 0.10;
      const halfEsp = espTotalHoja * 0.5;

      const mallaH = new THREE.Mesh(geoH, matHoja);
      mallaH.castShadow = true;
      mallaH.receiveShadow = true;
      piv.add(mallaH);

      // 4A) En Puertas de Durin: capa fina de runas de ithildin grabadas directamente sobre el relieve real de la roca
      if (estilo === 'durin' && matRunasOverlay) {
        const geoRuna = new THREE.ShapeGeometry(sh, 10);
        const posR = geoRuna.attributes.position;
        const uvR = geoRuna.attributes.uv;
        for (let i = 0; i < posR.count; i++) {
          const vx = posR.getX(i);
          const vy = posR.getY(i);
          const fracAncho = clamp(Math.abs(vx) / Math.max(0.1, wHoja), 0, 1);
          const uTex = lado < 0 ? (fracAncho * 0.5) : (1.0 - fracAncho * 0.5);
          const vTex = clamp(vy / Math.max(0.1, alto), 0, 1);
          uvR.setXY(i, uTex, vTex);
        }
        uvR.needsUpdate = true;

        const rFrente = new THREE.Mesh(geoRuna, matRunasOverlay);
        rFrente.position.z = halfEsp + 0.016;
        piv.add(rFrente);

        const rDorso = new THREE.Mesh(geoRuna, matRunasOverlay);
        rDorso.position.z = -(halfEsp + 0.016);
        piv.add(rDorso);

        // Moldura lateral de piedra tallada oscura en el encuentro central de las dos hojas (sobresale limpiamente)
        const junCentral = new THREE.Mesh(
          prepararGeoPuerta(new THREE.BoxGeometry(0.16, alto * 0.86, espTotalHoja + 0.09), 1.4, 0.86, alto * 0.43, alto, semilla + 109),
          matPiedraOscura
        );
        junCentral.position.set(xCen + lado * 0.08, alto * 0.43, 0);
        piv.add(junCentral);
      }

      // 4B) En Portón Enano: casetones esculpidos en 3D, marcos de bronce forjado y relieves geométricos reales (cero z-fighting)
      if (estilo === 'enana') {
        // Marcos verticales de piedra oscura sobresaliendo +0.08 m sobre la cara biselada
        for (const fracX of [0.11, 0.89]) {
          const mont = new THREE.Mesh(
            prepararGeoPuerta(new THREE.BoxGeometry(wHoja * 0.11, yImposta * 0.90, espTotalHoja + 0.08), 1.6, 0.86, yImposta * 0.46, alto, semilla + 112),
            matPiedraOscura
          );
          mont.position.set(xCen * fracX, yImposta * 0.46, 0);
          mont.castShadow = true; mont.receiveShadow = true;
          piv.add(mont);
        }

        // Bandas horizontales de bronce forjado sobresaliendo limpiamente por delante de los montantes (+0.15 m)
        const hBar = clamp(alto * 0.036, 0.14, 0.30);
        const ysRail = [alto * 0.12, alto * 0.40, alto * 0.66, yImposta * 0.94];
        for (const yh of ysRail) {
          const banda = new THREE.Mesh(
            prepararGeoPuerta(new THREE.BoxGeometry(wHoja * 0.92, hBar, espTotalHoja + 0.15), 1.4, 0.92, yh, alto, semilla + 111),
            matBronce
          );
          banda.position.set(xCen * 0.5, yh, 0);
          banda.castShadow = true; banda.receiveShadow = true;
          piv.add(banda);

          // Remaches de hierro forjado por delante de la banda de bronce
          for (let r = 0; r < 4; r++) {
            const rx = xCen * (0.14 + r * 0.24);
            for (const zc of [-1, 1]) {
              const rem = new THREE.Mesh(geoRemache, matHierro);
              rem.position.set(rx, yh, zc * (halfEsp + 0.095));
              piv.add(rem);
            }
          }
        }

        // Rombos enanos escalonados en bronce + núcleo de piedra oscura
        const tamRombo = clamp(wHoja * 0.25, 0.32, 0.82);
        for (const yRom of [alto * 0.26, alto * 0.53]) {
          const rombo = new THREE.Mesh(
            prepararGeoPuerta(new THREE.BoxGeometry(tamRombo, tamRombo, espTotalHoja + 0.12), 1.1, 0.94, yRom, alto, semilla + 113),
            matBronce
          );
          rombo.position.set(xCen * 0.5, yRom, 0);
          rombo.rotation.z = Math.PI * 0.25;
          rombo.castShadow = true; rombo.receiveShadow = true;
          piv.add(rombo);

          const nucleo = new THREE.Mesh(
            prepararGeoPuerta(new THREE.BoxGeometry(tamRombo * 0.56, tamRombo * 0.56, espTotalHoja + 0.20), 1.0, 0.84, yRom, alto, semilla + 114),
            matPiedraOscura
          );
          nucleo.position.set(xCen * 0.5, yRom, 0);
          nucleo.rotation.z = Math.PI * 0.25;
          nucleo.castShadow = true;
          piv.add(nucleo);
        }
      }

      const herr = new Carpinteria(rnd), dir = -lado; // dir: de la bisagra al centro

      // 4C) Portón de roble: tablones tallados por las dos caras, bisagras de flor de lis y clavos de punta de diamante
      if (conTablas) {
        const nT = Math.max(3, Math.round(wHoja / 0.36)), wT = wHoja / nT;
        for (let k = 0; k < nT; k++) {
          const xs = [k, k + 0.5, k + 1].map(q => dir * wT * q);
          const hT = Math.min(...xs.map(x => evalArcoY(clamp((lado * halfW + x + halfW) / ancho, 0, 1)))) - 0.09;
          for (const z of [-1, 1]) herr.poner('madera', 'tabla' + Math.floor(rnd() * 2), { x: xs[1], y: hT / 2 + 0.02, z: z * halfEsp, w: wT * 0.985, h: hT, d: 0.12, ry: z < 0 ? Math.PI : 0, veta: 'y', foto: 1.3 });
        }
        const zT = halfEsp + 0.065, eB = clamp(alto * 0.16, 0.8, 1.9);
        for (const yh of [alto * 0.14, alto * 0.46, yImposta * 0.9]) for (const z of [-1, 1]) {
          herr.poner('hierro', 'bisagra', { x: 0, y: yh, z: z * zT, w: dir * Math.min(eB * 1.3, wHoja * 0.88 / 1.6), h: eB, d: z * Math.min(eB, 1.2), foto: 0.6 });
          for (let k = 0; k < nT; k++) herr.poner('hierro', 'clavo', { x: dir * wT * (k + 0.5), y: yh + eB * 0.3, z: z * (zT - 0.01), w: 0.09, h: 0.09, d: z * 0.09, foto: 0.6 });
        }
      }

      // Aldabas en las dos caras
      const rArg = clamp(ancho * 0.04, 0.17, 0.4), zA = halfEsp + (conTablas ? 0.055 : estilo === 'enana' ? 0.05 : 0.01);
      for (const z of [-1, 1]) herr.poner(conTablas ? 'hierro' : 'bronce', 'aldaba', { x: xCen * 0.78, y: clamp(alto * 0.3, 1.35, 2.65), z: z * zA, w: rArg * 4.4, h: rArg * 4.4, d: z * rArg * 4.4, foto: 0.6 });
      piv.add(...herr.mallas({ madera: matHoja, hierro: matHierro, bronce: matBronce }));

      return piv;
    };

    pivotIzq = construirHoja(-1);
    pivotDer = construirHoja(1);
    pivotIzq.userData.movil = pivotDer.userData.movil = true; // giran al abrir (js/unir-piezas.js)
    g.add(pivotIzq, pivotDer);
  }

  // 5) Antorchas / braseros flanqueando los pilares exteriores
  const animAntorchas = [];
  if (conAntorchas) {
    const yAnt = clamp(alto * 0.44, 2.2, 4.4), brasero = estilo === 'durin' || estilo === 'enana';
    for (const lado of [-1, 1]) {
      const ant = construirModeloAntorcha({
        estilo: (estilo === 'durin' || estilo === 'enana') ? 'brasero' : 'pared',
        colorLlama: estilo === 'durin' ? '#ff9d3b' : '#ff8224',
        tam: clamp(ancho * 0.13, 0.72, 1.25),
        intensidad: 7.5,
        alcance: Math.max(16, ancho * 2.8),
        incluirLuz: true,
        incluirChispas: true,
        fase: lado < 0 ? 0.8 : 3.9,
        tiempoUniform: ctx && ctx.tiempoAgua ? ctx.tiempoAgua : null
      });
      ant.grupo.position.set(
        lado * (halfW + anchoPilar * 0.54),
        brasero ? 0.1 : yAnt,
        grosor * 0.68 + (brasero ? 0.35 : 0)
      );
      g.add(ant.grupo);
      animAntorchas.push(ant.animar);
    }
  }

  // 6) Estado interactivo, cinemática amortiguada y sincronización en vivo con MundoSDK
  const abiertaInit = modoApertura === 'abierta' || (modoApertura !== 'cerrada' && !!p.abierta);
  const estado = {
    id: el.id,
    nombre: el.nombre || (estilo === 'durin' ? 'Puertas de Durin' : estilo === 'enana' ? 'Portón Enano' : estilo === 'fortaleza' ? 'Verja de Fortaleza' : 'Portón de Roble'),
    estilo,
    modoApertura,
    abierta: abiertaInit,
    objetivo: abiertaInit ? 1 : 0,
    progreso: abiertaInit ? 1 : 0,
    proximidad: 0,
    ancho,
    alto,
    grosor,
    sonido: p.sonido !== false,
    radioInteraccion: Math.max(4.8, ancho * 0.82 + 2.2)
  };

  let ultimoBloqueo = null;
  const aplicarPose = () => {
    const u = clamp(estado.progreso, 0, 1);
    const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    if (esVerja && grupoReja) {
      grupoReja.position.y = ease * yAperturaMax;
    } else if (pivotIzq && pivotDer) {
      const angMax = 1.76; // ~101° abriendo hacia el interior (-Z)
      pivotIzq.rotation.y = ease * angMax;
      pivotDer.rotation.y = -ease * angMax;
    }
    const abiertoFisico = u >= 0.52;
    if (abiertoFisico !== ultimoBloqueo) {
      ultimoBloqueo = abiertoFisico;
      if (ctx && ctx.escena && ctx.escena.sdk && typeof ctx.escena.sdk.actualizarEstadoPuerta === 'function') {
        ctx.escena.sdk.actualizarEstadoPuerta(el.id, u);
      }
    }
  };

  const setAbierta = (v, inmediato) => {
    if (estado.modoApertura === 'cerrada' && !inmediato) return false;
    const prev = estado.abierta;
    estado.abierta = !!v;
    estado.objetivo = estado.abierta ? 1 : 0;
    if (inmediato) {
      estado.progreso = estado.objetivo;
      aplicarPose();
    }
    if (prev !== estado.abierta && !inmediato && estado.sonido && ctx && ctx.escena && ctx.escena.audio && typeof ctx.escena.audio.reproducirPuerta === 'function') {
      ctx.escena.audio.reproducirPuerta(estilo, estado.abierta);
    }
    return true;
  };

  g.userData.esPuertaMonumental = true;
  g.userData.puertaEstado = estado;
  g.userData.setAbierta = setAbierta;
  g.userData.alternar = () => setAbierta(!estado.abierta, false);
  g.userData.setProximidad = (prox) => { estado.proximidad = clamp(prox || 0, 0, 1); };
  g.userData.animar = (t, dt) => {
    const step = Math.min(0.1, Math.max(0.001, dt || 0.016));
    const diff = estado.objetivo - estado.progreso;
    if (Math.abs(diff) > 0.0005) {
      const maxDelta = velocidad * 0.58 * step;
      if (Math.abs(diff) <= maxDelta) estado.progreso = estado.objetivo;
      else estado.progreso += Math.sign(diff) * maxDelta;
      aplicarPose();
    }
    // Resplandor sutil del grabado en ithildin sobre la roca real (se intensifica al acercarse o abrirse)
    if (matRunasOverlay) {
      const pulso = 0.88 + 0.12 * Math.sin(t * 2.1);
      const boostProx = 0.72 + estado.proximidad * 0.75 + Math.sin(estado.progreso * Math.PI) * 0.55;
      const brilloFinal = runasBrillo * pulso * boostProx;
      matRunasOverlay.opacity = clamp(brilloFinal * 0.52, 0, 0.96);
      matRunasOverlay.visible = matRunasOverlay.opacity > 0.015;
      if (luzRunas) {
        luzRunas.intensity = brilloFinal * 1.9 * (1.0 - estado.progreso * 0.45);
      }
    }
    for (let i = 0; i < animAntorchas.length; i++) animAntorchas[i](t);
  };

  aplicarPose();
  for (let i = 0; i < animAntorchas.length; i++) animAntorchas[i](0);
  return g;
}

