// HUD del Modo Aventura (DOM superpuesto, estilos en css/aventura.css). Sin Three.js: recibe datos ya calculados.
import { marcarRecarga } from './tactil.js';

const CARDINALES = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]];

function el(tag, clase, html) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (html != null) e.innerHTML = html;
  return e;
}

export const CONTROLES = [
  ['W A S D', 'Moverse'], ['Shift', 'Correr'], ['Espacio', 'Saltar'], ['Alt / Ctrl', 'Esquiva; justo a tiempo, contraataque'],
  ['Clic izq.', 'Ataque normal (combo de 3 golpes)'], ['Clic der.', 'Lanza Arcana (activa puzles)'], ['1 · 2 · 3', 'Habilidades de tu arma'],
  ['Tab / Clic central', 'Fijar objetivo'], ['Q', 'Sobrecarga Rúnica (esencia llena)'], ['R', 'Vial de Éter'],
  ['E', 'Interactuar · hablar · hogueras · cofres'], ['H', 'Llamar al poni · montar y desmontar'], ['V', 'Primera / tercera persona'], ['Rueda', 'Distancia de cámara'],
  ['N', 'Mapa del reino'], ['J', 'Diario: la historia y el paso actual'], ['M', 'Silenciar'], ['F', 'Pantalla completa'], ['Esc', 'Pausa · volver al título']
];

export class HUD {
  constructor(opts) {
    this.al = opts || {};
    const r = this.raiz = el('div');
    r.id = 'av-hud';
    r.innerHTML = `
      <div class="av-cine av-arriba"></div><div class="av-cine av-abajo"></div>
      <div class="av-danio"></div>
      <div class="av-brujula av-oculto"><div class="av-cinta"></div></div>
      <div class="av-objetivo av-oculto" title="Abrir el diario (J)"><b></b><span></span><small></small></div>
      <div class="av-reticula av-oculto"></div>
      <div class="av-fijo av-oculto"></div>
      <div class="av-numeros"></div>
      <div class="av-region"><h2></h2><p></p></div>
      <div class="av-aviso"></div>
      <div class="av-prompt av-oculto"></div>
      <div class="av-jefe av-oculto"><div class="av-nombre"></div><div class="av-barra"><b></b><i></i></div></div>
      <div class="av-estado av-oculto">
        <div class="av-barra av-vida"><b></b><i></i></div>
        <div class="av-barra av-est"><i></i></div>
        <div class="av-barra av-esencia"><i></i></div>
        <div class="av-fila"><span><span class="av-ico">⚗️</span><span class="av-viales">3/3</span><span class="av-tecla">R</span></span>
          <span class="av-ecos" title="Ecos: mejoras en las hogueras"><span class="av-ico">❖</span><span class="av-n">0</span></span>
          <span class="av-comida av-oculto" title="Lo que has comido en el puesto de Samir"></span>
          <span class="av-hora" title="Hora del reino"></span>
          <span class="av-sc"><span class="av-ico">✴️</span><span class="av-tecla">Q</span></span></div>
      </div>
      <div class="av-habs av-oculto">${[1, 2, 3].map(n => `<div class="av-hab"><span></span><kbd>${n}</kbd></div>`).join('')}</div>
      <div class="av-sellos av-oculto">
        <div class="av-sello" data-s="bosque" title="Sello del Bosque">🌿</div>
        <div class="av-sello" data-s="cascada" title="Sello de la Cascada">💧</div>
        <div class="av-sello" data-s="bastion" title="Sello del Bastión">🔥</div>
        <div class="av-cont">0/3</div>
      </div>
      <div class="av-esquina">
        <button class="av-mini av-b-mapa av-oculto" title="Mapa del reino (N)">🗺</button>
        <button class="av-mini av-b-pantalla" title="Pantalla completa (F)">⛶</button>
        <button class="av-mini av-b-mute" title="Silenciar (M)">🔊</button>
        <button class="av-mini av-b-ayuda" title="Controles">⌨</button>
        <button class="av-mini av-b-salir" title="Pausa / volver al título">☰ Menú</button>
      </div>
      <div class="av-fps"></div>
      <div class="av-voz av-oculto"><b></b><span></span></div>
      <div class="av-velo"></div>
      <div class="av-escena av-oculto"><p><b></b><span></span></p><button title="Enter o Esc">Saltar escena ▸▸</button></div>
      <div class="av-titulo av-oculto">
        <div class="av-orn"></div>
        <h1>Crónicas del<br>Umbral Roto</h1>
        <div class="av-sub">Cuatro héroes · Tres sellos · Un Guardián</div>
        <div class="av-orn"></div>
        <div class="av-menu"></div>
        <div class="av-cargando"></div>
      </div>
      <div class="av-panel av-oculto"><div class="av-caja"></div></div>`;
    document.body.appendChild(r);
    const q = s => r.querySelector(s);
    this.$ = {
      titulo: q('.av-titulo'), menu: q('.av-menu'), cargandoTxt: q('.av-cargando'),
      brujula: q('.av-brujula'), cinta: q('.av-cinta'), objetivo: q('.av-objetivo'),
      reticula: q('.av-reticula'), fijo: q('.av-fijo'), region: q('.av-region'),
      aviso: q('.av-aviso'), prompt: q('.av-prompt'), jefe: q('.av-jefe'),
      estado: q('.av-estado'), vida: q('.av-vida'), est: q('.av-est'), esencia: q('.av-esencia'), viales: q('.av-viales'), ecos: q('.av-ecos'), comida: q('.av-comida'), nEcos: q('.av-ecos .av-n'), numeros: q('.av-numeros'), sc: q('.av-sc'), hora: q('.av-hora'),
      habs: q('.av-habs'), sellos: q('.av-sellos'), cont: q('.av-cont'), danio: q('.av-danio'), velo: q('.av-velo'), escena: q('.av-escena'), voz: q('.av-voz'),
      panel: q('.av-panel'), caja: q('.av-caja'), fps: q('.av-fps'), mute: q('.av-b-mute')
    };
    // Cinta de la brújula: cardinales y marcas cada 15°
    this._cards = CARDINALES.map(([t, g]) => { const c = el('div', 'av-card', t); this.$.cinta.appendChild(c); return { c, g }; });
    this._ticks = [];
    for (let g = 0; g < 360; g += 15) { if (g % 45 === 0) continue; const t = el('div', 'av-tick'); this.$.cinta.appendChild(t); this._ticks.push({ c: t, g }); }
    this._marcas = new Map();
    this._tAviso = 0; this._tRegion = 0; this._tDanio = 0;
    q('.av-escena button').addEventListener('click', e => { e.stopPropagation(); this.al.saltarEscena && this.al.saltarEscena(); });
    q('.av-b-mute').addEventListener('click', e => { e.stopPropagation(); this.al.mute && this.al.mute(); });
    q('.av-b-salir').addEventListener('click', e => { e.stopPropagation(); this.al.salir && this.al.salir(); });
    q('.av-b-ayuda').addEventListener('click', e => { e.stopPropagation(); this.al.ayuda && this.al.ayuda(); });
    q('.av-b-mapa').addEventListener('click', e => { e.stopPropagation(); this.al.mapa && this.al.mapa(); });
    q('.av-b-pantalla').addEventListener('click', e => { e.stopPropagation(); this.al.pantalla && this.al.pantalla(); });
    if (this.al.pantallaDisponible === false) q('.av-b-pantalla').classList.add('av-oculto');
    this.$.objetivo.addEventListener('click', e => { e.stopPropagation(); this.al.diario && this.al.diario(); });
    this.$.objetivo.addEventListener('mousedown', e => e.stopPropagation());
    for (const b of r.querySelectorAll('.av-esquina button')) b.addEventListener('mousedown', e => e.stopPropagation());
  }

  destruir() { this.raiz.remove(); document.body.classList.remove('av-en-cine'); }

  // ---- Título ----
  // lugar: el mapa al que se llega, en vez del lema
  mostrarTitulo(botones, lugar) {
    const m = this.$.menu, sub = this.$.titulo.querySelector('.av-sub'); m.innerHTML = '';
    this._lema = this._lema || sub.textContent; sub.textContent = lugar || this._lema;
    for (const b of botones) {
      const x = el('button', 'av-btn' + (b.secundario ? ' av-sec' : ''), b.texto);
      x.addEventListener('click', ev => { ev.stopPropagation(); b.accion(); });
      m.appendChild(x);
    }
    this.$.titulo.classList.remove('av-oculto', 'av-fuera');
    this.setJuegoVisible(false);
  }
  ocultarTitulo() {
    this.$.titulo.classList.add('av-fuera');
    setTimeout(() => this.$.titulo.classList.add('av-oculto'), 1200);
  }
  cargando(txt) { this.$.cargandoTxt.textContent = txt || ''; this.$.menu.style.visibility = txt ? 'hidden' : ''; }

  setJuegoVisible(v) {
    for (const k of ['brujula', 'objetivo', 'reticula', 'estado', 'sellos', 'habs']) this.$[k].classList.toggle('av-oculto', !v);
    this.raiz.querySelector('.av-b-mapa').classList.toggle('av-oculto', !v);
  }

  // ---- Barras y contadores ----
  actualizar(j, partida, nSellos) {
    const pct = (a, b) => Math.max(0, Math.min(100, a / b * 100)).toFixed(1) + '%';
    const vi = this.$.vida;
    vi.querySelector('i').style.width = pct(j.vida, j.vidaMax);
    vi.querySelector('b').style.width = pct(j.vida, j.vidaMax);
    vi.style.width = Math.min(100, 60 + 40 * j.vidaMax / 200) + '%';
    this.$.est.querySelector('i').style.width = pct(j.estamina, j.estaminaMax);
    const es = this.$.esencia;
    es.querySelector('i').style.width = j.sobrecarga > 0 ? pct(j.sobrecarga, 9) : pct(j.esencia, j.esenciaMax);
    es.classList.toggle('av-llena', j.esencia >= j.esenciaMax && j.sobrecarga <= 0);
    es.classList.toggle('av-activa', j.sobrecarga > 0);
    this.$.sc.style.opacity = j.esencia >= j.esenciaMax ? 1 : 0.35;
    const tv = j.viales + '/' + j.vialesMax;
    if (this.$.viales.textContent !== tv) this.$.viales.textContent = tv;
    es.classList.toggle('av-contra', j.contra > 0);
    if (partida) {
      const te = String(partida.ecos);
      if (this.$.nEcos.textContent !== te) this.$.nEcos.textContent = te;
      for (const s of this.$.sellos.querySelectorAll('.av-sello')) s.classList.toggle('av-on', !!partida.sellos[s.dataset.s]);
      const tc = nSellos + '/3';
      if (this.$.cont.textContent !== tc) this.$.cont.textContent = tc;
    }
  }

  // Habilidades del arma, para teclado (en táctil son botones: tactil.js)
  habilidades(l, n = 3, nueva = -1) { l.forEach((h, i) => { const e = this.$.habs.children[i]; e.firstElementChild.textContent = h.icono; e.style.setProperty('--c', h.color); e.title = h.nombre; e.classList.toggle('av-oculto', i >= n); e.classList.toggle('av-nueva', i === nueva); }); }
  recarga(i, k, s, sin, lista) { marcarRecarga(this.$.habs.children[i], k, s, sin, lista); }

  // Comida que hace efecto y minutos que le quedan; null la quita
  comida(icono, s) { const e = this.$.comida, t = icono ? `${icono} ${Math.ceil(s / 60)}'` : ''; if (e.textContent !== t) { e.textContent = t; e.classList.toggle('av-oculto', !t); } }

  hora(h, noche) { const t = `${noche ? '🌙' : '☀️'} ${Math.floor(h)}:${String(Math.floor(h % 1 * 6) * 10).padStart(2, '0')}`, e = this.$.hora; if (e.textContent !== t) e.textContent = t; }

  // capitulo y texto: la historia; aparte: pistas y encargos opcionales. Al cambiar de paso, el recuadro destella.
  objetivo(capitulo, texto, aparte) {
    const o = this.$.objetivo, poner = (s, t) => { const e = o.querySelector(s); if (e.textContent !== t) e.textContent = t; };
    poner('b', capitulo); poner('span', texto); poner('small', aparte || '');
  }
  destelloObjetivo() { const o = this.$.objetivo; o.classList.remove('av-nuevo'); void o.offsetWidth; o.classList.add('av-nuevo'); }

  // yaw: rumbo de la cámara en grados (0 = norte, 90 = este). marcadores: [{ id, icono, rumbo (grados), dist }]
  brujula(rumbo, marcadores) {
    const ancho = this.$.brujula.clientWidth || 600, campo = 150;
    const x = g => {
      let d = ((g - rumbo + 540) % 360) - 180;
      return { vis: Math.abs(d) < campo / 2, px: ancho / 2 + d / campo * ancho };
    };
    for (const o of this._cards.concat(this._ticks)) {
      const p = x(o.g);
      o.c.style.display = p.vis ? '' : 'none';
      if (p.vis) o.c.style.left = p.px + 'px';
    }
    const vistos = new Set();
    for (const m of marcadores) {
      vistos.add(m.id);
      let d = this._marcas.get(m.id);
      if (!d) { d = el('div', 'av-marca'); this.$.cinta.appendChild(d); this._marcas.set(m.id, d); }
      const p = x(m.rumbo);
      // el destino de la historia no se sale de la cinta: se queda en el borde, con una flecha hacia su lado
      const borde = m.guia && (p.px < 26 || p.px > ancho - 26);
      if (m.guia) { p.vis = true; p.px = Math.max(26, Math.min(ancho - 26, p.px)); }
      d.style.display = p.vis ? '' : 'none';
      if (p.vis) {
        d.classList.toggle('av-guia', !!m.guia);
        d.style.left = p.px + 'px';
        const izq = borde && p.px < ancho / 2, h = `${izq ? '‹' : ''}${m.icono}${borde && !izq ? '›' : ''}<small>${m.dist < 1000 ? Math.round(m.dist) + ' m' : ''}</small>`;
        if (d._h !== h) { d.innerHTML = h; d._h = h; }
        d.style.opacity = m.tenue ? 0.55 : 1;
      }
    }
    for (const [id, d] of this._marcas) if (!vistos.has(id)) { d.remove(); this._marcas.delete(id); }
  }

  region(nombre, sub) {
    this.$.region.querySelector('h2').textContent = nombre;
    this.$.region.querySelector('p').textContent = sub || '';
    this.$.region.classList.add('av-ver');
    this._tRegion = 4.2;
  }

  aviso(txt, dur) { this.$.aviso.textContent = txt; this.$.aviso.classList.add('av-ver'); this._tAviso = dur || 2.6; }

  // Lo que dice alguien, en un bocadillo sobre su cabeza: x, y en píxeles; null lo quita
  dicho(nombre, texto, x, y) {
    const d = this.$.voz; d.classList.toggle('av-oculto', !texto);
    if (!texto) return;
    if (d._t !== texto) { d._t = texto; d.firstChild.textContent = nombre; d.lastChild.textContent = texto; d._alto = d.offsetHeight; }
    const m = Math.min(170, innerWidth * 0.4);
    d.style.left = Math.max(m, Math.min(innerWidth - m, x)) + 'px'; d.style.top = Math.max(d._alto + 112, Math.min(innerHeight * 0.62, y)) + 'px';
  }
  prompt(txt) {
    const p = this.$.prompt;
    if (!txt) { p.classList.add('av-oculto'); return; }
    p.classList.remove('av-oculto');
    if (p._t !== txt) { p.innerHTML = txt; p._t = txt; }
  }

  jefe(nombre, k, escudo) {
    const j = this.$.jefe;
    if (k == null) { j.classList.add('av-oculto'); return; }
    j.classList.remove('av-oculto');
    j.classList.toggle('av-escudo', !!escudo);
    j.querySelector('.av-nombre').textContent = nombre;
    const w = Math.max(0, Math.min(100, k * 100)).toFixed(1) + '%';
    j.querySelector('i').style.width = w; j.querySelector('b').style.width = w;
  }

  // Número de daño que sube y se desvanece en (x, y) de la pantalla. Se reutilizan doce elementos.
  numero(x, y, txt, clase) {
    const n = this._numeros || (this._numeros = { l: [], i: 0 });
    let d = n.l[n.i % 12];
    if (!d) { d = el('div'); this.$.numeros.appendChild(d); n.l.push(d); }
    n.i++;
    d.className = '';
    void d.offsetWidth; // reinicia la animación
    d.textContent = txt;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    d.className = 'av-num' + (clase ? ' ' + clase : '');
  }

  // Marca los ecos (brillan) cuando alcanzan para una mejora
  ecosListos(v) { this.$.ecos.classList.toggle('av-listos', !!v); }

  danio() { this.$.danio.classList.add('av-ver'); this._tDanio = 0.12; }
  velo(v) { this.$.velo.classList.toggle('av-ver', !!v); }
  // Escena con texto: un corte a negro muy breve y la frase. Sin texto, se cierra (también con corte).
  escena(quien, texto) {
    const e = this.$.escena, v = this.$.velo; e.classList.toggle('av-oculto', !texto);
    v.classList.remove('av-corte'); void v.offsetWidth; v.classList.add('av-corte');
    if (!texto) return;
    const p = e.querySelector('p'); p.querySelector('b').textContent = quien || ''; p.querySelector('span').textContent = texto;
    p.classList.remove('av-entra'); void p.offsetWidth; p.classList.add('av-entra');
    this._tAviso = this._tRegion = 0.001; // que no se pise con un aviso anterior
  }
  cine(v) { document.body.classList.toggle('av-en-cine', !!v); }

  fijado(p) {
    this.$.reticula.classList.toggle('av-fijado', !!p);
    if (!p) { this.$.fijo.classList.add('av-oculto'); return; }
    this.$.fijo.classList.remove('av-oculto');
    this.$.fijo.style.left = p.x + 'px'; this.$.fijo.style.top = p.y + 'px';
  }

  silencio(v) { this.$.mute.textContent = v ? '🔇' : '🔊'; }
  fps(txt) { this.$.fps.textContent = txt || ''; }

  // Panel modal: html + botones [{ texto, accion, secundario }]
  // clase: variante opcional del panel (p. ej. 'av-vitrina': a la derecha, dejando ver la escena)
  panel(titulo, html, botones, clase) {
    const c = this.$.caja;
    if (this._clasePanel) this.$.panel.classList.remove(this._clasePanel);
    this._clasePanel = clase || null;
    if (clase) this.$.panel.classList.add(clase);
    c.innerHTML = `<h3>${titulo}</h3>${html || ''}<div class="av-acciones"></div>`;
    const acc = c.querySelector('.av-acciones');
    for (const b of botones || []) {
      const x = el('button', 'av-btn' + (b.secundario ? ' av-sec' : ''), b.texto);
      x.addEventListener('click', ev => { ev.stopPropagation(); b.accion(); });
      acc.appendChild(x);
    }
    this.$.panel.classList.remove('av-oculto');
  }
  cerrarPanel() { this.$.panel.classList.add('av-oculto'); }
  get panelAbierto() { return !this.$.panel.classList.contains('av-oculto'); }

  // lista: pares [tecla o icono, descripción]; nota: texto opcional bajo la tabla
  htmlControles(lista, nota) {
    return '<div class="av-controles">' + (lista || CONTROLES).map(([k, t]) => `<span class="av-tecla">${k}</span><span>${t}</span>`).join('') + '</div>' +
      (nota ? `<p style="text-align:center;font-size:13px;opacity:.85">${nota}</p>` : '');
  }

  // Botón de pantalla completa: ⛶ para entrar, ⤡ para salir
  pantallaCompleta(activa) {
    const b = this.raiz.querySelector('.av-b-pantalla');
    b.textContent = activa ? '⤡' : '⛶';
    b.title = activa ? 'Salir de pantalla completa (F)' : 'Pantalla completa (F)';
  }

  tick(dt) {
    if (this._tAviso > 0) { this._tAviso -= dt; if (this._tAviso <= 0) this.$.aviso.classList.remove('av-ver'); }
    if (this._tRegion > 0) { this._tRegion -= dt; if (this._tRegion <= 0) this.$.region.classList.remove('av-ver'); }
    if (this._tDanio > 0) { this._tDanio -= dt; if (this._tDanio <= 0) this.$.danio.classList.remove('av-ver'); }
  }
}
