// Clima realista con AllWeatherJS (copia local en js/vendor/allweatherjs, MIT, Max Liebscher).
//
// Fase 1 — ambiente.climaRealista = true: la lluvia, la nieve y los rayos de 'lluvia', 'tormenta' y 'nieve' los hace
//   AllWeatherJS: gotas y copos alrededor de la cámara movidos por el viento, que chocan con el suelo real del terreno
//   (salpicaduras y anillos), no caen bajo los tejados (colisionadores de casas, ruinas…) y rayos con trueno que llega
//   con el retraso del sonido. 'polvo', 'ceniza' y 'luciernagas' siguen con las partículas de js/clima-audio.js.
// Fase 2 — ambiente.cielo = 'volumetrico': cielo de AllWeatherJS con nubes volumétricas que siguen al clima (cubierta,
//   lluvia, tormenta, nieve, viento), crepúsculo, luna y estrellas, y la sombra real de esas nubes sobre el terreno.
//   Necesita WebGL 2 con EXT_color_buffer_float; si no lo hay, la escena vuelve al cielo dinámico.
//
// Una sola simulación (createWeather) alimenta las dos fases. El sol lo sigue mandando el motor (hora + acimut): cada
// fotograma se copia su dirección en el estado del tiempo para que cielo, sombras y luces coincidan.
import * as THREE from 'three';
import { createWeather, presets } from './vendor/allweatherjs/weather.js';
import { createPrecipitation } from './vendor/allweatherjs/precipitation.js';
import { createLightning } from './vendor/allweatherjs/lightning.js';

// Climas del editor → presets de AllWeatherJS
const PRESET_CLIMA = { despejado: 'fair', lluvia: 'rain', tormenta: 'storm', nieve: 'snow', polvo: 'fair', ceniza: 'cloudy', luciernagas: 'clear' };
export const CLIMAS_PRECIPITACION = new Set(['lluvia', 'tormenta', 'nieve']);
const VEL_SONIDO = 343; // m/s, para el retraso del trueno

// ¿Puede este renderer dibujar el cielo volumétrico?
export function cieloVolumetricoDisponible(renderer) {
  return !!(renderer && renderer.isWebGLRenderer && renderer.capabilities && renderer.capabilities.isWebGL2 &&
    renderer.extensions && renderer.extensions.has('EXT_color_buffer_float'));
}

export class ClimaAllWeather {
  // escena: Escena3D (usa escena.scene, escena.esc, escena.sdk, escena.audio); E: núcleo window.Escenario
  constructor(escena, E) {
    this.escena = escena;
    this.E = E;
    this.tipo = 'despejado';
    this.precipitacion = false; // fase 1 activa
    this.gotas = null;          // createPrecipitation
    this.rayos = null;          // createLightning
    this.cielo = null;          // createWeatherSky (fase 2)
    this._cieloPromesa = null;
    this._cieloCamara = null;
    this._ojo = new THREE.Vector3();
    this._techos = [];
    this._tTechos = 0;
    this._truenos = [];
    this.estado = null;
    this.weather = createWeather({
      preset: 'fair', hour: 13, seed: 2026, timeScale: 0, transition: 2.5, direction: 249,
      // Equinoccio a 20° de latitud: el sol sale a las 6, se pone a las 18 y sube 70° a mediodía, como el del motor
      day: 81, latitude: 20,
      onLightning: ev => this._alRayo(ev)
    });
    // Destello de los rayos sobre la escena (el canal visible lo dibuja createLightning)
    // Comparte la luz de relámpago del clima clásico: una luz más obligaría a recompilar todos los materiales justo
    // al empezar la tormenta.
    this._luzPropia = !(escena.clima && escena.clima.luzRayo);
    this.luzRayo = this._luzPropia ? new THREE.DirectionalLight('#dbe8ff', 0) : escena.clima.luzRayo;
    if (this._luzPropia) { this.luzRayo.name = 'Rayo AllWeatherJS'; escena.scene.add(this.luzRayo); }
    escena.scene.add(this.luzRayo.target);
  }

  // Ajusta el tiempo a los controles del editor. opts: { tipo, intensidad, viento, nubes, niebla, precipitacion, inmediato }
  configurar(opts) {
    const o = opts || {};
    const tipo = PRESET_CLIMA[o.tipo] ? o.tipo : 'despejado';
    const it = THREE.MathUtils.clamp(o.intensidad == null ? 0.55 : Number(o.intensidad), 0, 1);
    const vn = THREE.MathUtils.clamp(o.viento == null ? 0.35 : Number(o.viento), 0, 1);
    const nubes = THREE.MathUtils.clamp(o.nubes == null ? 0.42 : Number(o.nubes), 0, 1);
    const niebla = THREE.MathUtils.clamp(o.niebla == null ? 0.25 : Number(o.niebla), 0, 1);
    const base = presets[PRESET_CLIMA[tipo]];
    const precip = CLIMAS_PRECIPITACION.has(tipo);
    const k = 0.3 + 0.7 * it;
    this.tipo = tipo;
    // La primera vez (al abrir un escenario) el tiempo empieza ya como está; después, transición suave
    const inmediato = !!o.inmediato || !this._configurado;
    this._configurado = true;
    this.weather.set({
      // Con lluvia, tormenta o nieve las nubes del preset mandan; si no, el deslizador «Nubes» del editor
      clouds: precip ? Math.max(nubes, base.clouds * (0.85 + 0.15 * it)) : nubes,
      rain: base.rain * k,
      snow: base.snow * k,
      storm: base.storm * it,
      fog: Math.min(1, base.fog + niebla * 0.35),
      speed: 1 + vn * 13 + base.storm * 6 * it
    }, inmediato ? { immediate: true } : undefined);
    // Dirección del viento: la de las partículas de siempre (hacia +X, algo hacia +Z)
    this.weather.setDirection(110);
    this.precipitacion = !!o.precipitacion && precip;
    if (this.precipitacion && !this.gotas) this._crearPrecipitacion();
    if (this.precipitacion && tipo === 'tormenta' && !this.rayos) this._crearRayos();
    if (this.gotas) this.gotas.group.visible = this.precipitacion;
  }

  setHora(h) { if (Number.isFinite(Number(h))) this.weather.setHour(Number(h)); }

  // Fuerza del sol bajo las nubes (0–1), para atenuar la luz directa del motor en el cielo volumétrico
  get luzSolar() {
    const s = this.weather.state;
    return THREE.MathUtils.clamp(1 - 0.78 * Math.pow(s.clouds || 0, 1.6) - 0.15 * (s.rain || 0), 0.12, 1);
  }

  _suelo(x, z) {
    const esc = this.escena.esc;
    if (!esc) return 0;
    return this.E.sueloEn ? this.E.sueloEn(esc, x, z) : this.E.alturaEn(esc, x, z);
  }

  // Techos cerca de la cámara (colisionadores no transitables o con techo: casas, ruinas, puertas…), refrescados
  // cada medio segundo: roofAt se llama miles de veces por fotograma
  _refrescarTechos(cam) {
    const sdk = this.escena.sdk;
    this._techos.length = 0;
    if (!sdk || typeof sdk.colisionadoresCerca !== 'function') return;
    for (const c of sdk.colisionadoresCerca(cam.x, cam.z, 45)) {
      if (c.forma !== 'obb' || !(c.yMax > c.yMin)) continue;
      if (c.tipo === 'afloramiento' || c.tipo === 'rampa' || c.tipo === 'escalera') continue;
      this._techos.push(c);
    }
  }
  _techo(x, z) {
    let alto = null;
    for (let i = 0; i < this._techos.length; i++) {
      const c = this._techos[i];
      const dx = x - c.x, dz = z - c.z;
      const lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos;
      if (Math.abs(lx) <= c.hx && Math.abs(lz) <= c.hz && (alto == null || c.yMax > alto)) alto = c.yMax;
    }
    return alto;
  }

  _crearPrecipitacion() {
    const calidad = this.escena.o && this.escena.o.calidad === 'baja' ? 'low' : this.escena.o && this.escena.o.calidad === 'alta' ? 'high' : 'medium';
    this.gotas = createPrecipitation({
      scene: this.escena.scene, quality: calidad, seed: 104,
      groundAt: (x, z) => this._suelo(x, z),
      roofAt: (x, z) => this._techo(x, z),
      // Anillos solo sobre el agua; en tierra, salpicaduras
      ringAt: (x, z) => {
        const esc = this.escena.esc;
        if (!esc || !this.E.aguaEn) return false;
        return this.E.aguaEn(esc, x, z) > this.E.alturaEn(esc, x, z) + 0.05;
      }
    });
    this.gotas.group.renderOrder = 6;
  }
  _crearRayos() {
    this.rayos = createLightning({ scene: this.escena.scene, seed: 2026, groundAt: (x, z) => this._suelo(x, z) });
  }

  // El trueno llega con el retraso del sonido desde el punto del rayo
  _alRayo(ev) {
    const cam = this._ojo;
    const d = Math.hypot(ev.x - cam.x, (ev.y || 0) * 0.2, ev.z - cam.z);
    const retraso = Math.min(9, d / VEL_SONIDO) * 1000;
    const fuerza = THREE.MathUtils.clamp((ev.strength == null ? 1 : ev.strength) * (1.25 - Math.min(1, d / 6000)), 0.2, 1);
    const t = setTimeout(() => {
      this._truenos = this._truenos.filter(x => x !== t);
      if (this.escena.audio) this.escena.audio.reproducirTrueno(fuerza);
    }, retraso);
    this._truenos.push(t);
  }

  // --- Fase 2: cielo volumétrico (se carga bajo demanda) ---
  activarCielo(renderer, camara) {
    if (this.cielo || this._cieloPromesa) return this._cieloPromesa || Promise.resolve(this.cielo);
    const escena = this.escena;
    escena._cargando = (escena._cargando || 0) + 1;
    const calidad = escena.o && escena.o.calidad === 'alta' ? 'medium' : 'low';
    this._cieloPromesa = import('./vendor/allweatherjs/sky.js')
      .then(m => m.createWeatherSky({ scene: escena.scene, renderer, camera: camara, quality: calidad }))
      .then(cielo => {
        if (!this._cieloPromesa) { cielo.dispose(); return null; } // se desactivó mientras cargaba
        this.cielo = cielo; this._cieloCamara = camara;
        return cielo;
      })
      .catch(e => { console.warn('[clima] El cielo volumétrico no está disponible en este equipo:', e); this._cieloPromesa = null; this.cieloFallido = true; return null; })
      .finally(() => { escena._cargando = Math.max(0, (escena._cargando || 1) - 1); });
    return this._cieloPromesa;
  }
  desactivarCielo() {
    this._cieloPromesa = null;
    if (this.cielo) { this.cielo.dispose(); this.cielo = null; }
  }
  // Uniformes de la sombra de las nubes (para el terreno); null sin cielo volumétrico
  get uniformesSombra() { return this.cielo ? this.cielo.shadowUniforms : null; }

  actualizar(dt, camara, dirSol) {
    if (!camara) return null;
    const paso = THREE.MathUtils.clamp(dt || 0, 0, 0.1);
    camara.getWorldPosition(this._ojo);
    const s = this.weather.update(paso, this._ojo);
    if (dirSol) { s.sun.x = dirSol.x; s.sun.y = dirSol.y; s.sun.z = dirSol.z; }
    this.estado = s;
    if (this.cielo) {
      if (this._cieloCamara !== camara && camara.isPerspectiveCamera) { this.cielo.setCamera(camara); this._cieloCamara = camara; }
      this.cielo.update(s);
    }
    if (this.gotas && this.precipitacion) {
      this._tTechos -= paso;
      if (this._tTechos <= 0) { this._tTechos = 0.5; this._refrescarTechos(this._ojo); }
      this.gotas.update(camara, s, paso);
    }
    if (this.rayos) {
      this.rayos.group.visible = this.precipitacion && this.tipo === 'tormenta';
      if (this.rayos.group.visible) this.rayos.update(camara, s);
    }
    // Destello: luz direccional desde el punto del rayo
    const carga = this.precipitacion && this.tipo === 'tormenta' ? (s.charge || 0) : 0;
    if (this._luzPropia || this.precipitacion) this.luzRayo.intensity = carga * 6; // si no, manda el clima clásico
    if (carga > 0.001) {
      const f = s.flash;
      this.luzRayo.position.set(f.x, Math.max(f.y || 0, 300), f.z);
      this.luzRayo.target.position.copy(this._ojo);
    }
    return s;
  }

  dispose() {
    for (const t of this._truenos) clearTimeout(t);
    this._truenos = [];
    this.desactivarCielo();
    if (this.gotas) { this.gotas.dispose(); this.gotas = null; }
    if (this.rayos) { this.rayos.dispose(); this.rayos = null; }
    if (this._luzPropia) this.escena.scene.remove(this.luzRayo);
    else { this.luzRayo.intensity = 0; this.luzRayo.target.position.set(0, 0, 0); this.luzRayo.target.updateMatrixWorld(); }
    this.escena.scene.remove(this.luzRayo.target);
  }
}
