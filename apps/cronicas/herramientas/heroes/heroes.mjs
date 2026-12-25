// Los héroes que salen del estudio de Armaduras-glb. persona: su cara y su pelo; conjunto: su armadura (nombres de las fotos
// de public/assets/aistudio/sencillo/fotos); clips: animación del estudio -> nombre en el juego (CLIPS de js/jugador.js).
// baston: en esos clips el brazo derecho se queda como posa en el estudio, con el báculo en vertical.
// La muerte no está en el estudio: componer.mjs la adapta del Caballero Rúnico.
const base = { idle: 'Idle', walk: 'Walk', run: 'run', jump: 'jump', dodge: 'dodge', hit: 'Hit', victory: 'victory', arcane_tempest: 'arcane_tempest' };
export const HEROES = {
  caballero_dragon: { persona: 'p_darian', conjunto: 'c_SR_pesada', clips: { ...base, sword_heavy_cleave: 'golpe1', normal_heavy: 'golpe2', overhead_cleave: 'golpe3', ultimate_beam: 'ElementalShot' } },
  arquera_alba: { persona: 'p_aelis', conjunto: 'c_A_ligera', clips: { ...base, archery: 'tiro' } },
  sombra_carmesi: { persona: 'p_zuri', conjunto: 'c_SR_ligera', clips: { ...base, normal_slash: 'golpe1', dagger_zigzag_blitz: 'golpe2', sword_double_cross: 'golpe3', ultimate_beam: 'ElementalShot' } },
  maga_vitral: { persona: 'p_lyra', conjunto: 'c_B_mago', baston: ['Idle', 'Walk', 'run'], clips: { ...base, normal_slash: 'golpe1', normal_heavy: 'golpe2', overhead_cleave: 'golpe3', ultimate_beam: 'ElementalShot' } },
  // Los orcos: todos salen de Gromak. piel y pelo: los suyos; de: partes de otro conjunto; sin: lo que se quita; arma: número
  // del arma en el estudio (21 a 30, hachas; 22, 26, 27 y 29 son de dos manos); ropa: [de, a, tono, luz]: los tonos
  // entre de y a (grados) pasan a tono, más oscuros
  gromak: { persona: 'p_gromak', conjunto: 'c_SR_pesada', sin: ['blenderWeapon'], arma: 29, clips: { idle: 'Idle', walk: 'Walk', run: 'run', hit: 'Hit', victory: 'ruge', greataxe_titan_arc: 'tajo', earthshaker_combo: 'sismo', overhead_cleave: 'salto' } },
  orco_saqueador: { persona: 'p_gromak', conjunto: 'c_D_ligera', piel: '#6b7a3e', de: { hombreras: 'c_D_pesada' }, sin: ['blenderBow', 'blenderQuiver', 'blenderHelmet'], arma: 23, clips: { idle: 'Idle', walk: 'Walk', hit: 'Hit', overhead_cleave: 'Attack' } },
  orco_flechero: { persona: 'p_gromak', conjunto: 'c_D_ligera', piel: '#7d8650', clips: { idle: 'Idle', walk: 'Walk', hit: 'Hit', archery: 'Attack' } },
  orco_brujo: { persona: 'p_gromak', conjunto: 'c_D_mago', piel: '#5f7350', ropa: [70, 175, 285, 0.8], baston: ['Idle', 'Walk'], clips: { idle: 'Idle', walk: 'Walk', hit: 'Hit', ultimate_beam: 'ElementalShot' } },
  // El jefe de la Cripta: un Guardián muerto, con la piel gris azulada y el dorado de la armadura apagado en plata
  velador: { persona: 'p_riven', conjunto: 'c_C_pesada', piel: '#8ea3b4', ropa: [15, 62, 205, 0.8], clips: { idle: 'Idle', walk: 'Walk', run: 'run', hit: 'Hit', victory: 'ruge', sword_heavy_cleave: 'tajo', earthshaker_combo: 'sismo', overhead_cleave: 'salto', normal_heavy: 'barrido', ultimate_beam: 'soplo' } }
};

// Conjuntos por grado (js/armaduras.js): cada uno con la cara del héroe del estudio que lleva esa arma. El arma decide los golpes.
const ARMA = {
  espada: { persona: 'p_darian', clips: { ...base, normal_slash: 'golpe1', normal_heavy: 'golpe2', overhead_cleave: 'golpe3', ultimate_beam: 'ElementalShot' } },
  mandoble: { persona: 'p_darian', clips: HEROES.caballero_dragon.clips },
  arco: { persona: 'p_aelis', clips: HEROES.arquera_alba.clips },
  hojas: { persona: 'p_zuri', clips: HEROES.sombra_carmesi.clips },
  baston: { persona: 'p_lyra', baston: HEROES.maga_vitral.baston, clips: HEROES.maga_vitral.clips }
};
for (const [clave, foto, arma] of [
  ['centinela', 'c_D_pesada', 'espada'], ['legionario', 'c_C_pesada_2', 'espada'], ['leon', 'c_B_pesada', 'espada'], ['fenix', 'c_A_pesada_2', 'mandoble'], ['abisal', 'c_SR_pesada_2', 'mandoble'],
  ['lobo', 'c_D_ligera', 'arco'], ['vibora', 'c_C_ligera_2', 'arco'], ['halcon', 'c_B_ligera', 'arco'],
  ['corsario', 'c_D_ligera_2', 'hojas'], ['escorpion', 'c_C_ligera', 'hojas'], ['kitsune', 'c_B_ligera_2', 'hojas'], ['jade', 'c_A_ligera_2', 'hojas'], ['vacio', 'c_SR_ligera_2', 'hojas'],
  ['herbolario', 'c_D_mago', 'baston'], ['escriba', 'c_C_mago', 'baston'], ['cerezo', 'c_B_mago_2', 'baston'], ['escarcha', 'c_A_mago', 'baston'], ['eclipse', 'c_SR_mago', 'baston'], ['serafin', 'c_SR_mago_2', 'baston']
]) HEROES['conjunto_' + clave] = { conjunto: foto, ...ARMA[arma] };
// El conjunto SR de arco: la armadura del Vacío con el arco y el carcaj de la Arquera
HEROES.conjunto_estelar = { conjunto: 'c_SR_ligera_2', de: { arco: 'c_A_ligera' }, ...ARMA.arco };

// Habilidades de cada arma (js/habilidades.js), con los nombres de sus animaciones en el estudio: h1, h2 y h3 (habilidades.mjs)
export const HABILIDADES = {
  espada: ['sword_crescent_draw', 'sword_blitz_rush', 'sword_sky_breaker'],
  mandoble: ['greataxe_titan_arc', 'sword_crescent_draw', 'colossus_cleave'],
  arco: ['bow_frost_shot', 'bow_barrage', 'bow_prism_rain'],
  hojas: ['dagger_shadow_dash', 'dagger_zigzag_blitz', 'phantom_flurry'],
  baston: ['ultimate_beam', 'meteor_barrage', 'ultimate_nova']
};
// Lo que el estudio ya no saca con los conjuntos (cada uno trae solo lo suyo): se toma del héroe que lleva esa arma
const lanza = { ultimate_beam: 'ElementalShot' }, tempestad = { arcane_tempest: 'arcane_tempest' };
export const COMUNES = {
  espada: { overhead_cleave: 'golpe3', ...lanza, ...tempestad }, mandoble: { sword_heavy_cleave: 'golpe1', overhead_cleave: 'golpe3', ...lanza, ...tempestad },
  arco: tempestad, hojas: { sword_double_cross: 'golpe3', ...lanza, ...tempestad }, baston: { overhead_cleave: 'golpe3' }
};

// Lo que llevan al empezar, antes de tener gremio: ropa de aldea y un arma vieja (viste: oficio del estudio y lo que cambia)
Object.assign(HEROES, {
  darian: { ...ARMA.espada, arma: 12, viste: { id: 'campesino', torso: 'peasant_tunic', lower: 'work_breeches', belt: 'rope_pouch', boots: 'cuff_boot', head: 'none', sleeves: 'rolled', shirtColor: '#8f8478', leatherColor: '#5c4636', pantsColor: '#4e463e', accentColor: '#6d3a30' } },
  aelis: { ...ARMA.arco, arma: 75, viste: { id: 'cazador', shirtColor: '#a8a68e', leatherColor: '#7a6248', pantsColor: '#6a5c48', accentColor: '#5c6b4a' } },
  zuri: { ...ARMA.hojas, arma: 45, par: true, viste: { id: 'tabernero', torso: 'tavern_vest', lower: 'wool_trousers', sleeves: 'leather_bracers', belt: 'waterskin_knife', boots: 'turnshoe', head: 'cloth_cowl', shirtColor: '#6b6460', leatherColor: '#4a3a34', pantsColor: '#3f3a3c', accentColor: '#574a58' } },
  lyra: { ...ARMA.baston, arma: 64, viste: { id: 'aldeana', head: 'none', shirtColor: '#c9c2b4', leatherColor: '#5a5f74', pantsColor: '#5b5a6c', accentColor: '#80708c' } }
});
