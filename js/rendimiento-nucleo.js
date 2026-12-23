// Prueba de rendimiento (rendimiento.html): cuentas y decisiones, sin Three.js ni DOM para poder probarlas con node --test.

// Las tres calidades que se prueban. Son las mismas que usa Crónicas (apps/cronicas/js/calidad.js; lo vigila
// test/rendimiento.test.js), sin la bajada automática de resolución: aquí interesa saber cuánto da el equipo.
export const NIVELES_PRUEBA = {
  baja: { nombre: 'Baja', base: 'baja', perfil: 'movil', pixelRatio: 0.85, bloom: false, ssao: false, hierba: false, aguaRealista: false, maxLuces: 3 },
  media: { nombre: 'Media', base: 'media', perfil: 'equilibrado', pixelRatio: 1.25, bloom: true, ssao: false, hierba: true, aguaRealista: true, maxLuces: 4 },
  alta: { nombre: 'Alta', base: 'media', perfil: 'cinematografico', pixelRatio: 2, bloom: true, ssao: true, hierba: true, aguaRealista: true, maxLuces: 4 }
};
export const ORDEN = ['baja', 'media', 'alta'];
export const FLUIDO = 50, JUGABLE = 28; // FPS medios

// ms: duración de cada fotograma; cpu: milisegundos que tardó el programa en prepararlo (el resto es de la gráfica)
export function resumir(ms, cpu) {
  if (!ms || !ms.length) return null;
  const orden = [...ms].sort((a, b) => a - b), suma = ms.reduce((a, b) => a + b, 0), mediana = orden[orden.length >> 1];
  const peores = orden.slice(-Math.max(1, Math.round(orden.length * 0.05)));
  return {
    fps: 1000 * ms.length / suma,
    fpsPeor: 1000 * peores.length / peores.reduce((a, b) => a + b, 0), // media del 5 % más lento
    tirones: ms.filter(v => v > Math.max(60, mediana * 2.5)).length,
    cpu: cpu && cpu.length ? cpu.reduce((a, b) => a + b, 0) / cpu.length : null,
    fotogramas: ms.length
  };
}

// ¿Merece la pena probar la calidad siguiente?
export const seguir = r => !!r && !r.fallo && r.fps >= JUGABLE;

// resultados: { baja: { fps, … } | { fallo }, … }. Devuelve { nivel, estado: 'fluido' | 'jugable' | 'pesado', titulo, texto, limitado }
export function recomendar(resultados) {
  const vale = (n, f) => resultados[n] && !resultados[n].fallo && resultados[n].fps >= f;
  // Algunos móviles limitan la web a 30 (ahorro de batería): todo sale clavado a 30 sin que el equipo vaya apurado
  const b = resultados.baja, limitado = !!b && !b.fallo && b.fps > 28.5 && b.fps < 31 && b.fpsPeor > 25 && b.cpu != null && b.cpu < 16;
  const nombre = n => NIVELES_PRUEBA[n].nombre;
  const alto = f => [...ORDEN].reverse().find(n => vale(n, f));
  const fluido = alto(FLUIDO), jugable = alto(JUGABLE);
  if (limitado && !fluido) return { nivel: jugable, estado: 'jugable', limitado, titulo: `Calidad ${nombre(jugable)}, a 30 imágenes por segundo`, texto: 'Parece que el dispositivo limita la web a 30: suele ser el ahorro de batería. Quítalo y repite la prueba para saber cuánto da de verdad.' };
  if (fluido) {
    const mas = ORDEN[ORDEN.indexOf(fluido) + 1], r = mas && resultados[mas];
    return { nivel: fluido, estado: 'fluido', limitado, titulo: `Calidad recomendada: ${nombre(fluido)}`, texto: 'Se mueve fluido.' + (r && !r.fallo ? ` En ${nombre(mas)} baja a ${Math.round(r.fps)}.` : r ? ` Con ${nombre(mas)} no ha podido.` : ' Es la más alta.') };
  }
  if (jugable) return { nivel: jugable, estado: 'jugable', limitado, titulo: `Calidad recomendada: ${nombre('baja')}`, texto: `Se puede jugar, pero no va del todo suave (${Math.round(resultados.baja.fps)} imágenes por segundo).`, ...(jugable !== 'baja' ? { nivel: 'baja' } : {}) };
  return { nivel: 'baja', estado: 'pesado', limitado, titulo: 'Este mapa es pesado para este dispositivo', texto: b && !b.fallo ? `Ni en Baja pasa de ${Math.round(b.fps)} imágenes por segundo.` : 'No ha podido con él ni en Baja.' };
}

// Calidad con la que deben empezar los juegos (js/calidad-dispositivo.js). Con la web limitada a 30 no se sabe cuánto da
// el equipo, así que no se pasa de Media
export function calidadJuegos(resultados) {
  const r = recomendar(resultados);
  return r.limitado && r.nivel === 'alta' ? 'media' : r.nivel;
}

// Sitios del recorrido: el inicio y los lugares más separados entre sí. [{ nombre, x, z, mira: [x, z], dir: [x, z] }]: la cámara
// sale de (x, z) hacia dir mirando a mira. Vale para cualquier escenario, aunque esté vacío
const NO_LUGARES = new Set(['camara', 'viento', 'bosque', 'fauna', 'animales', 'pedregal', 'arbol', 'roca']);
export function paradas(E, esc, cuantas = 5) {
  const t = esc.terreno, m = t.tam * 0.45, els = esc.elementos || [], dentro = e => Math.abs(e.x) < m && Math.abs(e.z) < m;
  const ini = els.find(e => e.tipo === 'inicio' && dentro(e)), lugares = els.filter(e => !NO_LUGARES.has(e.tipo) && e.tipo !== 'inicio' && dentro(e));
  const elegidos = [ini ? { x: ini.x, z: ini.z, nombre: 'inicio' } : { x: 0, z: 0, nombre: 'centro' }];
  const relleno = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ x: Math.cos(k * Math.PI / 4) * m * 0.6, z: Math.sin(k * Math.PI / 4) * m * 0.6 }));
  for (const grupo of [lugares, relleno]) {
    const quedan = grupo.slice();
    while (elegidos.length < cuantas && quedan.length) {
      const lejos = quedan.map(q => Math.min(...elegidos.map(e => Math.hypot(e.x - q.x, e.z - q.z)))), k = lejos.indexOf(Math.max(...lejos));
      if (lejos[k] < Math.min(40, t.tam * 0.08)) break;
      elegidos.push(quedan.splice(k, 1)[0]);
    }
  }
  return elegidos.map(l => {
    const r = Math.min(34, Math.max(16, (l.props && Number(l.props.radio) || 0) * 0.5 + 12));
    let mejor = null;
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r;
      if (Math.abs(x) > m || Math.abs(z) > m) continue;
      const h = E.alturaEn(esc, x, z), mojado = E.sueloEn(esc, x, z) > h + 0.05;
      const cerca = els.reduce((c, e) => (e === l || NO_LUGARES.has(e.tipo) ? c : c + (Math.hypot(e.x - x, e.z - z) < 9 ? 1 : 0)), 0);
      const nota = Math.abs(h - E.alturaEn(esc, l.x, l.z)) + (mojado ? 12 : 0) + cerca * 8;
      if (!mejor || nota < mejor.nota) mejor = { nota, x, z, a };
    }
    if (!mejor) mejor = { x: l.x * 0.9, z: l.z * 0.9, a: 0 };
    return { nombre: String((l.props && l.props._bpId) || l.nombre || l.tipo || 'campo').replace(/_/g, ' '), x: mejor.x, z: mejor.z, mira: [l.x, l.z], dir: [-Math.sin(mejor.a), Math.cos(mejor.a)] };
  });
}

// Lo que se quita, de una en una, para saber cuánto cuesta cada cosa (solo en Media, js/rendimiento.js)
export const DESGLOSE = ['todo', 'sombras', 'suelo', 'hierba', 'pueblo', 'árboles', 'efectos', 'la mitad de píxeles'];

// Texto para copiar y pegar
export function informe({ mapa, equipo, resultados }) {
  const f = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const filas = ORDEN.filter(n => resultados[n]).map(n => {
    const r = resultados[n], N = NIVELES_PRUEBA[n].nombre;
    const donde = !r.fallo && r.lugares && r.lugares.length ? `\n  FPS por lugar (peores): ${r.lugares.map(l => `${l.nombre} ${Math.round(l.fps)} (${Math.round(l.fpsPeor)})`).join(' · ')}` : '';
    const s = v => f(v / 1000), c = r.carga3d, fases = !r.fallo && c ? ` (piezas ${s(c.piezas)}, programas ${s(c.programas)}, texturas ${s(c.texturas)}, sombras ${s(c.sombras)})` : '';
    const partes = !r.fallo && r.desglose && r.desglose.length > 1 ? `\n  Milisegundos por fotograma en ${r.desglose[0].lugar}: ${r.desglose.map((d, i) => `${i ? (d.nombre.startsWith('la mitad') ? 'con ' : 'sin ') : ''}${d.nombre} ${f(d.ms)}`).join(' · ')}` : '';
    return r.fallo ? `${N}: ${r.fallo}` : `${N}: ${f(r.fps)} FPS (peores momentos ${f(r.fpsPeor)}), tirones: ${r.tirones}, ${r.cpu == null ? '?' : f(r.cpu)} ms de programa, ${r.ancho}×${r.alto}, carga ${f(r.carga)} s${fases}${donde}${partes}`;
  });
  return [`Prueba de rendimiento · ${mapa}`, ...filas, `Conclusión: ${recomendar(resultados).titulo}`, `Equipo: ${equipo}`].join('\n');
}
