// Mapa del reino: qué se marca en él según la partida (lógica pura, probada en test/mapa.test.js) y su panel.
// El dibujo del terreno es del motor (js/mapa-ilustrado.js).
import { dibujarMapa } from '../../../js/mapa-ilustrado.js';
import { estadoDoce, apagadas } from './doce.js';

const SELLO = { bosque: ['🌿', 'Sello del Bosque'], cascada: ['💧', 'Sello de la Cascada'], bastion: ['🔥', 'Sello del Bastión'] };

// Marcadores: [{ id, tipo, icono, x, z, nombre, hecho }]. Los sellos se ven siempre (son el objetivo); las hogueras,
// al descubrirlas; los campeones y los cofres, al pisar su región o por un rumor de Samir. campeones: [{ id, nombre, x, z }]
// otros: marcadores ya hechos (vecinos, sacos, el poni)
export function marcadoresMapa(partida, mundo, campeones, regionEn, otros = []) {
  const l = [], rumor = id => (partida.rumores || []).includes(id), visto = (x, z) => { const r = regionEn(x, z); return !!r && partida.regiones.includes(r.id); };
  for (const [s, [icono, nombre]] of Object.entries(SELLO)) {
    const a = mundo.altarSellos[s];
    l.push({ id: 's-' + s, tipo: 'sello', icono, x: a.x, z: a.z, nombre, hecho: !!partida.sellos[s] });
  }
  const abiertos = Object.values(partida.sellos).every(Boolean);
  if (abiertos) l.push({ id: 'portal', tipo: 'jefe', icono: '✦', x: mundo.portal.x, z: mundo.portal.z, nombre: 'Portal Ancestral', hecho: !!partida.jefeDerrotado });
  for (const h of mundo.hogueras) if (partida.hogueras.includes(h.id)) l.push({ id: h.id, tipo: 'hoguera', icono: '🕯️', x: h.x, z: h.z, nombre: h.nombre, hecho: false });
  if (estadoDoce(partida) === 'buscar') for (const h of apagadas(partida)) l.push({ id: h.id, tipo: 'apagada', icono: '🌑', x: h.x, z: h.z, nombre: `${h.nombre} (apagada). ${h.hacer}`, hecho: false });
  for (const c of mundo.cofres) if (partida.cofres.includes(c.id) || rumor(c.id) || visto(c.x, c.z)) l.push({ id: c.id, tipo: 'cofre', icono: '◈', x: c.x, z: c.z, nombre: 'Cofre', hecho: partida.cofres.includes(c.id) });
  for (const c of campeones) { const hecho = partida.campeones.includes(c.id); if (hecho || rumor(c.id) || visto(c.x, c.z)) l.push({ id: c.id, tipo: 'campeon', icono: '☠', x: c.x, z: c.z, nombre: c.nombre, hecho }); }
  return l.concat(otros);
}

// dónde va el nombre de cada región: un hueco libre de caminos, casas y marcadores
const ROTULO = { cumbre: [0, -166], bastion: [-150, -116], cascada: [168, 34], bosque: [-180, 76], agujas: [170, 148], valle: [74, 126], cubil: [178, 200], linde: [-150, 212], piedras: [-226, -112], levante: [222, 46], canada: [112, -200], brecha: [-112, -240], encinar: [-292, 236], cantera: [306, 92], tumulos: [-296, -214], herida: [300, -268] };

const el = (clase, txt) => { const e = document.createElement('div'); e.className = clase; if (txt != null) e.textContent = txt; return e; };

export class MapaReino {
  constructor(E, esc, regiones) { this.E = E; this.esc = esc; this.regiones = regiones; this.cerca = false; }

  // Velo sobre lo que aún no se ha explorado
  _velo(visitadas) {
    const W = 512, cv = document.createElement('canvas'); cv.width = cv.height = W; cv.className = 'av-m-velo';
    const g = cv.getContext('2d'), k = W / this.mapa.lado;
    g.fillStyle = 'rgba(52,36,20,0.74)'; g.fillRect(0, 0, W, W);
    g.globalCompositeOperation = 'destination-out';
    for (const r of this.regiones) {
      if (!visitadas.includes(r.id)) continue;
      const { u, v } = this.mapa.aMapa(r.x, r.z), gr = g.createRadialGradient(u * W, v * W, r.r * k * 0.7, u * W, v * W, r.r * k * 1.3);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, W);
    }
    return cv;
  }

  // Rellena «caja» con el mapa. o: { partida, marcadores, jugador: { x, z, yaw }, alTocar(x, z), alMarcador(m) }
  montar(caja, o) {
    if (!this.mapa) this.mapa = dibujarMapa(this.E, this.esc, { ancho: 1400 }); // unas décimas de segundo, solo la primera vez
    const hoja = el('av-m-hoja'), poner = (e, x, z) => { const { u, v } = this.mapa.aMapa(x, z); e.style.left = u * 100 + '%'; e.style.top = v * 100 + '%'; hoja.appendChild(e); return e; };
    hoja.append(this.mapa.canvas, this._velo(o.partida.regiones));
    for (const r of this.regiones) {
      const vista = o.partida.regiones.includes(r.id);
      poner(el('av-m-region' + (vista ? '' : ' av-m-oculta'), vista ? r.nombre : '¿?'), ...(vista && ROTULO[r.id] || [r.x, r.z]));
    }
    for (const m of o.marcadores) {
      const e = poner(el(`av-m-marca av-m-${m.tipo}${m.hecho ? ' av-m-hecho' : ''}`, m.icono), m.x, m.z);
      e.title = m.nombre;
      e.addEventListener('click', ev => { ev.stopPropagation(); o.alMarcador(m); });
    }
    if (o.partida.marca) poner(el('av-m-marca av-m-propia', '📍'), o.partida.marca.x, o.partida.marca.z);
    const yo = poner(el('av-m-yo', '▲'), o.jugador.x, o.jugador.z);
    yo.style.transform = `translate(-50%, -50%) rotate(${Math.PI - o.jugador.yaw}rad)`;
    hoja.addEventListener('click', ev => {
      const r = hoja.getBoundingClientRect(), p = this.mapa.aMundo((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
      o.alTocar(p.x, p.z);
    });
    // al redibujar (tras poner una marca) se conserva el sitio que se estaba mirando
    const antes = caja.firstChild ? [caja.scrollLeft, caja.scrollTop] : null;
    caja.replaceChildren(hoja);
    caja.classList.toggle('av-m-cerca', this.cerca);
    if (antes) [caja.scrollLeft, caja.scrollTop] = antes; else this.centrar(caja, o.jugador);
  }

  centrar(caja, p) {
    const { u, v } = this.mapa.aMapa(p.x, p.z);
    caja.scrollLeft = u * caja.scrollWidth - caja.clientWidth / 2; caja.scrollTop = v * caja.scrollHeight - caja.clientHeight / 2;
  }

  acercar(caja, p) { this.cerca = !this.cerca; caja.classList.toggle('av-m-cerca', this.cerca); this.centrar(caja, p); return this.cerca; }
}
