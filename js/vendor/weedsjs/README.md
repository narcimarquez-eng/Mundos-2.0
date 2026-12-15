# WeedsJS (solo `weedsjs/geometry`)

Copia local de la parte de geometría de [WeedsJS](https://github.com/maxliebscher/weedsjs)
(licencia MIT, © 2026 maxliebscher; ver `LICENSE`).

- Versión: 0.19.1, commit `42dbfab439c8a9b169c1d711e37a43a0fb0a4aca`.
- Solo se incluyen `geometry.js` y los módulos que importa. No depende de `three/webgpu`,
  TSL ni el DOM: funciona con el `WebGLRenderer` clásico del motor.
- Los campos animados de WeedsJS (`weedsjs`, `weedsjs/grass`, `weedsjs/crops`) necesitan
  `WebGPURenderer` y **no** están incluidos.
- No editar estos archivos a mano: para actualizar, copiar de nuevo el cierre de imports
  de `src/geometry.js` de una versión nueva. Se usa desde `js/geo/plantas-weeds.js`.
