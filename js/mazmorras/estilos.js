// Aspecto de las mazmorras. `fotos`: carpetas de assets/texturas/pbr; cada superficie: [carpeta, metros por foto, tinte, gris 0–1]
export const ESTILOS = {
  cripta: {
    nombre: 'Cripta',
    superficies: {
      sala: { suelo: ['grey_stone_path', 3, [0.95, 0.93, 0.9], 0.2], pared: ['sandstone_blocks_05', 3.4, [0.6, 0.58, 0.56], 0.55], techo: ['sandstone_blocks_05', 3.4, [0.46, 0.44, 0.43], 0.6] },
      pasillo: { suelo: ['cobblestone_05', 2.6, [0.8, 0.8, 0.8], 0.35], pared: ['stone_wall', 3, [0.52, 0.51, 0.5], 0.5], techo: ['stone_wall', 3, [0.44, 0.43, 0.43], 0.6] }
    },
    piedra: ['rock_face', 2.2, [1.75, 1.68, 1.6], 0.85],
    ambiente: [0.062, 0.076, 0.102],
    colores: { fuego: [1, 0.55, 0.24], magia: [0.3, 0.62, 1], portal: [0.42, 0.78, 1], abismo: [0.16, 0.95, 0.5] },
    tela: [0.2, 0.012, 0.022],
    niebla: [0.012, 0.015, 0.022], densidad: 0.024
  }
};
