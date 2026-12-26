// Fauna ambiental ligera, portales mágicos de teletransporte y cofres del tesoro interactivos
import * as THREE from 'three';
import { crearMaterialPolyHaven } from '../fotorrealismo.js';
import { Carpinteria, materialMadera, ROBLE } from './carpinteria.js';
import { E, _texturasMusgoReal, _geosVegetacionRuina, clamp, prepararGeoDetalle, prepararGeoBaseMusgo, crearRnd, texturaBruma, _crearMaterialMetalForjado } from './comun.js';

// ============================================================================
// 13. FAUNA AMBIENTAL LIGERA: PÁJAROS, MURCIÉLAGOS, LUCIÉRNAGAS Y PECES (Plan 2.4)
// ============================================================================
function _crearGeoPajaro(esMurcielago) {
  const pos = [];
  const tri = (a, b, c) => { pos.push(...a, ...b, ...c); };
  if (!esMurcielago) {
    // Ave estilizada orientada hacia +Z: cuerpo fusiforme, alas en flecha y cola horquillada
    const pico = [0, 0.01, 0.36], cabeza = [0, 0.05, 0.18], pecho = [0, -0.05, 0.10],
          lomo = [0, 0.06, -0.08], colaC = [0, 0.02, -0.28], colaL = [-0.11, 0.02, -0.38], colaR = [0.11, 0.02, -0.38];
    const alaL0 = [-0.07, 0.03, 0.14], alaL1 = [-0.46, 0.08, 0.02], alaL2 = [-0.76, 0.04, -0.14], alaLb = [-0.18, 0.01, -0.14];
    const alaR0 = [ 0.07, 0.03, 0.14], alaR1 = [ 0.46, 0.08, 0.02], alaR2 = [ 0.76, 0.04, -0.14], alaRb = [ 0.18, 0.01, -0.14];
    // Fuselaje
    tri(pico, alaL0, cabeza); tri(pico, cabeza, alaR0);
    tri(pico, pecho, alaL0);  tri(pico, alaR0, pecho);
    tri(cabeza, alaL0, lomo); tri(cabeza, lomo, alaR0);
    tri(pecho, lomo, alaL0);  tri(pecho, alaR0, lomo);
    // Cola
    tri(lomo, colaL, colaC); tri(lomo, colaC, colaR);
    // Alas (doble plano superior/inferior para visibilidad desde arriba y abajo)
    tri(alaL0, alaL1, alaLb); tri(alaL1, alaL2, alaLb);
    tri(alaR0, alaRb, alaR1); tri(alaR1, alaRb, alaR2);
  } else {
    // Murciélago con alas membranosas festoneadas orientadas hacia +Z
    const morro = [0, 0.02, 0.18], nuca = [0, 0.05, 0.04], cola = [0, 0.0, -0.18];
    const wL0 = [-0.05, 0.02, 0.08], wL1 = [-0.26, 0.07, 0.12], wL2 = [-0.52, 0.02, -0.04], wL3 = [-0.30, 0.0, -0.12], wL4 = [-0.12, 0.0, -0.14];
    const wR0 = [ 0.05, 0.02, 0.08], wR1 = [ 0.26, 0.07, 0.12], wR2 = [ 0.52, 0.02, -0.04], wR3 = [ 0.30, 0.0, -0.12], wR4 = [ 0.12, 0.0, -0.14];
    tri(morro, wL0, nuca); tri(morro, nuca, wR0);
    tri(nuca, wL0, cola);  tri(nuca, cola, wR0);
    tri(wL0, wL1, wL4); tri(wL1, wL2, wL3); tri(wL1, wL3, wL4);
    tri(wR0, wR4, wR1); tri(wR1, wR3, wR2); tri(wR1, wR4, wR3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function _crearGeoPez() {
  const pos = [];
  const tri = (a, b, c) => { pos.push(...a, ...b, ...c); };
  // Pez hidrodinámico orientado hacia +Z (cola en -Z)
  const boca = [0, 0, 0.34], dorso = [0, 0.09, 0.04], vientre = [0, -0.08, 0.04];
  const izq = [-0.06, 0, 0.06], der = [0.06, 0, 0.06], ped = [0, 0, -0.22];
  const colaSup = [0, 0.11, -0.38], colaInf = [0, -0.10, -0.38], colaMed = [0, 0, -0.30];
  const aletaD = [0, 0.17, -0.04];
  // Cuerpo 3D
  tri(boca, dorso, izq); tri(boca, der, dorso);
  tri(boca, izq, vientre); tri(boca, vientre, der);
  tri(dorso, ped, izq); tri(dorso, der, ped);
  tri(vientre, izq, ped); tri(vientre, ped, der);
  // Aleta dorsal y cola bifurcada
  tri(dorso, aletaD, ped);
  tri(ped, colaSup, colaMed); tri(ped, colaMed, colaInf);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export function crearFaunaReal(el, ctx) {
  const p = el.props || {};
  const especie = p.especie || 'pajaros';
  const cantidad = clamp(Math.round(Number(p.cantidad) || 14), 4, 48);
  const radio = clamp(Number(p.radio) || 26, 4, 90);
  const altura = clamp(Number(p.altura) != null && !isNaN(Number(p.altura)) ? Number(p.altura) : (especie === 'pajaros' ? 18 : especie === 'murcielagos' ? 6 : 2.2), 0.3, 80);
  const velocidad = clamp(Number(p.velocidad) || 1.0, 0.3, 2.5);
  const semilla = (Number(p.semilla) || 1) + Math.round((el.x || 0) * 17 + (el.z || 0) * 31);
  const rnd = crearRnd(semilla);

  const esc = ctx && ctx.esc;
  const baseY = ctx && ctx.baseY != null ? ctx.baseY : (esc && E ? E.alturaEn(esc, el.x, el.z) : 0);
  const tiempoU = ctx && ctx.tiempoAgua ? ctx.tiempoAgua : { value: 0 };

  const g = new THREE.Group();

  if (especie === 'luciernagas') {
    // Enjambre de luciérnagas cálidas verdoso-doradas con parpadeo orgánico asíncrono (1 draw call)
    const n = clamp(cantidad * 2, 12, 80);
    const pos = new Float32Array(n * 3);
    const fases = new Float32Array(n);
    const tams = new Float32Array(n);
    const ag = [];
    const rLuz = Math.min(radio, 28);
    const hMax = Math.min(Math.max(2.0, altura), 10.0);
    for (let i = 0; i < n; i++) {
      const ang = rnd() * Math.PI * 2;
      const dist = Math.sqrt(rnd()) * rLuz;
      const bx = Math.cos(ang) * dist, bz = Math.sin(ang) * dist;
      const by = 0.45 + rnd() * hMax;
      ag.push({
        bx, by, bz,
        fx: 0.35 + rnd() * 0.55,
        fy: 0.45 + rnd() * 0.65,
        fz: 0.30 + rnd() * 0.50,
        ampX: 0.9 + rnd() * 1.8,
        ampY: 0.35 + rnd() * 0.85,
        ampZ: 0.9 + rnd() * 1.8,
        p0: rnd() * 6.283
      });
      fases[i] = rnd() * 6.283;
      tams[i] = 0.85 + rnd() * 0.85;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aFase', new THREE.BufferAttribute(fases, 1));
    geo.setAttribute('aTam', new THREE.BufferAttribute(tams, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uTiempo: tiempoU,
        uBrilloDia: { value: 1.0 }
      },
      vertexShader: `
        attribute float aFase;
        attribute float aTam;
        uniform float uTiempo;
        varying float vPulso;
        void main() {
          float p = 0.5 + 0.5 * sin(uTiempo * 2.4 + aFase) * sin(uTiempo * 0.95 + aFase * 1.7);
          vPulso = 0.25 + 0.75 * pow(clamp(p, 0.0, 1.0), 1.6);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp((130.0 * aTam * (0.7 + 0.45 * vPulso)) / max(1.5, -mv.z), 3.0, 22.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uBrilloDia;
        varying float vPulso;
        void main() {
          vec2 d = gl_PointCoord - 0.5;
          float r2 = dot(d, d) * 4.0;
          if (r2 > 1.0) discard;
          float core = exp(-r2 * 4.8);
          float halo = exp(-r2 * 1.8) * 0.55;
          vec3 col = mix(vec3(0.55, 0.96, 0.28), vec3(1.0, 0.98, 0.65), core);
          float alpha = clamp((core + halo) * vPulso * uBrilloDia, 0.0, 1.0);
          gl_FragColor = vec4(col * 1.35, alpha);
        }
      `
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 6;
    g.add(pts);

    g.userData.actualizarLuzDia = (estado) => {
      const fDia = (estado && typeof estado === 'object') ? (estado.dia != null ? estado.dia : 1) : Number(estado);
      // Brillan con suavidad de día (útiles en cuevas y bosques) y con fuerza al anochecer
      mat.uniforms.uBrilloDia.value = 0.55 + (1 - clamp(isFinite(fDia) ? fDia : 1, 0, 1)) * 0.85;
    };
    g.userData.animar = (t) => {
      const v = t * velocidad;
      const arr = geo.attributes.position.array;
      for (let i = 0; i < n; i++) {
        const a = ag[i];
        arr[i * 3]     = a.bx + Math.sin(v * a.fx + a.p0) * a.ampX;
        arr[i * 3 + 1] = a.by + Math.sin(v * a.fy + a.p0 * 1.3) * a.ampY;
        arr[i * 3 + 2] = a.bz + Math.cos(v * a.fz + a.p0 * 0.8) * a.ampZ;
      }
      geo.attributes.position.needsUpdate = true;
    };
    g.userData.animar(0);
    return g;
  }

  if (especie === 'peces') {
    // Banco de peces nadando bajo la superficie del lago/mar/río (1 draw call + coleo por shader)
    const geo = _crearGeoPez();
    const fases = new Float32Array(cantidad);
    for (let i = 0; i < cantidad; i++) fases[i] = rnd() * 6.283;
    geo.setAttribute('aFase', new THREE.InstancedBufferAttribute(fases, 1));

    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff', roughness: 0.28, metalness: 0.35, side: THREE.DoubleSide
    });
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTiempoPez = tiempoU;
      sh.vertexShader = 'attribute float aFase;\nuniform float uTiempoPez;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float pesoCola = clamp((0.12 - position.z) * 2.2, 0.0, 1.0);
         transformed.x += sin(uTiempoPez * 9.5 + aFase - position.z * 7.5) * 0.085 * pesoCola;`
      );
    };
    mat.customProgramCacheKey = () => 'fauna-peces-v1';

    const im = new THREE.InstancedMesh(geo, mat, cantidad);
    im.frustumCulled = false;
    const colP = new THREE.Color();
    const paletaP = ['#7fb8c9', '#9ec7b8', '#d4a359', '#6c98b5', '#c78c52'];
    const aguaCentro = (esc && E && typeof E.aguaEn === 'function') ? E.aguaEn(esc, el.x, el.z) : -Infinity;
    const hayAgua = isFinite(aguaCentro) && aguaCentro > baseY + 0.25;
    const yBaseNado = hayAgua ? (aguaCentro - baseY - 0.55) : -0.35;
    const rNado = clamp(radio * 0.45, 2.5, 22);

    const agentes = [];
    for (let i = 0; i < cantidad; i++) {
      colP.set(paletaP[i % paletaP.length]).offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.08);
      im.setColorAt(i, colP);
      const sentido = (i % 4 === 0) ? -1 : 1;
      agentes.push({
        rX: rNado * (0.45 + rnd() * 0.55),
        rZ: rNado * (0.40 + rnd() * 0.55),
        offX: (rnd() - 0.5) * rNado * 0.35,
        offZ: (rnd() - 0.5) * rNado * 0.35,
        yOff: (rnd() - 0.5) * 0.55,
        vel: (0.28 + rnd() * 0.16) * velocidad * sentido,
        fase: (i / cantidad) * Math.PI * 2 + rnd() * 0.5,
        esc: 0.72 + rnd() * 0.58
      });
    }
    g.add(im);

    const dum = new THREE.Object3D();
    g.userData.animar = (t) => {
      for (let i = 0; i < cantidad; i++) {
        const a = agentes[i];
        const ang = t * a.vel + a.fase;
        const x = a.offX + Math.cos(ang) * a.rX;
        const z = a.offZ + Math.sin(ang) * a.rZ + Math.sin(ang * 2) * a.rZ * 0.14;
        const dx = -Math.sin(ang) * a.rX * a.vel;
        const dz = (Math.cos(ang) * a.rZ + Math.cos(ang * 2) * 2 * a.rZ * 0.14) * a.vel;
        const y = yBaseNado + a.yOff + Math.sin(t * 1.1 + a.fase) * 0.12;
        dum.position.set(x, y, z);
        dum.rotation.set(0, Math.atan2(dx, dz), 0);
        dum.scale.setScalar(a.esc);
        dum.updateMatrix();
        im.setMatrixAt(i, dum.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    };
    g.userData.animar(0);
    return g;
  }

  // Bandada de pájaros o murciélagos de bóveda (1 solo InstancedMesh + aleteo GPU por vértice)
  const esMur = especie === 'murcielagos';
  const geo = _crearGeoPajaro(esMur);
  const fases = new Float32Array(cantidad);
  for (let i = 0; i < cantidad; i++) fases[i] = rnd() * 6.283;
  geo.setAttribute('aFase', new THREE.InstancedBufferAttribute(fases, 1));

  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: esMur ? 0.85 : 0.72, metalness: 0.04, side: THREE.DoubleSide
  });
  const freqAla = esMur ? 14.5 : 6.8;
  const ampAla = esMur ? 0.55 : 0.44;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTiempoAve = tiempoU;
    sh.vertexShader = 'attribute float aFase;\nuniform float uTiempoAve;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float span = abs(position.x);
       float planeo = ${esMur ? '1.0' : 'smoothstep(-0.35, 0.35, sin(uTiempoAve * 0.55 + aFase))'};
       float bat = sin(uTiempoAve * ${freqAla.toFixed(1)} + aFase) * mix(0.18, 1.0, planeo);
       transformed.y += span * bat * ${ampAla.toFixed(2)};`
    );
  };
  mat.customProgramCacheKey = () => (esMur ? 'fauna-mur-v1' : 'fauna-ave-v1');

  const im = new THREE.InstancedMesh(geo, mat, cantidad);
  im.castShadow = !esMur;
  im.frustumCulled = false;

  const colA = new THREE.Color();
  const paleta = esMur
    ? ['#221e24', '#2c2529', '#1c191f', '#362c2b']
    : ['#3c434d', '#5a5046', '#d8d5cc', '#493c32', '#2f353d'];

  const agentes = [];
  for (let i = 0; i < cantidad; i++) {
    colA.set(paleta[i % paleta.length]).offsetHSL(0, 0, (rnd() - 0.5) * 0.06);
    im.setColorAt(i, colA);
    const sentido = (esMur && i % 2 === 0) ? -1 : 1;
    agentes.push({
      rX: radio * (esMur ? (0.35 + rnd() * 0.65) : (0.55 + rnd() * 0.55)),
      rZ: radio * (esMur ? (0.35 + rnd() * 0.65) : (0.45 + rnd() * 0.55)),
      offX: (rnd() - 0.5) * radio * 0.35,
      offZ: (rnd() - 0.5) * radio * 0.35,
      yBase: altura + (rnd() - 0.5) * (esMur ? 2.6 : 6.5),
      ampY: esMur ? (0.7 + rnd() * 1.4) : (1.2 + rnd() * 2.8),
      vel: (esMur ? (0.55 + rnd() * 0.35) : (0.16 + rnd() * 0.11)) * velocidad * sentido,
      fase: (i / cantidad) * Math.PI * 2 + rnd() * 0.8,
      esc: (esMur ? (0.72 + rnd() * 0.45) : (0.85 + rnd() * 0.65))
    });
  }
  g.add(im);

  const dum = new THREE.Object3D();
  g.userData.animar = (t) => {
    for (let i = 0; i < cantidad; i++) {
      const a = agentes[i];
      const ang = t * a.vel + a.fase;
      const fig = esMur ? 0.35 : 0.18;
      const x = a.offX + Math.cos(ang) * a.rX;
      const z = a.offZ + Math.sin(ang) * a.rZ + Math.sin(ang * 2) * a.rZ * fig;
      const y = a.yBase + Math.sin(ang * (esMur ? 3.0 : 1.5) + a.fase) * a.ampY;

      const dx = -Math.sin(ang) * a.rX * a.vel;
      const dz = (Math.cos(ang) * a.rZ + Math.cos(ang * 2) * 2 * a.rZ * fig) * a.vel;
      const dy = Math.cos(ang * (esMur ? 3.0 : 1.5) + a.fase) * a.ampY * (esMur ? 3.0 : 1.5) * a.vel;
      const spdH = Math.hypot(dx, dz) || 1;
      const yaw = Math.atan2(dx, dz);
      const pitch = clamp(-Math.atan2(dy, spdH), -0.45, 0.45);
      const bank = clamp((a.vel >= 0 ? -0.34 : 0.34) * (0.7 + 0.3 * Math.cos(ang * 2)), -0.55, 0.55);

      dum.position.set(x, y, z);
      dum.rotation.set(pitch, yaw, bank, 'YXZ');
      dum.scale.setScalar(a.esc);
      dum.updateMatrix();
      im.setMatrixAt(i, dum.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  g.userData.animar(0);

  return g;
}


// ---------------------------------------------------------------------------
// 11. PORTAL MÁGICO / TELETRANSPORTE (Arco PBR + vórtice GLSL + runas + salto)
// ---------------------------------------------------------------------------
export function crearPortalMagicoReal(el, ctx) {
  const p = el.props || {};
  const g = new THREE.Group();
  const rnd = crearRnd(((p.semilla || 1) * 1931 + (el.id ? el.id.length * 41 : 7)) | 0);
  const estilo = p.estilo || 'arcano';
  const ancho = clamp(p.ancho || 3.6, 2.4, 8.0);
  const alto = clamp(p.alto || 5.4, 3.6, 11.0);
  const colorHex = p.color || (estilo === 'feerico' ? '#4cffb8' : estilo === 'runico_enano' ? '#ffb238' : '#46c8ff');
  const colVortice = new THREE.Color(colorHex);
  const colSec = p.opaco ? colVortice.clone().offsetHSL(0.02, 0.05, 0.12) : colVortice.clone().offsetHSL(0.08, 0.05, 0.14); // denso: sin virar de tono
  const canal = String(p.canal || 'santuario').trim() || 'santuario';
  const piedraId = p.piedraPolyHaven || (estilo === 'feerico' ? 'mossy_rock' : 'stone_wall');

  const matPiedra = crearMaterialPolyHaven(piedraId, {
    roughness: 0.88, normalScale: 2.35, aoMapIntensity: 0.88, fallbackCategoria: 'roca'
  });
  const matPiedraOsc = crearMaterialPolyHaven(piedraId, {
    roughness: 0.92, normalScale: 2.50, aoMapIntensity: 0.92, color: '#ada9a0', fallbackCategoria: 'roca'
  });
  const matRuna = new THREE.MeshStandardMaterial({
    color: colVortice,
    emissive: colVortice,
    emissiveIntensity: 1.55,
    roughness: 0.25,
    metalness: 0.15
  });

  const semPortal = ((p.semilla || 1) * 73 + (el.id ? el.id.length * 13 : 5)) | 0;
  const bloqueP = (w, h, d, x, y, z, rx, ry, rz, mat) => {
    const segY = h > 1.2 ? 5 : 2;
    const geo = prepararGeoBaseMusgo(new THREE.BoxGeometry(w, h, d, 2, segY, 2), 1.9, 0.95, y, 1.45, semPortal);
    const m = new THREE.Mesh(geo, mat || matPiedra);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  // 1) Plataforma escalonada de piedra sólidamente anclada al terreno
  const gr = clamp(ancho * 0.24, 0.85, 1.85);
  const wBase = ancho + gr * 2.55;
  const dBase = gr * 2.45;
  // Faldón subterráneo para que nunca flote en pendientes
  bloqueP(wBase * 1.02, 1.5, dBase * 1.02, 0, -0.75, 0, 0, 0, 0, matPiedraOsc);
  bloqueP(wBase, 0.34, dBase, 0, 0.17, 0, 0, 0, 0, matPiedraOsc);
  bloqueP(wBase * 0.86, 0.28, dBase * 0.78, 0, 0.48, 0, 0, 0, 0, matPiedra);
  const yUmbral = 0.62;

  // 2) Jambas esculpidas y arco de dovelas talladas
  const rxVano = ancho * 0.5;
  const hJamba = Math.max(1.8, alto - rxVano * 0.88 - yUmbral);
  const xPilar = rxVano + gr * 0.52;

  for (const sgn of [-1, 1]) {
    // Plinto inferior
    bloqueP(gr * 1.24, 0.65, gr * 1.32, sgn * xPilar, yUmbral + 0.32, 0, 0, 0, 0, matPiedraOsc);
    // Cuerpo de la jamba
    bloqueP(gr, hJamba, gr * 1.08, sgn * xPilar, yUmbral + 0.48 + hJamba * 0.5, 0, 0, 0, 0, matPiedra);
    // Capitel moldurado
    bloqueP(gr * 1.22, 0.38, gr * 1.28, sgn * xPilar, yUmbral + 0.48 + hJamba + 0.14, 0, 0, 0, 0, matPiedraOsc);
    // Runas incrustadas luminosas en la cara frontal y trasera de cada jamba
    const nRunas = 3;
    for (let r = 0; r < nRunas; r++) {
      const yr = yUmbral + 1.0 + (r + 0.4) * (hJamba - 0.8) / nRunas;
      for (const cara of [-1, 1]) {
        const runa = new THREE.Mesh(new THREE.BoxGeometry(gr * 0.34, 0.22, 0.08), matRuna);
        runa.position.set(sgn * xPilar, yr, cara * (gr * 0.55));
        runa.rotation.z = (r % 2 === 0 ? 0.35 : -0.35) * sgn;
        g.add(runa);
      }
    }
  }

  // Arco superior de dovelas
  const yCentroArco = yUmbral + 0.48 + hJamba;
  const rArco = rxVano + gr * 0.50;
  const nDov = estilo === 'runico_enano' ? 9 : 11;
  for (let i = 0; i < nDov; i++) {
    const t0 = (i + 0.5) / nDov;
    const ang = t0 * Math.PI;
    const dx = -Math.cos(ang) * rArco;
    const dy = Math.sin(ang) * rArco * 0.94;
    const esClave = i === Math.floor(nDov / 2);
    const wD = (Math.PI * rArco / nDov) * (esClave ? 1.16 : 1.08);
    const hD = gr * (esClave ? 1.38 : 1.06);
    const dD = gr * (esClave ? 1.28 : 1.12);
    bloqueP(wD, hD, dD, dx, yCentroArco + dy, 0, 0, 0, ang - Math.PI * 0.5, esClave ? matPiedraOsc : matPiedra);
    if (esClave) {
      const gema = new THREE.Mesh(new THREE.OctahedronGeometry(gr * 0.34, 0), matRuna);
      gema.position.set(0, yCentroArco + dy, 0);
      gema.scale.set(0.7, 1.15, 1.3);
      g.add(gema);
    }
  }

  // Musgo decorativo fotorrealista en portales feéricos
  if (estilo === 'feerico') {
    const texM = _texturasMusgoReal();
    const matMusgo = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: texM.parche,
      normalMap: texM.parcheN,
      normalScale: new THREE.Vector2(1.55, 1.55),
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.92,
      metalness: 0.0
    });
    const geoM = _geosVegetacionRuina().musgo;
    for (let k = 0; k < 12; k++) {
      const sgn = k % 2 === 0 ? -1 : 1;
      const m = new THREE.Mesh(geoM, matMusgo);
      m.position.set(sgn * (xPilar + (rnd() - 0.5) * gr), yUmbral + rnd() * (hJamba + 1.2), (rnd() - 0.5) * gr);
      m.rotation.set((rnd() - 0.5) * 0.4, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.4);
      const sM = 0.55 + rnd() * 0.45;
      m.scale.set(sM * 1.15, sM * 0.75, sM);
      m.receiveShadow = true;
      g.add(m);
    }
  }

  // 3) Membrana de vórtice arcano animado (ShaderMaterial GLSL con espiral fluida y halo en bordes)
  const uTiempo = { value: 0 };
  const uPulso = { value: 0 };
  const vShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const fShader = `
    uniform float uTiempo;
    uniform float uPulso;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    varying vec2 vUv;
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    void main() {
      vec2 p = vUv * 2.0 - 1.0;
      float r = length(p);
      if (r > 1.0) discard;
      float ang = atan(p.y, p.x);
      float spiral = ang * 3.0 + r * 9.0 - uTiempo * (3.2 + uPulso * 4.5);
      float n1 = noise(vec2(spiral * 0.65, r * 5.0 - uTiempo * 1.4));
      float n2 = noise(vec2(ang * 4.0 - uTiempo * 1.6, r * 8.0 + uTiempo * 2.1));
      float remolino = 0.5 + 0.5 * sin(spiral + n1 * 3.2);
      float borde = smoothstep(0.62, 0.97, r) * (1.0 - smoothstep(0.96, 1.0, r));
      float centro = exp(-r * r * 3.8);
      vec3 col = mix(uColorA * 0.34, uColorB * 1.02, remolino * 0.65 + n2 * 0.35);
      col += mix(uColorB, vec3(0.86, 0.96, 1.0), 0.42) * (borde * 0.92 + centro * 0.46 + uPulso * 0.85);
      col = col / (vec3(1.0) + col * 0.28);
      float alpha = (0.48 + 0.34 * remolino + borde * 0.45 + centro * 0.25) * (1.0 - smoothstep(0.92, 1.0, r));
      alpha = clamp(alpha + uPulso * 0.35, 0.0, 0.96);
      gl_FragColor = vec4(col, alpha);
    }
  `;
  const matVortice = new THREE.ShaderMaterial({
    uniforms: {
      uTiempo, uPulso,
      uColorA: { value: colVortice.clone() },
      uColorB: { value: colSec.clone() }
    },
    vertexShader: vShader,
    fragmentShader: fShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: p.opaco ? THREE.NormalBlending : THREE.AdditiveBlending
  });

  const altoVortice = yCentroArco + rArco * 0.82 - yUmbral;
  const geoVortice = new THREE.CircleGeometry(1.0, 36);
  const mallaVortice = new THREE.Mesh(geoVortice, matVortice);
  mallaVortice.position.set(0, yUmbral + altoVortice * 0.5, 0);
  mallaVortice.scale.set(rxVano * 1.02, altoVortice * 0.52, 1);
  mallaVortice.renderOrder = 3;
  g.add(mallaVortice);

  // 4) Piedras rúnicas flotantes orbitando la clave superior + motas ascendentes
  const anilloFlotante = new THREE.Group();
  anilloFlotante.position.set(0, yCentroArco + rArco * 0.4, 0);
  const piedrasOrb = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const radO = rxVano + gr * 0.85;
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 + (i % 2) * 0.06, 0), i % 2 === 0 ? matRuna : matPiedraOsc);
    m.scale.set(0.7, 1.5, 0.7);
    m.userData.movil = true; // orbita (js/unir-piezas.js)
    anilloFlotante.add(m);
    piedrasOrb.push({ m, a, radO, yOff: (rnd() - 0.5) * 0.8 });
  }
  g.add(anilloFlotante);

  const nMotas = 42;
  const posM = new Float32Array(nMotas * 3);
  const velM = new Float32Array(nMotas);
  const faseM = new Float32Array(nMotas);
  for (let i = 0; i < nMotas; i++) {
    posM[i * 3] = (rnd() - 0.5) * ancho * 1.15;
    posM[i * 3 + 1] = yUmbral + rnd() * altoVortice;
    posM[i * 3 + 2] = (rnd() - 0.5) * 1.4;
    velM[i] = 0.55 + rnd() * 0.85;
    faseM[i] = rnd() * Math.PI * 2;
  }
  const geoMotas = new THREE.BufferGeometry();
  geoMotas.setAttribute('position', new THREE.BufferAttribute(posM, 3));
  const matMotas = new THREE.PointsMaterial({
    color: colSec,
    size: 0.26,
    map: texturaBruma(),
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const ptsMotas = new THREE.Points(geoMotas, matMotas);
  g.add(ptsMotas);

  // 5) Luz mágica puntual (1 sola luz gestionada por presupuesto global)
  let luzP = null;
  if (p.luz !== false) {
    luzP = new THREE.PointLight(colVortice, 16, 18, 1.35);
    luzP.position.set(0, yUmbral + altoVortice * 0.5, 0.5);
    luzP.userData.intensidadBase = 16;
    g.add(luzP);
  }

  let pulso = 0;
  g.userData.esPortalMagico = true;
  g.userData.portalEstado = {
    id: el.id,
    nombre: el.nombre || 'Portal mágico',
    canal,
    radioInteraccion: Math.max(3.6, ancho * 0.98)
  };
  g.userData.activarPulso = () => { pulso = 1.0; };
  // Apagarlo (solo queda la piedra) o encenderlo: el remolino se abre desde el centro. yaEsta: sin transición
  let vida = 1, encendido = true;
  g.userData.encender = (si = true, yaEsta = false) => { if (si && !encendido && !yaEsta) pulso = 1; encendido = si; if (yaEsta) vida = si ? 1 : 0; };

  g.userData.animar = (t, dt) => {
    const step = clamp(dt || 0.016, 0.001, 0.08);
    if (vida !== (encendido ? 1 : 0)) vida = clamp(vida + (encendido ? step : -step) / 1.8, 0, 1);
    mallaVortice.visible = ptsMotas.visible = vida > 0;
    mallaVortice.scale.set(rxVano * 1.02 * (vida || 1), altoVortice * 0.52 * (vida || 1), 1);
    matMotas.opacity = 0.88 * vida;
    if (pulso > 0) pulso = Math.max(0, pulso - step * 1.15);
    uTiempo.value = t;
    uPulso.value = pulso;
    matRuna.emissiveIntensity = (1.9 + 0.55 * Math.sin(t * 2.6) + pulso * 3.4) * (0.04 + 0.96 * vida);
    if (luzP) {
      const baseI = (15 + 3.5 * Math.sin(t * 2.8) + pulso * 24) * vida;
      luzP.userData.intensidadBase = baseI;
      if (luzP.visible) luzP.intensity = baseI;
    }
    for (let i = 0; i < piedrasOrb.length; i++) {
      const o = piedrasOrb[i];
      const ang = o.a + t * (0.45 + pulso * 1.4);
      o.m.position.set(Math.cos(ang) * o.radO * 0.65, o.yOff + Math.sin(t * 1.8 + o.a) * 0.35, Math.sin(ang) * 0.95);
      o.m.rotation.y = t * 1.2 + o.a;
    }
    const arr = geoMotas.attributes.position.array;
    for (let i = 0; i < nMotas; i++) {
      let y = arr[i * 3 + 1] + velM[i] * step * (1 + pulso * 2.5);
      if (y > yUmbral + altoVortice + 0.6) {
        y = yUmbral + 0.1;
        arr[i * 3] = (Math.sin(t * 3.1 + faseM[i] * 7) * 0.5) * ancho * 0.95;
      }
      arr[i * 3 + 1] = y;
      arr[i * 3] += Math.sin(t * 2.2 + faseM[i]) * step * 0.22;
    }
    geoMotas.attributes.position.needsUpdate = true;
  };
  g.userData.animar(0, 0.016);

  return g;
}


// ---------------------------------------------------------------------------
// 12. COFRE DEL TESORO INTERACTIVO (PBR madera + hierro + tapa animada + botín)
// ---------------------------------------------------------------------------
export function crearCofreTesoroReal(el, ctx) {
  const p = el.props || {};
  const g = new THREE.Group();
  const rnd = crearRnd(((p.semilla || 1) * 2713 + 17) | 0);
  const estilo = p.estilo || 'real';
  const tam = clamp(p.tam || 1.15, 0.65, 2.4);
  const botin = p.botin || 'oro';

  const w = 1.36 * tam;
  const hCaja = 0.66 * tam;
  const prof = 0.84 * tam;

  const matMadera = materialMadera(ROBLE.clone().multiplyScalar(estilo === 'enano' ? 0.62 : (estilo === 'pirata' ? 1.25 : 0.95)));
  const matMetal = _crearMaterialMetalForjado(estilo === 'pirata' ? 'hierro' : 'bronce');
  const matOro = new THREE.MeshStandardMaterial({ color: '#e8b54a', emissive: '#5a3500', emissiveIntensity: 0.25, metalness: 0.95, roughness: 0.3 });

  // 1) Caja tallada en Blender: tablas, flejes con remaches, cantoneras, cerradura y asas. Hueca, para que se vea el botín
  const escala = { w: tam, h: tam, d: tam };
  const caja = new Carpinteria(rnd);
  caja.poner('madera', 'cofre_madera', escala);
  caja.poner('metal', 'cofre_hierro', Object.assign({ foto: 0.5 }, escala));
  g.add(...caja.mallas({ madera: matMadera, metal: matMetal }));

  // 2) Botín: un lecho dorado cubierto de monedas sueltas, con gemas o una reliquia encima
  const grpBotin = new THREE.Group();
  const wB = w - 0.2 * tam, pB = prof - 0.2 * tam;
  const altoBotin = (x, z) => hCaja * (0.74 + 0.22 * Math.cos(clamp(x / wB, -0.5, 0.5) * Math.PI) * Math.cos(clamp(z / pB, -0.5, 0.5) * Math.PI));
  const geoLecho = new THREE.PlaneGeometry(wB, pB, 14, 9).rotateX(-Math.PI / 2), posL = geoLecho.attributes.position;
  for (let i = 0; i < posL.count; i++) posL.setY(i, altoBotin(posL.getX(i), posL.getZ(i)) - 0.02 * tam);
  geoLecho.computeVertexNormals();
  grpBotin.add(new THREE.Mesh(geoLecho, matOro));

  const rMon = 0.046 * tam, nMon = botin === 'oro' ? 170 : 110, colMon = new THREE.Color(), dM = new THREE.Object3D();
  const monedas = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, -0.1], [0.78, -0.1], [0.86, -0.17], [1, -0.12], [1, 0.12], [0.86, 0.17], [0.78, 0.1], [0, 0.1]].map(q => new THREE.Vector2(q[0], q[1])), 10), matOro, nMon);
  for (let i = 0; i < nMon; i++) {
    const x = (rnd() - 0.5) * (wB - rMon * 2), z = (rnd() - 0.5) * (pB - rMon * 2);
    dM.position.set(x, altoBotin(x, z) + rnd() * 0.018 * tam, z);
    dM.rotation.set((rnd() - 0.5) * 1.1, rnd() * 6.28, (rnd() - 0.5) * 1.1);
    dM.scale.setScalar(rMon * (0.85 + rnd() * 0.3)); dM.updateMatrix();
    monedas.setMatrixAt(i, dM.matrix);
    monedas.setColorAt(i, rnd() < 0.14 ? colMon.set('#dfe6ee') : colMon.setScalar(0.72 + rnd() * 0.36)); // alguna, de plata
  }
  monedas.receiveShadow = true;
  monedas.computeBoundingSphere();
  grpBotin.add(monedas);

  const paletaGemas = botin === 'gemas'
    ? ['#1fa5d8', '#1fae62', '#8a3fd0', '#e0b32a']
    : (botin === 'reliquia' ? ['#f0dc8a', '#2aa9c8', '#d23a2c'] : ['#c41f30', '#1f8fc4', '#1fae58']);
  const matsGema = paletaGemas.map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3, roughness: 0.08, metalness: 0.1, flatShading: true }));
  const geoGema = new THREE.CylinderGeometry(0.6, 1, 0.45, 8).translate(0, 0.22, 0), geoPico = new THREE.ConeGeometry(1, 0.9, 8).rotateX(Math.PI).translate(0, -0.45, 0);
  for (let i = 0; i < (botin === 'gemas' ? 26 : 8); i++) {
    const m = new THREE.Group(), mat = matsGema[i % matsGema.length], x = (rnd() - 0.5) * wB * 0.84, z = (rnd() - 0.5) * pB * 0.8;
    m.add(new THREE.Mesh(geoGema, mat), new THREE.Mesh(geoPico, mat));
    m.scale.setScalar((0.036 + rnd() * 0.026) * tam);
    m.position.set(x, altoBotin(x, z) + 0.035 * tam, z);
    m.rotation.set((rnd() - 0.5) * 2, rnd() * 6.28, (rnd() - 0.5) * 2);
    grpBotin.add(m);
  }
  if (botin === 'reliquia') {
    const caliz = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0], [0.085, 0], [0.08, 0.02], [0.022, 0.045], [0.018, 0.09], [0.036, 0.11], [0.018, 0.13], [0.045, 0.16], [0.095, 0.22], [0.1, 0.3], [0.09, 0.3], [0.08, 0.225], [0.001, 0.18]].map(q => new THREE.Vector2(q[0], q[1])), 24), matOro);
    caliz.material = matOro.clone(); caliz.material.side = THREE.DoubleSide;
    caliz.scale.setScalar(tam);
    caliz.position.set(0, altoBotin(0, 0) - 0.03 * tam, 0);
    caliz.rotation.z = 0.12;
    grpBotin.add(caliz);
  }
  g.add(grpBotin);

  // 3) Tapa abovedada con pivote en el borde trasero (se abre suavemente al interactuar con E)
  const pivTapa = new THREE.Group();
  pivTapa.position.set(0, hCaja, -prof * 0.5);
  const tapa = new Carpinteria(rnd);
  tapa.poner('madera', 'tapa_madera', escala);
  tapa.poner('metal', 'tapa_hierro', Object.assign({ foto: 0.5 }, escala));
  pivTapa.add(...tapa.mallas({ madera: matMadera, metal: matMetal }));
  pivTapa.userData.movil = true; // se abre (js/unir-piezas.js)
  g.add(pivTapa);

  // 4) Chispas doradas que brotan al abrir el cofre
  const colBrillo = new THREE.Color(botin === 'gemas' ? '#62e8ff' : '#ffd55a');
  const nChispas = 26;
  const posC = new Float32Array(nChispas * 3);
  const velC = new Float32Array(nChispas);
  for (let i = 0; i < nChispas; i++) {
    posC[i * 3] = (rnd() - 0.5) * w * 0.75;
    posC[i * 3 + 1] = hCaja + rnd() * 1.9 * tam;
    posC[i * 3 + 2] = (rnd() - 0.5) * prof * 0.72;
    velC[i] = 0.45 + rnd() * 0.65;
  }
  const geoC = new THREE.BufferGeometry();
  geoC.setAttribute('position', new THREE.BufferAttribute(posC, 3));
  const matC = new THREE.PointsMaterial({
    color: colBrillo, size: 0.09 * tam, map: texturaBruma(),
    transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const ptsC = new THREE.Points(geoC, matC);
  g.add(ptsC);

  let luzCofre = null;
  if (p.luz !== false) {
    luzCofre = new THREE.PointLight(colBrillo, p.abierto ? 12 : 0.1, 11 * tam, 1.45);
    luzCofre.position.set(0, hCaja + 0.65 * tam, 0.15 * tam);
    luzCofre.userData.intensidadBase = p.abierto ? 12 : 0;
    g.add(luzCofre);
  }

  let abierto = !!p.abierto;
  let apertura = abierto ? 1 : 0;

  const estado = {
    id: el.id,
    nombre: el.nombre || 'Cofre del tesoro',
    abierto,
    botin,
    radioInteraccion: Math.max(2.9, 2.6 * tam)
  };
  g.userData.esCofreTesoro = true;
  g.userData.cofreEstado = estado;
  g.userData.alternar = () => {
    abierto = !abierto;
    estado.abierto = abierto;
    return abierto;
  };

  g.userData.animar = (t, dt) => {
    const step = clamp(dt || 0.016, 0.001, 0.08);
    const objetivo = abierto ? 1 : 0;
    apertura += (objetivo - apertura) * Math.min(1, step * 5.8);
    pivTapa.rotation.x = -apertura * 1.68;
    const pulso = 0.85 + 0.15 * Math.sin(t * 3.4);
    grpBotin.visible = apertura > 0.02;
    matC.opacity = apertura * 0.92;
    ptsC.visible = apertura > 0.02;
    if (luzCofre) {
      const iLuz = apertura * 13 * pulso;
      luzCofre.userData.intensidadBase = iLuz;
      luzCofre.visible = iLuz > 0.15;
      if (luzCofre.visible) luzCofre.intensity = iLuz;
    }
    if (apertura > 0.02) {
      const arr = geoC.attributes.position.array;
      for (let i = 0; i < nChispas; i++) {
        arr[i * 3 + 1] += velC[i] * step;
        if (arr[i * 3 + 1] > hCaja + 2.2 * tam) {
          arr[i * 3 + 1] = hCaja + 0.15 * tam;
          arr[i * 3] = Math.sin(t * 4 + i * 2.1) * w * 0.35;
        }
      }
      geoC.attributes.position.needsUpdate = true;
    }
  };
  g.userData.animar(0, 0.016);

  return g;
}

