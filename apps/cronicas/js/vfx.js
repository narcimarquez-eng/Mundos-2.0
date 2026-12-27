// VFX del Modo Aventura: partículas en un único THREE.Points con reserva (brasas, polvo dorado, luciérnagas,
// chispas de impacto), estelas de espada, telegrafiados en el suelo, ondas, pilares de luz de los Sellos,
// arcos hacia el Portal y barreras arcanas. Todo con materiales aditivos emisivos (toneMapped: false → bloom).
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const MAX_PART = 2200;

function texturaPunto() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function texturaDegradadoVertical() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  gr.addColorStop(0.85, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  return t;
}

function texturaRunas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3;
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      g.beginPath();
      const s = (x * 7 + y * 13) % 5;
      if (s === 0) { g.moveTo(x + 8, y + 6); g.lineTo(x + 24, y + 26); g.moveTo(x + 24, y + 6); g.lineTo(x + 8, y + 26); }
      else if (s === 1) { g.arc(x + 16, y + 16, 9, 0, Math.PI * 1.5); }
      else if (s === 2) { g.moveTo(x + 16, y + 4); g.lineTo(x + 16, y + 28); g.moveTo(x + 8, y + 12); g.lineTo(x + 24, y + 20); }
      else if (s === 3) { g.moveTo(x + 6, y + 26); g.lineTo(x + 16, y + 6); g.lineTo(x + 26, y + 26); }
      else { g.rect(x + 9, y + 9, 14, 14); }
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export class VFX {
  constructor(scene, alturaEn) {
    this.scene = scene;
    this.alturaEn = alturaEn;
    this.grupo = new THREE.Group();
    this.grupo.name = 'aventura-vfx';
    scene.add(this.grupo);
    this._texPunto = texturaPunto();
    this._texGrad = texturaDegradadoVertical();
    this._texRunas = texturaRunas();
    this._crearParticulas();
    this.efectos = []; // { obj, t, dur, upd(e, k), fin() }
    this.pilares = [];
    this.barreras = [];
  }

  // ---------------------------------------------------------------------------
  // Partículas
  // ---------------------------------------------------------------------------
  _crearParticulas() {
    const g = new THREE.BufferGeometry();
    this.pPos = new Float32Array(MAX_PART * 3);
    this.pCol = new Float32Array(MAX_PART * 3);
    this.pTam = new Float32Array(MAX_PART);
    this.pVel = new Float32Array(MAX_PART * 3);
    this.pVida = new Float32Array(MAX_PART);
    this.pVidaMax = new Float32Array(MAX_PART);
    this.pTamBase = new Float32Array(MAX_PART);
    this.pGrav = new Float32Array(MAX_PART);
    this.pBase = new Float32Array(MAX_PART * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('tam', new THREE.BufferAttribute(this.pTam, 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      uniforms: { mapa: { value: this._texPunto }, escalaPx: { value: 600 } },
      vertexShader: `uniform float escalaPx; attribute float tam; varying vec3 vCol; void main(){ vCol = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = tam * escalaPx / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D mapa; varying vec3 vCol; void main(){ vec4 t = texture2D(mapa, gl_PointCoord); if (t.a < 0.02) discard; gl_FragColor = vec4(vCol * t.a, t.a); }`,
      vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    this.puntos = new THREE.Points(g, m);
    this.puntos.frustumCulled = false;
    this.puntos.renderOrder = 5;
    this.grupo.add(this.puntos);
    this._sigP = 0;
  }

  setAltoPantalla(px) { this.puntos.material.uniforms.escalaPx.value = px * 0.85; }

  emitir(x, y, z, opts) {
    const o = opts || {};
    const n = o.n || 1;
    const col = new THREE.Color(o.color || '#ffd27a');
    for (let k = 0; k < n; k++) {
      const i = this._sigP; this._sigP = (this._sigP + 1) % MAX_PART;
      const s = o.dispersion || 0;
      this.pPos[i * 3] = x + (Math.random() - 0.5) * s;
      this.pPos[i * 3 + 1] = y + (Math.random() - 0.5) * s * (o.dispY == null ? 1 : o.dispY);
      this.pPos[i * 3 + 2] = z + (Math.random() - 0.5) * s;
      const v = o.vel || 2;
      const dir = o.dir;
      if (dir) {
        this.pVel[i * 3] = dir.x * v + (Math.random() - 0.5) * (o.abanico || 1);
        this.pVel[i * 3 + 1] = dir.y * v + (Math.random() - 0.5) * (o.abanico || 1);
        this.pVel[i * 3 + 2] = dir.z * v + (Math.random() - 0.5) * (o.abanico || 1);
      } else {
        const a = Math.random() * Math.PI * 2, e = (Math.random() - 0.3) * Math.PI * 0.5;
        this.pVel[i * 3] = Math.cos(a) * Math.cos(e) * v * Math.random();
        this.pVel[i * 3 + 1] = Math.sin(e) * v * Math.random() + (o.subida || 0);
        this.pVel[i * 3 + 2] = Math.sin(a) * Math.cos(e) * v * Math.random();
      }
      const vida = (o.vida || 0.8) * (0.6 + Math.random() * 0.6);
      this.pVida[i] = vida; this.pVidaMax[i] = vida;
      this.pTamBase[i] = (o.tam || 0.25) * (0.6 + Math.random() * 0.8);
      this.pGrav[i] = o.gravedad == null ? 0 : o.gravedad;
      const c2 = o.variar ? col.clone().offsetHSL((Math.random() - 0.5) * o.variar, 0, 0) : col;
      this.pCol[i * 3] = c2.r; this.pCol[i * 3 + 1] = c2.g; this.pCol[i * 3 + 2] = c2.b;
      this.pBase[i * 3] = c2.r; this.pBase[i * 3 + 1] = c2.g; this.pBase[i * 3 + 2] = c2.b;
    }
  }

  chispas(p, color, n) { this.emitir(p.x, p.y, p.z, { n: n || 18, color: color || '#ffcf6a', vel: 9, vida: 0.45, tam: 0.18, gravedad: 12, dispersion: 0.3, variar: 0.05 }); }

  _actualizarParticulas(dt) {
    for (let i = 0; i < MAX_PART; i++) {
      if (this.pVida[i] <= 0) { this.pTam[i] = 0; continue; }
      this.pVida[i] -= dt;
      const k = Math.max(0, this.pVida[i] / this.pVidaMax[i]);
      this.pVel[i * 3 + 1] -= this.pGrav[i] * dt;
      this.pPos[i * 3] += this.pVel[i * 3] * dt;
      this.pPos[i * 3 + 1] += this.pVel[i * 3 + 1] * dt;
      this.pPos[i * 3 + 2] += this.pVel[i * 3 + 2] * dt;
      const f = Math.min(1, k * 2.5) * Math.min(1, (1 - k) * 8 + 0.2);
      this.pTam[i] = this.pTamBase[i] * (0.4 + 0.6 * f);
      this.pCol[i * 3] = this.pBase[i * 3] * f; this.pCol[i * 3 + 1] = this.pBase[i * 3 + 1] * f; this.pCol[i * 3 + 2] = this.pBase[i * 3 + 2] * f;
    }
    const g = this.puntos.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.attributes.tam.needsUpdate = true;
  }

  // Partículas ambientales alrededor de la cámara según la región
  ambiente(centro, region, dt, intensidad) {
    const k = intensidad == null ? 1 : intensidad;
    this._accAmb = (this._accAmb || 0) + dt * 26 * k;
    while (this._accAmb > 1) {
      this._accAmb -= 1;
      const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 26;
      const x = centro.x + Math.cos(a) * r, z = centro.z + Math.sin(a) * r;
      const y = this.alturaEn(x, z) + 0.6 + Math.random() * 5;
      if (region === 'bosque') this.emitir(x, y, z, { color: '#c8ff6a', vel: 0.6, vida: 4, tam: 0.12, subida: 0.15 });
      else if (region === 'bastion' || region === 'cumbre') this.emitir(x, y, z, { color: '#ff8a3a', vel: 0.5, vida: 3.5, tam: 0.1, subida: 0.6 });
      else if (region === 'cascada') this.emitir(x, y, z, { color: '#8fe8ff', vel: 0.4, vida: 4, tam: 0.1, subida: 0.2 });
      else if (region === 'arena') this.emitir(x, y - 0.4, z, { color: '#c9a878', vel: 1.6, vida: 2.4, tam: 0.14, subida: 0.1 });
      else if (region === 'nieve') this.emitir(x, y + 1.5, z, { color: '#f2f8ff', vel: 1.1, vida: 3.2, tam: 0.1, subida: -0.7 });
      else this.emitir(x, y, z, { color: '#ffd98a', vel: 0.35, vida: 5, tam: 0.09, subida: 0.12 });
    }
  }

  // ---------------------------------------------------------------------------
  // Efectos con vida (estelas, telegrafiados, ondas)
  // ---------------------------------------------------------------------------
  _agregar(obj, dur, upd, fin) {
    this.grupo.add(obj);
    const e = { obj, t: 0, dur, upd, fin, vivo: true };
    this.efectos.push(e);
    return e;
  }

  quitar(e) {
    if (!e || !e.vivo) return;
    e.vivo = false;
    this.grupo.remove(e.obj);
    e.obj.traverse(o => { if (o.geometry && !o.userData.geoCompartida) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    if (e.fin) e.fin(e);
  }

  // Estela de espada: arco de anillo parcial orientado según el golpe
  // contra: contraataque, del tamaño normal pero blanca
  estela(origen, yaw, paso, sobrecarga, contra, tinte) {
    const radioInt = sobrecarga ? 0.6 : 0.9, radioExt = sobrecarga ? 4.0 : 2.7;
    const arco = paso === 2 ? Math.PI * 0.55 : Math.PI * 1.05;
    const geo = new THREE.RingGeometry(radioInt, radioExt, 36, 1, -arco / 2, arco);
    const mat = new THREE.MeshBasicMaterial({
      color: sobrecarga ? new THREE.Color(2.4, 1.6, 0.5) : contra ? new THREE.Color(1.7, 1.7, 1.5) : tinte ? new THREE.Color(tinte).multiplyScalar(2) : new THREE.Color(0.9, 1.6, 2.2),
      transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      depthWrite: false, toneMapped: false, alphaMap: this._texGrad
    });
    const m = new THREE.Mesh(geo, mat);
    const piv = new THREE.Group();
    piv.position.set(origen.x, origen.y + 1.15, origen.z);
    piv.rotation.y = yaw;
    m.rotation.x = -Math.PI / 2;
    // inclinación distinta por golpe: diagonal, revés amplio, estocada
    if (paso === 0) { m.rotation.y = 0.55; }
    else if (paso === 1) { m.rotation.y = -0.35; m.rotation.x = -Math.PI / 2 + 0.1; }
    else { m.rotation.z = Math.PI / 2; m.scale.set(0.7, 1.6, 1); }
    m.rotation.z += Math.PI / 2;
    piv.add(m);
    return this._agregar(piv, 0.2, (e, k) => {
      mat.opacity = 0.85 * (1 - k);
      m.scale.multiplyScalar(1 + 0.012);
    });
  }

  // Disco o sector telegrafiado en el suelo que se llena hasta el golpe. propio: la zona de una habilidad del héroe, solo el borde
  // (lo que se llena de color es siempre un peligro)
  telegrafo(x, z, opts) {
    const o = opts || {};
    const radio = o.radio || 3;
    const arco = o.arco || Math.PI * 2;
    const yaw = o.yaw || 0;
    const dur = o.dur || 1;
    const grupo = new THREE.Group();
    const y = this._alturaMaxDisco(x, z, radio) + 0.12;
    grupo.position.set(x, y, z);
    grupo.rotation.y = yaw;
    const col = new THREE.Color(o.color || '#ffae2e');
    const fondo = new THREE.Mesh(
      new THREE.CircleGeometry(radio, 48, Math.PI / 2 - arco / 2, arco).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
    );
    const borde = new THREE.Mesh(
      new THREE.RingGeometry(radio * 0.96, radio, 64, 1, Math.PI / 2 - arco / 2, arco).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.8), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
    );
    const relleno = new THREE.Mesh(
      new THREE.CircleGeometry(radio, 48, Math.PI / 2 - arco / 2, arco).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.4), transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
    );
    relleno.scale.setScalar(0.01);
    if (o.propio) { relleno.visible = false; fondo.material.opacity = 0.07; }
    grupo.add(fondo, borde, relleno);
    grupo.renderOrder = 4;
    return this._agregar(grupo, dur, (e, k) => {
      relleno.scale.setScalar(Math.max(0.01, k));
      borde.material.opacity = o.propio ? 0.5 * (1 - k * k) + 0.15 : 0.6 + 0.4 * Math.sin(k * 30);
    });
  }

  // Franja en el suelo por donde va a pasar una embestida; se llena de atrás adelante y sigue el relieve
  telegrafoRecto(x, z, { largo, ancho, yaw, dur, color = '#ff5a2e' }) {
    const N = 24, grupo = new THREE.Group(), sn = Math.sin(yaw), cs = Math.cos(yaw), col = new THREE.Color(color), y0 = this.alturaEn(x, z);
    const tira = (w, brillo, op) => {
      const g = new THREE.PlaneGeometry(w, largo, 2, N).rotateX(Math.PI / 2).translate(0, 0, largo / 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i); p.setY(i, this.alturaEn(x + sn * b + cs * a, z + cs * b - sn * a) - y0 + 0.14); }
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(brillo), transparent: true, opacity: op, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.renderOrder = 4; grupo.add(m); return m;
    };
    tira(ancho, 1, 0.2);
    const relleno = tira(ancho * 0.86, 1.5, 0.42), total = relleno.geometry.index.count, desde = relleno.geometry.attributes.position.getZ(0) > largo / 2; // orden de las filas del plano
    grupo.position.set(x, y0, z); grupo.rotation.y = yaw;
    return this._agregar(grupo, dur, (e, k) => { const n = Math.round(k * N) * (total / N); relleno.geometry.setDrawRange(desde ? total - n : 0, n); });
  }

  _alturaMaxDisco(x, z, r) {
    let h = this.alturaEn(x, z);
    for (let a = 0; a < 6; a++) { const an = a / 6 * Math.PI * 2; h = Math.max(h, this.alturaEn(x + Math.cos(an) * r * 0.8, z + Math.sin(an) * r * 0.8)); }
    return h;
  }

  // Línea de puntería de un arquero. El efecto tiene apuntar(x0, y0, z0, x1, y1, z1, fijada)
  mira(dur) {
    const mat = new THREE.MeshBasicMaterial({ color: '#ff8a4a', transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5).rotateX(Math.PI / 2).translate(0, 0, 0.5), mat);
    m.visible = false;
    const e = this._agregar(m, dur + 0.5, () => {});
    e.apuntar = (x0, y0, z0, x1, y1, z1, fijada) => {
      m.visible = true;
      m.position.set(x0, y0, z0); m.lookAt(x1, y1, z1);
      const g = fijada ? 2.2 : 1;
      m.scale.set(g, g, Math.hypot(x1 - x0, y1 - y0, z1 - z0));
      mat.opacity = fijada ? 0.95 : 0.45; mat.color.set(fijada ? '#ff2a14' : '#ffb06a');
    };
    return e;
  }

  // Onda expansiva (anillo que crece); devuelve el efecto para consultar el radio actual
  onda(x, z, opts) {
    const o = opts || {};
    const rMax = o.radio || 8, dur = o.dur || 0.6;
    const col = new THREE.Color(o.color || '#ffd36a');
    const mat = new THREE.MeshBasicMaterial({ color: col.multiplyScalar(2), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 64).rotateX(-Math.PI / 2), mat);
    m.position.set(x, this.alturaEn(x, z) + 0.25, z);
    const e = this._agregar(m, dur, (ef, k) => {
      const r = 0.5 + (rMax - 0.5) * k;
      ef.radio = r;
      m.scale.set(r, 1, r);
      m.position.y = this.alturaEn(x, z) + 0.25;
      mat.opacity = 0.9 * (1 - k * k);
    });
    e.radio = 0.5;
    return e;
  }

  // Rayo quebrado que cae sobre (x, y, z)
  rayo(x, y, z, color) {
    const p = [], alto = 6, n = 7, q = () => Math.random() - 0.5; let a = [x + q() * 1.6, y + alto, z + q() * 1.6];
    for (let i = 1; i <= n; i++) { // dos cintas cruzadas por tramo: se ven desde cualquier lado
      const k = i / n, b = i === n ? [x, y + 0.2, z] : [x + q() * 1.3 * (1 - k * 0.5), y + alto * (1 - k), z + q() * 1.3 * (1 - k * 0.5)], g = 0.05;
      for (const [dx, dz] of [[g, 0], [0, g]]) p.push(a[0] - dx, a[1], a[2] - dz, a[0] + dx, a[1], a[2] + dz, b[0], b[1], b[2], b[0] - dx, b[1], b[2] - dz, a[0] + dx, a[1], a[2] + dz, b[0] + dx, b[1], b[2] + dz);
      a = b;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5), transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    this.emitir(x, y + 0.8, z, { n: 24, color, vel: 5, vida: 0.4, tam: 0.2, gravedad: 6 });
    return this._agregar(new THREE.Mesh(geo, mat), 0.26, (e, k) => { mat.opacity = (1 - k) * (Math.random() < 0.25 ? 0.4 : 1); });
  }

  destello(p, color, escala) {
    const mat = new THREE.SpriteMaterial({ map: this._texPunto, color: new THREE.Color(color || '#fff2c0').multiplyScalar(2.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(mat);
    s.position.copy(p);
    const esc = escala || 3;
    return this._agregar(s, 0.35, (e, k) => { s.scale.setScalar(esc * (0.5 + k)); mat.opacity = 1 - k; });
  }

  // Media luna luminosa y plana, de punta a punta en `arco` y abierta hacia +Z; se apaga por los bordes. cola: además se apaga hacia un
  // extremo, como el rastro de un tajo. Quien la pide la mueve y la quita (habilidades-escena.js)
  mediaLuna(color, radio, arco = Math.PI * 0.9, cola = false, filo = 0.45) {
    const N = 32, M = 4, geo = new THREE.RingGeometry(radio * filo, radio, N, M, -arco / 2, arco), c = new Float32Array((N + 1) * (M + 1) * 3), perfil = [0, 0.25, 0.6, 1, 0];
    for (let m = 0, k = 0; m <= M; m++) for (let n = 0; n <= N; n++, k += 3) { const t = n / N, a = perfil[m] * (cola ? t * t * Math.min(1, (1 - t) / 0.3) : Math.sin(t * Math.PI)); c[k] = c[k + 1] = c[k + 2] = a; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.rotateZ(Math.PI / 2).rotateX(Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    m.frustumCulled = false; this.grupo.add(m);
    return m;
  }

  // Tajo de una habilidad: la media luna barre `arco` de un lado a otro. lado: 1 o -1; inclina: rad
  corte(x, y, z, yaw, { color, radio, arco, lado = 1, inclina = 0.2, dur = 0.26 }) {
    const piv = new THREE.Group(), a = Math.min(arco, Math.PI * 1.5), m = this.mediaLuna(color, radio, a, true, 0.5); piv.position.set(x, y, z); piv.rotation.set(0, yaw, inclina * lado, 'YXZ'); m.scale.x = lado; piv.add(m);
    return this._agregar(piv, dur, (e, k) => { m.rotation.y = lado * (1 - Math.min(1, k * 1.8)) * a * -0.35; m.material.opacity = 0.95 * (1 - k * k); });
  }

  // Columna de luz que cae de golpe y se apaga
  columna(x, y, z, { color, radio = 2, alto = 14, dur = 0.7 }) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, alphaMap: this._texGrad });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radio * 0.7, radio, alto, 20, 1, true).translate(0, alto / 2, 0), mat); m.position.set(x, y, z);
    return this._agregar(m, dur, (e, k) => { const s = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) * 0.5; m.scale.set(s, 1, s); mat.opacity = 0.9 * (1 - k * k); });
  }

  // Bola o flecha de luz que va de (x, y, z) a `hasta` y al llegar llama a fin
  caida(x, y, z, { color, dur = 0.4, gordo = 1, hasta, fin }) {
    const mat = new THREE.SpriteMaterial({ map: this._texPunto, color: new THREE.Color(color).multiplyScalar(2.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(mat); s.scale.setScalar(gordo); s.position.set(x, y, z);
    return this._agregar(s, dur, (e, k) => {
      s.position.set(x + (hasta.x - x) * k, y + (hasta.y - y) * k, z + (hasta.z - z) * k);
      this.emitir(s.position.x, s.position.y, s.position.z, { n: gordo > 1.5 ? 3 : 2, color, vel: 0.5, vida: 0.32, tam: gordo * 0.26, dispersion: gordo * 0.3 });
    }, e => { if (fin && e.t >= e.dur) fin(); });
  }

  // Rastro de la esquiva: silueta fantasma que se desvanece
  fantasma(obj, tinte) {
    // con esqueleto, SkeletonUtils.clone liga la copia a huesos propios: queda congelada en la pose de la esquiva
    let conPiel = false;
    obj.traverse(o => { if (o.isSkinnedMesh) conPiel = true; });
    const ud = obj.userData; obj.userData = {}; // el de un enemigo lleva dentro su animación, y copiarlo falla
    const clon = conPiel ? SkeletonUtils.clone(obj) : obj.clone(true); obj.userData = ud;
    clon.traverse(o => {
      if (o.isMesh) o.userData.geoCompartida = true;
      if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: tinte ? new THREE.Color(tinte).multiplyScalar(1.6) : new THREE.Color(0.5, 1.2, 2.0), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    });
    return this._agregar(clon, 0.3, (e, k) => {
      clon.traverse(o => { if (o.isMesh) o.material.opacity = 0.35 * (1 - k); });
    });
  }

  // ---------------------------------------------------------------------------
  // Pilares de luz de los Sellos y arcos hacia el Portal Norte
  // ---------------------------------------------------------------------------
  pilarSello(base, portal, color) {
    const col = new THREE.Color(color || '#ffcf5a');
    const g = new THREE.Group();
    const alto = 160;
    const matPilar = new THREE.MeshBasicMaterial({ color: col.clone(), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, alphaMap: this._texGrad, fog: false });
    const cil = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3.2, alto, 24, 1, true), matPilar);
    cil.position.set(base.x, base.y + alto / 2, base.z);
    cil.rotation.x = Math.PI; // degradado: brillante abajo
    const nucleo = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, alto, 12, 1, true), matPilar.clone());
    nucleo.material.color = col.clone().lerp(new THREE.Color(1, 1, 1), 0.3);
    nucleo.position.copy(cil.position); nucleo.rotation.x = Math.PI;
    g.add(cil, nucleo);
    // Arco hacia el portal
    const p0 = new THREE.Vector3(base.x, base.y + alto * 0.92, base.z);
    const p2 = new THREE.Vector3(portal.x, portal.y + 60, portal.z);
    const p1 = p0.clone().lerp(p2, 0.5); p1.y = Math.max(p0.y, p2.y) + 70;
    const curva = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const matArco = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 80, 1.8, 8, false), matArco);
    tubo.geometry.setDrawRange(0, 0);
    g.add(tubo);
    g.traverse(o => { o.frustumCulled = false; });
    this.grupo.add(g);
    const pil = { g, matPilar, nucleo, matArco, tubo, t: 0, base: base.clone ? base.clone() : new THREE.Vector3(base.x, base.y, base.z), col, curva };
    this.pilares.push(pil);
    return pil;
  }

  quitarPilar(p) {
    const i = this.pilares.indexOf(p); if (i < 0) return;
    this.pilares.splice(i, 1); this.grupo.remove(p.g);
    p.g.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  }

  _actualizarPilares(dt) {
    for (const p of this.pilares) {
      p.t += dt;
      const kIn = Math.min(1, p.t / 1.6);
      p.matPilar.opacity = 0.55 * kIn * (0.85 + 0.15 * Math.sin(p.t * 3));
      p.nucleo.material.opacity = 0.8 * kIn;
      const kArco = Math.min(1, Math.max(0, (p.t - 1.0) / 2.2));
      const total = p.tubo.geometry.index ? p.tubo.geometry.index.count : 0;
      p.tubo.geometry.setDrawRange(0, Math.floor(total * kArco / 6) * 6);
      p.matArco.opacity = 0.6 * kArco * (0.8 + 0.2 * Math.sin(p.t * 2.2));
      // chispas ascendentes en la base y viajando por el arco
      if (Math.random() < dt * 30) this.emitir(p.base.x, p.base.y + 1, p.base.z, { color: '#ffe8a0', vel: 1.5, vida: 2.2, tam: 0.35, subida: 9, dispersion: 3, dispY: 0.2 });
      if (kArco > 0.2 && Math.random() < dt * 8) {
        const pt = p.curva.getPoint(Math.random() * kArco);
        this.emitir(pt.x, pt.y, pt.z, { color: '#fff0b0', vel: 0.8, vida: 1.6, tam: 1.2 });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Barreras arcanas (cortina en el Arco y cilindro alrededor de la meseta)
  // ---------------------------------------------------------------------------
  materialBarrera(color) {
    const tex = this._texRunas.clone(); tex.needsUpdate = true;
    tex.repeat.set(6, 3);
    return new THREE.MeshBasicMaterial({ color: new THREE.Color(color || '#7fd8ff').multiplyScalar(1.6), map: tex, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  }

  barreraCilindro(centro, radio, alto, color) {
    const mat = this.materialBarrera(color);
    mat.map.repeat.set(Math.round(radio * 1.1), Math.max(2, Math.round(alto / 4.5))); // runas de ~4 m
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, alto, 96, 1, true), mat);
    m.position.set(centro.x, centro.y + alto / 2, centro.z);
    m.frustumCulled = false;
    this.grupo.add(m);
    const b = { m, mat, t: 0, disolviendo: -1 };
    this.barreras.push(b);
    return b;
  }

  barreraPlano(centro, ancho, alto, yaw, color) {
    const mat = this.materialBarrera(color);
    mat.map.repeat.set(Math.max(1, Math.round(ancho / 4)), Math.max(1, Math.round(alto / 4)));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat);
    m.position.set(centro.x, centro.y + alto / 2, centro.z);
    m.rotation.y = yaw;
    this.grupo.add(m);
    const b = { m, mat, t: 0, disolviendo: -1 };
    this.barreras.push(b);
    return b;
  }

  // espera: segundos antes de empezar (para que dé tiempo a llegar a la cámara)
  disolverBarrera(b, espera = 0) { if (b && b.disolviendo < 0) { if (espera > 0) b.espera = espera; else b.disolviendo = 0; } }

  _actualizarBarreras(dt) {
    for (let i = this.barreras.length - 1; i >= 0; i--) {
      const b = this.barreras[i];
      b.t += dt;
      b.mat.map.offset.y -= dt * 0.08;
      b.mat.map.offset.x += dt * 0.02;
      let op = 0.4 + 0.15 * Math.sin(b.t * 2.4);
      if (b.espera > 0 && (b.espera -= dt) <= 0) b.disolviendo = 0;
      if (b.disolviendo >= 0) {
        b.disolviendo += dt;
        op *= Math.max(0, 1 - b.disolviendo / 2.5);
        if (Math.random() < dt * 60) {
          const p = b.m.position;
          this.emitir(p.x + (Math.random() - 0.5) * 10, p.y + (Math.random() - 0.5) * 8, p.z + (Math.random() - 0.5) * 10, { color: '#9fe6ff', vel: 2, vida: 1.5, tam: 0.4, subida: 3 });
        }
        if (b.disolviendo > 2.5) {
          this.grupo.remove(b.m); b.m.geometry.dispose(); b.mat.dispose();
          this.barreras.splice(i, 1);
          continue;
        }
      }
      b.mat.opacity = op;
    }
  }

  // Haz entre dos puntos (tótems, cristales de enlace)
  haz(color) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color || '#7fe8ff').multiplyScalar(2.2), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), mat);
    m.frustumCulled = false;
    m.visible = false;
    this.grupo.add(m);
    return {
      m,
      set(a, b) {
        const d = a.distanceTo(b);
        m.position.copy(a);
        m.lookAt(b);
        m.scale.set(1, 1, d);
        m.visible = true;
      },
      ocultar() { m.visible = false; }
    };
  }

  actualizar(dt) {
    for (let i = this.efectos.length - 1; i >= 0; i--) {
      const e = this.efectos[i];
      if (!e.vivo) { this.efectos.splice(i, 1); continue; }
      e.t += dt;
      const k = Math.min(1, e.t / e.dur);
      if (e.upd) e.upd(e, k);
      if (k >= 1) { this.quitar(e); this.efectos.splice(i, 1); }
    }
    this._actualizarParticulas(dt);
    this._actualizarPilares(dt);
    this._actualizarBarreras(dt);
  }

  destruir() {
    for (const e of this.efectos) this.quitar(e);
    this.efectos.length = 0;
    this.scene.remove(this.grupo);
    this.grupo.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); } }
    });
    this._texPunto.dispose(); this._texGrad.dispose(); this._texRunas.dispose();
    this.pilares.length = 0; this.barreras.length = 0;
  }
}
