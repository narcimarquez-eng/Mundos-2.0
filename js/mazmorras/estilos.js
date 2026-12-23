// Aspecto de las mazmorras. Una superficie es [carpeta de assets/texturas/pbr, metros por foto, tinte, gris 0–1].
//
// Cómo se elige: `estilo` pone el conjunto y, encima, cada superficie puede cambiarse por un material del catálogo:
//   { estilo: 'mina', paredSala: 'ladrillo', sueloSala: 'marmol', techoSala, paredPasillo, sueloPasillo, techoPasillo, fuego: 'azul' }
// Un estilo nuevo es una entrada en ESTILOS; un material nuevo, una en MATERIALES (con su foto ya en assets/).

// `tinte` deja todas las fotos con un brillo parecido: la luz de las antorchas está ajustada para piedra oscura
export const MATERIALES = {
  sillares: { nombre: 'Sillares de arenisca', foto: ['sandstone_blocks_05', 3.4, [0.6, 0.58, 0.56], 0.55] },
  mamposteria: { nombre: 'Mampostería', foto: ['stone_wall', 3, [0.52, 0.51, 0.5], 0.5] },
  piedra_rustica: { nombre: 'Piedra rústica', foto: ['rustic_stone_wall_02', 3, [0.78, 0.78, 0.8], 0.3] },
  bloques: { nombre: 'Bloques medievales', foto: ['medieval_blocks_05', 3.4, [0.55, 0.57, 0.6], 0.4] },
  muro_viejo: { nombre: 'Muro antiguo', foto: ['rock_wall_04', 3, [1.25, 1.28, 1.35], 0.35] },
  ladrillo: { nombre: 'Ladrillo rojo', foto: ['castle_brick_02_red', 2.6, [0.85, 0.85, 0.85], 0.2] },
  ladrillo_oscuro: { nombre: 'Ladrillo oscuro', foto: ['dark_brick_wall', 2.2, [1.5, 1.5, 1.55], 0.25] },
  marmol: { nombre: 'Mármol', foto: ['marble_01', 4, [0.62, 0.66, 0.76], 0.45] },
  ajedrez: { nombre: 'Losas ajedrezadas', foto: ['floor_tiles_06', 4, [1.05, 1.1, 1.15], 0.2] },
  losas: { nombre: 'Losas de piedra', foto: ['grey_stone_path', 3, [0.95, 0.93, 0.9], 0.2] },
  baldosa_roja: { nombre: 'Baldosa roja', foto: ['terracotta_tiles_02', 2.6, [2.4, 2.6, 2.6], 0.1] },
  adoquin: { nombre: 'Adoquín', foto: ['cobblestone_05', 2.6, [0.8, 0.8, 0.8], 0.35] },
  adoquin_musgo: { nombre: 'Adoquín con musgo', foto: ['mossy_cobblestone', 2.6, [0.85, 0.85, 0.85], 0.1] },
  tierra: { nombre: 'Tierra seca', foto: ['dry_ground_01', 3, [0.7, 0.64, 0.6], 0.15] },
  grava: { nombre: 'Grava', foto: ['gravel_ground_01', 3, [0.6, 0.57, 0.55], 0.3] },
  roca: { nombre: 'Roca viva', foto: ['rock_08', 4.5, [0.62, 0.6, 0.6], 0.35] },
  roca_musgo: { nombre: 'Roca con musgo', foto: ['mossy_rock', 4, [1, 1, 1], 0.1] },
  volcanica: { nombre: 'Roca volcánica', foto: ['volcanic_rock', 3.6, [8.5, 8.2, 8], 0.3] },
  hielo: { nombre: 'Hielo', foto: ['frozen_water', 5, [0.95, 0.9, 0.95], 0.1] },
  tablones: { nombre: 'Tablones viejos', foto: ['weathered_brown_planks', 2.6, [1.4, 1.35, 1.3], 0.1] }
};
const M = (id, k = 1, mas) => { const [f, m, t, g] = MATERIALES[id].foto; return [f, (mas && mas.metros) || m, t.map(v => v * k), mas && mas.gris != null ? mas.gris : g]; };

// Color de las antorchas y braseros
export const FUEGOS = {
  natural: { nombre: 'Natural', color: [1, 0.55, 0.24] }, dorado: { nombre: 'Dorado', color: [1, 0.68, 0.36] }, rojo: { nombre: 'Rojo', color: [1.5, 0.52, 0.22] },
  azul: { nombre: 'Azul', color: [0.48, 0.84, 1.3] }, verde: { nombre: 'Verde', color: [0.34, 0.95, 0.42] }, violeta: { nombre: 'Violeta', color: [0.98, 0.6, 1.35] }
};

const COLORES = { fuego: FUEGOS.natural.color, magia: [0.3, 0.62, 1], portal: [0.42, 0.78, 1], abismo: [0.16, 0.95, 0.5], cristal: [0.5, 0.68, 1] };
export const ESTILOS = {
  cripta: {
    nombre: 'Cripta',
    superficies: { sala: { suelo: M('losas'), pared: M('sillares'), techo: M('sillares', 0.77) }, pasillo: { suelo: M('adoquin'), pared: M('mamposteria'), techo: M('mamposteria', 0.85) } },
    piedra: ['rock_face', 2.2, [1.75, 1.68, 1.6], 0.85],
    ambiente: [0.062, 0.076, 0.102], colores: COLORES, tela: [0.2, 0.012, 0.022],
    niebla: [0.012, 0.015, 0.022], densidad: 0.024
  },
  mina: {
    nombre: 'Mina',
    superficies: { sala: { suelo: M('tierra'), pared: M('roca'), techo: M('roca', 0.7) }, pasillo: { suelo: M('grava'), pared: M('roca', 0.9), techo: M('roca', 0.65) } },
    piedra: ['rock_08', 2.4, [0.62, 0.58, 0.54], 0.3],
    ambiente: [0.105, 0.09, 0.078], colores: { ...COLORES, fuego: FUEGOS.dorado.color }, tela: [0.16, 0.09, 0.02],
    niebla: [0.018, 0.014, 0.01], densidad: 0.026
  },
  templo: {
    nombre: 'Templo de mármol',
    superficies: { sala: { suelo: M('ajedrez'), pared: M('marmol'), techo: M('marmol', 0.75) }, pasillo: { suelo: M('marmol', 0.8), pared: M('sillares', 1.05), techo: M('sillares', 0.85) } },
    piedra: ['marble_01', 3, [0.7, 0.72, 0.78], 0.5],
    ambiente: [0.08, 0.09, 0.115], colores: { ...COLORES, fuego: FUEGOS.dorado.color }, tela: [0.02, 0.045, 0.2],
    niebla: [0.018, 0.022, 0.032], densidad: 0.019
  },
  prision: {
    nombre: 'Prisión de ladrillo',
    superficies: { sala: { suelo: M('adoquin'), pared: M('ladrillo_oscuro'), techo: M('ladrillo_oscuro', 0.8) }, pasillo: { suelo: M('adoquin', 0.9), pared: M('ladrillo'), techo: M('ladrillo', 0.75) } },
    piedra: ['rock_wall_04', 2.4, [1.2, 1.2, 1.22], 0.5],
    ambiente: [0.055, 0.066, 0.078], colores: COLORES, tela: [0.07, 0.07, 0.075],
    niebla: [0.01, 0.013, 0.016], densidad: 0.028
  },
  volcanica: {
    nombre: 'Fortaleza volcánica',
    superficies: { sala: { suelo: M('volcanica', 1.1), pared: M('volcanica'), techo: M('volcanica', 0.8) }, pasillo: { suelo: M('volcanica', 0.9), pared: M('muro_viejo', 0.75, { gris: 0.8 }), techo: M('muro_viejo', 0.6, { gris: 0.8 }) } },
    piedra: ['rock_wall_04', 2.4, [0.82, 0.76, 0.76], 0.85],
    ambiente: [0.15, 0.092, 0.08], colores: { ...COLORES, fuego: FUEGOS.rojo.color, magia: [1, 0.24, 0.08], abismo: [1, 0.3, 0.05], cristal: [1, 0.42, 0.22] }, tela: [0.24, 0.05, 0.008],
    niebla: [0.026, 0.012, 0.009], densidad: 0.026
  },
  ruina_verde: {
    nombre: 'Ruina con musgo',
    superficies: { sala: { suelo: M('adoquin_musgo'), pared: M('piedra_rustica'), techo: M('roca_musgo', 0.7) }, pasillo: { suelo: M('adoquin_musgo', 0.9), pared: M('roca_musgo'), techo: M('roca_musgo', 0.65) } },
    piedra: ['mossy_rock', 2.4, [1, 1, 0.95], 0.25],
    ambiente: [0.062, 0.088, 0.078], colores: { ...COLORES, magia: [0.35, 1, 0.6], cristal: [0.5, 1, 0.72] }, tela: [0.03, 0.12, 0.045],
    niebla: [0.013, 0.021, 0.018], densidad: 0.024
  }
};

export const SUPERFICIES = ['sueloSala', 'paredSala', 'techoSala', 'sueloPasillo', 'paredPasillo', 'techoPasillo'];
// El estilo de un plano (o de unas opciones) con sus cambios encima. Lo que no exista se ignora
export function estiloDe(o) {
  const base = ESTILOS[o.estilo] || ESTILOS.cripta, a = o.aspecto || o; let e = base;
  const suelta = () => { if (e === base) e = { ...base, superficies: { sala: { ...base.superficies.sala }, pasillo: { ...base.superficies.pasillo } } }; return e; };
  for (const k of SUPERFICIES) if (MATERIALES[a[k]]) { const [, parte, clase] = /^(suelo|pared|techo)(Sala|Pasillo)$/.exec(k); suelta().superficies[clase.toLowerCase()][parte] = M(a[k], parte === 'techo' ? 0.78 : 1); }
  if (FUEGOS[a.fuego]) suelta().colores = { ...base.colores, fuego: FUEGOS[a.fuego].color };
  return e;
}
