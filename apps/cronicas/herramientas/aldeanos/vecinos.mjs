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
    tono: { '': { de: [225, 320], a: 74, sat: 0.32, luz: 0.95, oro: 0.55 } } }
};
