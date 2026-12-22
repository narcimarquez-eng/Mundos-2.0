// Vecinos del reino y sus encargos: lógica pura (sin Three.js ni DOM), probada en test/encargos.test.js.
// Cada encargo pasa por disponible → activo → cobrado; está «listo» cuando, activo, llega a su total.

// Sacos de grano robados por los saqueadores (encargo de Curro): sitios llanos y despejados fuera de los caminos
export const SACOS = [[64, 4], [-52, -30], [-70, 190], [90, 200]];

// Ovejas de Rosario: dónde se perdieron, y el corral del molino
export const OVEJAS = [[134, 204], [94, 84], [-26, 212]];
export const CORRAL = { x: 76, z: 178, radio: 13 };

export const VECINOS = {
  curro: {
    nombre: 'Curro, el alcalde', icono: '🎩', x: -6, z: 176, saludo: '¡Forastero! Buena falta hace gente con espada.',
    historia: [
      'Este valle vivía de su molino y de sus fiestas. Una noche, el cielo de la cumbre se rajó como una tinaja y dejaron de llegar las caravanas.',
      'Los antiguos Guardianes habían puesto tres Sellos para tener cerrado el Umbral. Alguien juró protegerlos… y rompió su juramento. Se llamaba Vharek.',
      'Si despiertas los tres Sellos, el Arco de los Titanes volverá a abrirse. Lo que haya al otro lado ya es cosa tuya, que yo soy alcalde, no héroe.'
    ],
    encargo: {
      titulo: 'El grano robado', suceso: 'saco', total: 4, ecos: 90, icono: '🌾',
      pedir: 'Los saqueadores nos quitaron el grano y han dejado cuatro sacos escondidos por el valle. Sin ellos no hay pan este invierno. ¿Me los traes?',
      falta: 'Busca los sacos 🌾: salen en la brújula y en el mapa.', hecho: '¡Los cuatro sacos! Esta noche hay pan en todas las casas. Toma, que un alcalde siempre paga.',
      despues: 'Desde que volvió el grano, hasta los perros están de mejor humor.', hacer: 'Recupera los sacos de grano'
    }
  },
  rosario: {
    nombre: 'Rosario, la molinera', icono: '🪁', x: 46, z: 170, saludo: 'Buenas. ¿Tú también oyes aullar?',
    historia: [
      'Mi cometa subía tan alto que veía el lago Esmeralda entero. Desde que se abrió la grieta, el viento la tira contra el suelo.',
      'Dicen que en el Desfiladero de las Agujas el viento está preso en cuatro antorchas. Quien las encienda deprisa, lo libera.',
      'Los cristales de la cascada cantaban al amanecer. Si los escuchas con paciencia, te enseñan su canción.'
    ],
    encargo: {
      titulo: 'El camino del molino', suceso: 'lobo', total: 6, ecos: 100, icono: '🐺',
      pedir: 'Los lobos bajan del monte en manada y ya nadie se atreve a traer trigo al molino. Van de tres en tres y te rodean. ¿Me limpias el camino? Con seis menos, escarmientan.',
      falta: 'Las manadas 🐺 salen en la brújula. No dejes que te rodeen: salta uno cada vez.', hecho: '¡Ya no se les oye! Mañana mismo echo a andar la piedra del molino. Esto es para ti.',
      despues: 'Hoy ha vuelto a volar la cometa. Mírala, parece otra.', hacer: 'Ahuyenta a las manadas de lobos'
    }
  },
  ermitano: {
    nombre: 'El Ermitaño', icono: '📿', x: 108, z: 120, saludo: 'Pasa, pasa. Pero no levantes la voz: ella duerme cerca.',
    historia: [
      'Yo fui Guardián, hace mucho. Éramos doce y cada uno cuidaba una hoguera. Hoy quedan cinco encendidas y un viejo.',
      'El Guardián Colosal no es malo. Lo hicimos para cerrar el paso y la grieta lo volvió loco. Darle descanso es un favor.',
      'De noche el Umbral respira más fuerte: salen más criaturas y sus ecos pesan más. Si te pesa el sueño, duerme junto a una hoguera.'
    ],
    encargo: {
      titulo: 'La última dragona', suceso: 'dragon', total: 1, ecos: 150, icono: '🐉',
      pedir: 'Al sur del desfiladero duerme Brasa, la última de su estirpe. La grieta le envenenó el fuego y, si despierta del todo, arderá el valle. No es obligación de nadie… pero alguien tendría que ir.',
      falta: 'Su cubil 🐉 está al sur de las Agujas. En el aire solo la alcanza tu Lanza; cuando se posa, acércate.', hecho: 'Se acabó su fiebre. Descansa, Brasa. Y tú, llévate esto: era de un amigo.',
      despues: 'El desfiladero está en calma. Hacía cuarenta años que no dormía de un tirón.', hacer: 'Enfréntate a Brasa, la última dragona'
    }
  }
};

// Todos los encargos, por id: el primero de cada vecino se llama como él. `tras`: el que hay que cobrar antes
export const ENCARGOS = {
  ...Object.fromEntries(Object.entries(VECINOS).map(([k, v]) => [k, Object.assign({ vecino: k }, v.encargo)])),
  ovejas: {
    vecino: 'rosario', tras: 'rosario', titulo: 'El rebaño perdido', suceso: 'oveja', total: 3, ecos: 120, icono: '🐑',
    pedir: 'Con los aullidos se me espantaron tres ovejas y no han vuelto. Llévate a Trufa: las conoce por el olor y ladra si hay peligro. Llámalas, que te siguen hasta el corral.',
    falta: 'Las ovejas 🐑 salen en la brújula. Acércate y llámalas. Si algo las asusta, vuelve a llamarlas.', hecho: '¡Las tres, y enteras! Toma, te lo has ganado. Y Trufa… me parece que ya ha elegido con quién quiere irse.',
    despues: 'El rebaño duerme tranquilo. Cuida de Trufa y, si algún día no puedes llevarla, déjala aquí conmigo.', hacer: 'Lleva las ovejas perdidas al corral del molino'
  }
};

// El encargo del que habla ahora un vecino: el primero sin cobrar que ya toque o, si no queda ninguno, el último
export function encargoDe(partida, vecino) {
  const suyos = Object.keys(ENCARGOS).filter(k => ENCARGOS[k].vecino === vecino), hecho = k => partida.encargos[k].estado === 'cobrado';
  return suyos.find(k => !hecho(k) && (!ENCARGOS[k].tras || hecho(ENCARGOS[k].tras))) || suyos.filter(hecho).pop();
}
const corto = v => VECINOS[v].nombre.split(',')[0].replace('El ', 'el ');

export function crearEncargos() { return Object.fromEntries(Object.keys(ENCARGOS).map(k => [k, { estado: 'disponible', n: 0, hechos: [] }])); }

// Datos de una partida guardada (o de una anterior a los encargos, sin ellos)
export function sanearEncargos(o) {
  const r = crearEncargos();
  for (const [k, e] of Object.entries(r)) {
    const g = o && o[k], def = ENCARGOS[k];
    if (!g || !['disponible', 'activo', 'cobrado'].includes(g.estado)) continue;
    e.estado = g.estado;
    e.hechos = Array.isArray(g.hechos) ? [...new Set(g.hechos.filter(i => Number.isInteger(i) && i >= 0 && i < def.total))] : [];
    e.n = def.suceso === 'saco' || def.suceso === 'oveja' ? e.hechos.length : Math.max(0, Math.min(def.total, Math.floor(Number(g.n) || 0)));
  }
  return r;
}

export function encargoListo(partida, k) { const e = partida.encargos[k]; return e.estado === 'activo' && e.n >= ENCARGOS[k].total; }

export function aceptarEncargo(partida, k) {
  const e = partida.encargos[k];
  if (!e || e.estado !== 'disponible' || (ENCARGOS[k].tras && partida.encargos[ENCARGOS[k].tras].estado !== 'cobrado')) return false;
  e.estado = 'activo';
  if (k === 'ovejas') partida.perro = 'contigo';
  if (k === 'ermitano' && partida.campeones.includes('brasa')) e.n = 1; // ya la habías vencido
  return true;
}

// Algo que ha pasado en el mundo ('lobo', 'dragon', o 'saco' y 'oveja' con su número). Devuelve el encargo que avanza, o null
export function avanzarEncargo(partida, suceso, i) {
  for (const [k, d] of Object.entries(ENCARGOS)) {
    const e = partida.encargos[k];
    if (d.suceso !== suceso || e.estado !== 'activo' || e.n >= d.total) continue;
    if (i != null) { if (e.hechos.includes(i)) return null; e.hechos.push(i); }
    e.n++;
    return { id: k, vecino: corto(d.vecino), titulo: d.titulo, n: e.n, total: d.total, listo: e.n >= d.total };
  }
  return null;
}

// Devuelve los ecos de la recompensa (0 si aún no toca)
export function cobrarEncargo(partida, k) {
  if (!encargoListo(partida, k)) return 0;
  partida.encargos[k].estado = 'cobrado';
  return ENCARGOS[k].ecos;
}

// Sacos por recoger mientras el encargo está activo: [{ i, x, z }]
export function sacosPendientes(partida) {
  const e = partida.encargos.curro;
  return e.estado !== 'activo' ? [] : SACOS.map(([x, z], i) => ({ i, x, z })).filter(s => !e.hechos.includes(s.i));
}

// Ovejas sin devolver mientras el encargo está activo: [{ i, x, z }] (donde se perdieron)
export function ovejasPendientes(partida) {
  const e = partida.encargos.ovejas;
  return e.estado !== 'activo' ? [] : OVEJAS.map(([x, z], i) => ({ i, x, z })).filter(o => !e.hechos.includes(o.i));
}

// Línea de los encargos en marcha para el HUD
export function textoEncargos(partida) {
  const l = [];
  for (const [k, d] of Object.entries(ENCARGOS)) {
    const e = partida.encargos[k];
    if (e.estado === 'activo') l.push(e.n >= d.total ? `${d.icono} Vuelve con ${corto(d.vecino)}` : `${d.icono} ${d.hacer}${d.total > 1 ? ` (${e.n}/${d.total})` : ''}`);
  }
  return l.join('\n');
}
