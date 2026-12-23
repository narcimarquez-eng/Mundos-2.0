# Mundos 3D · Creador y Visor de Escenarios

Editor y visor 3D profesional para diseñar, explorar y exportar **escenarios jugables** (RPG, aventura, rally, plataformas, fantasía, islas, cordilleras o complejos subterráneos) directamente en el navegador con **Three.js** y materiales PBR 2K de **Poly Haven**.

Incluye un **Modo Prueba interactivo** (a pie o en vehículo 4×4 con física real por superficie, puertas monumentales, portales de teletransporte, cofres del tesoro, monolitos/fuentes de bendición y linterna en cuevas), un **motor de vegetación con árboles `.glb` y 8 especies `EZ-Tree` con texturas fotográficas PBR 1K reales y variación orgánica aleatoria**, un **SDK físico reutilizable** y una **API completa** ([ver `docs/API.md`](docs/API.md)).

> **Agentes IA (Google Antigravity / codificación asistida):** lee primero **[`AGENTS.md`](AGENTS.md)** antes de modificar código o generar mundos.
> 1. Instala y arranca con `npm install && npm run dev` (puerto `3000`, accesible en LAN en `0.0.0.0:3000`) y abre `http://localhost:3000/` (portada con los juegos y las herramientas; el editor está en `/editor.html`).
> 2. Consulta los valores válidos con `window.WorldAPI.getBlueprintSchema()` o usa `mundos/ejemplo-pandora.blueprint.json` como plantilla.
> 3. Genera un mundo con `window.WorldAPI.loadBlueprint(json)` y retócalo sin regenerar el terreno con `window.WorldAPI.patch(partialJson)`.
> 4. Audita siempre con `window.WorldAPI.getSceneReport()` + `await window.WorldAPI.captureViews(['hero', 'aerial', 'walk_start'])`.
> 5. Guarda el Blueprint final en `mundos/<nombre>.blueprint.json` y verifica el proyecto con `npm run build && npm test`.

---

## Mapa rápido de funcionalidades

### 1. Editor 3D, Relieve y Pintura
- **Esculpido de terreno (`2`)**: subir, bajar, suavizar, aplanar, altura fija, rugosidad y formas geológicas llamativas (**Acantilado**, **Cañón en escalones**, **Terrazas**).
- **Generador procedural de terreno**: plano, colinas, montañas, isla, archipiélago, valle, dunas, mesetas, cañón, cráter, cañones con repisas, desfiladeros, mesas, costa de acantilados y tepuis; hasta **8 km** y detalle **513²** con opción de riscos en laderas altas.
- **Biomas y materiales del suelo (`3`)**: `templado`, `desierto`, `tropical`, `nevado`, `volcanico`, `otono` y `montana`; 19 materiales con texturas reales de ambientCG / Poly Haven (hierba, hierba seca, tierra, roca, arena, nieve, asfalto, barro, grava, musgo, ceniza, hielo, baldosa y 6 rocas fotográficas proyectadas triplanarmente sin estirarse).
- **Hierba, flores y pradera seleccionable (`3` → *Hierba y flores*)**:
  - Distribución orgánica sin patrones de rejilla (ruido multifrecuencia con desplazamiento de dominio) y racimos tupidos de flores silvestres, juncos en orillas y claros naturales.
  - **Selector de especies automáticas (`praderaAuto`)**: elige exactamente qué crece automáticamente sobre el terreno (`Hierba`, `Flores`, `Hierba alta`, `Juncos de orilla`, `Trigo`, `Bambú`) con botones rápidos (*Pradera natural*, *Solo flores*, *Todo* y *Ninguna*).
  - **Pincel manual de vegetación**: pinta corros concretos de hierba, flores, hierba alta, trigo, bambú o «Sin vegetación» por encima del crecimiento automático.

### 2. Caminos, Ríos con Rápidos y Puentes
- **Caminos y circuitos (`4`)**: curvas Catmull-Rom suaves de tierra, grava, asfalto (con líneas), empedrado, arena, barro o nieve; circuitos cerrados, ajuste automático del terreno con taludes, superficies por tramos y 8 tipos de barreras instanciadas (cinta, valla de madera, guardarraíl, neumáticos, hormigón, balas de paja, conos, vallas publicitarias).
- **Ríos y arroyos con espuma y rápidos**: agua animada corriente abajo con reflejo Fresnel, profundidad cromática, **piedras emergentes en el cauce con choque físico del agua, estelas en V, remolinos de espuma y salpicaduras animadas**.
- **Puentes `.glb` y puentes/viaductos procedurales**:
  - Puentes `.glb` sobre caminos: romano de dos arcos, medieval con torreón, madera con arcos, muelle de Riotinto y muelle de hierro.
  - **Puentes colgantes y viaductos de piedra (`puente_colgante`)**: transitables con colisión exacta en catenaria/arco, postes, cuerdas/barandillas y antorchas; se colocan manualmente o de forma aleatoria sobre ríos, desfiladeros y abismos (`colocarPuentesNaturales`), e incluso dentro de bóvedas de cuevas sobre abismos subterráneos.

### 3. Naturaleza Viva, Accidentes Geográficos y Fantasía (Planes 1, 2 y 3)
- **Cuevas transitables multibóveda (`cueva`)**:
  - Hasta varias salas encadenadas con perfiles naturales o estilo **Salas de Moria** (doble columnata octogonal, bóvedas ojivales, braseros).
  - Bóvedas con **abismo + puente colgante o viaducto de piedra enano** (`abismo_puente`, `abismo_viaducto`), lagos subterráneos, estalactitas, gotas cayendo del techo con ondas en el agua, materiales PBR de Poly Haven, luz solar limpia entrando por la boca y antorchas/braseros con presupuesto seguro de luces WebGL.
- **Puertas monumentales PBR interactivas (`puerta_monumental`)**: estilos enano, templo, castillo y madera reforzada con relieves reales de Poly Haven, runas luminosas, apertura manual (`E`), por proximidad o abierta, con colisión dinámica al abrirse.
- **Cascadas reales (`cascada`)**: lámina vertical con salto, espuma, rocas con colisión de chorro y salpicaduras, neblina ascendente y poza interactiva.
- **Volcanes, fumarolas y grietas de lava (`fumarola_lava`)**: grietas de magma incandescente, fumarolas sulfurosas y cráteres con lava pulsante, rocas basálticas, humo ascendente y cenizas incandescentes.
- **Arcos naturales de roca (`arco_roca`)**: arcos de piedra maciza transitables por encima y por debajo sin mallas artificiales.
- **Ruinas antiguas con musgo e hiedra (`ruina`)**: arcos rotos, torres vigía transitables, murallas derruidas y templos en ruinas con sillería PBR, hiedra colgante y escombros.
- **Animales vivos (`animales`)**: 26 especies salvajes y de granja (ciervos, lobos, osos, zorros, conejos, renos, ovejas, caballos…) que pastan, pasean, descansan y huyen de ti. Con `wildlife: true` en un Blueprint se reparten solos por todo el mundo según el bioma.
- **Fauna ambiental ligera (`fauna`)**: bandadas de pájaros sobrevolando valles, murciélagos saliendo de cuevas, luciérnagas en praderas y peces nadando en lagos cristalinos (instanciados en GPU).
- **Hogueras y campamentos (`hoguera`)** con fuego animado, humo, chispas, caldero y troncos-asiento; **cristales luminosos (`cristal_magico`)** en 5 colores; **antorchas y braseros (`antorcha`)**.
- **Portales mágicos enlazados (`portal_magico`)**: estilos arcano, enano, feérico y del vacío con vórtice shader animado, runas y **teletransporte real con `[E]`** entre portales del mismo canal.
- **Cofres del tesoro interactivos (`cofre_tesoro`)**: estilos pirata, real, enano y élfico con tapa abatible animada con `[E]` y botín brillante (oro, gemas, reliquia).
- **Monolitos, estatuas y fuentes (`monolito`)**: obelisco rúnico, estatua guardián, círculo de menhires y fuente antigua con agua animada; al activarlos con `[E]` otorgan **bendición temporal de velocidad y salto**.
- **Molinos medievales y norias de agua (`molino`)**: aspas de viento y ruedas hidráulicas animadas con torre de piedra PBR y **tejados texturizados con pizarra o teja cerámica de Poly Haven** (aleros acampanados, vigas, chimenea y veleta).

### 4. Árboles `.glb`, 8 Especies `EZ-Tree` PBR 1K y Aleatoriedad Orgánica (`js/arboles-ez.js`)
Todos los árboles individuales (`arbol`) y bosques (`bosque`) se renderizan mediante **`InstancedMesh`** con **3 niveles de detalle** (`cerca`, `medio` e **impostor de 8 ángulos** hasta 3–5 km), normales volumétricas de copa, translucidez solar y balanceo por viento:
- **8 especies procedurales realistas (`@dgreenheck/ez-tree`) con texturas fotográficas PBR 1K reales (`assets/arboles/`) y floración**:
  - 🌸 **Cerezo en flor (`cerezo` / Sakura)**: corteza satinada con lenticelas + mapa normal real, ramas arqueadas y racimos de flores de 5 pétalos rosa sakura.
  - 🌼 **Almendro en flor (`almendro`)**: corteza PBR 1K agrietada, copa abierta y flores blanco-rosadas con estambres dorados.
  - 🌳 **Roble monumental (`roble_real`)**: corteza PBR 1K de roble (`color/normal/roughness/ao`) y hojas reales de roble recortadas en alta resolución.
  - 🌿 **Abedul blanco (`abedul_real`)**: corteza PBR 1K blanca con marcas oscuras y follaje claro de álamo/abedul.
  - 🍃 **Sauce llorón (`sauce_lloron`)**: corteza PBR 1K de sauce y ramas largas péndulas con caída orgánica hacia el agua.
  - 🍁 **Arce rojo (`arce_rojo`)**: corteza PBR 1K y copa otoñal en degradado carmesí, cobre y ámbar.
  - 🫒 **Olivo centenario (`olivo`)**: tronco nudoso y retorcido mediterráneo con follaje verde plateado.
  - 🌲 **Ciprés mediterráneo (`cipres`)**: corteza PBR 1K de conífera y porte columnar fusiforme con follaje real de aguja.
- **Aleatoriedad orgánica en árboles y bosques**:
  - Cada especie `EZ-Tree` genera **4 arquetipos distintos de ramificación** (`VARIANTES_EZ = 4`) combinados con proporción de copa (`escXZ`), ligera inclinación natural del tronco, orientación aleatoria y matices botánicos RGB por ejemplar.
  - Propiedades `semilla` y `variacion` (`0..1`) en `arbol` y `bosque`, giro y semilla automáticos al plantar y botón **«🎲 Nueva forma aleatoria»** en el panel de selección.
- **Árboles con modelo `.glb`**: **Liquidámbar**, **Pinsapo**, **Pino piñonero** y **Palmera datilera** (`glb/arboles/`).
- **Especies sencillas y mezcla automática por bioma**: roble, pino, abeto, palmera, abedul, árbol seco, cactus y `mixto`.
- **Saguaro 3D (`js/saguaro.js`)**: la especie sencilla `cactus` (y el adorno `cactus`) es un saguaro torneado con 12 costillas, punta en cúpula, tres brazos que salen en curva y suben, y piel con textura dibujada (crestas claras, surcos oscuros, areolas con espinas y base seca). Los bosques de cactus no llevan hierba verde de sotobosque.
- **Cactus y matorral del desierto (`js/matorral-desierto.js`)**: tarjetas con fotos de un atlas de 39 piezas (`assets/desierto/cactus-atlas.webp`, ver `assets/desierto/LEEME.md`) que crecen alrededor de la cámara junto con la pradera, en dos capas: plantas bajas (biznagas, agaves, aloes, matorral seco, tocones y brotes, hasta 45–100 m) y cactus grandes (saguaros, órganos, chollas y nopaleras, hasta 160–380 m). Salen en la **arena** de cualquier escenario (poco, sobre todo matorral seco) y, con **bioma desierto**, también en tierra, grava, hierba seca y arenisca, por manchas con claros; nunca en caminos, pueblos, lagos, agua, pendientes fuertes ni donde se pintó «Sin vegetación». El atlas se rehace con `python3 tools/preparar-atlas-cactus.py` desde `modelos-fuente/desierto/`. Para verlo: `visor.html?plantilla=desierto&semilla=5` (abre una plantilla sin guardarla).

### 5. Fotorrealismo en 5 Pilares, Cielo Dinámico y Clima
- **5 pilares activables** (y **comparador interactivo en pantalla dividida** Antes/Después):
  1. Iluminación global IBL (`PMREM` del cielo + sol rasante + rebotes).
  2. Materiales PBR 2K de **Poly Haven** (diffuse, normal, roughness, AO con caché IndexedDB y explorador completo integrado).
  3. Geometría orgánica, biseles y oclusión de contacto.
  4. Atmósfera física (`FogExp2`, perspectiva aérea y rayos volumétricos).
  5. Tone mapping `ACESFilmic`, sombras en cascada (**CSM**), **UnrealBloom** y **SSAO** opcional según perfil (*Móvil*, *Equilibrado*, *Cinematográfico*).
- **Cielo y clima**: cielo dinámico con nubes animadas, sol HDR y estrellas nocturnas; cielo de fotos 360°; ciclo día/noche automático; lluvia, tormenta eléctrica, nieve, polvo, ceniza volcánica, luciérnagas y audio ambiental procedural.

### 6. Modo Prueba Interactivo (`🎮 Probar`) y Visor (`▶ Visor`)
- **Controles en Modo Prueba**:
  - `WASD` / Flechas: moverse o conducir · `Shift`: correr / turbo · `Espacio`: saltar / freno de mano.
  - `Tab`: alternar entre **exploración a pie** y **vehículo 4×4** con suspensión y física según la superficie.
  - `E`: **interacción contextual unificada** (abrir/cerrar puertas monumentales, teletransportarse en portales mágicos, abrir cofres del tesoro, recibir bendición en monolitos/fuentes/estatuas).
  - `F`: linterna frontal (útil dentro de cuevas oscuras) · `C`: cambiar cámara · `Esc`: salir.
  - Controles táctiles en pantalla para móvil/tablet.
- **Modos del Visor (`visor.html`)**: Órbita (`1`), Vuelo libre (`2`), Paseo (`3`), Recorrido por camino (`4`), Modo Prueba (`5`) y captura PNG (`P`).

### 7. Plantillas de Mundos Incluidas
- 🌟 **`mundo_prueba` · Mundo de Prueba (Todo en Uno)**: valle de exhibición con **todas las mejoras juntas** (pradera florida, las 8 especies EZ-Tree con texturas PBR reales —cerezos, almendros, robles monumentales, abedules blancos, sauces llorones, arce rojo, olivo y cipreses—, cueva de 4 bóvedas con puerta PBR y viaducto sobre abismo, cascada, río con rápidos, puente colgante, molino de viento, noria, ruinas musgosas, zona volcánica, portales enlazados, cofres, fuente, obelisco, estatua guardián, menhires y las 4 especies de fauna).
- 🕳 **`gruta_santuario`** y ⛏ **`minas_moria`**: escenarios subterráneos monumentales.
- 🏎 **Rally**: Circuito de rally (con pueblo andaluz e Iglesia de Moguer), Sierra Nevada, Desierto, Otoño, Costa Tropical y 6 circuitos diseñados a mano (`js/rally-disenado.js`: Castilla, Pinsapar, Bosque Boreal, Tabernas, Costa de Acantilados y Cañón de los Riscos).
- 🍄 **Plataformas**: `plataformas`, `mundo-plataformas` (con biomas, gemas, peligros, tejados y validación estricta de saltos) y `plataformas_lago`.
- 🤖 **Plataformas 2.5D**: `plataformas_25d` · *Valle del Robot*, 💦 `plataformas_25d_rio` · *Río de las Cascadas* 🌅 `plataformas_25d_ocaso` · *Ruinas del Ocaso* y 🏔 `plataformas_25d_cumbres` · *Cumbres Heladas*, los niveles del juego de scroll lateral `juego-25d.html` (`js/plataformas-25d.js`, `js/plataformas-25d-rio.js`, `js/plataformas-25d-ocaso.js`, `js/plataformas-25d-cumbres.js`).
- 🗺 **Geografía y RPG**: `rpg`, `islas`, `montanas`, `desierto`, `volcan`, `gran_canon`, `costa_acantilados`, `desfiladeros`, `valle_mesas`, `tepuis` y `vacio`.
- 🏘 **Casas y Pueblos integrados**: **Estudio de Pueblos** integrado directamente en el editor (edición en vivo de los 8 estilos, urbanismo, trazado, murallas y modal a pantalla completa de `creador-de-pueblos.html` sin recargar la página) y paleta directa de **15 modelos de casas** (`casa_pueblo`: entramado, cabañas, casas andaluzas, cabañas de madera artesanales y arquitectura de piedra) elegibles en 1 clic desde `Colocar`, zonas de combate, entradas de mazmorra y catálogo de 342 modelos `.glb` + importación local de `.glb`.

### 8. Juego de Plataformas 2.5D · *Robot Alado* (`juego-25d.html`)
- Plataformas de scroll lateral en el que el mundo 3D completo del motor (terreno, agua, cielo, árboles EZ-Tree, pueblo, plataformas y peligros) es el escenario y el robot alado `glb/personajes/robot_alado.glb` es el protagonista, con sus animaciones (andar, correr, saltar, planear con las alas, picado, ataque giratorio, daño y victoria).
- El nivel es un escenario normal (`plantilla: 'plataformas_25d'`): se abre y edita en el editor y **`🎮 Probar` lo juega en el juego 2.5D**.
- Cuatro niveles: *Valle del Robot*, *Río de las Cascadas* (pozas donde se nada, peces, cascadas, puentes colgante y de madera, y una cueva-túnel vista en corte con un abismo y su puente) y *Ruinas del Ocaso* (del atardecer a la noche mientras se juega: tirolina, doble salto, lava, llamaradas, puente de piedra, cofre, cristales y una puerta rúnica) y *Cumbres Heladas* (bioma nevado, de la noche al amanecer con nieve por tramos: tobogán de hielo, placas de hielo que se hunden en agua helada, poza termal con géiser, ventisca que frena y empuja, puente de cuerda y un monasterio en la cumbre).
- Enemigos animados que avisan y cargan, un combate final contra una dragona, impulso alado, rachas con escudo, estrellas, récord con fantasma y música generada.
- Física 2D propia (salto variable, *coyote time*, pendientes, plataformas de un solo sentido y móviles, bloques con estrella, setas trampolín, géiseres, corrientes de aire, planeo, picado, nado, hielo, placas que se hunden y ventisca) con pruebas en `test/juego25d*.test.js`.
- Controles: `←/→` o `A/D` moverse · `Espacio` saltar (mantener en el aire: planear) · `Shift` correr · `↓` agacharse / picado · `J` ataque giratorio (en el aire: impulso alado) · `P` pausa · `R` reintentar. También mando y controles táctiles.
- Guía completa en **[`docs/JUEGO-25D.md`](docs/JUEGO-25D.md)**.

---

## Arquitectura de módulos

| Archivo | Función |
|---|---|
| `server.js` | Servidor Express (puerto 3000) + endpoints REST (`/api/info`, `/api/capacidades`, `/api/plantillas`, `/api/elementos`, `/api/arboles`). |
| `index.html` | Portada: juegos (Crónicas, Robot Alado 2.5D) con botones Jugar/Editar y herramientas. |
| `editor.html` + `js/editor.js` | Editor visual completo de escenarios 3D (con Estudio de Pueblos integrado). |
| `rendimiento.html` + `js/rendimiento.js` | Prueba de rendimiento: recorre un mapa en las tres calidades y recomienda la que va fluida en ese dispositivo. |
| `visor.html` + `js/visor.js` | Visor independiente con cámaras, ajustes y Modo Prueba. |
| `js/api.js` | Fachada unificada **`window.MundoAPI`** expuesta en Editor y Visor. |
| `js/escenario-core.js` | Núcleo puro (navegador y Node): terreno, biomas, pinceles, caminos, tipos de elementos, catálogo `CASAS_PUEBLO`, plantillas, serialización `.escenario.json`. |
| `js/casas-pueblo-3d.js` | Constructor 3D de las 15 casas individuales del Creador de Pueblos (GLB con variantes y texturas PBR, cabañas artesanales de madera y arquitectura de piedra con cimiento). |
| `js/escena-3d.js` | Motor de renderizado Three.js, registro de dibujos, iluminación, sombras y gestión de presupuesto WebGL. |
| `js/accidentes-geo.js` | Constructores 3D de cuevas, puertas PBR, puentes colgantes, cascadas, ríos con rápidos, lava/fumarolas, arcos, ruinas, fauna, portales, cofres, monolitos y molinos. |
| `js/arboles-ez.js` | Motor procedural EZ-Tree (8 especies con texturas fotográficas PBR 1K en `assets/arboles/` + floración, 4 variantes de ramificación por especie y doble LOD). |
| `js/vegetacion.js` | Instanciación GPU, LOD 3 niveles, impostores de 8 ángulos y viento para árboles `.glb` y `EZ-Tree`. |
| `js/unir-piezas.js` | Une las piezas quietas de cada objeto (puertas, cuevas, molinos…) que comparten material: menos órdenes de dibujo sin cambiar la imagen. |
| `js/pradera.js` + `js/pradera-atlas.js` | Pradera orgánica con selección de especies automáticas (`praderaAuto`), flores en racimos, juncos y sotobosque. |
| `js/matorral-desierto.js` + `js/saguaro.js` | Cactus y matorral del desierto con el atlas de fotos de `assets/desierto/`, y saguaro 3D con piel texturizada. |
| `js/fotorrealismo.js` + `js/postprocesado.js` | 5 pilares de fotorrealismo, Poly Haven 2K, CSM, Bloom, SSAO y comparador dividido. |
| `js/mundo-sdk.js` + `js/modo-prueba.js` | SDK físico/colisiones/triggers y controlador jugable a pie y en vehículo 4×4. |
| `js/agua.js`, `js/cielo-dinamico.js`, `js/clima.js`, `js/audio-mundo.js` | Agua reflectante, cielo dinámico HDR, partículas climáticas y sonido procedural. |
| `js/almacen.js` | Persistencia local en IndexedDB (escenarios y modelos `.glb`). |
| `juego-25d.html` + `js/juego25d/juego.js` | Juego de plataformas 2.5D: bucle, reglas, cámara lateral, HUD y entrada (teclado, táctil y mando). |
| `js/plataformas-25d.js` | Plantilla `plataformas_25d` (nivel *Valle del Robot*) y `extraerMundo2D()`, que convierte el escenario en el mundo 2D del juego (suelo, plataformas, agua, puentes y cuevas). |
| `js/plataformas-25d-rio.js` | Plantilla `plataformas_25d_rio` (nivel 2, *Río de las Cascadas*). |
| `js/plataformas-25d-ocaso.js` | Plantilla `plataformas_25d_ocaso` (nivel 3, *Ruinas del Ocaso*). |
| `js/plataformas-25d-cumbres.js` | Plantilla `plataformas_25d_cumbres` (nivel 4, *Cumbres Heladas*, bioma nevado). |
| `js/juego25d/fisica.mjs` | Física 2D de plataformas, pura y probada en Node. |
| `js/juego25d/jugador.js`, `efectos.js`, `sonidos.js` | Robot GLB con sus animaciones, partículas y sonido sintetizado. |
| `docs/API.md` | Documentación completa de `window.MundoAPI`, `Escenario`, `MundoSDK`, `EZ-Tree` y endpoints REST. |
| `docs/FORMATO-ESCENARIO.md` | Especificación del formato `.escenario.json`. |

---

## Arranque, pruebas y uso rápido de la API

```bash
npm install
npm start        # http://localhost:3000 (Editor en /, Visor en /visor.html, juego 2.5D en /juego-25d.html, API en /api/capacidades)
npm test         # Pruebas del núcleo, plataformas, relieve y circuitos
```

Desde la consola del navegador (en el Editor o el Visor):
```js
MundoAPI.capacidades();
MundoAPI.elementos.crear('arbol', 4, 48, { especie: 'cerezo', alto: 12 });
MundoAPI.elementos.crear('arbol', -4, 48, { especie: 'almendro', alto: 9.8 });
MundoAPI.terreno.configurarPraderaAuto({ hierba: true, flores: true, hierbaAlta: false });
```

Consulta la referencia completa en **[`docs/API.md`](docs/API.md)** y **[`docs/FORMATO-ESCENARIO.md`](docs/FORMATO-ESCENARIO.md)**.

---

## Configurar la API de Gemini directamente en GitHub

La clave `GEMINI_API_KEY` se lee **siempre en el servidor (`server.js`)** mediante `@google/genai` y nunca se guarda en el repositorio (`.env` está en `.gitignore`). Puedes configurarla directamente desde GitHub según cómo ejecutes el proyecto:

1. **GitHub Codespaces (listo con `.devcontainer/devcontainer.json`)**:
   - En tu repositorio de GitHub ve a **Settings → Secrets and variables → Codespaces → New repository secret**.
   - Crea el secreto `GEMINI_API_KEY` con tu clave de Gemini y abre un Codespace: `npm start` la detectará automáticamente.
2. **Despliegue de `server.js` desde GitHub (Cloud Run, Render, Railway, Fly.io) o local**:
   - Define el secreto `GEMINI_API_KEY` en **Settings → Secrets and variables → Actions** (o en las variables de entorno de tu plataforma conectada al repo), o crea un `.env` local a partir de `.env.example`.
3. **GitHub Pages (estático, mediante `.github/workflows/deploy-pages.yml`)**:
   - Al subir a `main`, el workflow ejecuta `npm run empaquetar` (`tools/empaquetar.mjs`): junta y comprime el código en `_site/` y publica esa carpeta. Para verla en local: `npm run empaquetar` y sirve `_site/` con cualquier servidor estático.
   - GitHub Pages no ejecuta Node.js y por seguridad no debe llevar `GEMINI_API_KEY` en archivos públicos.
   - Puedes usar el modo **Puente JSON (Sin API / 0 €)** sin servidor, o crear en GitHub la variable pública **Settings → Secrets and variables → Actions → Variables → `AI_API_BASE_URL`** apuntando a tu instancia desplegada de `server.js` (donde vive `GEMINI_API_KEY` con `AI_CORS_ORIGIN=https://<tu-usuario>.github.io`).

