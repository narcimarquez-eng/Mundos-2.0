// Drako: el modelo de «Playa del Perro» (Perro.py) con sus bisagras y sus movimientos, a pie, nadando, cavando y oliendo.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';

const { damp } = THREE.MathUtils;
const CABEZA = ['Cabeza', 'Frente', 'Hocico', 'MofleteIzq', 'MofleteDer', 'Mandibula', 'Nariz', 'Lengua', 'Ojo', 'Pupila', 'Reflejo', 'Ceja', 'Oreja', 'Cab'];

export class Drako {
  constructor() { this.grupo = new THREE.Group(); this.grupo.name = 'drako'; this.p = {}; this.fase = 0; this.t = 0; this.guau = 0; this.cava = 0; this.huele = 0; this.incl = 0; }

  async cargar(ruta) {
    const modelo = (await new GLTFLoader().loadAsync(ruta)).scene; modelo.updateMatrixWorld(true);
    const piezas = [...modelo.children];
    const bisagra = (nombres, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); modelo.add(g); g.updateMatrixWorld(true); for (const o of piezas) if (nombres.some(n => o.name.startsWith(n))) g.attach(o); return g; };
    const pata = n => [`Pata${n}`, `Pie${n}`], p = this.p;
    p.dI = bisagra(pata('DelIzq'), -0.24, 0.8, 0.55); p.dD = bisagra(pata('DelDer'), 0.24, 0.8, 0.55);
    p.tI = bisagra(pata('TraIzq'), -0.26, 0.7, -0.67); p.tD = bisagra(pata('TraDer'), 0.26, 0.7, -0.67);
    p.cola = bisagra(['Cola', 'PuntaCola'], 0, 1.05, -0.9); p.cabeza = bisagra(CABEZA, 0, 1.4, 0.95);
    modelo.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.name === 'Collar') this.collar = o; } });
    p.cuerpo = new THREE.Group(); p.cuerpo.add(modelo); p.cuerpo.scale.setScalar(0.42); this.grupo.add(p.cuerpo);
  }
  collarDorado() { if (this.collar) this.collar.material = new THREE.MeshStandardMaterial({ color: '#ffc21f', metalness: 0.65, roughness: 0.25, emissive: '#7a4a00', emissiveIntensity: 0.5 }); }

  // Premio de la montaña nevada: una bufanda roja, un poco más ancha que el collar
  bufanda() {
    if (!this.collar || this.abrigo) return;
    const g = this.collar.geometry.clone(); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); g.scale(1.14, 1.9, 1.14); g.translate(c.x, c.y, c.z);
    this.abrigo = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#d8262c', roughness: 0.95 })); this.abrigo.castShadow = true; this.collar.add(this.abrigo);
  }

  // e: { pos, rumbo, vel, enSuelo, nada, pendiente }
  actualizar(dt, e) {
    const p = this.p; if (!p.cuerpo) return;
    this.t += dt; this.guau = Math.max(0, this.guau - dt * 1.4); this.cava = Math.max(0, this.cava - dt); this.huele = Math.max(0, this.huele - dt);
    const ritmo = e.vel / 4, cava = this.cava > 0, aire = !e.enSuelo && !e.nada;
    this.fase += dt * (cava ? 18 : e.nada ? 9 : 6 + 5 * ritmo) * Math.max(ritmo, e.nada ? 0.6 : 0, cava ? 1 : 0);
    const s = Math.sin(this.fase), a = e.nada ? 0.9 : Math.min(ritmo, 1.3) * 0.6;
    if (cava) { p.dI.rotation.x = -0.6 + s * 0.7; p.dD.rotation.x = -0.6 - s * 0.7; p.tI.rotation.x = p.tD.rotation.x = 0; }
    else { p.dI.rotation.x = aire ? -0.6 : s * a; p.tD.rotation.x = aire ? 0.6 : s * a; p.dD.rotation.x = aire ? -0.6 : -s * a; p.tI.rotation.x = aire ? 0.6 : -s * a; }
    this.incl = damp(this.incl, aire ? 0 : e.pendiente || 0, 8, dt);
    p.cuerpo.rotation.set((cava ? 0.2 : 0) + this.incl, 0, Math.sin(this.fase * 0.5) * 0.03 * Math.min(ritmo, 1));
    p.cuerpo.position.y = e.enSuelo && !e.nada ? Math.abs(s) * 0.04 * Math.min(ritmo, 1) : 0;
    p.cola.rotation.y = Math.sin(this.t * (this.guau > 0 || e.vel > 0.5 || this.huele > 0 ? 16 : 7)) * 0.45;
    const baja = cava ? 0.35 : this.huele > 0 ? 0.62 + Math.sin(this.t * 14) * 0.05 : Math.sin(this.t * 1.3) * 0.03;
    p.cabeza.rotation.x = damp(p.cabeza.rotation.x, baja - Math.sin(Math.min(this.guau * 2, 1) * Math.PI) * 0.3, 12, dt);
    this.grupo.position.copy(e.pos); this.grupo.rotation.y = e.rumbo;
  }
}
