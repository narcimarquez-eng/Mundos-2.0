// Cómo es cada vecino: cuerpo, cara, pelo y ropa (piezas de Armaduras-glb) para estudio.mjs, y colores para componer.mjs
const sinGuerra = { blenderHelmet: null, blenderShield: null, blenderCuisses: null, dosArmas: false };
export const VECINOS = {
  curro: { oficio: 'mercader', genero: 'hombre', talla: 'fornido', cuerpo: 'hombre', cara: 'noble', piel: '#d9a583', ojos: '#5a3a1e', corte: 'p_raya', pelo: ['#2a1a10', '#6a4a30', '#a88a68'],
    rasgos: { edad: 0.5, mejillas: 0.35, volumen: 0.4, afilada: -0.1, comisuras: 0.45, ceja_alta: 0.2 }, extra: { cejas: 'pobladas', barba: 'completa', barbaF: 0.75 },
    conjunto: '★ Archimago del Eclipse', fit: { ...sinGuerra, blenderWeapon: null, blenderBoots: { idx: 20, boots: 0 } }, equipo: { weapon: 0 },
    // violeta → vino; las botas, de cuero
    tono: { '': { de: [225, 320], a: 352, sat: 0.8, luz: 0.95 }, Bota_Asesino: { tinte: '#8a5a36', luz: 1.05 } } },
  rosario: { oficio: 'aldeana', genero: 'mujer', talla: 'natural', cuerpo: 'mujer', cara: 'dama', piel: '#dba688', ojos: '#5b4a24', corte: 'p_trenza', pelo: ['#47240f', '#8f5228', '#c98d50'],
    rasgos: { edad: 0.3, ojo_grande: 0.1, comisuras: 0.55, mejillas: 0.2 }, extra: { cejas: 'normales', labiosF: 0.2, linea: 0.1, pecas: 0.45 },
    conjunto: '★ Sombra Carmesí', fit: { ...sinGuerra, blenderShoulders: null, blenderGloves: null, blenderWeapon: null, blenderTassets: { idx: 17, tassets: 0 } }, equipo: { weapon: 0 },
    // jubón y botas de cuero, pañuelo ocre, falda azul y camisa de lino
    tono: { Falda_Mago: { de: [225, 320], a: 212, sat: 0.5, luz: 1.1 }, Jubon_Asesino: { de: [335, 25], a: 38, sat: 0.72, luz: 1.25, tinte: '#9a6a42', minimo: 0.15 }, Cinturon_Asesino: { tinte: '#7a4c2c' }, Bota_Asesino: { tinte: '#7a5234' }, forro: { lino: '#b59c74' } } },
  ermitano: { oficio: 'herbolario', genero: 'anciano', talla: 'esbelto', cuerpo: 'anciano', cara: 'veterano', piel: '#cf9f80', ojos: '#7f98a8', corte: 'p_larga', pelo: ['#857a6a', '#cfc2ab', '#f3e8d2'],
    rasgos: { edad: 1, cuadrada: 0, mejillas: -0.4, comisuras: 0.15, arco: 0.35, ceja_alta: -0.2 }, extra: { cejas: 'pobladas', barba: 'completa', barbaF: 1, marca: '' },
    conjunto: '★ Archimago del Eclipse', fit: { ...sinGuerra, blenderWeapon: null }, equipo: { weapon: 64 },
    // violeta → pardo verdoso y oro sin brillo: la túnica de Guardián, gastada
    tono: { '': { de: [225, 320], a: 74, sat: 0.32, luz: 0.95, oro: 0.55 } } },

  // --- Habitantes de la Ciudadela (js/ciudadanos.js): caminan (anda) y pesan menos
  guardia: { anda: true, pantalon: true, oficio: 'herrero', genero: 'hombre', talla: 'atletico', cuerpo: 'hombre', cara: 'galan', piel: '#d2a07e', ojos: '#4a3a2a', corte: 'p_corto', pelo: ['#20150c', '#4a3420', '#7a5a3a'],
    rasgos: { edad: 0.3 }, extra: { cejas: 'pobladas', barba: 'completa', barbaF: 0.4 },
    conjunto: '★ Guardián del Alba', fit: { ...sinGuerra, blenderCuisses: { idx: 15, cuisses: 0 }, blenderShoulders: null, blenderWeapon: null }, equipo: { weapon: 0 },
    tono: { '': { de: [190, 260], a: 356, sat: 0.75, luz: 0.8, oro: 0.6, acero: 0.62 }, pantalon: { lino: '#3a2a26' }, torso: { lino: '#5a2226' }, forro: { lino: '#5a2226' } } },
  herrero: { anda: true, pantalon: true, oficio: 'herrero', genero: 'hombre', talla: 'fornido', cuerpo: 'hombre', cara: 'barbaro', piel: '#c98f6a', ojos: '#3a2a1a', corte: 'p_corto', pelo: ['#1a100a', '#3a2416', '#6a4630'],
    rasgos: { edad: 0.4 }, extra: { cejas: 'pobladas', barba: 'completa', barbaF: 0.9, marca: '' },
    conjunto: '★ Sombra Carmesí', fit: { ...sinGuerra, blenderShoulders: null, blenderWeapon: null }, equipo: { weapon: 0 },
    tono: { '': { de: [335, 25], a: 24, sat: 0.4, luz: 0.9, tinte: '#7a5638' }, pantalon: { lino: '#4a4238' }, torso: { lino: '#3a2a1e' }, forro: { lino: '#8a8474' } } },
  panadera: { anda: true, oficio: 'aldeana', genero: 'mujer', talla: 'fornido', cuerpo: 'mujer', cara: 'dama', piel: '#e0b094', ojos: '#4a5a3a', corte: 'p_mono', pelo: ['#5a5048', '#968a7e', '#c8bcae'],
    rasgos: { edad: 0.75, mejillas: 0.5, volumen: 0.5, comisuras: 0.5 }, extra: { cejas: 'normales', labiosF: 0.1 },
    conjunto: '★ Archimago del Eclipse', fit: { ...sinGuerra, blenderShoulders: null, blenderGloves: null, blenderWeapon: null, blenderBoots: { idx: 20, boots: 0 } }, equipo: { weapon: 0 },
    tono: { '': { de: [225, 320], a: 34, sat: 0.6, luz: 1.5, oro: 0.6 }, Bota_Asesino: { tinte: '#6a4a30' }, torso: { lino: '#5a4630' }, forro: { lino: '#c4b494' } } },
  mercader: { anda: true, oficio: 'mercader', genero: 'hombre', talla: 'natural', cuerpo: 'hombre', cara: 'noble', piel: '#8a5a3c', ojos: '#2a1a10', corte: 'p_rizos', pelo: ['#0e0a08', '#241812', '#4a3428'],
    rasgos: { africa: 0.8, edad: 0.35, comisuras: 0.4 }, extra: { cejas: 'normales', barba: 'perilla', barbaF: 0.8 },
    conjunto: '★ Archimago del Eclipse', fit: { ...sinGuerra, blenderShoulders: null, blenderWeapon: null, blenderBoots: { idx: 20, boots: 0 } }, equipo: { weapon: 0 },
    tono: { '': { de: [225, 320], a: 178, sat: 0.7, luz: 1.05 }, Bota_Asesino: { tinte: '#6a4630' }, torso: { lino: '#1f4a4a' }, forro: { lino: '#1f4a4a' } } },
  mozo: { anda: true, pantalon: true, oficio: 'aldeano', genero: 'hombre', talla: 'esbelto', cuerpo: 'hombre', cara: 'joven', piel: '#dba888', ojos: '#4a6a7a', corte: 'p_revuelto', pelo: ['#5a3a1a', '#a8783e', '#dcb878'],
    rasgos: { comisuras: 0.4 }, extra: { cejas: 'normales', pecas: 0.5 },
    conjunto: '★ Sombra Carmesí', fit: { ...sinGuerra, blenderShoulders: null, blenderGloves: null, blenderTassets: null, blenderWeapon: null }, equipo: { weapon: 0 },
    tono: { Jubon_Asesino: { de: [335, 25], a: 110, sat: 0.4, luz: 1.1, tinte: '#a07a4a', minimo: 0.15 }, Cinturon_Asesino: { tinte: '#6a4428' }, Bota_Asesino: { tinte: '#7a5636' }, pantalon: { lino: '#5a5a44' }, torso: { lino: '#5a5a44' }, forro: { lino: '#bfb08c' } } },
  tejedora: { anda: true, pantalon: true, oficio: 'aldeana', genero: 'mujer', talla: 'natural', cuerpo: 'mujer', cara: 'hechicera', piel: '#b07a56', ojos: '#3a2412', corte: 'p_bob', pelo: ['#120c0a', '#2e1c14', '#5a3a28'],
    rasgos: { comisuras: 0.45 }, extra: { cejas: 'normales', labiosF: 0.25, sombraF: 0, linea: 0.1, marca: '', aros: '' },
    conjunto: '★ Sombra Carmesí', fit: { ...sinGuerra, blenderShoulders: null, blenderGloves: null, blenderWeapon: null, blenderTassets: { idx: 17, tassets: 0 } }, equipo: { weapon: 0 },
    tono: { Falda_Mago: { de: [225, 320], a: 14, sat: 0.55, luz: 1.3, oro: 0.7 }, Jubon_Asesino: { de: [335, 25], a: 188, sat: 0.4, luz: 1.2, tinte: '#7a6a5a', minimo: 0.15 }, Cinturon_Asesino: { tinte: '#6a4a34' }, Bota_Asesino: { tinte: '#5a4030' }, torso: { lino: '#4a4038' }, pantalon: { lino: '#2e2620' }, forro: { lino: '#b8a084' } } }
};
