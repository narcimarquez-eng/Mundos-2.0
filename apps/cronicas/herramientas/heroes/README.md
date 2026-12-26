# Héroes y orcos del estudio de Armaduras-glb

Caballero Dragón, Arquera del Alba, Sombra Carmesí y Tejedora de Vitral, y los orcos (Gromak, saqueador, arquero y chamán), salen del estudio de
[Armaduras-glb](https://github.com/narcimarquez-eng/Armaduras-glb) (rama `main`): caras de MakeHuman (CC0) y armaduras del propio proyecto.

| Archivo | Qué hace |
|---|---|
| `heroes.mjs` | Quién es cada uno (cara, armadura) y qué animación del estudio usa para cada acción del juego |
| `estudio.mjs` | Abre el estudio sin ventana, viste al héroe y lo guarda en bruto con sus animaciones (230 000–420 000 triángulos) |
| `componer.mjs` | Lo deja en una malla con esqueleto y dos materiales (45 000–48 000 triángulos, 0,9–1 MB), corrige el tono de la piel, deja los clips en su sitio y adapta la muerte del Caballero Rúnico, que el estudio no tiene |
| `habilidades.mjs` | Saca de un conjunto en bruto las tres animaciones de habilidad de su arma y, del héroe, los clips que los conjuntos no traen: solo esqueleto, 35–65 KB |

```bash
# en una carpeta aparte, con una copia de los archivos `.mjs`
npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp playwright three
npm pack three@0.186.1 && tar xf three-0.186.1.tgz        # la versión que pide el estudio; queda en package/
node estudio.mjs <Armaduras-glb> package caballero_dragon dragon.bruto.glb
node componer.mjs caballero_dragon dragon.bruto.glb caballero_dragon.glb 45000 2048 <Mundos-2.0>/apps/cronicas/modelos/caballero.glb
node habilidades.mjs hojas kitsune.bruto.glb hojas.glb sombra.bruto.glb   # PICOS=1 dice cuándo da cada golpe
```

Los héroes empiezan con ropa de aldea (`darian`, `aelis`, `zuri` y `lyra` en `heroes.mjs`): `viste` es un oficio del estudio con las prendas y colores que se cambian,
`arma` el número de su arma en el estudio y `par: true` la repite en la otra mano. Se componen con `40000 2048`. `FOTO=<archivo.png>` guarda además una captura del estudio.

Para otro héroe: una entrada en `heroes.mjs`; otra en `MODELOS` (`js/modelos.js`), con `mide` (lo que mide la persona en el
archivo) y `animacion` (sus golpes: `impacto` es el segundo del clip en el que el arma da, `adelanto` cuánto antes empieza);
otra en `PERSONAJES` (`js/personajes.js`) y otra en `ESTILOS` (`js/estado.js`), donde se decide cómo juega.

Para otro orco: una entrada en `heroes.mjs` a partir de `p_gromak`. Además de la cara y la armadura admite `piel` (color), `de` (partes de
otro conjunto), `sin` (lo que se le quita), `arma` (número del arma en el estudio) y `ropa` (cambia un rango de tonos). Los enemigos se
componen con `13000 1024` y Gromak con `36000 2048`; sus clips llevan los nombres del juego (`Idle`, `Walk`, `Attack`, `Hit`, `Death`) y el
golpe se dice en `MODELOS` con `golpe` (fracción del clip en que da el arma).

`componer.mjs` deja el arma y el escudo en materiales aparte (`Arma`, `Escudo`), para que el juego pueda cambiarlos por los de `../armas` (`js/arsenal-escena.js`).

El estudio saca el cuerpo rígido, por piezas (los héroes y los orcos), o con piel flexible (los conjuntos): `componer.mjs` entiende las dos cosas y se para si
algún miembro sale sin nada pegado. `test/modelos-heroes.test.js` lo comprueba también en los `.glb` del juego.

Todos los conjuntos de un arma se exportan con la cara y el cuerpo del héroe que la lleva (`ARMA` en `heroes.mjs`), así que comparten esqueleto y les
vale el mismo archivo de habilidades. Para cambiar una habilidad: su animación en `HABILIDADES` de `heroes.mjs` y sus tiempos en `js/habilidades.js`.
