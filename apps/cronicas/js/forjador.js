// El panel de Yago, el forjador del camino: forjar a piezas, templar, fundir piezas, vender recetas y dar tareas (reglas en oficio.js)
import { GRADOS, armaDe } from './armaduras.js';
import { FAMILIAS, tieneArma, armaPuesta, empunar, nombreArma, textoArma, fotoArma } from './arsenal.js';
import { PIEZAS, FORJA, FUNDIR, TEMPLE, TODAS, faltaForjar, forjarAPiezas, temple, costeTemple, faltaTemplar, templar, fundir, costeReceta, faltaReceta, comprarReceta, tieneReceta, ofertas, aceptarTarea, tareaLista, cobrarTarea, premioTarea, textoTarea, iconoTarea, textoPiezas, textoCoste } from './oficio.js';
import { COTOS, cotoDeGrado } from './cotos.js';
import { recalcularJugador } from './estado.js';

const sello = g => `<span class="av-grado av-g-${g}">${g}</span>`, VISTAS = [['forjar', '⚒️ Forjar'], ['templar', '🔥 Templar'], ['taller', '⚙️ Piezas y recetas'], ['tareas', '📜 Tareas']];
const DICHO = { forjar: 'Receta, piezas y monedas. Si falta una de las tres, hablamos del tiempo.', templar: 'Al rojo, al agua y otra vez. Tres veces, ni una más.', taller: 'Cuatro malas hacen una buena. Las recetas, a precio de amigo.', tareas: 'Trabajo hay. Lo que falta es quien vuelva a cobrarlo.' };

export function panelYago(G, h, vista, dicho) {
  const p = G.partida, o = p.oficio, heroe = G.personaje, tipo = armaDe(p, heroe), listo = tareaLista(p);
  vista = vista || (listo ? 'tareas' : 'forjar');
  G._desmontar(); G.estado = 'pausa'; G._soltarPuntero();
  const pesos = `<b>${o.monedas} 🪙</b>${textoPiezas(p) ? ' · ' + textoPiezas(p) : ''}`, boton = (id, tit, sub, pie, no, clase = '') => `<button data-y="${id}"${no ? ' disabled' : ''}${clase}><b>${tit}</b><br><small>${sub}${pie ? `<br><i>${pie}</i>` : ''}</small></button>`;
  let html = `<p class="av-dicho">«${dicho || DICHO[vista]}»</p><div class="av-lengua">${VISTAS.map(([k, t]) => `<button data-v="${k}"${k === vista ? ' class="av-puesta"' : ''}>${t}${k === 'tareas' && listo ? ' ✅' : ''}</button>`).join('')}</div><p class="av-nota">${pesos}</p>`;
  if (vista === 'forjar') {
    html += `<div class="av-ropero av-armas">${TODAS.map(t => {
      const F = FAMILIAS[t], g = F.grado, mia = tieneArma(p, t), falta = faltaForjar(p, t), puede = !mia && !falta, r = tieneReceta(p, t);
      const sub = mia ? `Ya es tuya${temple(p, t) ? ' +' + temple(p, t) : ''}` : `${r ? '📜 ' : '🔒 '}${textoCoste(p, g, FORJA[g].piezas, FORJA[g].monedas)}<br>${puede ? '<i>⚒️ Forjar</i>' : r || falta.startsWith('Pide') || falta.startsWith('Alístate') ? falta : 'Falta la receta: ' + COTOS[cotoDeGrado(g)].nombre}`;
      return `<button data-y="f-${t}" class="av-conj av-arma${mia ? '' : puede ? ' av-lista' : ' av-falta'}"${puede ? '' : ' disabled'}><img src="${fotoArma(t, tipo)}" alt="" loading="lazy"><b>${sello(g)} ${F.de[0].toUpperCase()}${F.de.slice(1)}</b><small>${sub}<br>${textoArma(t)}</small></button>`;
    }).join('')}</div><p class="av-nota"><small>Quien arma a tu gremio, en el valle, forja las mismas armas con trofeos y ecos. Elige el camino que quieras.</small></p>`;
  } else if (vista === 'templar') {
    const l = Object.keys(FAMILIAS).filter(t => tieneArma(p, t)).reverse(), puesta = armaPuesta(p, heroe);
    html += l.length ? `<div class="av-forja">${l.map(t => { const n = temple(p, t), c = costeTemple(p, t), f = faltaTemplar(p, t), g = FAMILIAS[t].grado;
      return boton('t-' + t, `${sello(g)} ${nombreArma(t, tipo)} <span class="av-pips">${'◆'.repeat(n)}${'◇'.repeat(TEMPLE.max - n)}</span>`, `+${Math.round((n + (c ? 1 : 0)) * TEMPLE.dano * 100)} % de daño${c ? ' con el siguiente temple' : ', y no admite más'}`, c ? `${textoCoste(p, g, c.piezas, c.monedas)}${f ? ' · ' + f : ''}` : '', !!f, t === puesta ? ' class="av-puesta"' : ''); }).join('')}</div>` : '<p class="av-nota">Aún no tienes ningún arma forjada.</p>';
  } else if (vista === 'taller') {
    const mio = TODAS.filter(t => !tieneArma(p, t) && !tieneReceta(p, t) && !(faltaReceta(p, t) || '').startsWith('Pide'));
    html += `<div class="av-forja">${GRADOS.slice(0, -1).map((g, i) => boton('m-' + g, `${FUNDIR} ${PIEZAS[g].icono} → 1 ${PIEZAS[GRADOS[i + 1]].icono}`, `${PIEZAS[g].nombre} por ${PIEZAS[GRADOS[i + 1]].una}`, `Tienes ${o.piezas[g]}`, o.piezas[g] < FUNDIR)).join('')}${mio.map(t => { const f = faltaReceta(p, t); return boton('r-' + t, `📜 ${sello(FAMILIAS[t].grado)} Armas ${FAMILIAS[t].de}`, 'La receta', `${costeReceta(t)} 🪙${f ? ' · ' + f : ''}`, !!f); }).join('')}</div>
      <p class="av-nota"><small>${GRADOS.map(g => `${PIEZAS[g].icono} ${PIEZAS[g].nombre}: ${COTOS[cotoDeGrado(g)].nombre}`).join('<br>')}<br>Las recetas las llevan los cabecillas. Salen cuando caen doce de los suyos.</small></p>`;
  } else {
    const q = o.tarea, fila = (r, id, pie, no) => { const m = premioTarea(r, COTOS); return boton(id, `${iconoTarea(r)} ${textoTarea(r, COTOS)}`, `Paga ${m.monedas} 🪙 y ${m.piezas} ${PIEZAS[m.g].icono}`, pie, no); };
    html += `<div class="av-forja">${q ? fila(q, 'cobrar', listo ? '✅ Cobrar' : `Llevas ${q.n}/${q.pide}`, !listo) + (listo ? '' : boton('dejar', 'Dejarla', 'No pasa nada: te dará otra', '', false)) : ofertas(p, COTOS).map((r, i) => fila(r, 'a-' + i, 'La acepto', false)).join('')}</div>`;
    const c = q ? COTOS[q.coto] : COTOS[ofertas(p, COTOS)[0].coto]; html += `<p class="av-nota"><b>${sello(c.grado)} ${c.nombre}</b><br><small>«${c.donde}»</small></p>`;
  }
  G.hud.panel(h.nombre, html, [{ texto: 'Adiós', secundario: true, accion: () => { G.guardar(); G.reanudar(); } }], 'av-tienda');
  const caja = G.hud.$.caja, otra = (v, d) => { const y = caja.scrollTop; panelYago(G, h, v, d); if (v === vista) caja.scrollTop = y; };
  for (const e of caja.querySelectorAll('[data-v]')) e.addEventListener('click', ev => { ev.stopPropagation(); G.audio.ui(); otra(e.dataset.v); });
  const golpe = () => { if (G.audio.lugares) G.audio.lugares.sonar('martillo', { x: G.jugador.pos.x, z: G.jugador.pos.z, alcance: 60, volumen: 0.35, eco: 0.25 }); };
  for (const e of caja.querySelectorAll('[data-y]')) e.addEventListener('click', async ev => {
    ev.stopPropagation(); if (G._vistiendo) return; const [k, id] = [e.dataset.y.slice(0, 1), e.dataset.y.slice(2)]; let d = null;
    if (e.dataset.y === 'cobrar') { const r = cobrarTarea(p, COTOS); if (!r) return; G.audio.sello(); d = `${r.monedas} monedas y ${r.piezas} piezas. Cuéntalas, que yo no me ofendo.`; }
    else if (e.dataset.y === 'dejar') { o.tarea = null; G.audio.ui(); }
    else if (k === 'a') { const r = ofertas(p, COTOS)[+id]; if (!r || !aceptarTarea(p, r)) return; p.marca = { x: COTOS[r.coto].x, z: COTOS[r.coto].z }; G.audio.ui(); d = COTOS[r.coto].donde + ' Te lo marco en el mapa.'; }
    else if (k === 'm') { if (!fundir(p, id)) return; golpe(); }
    else if (k === 'r') { if (!comprarReceta(p, id)) return; G.audio.cristal(2); d = 'Tuya. Bueno, mía. Pero ya sé hacerla.'; }
    else if (k === 't') { if (!templar(p, id)) return; golpe(); recalcularJugador(G.j, p, heroe); d = temple(p, id) === TEMPLE.max ? 'Más no aguanta. Ni tú, ni yo, ni el acero.' : 'Escucha cómo suena. Eso es que está contenta.'; }
    else if (k === 'f') {
      if (!forjarAPiezas(p, id)) return; empunar(p, heroe, id); G._vistiendo = true; e.classList.add('av-espera'); G.audio.sello(); golpe();
      await G._vestirHeroe(); G._vistiendo = false; if (!G.activo) return; recalcularJugador(G.j, p, heroe); G.hud.aviso(`Yago ha forjado las armas ${FAMILIAS[id].de}`, 3); d = FAMILIAS[id].dice;
    }
    G.guardar(); if (G.estado === 'pausa') otra(vista, d);
  });
}
