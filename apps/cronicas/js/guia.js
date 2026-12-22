// Columna de luz dorada sobre el destino de la historia: se ve de lejos y se apaga al llegar.
import * as THREE from 'three';

const ALTO = 70, CERCA = 9, LEJOS = 22;

export class Guia {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 128);
    d.addColorStop(0, '#000'); d.addColorStop(0.55, '#3a3a3a'); d.addColorStop(1, '#fff'); // brilla abajo y se pierde arriba
    g.fillStyle = d; g.fillRect(0, 0, 4, 128);
    this.tex = new THREE.CanvasTexture(c);
    this.mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc765').multiplyScalar(1.5), alphaMap: this.tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false });
    this.m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.75, ALTO, 12, 1, true).translate(0, ALTO / 2, 0), this.mat);
    this.m.visible = false; this.m.name = 'aventura-guia'; this.m.userData.sinRecorte = true;
    this.scene = scene; scene.add(this.m); this.t = 0;
  }

  // destino: { x, y, z } o null. pos: el jugador
  apagar() { this.mat.opacity = 0; this.m.visible = false; }

  actualizar(dt, destino, pos) {
    this.t += dt;
    let q = 0;
    if (destino) {
      const d = Math.hypot(destino.x - pos.x, destino.z - pos.z);
      q = 0.5 * Math.max(0, Math.min(1, (d - CERCA) / (LEJOS - CERCA))) * (0.85 + 0.15 * Math.sin(this.t * 2.2));
      // si cambia de sitio, se apaga en uno y se enciende en el otro; si solo se mueve un poco (una oveja), lo sigue
      const salto = Math.hypot(destino.x - this.m.position.x, destino.z - this.m.position.z) > 12;
      if (salto && this.mat.opacity > 0.02) q = 0; else this.m.position.set(destino.x, destino.y - 0.5, destino.z);
      const s = Math.max(1, d / 70); this.m.scale.set(s, 1, s); // de lejos no se queda en un hilo
    }
    this.mat.opacity += (q - this.mat.opacity) * (1 - Math.exp(-5 * dt));
    this.m.visible = this.mat.opacity > 0.015;
  }

  destruir() { this.scene.remove(this.m); this.m.geometry.dispose(); this.mat.dispose(); this.tex.dispose(); }
}
