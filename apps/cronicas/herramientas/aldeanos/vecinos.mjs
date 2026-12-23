// Cómo es cada vecino: cuerpo, cara, pelo y ropa (oficio de Armaduras-glb, con las prendas y colores que se cambien) para
// estudio.mjs, y retoques de color para componer.mjs
const sinArmas = { blenderWeapon: null, blenderShield: null, dosArmas: false };
export const VECINOS = {
  curro: { oficio: 'mercader', genero: 'hombre', talla: 'fornido', cuerpo: 'hombre', cara: 'noble', piel: '#d9a583', ojos: '#5a3a1e', corte: 'p_corto', pelo: ['#2a1a10', '#6a4a30', '#a88a68'],
    rasgos: { edad: 0.5, mejillas: 0.35, volumen: 0.4, afilada: -0.1, comisuras: 0.45, ceja_alta: 0.2 }, extra: { cejas: 'pobladas', barba: 'completa', barbaF: 0.75 },
    ropa: { id: 'mercader' }, tono: {} },
  rosario: { oficio: 'aldeana', genero: 'mujer', talla: 'natural', cuerpo: 'mujer', cara: 'dama', piel: '#dba688', ojos: '#5b4a24', corte: 'p_trenza', pelo: ['#47240f', '#8f5228', '#c98d50'],
    rasgos: { edad: 0.3, ojo_grande: 0.1, comisuras: 0.55, mejillas: 0.2 }, extra: { cejas: 'normales', labiosF: 0.2, linea: 0.1, pecas: 0.45 },
    ropa: { id: 'aldeana' }, tono: {} },
  ermitano: { oficio: 'herbolario', genero: 'anciano', talla: 'esbelto', cuerpo: 'anciano', cara: 'veterano', piel: '#cf9f80', ojos: '#7f98a8', corte: 'p_larga', pelo: ['#857a6a', '#cfc2ab', '#f3e8d2'],
    rasgos: { edad: 1, cuadrada: 0, mejillas: -0.4, comisuras: 0.15, arco: 0.35, ceja_alta: -0.2 }, extra: { cejas: 'pobladas', barba: 'completa', barbaF: 1, marca: '' },
    ropa: { id: 'herbolario' }, equipo: { weapon: 64 }, tono: {} },

  // --- Habitantes de la Ciudadela (js/ciudadanos.js): caminan (anda) y pesan menos
  guardia: { anda: true, oficio: 'herrero', genero: 'hombre', talla: 'atletico', cuerpo: 'hombre', cara: 'galan', piel: '#d2a07e', ojos: '#4a3a2a', corte: 'p_corto', pelo: ['#20150c', '#4a3420', '#7a5a3a'],
    rasgos: { edad: 0.3 }, extra: { cejas: 'pobladas', barba: 'completa', barbaF: 0.4 },
    conjunto: '★ Centinela de Ceniza', fit: sinArmas, equipo: { weapon: 0 }, tono: {} },
  herrero: { anda: true, oficio: 'herrero', genero: 'hombre', talla: 'fornido', cuerpo: 'hombre', cara: 'barbaro', piel: '#c98f6a', ojos: '#3a2a1a', corte: 'p_corto', pelo: ['#1a100a', '#3a2416', '#6a4630'],
    rasgos: { edad: 0.4 }, extra: { cejas: 'pobladas', barba: 'completa', barbaF: 0.9, marca: '' },
    ropa: { id: 'herrero' }, tono: {} },
  panadera: { anda: true, oficio: 'aldeana', genero: 'mujer', talla: 'fornido', cuerpo: 'mujer', cara: 'dama', piel: '#e0b094', ojos: '#4a5a3a', corte: 'p_mono', pelo: ['#5a5048', '#968a7e', '#c8bcae'],
    rasgos: { edad: 0.75, mejillas: 0.5, volumen: 0.5, comisuras: 0.5 }, extra: { cejas: 'normales', labiosF: 0.1 },
    ropa: { id: 'tabernero', lower: 'peasant_skirt', pantsColor: '#8a6a4a', leatherColor: '#8a5a34' }, tono: {} },
  mercader: { anda: true, oficio: 'mercader', genero: 'hombre', talla: 'natural', cuerpo: 'hombre', cara: 'noble', piel: '#8a5a3c', ojos: '#2a1a10', corte: 'p_rizos', pelo: ['#0e0a08', '#241812', '#4a3428'],
    rasgos: { africa: 0.8, edad: 0.35, comisuras: 0.4 }, extra: { cejas: 'normales', barba: 'perilla', barbaF: 0.8 },
    ropa: { id: 'mercader', head: 'none', accentColor: '#2f6f6a', pantsColor: '#6a5a3a' }, tono: {} },
  mozo: { anda: true, oficio: 'aldeano', genero: 'hombre', talla: 'esbelto', cuerpo: 'hombre', cara: 'joven', piel: '#dba888', ojos: '#4a6a7a', corte: 'p_revuelto', pelo: ['#5a3a1a', '#a8783e', '#dcb878'],
    rasgos: { comisuras: 0.4 }, extra: { cejas: 'normales', pecas: 0.5 },
    ropa: { id: 'campesino', head: 'none' }, tono: {} },
  carretero: { anda: true, oficio: 'aldeano', genero: 'hombre', talla: 'fornido', cuerpo: 'hombre', cara: 'barbaro', piel: '#cf9a76', ojos: '#4a5a3a', corte: 'p_corto', pelo: ['#4a200c', '#9a4a1e', '#d08048'],
    rasgos: { edad: 0.45, comisuras: 0.3 }, extra: { cejas: 'pobladas', barba: 'completa', barbaF: 1, marca: '' },
    ropa: { id: 'lenador' }, tono: {} },
  tejedora: { anda: true, oficio: 'aldeana', genero: 'mujer', talla: 'natural', cuerpo: 'mujer', cara: 'hechicera', piel: '#b07a56', ojos: '#3a2412', corte: 'p_bob', pelo: ['#120c0a', '#2e1c14', '#5a3a28'],
    rasgos: { comisuras: 0.45 }, extra: { cejas: 'normales', labiosF: 0.25, sombraF: 0, linea: 0.1, marca: '', aros: '' },
    ropa: { id: 'aldeana', head: 'none', pantsColor: '#7a3f4a', leatherColor: '#3f6a62', accentColor: '#3f6a62' }, tono: {} },
  hortelana: { anda: true, oficio: 'aldeana', genero: 'mujer', talla: 'natural', cuerpo: 'mujer', cara: 'dama', piel: '#c98e68', ojos: '#5a4a2a', corte: 'p_trenza', pelo: ['#3a3430', '#8a8078', '#c0b6aa'],
    rasgos: { edad: 0.7, comisuras: 0.4, mejillas: 0.2 }, extra: { cejas: 'normales', pecas: 0.3 },
    ropa: { id: 'aldeana', head: 'straw_hat', belt: 'rope_pouch', pantsColor: '#5f6a44', leatherColor: '#a07a3c', accentColor: '#a07a3c' }, tono: {} }
};
