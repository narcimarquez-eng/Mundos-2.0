// Los cotos del reino: cinco sitios de caza, uno por grado, en las tierras nuevas de alrededor. Los monstruos vuelven, y dejan con qué
// fabricar armas (oficio.js). Solo datos y cuentas (sin Three.js), probados en test/oficio.test.js; en el juego: cotos-escena.js.
//   grado: de las piezas y recetas que se sacan. x, z, r: el sitio. puesto: su hoguera. carga: modelos que se traen al acercarse
//   grupos: [x, z, [enemigos]] un campamento. Cada enemigo: 'tipo' o 'tipo:modelo' (enemigos.js)
//   vida, dano: lo que se multiplica a quienes salen aquí. jefe: su cabecilla. donde: el camino, dicho por Yago
export const COTOS = {
  barbechos: { nombre: 'Los Barbechos', sub: 'Nadie siembra donde andan los muertos', grado: 'D', x: 40, z: 336, r: 62, puesto: 'puesto_barbechos', vida: 0.9, dano: 0.85, donde: 'Al sur, por el camino de aquí al lado. No tiene pérdida: huele a tierra vieja.',
    grupos: [[22, 334, ['centinela', 'centinela', 'arquero']], [72, 326, ['jabali', 'jabali']], [44, 352, ['centinela', 'centinela', 'centinela']], [-14, 322, ['centinela', 'arquero']], [86, 354, ['jabali', 'centinela', 'arquero']]],
    jefe: { tipo: 'centinela', x: 46, z: 340, nombre: 'Osorio, el Aparcero', vida: 260, dano: 19, escala: 1.4, color: '#d8c890' } },
  encinar: { nombre: 'El Encinar de los Colmillos', sub: 'Aquí el rebaño eres tú', grado: 'C', x: -326, z: 196, r: 66, puesto: 'puesto_encinar', vida: 1.35, dano: 1.25, donde: 'Al oeste, pasada la Linde. Si oyes que deja de oírse nada, has llegado.',
    grupos: [[-316, 206, ['lobo', 'lobo', 'lobo']], [-330, 180, ['jabali', 'jabali']], [-338, 230, ['oso']], [-300, 160, ['lobo', 'lobo', 'lobo']], [-358, 190, ['jabali', 'lobo', 'lobo']]],
    jefe: { tipo: 'oso', x: -334, z: 206, nombre: 'Abuela Zarza', vida: 620, dano: 27, escala: 1.35, color: '#c8a070' } },
  cantera: { nombre: 'La Cantera Rota', sub: 'La piedra ya no es de quien la pica', grado: 'B', x: 322, z: 112, r: 60, puesto: 'puesto_cantera', vida: 2, dano: 1.5, donde: 'Al este, siguiendo la grava. Los orcos la tomaron en otoño, y lo que sacan no es piedra.',
    grupos: [[322, 112, ['centinela:orco', 'centinela:orco', 'arquero:orcoArquero']], [342, 100, ['centinela:orco', 'acolito']], [340, 138, ['centinela:orco', 'centinela:orco', 'arquero:orcoArquero']], [312, 88, ['bestia', 'centinela:orco']], [326, 160, ['bestia', 'bestia']]],
    jefe: { tipo: 'centinela', modelo: 'orco', x: 330, z: 116, nombre: 'Drogga, la Capataz', vida: 900, dano: 32, escala: 1.5, color: '#ff8a4a' } },
  tumulos: { nombre: 'Los Túmulos', sub: 'Pisa despacio: hay quien duerme mal', grado: 'A', x: -326, z: -222, r: 64, puesto: 'puesto_tumulos', carga: ['sorrel', 'aldric', 'morgath'], vida: 1.9, dano: 1.35, donde: 'Al noroeste, por la senda del santuario. Los enterraron con lo puesto, y lo puesto era bueno.',
    grupos: [[-322, -206, ['sorrel', 'sorrel', 'sorrel']], [-326, -236, ['aldric', 'morgath']], [-300, -214, ['aldric', 'sorrel']], [-350, -222, ['morgath', 'sorrel', 'sorrel']], [-318, -278, ['aldric', 'aldric']]],
    jefe: { tipo: 'aldric', x: -326, z: -214, nombre: 'El Rey de Debajo', vida: 1700, dano: 40, escala: 1.4, color: '#a8d8c0' } },
  herida: { nombre: 'La Herida', sub: 'Aquí el cielo también se rompió', grado: 'SR', x: 322, z: -292, r: 66, puesto: 'puesto_herida', carga: ['hollow', 'nivareth', 'umgorr'], vida: 2.7, dano: 1.75, donde: 'Al nordeste, donde acaba la senda. Cayó un trozo de cielo. Lo que salió del agujero sigue allí.',
    grupos: [[318, -276, ['hollow', 'hollow']], [336, -288, ['nivareth', 'umgorr']], [306, -304, ['hollow', 'nivareth']], [326, -318, ['umgorr', 'hollow', 'nivareth']], [352, -300, ['umgorr', 'umgorr']]],
    jefe: { tipo: 'umgorr', x: 322, z: -294, nombre: 'Lo que Cayó', vida: 2900, dano: 52, escala: 1.6, color: '#d49aff' } }
};
export const VUELVE = { t: 40, lejos: 22 };   // s desde que cae el último de un campamento, y a cuántos metros hay que estar para que vuelva
export const ENTRA = 60, TRAE = 150;          // m desde el borde a los que se puebla un coto, y a los que se piden sus modelos
export const cotoEn = (x, z, margen = 0) => Object.keys(COTOS).find(k => Math.hypot(COTOS[k].x - x, COTOS[k].z - z) < COTOS[k].r + margen) || null;
export const cotoDeGrado = g => Object.keys(COTOS).find(k => COTOS[k].grado === g);
export const partes = s => { const [tipo, modelo] = s.split(':'); return { tipo, modelo: modelo || null }; };
// Zonas (mundo.js) y rótulos del mapa
export const ZONAS_COTO = Object.entries(COTOS).map(([id, c]) => ({ id, nombre: c.nombre, sub: c.sub, x: c.x, z: c.z, r: c.r }));

export const YAGO = { id: 'yago', nombre: 'Yago, forjador', modelo: 'herrero', comercio: 'forjador', trasnocha: true, desde: 0, alto: 1.05, pelo: [0.55, 0.5, 0.46], casa: { x: 31, z: 246 },
  sitios: [{ x: 24.6, z: 246, mira: [18, 246], oficio: 'yunque' }, { x: 21, z: 241, mira: [6, 236] }], frases: [
  ['Trabajo fuera de la muralla porque dentro se quejan del ruido.', 'Tráeme piezas, monedas y una receta, y te hago un arma. Lo demás son ganas de hablar.', 'Lo que ronda los cotos vuelve siempre. Mejor para el negocio.'],
  ['Ahora pasa gente por el camino. Poca, pero pasa.', 'Una receta la lleva siempre quien manda. Limpia un coto y saldrá a protestar.', 'Cuatro piezas malas hacen una buena. Eso no lo enseñan en los gremios.'],
  ['Bruno graba runas. Yo hago lo que hay debajo.', 'Si encadenas uno tras otro, se ponen nerviosos y se les cae la bolsa.'],
  ['Un arma templada tres veces no se la dejes a nadie.', 'Para lo de la cumbre no vayas con cualquier cosa.'],
  ['¿Cerrada la grieta? Pues aquí siguen viniendo. No me quejo.', 'Mi mejor arma la llevas tú. O la llevarás.']] };
