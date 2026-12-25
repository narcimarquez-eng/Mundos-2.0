// Controles táctiles del Modo Aventura (móvil y tableta) y pantalla completa.
// - Mitad izquierda: joystick analógico flotante (aparece donde se apoya el pulgar); empujado al borde, corre.
// - Mitad derecha: arrastrar gira la cámara.
// - Botones de acción abajo a la derecha: espada (mantener = combo), esquiva, salto, lanza, fijar, Sobrecarga,
//   vial, interactuar y las tres habilidades del arma.
// Se activa sola en pantallas táctiles (puntero «coarse»), al primer toque o con ?tactil=1 en la URL.
// Sin Three.js: devuelve el vector de movimiento y emite acciones con los mismos nombres que el teclado.

const BOTONES = [
  { acc: 'golpe', ico: '⚔', txt: 'Espada', clase: 'av-t-golpe', repetir: 0.22 },
  { acc: 'esquiva', ico: '💨', txt: 'Esquiva', clase: 'av-t-esquiva' },
  { acc: 'saltar', ico: '⤒', txt: 'Saltar', clase: 'av-t-saltar' },
  { acc: 'lanza', ico: '✦', txt: 'Lanza', clase: 'av-t-lanza' },
  { acc: 'fijar', ico: '◎', txt: 'Fijar', clase: 'av-t-fijar' },
  { acc: 'sobrecarga', ico: '✴', txt: 'Sobrecarga', clase: 'av-t-sobrecarga' },
  { acc: 'vial', ico: '⚗', txt: 'Vial', clase: 'av-t-vial' },
  { acc: 'usar', ico: '✋', txt: 'Usar', clase: 'av-t-usar' },
  { acc: 'hab1', ico: '1', txt: 'Primera habilidad', clase: 'av-t-hab av-t-hab1' },
  { acc: 'hab2', ico: '2', txt: 'Segunda habilidad', clase: 'av-t-hab av-t-hab2' },
  { acc: 'hab3', ico: '3', txt: 'Tercera habilidad', clase: 'av-t-hab av-t-hab3' },
  { acc: 'montar', ico: '🐴', txt: 'Poni', clase: 'av-t-montar' }
];

export const CONTROLES_TACTILES = [
  ['Joystick (izquierda)', 'Moverse · al borde, correr'], ['Arrastrar (derecha)', 'Girar la cámara'],
  ['⚔', 'Espada rúnica (mantén pulsado para el combo)'], ['💨', 'Esquiva; justo a tiempo, contraataque'], ['⤒', 'Saltar'],
  ['✦', 'Lanza Arcana (activa puzles)'], ['Los tres de color', 'Habilidades de tu arma; el número es lo que tardan en volver'], ['◎', 'Fijar objetivo'], ['✴', 'Sobrecarga Rúnica (esencia llena)'],
  ['⚗', 'Vial de Éter'], ['✋', 'Interactuar · hablar · hogueras · cofres'], ['🐴', 'Llamar al poni · montar y desmontar'], ['🗺', 'Mapa del reino'], ['⛶', 'Pantalla completa'], ['☰ Menú', 'Pausa · volver al título']
];

export function esTactil() {
  if (typeof window === 'undefined') return false;
  if (/[?&]tactil=1/.test(location.search)) return true;
  const mm = q => window.matchMedia && window.matchMedia(q).matches;
  return mm('(pointer: coarse)') || (navigator.maxTouchPoints > 0 && !mm('(pointer: fine)'));
}

// ---- Pantalla completa ----
export function pantallaCompletaDisponible() {
  const d = document.documentElement;
  return !!(d.requestFullscreen || d.webkitRequestFullscreen);
}
export function enPantallaCompleta() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

export async function pantallaCompleta(activar) {
  const quiere = activar == null ? !enPantallaCompleta() : activar;
  try {
    if (quiere && !enPantallaCompleta()) {
      const d = document.documentElement;
      const r = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen();
      if (r && r.then) await r;
      // en móvil, el juego se ve en horizontal (solo lo permiten los navegadores en pantalla completa)
      if (screen.orientation && screen.orientation.lock && esTactil()) await screen.orientation.lock('landscape').catch(() => {});
    } else if (!quiere && enPantallaCompleta()) {
      const r = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen();
      if (r && r.then) await r;
    }
  } catch (e) { /* el navegador puede negarla (sin gesto del usuario, iPhone…) */ }
  return enPantallaCompleta();
}

function el(tag, clase, html) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (html != null) e.innerHTML = html;
  return e;
}

// Botón de habilidad: lo que le queda de recarga se ve como un sector oscuro con los segundos (también en hud.js)
export function marcarRecarga(b, k, s, sin, lista) {
  b.style.setProperty('--k', k); b.dataset.s = s; b.classList.toggle('av-recarga', k > 0); b.classList.toggle('av-sin', !!sin);
  if (lista) { b.classList.remove('av-lista'); void b.offsetWidth; b.classList.add('av-lista'); }
}

export class ControlesTactiles {
  // opts: { alAccion(nombre), alGirar(dx, dy), alActivar() }
  constructor(opts) {
    this.al = opts || {};
    this.activo = false;
    this.x = 0; this.y = 0; this.mag = 0;   // x: derecha, y: adelante (−1…1)
    this.correr = false;
    this._joy = null;    // { id, cx, cy }
    this._mira = null;   // { id, x, y }
    this._mantener = new Map(); // pointerId → { b, t }
    this._listeners = [];
    const r = this.raiz = el('div');
    r.id = 'av-tactil';
    r.innerHTML = `<div class="av-t-joy"><div class="av-t-palanca"></div></div><div class="av-t-botones"></div>
      <div class="av-t-girar">Gira el dispositivo para jugar en horizontal</div>`;
    this.$joy = r.querySelector('.av-t-joy');
    this.$palanca = r.querySelector('.av-t-palanca');
    const caja = r.querySelector('.av-t-botones');
    this.botones = {};
    for (const b of BOTONES) {
      const x = el('button', 'av-t-btn ' + b.clase, `<span>${b.ico}</span>`);
      x.title = b.txt; x.setAttribute('aria-label', b.txt);
      x.dataset.acc = b.acc;
      caja.appendChild(x);
      this.botones[b.acc] = x;
    }
    document.body.appendChild(r);
    this._on(r, 'pointerdown', e => this._abajo(e));
    this._on(window, 'pointermove', e => this._mover(e));
    this._on(window, 'pointerup', e => this._arriba(e));
    this._on(window, 'pointercancel', e => this._arriba(e));
    this._on(r, 'contextmenu', e => e.preventDefault());
    // portátiles con pantalla táctil: se activa al primer toque
    this._on(window, 'touchstart', () => { if (!this.activo) this.activar(); }, { passive: true });
    if (esTactil()) this.activar();
  }

  _on(o, ev, fn, opt) { o.addEventListener(ev, fn, opt); this._listeners.push([o, ev, fn, opt]); }

  activar() {
    if (this.activo) return;
    this.activo = true;
    document.body.classList.add('av-tactil');
    if (this.al.alActivar) this.al.alActivar();
  }

  // enJuego: muestra los mandos y captura los toques sobre el mundo
  setVisible(enJuego) {
    this.raiz.classList.toggle('av-t-on', !!enJuego);
    if (!enJuego) this.soltar();
  }

  // Resalta el botón de interactuar cuando hay algo cerca
  setUsable(v) { this.botones.usar.classList.toggle('av-t-listo', !!v); }
  setSobrecargaLista(v) { this.botones.sobrecarga.classList.toggle('av-t-listo', !!v); }

  // Las tres del arma que se lleva (habilidades.js) y el icono de su ataque normal
  // n: cuántas se han aprendido (las demás no salen); nueva: la que falta por probar
  setHabilidades(l, icono, n = 3, nueva = -1) {
    l.forEach((h, i) => { const b = this.botones['hab' + (i + 1)]; b.querySelector('span').textContent = h.icono; b.style.setProperty('--c', h.color); b.title = h.nombre; b.setAttribute('aria-label', h.nombre); b.classList.toggle('av-oculto', i >= n); b.classList.toggle('av-nueva', i === nueva); });
    this.botones.golpe.querySelector('span').textContent = icono;
  }
  // k: parte de la recarga que queda; s: segundos; sin: no hay aliento; lista: acaba de quedar lista
  setRecarga(i, k, s, sin, lista) { marcarRecarga(this.botones['hab' + (i + 1)], k, s, sin, lista); }

  soltar() {
    this._joy = null; this._mira = null; this._mantener.clear();
    this.x = this.y = this.mag = 0; this.correr = false;
    this.$joy.classList.remove('av-t-activo', 'av-t-corre');
    this.$palanca.style.transform = '';
    this.$joy.style.left = this.$joy.style.top = '';
    for (const b of Object.values(this.botones)) b.classList.remove('av-t-pulsado');
  }

  _abajo(e) {
    if (e.pointerType === 'mouse' && !/[?&]tactil=1/.test(location.search)) return;
    if (!this.activo) this.activar();
    e.preventDefault();
    const btn = e.target.closest && e.target.closest('.av-t-btn');
    if (btn) {
      const def = BOTONES.find(b => b.acc === btn.dataset.acc);
      btn.classList.add('av-t-pulsado');
      this.al.alAccion && this.al.alAccion(def.acc);
      this._mantener.set(e.pointerId, { btn, def, t: def.repetir || 0 });
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (err) { /* sin vibración */ }
      return;
    }
    const izquierda = e.clientX < innerWidth * 0.45;
    if (izquierda && !this._joy) {
      this._joy = { id: e.pointerId, cx: e.clientX, cy: e.clientY };
      this.$joy.style.left = e.clientX + 'px';
      this.$joy.style.top = e.clientY + 'px';
      this.$joy.classList.add('av-t-activo');
      this._mover(e);
    } else if (!izquierda && !this._mira) {
      this._mira = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
  }

  _mover(e) {
    if (this._joy && e.pointerId === this._joy.id) {
      const R = Math.max(46, Math.min(70, innerHeight * 0.11));
      let dx = e.clientX - this._joy.cx, dy = e.clientY - this._joy.cy;
      const d = Math.hypot(dx, dy);
      const m = Math.min(1, d / R);
      // el joystick «arrastra» su base si el dedo se aleja mucho
      if (d > R * 1.35) { const k = (d - R * 1.35) / d; this._joy.cx += dx * k; this._joy.cy += dy * k; dx = e.clientX - this._joy.cx; dy = e.clientY - this._joy.cy;
        this.$joy.style.left = this._joy.cx + 'px'; this.$joy.style.top = this._joy.cy + 'px'; }
      const ang = Math.atan2(dy, dx);
      const mz = m < 0.12 ? 0 : (m - 0.12) / 0.88;
      this.x = Math.cos(ang) * mz; this.y = -Math.sin(ang) * mz; this.mag = mz;
      this.correr = m > 0.94;
      const vis = Math.min(R, d);
      this.$palanca.style.transform = `translate(${Math.cos(ang) * vis}px, ${Math.sin(ang) * vis}px)`;
      this.$joy.classList.toggle('av-t-corre', this.correr);
      e.preventDefault && e.cancelable && e.preventDefault();
    } else if (this._mira && e.pointerId === this._mira.id) {
      const dx = e.clientX - this._mira.x, dy = e.clientY - this._mira.y;
      this._mira.x = e.clientX; this._mira.y = e.clientY;
      if (this.al.alGirar) this.al.alGirar(dx * 1.7, dy * 1.5);
    }
  }

  _arriba(e) {
    if (this._joy && e.pointerId === this._joy.id) {
      this._joy = null; this.x = this.y = this.mag = 0; this.correr = false;
      this.$joy.classList.remove('av-t-activo', 'av-t-corre');
      this.$palanca.style.transform = '';
      this.$joy.style.left = this.$joy.style.top = '';
    }
    if (this._mira && e.pointerId === this._mira.id) this._mira = null;
    const m = this._mantener.get(e.pointerId);
    if (m) { m.btn.classList.remove('av-t-pulsado'); this._mantener.delete(e.pointerId); }
  }

  // Repetición de los botones mantenidos (combo de espada)
  tick(dt) {
    for (const m of this._mantener.values()) {
      if (!m.def.repetir) continue;
      m.t -= dt;
      if (m.t <= 0) { m.t += m.def.repetir; this.al.alAccion && this.al.alAccion(m.def.acc); }
    }
  }

  destruir() {
    for (const [o, ev, fn, opt] of this._listeners) o.removeEventListener(ev, fn, opt);
    this._listeners.length = 0;
    this.raiz.remove();
    document.body.classList.remove('av-tactil');
  }
}
