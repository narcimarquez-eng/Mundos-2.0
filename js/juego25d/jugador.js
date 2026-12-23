// El robot alado (glb/personajes/robot_alado.glb): carga el modelo, sus animaciones y decide cuál toca según el estado
// del cuerpo físico (js/juego25d/fisica.mjs). Mira de perfil, un poco girado hacia la cámara.
import * as THREE from 'three';

export const RUTA_ROBOT = 'glb/personajes/robot_alado.glb';
const GIRO_CAMARA = 0.32; // rad que se gira hacia la cámara (se le ve algo de frente)
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;

export class Jugador {
  constructor(scene) {
    this.raiz = new THREE.Group();
    this.raiz.name = 'jugador';
    this.cuerpo = new THREE.Group(); // dentro de la raíz: escala de aplastar/estirar
    this.raiz.add(this.cuerpo);
    scene.add(this.raiz);
    this.acciones = {};
    this.actual = null;
    this.giro = Math.PI / 2 - GIRO_CAMARA;
    this.aplastar = 0;
    this.listo = false;
  }

  async cargar(loader, ruta) {
    const g = await loader.loadAsync(ruta || RUTA_ROBOT);
    this.modelo = g.scene;
    this.modelo.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
    });
    this.cuerpo.add(this.modelo);
    this.mixer = new THREE.AnimationMixer(this.modelo);
    for (const clip of g.animations) this.acciones[clip.name] = this.mixer.clipAction(clip);
    // las de una sola vez se quedan en su último fotograma
    for (const n of ['hit', 'spin_slash', 'aerial_plunge', 'victory', 'backflip', 'thrust_lunge']) {
      const a = this.acciones[n];
      if (a && n !== 'victory') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    }
    this.usar('idle', 0);
    this.listo = true;
    return this;
  }

  // Cambia de animación con un fundido corto
  usar(nombre, fundido, opts) {
    const a = this.acciones[nombre];
    if (!a) return null;
    opts = opts || {};
    if (this.actual === nombre && !opts.reiniciar) return a;
    const prev = this.actual && this.acciones[this.actual];
    a.enabled = true; a.paused = false; a.setEffectiveWeight(1);
    a.reset();
    if (opts.inicio) a.time = opts.inicio;
    a.play();
    if (prev && prev !== a) prev.crossFadeTo(a, fundido == null ? 0.14 : fundido, false);
    this.actual = nombre;
    return a;
  }

  // c: cuerpo físico; est: { victoria, herido, ataque, invulnerable, muerto, doble, t }
  actualizar(dt, c, est, zCarril) {
    if (!this.listo) return;
    this.raiz.position.set(c.x, c.y, zCarril);
    // a dónde mira: a su lado, girado hacia la cámara (en la victoria, de frente)
    const objetivo = est.victoria ? 0.15 : (c.dir >= 0 ? Math.PI / 2 - GIRO_CAMARA : -(Math.PI / 2 - GIRO_CAMARA));
    let d = objetivo - this.giro;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.giro += d * Math.min(1, dt * 16);
    this.raiz.rotation.y = this.giro;
    // inclinación al planear y al correr deprisa
    const inclina = c.planeando ? 0 : c.colgado ? 0.18 : (c.enSuelo ? clamp(Math.abs(c.vx) / 19, 0, 1) * 0.12 : 0);
    this.cuerpo.rotation.x = lerp(this.cuerpo.rotation.x, inclina, Math.min(1, dt * 8));
    // aplastar al aterrizar y estirar al saltar
    this.aplastar *= Math.exp(-dt * 10);
    const s = this.aplastar;
    this.cuerpo.scale.set(1 + s * 0.35, 1 - s * 0.45, 1 + s * 0.35);

    let nombre = 'idle', escala = 1, tiempo = null;
    const vx = Math.abs(c.vx);
    if (est.victoria) nombre = 'victory';
    else if (est.muerto || est.herido) nombre = 'hit';
    else if (est.impulso) { nombre = 'thrust_lunge'; escala = 2.4; }
    else if (est.ataque) { nombre = 'spin_slash'; escala = 2.3; }
    else if (c.colgado) { nombre = 'jump'; tiempo = 0.5; }
    else if (est.doble) { nombre = 'backflip'; escala = 3.6; }
    else if (c.nadando) { nombre = 'swim'; escala = clamp(0.7 + vx / 5, 0.7, 1.9) * (c.vy > 1 ? 1.3 : 1); }
    else if (c.picado) { nombre = 'aerial_plunge'; escala = 1.7; }
    else if (c.planeando) { nombre = 'swim'; escala = 1.3; }
    else if (!c.enSuelo) {
      nombre = 'jump';
      tiempo = c.vy > 0 ? lerp(0.62, 0.34, clamp(c.vy / 17, 0, 1)) : lerp(0.68, 0.92, clamp(-c.vy / 22, 0, 1));
    } else if (c.agachado) { nombre = 'crouch'; escala = 0.6 + vx * 0.2; }
    else if (vx > 6.8) { nombre = 'run'; escala = clamp(vx / 11, 0.85, 1.75); }
    else if (vx > 0.35) { nombre = 'walk'; escala = clamp(vx / 3.3, 0.7, 2.3); }

    const nuevo = this.actual !== nombre;
    const a = this.usar(nombre, nombre === 'jump' || this.actual === 'jump' ? 0.09 : 0.15, { reiniciar: est.reiniciar });
    if (a) {
      a.timeScale = escala;
      if (tiempo != null) { a.paused = true; a.time = tiempo; }
      else a.paused = false;
      // picado: tras la voltereta se queda en la postura de caída
      if (nombre === 'aerial_plunge' && a.time > 1.05) a.time = 0.9;
      if (nuevo && nombre === 'aerial_plunge') a.time = 0;
    }
    this.mixer.update(dt);
    // parpadeo mientras es invulnerable
    this.raiz.visible = !est.invulnerable || Math.floor(est.t * 18) % 2 === 0;
  }

  golpeAterrizaje(fuerza) { this.aplastar = Math.max(this.aplastar, clamp(fuerza, 0, 1)); }
}
