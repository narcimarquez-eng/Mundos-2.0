# KonstruktJS (sin WebGPU)

Copia local de [KonstruktJS](https://github.com/maxliebscher/KonstruktJS) (licencia MIT, © Max Liebscher; ver `LICENSE`,
`THIRD_PARTY.md` y `SPLIT-RAIL-LICENSE.txt`).

- Versión: 0.12.0, commit `4dbdd4c780a67703bc217534f85c12cd436f4552`.
- Incluye `src/` completo (generadores de vallas, muros, puentes, pérgolas, cenadores…, `describePlacement`,
  `createWalkSurface`, `createFinishes`). Solo importa `three`.
- No incluye `src/terrain/webgpu.js` (necesita `WebGPURenderer`) ni los `.d.ts`.
- KonstruktJS declara Three `>=0.185.1 <0.188`; el motor usa r187.
- No editar estos archivos a mano: para actualizar, copiar de nuevo `src/` (sin lo excluido). Se usa desde
  `js/geo/construcciones.js` (tipo `construccion`, WorldAPI `structure`).
