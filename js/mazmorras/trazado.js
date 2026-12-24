// Dónde está cada dibujo en el lienzo de las vidrieras y las líneas de su piedra (datos puros: los usan piezas.js y vidrieras.js)
// El lienzo mide 2 × 1: a la izquierda tres ventanas (figuras, medallones y grisalla) y a la derecha el rosetón
export const VENTANAS = 3, ANCHO_V = 340 / 2048, ALTO_V = 1020 / 1024;
export const trozoVentana = v => ({ u0: ((v % VENTANAS) * 341.33 + 0.67) / 2048, u1: ((v % VENTANAS) * 341.33 + 340.67) / 2048, v0: 2 / 1024, v1: 1022 / 1024 });
export const TROZO_ROSETON = { u0: 0.5, u1: 1, v0: 0, v1: 1 };
// Trazado de piedra en medidas de la ventana (semiancho = 1): dos lancetas y un óculo encima
export const TRAZADO = { lanceta: 0.459, centro: 0.5, arranque: 620 / 170, flecha: 150 / 170, oculo: 850 / 170, radio: 84 / 170 };
