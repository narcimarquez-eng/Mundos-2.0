// Puentes colgantes y viaductos enanos 3D transitables (sincronizados con MundoSDK)
import * as THREE from 'three';
import { geoRocaForma } from '../rocas.js';
import { crearMaterialPolyHaven } from '../fotorrealismo.js';
import { E, clamp, crearRnd, prepararGeoPuerta, _prepararGeoTubo, _crearMaterialMetalForjado } from './comun.js';
import { construirModeloAntorcha } from './fuego.js';

// ============================================================================
// 5. PUENTE COLGANTE Y VIADUCTO TRANSITABLE (cuerda, piedra enana, hierro)
//    Tablero curvo real (catenaria / arco) sincronizado con MundoSDK.
// ============================================================================

export function flechaEfectivaPuente(estilo, largo, flecha) {
  const L = clamp(largo || 22, 6, 120);
  if (estilo === 'piedra_enana') {
    return -clamp(Math.abs(flecha == null ? 1.2 : flecha), 0.1, Math.min(3.2, L * 0.12)) * 0.55;
  }
  return clamp(flecha == null ? 1.8 : Math.abs(flecha), 0.15, Math.min(6.5, L * 0.22));
}

export function perfilPuenteColgante(largo, flechaEff, lz) {
  const L = Math.max(4, largo || 22);
  const halfL = L * 0.5;
  if (Math.abs(lz) > halfL + 0.5) return null;
  const u = clamp((lz + halfL) / L, 0, 1);
  const y = -4 * flechaEff * u * (1 - u);
  const pendiente = (-4 * flechaEff * (1 - 2 * u)) / L;
  return { y, u, pendiente };
}

export function crearPuenteColganteReal(el, ctx) {
  const p = el.props || {};
  const estilo = p.estilo || 'cuerda';
  const ancho = clamp(p.ancho || 3.4, 1.8, 12);
  const largo = clamp(p.largo || 22, 6, 120);
  const flechaEff = flechaEfectivaPuente(estilo, largo, p.flecha);
  const semilla = p.semilla || 1;
  const rnd = crearRnd(semilla * 131 + 17);
  const halfW = ancho * 0.5;
  const halfL = largo * 0.5;
  const esPiedra = estilo === 'piedra_enana';
  const esHierro = estilo === 'hierro';

  const g = new THREE.Group();
  g.name = 'PuenteColgante_' + estilo;

  const idMaderaPH = p.maderaPolyHaven || 'dark_wood';
  const idPiedraPH = p.piedraPolyHaven || (esPiedra ? 'medieval_blocks_05' : (esHierro ? 'rustic_stone_wall_02' : 'stone_wall'));

  const matPiedra = crearMaterialPolyHaven(idPiedraPH, {
    vertexColors: true,
    color: esHierro ? '#9a9fa8' : '#d2cec6',
    roughness: 0.92,
    normalScale: 1.6,
    aoMapIntensity: 0.88,
    fallbackCategoria: 'piedra'
  });
  const matPiedraOsc = crearMaterialPolyHaven('rock_wall_04', {
    vertexColors: true,
    color: '#88847e',
    roughness: 0.94,
    normalScale: 1.7,
    aoMapIntensity: 0.90,
    fallbackCategoria: 'roca'
  });
  const matMadera = crearMaterialPolyHaven(idMaderaPH, {
    vertexColors: true,
    color: '#c2a684',
    roughness: 0.86,
    normalScale: 1.45,
    aoMapIntensity: 0.85,
    fallbackCategoria: 'madera'
  });
  const matHierro = _crearMaterialMetalForjado('hierro');
  const matBronce = _crearMaterialMetalForjado(esPiedra ? 'bronce' : 'mithril');
  const matCuerda = _crearMaterialMetalForjado(esHierro ? 'hierro' : 'cuerda');

  const hTorre = clamp(largo * 0.16, 2.8, 6.2);
  const animAntorchas = [];

  // 1) Estribos de anclaje en ambas orillas (z = ±halfL), profundamente hincados en el terreno
  for (const extremo of [-1, 1]) {
    const zEstribo = extremo * (halfL + 1.05);
    const estribo = new THREE.Mesh(
      prepararGeoPuerta(new THREE.BoxGeometry(ancho + 1.8, 3.6, 2.3), 2.4, 0.86, -1.6, 5.0, semilla + extremo * 3),
      matPiedra
    );
    estribo.position.set(0, -1.65, zEstribo);
    estribo.castShadow = true; estribo.receiveShadow = true;
    g.add(estribo);

    // Losa de acceso ligeramente en rampa para empalmar con el terreno sin escalón
    const rampaAcc = new THREE.Mesh(
      prepararGeoPuerta(new THREE.BoxGeometry(ancho + 0.5, 0.28, 1.8), 2.0, 0.90, 0.0, 3.0, semilla + extremo * 5),
      esPiedra ? matPiedra : matMadera
    );
    rampaAcc.position.set(0, -0.08, extremo * (halfL + 1.7));
    rampaAcc.rotation.x = extremo * 0.09;
    rampaAcc.castShadow = true; rampaAcc.receiveShadow = true;
    g.add(rampaAcc);

    // Rocas de apoyo natural al pie de cada estribo
    for (let k = 0; k < 4; k++) {
      const ladoR = k % 2 === 0 ? -1 : 1;
      const sc = 0.65 + rnd() * 0.55;
      const geoR = prepararGeoPuerta(geoRocaForma(k % 2 === 0 ? 'bloque' : 'losa', k % 3).clone(), 1.8, 0.78, -0.5, 3.5, semilla + 40 + k + extremo * 7);
      const rM = new THREE.Mesh(geoR, matPiedraOsc);
      rM.position.set(
        ladoR * (halfW + 0.75 + rnd() * 0.65),
        -0.45 - rnd() * 0.45,
        zEstribo + (rnd() - 0.5) * 1.6
      );
      rM.scale.set(sc * 1.15, sc * 0.72, sc);
      rM.rotation.y = rnd() * Math.PI * 2;
      rM.castShadow = true; rM.receiveShadow = true;
      g.add(rM);
    }

    // Torres / pilones de suspensión o pilastras monumentales de entrada
    if (esPiedra) {
      for (const lado of [-1, 1]) {
        const px = lado * (halfW + 0.44);
        const pil = new THREE.Mesh(
          prepararGeoPuerta(new THREE.BoxGeometry(0.92, 2.35, 1.05), 1.8, 0.92, 1.0, 4.0, semilla + 11 + lado),
          matPiedra
        );
        pil.position.set(px, 0.95, extremo * (halfL + 0.35));
        pil.castShadow = true; pil.receiveShadow = true;
        g.add(pil);

        const cap = new THREE.Mesh(
          prepararGeoPuerta(new THREE.BoxGeometry(1.08, 0.24, 1.22), 1.4, 0.96, 2.1, 4.0, semilla + 12),
          matBronce
        );
        cap.position.set(px, 2.22, extremo * (halfL + 0.35));
        cap.castShadow = true; cap.receiveShadow = true;
        g.add(cap);
      }
    } else {
      const zPilon = extremo * (halfL + 0.18);
      for (const lado of [-1, 1]) {
        const px = lado * (halfW + 0.22);
        // Base de piedra del pilón
        const baseP = new THREE.Mesh(
          prepararGeoPuerta(new THREE.BoxGeometry(0.66, 0.85, 0.66), 1.5, 0.85, 0.3, hTorre, semilla + 14),
          matPiedra
        );
        baseP.position.set(px, 0.32, zPilon);
        baseP.castShadow = true; baseP.receiveShadow = true;
        g.add(baseP);

        // Poste vertical (madera maciza o torreón metálico forjado)
        const geoPoste = esHierro
          ? new THREE.BoxGeometry(0.36, hTorre, 0.36)
          : new THREE.CylinderGeometry(0.15, 0.21, hTorre, 10);
        const poste = new THREE.Mesh(
          prepararGeoPuerta(geoPoste, 1.5, 0.92, hTorre * 0.5, hTorre + 1, semilla + 16 + lado),
          esHierro ? matHierro : matMadera
        );
        poste.position.set(px, hTorre * 0.5 + 0.05, zPilon);
        poste.castShadow = true; poste.receiveShadow = true;
        g.add(poste);

        // Casquillo metálico superior para guiar el cable
        const guia = new THREE.Mesh(
          prepararGeoPuerta(new THREE.BoxGeometry(0.42, 0.24, 0.48), 1.0, 0.94, hTorre, hTorre + 1, semilla + 18),
          matHierro
        );
        guia.position.set(px, hTorre - 0.14, zPilon);
        guia.castShadow = true; guia.receiveShadow = true;
        g.add(guia);

        // Tirante trasero de anclaje al suelo (cable diagonal hasta un bolardo de piedra)
        const zAncla = extremo * (halfL + 3.4);
        const bolardo = new THREE.Mesh(
          prepararGeoPuerta(new THREE.BoxGeometry(0.68, 0.85, 0.68), 1.4, 0.84, 0.2, 3.0, semilla + 22),
          matPiedraOsc
        );
        bolardo.position.set(px, -0.05, zAncla);
        bolardo.castShadow = true; bolardo.receiveShadow = true;
        g.add(bolardo);

        const curvaAncla = new THREE.LineCurve3(
          new THREE.Vector3(px, hTorre - 0.16, zPilon),
          new THREE.Vector3(px, 0.28, zAncla)
        );
        const cableAncla = new THREE.Mesh(
          _prepararGeoTubo(new THREE.TubeGeometry(curvaAncla, 8, esHierro ? 0.065 : 0.055, 7, false), 14, 0.92),
          matCuerda
        );
        cableAncla.castShadow = true;
        g.add(cableAncla);
      }

      // Travesaño superior uniendo ambos postes (siempre por encima de 3.2 m de gálibo si la torre es alta)
      if (hTorre >= 3.3) {
        const trav = new THREE.Mesh(
          prepararGeoPuerta(new THREE.BoxGeometry(ancho + 0.95, 0.24, 0.28), 1.6, 0.90, hTorre, hTorre + 1, semilla + 24),
          esHierro ? matHierro : matMadera
        );
        trav.position.set(0, hTorre - 0.18, zPilon);
        trav.castShadow = true; trav.receiveShadow = true;
        g.add(trav);
      }
    }

    // Antorchas o braseros opcionales en las entradas del puente
    if (p.antorchas !== false) {
      for (const lado of [-1, 1]) {
        const ant = construirModeloAntorcha({
          estilo: esPiedra ? 'brasero' : 'pared',
          colorLlama: esHierro ? '#ff6a1c' : '#ff8c26',
          tam: esPiedra ? 0.78 : 0.62,
          intensidad: 6.0,
          alcance: 20,
          incluirLuz: !p.sinLuzPropia && extremo === 1 && lado === 1, // máximo 1 PointLight por puente para no saturar uniformes WebGL
          incluirChispas: true,
          fase: extremo * 2.1 + lado * 1.3,
          tiempoUniform: ctx && ctx.tiempoAgua ? ctx.tiempoAgua : null
        });
        ant.grupo.position.set(
          lado * (halfW + (esPiedra ? 0.44 : 0.26)),
          esPiedra ? 2.34 : Math.min(2.45, hTorre * 0.62),
          extremo * (halfL + (esPiedra ? 0.35 : 0.18))
        );
        g.add(ant.grupo);
        animAntorchas.push(ant.animar);
      }
    }
  }

  // 2) Tablero curvo transitable y estructura colgante o arqueada
  const grupoTablero = new THREE.Group();
  g.add(grupoTablero);

  if (esPiedra) {
    // VIADUCTO ARQUEADO ENANO: tablero empedrado, arcos de dovelas en el intradós y parapetos almenados
    const segs = Math.max(10, Math.round(largo / 1.45));
    const dzSeg = largo / segs;
    for (let i = 0; i < segs; i++) {
      const z0 = -halfL + (i + 0.5) * dzSeg;
      const pf = perfilPuenteColgante(largo, flechaEff, z0);
      const rotX = -Math.atan(pf.pendiente);

      // Losa de calzada
      const losa = new THREE.Mesh(
        prepararGeoPuerta(new THREE.BoxGeometry(ancho + 0.28, 0.42, dzSeg + 0.08), 2.2, 0.92, pf.y, 4.0, semilla + 60 + i),
        matPiedra
      );
      losa.position.set(0, pf.y - 0.14, z0);
      losa.rotation.x = rotX;
      losa.castShadow = true; losa.receiveShadow = true;
      grupoTablero.add(losa);

      // Tímpano y arco inferior que desciende hacia las pilas del cañón
      const uC = Math.abs(pf.u - 0.5) * 2; // 0 en centro, 1 en extremos
      const altBajo = 0.55 + Math.pow(uC, 2.2) * Math.min(6.5, largo * 0.24);
      const bajo = new THREE.Mesh(
        prepararGeoPuerta(new THREE.BoxGeometry(ancho * 0.88, altBajo, dzSeg + 0.06), 2.2, 0.80, pf.y - altBajo * 0.5, 6.0, semilla + 90 + i),
        matPiedraOsc
      );
      bajo.position.set(0, pf.y - 0.34 - altBajo * 0.5, z0);
      bajo.castShadow = true; bajo.receiveShadow = true;
      grupoTablero.add(bajo);

      // Parapetos laterales de piedra tallada + almenas / remates cada 2 segmentos
      for (const lado of [-1, 1]) {
        const px = lado * (halfW + 0.24);
        const parap = new THREE.Mesh(
          prepararGeoPuerta(new THREE.BoxGeometry(0.42, 0.98, dzSeg + 0.06), 1.8, 0.90, pf.y + 0.5, 4.0, semilla + 120 + i),
          matPiedra
        );
        parap.position.set(px, pf.y + 0.48, z0);
        parap.rotation.x = rotX;
        parap.castShadow = true; parap.receiveShadow = true;
        grupoTablero.add(parap);

        if (i % 2 === 0) {
          const almena = new THREE.Mesh(
            prepararGeoPuerta(new THREE.BoxGeometry(0.50, 0.24, dzSeg * 0.52), 1.4, 0.95, pf.y + 1.0, 4.0, semilla + 150 + i),
            matBronce
          );
          almena.position.set(px, pf.y + 1.06, z0);
          almena.rotation.x = rotX;
          almena.castShadow = true; almena.receiveShadow = true;
          grupoTablero.add(almena);
        }
      }
    }
  } else {
    // PUENTE COLGANTE DE CUERDA O HIERRO: cables catenarios, péndolas verticales y tablones/planchas individuales
    const pasoTablon = esHierro ? 0.86 : 0.48;
    const numTablones = Math.max(8, Math.floor(largo / pasoTablon));
    const dzPaso = largo / numTablones;

    // 2a) Largueros / cables portantes inferiores bajo el tablero
    const ptsInfIzq = [], ptsInfDer = [];
    const ptsSupIzq = [], ptsSupDer = [];
    const ptsBarIzq = [], ptsBarDer = [];
    const nCurva = Math.max(16, Math.round(largo * 1.1));
    const yBaranda = 1.08;
    const yCabSupCentro = -flechaEff + 1.24;
    const yCabSupExt = hTorre - 0.16;

    for (let i = 0; i <= nCurva; i++) {
      const u = i / nCurva;
      const z = -halfL + u * largo;
      const pf = perfilPuenteColgante(largo, flechaEff, z);
      const yCabSup = yCabSupExt + (yCabSupCentro - yCabSupExt) * (4 * u * (1 - u));
      ptsInfIzq.push(new THREE.Vector3(-(halfW - 0.22), pf.y - 0.08, z));
      ptsInfDer.push(new THREE.Vector3((halfW - 0.22), pf.y - 0.08, z));
      ptsSupIzq.push(new THREE.Vector3(-(halfW + 0.18), yCabSup, z));
      ptsSupDer.push(new THREE.Vector3((halfW + 0.18), yCabSup, z));
      ptsBarIzq.push(new THREE.Vector3(-(halfW + 0.16), pf.y + yBaranda * 0.56, z));
      ptsBarDer.push(new THREE.Vector3((halfW + 0.16), pf.y + yBaranda * 0.56, z));
    }

    const rCab = esHierro ? 0.072 : 0.062;
    const rSec = esHierro ? 0.042 : 0.036;
    const repCuerda = Math.max(12, Math.round(largo * 1.8));

    const agregarCable = (pts, radio, rep) => {
      const curva = new THREE.CatmullRomCurve3(pts);
      const m = new THREE.Mesh(
        _prepararGeoTubo(new THREE.TubeGeometry(curva, nCurva * 2, radio, 7, false), rep, 0.94),
        matCuerda
      );
      m.castShadow = true;
      grupoTablero.add(m);
      return curva;
    };

    agregarCable(ptsInfIzq, rCab * 0.85, repCuerda);
    agregarCable(ptsInfDer, rCab * 0.85, repCuerda);
    agregarCable(ptsSupIzq, rCab, repCuerda);
    agregarCable(ptsSupDer, rCab, repCuerda);
    agregarCable(ptsBarIzq, rSec, repCuerda);
    agregarCable(ptsBarDer, rSec, repCuerda);

    // 2b) Tablones individuales de madera Poly Haven o planchas de hierro forjado
    const anchoTab = ancho * 0.96;
    const altoTab = esHierro ? 0.10 : 0.11;
    const profTab = dzPaso * (esHierro ? 0.92 : 0.82);
    const geoTablonBase = prepararGeoPuerta(
      new THREE.BoxGeometry(anchoTab, altoTab, profTab),
      esHierro ? 1.8 : 2.1,
      0.92, 0.2, 3.0, semilla + 201
    );

    for (let i = 0; i < numTablones; i++) {
      const z = -halfL + (i + 0.5) * dzPaso;
      const pf = perfilPuenteColgante(largo, flechaEff, z);
      const tab = new THREE.Mesh(geoTablonBase, esHierro ? matHierro : matMadera);
      const jitterY = esHierro ? 0 : (rnd() - 0.5) * 0.018;
      const jitterZ = esHierro ? 0 : (rnd() - 0.5) * 0.014;
      tab.position.set(0, pf.y + jitterY, z);
      tab.rotation.x = -Math.atan(pf.pendiente);
      tab.rotation.z = jitterZ;
      tab.castShadow = true; tab.receiveShadow = true;
      grupoTablero.add(tab);
    }

    // 2c) Péndolas verticales uniendo el cable catenario superior con los bordes del tablero
    const numPendolas = Math.max(6, Math.round(largo / 1.55));
    for (let i = 1; i < numPendolas; i++) {
      const u = i / numPendolas;
      const z = -halfL + u * largo;
      const pf = perfilPuenteColgante(largo, flechaEff, z);
      const yCabSup = yCabSupExt + (yCabSupCentro - yCabSupExt) * (4 * u * (1 - u));
      const hPend = Math.max(0.4, yCabSup - (pf.y - 0.04));
      for (const lado of [-1, 1]) {
        const px = lado * (halfW + 0.17);
        const geoP = _prepararGeoTubo(
          new THREE.CylinderGeometry(esHierro ? 0.026 : 0.022, esHierro ? 0.026 : 0.022, hPend, 6),
          1, 0.90
        );
        const pend = new THREE.Mesh(geoP, matCuerda);
        pend.position.set(px, (pf.y - 0.04) + hPend * 0.5, z);
        pend.castShadow = true;
        grupoTablero.add(pend);
      }
    }
  }

  // Animación orgánica: balanceo suave por viento en puentes colgantes + antorchas de acceso
  const balancear = !esPiedra && p.balanceo !== false;
  const faseB = (semilla % 97) * 0.37;
  grupoTablero.userData.movil = true; // se balancea (js/unir-piezas.js)
  g.userData.animar = (t) => {
    if (balancear) {
      grupoTablero.rotation.z = Math.sin(t * 1.15 + faseB) * 0.014 + Math.sin(t * 2.35 + faseB * 1.7) * 0.005;
      grupoTablero.position.y = Math.sin(t * 1.65 + faseB) * 0.025;
    }
    for (let i = 0; i < animAntorchas.length; i++) animAntorchas[i](t);
  };
  for (let i = 0; i < animAntorchas.length; i++) animAntorchas[i](0);

  return g;
}

