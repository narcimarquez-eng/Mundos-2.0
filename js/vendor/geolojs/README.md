# GeoloJS (núcleo + adaptador de Three, sin WebGPU)

Copia local de [GeoloJS](https://github.com/maxliebscher/GeoloJS) (licencia MIT, © 2026 Max Liebscher; ver `LICENSE`).

- Versión: 0.4.0, commit `b634f3b3ea13c9a62a46fed70a32103f01bc8370`.
- Incluye `index.js` (núcleo sin renderer: `compile`, `outcrop`, `piece`…), `three.js` (adaptador: `mesh`, `geometry`),
  `client.js` + `worker.js` (cálculo en un worker de módulo) y los módulos que importan.
- No incluye `webgpu.js` (materiales TSL que necesitan `WebGPURenderer`) ni las texturas opcionales del proyecto original:
  el motor pinta las rocas con sus propias fotos PBR (`materialRoca` de `js/rocas.js`).
- GeoloJS declara Three r185 como dependencia; con r187 el núcleo y `three.js` funcionan igual (solo crean `BufferGeometry`).
- No editar estos archivos a mano: para actualizar, copiar de nuevo el cierre de imports de `index.js`, `three.js`,
  `client.js` y `worker.js`. Se usa desde `js/geo/afloramientos.js`.
