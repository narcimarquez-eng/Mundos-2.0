# navcat (mallas de navegación y grupos)

Copia local de [navcat](https://github.com/isaac-mason/navcat) 0.4.1 y de su dependencia `mathcat` 0.0.12
(ambos MIT, © Isaac Mason; ver `LICENSE`). JavaScript puro: sin Three.js, WebGL ni WebAssembly.

- `navcat.js` es **generado**, no se edita a mano: esbuild junta solo lo que usa el motor (unos 43 KB comprimido).
- Para actualizar, instala `navcat` en una carpeta aparte, crea `entrada.js` con los mismos nombres que exporta
  `navcat.js` (la lista `export { … }` del final: `crowd` sale de `navcat/blocks` y el resto de `navcat`) y ejecuta
  `esbuild entrada.js --bundle --format=esm --legal-comments=none --outfile=js/vendor/navcat/navcat.js`.
- En 0.4.1 no uses la opción `raycastDistance` de `findPath`: corta las rutas largas. Lo vigila `test/navegacion.test.js`.
- Se usa desde `js/navegacion.js` y `js/navegacion-malla.js`.
