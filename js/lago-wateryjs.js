// Lagos con agua realista de WateryJS (copia local en js/vendor/wateryjs/, MIT; solo la parte WebGL2).
//
// Un lago con la opción «realista» (props.realista; WorldAPI lake.realistic) no se dibuja con la lámina clásica:
// WateryJS pinta la escena en un búfer propio y compone encima el agua con refracción del fondo, cáusticas,
// reflejos, espuma de orilla y vista bajo el agua. Como mucho 4 lagos a la vez (los más cercanos a la cámara);
// el resto, y todo si el equipo no tiene WebGL2 con búferes en coma flotante, sigue con el agua clásica.
// La física (nado, flotación, nivel del agua) no cambia: usa el mismo nivel plano que el lago clásico.
import * as THREE from 'three';

const MAX_LAGOS = 4;          // límite de WateryJS (masas de agua visibles a la vez)
const DIST_MAX = 650;         // m: más lejos del borde no merece la pena la pasada extra
const RADIO_AGUA = 1.25;      // el agua del lago llega hasta radio × 1,25 (igual que aguaEn del núcleo)

let _modulo = null;
const cargarWatery = () => (_modulo ||= import('./vendor/wateryjs/src/water.js'));

export function lagoEsRealista(el) {
  const p = el && el.props;
  return !!(el && el.tipo === 'lago' && p && p.realista && !p.congelada && !p.lava);
}

export function wateryDisponible(renderer) {
  try {
    if (!renderer || !renderer.isWebGLRenderer || !renderer.capabilities.isWebGL2) return false;
    if (renderer.capabilities.logarithmicDepthBuffer) return false;
    const ext = renderer.extensions;
    return ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
  } catch (_) { return false; }
}

export class LagosWatery {
  constructor(escena) {
    this.e = escena;
    this.agua = null;
    this.estado = 'inactivo';   // inactivo | cargando | listo | fallido
    this.error = null;
    this.activos = [];          // ids de los lagos que dibuja WateryJS ahora
    this._firma = '';
    this._tAjuste = 99;
    this._tiempo = 0;
    this._ajuste = '';
  }

  _lagos() {
    const els = this.e.esc && this.e.esc.elementos;
    return els ? els.filter(lagoEsRealista) : [];
  }

  _crear() {
    if (this.estado !== 'inactivo') return;
    if (!wateryDisponible(this.e.renderer)) { this.estado = 'fallido'; this.error = 'Sin WebGL2 con búferes en coma flotante'; return; }
    this.estado = 'cargando';
    const e = this.e;
    e._cargando = (e._cargando || 0) + 1;
    e.o.alCargar && e.o.alCargar(e._cargando);
    const fin = () => { e._cargando = Math.max(0, (e._cargando || 1) - 1); e.o.alCargar && e.o.alCargar(e._cargando); };
    cargarWatery()
      .then(({ createWater }) => createWater({
        renderer: e.renderer, seed: 6138, detail: false, backend: 'cpu',
        level: 0, bodies: [], mirror: 0, dynamics: 0, wind: 0.26, caustics: 1.45, shoreFoam: 1, haze: 0.0006
      }))
      .then(agua => { this.agua = agua; this.estado = 'listo'; this._firma = '#'; fin(); })
      .catch(err => {
        console.warn('Agua realista (WateryJS) no disponible, se usa el agua clásica:', err);
        this.estado = 'fallido'; this.error = String(err && err.message || err); this.agua = null; fin();
        this._mostrarClasicos(new Set());
      });
  }

  // Lámina clásica del lago: oculta mientras la dibuja WateryJS
  _mostrarClasicos(activos) {
    for (const el of this._lagos()) {
      const g = this.e.objetos.get(el.id);
      if (!g) continue;
      g.traverse(o => { if (o.userData && o.userData.aguaLago) o.visible = !activos.has(el.id); });
    }
  }

  actualizar(dt, camara) {
    const lagos = this._lagos();
    if (!lagos.length) {
      if (this.activos.length) { this.activos = []; this._firma = ''; }
      return;
    }
    if (this.estado === 'inactivo') this._crear();
    if (this.estado !== 'listo' || !camara) return;
    this._tiempo += dt;
    const E = window.Escenario, esc = this.e.esc;
    const cx = camara.position.x, cz = camara.position.z;
    const cand = [];
    for (const el of lagos) {
      const r = (el.props.radio || 30) * RADIO_AGUA * (el.escala || 1);
      const d = Math.hypot(el.x - cx, el.z - cz) - r;
      if (d < DIST_MAX) cand.push({ el, r, d });
    }
    cand.sort((a, b) => a.d - b.d);
    const elegidos = cand.slice(0, MAX_LAGOS);
    const bodies = elegidos.map(({ el, r }) => {
      const nivel = (E ? E.alturaEn(esc, el.x, el.z) : 0) + (el.props.nivel || 0) + 0.05;
      return { id: el.id, minX: el.x - r, maxX: el.x + r, minZ: el.z - r, maxZ: el.z + r, shape: 'ellipse', offset: nivel };
    });
    const firma = bodies.map(b => [b.id, b.minX, b.minZ, b.maxX, b.offset].map(v => typeof v === 'number' ? v.toFixed(2) : v).join(':')).join('|');
    if (firma !== this._firma) {
      this._firma = firma;
      this.activos = bodies.map(b => b.id);
      try { this.agua.set({ bodies }); } catch (err) { console.warn('WateryJS bodies:', err); }
      this._mostrarClasicos(new Set(this.activos));
    }
    this._tAjuste += dt;
    if (this._tAjuste > 0.5) { this._tAjuste = 0; this._ajustarLuz(elegidos[0] && elegidos[0].el); }
  }

  // Sol, cielo, viento y lluvia del motor → WateryJS (solo si han cambiado)
  _ajustarLuz(lago) {
    const e = this.e, amb = (e.esc && e.esc.ambiente) || {};
    const sol = e.dirSol ? e.dirSol.clone().normalize() : new THREE.Vector3(0.27, 0.62, -0.73);
    if (sol.y < 0.02) sol.y = 0.02;
    const cs = e.sol ? e.sol.color : new THREE.Color(1, 0.91, 0.74);
    const fuerza = THREE.MathUtils.clamp((e._intensidadSol || 2.4) / 2.6, 0.05, 1.6);
    const hor = (e._colorNiebla || (e.scene.fog && e.scene.fog.color) || new THREE.Color(0.7, 0.8, 0.9)).clone();
    const lluvia = /lluvia|tormenta/.test(amb.clima || '') ? THREE.MathUtils.clamp(amb.climaIntensidad ?? 0.55, 0, 1) : 0;
    const viento = THREE.MathUtils.clamp(0.12 + 0.5 * (amb.viento ?? 0.3), 0, 1.2);
    const ajustes = {
      sun: [sol.x, sol.y, sol.z], sunlight: [cs.r, cs.g, cs.b], intensity: fuerza,
      horizon: [hor.r * 1.15 + 0.05, hor.g * 1.15 + 0.05, hor.b * 1.15 + 0.05],
      zenith: [hor.r * 0.35, hor.g * 0.5, hor.b * 0.8 + 0.05],
      wind: viento, rain: lluvia
    };
    if (lago && lago.props.color) {
      // tono del agua: el color del lago, oscurecido (WateryJS lo usa como color de dispersión en profundidad)
      const c = new THREE.Color(lago.props.color);
      ajustes.tint = [c.r * 0.12, c.g * 0.22, c.b * 0.2];
    }
    const firma = JSON.stringify(ajustes, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v);
    if (firma === this._ajuste) return;
    this._ajuste = firma;
    try { this.agua.set(ajustes); } catch (err) { console.warn('WateryJS ajustes:', err); }
  }

  // Dibuja la escena con el agua compuesta encima. Devuelve false si no toca (el motor dibuja como siempre).
  dibujar(scene, camara, destino) {
    if (this.estado !== 'listo' || !this.activos.length || !camara || !camara.isPerspectiveCamera) return false;
    const info = this.e.renderer.info, auto = info.autoReset;
    try {
      // cuenta el fotograma entero (escena + pasadas del agua) en renderer.info, no solo la última pasada
      if (auto) info.reset();
      info.autoReset = false;
      this.agua.render(scene, camara, this._tiempo, destino);
      info.autoReset = auto;
      return true;
    } catch (err) {
      info.autoReset = auto;
      console.warn('WateryJS falló al dibujar; se vuelve al agua clásica:', err);
      this.estado = 'fallido'; this.error = String(err && err.message || err);
      this.activos = []; this._mostrarClasicos(new Set());
      try { this.agua.dispose(); } catch (_) { /* noop */ }
      this.agua = null;
      return false;
    }
  }

  // Ondas al entrar o caminar por el agua (x, z en metros del mundo)
  vadear(x, z, fuerza = 0.8) {
    if (this.estado !== 'listo' || !this.activos.length) return;
    try { this.agua.wade(x, z, this._tiempo, fuerza); } catch (_) { /* fuera del agua */ }
  }

  // Golpe en el agua (rueda, objeto que cae): onda de radio r en metros
  salpicar(x, z, fuerza = 1, r = 0.35) {
    if (this.estado !== 'listo' || !this.activos.length) return;
    try { this.agua.disturb(x, z, Math.min(4, fuerza), this._tiempo, { radius: r }); } catch (_) { /* fuera del agua */ }
  }

  dispose() {
    if (this.agua) { try { this.agua.dispose(); } catch (_) { /* noop */ } }
    this.agua = null; this.estado = 'inactivo'; this.activos = []; this._firma = '';
  }
}
