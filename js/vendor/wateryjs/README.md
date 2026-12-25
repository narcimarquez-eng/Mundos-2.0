# WateryJS (agua de interior, cascadas y rápidos en WebGL2)

Copia local parcial de [WateryJS](https://github.com/maxliebscher/WateryJS) (licencia MIT, © Max Liebscher; ver `LICENSE`).

- Versión: 0.8.4, commit `4f1a1e949ab8397361e2585df8ad6e38e25d94c7`.
- Incluye `src/water.js` (`createWater`), `src/plunge.js` (`createSpillway`, `createCascade`), `src/rapids.js`
  (`createRapids`) y los módulos que importan (solo dependen de `three`).
- No incluye `src/gpu.js` ni `src/surface-wgsl.js` (WebGPU: `water.js` solo los carga con `WebGPURenderer`), ni los
  módulos de mar abierto, barcas, orilla con olas, hielo, sonido, la demo o las herramientas.
- WateryJS declara Three `>=0.185.1 <0.188`; el motor usa r187.
- **Dos cambios locales**, que hay que repetir al actualizar:
  `waMelt` (`src/pass.js`, y `cfg.sheet.melt` en `src/water.js`) funde los extremos de los rápidos con el río del motor; y en `src/profile.js` (`gridVertex`) se añade
  `normal=mat3(modelMatrix)*normal;` antes de calcular `sheetNormal`, para que la lámina pueda ir girada.
- Aparte de eso, no editar estos archivos a mano: para actualizar, copiar de nuevo el cierre de imports de los tres
  módulos (sin lo excluido) y aplicar los cambios locales. Se usa desde `js/lago-wateryjs.js`.
