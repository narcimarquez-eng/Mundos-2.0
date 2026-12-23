// Los héroes que salen del estudio de Armaduras-glb. persona: su cara y su pelo; conjunto: su armadura (nombres de las fotos
// de public/assets/aistudio/sencillo/fotos); clips: animación del estudio -> nombre en el juego (CLIPS de js/jugador.js).
// baston: en esos clips el brazo derecho se queda como posa en el estudio, con el báculo en vertical.
// La muerte no está en el estudio: componer.mjs la adapta del Caballero Rúnico.
const base = { idle: 'Idle', walk: 'Walk', run: 'run', jump: 'jump', dodge: 'dodge', hit: 'Hit', victory: 'victory', arcane_tempest: 'arcane_tempest' };
export const HEROES = {
  caballero_dragon: { persona: 'p_darian', conjunto: 'c_SR_pesada', clips: { ...base, sword_heavy_cleave: 'golpe1', normal_heavy: 'golpe2', overhead_cleave: 'golpe3', ultimate_beam: 'ElementalShot' } },
  arquera_alba: { persona: 'p_aelis', conjunto: 'c_A_ligera', clips: { ...base, archery: 'tiro' } },
  sombra_carmesi: { persona: 'p_zuri', conjunto: 'c_SR_ligera', clips: { ...base, normal_slash: 'golpe1', dagger_zigzag_blitz: 'golpe2', sword_double_cross: 'golpe3', ultimate_beam: 'ElementalShot' } },
  maga_vitral: { persona: 'p_lyra', conjunto: 'c_B_mago', baston: ['Idle', 'Walk', 'run'], clips: { ...base, normal_slash: 'golpe1', normal_heavy: 'golpe2', overhead_cleave: 'golpe3', ultimate_beam: 'ElementalShot' } }
};
