# WateryJS (solo el agua de interior en WebGL2)

Copia local parcial de [WateryJS](https://github.com/maxliebscher/WateryJS) (licencia MIT, © Max Liebscher; ver `LICENSE`).

- Versión: 0.7.0, commit `f749a140a42122c346f0d8afd407f4381f3f10ec`.
- Incluye solo `src/water.js` (`createWater`) y los módulos que importa (32 archivos, solo importan `three`).
- No incluye `src/gpu.js` ni `src/surface-wgsl.js` (WebGPU: `water.js` solo los carga con `WebGPURenderer`), ni los
  módulos de mar abierto, barcas, orilla con olas, hielo, cascadas, sonido, la demo o las herramientas.
- WateryJS declara Three `>=0.185.1 <0.188`; el motor usa r187.
- No editar estos archivos a mano: para actualizar, copiar de nuevo el cierre de imports de `src/water.js` (sin lo
  excluido). Se usa desde `js/lago-wateryjs.js`.
