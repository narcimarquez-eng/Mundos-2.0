// Criaturas con esqueleto para los peligros 'patrulla' (props.criatura): en vez del bicho de bolas y conos se ve un modelo
// animado de assets/models/criaturas/ (animaJS / Salón 3D, MIT), con su sombra de contacto. En el editor y en el mundo
// pequeño andan según Escenario.estadoPeligro; un juego puede llevarlas él con g.userData.criatura.poner(estado):
//   { x, y, z, dir: 1 | -1 (hacia ±X), anim: 'quieto' | 'andar' | 'correr' | 'volar' | 'planear' | 'alerta' | 'ataque' | 'golpe' | 'muere',
//     vel: m/s, giroCamara: rad, opacidad: 0-1, tinte: 0-1 (destello blanco) }
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const RUTA_CRIATURAS = 'assets/models/criaturas/';
// altura: metros del modelo. paso y carrera: m/s a los que no le patinan las patas. clips: nombre de cada animación
export const CRIATURAS = {
  jabali: { archivo: 'jabali.glb', altura: 1.35, paso: 1.1, carrera: 6.6, clips: { andar: 'Walk', correr: 'Run', quieto: 'Idle', alerta: 'Attack', ataque: 'Attack', cansado: 'Stun', golpe: 'Hit', muere: 'Death' }, nombre: 'Jabalí' },
  lobo: { archivo: 'lobo.glb', altura: 1.3, paso: 1.3, carrera: 7, clips: { andar: 'Walk', correr: 'Run', quieto: 'Idle', alerta: 'Bite', ataque: 'Pounce', cansado: 'Sit', golpe: 'Hit', muere: 'Death' }, nombre: 'Lobo' },
  oso: { archivo: 'oso.glb', altura: 2.0, paso: 1.5, carrera: 6.8, clips: { andar: 'Walk', correr: 'Run', quieto: 'Idle', alerta: 'Roar', ataque: 'Attack', cansado: 'Idle', golpe: 'Hit', muere: 'Death' }, nombre: 'Oso' },
  orco: { archivo: 'orco_hacha.glb', altura: 1.95, paso: 1.5, carrera: 3.4, clips: { andar: 'Walk', correr: 'Walk', quieto: 'Idle', alerta: 'JumpBite', ataque: 'Attack', cansado: 'Idle', golpe: 'Hit', muere: 'Death' }, nombre: 'Orco' },
  bestia: { archivo: 'bestia_acorazada.glb', altura: 1.55, paso: 1.4, carrera: 6.5, clips: { andar: 'Walk', correr: 'Run', quieto: 'Idle', alerta: 'Bite', ataque: 'Pounce', cansado: 'Sit', golpe: 'Hit', muere: 'Death' }, nombre: 'Bestia acorazada' },
  dragon: { archivo: 'dragon.glb', altura: 1.7, paso: 1.6, carrera: 4, clips: { andar: 'Walk', correr: 'Walk', volar: 'Flap', planear: 'Glide', quieto: 'Idle', alerta: 'Flap', ataque: 'Bite', cansado: 'Sit', golpe: 'Hit', muere: 'Death', despegar: 'TakeOff', posarse: 'Land' }, nombre: 'Dragón' }
};
const UNA_VEZ = new Set(['muere', 'golpe', 'ataque', 'posarse', 'despegar']);

// Sombra redonda y suave bajo un cuerpo: sirve con las sombras apagadas (móvil) y marca dónde se va a caer
let TEX_SOMBRA = null;
function texSombra() {
  if (TEX_SOMBRA) return TEX_SOMBRA;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,0.62)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (TEX_SOMBRA = new THREE.CanvasTexture(c));
}
const GEO_SOMBRA = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function crearSombraBajo(ancho, fondo, opacidad = 0.55) {
  const m = new THREE.Mesh(GEO_SOMBRA, new THREE.MeshBasicMaterial({ map: texSombra(), color: '#000000', transparent: true, opacity: opacidad, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.scale.set(ancho, 1, fondo); m.renderOrder = 1; m.name = 'sombra-bajo'; m.userData.opacidad = opacidad;
  return m;
}

// Cambia el color del modelo por otro conservando el dibujo de su textura (claros y oscuros)
function recolorear(mat, color) {
  const u = { value: new THREE.Color(color) };
  mat.onBeforeCompile = s => {
    s.uniforms.uRecolor = u;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRecolor;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float cLuz = dot(diffuseColor.rgb, vec3(0.45, 0.4, 0.15)); // los rojos pesan más: son las escamas claras
      diffuseColor.rgb = mix(uRecolor * 0.16, mix(uRecolor, vec3(1.0), 0.35), clamp(pow(cLuz * 3.4, 0.8), 0.0, 1.0));`);
  };
  mat.customProgramCacheKey = () => 'criatura-recolor';
}

// ctx: { cargarModelo }. p: props del peligro (criatura, altura, tinteColor o recolor). Devuelve un grupo con userData.criatura
export function crearCriatura(ctx, p) {
  const def = CRIATURAS[p.criatura] || CRIATURAS.jabali, g = new THREE.Group(), cuerpo = new THREE.Group();
  const alto = p.altura || def.altura; // altura del modelo en metros
  g.add(cuerpo);
  const sombra = crearSombraBajo(alto * 1.5, alto * 0.9); sombra.position.y = 0.04; g.add(sombra);
  const est = { mixer: null, acciones: {}, actual: null, giro: 0, mats: [], listo: false };
  const cr = g.userData.criatura = { def, alto, cuerpo, sombra, est, poner, get listo() { return est.listo; } };
  cr.promesa = ctx.cargarModelo(RUTA_CRIATURAS + def.archivo).then(m => {
    if (!m) return false;
    m.escena.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(m.escena), s = alto / Math.max(0.01, caja.max.y - caja.min.y);
    const o = SkeletonUtils.clone(m.escena), propios = new Map();
    o.traverse(q => {
      if (!q.isMesh) return;
      q.castShadow = q.receiveShadow = true; q.frustumCulled = false;
      const copia = mt => { if (!propios.has(mt)) { const k = mt.clone(); if (p.recolor) recolorear(k, p.recolor); else if (p.tinteColor) k.color.multiply(new THREE.Color(p.tinteColor)); k.userData.emisivo = k.emissive ? k.emissive.clone() : null; k.userData.fuerza = k.emissiveIntensity; propios.set(mt, k); est.mats.push(k); } return propios.get(mt); };
      q.material = Array.isArray(q.material) ? q.material.map(copia) : copia(q.material);
    });
    o.scale.multiplyScalar(s); o.position.y = -caja.min.y * s;
    cuerpo.add(o);
    est.mixer = new THREE.AnimationMixer(o);
    for (const c of m.animaciones) est.acciones[c.name] = est.mixer.clipAction(c);
    est.listo = true;
    return true;
  });
  function clip(anim) { const n = def.clips[anim] || def.clips.quieto; return est.acciones[n] ? n : def.clips.quieto; }
  let animPrev = null;
  function poner(e, dt) {
    g.visible = e.visible !== false;
    const giro = e.dir >= 0 ? Math.PI / 2 - (e.giroCamara == null ? 0.25 : e.giroCamara) : -(Math.PI / 2 - (e.giroCamara == null ? 0.25 : e.giroCamara));
    let d = giro - est.giro; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    est.giro += d * Math.min(1, dt * (e.giraRapido || 9)); cuerpo.rotation.y = est.giro; cuerpo.rotation.x = e.inclina || 0;
    if (!est.listo) return;
    const n = clip(e.anim), a = est.acciones[n], una = UNA_VEZ.has(e.anim);
    if (a && (est.actual !== n || (una && animPrev !== e.anim))) {
      const prev = est.actual && est.acciones[est.actual];
      a.reset(); a.setLoop(una ? THREE.LoopOnce : THREE.LoopRepeat, una ? 1 : Infinity); a.clampWhenFinished = una; a.enabled = true; a.setEffectiveWeight(1); a.play();
      if (prev && prev !== a) prev.crossFadeTo(a, 0.16, false);
      est.actual = n;
    }
    animPrev = e.anim;
    if (a) a.timeScale = (e.ritmo || 1) * (e.anim === 'andar' ? THREE.MathUtils.clamp((e.vel || 1) / def.paso, 0.6, 2.4) : e.anim === 'correr' ? THREE.MathUtils.clamp((e.vel || 6) / def.carrera, 0.6, 2.6) : 1);
    est.mixer.update(dt);
    const op = e.opacidad == null ? 1 : e.opacidad, t = e.tinte || 0;
    for (const m of est.mats) {
      if (m.transparent !== op < 1) { m.transparent = op < 1; m.needsUpdate = true; }
      m.opacity = op;
      if (m.userData.emisivo) { m.emissive.copy(m.userData.emisivo); if (t > 0) m.emissive.lerp(BLANCO, t); m.emissiveIntensity = t > 0 ? Math.max(m.userData.fuerza, t * 1.6) : m.userData.fuerza; }
    }
    sombra.material.opacity = sombra.userData.opacidad * op;
  }
  return g;
}
const BLANCO = new THREE.Color('#ffffff');
