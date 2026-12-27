# GeoloJS: formaciones (solo las formas)

Copia local parcial de [GeoloJS](https://github.com/maxliebscher/geolojs) (licencia MIT, © 2026 Max Liebscher; ver `LICENSE`).

- Versión: 0.9.0, commit `3ceb658a958eac903859b1f579dba0100ad35134`.
- Incluye `formations/`, `geology.js` y `landscaping-field.js`, sin cambios. No incluye WebGPU, cañones, suelos ni texturas:
  el motor pinta las rocas con sus fotos (`js/rocas.js`).
- Va aparte de `js/vendor/geolojs/` (0.4.0) a propósito: la versión nueva cambia la forma de las paredes, repisas, pilares y
  abrigos, y los mapas guardados dejarían de verse igual. Aquellas siguen con su copia; las formaciones nuevas salen de esta.
- No editar a mano. Se usa desde `js/geo/formaciones.js`.
