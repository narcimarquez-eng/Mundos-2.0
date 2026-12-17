# AllWeatherJS (copia local)

Copia de `src/` de https://github.com/maxliebscher/AllWeatherJS (versión 0.2.1, commit 4876307de96e7be156c8932195aa4bba9bb71f4f), licencia MIT (ver LICENSE).

- Sin cambios en el código. Lo usa `js/clima-allweather.js` (lluvia, nieve y rayos) y el modo de cielo `volumetrico`.
- Funciona con el `WebGLRenderer` del motor (Three.js r187, WebGL 2 con `EXT_color_buffer_float`).
- La carpeta `gpu/` (WebGPU, TSL) solo se importa con un `WebGPURenderer`; el motor no la carga.
