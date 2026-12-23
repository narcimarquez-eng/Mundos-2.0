# Héroes del estudio de Armaduras-glb

Caballero Dragón, Arquera del Alba, Sombra Carmesí y Tejedora de Vitral salen del estudio de
[Armaduras-glb](https://github.com/narcimarquez-eng/Armaduras-glb) (rama `main`): caras de MakeHuman (CC0) y armaduras del propio proyecto.

| Archivo | Qué hace |
|---|---|
| `heroes.mjs` | Quién es cada uno (cara, armadura) y qué animación del estudio usa para cada acción del juego |
| `estudio.mjs` | Abre el estudio sin ventana, viste al héroe y lo guarda en bruto con sus animaciones (230 000–420 000 triángulos) |
| `componer.mjs` | Lo deja en una malla con esqueleto y dos materiales (45 000–48 000 triángulos, 0,9–1 MB), corrige el tono de la piel, deja los clips en su sitio y adapta la muerte del Caballero Rúnico, que el estudio no tiene |

```bash
# en una carpeta aparte, con una copia de los tres archivos
npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp playwright three
npm pack three@0.186.1 && tar xf three-0.186.1.tgz        # la versión que pide el estudio; queda en package/
node estudio.mjs <Armaduras-glb> package caballero_dragon dragon.bruto.glb
node componer.mjs caballero_dragon dragon.bruto.glb caballero_dragon.glb 45000 2048 <Mundos-2.0>/apps/cronicas/modelos/caballero.glb
```

Para otro héroe: una entrada en `heroes.mjs`; otra en `MODELOS` (`js/modelos.js`), con `mide` (lo que mide la persona en el
archivo) y `animacion` (sus golpes: `impacto` es el segundo del clip en el que el arma da, `adelanto` cuánto antes empieza);
otra en `PERSONAJES` (`js/personajes.js`) y otra en `ESTILOS` (`js/estado.js`), donde se decide cómo juega.
