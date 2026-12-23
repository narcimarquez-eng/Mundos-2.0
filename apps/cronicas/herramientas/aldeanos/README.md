# Vecinos y gente de la Ciudadela

Salen del estudio de [Armaduras-glb](https://github.com/narcimarquez-eng/Armaduras-glb) (rama `main`): caras de MakeHuman
(CC0) con sus gestos, pelo en mechones y la ropa de aldea hecha en Blender para ese proyecto. Cada vecino lleva la de un
oficio (`ropa` en `vecinos.mjs`: `id` y las prendas o colores que se cambien); los guardias, el conjunto Centinela de Ceniza.

| Archivo | Qué hace |
|---|---|
| `vecinos.mjs` | Cómo es cada uno: cuerpo, cara, pelo, piezas de ropa y colores |
| `estudio.mjs` | Abre el estudio sin ventana, monta al vecino y lo guarda en bruto (unas 25 mallas, 170 000–220 000 triángulos, 36–46 MB) |
| `componer.mjs` | Lo recolorea, lo simplifica y lo deja en una malla con ocho huesos y dos materiales (40 000–46 000 triángulos, 0,7–0,8 MB) |

```bash
# en una carpeta aparte, con una copia de los tres archivos
npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp playwright
npm pack three@0.186.1 && tar xf three-0.186.1.tgz        # la versión que pide el estudio; queda en package/
node estudio.mjs <Armaduras-glb> package rosario rosario.bruto.glb
node componer.mjs rosario rosario.bruto.glb <Mundos-2.0>/apps/cronicas/modelos/rosario.glb
```

- Huesos: `Cuerpo` (en el suelo) › `Cabeza`, `BrazoD/I` › `AntebrazoD/I` › `ManoD/I`. D es la derecha (-X) y todos descansan
  sin giro, así que `js/vecinos.js` los mueve con ángulos sencillos: respira, mira al jugador, saluda y gesticula al hablar.
- Para otro vecino: una entrada en `vecinos.mjs`, otra en `MODELOS` (`js/modelos.js`; `mide` es el «alto» que escribe
  `componer.mjs`) y otra en `VECINOS` (`js/encargos.js`).
- **Los que andan** (`anda: true` en `vecinos.mjs`: guardia, herrero, panadera, mercader, mozo, carretero, tejedora y hortelana) llevan además
  `MusloD/I` › `PantorrillaD/I`, faldas que siguen a las piernas, menos triángulos y texturas, y una segunda malla, «Lejos», de
  unos 2 400 triángulos. Los mueve `js/habitantes.js` del motor.
