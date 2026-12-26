// Paneles de los gremios: la armería (qué se viste y qué se forja) y la charla con quien los dirige.
// Las reglas están en armaduras.js y gremios.js. G: el juego (ModoAventura o ModoRegion).
import { recalcularJugador } from './estado.js';
import { CLASES, GRADOS, CONJUNTOS, COLOR_GRADO, MATERIALES, ARMAS, FORJA, ROPA, claseDe, gradoDe, siguienteGrado, nivelGrado, vestido, puedeVestir, conjuntosDe, armaDe, vestir, faltaForja, forjar, textoBonos, fotoConjunto } from './armaduras.js';
import { FAMILIAS, TROFEOS, armaPuesta, empunar, faltaArma, forjarArma, tieneArma, nombreArma, textoArma, textoReceta, textoTrofeos, fotoArma, resumenArsenal } from './arsenal.js';
import { COLOSOS } from './colosos.js';
import { GREMIOS, LECCIONES, hechos, jefesVencidos, hablarMaestro } from './gremios.js';
import { PERSONAJES } from './personajes.js';
import { habilidadesDe } from './habilidades.js';

const sello = g => `<span class="av-grado" style="--g:${COLOR_GRADO[g]}">${g}</span>`;
export const textoMateriales = p => Object.entries(MATERIALES).map(([k, m]) => `${m.icono} ${p.materiales[k]}`).join(' · ');

// armero: { clase, dicho } si se abre hablando con uno (puede forjar); sin él, solo se elige qué ponerse
export function panelArmeria(G, volver, armero) {
  const p = G.partida, heroe = G.personaje, mia = claseDe(heroe), c = armero ? armero.clase : mia, propia = c === mia, g = gradoDe(p, c), sig = siguienteGrado(p, c), m = CLASES[c].material;
  G.estado = 'pausa'; G._soltarPuntero();
  let html = armero && armero.dicho ? `<p class="av-dicho">«${armero.dicho}»</p>` : '';
  html += `<p class="av-nota">${CLASES[c].nombre} ${g ? `· grado ${sello(g)}<br><small>${textoBonos(c, g)}</small>` : '· sin alistar'}<br><b>${p.ecos} ❖</b> · ${textoMateriales(p)}</p>`;
  if (armero && sig && g) {
    const falta = faltaForja(p, c, hechos(p, c), jefesVencidos(p)), f = FORJA[sig];
    html += `<div class="av-forja av-una"><button data-forjar${falta ? ' disabled' : ''}><b>Forjar el grado ${sello(sig)}</b> · ${f.ecos} ❖ y ${f.piezas} ${MATERIALES[m].icono}<br><small>${textoBonos(c, sig)}${falta ? `<br><i>🔒 ${falta}</i>` : ''}</small></button></div>`;
  }
  if (g && propia) {
    const v = vestido(p, heroe), carta = (id, foto, titulo, sub, puesta, no) => `<button data-v="${id}" class="av-conj${puesta ? ' av-puesta' : ''}"${no ? ' disabled' : ''}><img src="${foto}" alt="" loading="lazy"><b>${titulo}</b><small>${sub}</small></button>`;
    html += `<div class="av-ropero"><button data-v="" class="av-conj${v ? '' : ' av-puesta'}"><img src="${fotoConjunto(ROPA[heroe].foto)}" alt="" loading="lazy"><b>Tu ropa</b><small>${ROPA[heroe].nombre}</small></button>`
      + conjuntosDe(heroe).map(id => [id, CONJUNTOS[id]])
        .map(([id, k]) => carta(id, fotoConjunto(id), `${sello(k.grado)} ${k.nombre}`, ARMAS[k.arma].texto.split(':')[0], v && v.id === id, !puedeVestir(p, heroe, id))).join('') + '</div>';
    html += `<p class="av-nota"><small>${v ? ARMAS[v.arma].texto + '. ' : ''}Habilidades: ${habilidadesDe(armaDe(p, heroe)).map(h => `${h.icono} ${h.nombre}`).join(' · ')}.<br>El grado protege igual lleves lo que lleves; el conjunto cambia el aspecto y el arma.</small></p>`;
  } else if (g) html += `<p class="av-nota"><small>Es para ${CLASES[c].heroes.map(h => PERSONAJES[h].nombre.split(',')[0]).join(', ')}. En la pausa puedes cambiar de personaje.</small></p>`;
  G.hud.panel(armero ? armero.nombre : 'Armadura', html, [{ texto: armero ? 'Adiós' : 'Volver', secundario: !!armero, accion: () => { G.guardar(); volver(); } }, ...(resumenArsenal(p).tiene ? [{ texto: armero ? 'Forjar armas' : 'Armas', secundario: true, accion: () => panelArmas(G, volver, armero) }] : [])], 'av-tienda');
  const caja = G.hud.$.caja, otra = dicho => { const y = caja.scrollTop; panelArmeria(G, volver, armero && { ...armero, dicho: dicho || armero.dicho }); caja.scrollTop = y; };
  const b = caja.querySelector('[data-forjar]');
  if (b) b.addEventListener('click', ev => {
    ev.stopPropagation(); const n = forjar(p, c, hechos(p, c), jefesVencidos(p)); if (!n) return;
    recalcularJugador(G.j, p, heroe); G.enemigos.ajustarZonas(); G._vestirHeroe(); G.audio.sello(); if (G.audio.lugares) G.audio.lugares.sonar('martillo', { x: G.jugador.pos.x, z: G.jugador.pos.z, alcance: 60, volumen: 0.35, eco: 0.25 });
    G.guardar(); otra(armero.forja);
  });
  for (const e of caja.querySelectorAll('[data-v]')) e.addEventListener('click', async ev => {
    ev.stopPropagation(); if (G._vistiendo || !vestir(p, heroe, e.dataset.v || null)) return;
    G._vistiendo = true; e.classList.add('av-espera'); G.audio.ui();
    const bien = await G._vestirHeroe(); G._vistiendo = false;
    if (!G.activo) return;
    if (!bien) { G.hud.aviso('No se pudo cargar la armadura', 3); vestir(p, heroe, null); await G._vestirHeroe(); }
    recalcularJugador(G.j, p, heroe); G.guardar();
    if (G.estado === 'pausa') otra();
  });
}

// Las armas forjadas (arsenal.js). armero: como en panelArmeria; sin él, solo se elige cuál se lleva
export function panelArmas(G, volver, armero) {
  const p = G.partida, heroe = G.personaje, tipo = armaDe(p, heroe), lleva = armaPuesta(p, heroe), R = resumenArsenal(p), quien = PERSONAJES[heroe].nombre.split(',')[0];
  G.estado = 'pausa'; G._soltarPuntero();
  let html = armero && armero.dicho ? `<p class="av-dicho">«${armero.dicho}»</p>` : '';
  html += `<p class="av-nota">${lleva ? `${sello(FAMILIAS[lleva].grado)} <b>${nombreArma(lleva, tipo)}</b><br><small>${textoArma(lleva)}</small>` : `${quien} lleva el arma de su ropa`}<br><b>${p.ecos} ❖</b>${textoTrofeos(p) ? ' · ' + textoTrofeos(p) : ''}</p>`;
  const carta = t => {
    const F = FAMILIAS[t], mia = tieneArma(p, t), falta = mia ? null : faltaArma(p, t), C = F.coloso && COLOSOS[F.coloso], forja = !mia && armero && !falta;
    const sub = mia ? textoArma(t) : C ? `☠ La lleva clavada ${C.corto}, ${C.donde}` : F.cofre ? '🗝️ En la Cripta de los Doce, en la cámara del tesoro' : F.pide ? `${textoReceta(t, p)}${falta && falta.startsWith('Pide') ? `<br>🔒 ${falta}` : forja ? '<br><i>⚒️ Forjar</i>' : ''}` : falta || '';
    return `<button data-a="${t}" class="av-conj av-arma${mia && t === lleva ? ' av-puesta' : ''}${mia ? '' : forja ? ' av-lista' : ' av-falta'}"${mia || forja ? '' : ' disabled'}><img src="${fotoArma(t, tipo)}" alt="" loading="lazy"><b>${sello(F.grado)} ${F.de[0].toUpperCase()}${F.de.slice(1)}</b><small>${sub}</small></button>`;
  };
  html += `<div class="av-ropero av-armas"><button data-a="" class="av-conj av-arma${lleva ? '' : ' av-puesta'}"><img src="${fotoConjunto((vestido(p, heroe) || {}).id || ROPA[heroe].foto)}" alt="" loading="lazy"><b>La de su ropa</b><small>Sin nada de más</small></button>${Object.keys(FAMILIAS).map(carta).join('')}</div>`;
  html += `<p class="av-nota"><small>Armas: ${R.tiene}/${R.total} · Colosos vencidos: ${R.colosos}/4. Cada familia vale para los cuatro héroes: cada uno usa la pieza que sabe manejar.<br>${Object.values(TROFEOS).map(t => `${t.icono} ${t.nombre}: ${t.de}`).join('<br>')}</small></p>`;
  const botones = [{ texto: armero ? 'Adiós' : 'Volver', secundario: !!armero, accion: () => { G.guardar(); volver(); } }];
  if (armero) botones.push({ texto: 'Armaduras', secundario: true, accion: () => panelArmeria(G, volver, armero) });
  G.hud.panel(armero ? armero.nombre : 'Armas y trofeos', html, botones, 'av-tienda');
  const caja = G.hud.$.caja, otra = dicho => { const y = caja.scrollTop; panelArmas(G, volver, armero && { ...armero, dicho: dicho || armero.dicho }); caja.scrollTop = y; };
  for (const e of caja.querySelectorAll('[data-a]')) e.addEventListener('click', async ev => {
    ev.stopPropagation(); const t = e.dataset.a; if (G._vistiendo) return;
    const nueva = t && !tieneArma(p, t); if (nueva && (!armero || !forjarArma(p, t))) return;
    empunar(p, heroe, t); G._vistiendo = true; e.classList.add('av-espera');
    if (nueva) { G.audio.sello(); G.hud.aviso(`Has forjado las armas ${FAMILIAS[t].de}`, 3); if (G.audio.lugares) G.audio.lugares.sonar('martillo', { x: G.jugador.pos.x, z: G.jugador.pos.z, alcance: 60, volumen: 0.35, eco: 0.25 }); } else G.audio.ui();
    await G._vestirHeroe(); G._vistiendo = false; if (!G.activo) return;
    recalcularJugador(G.j, p, heroe); G.guardar(); if (G.estado === 'pausa') otra(nueva ? FAMILIAS[t].dice : '');
  });
}

// h: quien dirige el gremio (valle.js)
export function panelMaestro(G, h) {
  const p = G.partida, c = h.aldea, M = GREMIOS[c], r = hablarMaestro(p, c), k = r.contrato || r.siguiente || null;
  G._desmontar(); G.estado = 'pausa'; G._soltarPuntero(); G.audio.ui();
  const m = MATERIALES[CLASES[c].material], premio = q => `${q.ecos} ❖ y ${q.piezas} ${m.icono}`;
  let pie = '';
  if (r.que === 'alista') {
    G.audio.sello(); G._vestirHeroe(); // alistar() ya la ha puesto
    recalcularJugador(G.j, p, G.personaje);
    pie += `<div class="av-encargo">${sello('D')} <b>${CLASES[c].nombre}</b><br>${textoBonos(c, 'D')}<br><small>Cámbiate cuando quieras en la pausa, en «Armadura». ${M.armero.corto} forja los grados siguientes.</small></div>`;
  } else if (r.que === 'cobra') { G.audio.sello(); G.hud.ecosListos(false); G._ganarEcos(0); pie += `<div class="av-encargo"><b>✓ ${r.premio.nombre}</b><br>Recibes ${premio(r.premio)}${hechos(p, c) > 1 && nivelGrado(p, c) <= hechos(p, c) && !LECCIONES.some(L => L.contrato === hechos(p, c) && L.grado > nivelGrado(p, c) && !p[L.id].jefe) ? `. ${M.armero.corto} ya puede forjarte un grado mejor` : ''}</div>`; if (hechos(p, c) === 1) { recalcularJugador(G.j, p, G.personaje); pie += `<div class="av-encargo"><b>✦ Dominio de las armas</b><br>Quienes son del gremio hacen un 20 % más de daño con sus habilidades</div>`; } if (r.secreto) pie += `<div class="av-encargo"><b>${r.secreto.icono} ${r.secreto.nombre}</b><br>${r.secreto.efecto}. Y la marca del gremio abre la cúpula de la cumbre.</div>`; }
  if (r.que === 'leccion') { G.audio.sello(); pie += `<div class="av-encargo"><b>${r.leccion.icono} ${r.leccion.nombre}</b><br>${r.leccion.camino}</div>`; }
  if (r.que === 'aprendido') { G.audio.sello(); G._ganarEcos(0); pie += `<div class="av-encargo"><b>✓ ${r.leccion.nombre}</b><br>Recibes ${premio(r.premio)}. ${M.armero.corto} ya puede forjarte el grado ${GRADOS[r.leccion.grado - 1]}</div>`; }
  if (r.contrato) pie += `<div class="av-encargo"><b>📜 ${k.nombre}</b>${k.pide.n > 1 ? ` · ${p.gremios[c].n}/${k.pide.n}` : ''}${r.que === 'alista' ? `<br>${k.texto}` : ''}<br>Recompensa: <b>${premio(k)}</b></div>`;
  const sigue = ['cobra', 'paciencia', 'aprendido'].includes(r.que) && G._paso(); // adónde sigue la historia
  if (sigue && sigue.va === 'puerta') pie += `<div class="av-encargo"><b>⛩ La historia sigue en el reino</b><br>${sigue.texto}</div>`;
  const botones = [];
  if (r.que === 'cobra' && !(sigue && sigue.va === 'puerta')) botones.push({ texto: '¿Y ahora?', accion: () => panelMaestro(G, h) });
  if (r.contrato || r.que === 'leccion') botones.push({ texto: 'Ver en el mapa', secundario: true, accion: () => G.mostrarMapa(() => G.reanudar()) });
  botones.push({ texto: 'Adiós', secundario: botones.length > 0, accion: () => { G.guardar(); G.reanudar(); } });
  G.audio.voz('vecino', r.texto, h.voz, { urgente: true });
  G.hud.panel(h.nombre, `<p class="av-dicho">«${r.texto}»</p>${pie}`, botones, 'av-vitrina');
  G.guardar();
}
