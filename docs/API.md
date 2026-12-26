# API del Creador y Visor de Escenarios 3D (`v2.0.0`)

El programa expone **cuatro capas de API** pensadas para automatizar mundos, integrarlos en videojuegos (RPG, rally, plataformas, FPS, aventura) o consultar sus capacidades desde otros servicios:

1. **API de Navegador Unificada (`window.MundoAPI`)** — disponible automáticamente en el **Editor** (`editor.html`) y el **Visor** (`visor.html`).
2. **Núcleo Isomórfico sin DOM (`Escenario` · `js/escenario-core.js`)** — funciona en navegador y en Node.js (`require('./js/escenario-core.js')`) sin depender de Three.js.
3. **SDK Físico y Espacial de Juego (`MundoSDK` · `js/mundo-sdk.js`)** — colisionadores, altura pisable sobre puentes/cuevas/ruinas/molinos, fricción de superficies, triggers y raycast.
4. **API HTTP REST de Descubrimiento (`/api/*` · `server.js`)** — endpoints JSON de solo lectura para consultar plantillas, tipos de elementos, especies de árboles y capacidades activas.

---

## 1. API de Navegador (`window.MundoAPI`)

Disponible en cuanto carga el editor o el visor. Puedes usarla desde la consola del navegador o desde módulos externos.

### Resumen de módulos

| Espacio de nombres | Métodos principales |
|---|---|
| `MundoAPI` | `version`, `modo` (`'editor'` \| `'visor'`), `capacidades()` |
| `MundoAPI.escenario` | `actual()`, `crear(opts)`, `cargar(json)`, `exportar(opts)`, `guardar()`, `listarGuardados()`, `plantillas()`, `tipos()` |
| `MundoAPI.terreno` | `alturaEn(x, z)`, `pendienteEn(x, z)`, `materialEn(x, z)`, `vegetacionEn(x, z)`, `esculpir(opts)`, `pintar(opts)`, `pintarVegetacion(opts)`, `configurarPraderaAuto(cfg)`, `generar(opts)`, `reconstruir()` |
| `MundoAPI.elementos` | `listar(filtro)`, `obtener(id)`, `crear(tipo, x, z, props)`, `actualizar(id, cambios)`, `eliminar(id)`, `seleccionar(id)`, `enfocar(id)` |
| `MundoAPI.caminos` | `listar()`, `crear(opts)`, `muestrear(camino, paso)`, `ajustarTerreno(camino, opts)`, `puentesNaturales(opts)` |
| `MundoAPI.ambiente` | `obtener()`, `configurar({ hora, niebla, nubes, cielo, clima, climaIntensidad, viento, exposicion, solIntensidad, luzAmbiente })` |
| `MundoAPI.fotorrealismo` | `estado()`, `activar(bool)`, `configurar(opts)`, `compararDividido(activo, fraccion)` |
| `MundoAPI.camara` | `obtener()`, `mover(pos, objetivo)`, `capturaPNG()` |
| `MundoAPI.juego` | `sdk()`, `entrarModoPrueba(modo)`, `salirModoPrueba()`, `consultarPunto(x, z)`, `raycast(origen, dir, maxDist)`, `puertas()`, `alternarPuerta(id)` |
| `MundoAPI.arboles` | `especies()`, `presetsEzTree()`, `crearArbolEz(preset, opts)` |

### Ejemplos prácticos con `window.MundoAPI`

#### Crear el Mundo de Prueba (Todo en Uno) y plantar cerezos y almendros en flor
```js
// Abrir el mundo de exhibición completo
MundoAPI.escenario.crear({ plantilla: 'mundo_prueba', semilla: 77 });

// Plantar árboles EZ-Tree con texturas reales PBR y forma orgánica aleatoria
const sakura = MundoAPI.elementos.crear('arbol', -6, 48, {
  nombre: 'Cerezo Imperial',
  especie: 'cerezo',
  alto: 12.5,
  semilla: 404,
  variacion: 0.8
});

const sauce = MundoAPI.elementos.crear('arbol', 34, 20, {
  nombre: 'Sauce del Lago',
  especie: 'sauce_lloron',
  alto: 13.8,
  semilla: 813,
  variacion: 0.85
});

// Plantar un bosque variado con 4 arquetipos de ramificación, inclinación natural y matices RGB
MundoAPI.elementos.crear('bosque', -40, 40, {
  nombre: 'Robledal Monumental',
  radio: 28,
  especie: 'roble_real',
  densidad: 5.5,
  variacion: 0.85,
  sotobosque: 'flores',
  semilla: 108
});
```

#### Elegir exactamente qué especies de hierba/flores crecen automáticamente en el terreno
```js
// Por ejemplo: solo flores silvestres y hierba baja, sin juncos ni hierba alta
MundoAPI.terreno.configurarPraderaAuto({
  hierba: true,
  flores: true,
  hierbaAlta: false,
  juncos: false,
  trigo: false,
  bambu: false
});

// Pintar un corro manual de flores de alta densidad
MundoAPI.terreno.pintarVegetacion({ x: 0, z: 32, radio: 14, tipo: 'flores', densidad: 0.95 });
```

#### Crear elementos monumentales e interactivos (Planes 1, 2 y 3)
```js
// Cueva de 4 bóvedas con abismo + viaducto + luz natural
const cueva = MundoAPI.elementos.crear('cueva', 0, -25, {
  numBovedas: 4,
  paredModo: 'polyhaven',
  paredPolyHaven: 'rock_wall_04',
  iluminacion: 'antorchas',
  intensidadAntorchas: 1.25,
  luzPuerta: 1.4
});

// Par de portales mágicos enlazados por el mismo canal
MundoAPI.elementos.crear('portal_magico', -12, 30, {
  estilo: 'arcano', color: '#46c8ff', canal: 'valle', ancho: 3.6, alto: 5.4
});
MundoAPI.elementos.crear('portal_magico', 42, 15, {
  estilo: 'feerico', color: '#4cffb8', canal: 'valle', ancho: 3.6, alto: 5.4
});

// Cofre del tesoro, fuente/monolito y molino con tejado PBR de pizarra
MundoAPI.elementos.crear('cofre_tesoro', 8, 35, { estilo: 'real', botin: 'oro' });
MundoAPI.elementos.crear('monolito', 0, 35, { estilo: 'fuente_antigua' });
MundoAPI.elementos.crear('molino', 36, 40, {
  estilo: 'viento', alto: 13.5, radioAspas: 5.8,
  piedraPolyHaven: 'medieval_blocks_05',
  tejadoPolyHaven: 'roof_slates_02'
});
```

#### Cambiar atmósfera, fotorrealismo y entrar al Modo Prueba
```js
MundoAPI.ambiente.configurar({ hora: 17.4, clima: 'luciernagas', viento: 0.45, niebla: 0.22 });
MundoAPI.fotorrealismo.activar(true);
MundoAPI.fotorrealismo.compararDividido(true, 0.5); // Comparador antes/después
MundoAPI.juego.entrarModoPrueba('pie');             // 'pie' o 'vehiculo'
```

---

## 2. Núcleo Isomórfico (`js/escenario-core.js`)

Puede ejecutarse tanto en el navegador (`window.Escenario`) como en **Node.js** para generar mapas en servidor, validar física o exportar `.escenario.json`:

```js
const Escenario = require('./js/escenario-core.js');

const esc = Escenario.crear({ plantilla: 'mundo_prueba', semilla: 77 });
console.log('Altura en (0, 30):', Escenario.alturaEn(esc, 0, 30));
console.log('Material en (0, 30):', MundoAPI.terreno.materialEn(0, 30));
console.log('Vegetación en (0, 30):', Escenario.vegetacionEn(esc, 0, 30));

// Serializar / deserializar a JSON portable
const json = Escenario.serializar(esc);
const { escenario: restaurado } = Escenario.deserializar(json);
```

### Funciones principales de `Escenario`
- **Ciclo de vida**: `crear(opts)`, `serializar(esc, opts)`, `deserializar(datos)`, `registrarTipo(def)`, `registrarPlantilla(def)`, `registrarArbolGlb(id, def)`
- **Terreno**: `alturaEn(esc, x, z)`, `pendienteEn(esc, x, z)`, `materialEn(esc, i, j)` (índices de la rejilla), `vegetacionEn(esc, x, z)`, `rangoAlturas(esc)`, `generarTerreno(esc, opts)`, `esculpir(esc, opts)`, `pintar(esc, opts)`, `pintarVegetacion(esc, opts)`
- **Caminos y agua**: `crearCamino(esc, opts)`, `muestrearCamino(camino, paso)`, `caminoEn(esc, x, z)`, `ajustarTerrenoACamino(esc, camino, opts)`, `excavarLago(esc, lago)`, `nivelesRio(esc, camino)`, `puentesDeCamino(esc, camino)`, `colocarPuentesNaturales(esc, rng, opts)`
- **Cuevas y pueblos**: `envolverCuevaConMontana(esc, cueva, opts)`, `atravesarPueblo(esc, pueblo, camino)`, `puntoSalidaPueblo(pueblo, angulo)`
- **Plataformas**: `nivelPlataformas(esc, rng, opts)`, `comprobarNivelPlataformas(esc)`, `estadoPeligro(el, t)`, `saltoCabe(salto)`

---

## 3. SDK de Física y Colisiones (`js/mundo-sdk.js`)

Diseñado para conectar cualquier personaje, vehículo o IA de juego con el terreno, cuevas, puentes, puertas, ruinas, portales, cofres, monolitos y molinos:

```js
import { MundoSDK } from './js/mundo-sdk.js';

const sdk = new MundoSDK(esc, { escena3D, core: window.Escenario });

// Consultar suelo, agarre, sonido de pisada y agua en (x, z)
const info = sdk.consultarPunto(12, 34);
// -> { altura, pendiente, material, grip, rodadura, sonido, polvo, agua, camino }

// Resolver colisión de cápsula de jugador con gravedad, escalones, puentes y cuevas
const res = sdk.resolverCapsula(pos, vel, { radio: 0.42, alto: 1.75, dt: 1 / 60 });

// Comprobar si una entidad está dentro de una cueva (para linterna, eco o cámara)
const dentro = sdk.estaEnCueva(pos.x, pos.y, pos.z);

// Raycast contra terreno y colisionadores sólidos
const hit = sdk.raycast(origen, direccion, 80);
// Los troncos de los bosques también paran el rayo; para una cámara: sdk.raycast(o, d, 80, { sinTroncos: true })

// Triggers y eventos de zona
sdk.alEvento(ev => console.log('Evento trigger:', ev));
sdk.actualizarTriggers('jugador', pos, 0.5);
```

---

## 4. Motor de Árboles EZ-Tree (`js/arboles-ez.js`)

Basado en el algoritmo de `@dgreenheck/ez-tree` (MIT, Daniel Greenheck), adaptado a módulos ES nativos con **texturas fotográficas PBR 1K reales** (`assets/arboles/bark/` y `assets/arboles/leaves/`), texturas botánicas de floración, **4 variantes de ramificación por especie (`VARIANTES_EZ = 4`)** y doble nivel de detalle (`cerca` + `medio`) integrado en `js/vegetacion.js`:

```js
import { PRESETS_EZ_TREE, VARIANTES_EZ, generarEspecieEzTreeAsync, crearArbolEzGroup } from './js/arboles-ez.js';

// Crear ejemplares 3D individuales (asíncrono para cargar texturas PBR 1K reales)
const roble3D = await crearArbolEzGroup('roble_real', { alto: 16.5, variante: 2, seed: 35729 });
const cerezo3D = await crearArbolEzGroup('cerezo', { alto: 12, variante: 1 });
scene.add(roble3D, cerezo3D);
```

Especies EZ-Tree incluidas de serie (8 especies):
- **`cerezo`** — *Cerezo en flor (Sakura)*: corteza oscura satinada con relieve normal real y racimos densos de flores de 5 pétalos rosa sakura.
- **`almendro`** — *Almendro en flor*: corteza PBR 1K agrietada gris-parda, copa abierta y flores blancas con rubor rosado.
- **`roble_real`** — *Roble monumental*: corteza PBR 1K real de roble (`color/normal/roughness/ao`) y hojas reales recortadas de roble.
- **`abedul_real`** — *Abedul blanco*: corteza PBR 1K blanca de abedul con lenticelas oscuras y follaje luminoso real.
- **`sauce_lloron`** — *Sauce llorón*: corteza PBR 1K real y ramas colgantes péndulas con follaje real.
- **`arce_rojo`** — *Arce rojo (Otoño)*: corteza PBR 1K y follaje real teñido en tonos carmesí, naranja y cobre.
- **`olivo`** — *Olivo centenario*: tronco retorcido y nudoso mediterráneo con follaje real verde plateado.
- **`cipres`** — *Ciprés mediterráneo*: corteza PBR 1K de pino y porte columnar fusiforme con hojas reales de conífera.

Propiedades de aleatoriedad en `arbol` y `bosque`:
- `semilla`: entero `0..99999` (`0` en `arbol` genera una semilla automática determinista a partir de su ID; al plantar manualmente en el editor se asigna una semilla y orientación aleatorias).
- `variacion`: `0..1` (por defecto `0.7` en `arbol`, `0.75` en `bosque`) controla la diversidad de arquetipos de ramificación, proporción ancho/alto de copa, inclinación orgánica del tronco y variación cromática botánica RGB.

---

## 5. API HTTP REST (`server.js`)

Al ejecutar el servidor (`npm start` o `node server.js` en el puerto `3000`), quedan disponibles los siguientes endpoints JSON:

| Endpoint | Método | Descripción |
|---|---|---|
| `/api/info` | `GET` | Metadatos del programa, versión de la API y mapa de rutas. |
| `/api/capacidades` | `GET` | Manifiesto completo de plantillas, elementos, especies arbóreas, biomas, materiales, climas, vegetación e interacciones. |
| `/api/plantillas` | `GET` | Lista detallada de todas las plantillas de mundos con descripción, tamaño y bioma. |
| `/api/elementos` | `GET` | Catálogo completo de todos los tipos de elementos 3D, propiedades por defecto y campos editables. |
| `/api/arboles` | `GET` | Lista de especies de árboles (`.glb`, `ez-tree` y sencillos) con altura por defecto y mezclas por bioma. |

Ejemplo con `curl`:
```bash
curl http://localhost:3000/api/capacidades
curl http://localhost:3000/api/arboles
```

---

## Medir y pintar con `window.WorldAPI`

Coordenadas en metros con el origen en el centro: `x` al este, `z` al sur.

```js
WorldAPI.surveyTerrain({ cells: 20 });                          // mapa de alturas en texto
WorldAPI.probe({ from: [0, -60], to: [0, 140], step: 5 });      // perfil: desnivel, pendiente máxima, agua
WorldAPI.findRoute({ from: 'plaza', to: [80, -40], maxSlope: 18 }); // { points, length, maxSlope, ok, bridges } sin tocar el mundo
WorldAPI.patch({ updatePaths: [{ id: 'c_8', route: 'gentle' }] });  // rehace ese camino por la ruta suave
WorldAPI.findSites({ kind: 'cliff', minHeight: 15, count: 3 }); // flat | cliff | shore | summit | river
WorldAPI.captureMap({ center: [0, 0], size: 120, grid: 10 });   // { dataUrl, legend, … }
WorldAPI.patch({
  terrainZones: [{ mode: 'flatten', pos: { x: -40, z: 84 }, radius: 14, targetHeight: 20 }],
  paint: [
    { material: 'sand', pos: { x: 30, z: 60 }, radius: 12 },
    { material: 'gravel', points: [[0, 0], [20, 30]], width: 5 },
    { vegetation: 'flowers', density: 0.8, area: [[14, 60], [24, 62], [24, 100], [12, 100]] },
    { height: 'short', pos: { x: 0, z: 0 }, radius: 18 }   // altura de la hierba: short | medium | tall | default | número
  ]
});
```

**Altura de la hierba.** `grassHeight` (Blueprint y `patch`) la fija en todo el mapa: `'short'` (césped, 0,35), `'medium'` (1), `'tall'` (pradera salvaje, 1,8) o un número de 0,2 a 3. `paint` con `height` la cambia por zonas sin tocar qué crece.

**Final del mapa.** `mapEdge` (Blueprint y `patch`): `mountains` (por defecto) o `hills` (por defecto en desierto y tropical) levantan una sierra o unas colinas alrededor del mapa, fuera de él, que el jugador no puede cruzar; donde el borde está bajo el agua sigue el mar, con la sierra al fondo. `open` deja agua o niebla hasta el horizonte y `cut` el bloque cortado. No quita sitio ni cambia las alturas. Solo se ve con la cámara dentro del mapa. `edgeTrees` (0 a 1; por defecto 0,6) pone árboles en esas laderas, de las especies de los bosques del mapa o, si no hay, del bioma. Desde código: `escena.setBordes('montanas')`.

**Animales.** Lo más rápido: `wildlife: true` (o de 0 a 1) en el Blueprint o en `patch` reparte manadas por todo el mapa según el bioma y el lugar (pradera, bosque, montaña, orilla), lejos de casas, caminos y del punto de partida, y una bandada de pájaros. `wildlife: { density: 0.6, species: ['wolf', 'reindeer'] }` limita las especies. El reparto se convierte en POIs sueltos (`wild_1`…), que se guardan y se editan como los demás; en `patch` sustituye al anterior y `0` lo quita. Para un sitio concreto, un POI:

```js
WorldAPI.patch({ pois: [
  { id: 'rebano', type: 'wildlife', species: 'sheep', count: 7, radius: 12, near: 'granja' },
  { id: 'osa', type: 'wildlife', species: 'bear', count: 1, pos: [40, -60] }
] });
```

`species`: `stag`, `deer`, `roe_deer`, `boar`, `fox`, `wolf`, `lynx`, `bear`, `rabbit`, `hare`, `squirrel`, `badger`, `otter`, `chamois`, `ibex`, `reindeer`, `moose`, `bison`, `marmot`; de granja, `horse`, `donkey`, `cow`, `sheep`, `goat`, `pig`, `dog`; y en el aire o el agua, `birds`, `bats`, `fireflies`, `fish`. Valen también en plural y en español. `temper: 'shy' | 'tame'` decide si huyen; `size` los escala. Una especie que no existe se omite y el aviso da la lista.

En un juego, avisa cada fotograma de quién los asusta: `escena.espantarAnimales(jugador, jugador.pos, { fuerza: 1.3 })` (`fuerza`: cuánto más lejos se le oye). Lo demás (cargar, mover, pisar la hierba, dejar de dibujar los lejanos) lo hace el motor.

**Cacerías.** Los lobos, zorros y linces salen de vez en cuando a por una presa cercana (ciervas, conejos…): se acercan, la persiguen y unas escapan y otras no. La que cae vuelve a nacer con su manada al rato, lejos de la vista. `hunt: false` en el POI lo evita.

**Animales de un juego.** `escena.animales` permite soltar animales propios, que no se guardan en el escenario, y manejarlos:

```js
const A = escena.animales, rebano = A.soltar('oveja', 20, 40, { cantidad: 3, radio: 6 }), perro = A.soltar('perro', 0, 0);
// los animales existen cuando ha llegado su modelo: rebano.nacida === true
const q = A.cerca(jugador.pos.x, jugador.pos.z, 5, q => q.especie === 'oveja');
if (q) A.guiar(q, jugador.pos, { cerca: 2.5, vel: 6 });   // la sigue, rodeando muros y agua; A.guiar(q, null) la suelta
A.gesto(perro.lista[0], 'Bark', 1.1, enemigo.pos);        // ladra hacia un sitio (Graze: sentarse; Rest: echarse)
rebano.mudar(60, 10);                                     // cambia su terreno · rebano.quitar()
A.acosar(q, lobo, lobo.pos); A.abatir(q);                 // perseguir, cada fotograma, y cazar
```

**Final del mapa.** `mapEdge` (Blueprint y `patch`): `mountains` (por defecto) o `hills` (por defecto en desierto y tropical) levantan una sierra o unas colinas alrededor del mapa, fuera de él, que el jugador no puede cruzar; donde el borde está bajo el agua sigue el mar, con la sierra al fondo. `open` deja agua o niebla hasta el horizonte y `cut` el bloque cortado. No quita sitio ni cambia las alturas. Solo se ve con la cámara dentro del mapa. Desde código: `escena.setBordes('montanas')`.

**Plantas silvestres.** `wildPlants` (Blueprint y `patch`, de 0 a 1; por defecto 0,6) mezcla plantas con la hierba automática según el lugar: helechos, ajo de oso y anémonas en los bosques; lirios, caltas y helecho real en las orillas; margaritas, amapolas, acianos y tréboles en la pradera; llantén, diente de león y achicoria junto a los caminos. `0` o `false` las quita. No salen en el césped corto, en lo pintado a mano (salvo flores) ni donde no hay hierba automática. Para una zona concreta con las especies que elijas, usa un POI `garden` o `flower_meadow`.

**Opciones de cada POI.** `getBlueprintSchema()` trae `poiProps` (opciones y valores de cada tipo), `treeSpecies` y `nativeTypes`. Se pueden escribir en el propio POI o en `props`, y los valores comunes también en inglés (`species: "oak"`, `style: "dwarven"`). Un valor que no existe se cambia por el normal, y una clave desconocida se ignora: los dos salen en `report.warnings`.

**Cámaras.** `cameras` (Blueprint y `patch`): `{ hero: { pos, lookAt, relativeToGround } }`; también `aerial` y `walk_start`.

**Detalle del suelo.** `groundDetail` (Blueprint y `patch`, de 0 a 1; por defecto 0,5): calvas de tierra con guijarros en los prados y hojas caídas con ramitas bajo los árboles. En césped corto no hay calvas; en desierto, nieve o volcán no hay hojas; el suelo pintado a mano no cambia. 0 o `false` lo quita.

**Arbustos.** `shrubs` (Blueprint y `patch`, de 0 a 1; por defecto 0,5) reparte arbustos: enebro, coscoja, brezo y retama en las laderas; avellano y majuelo en el borde de los bosques y en corros por los prados. En llano solo salen con hierba automática. No chocan, se apartan de caminos, agua, pueblos y objetos, y respetan lo pintado a mano. `0` o `false` los quita. En un juego, `escena.despejarArbustos([{ x, z, r }])` libera los sitios de lo que no está en el mapa.

**Hierba pisada (para juegos).** Llama cada fotograma a `escena.pisarHierba(quien, { x, y, z }, { radio })` con los pies de cada personaje, animal o rueda: la hierba y las plantas se tumban a su paso y se levantan solas en unos 9 segundos. `quien` es cualquier clave que lo distinga. No pisa si está a más de 0,7 m del suelo. No frena ni choca: es solo visual. Cubre 64 × 64 m alrededor de la cámara y cuesta lo mismo con uno que con muchos. `escena.pradera.pisada.en(x, z).tumbada` (0–1) dice si alguien ha pasado por ahí. En calidad «baja» está apagada.

---

## Pueblos

```js
WorldAPI.patch({ pois: [{ id: 'villa', type: 'village_cluster', pos: [0, 0], props: {
  style: 'andaluz', size: 4, form: 'rings', walls: false, paving: 'flagstone', fences: true, festive: true, maxFloors: 2 } }] });
WorldAPI.patch({ updatePois: [{ id: 'villa', props: { walls: true } }] });   // lo que no se nombra se queda como estaba
WorldAPI.getBlueprintSchema();                                               // en `village`, todas las opciones

MundoAPI.capacidades().opcionesPueblo;                                       // las mismas, con sus nombres en `cfg`
MundoAPI.elementos.crear('pueblo', 0, 0, { cfg: { style: 'andaluz', size: 4, forma: 'anillos', hasWalls: false } });
```

## Dibujar el relieve y componer con `window.WorldAPI`

```js
WorldAPI.loadBlueprint({
  size: 384, water: { active: true, level: 4 },
  terrain: { preset: 'plains', zones: [
    { mode: 'heightmap', heights: [[26, 24, 28], [12, 10, 13], [8, 7, 8]] },              // cotas, de norte a sur
    { mode: 'ridge', points: [[-130, -110, 52], [20, -150, 56], [185, -90, 40]], width: 95, profile: 'sharp' },
    { mode: 'coast', points: [[-192, 70], [0, 50], [192, 80]], sea: 'south', depth: 10, beach: 14 },
    { mode: 'island', points: [[90, 150], [118, 132], [142, 150], [120, 170]] }
  ] },
  pois: [
    { id: 'plaza', type: 'set', kind: 'market_square', pos: [0, -5] },                    // conjunto prefabricado
    { id: 'cofre', type: 'chest', relativeTo: 'plaza', front: 20, left: 4, faceTo: 'plaza' }
  ],
  // Con route: 'gentle' el camino busca solo por dónde subir sin cuestas
  paths: [{ name: 'Calle Mayor', style: 'cobblestone', points: [[128, 34], [30, 1]] }],
  place: [                                                                               // repetir por relaciones
    { id: 'casas', poi: { type: 'house' }, along: 'Calle Mayor', every: 21, side: 'both', offset: 9 },
    { id: 'corro', poi: { type: 'totem' }, around: 'plaza', count: 6, radius: 32 }
  ]
});
WorldAPI.patch({ pois: [{ id: 'plaza', pos: [10, -10], rotation: 45 }] }); // mueve el conjunto entero
WorldAPI.patch({ removePois: ['casas'] });                               // quita todas las casas de la hilera
```

- `ridge`, `valley`: un tercer número en cada punto es la cota exacta; sin él se usan `height` o `depth`.
- `coast` con `closed: true` convierte en mar todo lo de fuera; para añadir una isla a un mar que ya existe, `island`.
- Conjuntos: `farmstead`, `market_square`, `camp`, `pier`, `ruined_sanctuary`, `garden_retreat`, o los tuyos en `sets`. Los modelos de Poly Haven del catálogo (bancos, faroles, barriles, cajas, rocas…) están en `assets/models/cc0/` y se ven sin conexión; cualquier otro `polyHavenId` se descarga.
- `exact: true` deja un objeto justo en `pos`; sin él se aparta de otros objetos y del agua, y lo avisa en `report.warnings`.

### Relieve desde una imagen

```js
// Blanco = 60 m, negro = −6 m. Ruta del sitio, data URL, archivo o canvas
const { zone } = await WorldAPI.loadHeightImage('assets/mi-relieve.png', { min: -6, max: 60 });
WorldAPI.loadBlueprint({ size: 512, water: { active: true, level: 4 }, terrain: { preset: 'plains', zones: [zone] } });
await WorldAPI.loadHeightImage(archivo, { min: 0, max: 40, pos: [80, 0], size: 120, apply: true }); // solo una parte del mapa actual
```

`cells` (8–257) da el detalle, `smooth` las pasadas de suavizado e `invert` cambia blanco por negro. Lo transparente no toca el terreno. Las alturas quedan dentro del Blueprint: no hace falta guardar la imagen. En el editor está en la pestaña **Escenario → Relieve desde una imagen**.

### Revisar y arreglar

```js
for (const w of WorldAPI.getSceneReport().warnings) console.log(w.code, w.at, w.message, w.fix);
const aviso = WorldAPI.getSceneReport().warnings.find(w => w.fix);
if (aviso) WorldAPI.patch(aviso.fix);
```

| Aviso | Qué pasa |
|---|---|
| `PATH_STEEP`, `PATH_IN_WATER`, `RIVER_UPHILL` | camino demasiado empinado, cortado por el agua o río cuesta arriba |
| `POI_ON_PATH`, `POI_OVERLAP`, `UNEVEN_BASE`, `EXTREME_SLOPE`, `UNDERWATER_POI` | objeto en el paso, encima de otro, con la base en el aire, en una pared o bajo el agua |
| `BRIDGE_OVER_NOTHING`, `BRIDGE_SHORT`, `WATERFALL_NO_WALL` | puente que no cruza nada o no llega, cascada sin pared |
| `SPAWN_BLOCKED`, `CAMERA_BURIED` | salida o cámara mal puestas |
