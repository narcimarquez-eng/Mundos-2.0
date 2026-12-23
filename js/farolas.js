// Farolas y faroles que se encienden de verdad al anochecer: cristal que brilla y un halo alrededor.
// Los modelos de Poly Haven llegan sin la transparencia del cristal (sale negro y opaco y tapa la bombilla): aquí se arregla.
// Todo comparte un solo encendido, setLuzFaroles(0…1), que Escena3D.setHora ajusta con la hora.
//   prepararFarol(material)       lo llama normalizeAsset (js/asset-registry.js) con cada material: reconoce «…_glass» y «…_bulb»
//   crearHalos(puntos, diametro)  un resplandor por punto { x, y, z }, todos en una sola orden de dibujo
//   focoDeFarol(partes)           centro del cristal de un modelo ya partido por extractInstancedParts, o null
import * as THREE from 'three';

const cristales = new Set(), bombillas = new Set();
let luz = 0;
const uLuz = { value: 0 }, uAlto = { value: 600 };

// Encendido (0 apagado, 1 noche) según lo clara que esté la hora (0 noche, 1 día)
export function encendidoPorDia(dia) {
  const u = Math.max(0, Math.min(1, (0.8 - dia) / 0.5));
  return u * u * (3 - 2 * u);
}

function aplicar() {
  // de día, cristal casi invisible; de noche, un panel cálido que deja ver la bombilla
  for (const m of cristales) { m.opacity = 0.14 + 0.38 * luz; m.emissiveIntensity = 1.5 * luz; }
  for (const m of bombillas) m.emissiveIntensity = 0.15 + 5 * luz;
  uLuz.value = luz;
}
export function setLuzFaroles(k) {
  const v = Math.max(0, Math.min(1, Number(k) || 0));
  if (Math.abs(v - luz) < 0.004 && v !== 0 && v !== 1 || v === luz) return luz;
  luz = v; aplicar();
  return luz;
}
export const luzFaroles = () => luz;

export function prepararFarol(m) {
  if (!m || !m.isMeshStandardMaterial) return null;
  if (/_glass$/i.test(m.name) && m.transparent) {
    // la foto del cristal no trae transparencia y es casi negra: fuera
    m.map = m.normalMap = m.roughnessMap = m.metalnessMap = null;
    m.color.set('#fff3da'); m.emissive.set('#ff9d3c'); m.roughness = 0.12; m.metalness = 0; m.depthWrite = false;
    cristales.add(m); aplicar();
    return 'cristal';
  }
  if (/_bulb$/i.test(m.name)) { m.emissive.set('#ffc56b'); bombillas.add(m); aplicar(); return 'bombilla'; }
  return null;
}
export const esCristalFarol = m => cristales.has(m);

export function focoDeFarol(partes) {
  const p = (partes || []).find(q => cristales.has(q.material));
  if (!p) return null;
  if (!p.geometry.boundingBox) p.geometry.computeBoundingBox();
  return p.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(p.localMatrix);
}

let matHalo = null, vista = null; // se crean al usarse: las pruebas del núcleo cargan este módulo con un three de mentira
export function crearHalos(puntos, diametro = 2.2) {
  vista = vista || new THREE.Vector4();
  if (!matHalo) matHalo = new THREE.ShaderMaterial({
    name: 'halo-farol', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uLuz, uAlto },
    vertexShader: `
      attribute float aTam; uniform float uAlto, uLuz; varying float vF;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = -mv.z;
        mv.xyz *= 1.0 - min(0.35, d * 0.5) / max(d, 0.01); // un poco hacia la cámara: que no lo parta el propio farol
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uLuz < 0.01 ? 0.0 : aTam * projectionMatrix[1][1] * uAlto * 0.5 / max(d, 0.5);
        vF = uLuz * exp(-d * 0.006) * smoothstep(0.4, 2.0, d);
      }`,
    fragmentShader: `
      varying float vF;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float a = pow(1.0 - r, 2.6) * 0.62 + pow(max(0.0, 1.0 - r * 3.2), 1.6) * 0.5;
        gl_FragColor = vec4(vec3(1.0, 0.66, 0.30) * a * vF, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(puntos.flatMap(p => [p.x, p.y, p.z]), 3));
  g.setAttribute('aTam', new THREE.Float32BufferAttribute(puntos.map(p => diametro * (p.escala || 1)), 1));
  const o = new THREE.Points(g, matHalo);
  o.name = 'halos-faroles'; o.renderOrder = 3; o.raycast = () => {};
  o.onBeforeRender = r => { r.getCurrentViewport(vista); uAlto.value = vista.w; o.material.uniformsNeedUpdate = true; };
  g.computeBoundingSphere(); g.boundingSphere.radius += diametro;
  return o;
}
