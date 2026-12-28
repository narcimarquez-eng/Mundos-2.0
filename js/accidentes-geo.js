// Índice re-exportador de los módulos 3D de accidentes geográficos y estructuras (js/geo/*).
// Mantiene compatibilidad total con todos los imports existentes de ./accidentes-geo.js.
export { crearCascadaReal, pieCascada } from './geo/agua.js';
export { crearCuevaReal } from './geo/cuevas.js';
export { perfilArcoRoca, crearArcoRocaReal, crearPuertaMonumentalReal } from './geo/arcos-puertas.js';
export { flechaEfectivaPuente, perfilPuenteColgante, crearPuenteColganteReal } from './geo/puentes.js';
export { crearAntorchaReal, crearHogueraReal, crearCristalMagicoReal, crearFumarolaLavaReal } from './geo/fuego.js';
export { crearRuinaReal, crearMonolitoReal, crearMolinoReal } from './geo/ruinas-monumentos.js';
export { crearFaroMar, crearBarca } from './geo/puerto.js';
export { crearVidriera } from './geo/vidriera.js';
export { crearFaunaReal, crearPortalMagicoReal, crearCofreTesoroReal } from './geo/interactivos-fauna.js';
