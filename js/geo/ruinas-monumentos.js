// Arquitectura histórica y monumentos PBR: ruinas antiguas, monolitos/estatuas/fuentes y molinos/norias
import * as THREE from 'three';
import { crearMaterialPolyHaven } from '../fotorrealismo.js';
import { MONUMENTOS } from '../esculturas/monumentos-datos.js';
import { leerEscultura } from '../esculturas/leer.js';
import { materialRoca } from '../rocas.js';
import { Silleria, materialPiedraTallada } from './silleria.js';
import { E, _texturasMusgoReal, _geosVegetacionRuina, clamp, prepararGeoDetalle, prepararGeoBaseMusgo, crearRnd, texturaGotaSalpicadura, texturaSalpicaduraSuave } from './comun.js';

// ============================================================================
// 12. RUINAS SEMIDERRUIDAS PBR CON MUSGO E HIEDRA (Plan 2.3)
// ============================================================================
// Piezas esculpidas con Blender (tools/blender/monumentos.py), en unidades de `tam`. `escala`: metros que cubre la foto
const TALLAS = {};
function talla(clave, escala) {
  if (TALLAS[clave]) return TALLAS[clave];
  const { geo, sombra } = leerEscultura(MONUMENTOS[clave]), col = new Float32Array(sombra.length * 3);
  for (let i = 0; i < sombra.length; i++) { const c = 0.34 + 0.78 * sombra[i]; col[i * 3] = c; col[i * 3 + 1] = c * 0.99; col[i * 3 + 2] = c * 0.97; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); // grietas, pliegues y huecos, más oscuros
  prepararGeoDetalle(geo, escala || 2);
  geo.userData.compartida = true;
  return (TALLAS[clave] = geo);
}
// Lo tallado en un solo bloque no puede llevar la foto de un muro de mampostería: con esas, roca maciza
const MAMPOSTERIA = new Set(['stone_wall', 'rock_wall_04', 'medieval_blocks_05', 'rustic_stone_wall_02']);
function matTalla(piedraId, piedra, metros, tinte, relieve) {
  return MAMPOSTERIA.has(piedraId) ? materialRoca(piedra, metros, new THREE.Color(tinte), relieve)
    : crearMaterialPolyHaven(piedraId, { vertexColors: true, roughness: 0.9, normalScale: 1.2, fallbackCategoria: 'roca' });
}

export function crearRuinaReal(el, ctx) {
  const p = el.props || {};
  const estilo = p.estilo || 'arco_roto';
  const ancho = clamp(Number(p.ancho) || 11, 5, 28);
  const alto = clamp(Number(p.alto) || 8.5, 3.5, 20);
  const idPiedra = p.piedraPolyHaven || 'medieval_blocks_05';
  const musgo = p.musgo != null ? clamp(Number(p.musgo), 0, 1.5) : 0.9;
  const conHiedra = p.hiedra !== false;
  const conEscombros = p.escombros !== false;
  const semilla = (Number(p.semilla) || 1) + Math.round((el.x || 0) * 13 + (el.z || 0) * 23);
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
  const S = new Silleria(rnd);
  const matSillar = materialPiedraTallada(idPiedra);
  const matAlma = materialRoca('gris', 1.6, new THREE.Color('#857a69'), 0.4); // relleno de cal y canto, tras las piedras

  const puntosHiedra = [];

  // Relleno del muro: tapa las rendijas entre sillares. No se ve entero en ningún sitio
  const alma = (w, h, d, x, y, z, ry) => {
    if (h <= 0.05) return;
    const m = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(w, h, d), 2.4, 0.4), matAlma);
    m.position.set(x, y, z);
    m.rotation.y = ry || 0;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  // Muro de sillares con su relleno. `cima`: altura (un número o una función de la distancia al centro)
  const muro = (ancho, fondo, x, z, y0, cima, ang, opciones) => {
    const f = typeof cima === 'function' ? cima : () => cima;
    let bajo = Infinity;
    for (let u = -0.5; u <= 0.5; u += 0.05) bajo = Math.min(bajo, f(u * ancho));
    S.muro(Object.assign({ x, z, ang: ang || 0, ancho, fondo, y0, cima: f }, opciones));
    const h = bajo - 0.75 - y0;
    alma(ancho * 0.95, h, fondo * 0.84, x, y0 + h * 0.5, z, ang);
  };

  const anadirCortinaHiedra = (x, yTop, z, angY, largoMax, n) => {
    for (let i = 0; i < n; i++) {
      const off = (rnd() - 0.5) * 1.4;
      const sx = Math.cos(angY) * off;
      const sz = -Math.sin(angY) * off;
      puntosHiedra.push({
        x: x + sx,
        y: yTop,
        z: z + sz,
        ry: angY,
        largo: clamp(largoMax * (0.45 + rnd() * 0.55), 1.0, alto * 0.88),
        ancho: 0.75 + rnd() * 0.7,
        fase: rnd() * 6.283
      });
    }
  };
  // Sillares y dovelas caídos, medio hundidos
  const caido = (x, z, s) => { if (conEscombros) S.sillar(s * (0.9 + rnd() * 0.5), s * (0.5 + rnd() * 0.3), s * (0.7 + rnd() * 0.4), x, hLocal(x, z) + s * 0.14, z, (rnd() - 0.5) * 0.5, rnd() * 6.28, (rnd() - 0.5) * 0.5, 0.92); };

  if (estilo === 'arco_roto') {
    const luzArco = ancho * 0.62;
    const pilW = clamp(ancho * 0.19, 1.35, 3.6);
    const pilD = clamp(pilW * 1.15, 1.5, 4.2);
    const hArranque = alto * 0.54;

    // Dos pilares monumentales bien cimentados en el terreno
    for (const lado of [-1, 1]) {
      const px = lado * (luzArco * 0.5 + pilW * 0.5);
      const yS = hLocal(px, 0);
      muro(pilW * 1.24, pilD * 1.22, px, 0, yS - 1.0, yS + 1.15, 0, { mella: 0, hilada: 0.6, tono: 0.9 });
      muro(pilW, pilD, px, 0, yS + 1.15, Math.max(yS + 3.1, hArranque), 0, { mella: 0 });
      // Imposta donde arranca el arco
      S.poner('cornisa', pilW * 1.26, 0.55, pilD * 1.22, px, Math.max(yS + 3.1, hArranque) + 0.2, 0);
      S.cimas.push({ x: px + lado * pilW * 0.35, y: hArranque + 0.45, z: pilD * 0.2, w: pilW * 0.6, d: pilD * 0.6 });
      anadirCortinaHiedra(px, hArranque + 0.1, pilD * 0.54, 0, hArranque * 0.72, 3);
      anadirCortinaHiedra(px, hArranque + 0.1, -pilD * 0.54, Math.PI, hArranque * 0.68, 2);

      // Arranque del muro que seguía hacia fuera, desmoronado en escalera
      const hRem = alto * (lado < 0 ? 0.5 : 0.34), wRem = pilW * 0.95;
      const mx = px + lado * (pilW * 0.5 + pilW * 0.45);
      const yM = hLocal(mx, 0);
      muro(wRem, pilD * 0.72, mx, 0, yM - 1.0, u => yM + hRem * (0.72 - lado * u / wRem * 0.7), 0, { mella: 0.8 });
    }

    // Dovelas del arco, rotas junto a la clave. Cada una sigue la curva (media elipse cuando el arco es rebajado)
    const rArco = luzArco * 0.5 + pilW * 0.24, bArco = Math.min(rArco, alto - hArranque);
    const yCentroArco = hArranque + 0.45, altoD = clamp(pilW * 0.62, 0.85, 1.85);
    const nDov = clamp(Math.round(Math.PI * rArco / 0.72), 15, 27) | 1;
    const punto = (t, r) => { const a = Math.PI * (1 - t); return [Math.cos(a) * (rArco + r), Math.sin(a) * (bArco + r)]; };
    for (let i = 0; i < nDov; i++) {
      const t = (i + 0.5) / nDov;
      if (t > 0.53 && t < 0.73) continue; // el derrumbe, hacia la derecha
      const [x0, y0] = punto(i / nDov, altoD / 2), [x1, y1] = punto((i + 1) / nDov, altoD / 2), [dx, dy] = punto(t, 0);
      const suelta = t > 0.47 && t < 0.79 ? (t < 0.6 ? -0.07 : 0.09) : 0;
      const giro = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, corte = (i % 2 ? 0.62 : 0.4);
      for (const [d, z] of [[corte, (corte - 1) / 2], [1 - corte, corte / 2]]) S.poner('dovela', altoD * (0.96 + rnd() * 0.08), Math.hypot(x1 - x0, y1 - y0) * 1.01, pilD * 0.94 * d, dx, yCentroArco + dy, z * pilD * 0.94, 0, 0, giro + suelta);
      if (dy > bArco * 0.7) S.cimas.push({ x: dx, y: yCentroArco + dy + altoD * 0.47, z: 0, w: altoD * 0.8, d: pilD * 0.8 });
      if (Math.abs(t - 0.42) < 0.03) anadirCortinaHiedra(dx, yCentroArco + dy, pilD * 0.49, 0, dy + hArranque * 0.5, 2);
    }

    // Lo que cayó del arco, debajo de la brecha
    for (let k = 0; k < 14; k++) caido((rnd() - 0.35) * ancho * 0.75, (rnd() - 0.5) * pilD * 2.6, 0.5 + rnd() * 0.75);
  } else if (estilo === 'torre_vigia') {
    // Torre vigía octogonal hueca, transitable a través de un vano frontal en +Z
    const R = clamp(ancho * 0.36, 2.4, 7.5);
    const grosor = clamp(R * 0.28, 0.85, 1.9);
    const lados = 8;
    const anchoSeg = 2 * R * Math.tan(Math.PI / lados) + grosor * 0.35;

    // Suelo interior
    const mPiso = new THREE.Mesh(prepararGeoDetalle(new THREE.CylinderGeometry(R * 1.04, R * 1.12, 1.4, lados), 2.4, 0.76), materialPiedraTallada('rock_wall_04', 1.8, 0.7));
    mPiso.position.y = -0.58;
    mPiso.receiveShadow = true;
    g.add(mPiso);

    // 8 paños de muro que se van desmoronando (el paño 0 en +Z lleva puerta transitable). Los altos conservan almenas
    const perfilH = [0.92, 0.98, 0.84, 0.56, 0.46, 0.62, 0.78, 0.94];
    for (let i = 0; i < lados; i++) {
      const ang = (i / lados) * Math.PI * 2; // i=0 -> +Z (sin=0, cos=1)
      const cx = Math.sin(ang) * R;
      const cz = Math.cos(ang) * R;
      const yBot = Math.min(-0.6, hLocal(cx, cz) - 1.0), hSeg = alto * perfilH[i];
      const vecino = u => perfilH[(i + (u > 0 ? 1 : lados - 1)) % lados];
      const cima = u => alto * (perfilH[i] + (vecino(u) - perfilH[i]) * Math.abs(u) / anchoSeg)
        + (perfilH[i] >= 0.78 && Math.abs(Math.abs(u) - 0.26 * anchoSeg) < 0.17 * anchoSeg ? 0.95 : 0);

      if (i === 0) {
        // Vano de entrada abierto: jambas, dintel macizo y el muro que sigue por encima
        const hPuerta = Math.min(3.3, hSeg * 0.48);
        const wJamba = Math.max(0.65, anchoSeg * 0.24);
        const offJ = anchoSeg * 0.5 - wJamba * 0.5;
        for (const l of [-1, 1]) muro(wJamba, grosor, l * offJ, R, yBot, hPuerta, 0, { mella: 0 });
        S.sillar(anchoSeg * 0.92, 0.56, grosor * 1.1, 0, hPuerta + 0.28, R, 0, 0, 0, 0.94);
        S.muro({ x: 0, z: R, ancho: anchoSeg, fondo: grosor, y0: hPuerta + 0.55, cima });
        alma(anchoSeg * 0.92, hSeg - hPuerta - 1.4, grosor * 0.84, 0, hPuerta + 0.5 + (hSeg - hPuerta - 1.4) * 0.5, R);
        anadirCortinaHiedra(0, hSeg - 0.9, R + grosor * 0.54, 0, hSeg * 0.3, 2);
      } else {
        muro(anchoSeg, grosor, cx, cz, yBot, cima, ang);
        if (i % 2 === 1) {
          anadirCortinaHiedra(cx + Math.sin(ang) * (grosor * 0.54), hSeg - 0.9, cz + Math.cos(ang) * (grosor * 0.54), ang, hSeg * 0.65, 2);
        }
      }
    }

    // Vigas de madera rotas sobresaliendo del piso intermedio interior
    const matMad = crearMaterialPolyHaven('dark_wood', { roughness: 0.92, normalScale: 1.1, fallbackCategoria: 'madera' });
    const yViga = alto * 0.42;
    for (let k = 0; k < 3; k++) {
      const a = 0.6 + k * 1.35;
      const vx = Math.sin(a) * (R - grosor * 0.4);
      const vz = Math.cos(a) * (R - grosor * 0.4);
      const viga = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, R * 0.72), matMad);
      viga.position.set(vx * 0.75, yViga, vz * 0.75);
      viga.rotation.set((rnd() - 0.5) * 0.14, a, 0);
      viga.castShadow = true;
      g.add(viga);
    }

    for (let k = 0; k < 16; k++) {
      const a = rnd() * Math.PI * 2;
      if (Math.abs(Math.sin(a)) < 0.32 && Math.cos(a) > 0) continue; // dejar libre la puerta frontal
      const dist = R * (1.25 + rnd() * 0.75);
      caido(Math.sin(a) * dist, Math.cos(a) * dist, 0.45 + rnd() * 0.7);
    }
  } else if (estilo === 'muralla') {
    // Muralla fortificada con contrafuertes y brecha central derrumbada
    const gr = clamp(ancho * 0.12, 1.35, 3.0);
    const nTramos = 7;
    const wTramo = ancho / nTramos;
    const alturas = [0.95, 0.88, 0.52, 0.16, 0.44, 0.82, 0.92];
    for (let i = 0; i < nTramos; i++) {
      const lx = -ancho * 0.5 + (i + 0.5) * wTramo;
      const yT = hLocal(lx, 0);
      const hSeg = alto * alturas[i];
      if (alturas[i] <= 0.22) { // zócalo bajo de la brecha para pasar por encima
        muro(wTramo * 1.04, gr * 0.92, lx, 0, yT - 0.9, yT + 0.3, 0, { mella: 0, tono: 0.85 });
        continue;
      }
      const cima = u => {
        const v = alturas[i + (u > 0 ? 1 : -1)], h = v == null ? alturas[i] : alturas[i] + (v - alturas[i]) * Math.max(0, Math.abs(u) / wTramo - 0.12) * (v < 0.22 ? 0.7 : 1.3);
        return yT + alto * h + (alturas[i] > 0.78 && Math.abs(Math.abs(u) - 0.25 * wTramo) < 0.15 * wTramo ? 0.95 : 0);
      };
      muro(wTramo * 1.01, gr, lx, 0, yT - 1.0, cima);
      if (i % 2 === 0) muro(wTramo * 0.46, gr * 0.55, lx, gr * 0.62, yT - 1.0, yT + hSeg * 0.72, 0, { tono: 0.92, mella: 0.3 });
      if (i === 1 || i === 5 || i === 2) {
        anadirCortinaHiedra(lx, yT + hSeg - 0.7, gr * 0.54, 0, hSeg * 0.72, 3);
        anadirCortinaHiedra(lx, yT + hSeg - 0.7, -gr * 0.54, Math.PI, hSeg * 0.65, 2);
      }
    }
    for (let k = 0; k < 18; k++) caido((rnd() - 0.5) * ancho * 0.72, (rnd() - 0.5) * gr * 3.6, 0.45 + rnd() * 0.75);
  } else {
    // 'templo_ruinas': podio, columnas acanaladas enteras y partidas, arquitrabe roto y altar central
    const dTemplo = ancho * 0.74;
    const hPodio = 1.05;
    alma(ancho * 1.02, hPodio + 1.3, dTemplo * 1.02, 0, (hPodio - 1.4) * 0.5, 0);
    const wP = ancho * 1.07, dP = dTemplo * 1.07;
    for (const l of [-1, 1]) {
      S.muro({ x: 0, z: l * (dP / 2 - 0.35), ancho: wP, fondo: 0.7, y0: -0.75, cima: () => hPodio, hilada: 0.6, mella: 0, tono: 0.92 });
      S.muro({ x: l * (wP / 2 - 0.35), z: 0, ang: Math.PI / 2, ancho: dP - 1.3, fondo: 0.7, y0: -0.75, cima: () => hPodio, hilada: 0.6, mella: 0, tono: 0.92 });
    }
    S.cimas.length = 0; // encima va el enlosado
    const nx = Math.round(ancho / 1.3), nz = Math.round(dTemplo / 1.15), lw = ancho * 0.98 / nx, ld = dTemplo * 0.98 / nz;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = (i + 0.5 - nx / 2) * lw, z = (j + 0.5 - nz / 2) * ld;
      S.sillar(lw * 0.995, 0.42, ld * 0.995, x, hPodio + 0.14 + rnd() * 0.035, z, (rnd() - 0.5) * 0.015, 0, (rnd() - 0.5) * 0.015);
      if (rnd() < 0.16) S.cimas.push({ x: x + lw / 2, y: hPodio + 0.35, z, w: 0.9, d: 0.9 });
    }

    const rCol = clamp(ancho * 0.055, 0.42, 0.95);
    const hColMax = Math.max(3.2, alto - hPodio - 1.1);
    const cols = [
      { x: -ancho * 0.38, z: -dTemplo * 0.34, f: 1.0 },
      { x: -ancho * 0.13, z: -dTemplo * 0.34, f: 1.0 },
      { x:  ancho * 0.13, z: -dTemplo * 0.34, f: 0.56 },
      { x:  ancho * 0.38, z: -dTemplo * 0.34, f: 0.34 },
      { x: -ancho * 0.38, z:  dTemplo * 0.34, f: 0.82 },
      { x:  ancho * 0.38, z:  dTemplo * 0.34, f: 0.45 }
    ];
    for (const c of cols) {
      const hc = hColMax * c.f;
      S.columna(rCol, hc, c.x, hPodio + 0.55, c.z, c.f > 0.92);
      if (c.f > 0.75) anadirCortinaHiedra(c.x, hPodio + (c.f > 0.92 ? 0.7 : -0.1) + hc, c.z + rCol * 0.98, 0, hc * 0.7, 2);
    }
    // Arquitrabe roto y un resto de cornisa sobre las dos columnas enteras
    const xA = (cols[0].x + cols[1].x) * 0.5, sepA = cols[1].x - cols[0].x, yA = hPodio + 1.24 + hColMax, zA = cols[0].z;
    S.sillar(sepA * 0.5 + rCol * 1.9, 0.86, rCol * 2.1, xA - sepA * 0.25 - rCol * 0.95, yA + 0.42, zA);
    S.sillar(sepA * 0.5 + rCol * 1.3, 0.86, rCol * 2.1, xA + sepA * 0.25 + rCol * 0.65, yA + 0.42, zA);
    const wC = (sepA + rCol * 2) / 3;
    for (const k of [0, 1]) S.poner('cornisa', wC, 0.6, rCol * 3, xA - sepA * 0.5 - rCol + wC * (k + 0.5), yA + 1.1, zA, 0, k * 0.02, k * -0.015);
    S.cimas.push({ x: xA + sepA * 0.35, y: yA + 0.84, z: zA, w: 1.4, d: 1.1 }, { x: xA - sepA * 0.35, y: yA + 1.36, z: zA, w: 1.3, d: 1.1 });

    // Altar central
    S.sillar(1.85, 0.95, 1.12, 0, hPodio + 0.8, 0);
    S.poner('cornisa', 2.2, 0.4, 1.45, 0, hPodio + 1.38, 0);
    S.cimas.push({ x: 0.5, y: hPodio + 1.55, z: 0.1, w: 1, d: 0.9 });

    // Tambores de columnas caídos alrededor
    for (let k = 0; k < 4; k++) {
      const tx = (rnd() - 0.2) * ancho * 0.85, tz = (rnd() < 0.5 ? -1 : 1) * dTemplo * (0.62 + rnd() * 0.16);
      S.poner(k % 2 ? 'tambor' : 'tambor_roto', rCol * 0.94, 1.35 + rnd() * 0.9, rCol * 0.94, tx, hLocal(tx, tz) + rCol * 0.7, tz, Math.PI * 0.5 + (rnd() - 0.5) * 0.15, rnd() * 6.28, (rnd() - 0.5) * 0.2);
    }
    for (let k = 0; k < 14; k++) {
      const x = (rnd() - 0.5) * ancho * 1.3, z = (rnd() - 0.5) * dTemplo * 1.5;
      if (Math.abs(x) > wP / 2 + 0.2 || Math.abs(z) > dP / 2 + 0.2) caido(x, z, 0.4 + rnd() * 0.65);
    }
  }

  g.add(S.grupo(matSillar));

  // El musgo crece donde no hay nada encima, en unas piedras sí y en otras no
  const puntosMusgo = [];
  for (const q of S.cimas) {
    if (rnd() < 0.4) continue;
    const t = Math.min(q.w, q.d) * (0.5 + rnd() * 0.22);
    puntosMusgo.push({ x: q.x, y: q.y - 0.03, z: q.z, sx: t, sy: 0.4 + rnd() * 0.3, sz: t, ry: rnd() * 6.28 });
  }

  // Mantas 3D fotorrealistas de musgo aterciopelado sobre cornisas, bases y escombros (1 draw call)
  const geosVeg = _geosVegetacionRuina();
  const texMusgo = _texturasMusgoReal();
  if (musgo > 0.04 && puntosMusgo.length) {
    const nM = Math.max(1, Math.round(puntosMusgo.length * clamp(musgo, 0.25, 1.45)));
    const matMusgo = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: texMusgo.parche,
      normalMap: texMusgo.parcheN,
      normalScale: new THREE.Vector2(1.65, 1.65),
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.92,
      metalness: 0.0
    });
    const imM = new THREE.InstancedMesh(geosVeg.musgo, matMusgo, nM);
    const dum = new THREE.Object3D();
    const colM = new THREE.Color();
    for (let i = 0; i < nM; i++) {
      const pm = puntosMusgo[i % puntosMusgo.length];
      const jitter = i >= puntosMusgo.length ? 0.55 : 0;
      dum.position.set(pm.x + (rnd() - 0.5) * jitter, pm.y + (i >= puntosMusgo.length ? 0.015 : 0), pm.z + (rnd() - 0.5) * jitter);
      dum.rotation.set((rnd() - 0.5) * 0.08, pm.ry + rnd() * 2.4, (rnd() - 0.5) * 0.08);
      const escM = 0.78 + musgo * 0.34;
      dum.scale.set(pm.sx * escM, pm.sy * escM, pm.sz * escM);
      dum.updateMatrix();
      imM.setMatrixAt(i, dum.matrix);
      // Tinte sutil cerca del blanco para preservar la paleta real de musgo húmedo, oliva y líquenes de la textura
      const lum = 0.84 + rnd() * 0.22;
      const cal = (rnd() - 0.5) * 0.08;
      colM.setRGB(clamp(lum + cal, 0.74, 1.08), clamp(lum + 0.03, 0.78, 1.10), clamp(lum - 0.04 - cal * 0.5, 0.70, 1.02));
      imM.setColorAt(i, colM);
    }
    imM.receiveShadow = true;
    imM.computeBoundingSphere();
    g.add(imM);
  }

  // Cortinas fotorrealistas de hiedra y musgo colgante animadas con el viento y sombras de hoja real (1 draw call)
  if (conHiedra && puntosHiedra.length) {
    const matHiedra = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: texMusgo.hiedra,
      normalMap: texMusgo.hiedraN,
      normalScale: new THREE.Vector2(1.3, 1.3),
      alphaTest: 0.38,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
    const tiempoU = ctx && ctx.tiempoAgua ? ctx.tiempoAgua : { value: 0 };
    const aplicarVientoHiedra = sh => {
      sh.uniforms.uTiempoHiedra = tiempoU;
      sh.vertexShader = 'uniform float uTiempoHiedra;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float pesoViento = clamp(-position.y, 0.0, 1.0);
         transformed.x += sin(uTiempoHiedra * 1.45 + position.y * 3.4) * 0.065 * pesoViento * pesoViento;
         transformed.z += cos(uTiempoHiedra * 1.15 + position.y * 2.6) * 0.045 * pesoViento * pesoViento;`
      );
    };
    matHiedra.onBeforeCompile = aplicarVientoHiedra;
    matHiedra.customProgramCacheKey = () => 'hiedra-ruina-pbr-v2';

    const depthHiedra = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: texMusgo.hiedra,
      alphaTest: 0.38,
      side: THREE.DoubleSide
    });
    depthHiedra.onBeforeCompile = aplicarVientoHiedra;
    depthHiedra.customProgramCacheKey = () => 'hiedra-ruina-depth-v2';

    const imH = new THREE.InstancedMesh(geosVeg.hiedra, matHiedra, puntosHiedra.length);
    imH.customDepthMaterial = depthHiedra;
    const dum = new THREE.Object3D();
    const colH = new THREE.Color();
    for (let i = 0; i < puntosHiedra.length; i++) {
      const ph = puntosHiedra[i];
      dum.position.set(ph.x, ph.y, ph.z);
      dum.rotation.set(0, ph.ry, 0);
      dum.scale.set(ph.ancho * 1.18, ph.largo, 1);
      dum.updateMatrix();
      imH.setMatrixAt(i, dum.matrix);
      const lum = 0.85 + rnd() * 0.22;
      const cal = (rnd() - 0.5) * 0.07;
      colH.setRGB(clamp(lum + cal, 0.74, 1.08), clamp(lum + 0.04, 0.78, 1.10), clamp(lum - 0.03, 0.72, 1.04));
      imH.setColorAt(i, colH);
    }
    imH.castShadow = true;
    imH.receiveShadow = true;
    imH.computeBoundingSphere();
    g.add(imH);
  }

  return g;
}


// ---------------------------------------------------------------------------
// 13. MONOLITOS, ESTATUAS GUARDIANAS, MENHIRES Y FUENTES ANTIGUAS PBR
// ---------------------------------------------------------------------------
export function crearMonolitoReal(el, ctx) {
  const p = el.props || {};
  const g = new THREE.Group();
  const rnd = crearRnd(((p.semilla || 1) * 3541 + 29) | 0);
  const estilo = p.estilo || 'obelisco_runico';
  const tam = clamp(p.tam || 1.2, 0.6, 2.6);
  const piedraId = p.piedraPolyHaven || 'stone_wall';
  const colRuna = new THREE.Color(p.colorRunas || '#4ae6ff');
  const musgo = clamp(p.musgo == null ? 0.75 : p.musgo, 0, 1.5);

  const matRuna = new THREE.MeshStandardMaterial({
    color: colRuna, emissive: colRuna, emissiveIntensity: 2.0, roughness: 0.22, metalness: 0.15
  });
  const poner = (clave, mat, donde, escala) => {
    const m = new THREE.Mesh(talla(clave), mat);
    m.scale.setScalar(escala || tam);
    m.castShadow = mat !== matRuna; m.receiveShadow = mat !== matRuna;
    (donde || g).add(m);
    return m;
  };
  let luzM = null;
  let cristalTop = null;
  let ptsAgua = null;
  let aguaMeta = null;
  let ondasFuente = [];

  if (estilo === 'obelisco_runico') {
    // Gradas octogonales + obelisco de una pieza con runas grabadas en sus cuatro caras + cristal flotante
    const hOb = 5.4 * tam;
    poner('obelisco_base', matTalla(piedraId, 'gris', 1.7, '#d6c19c', 0.4));
    poner('obelisco', matTalla(piedraId, 'gris', 1.7, '#d6c19c', 0.4));
    poner('obelisco_runas', matRuna);

    // Cristal flotante rotatorio en la cúspide
    cristalTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.46 * tam, 0), matRuna);
    cristalTop.scale.set(0.72, 1.55, 0.72);
    cristalTop.position.y = 1.0 * tam + hOb + 1.65 * tam;
    cristalTop.userData.movil = true; // gira (js/unir-piezas.js)
    g.add(cristalTop);

    if (p.luz !== false) {
      luzM = new THREE.PointLight(colRuna, 14, 17 * tam, 1.38);
      luzM.position.y = 1.0 * tam + hOb * 0.75;
      luzM.userData.intensidadBase = 14;
      g.add(luzM);
    }
  } else if (estilo === 'estatua_guardian') {
    // Caballero de piedra con capa, velando sobre su mandoble hincado en el pedestal
    poner('pedestal', matTalla(piedraId, 'gris', 1.7, '#c8b38f', 0.4));
    poner('guardian', matTalla(piedraId, 'gris', 1.3, '#d8c5a2', 0.28));
    poner('guardian_mirada', matRuna);
    cristalTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.1 * tam, 0), matRuna);
    cristalTop.position.set(0, 4.36 * tam, 0.94 * tam);
    cristalTop.userData.movil = true; // gira (js/unir-piezas.js)
    g.add(cristalTop);
  } else if (estilo === 'menhir_circulo') {
    // Círculo druídico de 6 menhires inclinados + mesa de altar rúnica en el centro
    const radC = 4.6 * tam;
    const matMenhir = matTalla(piedraId, 'granito', 2.8, '#d2bf9d', 0.7);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + (rnd() - 0.5) * 0.22, k = (i + (p.semilla | 0)) % 3;
      const men = new THREE.Group(), e = 0.86 + rnd() * 0.24;
      for (const [clave, mat] of [['menhir' + k, matMenhir], ['menhir' + k + '_runas', matRuna]]) poner(clave, mat, men, 1);
      men.position.set(Math.cos(a) * radC, 0, Math.sin(a) * radC);
      men.rotation.set((rnd() - 0.5) * 0.14, -Math.PI / 2 - a + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.14, 'YXZ'); // las runas miran al altar
      men.scale.set(tam * e * (rnd() < 0.5 && k !== 1 ? 1.12 : 0.95), tam * e, tam * e);
      g.add(men);
    }
    // Altar central
    poner('altar', matTalla(piedraId, 'gris', 1.7, '#d6c19c', 0.4));
    const sello = new THREE.Mesh(new THREE.RingGeometry(0.66 * tam, 0.82 * tam, 40), matRuna);
    sello.rotation.x = -Math.PI * 0.5;
    sello.position.y = 1.055 * tam;
    g.add(sello);
    if (p.luz !== false) {
      luzM = new THREE.PointLight(colRuna, 13, 18 * tam, 1.4);
      luzM.position.y = 1.9 * tam;
      luzM.userData.intensidadBase = 13;
      g.add(luzM);
    }
  } else {
    // 'fuente_antigua': Fuente monumental PBR con basamento escalonado, 2 tazas torneadas, surtidores de bronce,
    // agua animada con normales duales, cáusticas, Fresnel, chorros parabólicos volumétricos y espuma de impacto
    const matPiedraF = crearMaterialPolyHaven(piedraId, {
      roughness: 0.88, normalScale: 2.35, aoMapIntensity: 0.88, fallbackCategoria: 'roca'
    });
    const matPiedraFOsc = crearMaterialPolyHaven(piedraId, {
      roughness: 0.92, normalScale: 2.50, aoMapIntensity: 0.92, color: '#a5a299', fallbackCategoria: 'roca'
    });
    const semF = ((p.semilla || 1) * 101 + 17) | 0;
    const hMusgoF = 1.15 * tam;
    const rPila = 3.05 * tam;
    const hBorde = 0.92 * tam;
    const fald = new THREE.Mesh(prepararGeoBaseMusgo(new THREE.CylinderGeometry(rPila * 1.15, rPila * 1.24, 1.45, 8, 2), 1.8, 0.88, -0.72, hMusgoF, semF), matPiedraFOsc);
    fald.position.y = -0.72;
    g.add(fald);

    // 2 peldaños octogonales labrados de asiento con suciedad/musgo en el contacto con el suelo
    const step1 = new THREE.Mesh(prepararGeoBaseMusgo(new THREE.CylinderGeometry(rPila * 1.22, rPila * 1.26, 0.22 * tam, 8, 2), 1.8, 0.92, 0.11 * tam, hMusgoF, semF), matPiedraFOsc);
    step1.position.y = 0.11 * tam; step1.castShadow = step1.receiveShadow = true; g.add(step1);
    const step2 = new THREE.Mesh(prepararGeoBaseMusgo(new THREE.CylinderGeometry(rPila * 1.10, rPila * 1.13, 0.20 * tam, 8, 2), 1.8, 0.94, 0.30 * tam, hMusgoF, semF), matPiedraF);
    step2.position.y = 0.30 * tam; step2.castShadow = step2.receiveShadow = true; g.add(step2);

    const yBase = 0.36 * tam;
    const matPiedraHumeda = matPiedraFOsc.clone();
    matPiedraHumeda.color = new THREE.Color('#5a6b70');
    matPiedraHumeda.roughness = 0.24;
    matPiedraHumeda.metalness = 0.12;
    const matBronceF = new THREE.MeshStandardMaterial({ color: '#7a5d3b', roughness: 0.32, metalness: 0.84 });

    // Suelo húmedo interior del vaso + murete octogonal con pilastras esquineras y albardilla
    const sueloVaso = new THREE.Mesh(prepararGeoDetalle(new THREE.CylinderGeometry(rPila * 0.96, rPila * 0.98, 0.18 * tam, 8), 2.0), matPiedraHumeda);
    sueloVaso.position.y = yBase + 0.09 * tam; sueloVaso.receiveShadow = true; g.add(sueloVaso);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const segW = 2 * rPila * Math.tan(Math.PI / 8) * 1.04;
      const muro = new THREE.Mesh(prepararGeoBaseMusgo(new THREE.BoxGeometry(segW, hBorde, 0.42 * tam, 3, 4, 2), 1.5, 0.94, yBase + hBorde * 0.5, hMusgoF, semF + i * 7), matPiedraF);
      muro.position.set(Math.sin(a) * (rPila - 0.18 * tam), yBase + hBorde * 0.5, Math.cos(a) * (rPila - 0.18 * tam));
      muro.rotation.y = a; muro.castShadow = muro.receiveShadow = true; g.add(muro);

      const alb = new THREE.Mesh(prepararGeoBaseMusgo(new THREE.BoxGeometry(segW * 1.05, 0.16 * tam, 0.58 * tam, 2, 1, 2), 1.4, 0.95, yBase + hBorde + 0.07 * tam, hMusgoF * 0.7, semF + i * 11), matPiedraFOsc);
      alb.position.set(Math.sin(a) * (rPila - 0.18 * tam), yBase + hBorde + 0.07 * tam, Math.cos(a) * (rPila - 0.18 * tam));
      alb.rotation.y = a; alb.castShadow = alb.receiveShadow = true; g.add(alb);

      const ac = (i / 8) * Math.PI * 2;
      const pil = new THREE.Mesh(prepararGeoBaseMusgo(new THREE.BoxGeometry(0.38 * tam, hBorde + 0.12 * tam, 0.38 * tam, 2, 4, 2), 1.35, 0.93, yBase + hBorde * 0.52, hMusgoF, semF + i * 13), matPiedraFOsc);
      pil.position.set(Math.sin(ac) * (rPila + 0.02 * tam), yBase + hBorde * 0.52, Math.cos(ac) * (rPila + 0.02 * tam));
      pil.rotation.y = ac; pil.castShadow = pil.receiveShadow = true; g.add(pil);
    }

    // Columna escultórica torneada (LatheGeometry) con doble taza y pináculo
    const ptsF = [
      new THREE.Vector2(0.01, 0.0), new THREE.Vector2(0.84, 0.0), new THREE.Vector2(0.80, 0.24),
      new THREE.Vector2(0.58, 0.44), new THREE.Vector2(0.48, 0.96), new THREE.Vector2(0.62, 1.26),
      new THREE.Vector2(0.46, 1.54), new THREE.Vector2(1.30, 1.86), new THREE.Vector2(1.38, 2.06),
      new THREE.Vector2(1.24, 2.08), new THREE.Vector2(1.10, 1.92), new THREE.Vector2(0.40, 1.82),
      new THREE.Vector2(0.36, 2.46), new THREE.Vector2(0.44, 2.74), new THREE.Vector2(0.76, 2.98),
      new THREE.Vector2(0.82, 3.12), new THREE.Vector2(0.68, 3.12), new THREE.Vector2(0.28, 2.98),
      new THREE.Vector2(0.20, 3.46), new THREE.Vector2(0.28, 3.62), new THREE.Vector2(0.12, 3.92),
      new THREE.Vector2(0.01, 4.04)
    ].map(v => new THREE.Vector2(v.x * tam, v.y * tam));
    const colLathe = new THREE.Mesh(prepararGeoBaseMusgo(new THREE.LatheGeometry(ptsF, 18), 1.65, 0.95, 0.0, 1.25 * tam, semF + 31), matPiedraF);
    colLathe.position.y = yBase + 0.08 * tam;
    colLathe.castShadow = colLathe.receiveShadow = true;
    g.add(colLathe);

    const remateBronce = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * tam, 0.20 * tam, 0.20 * tam, 8), matBronceF);
    remateBronce.position.y = yBase + 4.04 * tam;
    g.add(remateBronce);
    cristalTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 * tam, 0), matRuna);
    cristalTop.position.y = yBase + 4.44 * tam;
    cristalTop.userData.movil = true; // gira (js/unir-piezas.js)
    g.add(cristalTop);

    // Shader realista de espejo de agua y chorros animados
    const uTiempoF = { value: 0 };
    const tNormF = new THREE.TextureLoader().load('assets/agua/waternormals.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
    tNormF.wrapS = tNormF.wrapT = THREE.RepeatWrapping;
    const tCaustF = new THREE.TextureLoader().load('assets/texturas/agua/t03.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; });
    tCaustF.wrapS = tCaustF.wrapT = THREE.RepeatWrapping;
    tCaustF.colorSpace = THREE.SRGBColorSpace;

    const crearMatAguaFuente = (rImp, rBas) => {
      const m = new THREE.MeshPhysicalMaterial({
        color: '#2a8fa6', roughness: 0.05, metalness: 0.06,
        clearcoat: 1.0, clearcoatRoughness: 0.04,
        transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide
      });
      m.customProgramCacheKey = () => 'fuente-antigua-agua-v2'; // los radios van en uniforms: un solo programa
      m.onBeforeCompile = sh => {
        sh.uniforms.uTime = uTiempoF;
        sh.uniforms.tNorm = { value: tNormF };
        sh.uniforms.tCaust = { value: tCaustF };
        sh.uniforms.uImpactR = { value: rImp };
        sh.uniforms.uBasinR = { value: rBas };
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vFLoc;\nvarying vec3 vFWld;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFLoc = position.xz;\nvFWld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vFLoc;\nvarying vec3 vFWld;\nuniform float uTime;\nuniform sampler2D tNorm;\nuniform sampler2D tCaust;\nuniform float uImpactR;\nuniform float uBasinR;')
          .replace('#include <color_fragment>', `#include <color_fragment>
            {
              vec2 p = vFLoc;
              float r = length(p);
              float rN = clamp(r / max(0.3, uBasinR), 0.0, 1.0);
              float wC = sin(r * 15.0 - uTime * 5.0) * exp(-r * 0.55);
              float rip = 0.0, foam = 0.0;
              for (int k = 0; k < 4; k++) {
                float a = float(k) * 1.5707963;
                vec2 cI = vec2(cos(a), sin(a)) * uImpactR;
                float d = length(p - cI);
                rip += sin(d * 24.0 - uTime * 7.6) * exp(-d * 2.1);
                foam += exp(-pow((d - 0.13 - 0.05 * sin(uTime * 5.0 + float(k))), 2.0) * 26.0);
                foam += exp(-pow((d - 0.31 - 0.04 * cos(uTime * 4.1 - float(k))), 2.0) * 16.0) * 0.52;
              }
              vec2 n1 = texture2D(tNorm, p * 0.45 + vec2(uTime * 0.07, -uTime * 0.05)).rg * 2.0 - 1.0;
              vec2 n2 = texture2D(tNorm, p * 0.90 + vec2(-uTime * 0.06, uTime * 0.09)).rg * 2.0 - 1.0;
              vec2 nC = (n1 + n2 * 0.7) * 0.5 + normalize(p + vec2(0.0001)) * (wC * 0.18 + rip * 0.14);
              vec3 cA = texture2D(tCaust, p * 0.52 + nC * 0.09 + vec2(uTime * 0.045, uTime * 0.03)).rgb;
              vec3 cB = texture2D(tCaust, p * 0.80 - nC * 0.07 - vec2(uTime * 0.035, -uTime * 0.05)).rgb;
              float caust = pow(clamp(dot(cA * cB, vec3(0.45, 0.55, 0.45)) * 2.4, 0.0, 1.0), 1.45);
              vec3 col = mix(vec3(0.07, 0.33, 0.44), vec3(0.38, 0.76, 0.79), smoothstep(0.18, 0.96, rN));
              col += vec3(0.16, 0.34, 0.36) * caust * (0.65 + 0.35 * (1.0 - rN));
              col *= 0.94 + 0.18 * dot(nC, vec2(0.65, 0.76));
              float esp = clamp(foam * 0.78 + exp(-pow(max(0.0, r - 0.48), 2.0) * 14.0) * 0.40 + smoothstep(0.87, 0.99, rN) * 0.32, 0.0, 0.94);
              col = mix(col, vec3(0.95, 0.98, 1.0), esp);
              vec3 V = normalize(cameraPosition - vFWld);
              vec3 N = normalize(vec3(nC.x * 0.28, 1.0, nC.y * 0.28));
              float fres = 0.06 + 0.94 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.5);
              col = mix(col, vec3(0.76, 0.90, 0.98), clamp(fres * 0.70 * (1.0 - esp * 0.6), 0.0, 0.80));
              vec3 L = normalize(vec3(0.45, 0.82, 0.35));
              col += vec3(1.0, 0.97, 0.90) * pow(max(dot(reflect(-L, N), V), 0.0), 96.0) * 1.35;
              diffuseColor.rgb = col;
              diffuseColor.a = clamp(mix(0.86, 0.66, smoothstep(0.55, 0.98, rN)) + esp * 0.28 + fres * 0.16, 0.62, 0.97);
            }`);
      };
      return m;
    };

    // Shader translúcido para chorros curvos de agua cayendo: vetas de espuma con scroll rápido, bordes suaves y brillo Fresnel/especular
    const matChorro = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        { uTime: uTiempoF }
      ]),
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      fog: true,
      vertexShader: /* glsl */`
        uniform float uTime;
        varying vec2 vCUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNorm;
        #include <common>
        #include <fog_pars_vertex>
        void main() {
          vCUv = uv;
          float ondul = sin(uv.x * 24.0 - uTime * 15.0 + uv.y * 6.2831853) * 0.0035 * smoothstep(0.0, 0.25, uv.x);
          vec3 transformed = position + normal * ondul;
          vec4 wp = modelMatrix * vec4(transformed, 1.0);
          vWorldPos = wp.xyz;
          vWorldNorm = normalize(mat3(modelMatrix) * normal);
          vec4 mvPosition = viewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`
        uniform float uTime;
        varying vec2 vCUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNorm;
        #include <common>
        #include <fog_pars_fragment>
        float hashW(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noiseW(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hashW(i), hashW(i + vec2(1.0, 0.0)), f.x),
            mix(hashW(i + vec2(0.0, 1.0)), hashW(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        void main() {
          float u = vCUv.x;
          float ang = vCUv.y * 6.2831853;
          // Coordenadas periódicas alrededor del chorro para evitar costuras UV
          vec2 anillo = vec2(cos(ang), sin(ang));
          float uFlujo = u * (0.85 + 0.35 * u);

          // Scroll vertical rápido de vetas largas de espuma blanca y microburbujas acelerando al caer
          float v1 = noiseW(vec2(anillo.x * 2.4 + anillo.y * 1.9, uFlujo * 7.5 - uTime * 5.8));
          float v2 = noiseW(vec2(anillo.y * 4.2 - anillo.x * 2.8, uFlujo * 14.0 - uTime * 9.6));
          float v3 = noiseW(vec2(anillo.x * 6.5 + anillo.y * 5.2, uFlujo * 22.0 - uTime * 13.8));
          float vetas = smoothstep(0.36, 0.84, v1 * 0.52 + v2 * 0.33 + v3 * 0.15);
          float filamentos = smoothstep(0.56, 0.90, v2 * 0.60 + v3 * 0.40);
          float espumaImpacto = smoothstep(0.60, 0.99, u) * (0.45 + 0.55 * v2);

          // Bordes suaves (baja opacidad en silueta) + Fresnel y brillo especular animado
          vec3 N = normalize(vWorldNorm);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
          float bordeSuave = smoothstep(0.07, 0.60, ndv);
          float fres = pow(1.0 - ndv, 2.5) * smoothstep(0.04, 0.36, ndv);

          vec3 Npert = normalize(N + vec3((v2 - 0.5) * 0.32, (v1 - 0.5) * 0.24, (v3 - 0.5) * 0.32));
          vec3 L = normalize(vec3(0.45, 0.82, 0.35));
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(Npert, H), 0.0), 54.0) * (0.85 + 0.45 * filamentos);

          vec3 colAgua = mix(vec3(0.70, 0.88, 0.94), vec3(0.84, 0.95, 0.99), fres * 0.65);
          float mezclaEspuma = clamp(vetas * 0.64 + filamentos * 0.36 + espumaImpacto * 0.52, 0.0, 1.0);
          vec3 col = mix(colAgua, vec3(0.97, 0.99, 1.0), mezclaEspuma);
          col += vec3(1.0, 0.99, 0.95) * (spec * 0.95 + fres * 0.22);

          float extremos = smoothstep(0.0, 0.07, u) * smoothstep(1.0, 0.93, u);
          float alfaBase = 0.13 + vetas * 0.30 + filamentos * 0.16 + espumaImpacto * 0.16 + fres * 0.14 + spec * 0.22;
          float alfa = clamp(alfaBase * bordeSuave * extremos, 0.0, 0.70);
          if (alfa < 0.01) discard;

          gl_FragColor = vec4(col, alfa);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`
    });
    matChorro.uniforms.uTime = uTiempoF;
    matChorro.customProgramCacheKey = () => 'fuente-antigua-chorro-v3';

    const yAguaMain = yBase + hBorde * 0.80;
    const yAguaMid = yBase + 2.06 * tam;
    const yAguaTop = yBase + 3.12 * tam;
    const rImpMain = 1.82 * tam;
    const rImpMid = 0.94 * tam;

    // 4 surtidores de bronce + chorros parabólicos translúcidos en cada nivel
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5;
      const ca = Math.cos(a), sa = Math.sin(a);
      const spM = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * tam, 0.095 * tam, 0.30 * tam, 8), matBronceF);
      spM.position.set(ca * 1.32 * tam, yAguaMid - 0.08 * tam, sa * 1.32 * tam);
      spM.rotation.z = -ca * 1.32; spM.rotation.x = sa * 1.32;
      g.add(spM);
      const cMain = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 1.38 * tam, yAguaMid - 0.10 * tam, sa * 1.38 * tam),
        new THREE.Vector3(ca * 1.62 * tam, yAguaMid - 0.22 * tam, sa * 1.62 * tam),
        new THREE.Vector3(ca * (rImpMain - 0.03 * tam), (yAguaMid + yAguaMain) * 0.50, sa * (rImpMain - 0.03 * tam)),
        new THREE.Vector3(ca * rImpMain, yAguaMain - 0.02 * tam, sa * rImpMain)
      ]);
      const mChMain = new THREE.Mesh(new THREE.TubeGeometry(cMain, 20, 0.044 * tam, 10, false), matChorro);
      mChMain.renderOrder = 2;
      g.add(mChMain);

      const a2 = a + Math.PI * 0.25;
      const ca2 = Math.cos(a2), sa2 = Math.sin(a2);
      const spT = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * tam, 0.072 * tam, 0.22 * tam, 8), matBronceF);
      spT.position.set(ca2 * 0.76 * tam, yAguaTop - 0.05 * tam, sa2 * 0.76 * tam);
      spT.rotation.z = -ca2 * 1.3; spT.rotation.x = sa2 * 1.3;
      g.add(spT);
      const cMid = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca2 * 0.80 * tam, yAguaTop - 0.06 * tam, sa2 * 0.80 * tam),
        new THREE.Vector3(ca2 * 0.90 * tam, yAguaTop - 0.24 * tam, sa2 * 0.90 * tam),
        new THREE.Vector3(ca2 * rImpMid, yAguaMid - 0.02 * tam, sa2 * rImpMid)
      ]);
      const mChMid = new THREE.Mesh(new THREE.TubeGeometry(cMid, 16, 0.028 * tam, 10, false), matChorro);
      mChMid.renderOrder = 2;
      g.add(mChMid);

      const cTop = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, yBase + 4.08 * tam, 0),
        new THREE.Vector3(ca * 0.20 * tam, yBase + 4.52 * tam, sa * 0.20 * tam),
        new THREE.Vector3(ca * 0.44 * tam, yBase + 3.96 * tam, sa * 0.44 * tam),
        new THREE.Vector3(ca * 0.50 * tam, yAguaTop - 0.02 * tam, sa * 0.50 * tam)
      ]);
      const mChTop = new THREE.Mesh(new THREE.TubeGeometry(cTop, 16, 0.024 * tam, 10, false), matChorro);
      mChTop.renderOrder = 2;
      g.add(mChTop);
    }

    // Espejos de agua PBR realistas en las 3 pilas
    const gAguaMain = new THREE.CircleGeometry(rPila - 0.34 * tam, 32);
    gAguaMain.rotateX(-Math.PI * 0.5);
    const mAguaMain = new THREE.Mesh(gAguaMain, crearMatAguaFuente(rImpMain, rPila - 0.34 * tam));
    mAguaMain.position.y = yAguaMain; g.add(mAguaMain);

    const matAguaTaza = crearMatAguaFuente(rImpMid, 1.18 * tam);
    const gAguaMid = new THREE.CircleGeometry(1.18 * tam, 24);
    gAguaMid.rotateX(-Math.PI * 0.5);
    const mAguaMid = new THREE.Mesh(gAguaMid, matAguaTaza);
    mAguaMid.position.y = yAguaMid; g.add(mAguaMid);

    const gAguaTop = new THREE.CircleGeometry(0.66 * tam, 20);
    gAguaTop.rotateX(-Math.PI * 0.5);
    const mAguaTop = new THREE.Mesh(gAguaTop, matAguaTaza);
    mAguaTop.position.y = yAguaTop; g.add(mAguaTop);

    // Salpicaduras suaves tipo neblina/espuma fina en los 4 impactos + taza media + corona superior
    const nGotas = 144;
    const posG = new Float32Array(nGotas * 3);
    const escG = new Float32Array(nGotas);
    const alfG = new Float32Array(nGotas);
    const metaG = [];
    for (let i = 0; i < nGotas; i++) {
      const esCorona = i >= 112;
      const esMid = !esCorona && i >= 88;
      const cano = i % 4;
      const aC = cano * Math.PI * 0.5 + (esMid ? Math.PI * 0.25 : 0);
      const rObj = esCorona ? 0 : (esMid ? rImpMid : rImpMain);
      metaG.push({
        esCorona,
        esMid,
        cx: Math.cos(aC) * rObj,
        cz: Math.sin(aC) * rObj,
        a: rnd() * Math.PI * 2,
        spd: (esCorona ? (0.30 + rnd() * 0.28) : esMid ? (0.20 + rnd() * 0.24) : (0.28 + rnd() * 0.42)) * tam,
        vY: (esCorona ? (0.95 + rnd() * 0.52) : esMid ? (0.48 + rnd() * 0.34) : (0.62 + rnd() * 0.48)) * tam,
        fase: rnd(),
        vel: 0.78 + rnd() * 0.46,
        tamRel: (esCorona ? 0.85 : esMid ? 0.72 : 1.05) * (0.78 + rnd() * 0.48)
      });
    }
    const geoG = new THREE.BufferGeometry();
    geoG.setAttribute('position', new THREE.BufferAttribute(posG, 3));
    geoG.setAttribute('aEscala', new THREE.BufferAttribute(escG, 1));
    geoG.setAttribute('aAlfa', new THREE.BufferAttribute(alfG, 1));
    const matG = new THREE.PointsMaterial({
      color: '#eef8fc', size: 0.44 * tam, map: texturaSalpicaduraSuave(),
      transparent: true, opacity: 0.34, depthWrite: false, sizeAttenuation: true
    });
    matG.customProgramCacheKey = () => 'fuente-salpicadura-suave-v1';
    matG.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute float aEscala;\nattribute float aAlfa;\nvarying float vAlfa;\n' + sh.vertexShader
        .replace('gl_PointSize = size;', 'gl_PointSize = size * aEscala;\n\tvAlfa = aAlfa;');
      sh.fragmentShader = 'varying float vAlfa;\n' + sh.fragmentShader
        .replace('#include <map_particle_fragment>', `#include <map_particle_fragment>
          {
            vec2 dp = gl_PointCoord - 0.5;
            float rr = length(dp) * 2.0;
            float soft = pow(max(0.0, 1.0 - rr), 1.85) * smoothstep(1.0, 0.22, rr);
            diffuseColor.a *= soft * vAlfa;
          }`);
    };
    ptsAgua = new THREE.Points(geoG, matG);
    ptsAgua.frustumCulled = false;
    ptsAgua.renderOrder = 3;
    aguaMeta = { metaG, yTop: yBase + 4.06 * tam, yAguaTop, yAguaMid, yAgua: yAguaMain, uTiempoF };
    g.add(ptsAgua);
  }

  let pulso = 0;
  g.userData.esMonolito = true;
  g.userData.monolitoEstado = {
    id: el.id,
    nombre: el.nombre || (estilo === 'fuente_antigua' ? 'Fuente antigua' : estilo === 'estatua_guardian' ? 'Estatua del guardián' : 'Monolito ancestral'),
    estilo,
    radioInteraccion: (estilo === 'menhir_circulo' ? 5.8 : 4.2) * Math.max(0.85, tam * 0.85)
  };
  g.userData.activarBendicion = () => { pulso = 1.0; };

  g.userData.animar = (t, dt) => {
    const step = clamp(dt || 0.016, 0.001, 0.08);
    if (pulso > 0) pulso = Math.max(0, pulso - step * 0.85);
    matRuna.emissiveIntensity = 1.65 + 0.5 * Math.sin(t * 2.4) + pulso * 3.8;
    if (cristalTop) {
      cristalTop.rotation.y = t * (1.2 + pulso * 3.5);
      if (estilo === 'obelisco_runico') {
        cristalTop.position.y = (1.0 + 5.4 + 1.65) * tam + Math.sin(t * 2.1) * 0.22 * tam;
      }
    }
    if (luzM) {
      const iL = 13 + 3 * Math.sin(t * 2.5) + pulso * 22;
      luzM.userData.intensidadBase = iL;
      if (luzM.visible) luzM.intensity = iL;
    }
    if (ptsAgua && aguaMeta) {
      if (aguaMeta.uTiempoF) aguaMeta.uTiempoF.value = t;
      const arr = ptsAgua.geometry.attributes.position.array;
      const escArr = ptsAgua.geometry.attributes.aEscala && ptsAgua.geometry.attributes.aEscala.array;
      const alfArr = ptsAgua.geometry.attributes.aAlfa && ptsAgua.geometry.attributes.aAlfa.array;
      const { metaG, yTop, yAguaTop, yAguaMid, yAgua } = aguaMeta;
      for (let i = 0; i < metaG.length; i++) {
        const m = metaG[i];
        const u = (m.fase + t * m.vel) % 1;
        const y0 = m.esCorona ? yTop : m.esMid ? (yAguaMid + 0.03 * tam) : (yAgua + 0.04 * tam);
        const yMin = m.esCorona ? yAguaTop : m.esMid ? yAguaMid : yAgua;
        const gAcc = (m.esCorona ? 1.85 : m.esMid ? 1.35 : 1.45) * tam;
        const rH = m.spd * (0.22 + 0.78 * Math.sqrt(u));
        arr[i * 3] = m.cx + Math.cos(m.a) * rH;
        arr[i * 3 + 1] = Math.max(yMin + 0.02 * tam, y0 + m.vY * u - 0.5 * gAcc * u * u);
        arr[i * 3 + 2] = m.cz + Math.sin(m.a) * rH;
        if (escArr) escArr[i] = m.tamRel * (0.62 + 1.25 * u);
        if (alfArr) alfArr[i] = Math.sin(u * Math.PI) * (1.0 - 0.30 * u);
      }
      ptsAgua.geometry.attributes.position.needsUpdate = true;
      if (ptsAgua.geometry.attributes.aEscala) ptsAgua.geometry.attributes.aEscala.needsUpdate = true;
      if (ptsAgua.geometry.attributes.aAlfa) ptsAgua.geometry.attributes.aAlfa.needsUpdate = true;
    }
  };
  g.userData.animar(0, 0.016);

  return g;
}


// ---------------------------------------------------------------------------
// 14. MOLINOS DE VIENTO MEDIEVALES Y NORIAS DE AGUA ANIMADAS PBR
// ---------------------------------------------------------------------------
export function crearMolinoReal(el, ctx) {
  const p = el.props || {};
  const g = new THREE.Group();
  const rnd = crearRnd(((p.semilla || 1) * 4111 + 53) | 0);
  const estilo = p.estilo || 'viento';
  const alto = clamp(p.alto || 12.5, 4.5, 22);
  const radioAspas = clamp(p.radioAspas || 5.6, 2.0, 9.5);
  const velocidad = clamp(p.velocidad == null ? 1.0 : p.velocidad, 0.05, 3.0);
  const piedraId = p.piedraPolyHaven || 'medieval_blocks_05';

  const matPiedra = crearMaterialPolyHaven(piedraId, { roughness: 0.90, normalScale: 1.35, fallbackCategoria: 'roca' });
  const matPiedraOsc = crearMaterialPolyHaven(piedraId, { roughness: 0.94, normalScale: 1.4, color: new THREE.Color('#a8a39a'), fallbackCategoria: 'roca' });
  const matMadera = crearMaterialPolyHaven('dark_wood', { roughness: 0.86, normalScale: 1.2, fallbackCategoria: 'madera' });
  const matMaderaClara = crearMaterialPolyHaven('dark_wood', { roughness: 0.84, normalScale: 1.1, color: new THREE.Color('#b68c5e'), fallbackCategoria: 'madera' });
  const matHierro = new THREE.MeshStandardMaterial({ color: '#333840', metalness: 0.78, roughness: 0.46 });

  if (estilo === 'viento') {
    // Torre troncocónica de piedra medieval + techo cónico de madera + 4 aspas enteladas giratorias
    const rBase = clamp(alto * 0.27, 2.1, 4.4);
    const rTop = rBase * 0.66;
    const hTorre = alto * 0.76;

    // Cimiento profundo para terrenos con ladera
    const cim = new THREE.Mesh(prepararGeoDetalle(new THREE.CylinderGeometry(rBase * 1.08, rBase * 1.18, 2.4, 12), 2.4), matPiedraOsc);
    cim.position.y = -0.8; cim.receiveShadow = true; g.add(cim);

    // Torre principal
    const torre = new THREE.Mesh(prepararGeoDetalle(new THREE.CylinderGeometry(rTop, rBase, hTorre, 12), 2.5), matPiedra);
    torre.position.y = hTorre * 0.5;
    torre.castShadow = true; torre.receiveShadow = true;
    g.add(torre);

    // Puerta medieval con dintel de piedra en el lado +Z
    const marcoP = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(1.75, 2.45, 0.72), 1.4), matPiedraOsc);
    marcoP.position.set(0, 1.22, rBase * 0.86);
    marcoP.castShadow = true; g.add(marcoP);
    const hojaP = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(1.28, 2.12, 0.16), 1.0), matMadera);
    hojaP.position.set(0, 1.08, rBase * 0.86 + 0.34);
    g.add(hojaP);

    // Ventanas con postigos de madera en dos alturas
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5 + Math.PI * 0.25;
      const yV = hTorre * (k % 2 === 0 ? 0.44 : 0.68);
      const rV = rBase + (rTop - rBase) * (yV / hTorre);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.05, 0.25), matMadera);
      vent.position.set(Math.sin(a) * (rV - 0.04), yV, Math.cos(a) * (rV - 0.04));
      vent.rotation.y = a;
      g.add(vent);
    }

    // Galería / cornisa de madera con canes y vigas bajo el alero
    const galeria = new THREE.Mesh(prepararGeoDetalle(new THREE.CylinderGeometry(rTop * 1.16, rTop * 1.08, 0.45, 16), 1.8), matMadera);
    galeria.position.y = hTorre + 0.16; galeria.castShadow = true; galeria.receiveShadow = true; g.add(galeria);

    // Tejado cónico medieval PBR con pizarra/teja de Poly Haven, UVs cónicos en metros, alero volado, cabrios, buhardilla y veleta
    const tejadoId = p.tejadoPolyHaven || 'roof_slates_02';
    const matTecho = crearMaterialPolyHaven(tejadoId, {
      roughness: 0.84, normalScale: 1.5, fallbackCategoria: 'tejado'
    });
    const hCono = alto * 0.30;
    const rAlero = rTop * 1.32;
    const yBaseTecho = hTorre + 0.32;

    const uvCono = (geo, rBaseC, hC, escalaU) => {
      const pos = geo.attributes.position;
      const uv = new Float32Array(pos.count * 2);
      const col = new Float32Array(pos.count * 3);
      const perim = Math.PI * 2 * rBaseC;
      const hip = Math.hypot(rBaseC, hC);
      const sc = Math.max(0.8, escalaU || 1.8);
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
        const ang = Math.atan2(px, pz);
        const u = ((ang / (Math.PI * 2)) + 0.5) * (perim / sc);
        const v = ((py + hC * 0.5) / hC) * (hip / sc);
        uv[i * 2] = u; uv[i * 2 + 1] = v;
        const osc = 0.80 + 0.22 * clamp((py + hC * 0.5) / hC, 0, 1);
        col[i * 3] = osc; col[i * 3 + 1] = osc * 0.99; col[i * 3 + 2] = osc * 0.97;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv), 2));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return geo;
    };

    // Faldón inferior acampanado del alero (perfil medieval ligeramente curvado)
    const hFaldon = hCono * 0.32;
    const geoFaldon = uvCono(new THREE.CylinderGeometry(rAlero * 0.78, rAlero, hFaldon, 16, 1, false), rAlero, hFaldon, 1.75);
    const faldon = new THREE.Mesh(geoFaldon, matTecho);
    faldon.position.y = yBaseTecho + hFaldon * 0.5;
    faldon.castShadow = true; faldon.receiveShadow = true;
    g.add(faldon);

    // Cono superior principal con hiladas de pizarra/teja PBR
    const hConoSup = hCono * 0.78;
    const geoCono = uvCono(new THREE.ConeGeometry(rAlero * 0.80, hConoSup, 16, 3), rAlero * 0.80, hConoSup, 1.75);
    const techo = new THREE.Mesh(geoCono, matTecho);
    techo.position.y = yBaseTecho + hFaldon + hConoSup * 0.5 - 0.06;
    techo.castShadow = true; techo.receiveShadow = true;
    g.add(techo);

    // Aro de remate de madera y 12 cabrios/ménsulas bajo el alero
    const aroAlero = new THREE.Mesh(new THREE.TorusGeometry(rAlero * 0.97, 0.11, 6, 16), matMadera);
    aroAlero.rotation.x = Math.PI * 0.5;
    aroAlero.position.y = yBaseTecho + 0.04;
    g.add(aroAlero);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const cabrio = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, rTop * 0.42), matMadera);
      cabrio.position.set(Math.sin(a) * (rTop * 1.12), yBaseTecho - 0.05, Math.cos(a) * (rTop * 1.12));
      cabrio.rotation.set(0.32, a, 0);
      g.add(cabrio);
    }

    // Remate metálico de cumbrera + aguja y veleta medieval en la cúspide
    const yPunta = yBaseTecho + hFaldon + hConoSup - 0.06;
    const capMetal = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.55, 8), matHierro);
    capMetal.position.y = yPunta - 0.12;
    g.add(capMetal);
    const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.25, 6), matHierro);
    mastil.position.y = yPunta + 0.62;
    g.add(mastil);
    const veleta = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.20, 0.04), matHierro);
    veleta.position.set(0.18, yPunta + 0.96, 0);
    g.add(veleta);

    // Eje horizontal de roble sobresaliendo hacia +Z + rotor con 4 aspas de celosía y tela cruda
    const yEje = hTorre + 0.58;
    const zEje = rTop * 1.28;
    const eje = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, rTop * 1.45, 10), matMadera);
    eje.rotation.x = Math.PI * 0.5;
    eje.position.set(0, yEje, rTop * 0.68);
    eje.castShadow = true; g.add(eje);

    const pivAspas = new THREE.Group();
    pivAspas.position.set(0, yEje, zEje);
    const buje = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.52, 10), matHierro);
    buje.rotation.x = Math.PI * 0.5;
    pivAspas.add(buje);

    const matLona = new THREE.MeshStandardMaterial({
      color: '#ece2cc', roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide
    });
    const rA = Math.min(radioAspas, yEje - 0.85);
    for (let i = 0; i < 4; i++) {
      const aspa = new THREE.Group();
      aspa.rotation.z = i * Math.PI * 0.5;
      // Larguero maestro
      const palo = new THREE.Mesh(new THREE.BoxGeometry(0.20, rA, 0.16), matMaderaClara);
      palo.position.set(0, rA * 0.5, 0);
      palo.castShadow = true;
      aspa.add(palo);
      // Bastidor de tela ligeramente ladeado (ángulo aerodinámico)
      const telaGrp = new THREE.Group();
      telaGrp.rotation.y = 0.16;
      const wTela = clamp(rA * 0.24, 0.72, 1.45);
      const lTela = rA * 0.76;
      const tela = new THREE.Mesh(new THREE.PlaneGeometry(wTela, lTela), matLona);
      tela.position.set(wTela * 0.52, rA * 0.58, 0.04);
      tela.castShadow = true;
      telaGrp.add(tela);
      // Travesaños de celosía de madera
      for (let t = 0; t < 5; t++) {
        const yT = rA * (0.24 + t * 0.17);
        const trav = new THREE.Mesh(new THREE.BoxGeometry(wTela * 1.05, 0.08, 0.08), matMaderaClara);
        trav.position.set(wTela * 0.52, yT, 0.02);
        telaGrp.add(trav);
      }
      aspa.add(telaGrp);
      pivAspas.add(aspa);
    }
    pivAspas.userData.movil = true; // gira (js/unir-piezas.js)
    g.add(pivAspas);

    g.userData.animar = (t) => {
      pivAspas.rotation.z = -t * 0.72 * velocidad;
    };
    g.userData.animar(0);
  } else {
    // 'noria': Molino hidráulico de ribera con caseta de piedra/madera, tejado a dos aguas PBR, rueda de paletas y gotas
    const rRueda = clamp(radioAspas * 0.52, 1.8, 4.4);
    const wCaseta = rRueda * 1.55;
    const hCaseta = Math.max(3.8, rRueda * 1.55);
    const dCaseta = rRueda * 1.35;
    const xCasa = -wCaseta * 0.45;

    // Cimiento de piedra anclado al talud del río
    const cim = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(wCaseta * 1.06, 2.2, dCaseta * 1.06), 2.0), matPiedraOsc);
    cim.position.set(xCasa, -1.0, 0); cim.receiveShadow = true; g.add(cim);

    // Caseta del molino junto al cauce
    const cuerpo = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(wCaseta, hCaseta, dCaseta), 2.0), matPiedra);
    cuerpo.position.set(xCasa, hCaseta * 0.5, 0);
    cuerpo.castShadow = true; cuerpo.receiveShadow = true;
    g.add(cuerpo);

    // Puerta y ventanuco de madera en la caseta
    const puertaC = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(1.05, 2.0, 0.16), 1.0), matMadera);
    puertaC.position.set(xCasa, 1.02, dCaseta * 0.5 + 0.05);
    g.add(puertaC);

    // Tejado a dos aguas PBR (teja de barro o pizarra Poly Haven) con hastiales triangulares, cumbrera, aleros y chimenea
    const tejadoId = p.tejadoPolyHaven || 'clay_roof_tiles_02';
    const matTecho = crearMaterialPolyHaven(tejadoId, {
      roughness: 0.85, normalScale: 1.5, fallbackCategoria: 'tejado'
    });
    const hTej = rRueda * 0.78;
    const voladoX = 0.52;
    const voladoZ = 0.48;
    const medioW = wCaseta * 0.5 + voladoX;
    const largoFaldon = Math.hypot(medioW, hTej);
    const angTej = Math.atan2(hTej, medioW);
    const largoZ = dCaseta + voladoZ * 2;

    // Dos faldones inclinados con textura PBR en metros reales
    for (const sgn of [-1, 1]) {
      const geoF = prepararGeoDetalle(new THREE.BoxGeometry(largoFaldon, 0.24, largoZ), 1.7, 0.96);
      const fal = new THREE.Mesh(geoF, matTecho);
      fal.position.set(xCasa + sgn * (medioW * 0.5 - 0.06), hCaseta + hTej * 0.5, 0);
      fal.rotation.z = -sgn * angTej;
      fal.castShadow = true; fal.receiveShadow = true;
      g.add(fal);
      // Tablón de alero / fascia lateral de madera
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, largoZ + 0.06), matMadera);
      fascia.position.set(xCasa + sgn * (medioW + 0.02), hCaseta - 0.02, 0);
      g.add(fascia);
    }

    // Hastiales triangulares de piedra cerrando los testeros delantero (+Z) y trasero (-Z)
    const formaTri = new THREE.Shape();
    formaTri.moveTo(-wCaseta * 0.5, 0);
    formaTri.lineTo(wCaseta * 0.5, 0);
    formaTri.lineTo(0, hTej);
    formaTri.closePath();
    const geoHastial = prepararGeoDetalle(new THREE.ExtrudeGeometry(formaTri, { depth: dCaseta * 0.99, bevelEnabled: false }), 2.0, 0.92);
    geoHastial.translate(0, 0, -dCaseta * 0.495);
    const hastial = new THREE.Mesh(geoHastial, matPiedra);
    hastial.position.set(xCasa, hCaseta - 0.02, 0);
    hastial.castShadow = true; hastial.receiveShadow = true;
    g.add(hastial);

    // Viga cumbrera de roble + correas sobresaliendo en los testeros
    const cumbrera = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(0.32, 0.34, largoZ + 0.16), 1.2), matMadera);
    cumbrera.position.set(xCasa, hCaseta + hTej + 0.05, 0);
    cumbrera.castShadow = true;
    g.add(cumbrera);
    for (const sz of [-1, 1]) {
      for (const sx of [-1, 1]) {
        const tablaH = new THREE.Mesh(new THREE.BoxGeometry(largoFaldon + 0.12, 0.24, 0.14), matMadera);
        tablaH.position.set(xCasa + sx * (medioW * 0.5 - 0.06), hCaseta + hTej * 0.5 - 0.04, sz * (largoZ * 0.5 - 0.04));
        tablaH.rotation.z = -sx * angTej;
        g.add(tablaH);
      }
    }

    // Chimenea rústica de piedra asomando por la vertiente opuesta a la noria
    const chim = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(0.75, 1.75, 0.75), 1.2), matPiedraOsc);
    chim.position.set(xCasa - wCaseta * 0.22, hCaseta + hTej * 0.78, -dCaseta * 0.22);
    chim.castShadow = true;
    g.add(chim);
    const remChim = new THREE.Mesh(prepararGeoDetalle(new THREE.BoxGeometry(0.92, 0.18, 0.92), 1.0), matPiedraOsc);
    remChim.position.set(xCasa - wCaseta * 0.22, hCaseta + hTej * 0.78 + 0.92, -dCaseta * 0.22);
    g.add(remChim);

    // Bastidor exterior y eje que sujeta la noria sobre el agua (+X)
    const xRueda = wCaseta * 0.28 + 0.55;
    const yRueda = rRueda * 0.72;
    const anchoRueda = clamp(rRueda * 0.42, 0.85, 1.75);
    const eje = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, anchoRueda + 1.4, 10), matHierro);
    eje.rotation.z = Math.PI * 0.5;
    eje.position.set(xRueda - 0.35, yRueda, 0);
    g.add(eje);

    // Pilote de soporte exterior
    const pilote = new THREE.Mesh(new THREE.BoxGeometry(0.32, yRueda + 2.2, 0.32), matMadera);
    pilote.position.set(xRueda + anchoRueda * 0.5 + 0.28, (yRueda - 1.6) * 0.5 + 0.5, 0);
    pilote.castShadow = true; g.add(pilote);

    // Rueda hidráulica con doble aro, radios y 12 paletas de roble
    const pivRueda = new THREE.Group();
    pivRueda.position.set(xRueda, yRueda, 0);
    for (const sx of [-anchoRueda * 0.46, anchoRueda * 0.46]) {
      const aro = new THREE.Mesh(new THREE.TorusGeometry(rRueda * 0.86, 0.13, 8, 24), matMadera);
      aro.rotation.y = Math.PI * 0.5;
      aro.position.x = sx;
      aro.castShadow = true;
      pivRueda.add(aro);
      const aroInt = new THREE.Mesh(new THREE.TorusGeometry(rRueda * 0.52, 0.08, 6, 18), matHierro);
      aroInt.rotation.y = Math.PI * 0.5;
      aroInt.position.x = sx;
      pivRueda.add(aroInt);
    }
    for (let i = 0; i < 6; i++) {
      const radio = new THREE.Mesh(new THREE.BoxGeometry(anchoRueda * 0.96, rRueda * 1.72, 0.15), matMaderaClara);
      radio.rotation.x = (i / 6) * Math.PI;
      radio.castShadow = true;
      pivRueda.add(radio);
    }
    const nPalas = 12;
    for (let i = 0; i < nPalas; i++) {
      const a = (i / nPalas) * Math.PI * 2;
      const pala = new THREE.Mesh(new THREE.BoxGeometry(anchoRueda * 1.05, 0.10, rRueda * 0.36), matMaderaClara);
      pala.position.set(0, Math.sin(a) * rRueda * 0.90, Math.cos(a) * rRueda * 0.90);
      pala.rotation.x = -a + 0.28;
      pala.castShadow = true;
      pivRueda.add(pala);
    }
    pivRueda.userData.movil = true; // gira (js/unir-piezas.js)
    g.add(pivRueda);

    // Gotas y espuma cayendo de las palas ascendentes de la noria
    const nGotas = 48;
    const posG = new Float32Array(nGotas * 3);
    const metaG = [];
    for (let i = 0; i < nGotas; i++) {
      metaG.push({ fase: rnd(), xOff: (rnd() - 0.5) * anchoRueda, aStart: 0.25 + rnd() * 1.45, vel: 0.75 + rnd() * 0.55 });
    }
    const geoG = new THREE.BufferGeometry();
    geoG.setAttribute('position', new THREE.BufferAttribute(posG, 3));
    const matG = new THREE.PointsMaterial({
      color: '#d9f4ff', size: 0.24, map: texturaGotaSalpicadura(),
      transparent: true, opacity: 0.82, depthWrite: false
    });
    const ptsG = new THREE.Points(geoG, matG);
    g.add(ptsG);

    g.userData.animar = (t) => {
      pivRueda.rotation.x = t * 0.85 * velocidad;
      const arr = geoG.attributes.position.array;
      for (let i = 0; i < nGotas; i++) {
        const m = metaG[i];
        const u = (m.fase + t * m.vel * velocidad) % 1;
        const y0 = yRueda + Math.sin(m.aStart) * rRueda * 0.88;
        const z0 = Math.cos(m.aStart) * rRueda * 0.88;
        arr[i * 3] = xRueda + m.xOff;
        arr[i * 3 + 1] = y0 - u * u * (rRueda * 1.35);
        arr[i * 3 + 2] = z0 - u * 0.35;
      }
      geoG.attributes.position.needsUpdate = true;
    };
    g.userData.animar(0);
  }

  return g;
}







