# AGENTS.md — Guía para agentes de programación (Antigravity / IA)

## 1. Resumen del proyecto

**Mundos 3D · Creador y Visor de Escenarios** es un motor y editor 3D WebGL basado en **Three.js** (módulos ES servidos por Express sin paso de empaquetado), con materiales PBR 2K (Poly Haven + texturas locales), sombras en cascada (**CSM**), iluminación IBL (`PMREM`), niebla exponencial sincronizada con el horizonte (`FogExp2`), postprocesado opcional (`UnrealBloom` / `SSAO`), modos de cámara **Órbita**, **Vuelo** y **Paseo** (más Modo Prueba a pie y 4×4 con colisiones reales), exportación/importación estándar en formato **`.escenario.json`** y capa programática global **`window.WorldAPI`**.

Todo escenario generado con `window.WorldAPI` se convierte en un escenario normal del editor (editable a mano, explorable con colisiones y exportable a `.escenario.json`).

---

## 2. Cómo arrancar y verificar

Comandos reales definidos en `package.json`:

```bash
npm install      # Instala dependencias (express, @dgreenheck/ez-tree, @google/genai)
npm run dev      # Arranca server.js en http://0.0.0.0:3000 (equivalente a npm start)
npm run build    # Verifica sintaxis del servidor (node --check server.js)
npm run lint     # Verificación rápida (node --check server.js)
npm test         # Ejecuta la batería de tests del núcleo (node --test test/*.test.js)
npm run empaquetar  # Genera _site/, la web comprimida que se publica en GitHub Pages (no hace falta para desarrollar)
```

- **Puerto exacto:** `3000` (`PORT` configurable por variable de entorno).
- **Prueba en móvil / tablet en red local:** `server.js` enlaza en `HOST = '0.0.0.0'` por defecto, así que basta abrir `http://<IP-local>:3000` desde otro dispositivo en la misma Wi-Fi (si en algún entorno se arranca con Vite u otro dev server, añadir `--host` para exponerlo en la red local).
- **Rutas principales:**
  - Portada (juegos y herramientas): `http://localhost:3000/` (`index.html`)
  - Editor: `http://localhost:3000/editor.html` (`editor.html`; admite `?id=`, `?plantilla=<id>` y `?blueprint=<ruta .json>`)
  - Visor: `http://localhost:3000/visor.html`
  - Prueba de rendimiento: `http://localhost:3000/rendimiento.html` (`?blueprint=<ruta .json>` o `?id=`): recorre un mapa en Baja, Media y Alta y recomienda calidad. `js/rendimiento.js` (página) y `js/rendimiento-nucleo.js` (cuentas, niveles y recorrido, sin DOM). Si cambias `NIVELES` en `apps/cronicas/js/calidad.js`, cambia también `NIVELES_PRUEBA`. Al terminar guarda la calidad en el navegador: **en un juego, empieza con `calidadDispositivo({ tactil, mapa })`** (`js/calidad-dispositivo.js`) o con `crearMundo({ calidad: 'auto' })`, y respeta siempre lo que el jugador elija en el menú.
  - Descubrimiento REST: `GET /api/info` y `GET /api/capacidades`
- **Recarga de cambios:** los archivos en `js/` son módulos ES directos; tras editar código fuente, recarga la pestaña del navegador (o espera la recarga automática si usas un servidor con HMR/Vite). Si modificas `server.js`, reinicia el proceso Node.

---

## 3. Mapa rápido de archivos clave

- **`window.WorldAPI` y traductor de Blueprints:**
  - `js/world-api.js` — definición completa de `window.WorldAPI` (`getBlueprintSchema`, `loadBlueprint`, `patch`, `getCurrentBlueprint`, `setCamera`, `captureViews`, `getSceneReport`, `registerSkyboxPreset`), registro interno `SKYBOX_PRESETS`, mapa de biomas/rocas/zonas, nivelado de bases, snapping al terreno y trazado de caminos entre POIs.
  - `js/api.js` — fachada global `window.MundoAPI` (control fino de elementos, terreno, cámaras y utilidades) que conecta `window.WorldAPI` tanto en `js/editor.js` como en `js/visor.js`.
  - `js/ia-modal.js` — interfaz del modal «✨ Generar con IA» (pestaña automática Gemini API y pestaña Puente JSON 0 €) consumiendo exclusivamente `window.WorldAPI`.
  - `mundos/` — carpeta de Blueprints guardados y plantilla de referencia (`mundos/ejemplo-pandora.blueprint.json`).
- **Constructores de POIs y trazador de caminos:**
  - `js/accidentes-geo.js` — fachada unificada de constructores 3D de accidentes geográficos y POIs.
  - `js/geo/arcos-puertas.js` — `stone_arch` (`arco_roca`) y `gate` (`puerta_monumental`).
  - `js/geo/ruinas-monumentos.js` — `fountain`, `totem`, `monolith`, `guardian_statue`, `stone_circle` (`monolito`), `shrine`, `ruin`, `watchtower` (`ruina`) y `windmill`/`waterwheel` (`molino`).
  - `js/geo/agua.js` — `waterfall` (`cascada`) y rápidos de río.
  - `js/geo/cuevas.js` — `cave` (`cueva` multibóveda).
  - `js/geo/interactivos-fauna.js` — `portal` (`portal_magico`), `chest` (`cofre_tesoro`), `crystals` (`cristal_magico`) y fauna.
  - `js/geo/puentes.js` — `bridge` (`puente_colgante` y viaductos).
  - `js/geo/fuego.js` — `campfire` (`hoguera`), antorchas y lava.
  - `js/geo/plantas-weeds.js` — `garden` y `flower_meadow` (`plantio`): huertos, jardines, girasoles, helechales, humedales y praderas de flores con la geometría de WeedsJS (copia local en `js/vendor/weedsjs/`, solo `weedsjs/geometry`, compatible con `WebGLRenderer`).
  - `js/geo/afloramientos.js` — `outcrop` (`afloramiento`): paredes, repisas, pilares y abrigos de arenisca, caliza, granito y arenisca de Gohrisch con piedras caídas, generados con GeoloJS (copia local en `js/vendor/geolojs/`, en un worker; sin WebGPU) y pintados con las fotos de `js/rocas.js`.
  - `js/geo/construcciones.js` — `structure` (`construccion`): catálogo de 27 construcciones de KonstruktJS (copia local en `js/vendor/konstruktjs/`, MIT, sin WebGPU) — vallas, muros, puentes (de piedra, cubierto, colgante, pasarela, pasaderas) y jardín (pérgola, cenador, templete, invernadero, laberinto…). El catálogo `CONSTRUCCIONES` está en `js/escenario-core.js`. Se adaptan al terreno y al agua, chocan (OBB de cada pieza) y sus tableros, peldaños y suelos se pisan (`forma: 'superficie'` en `js/mundo-sdk.js`).
  - `js/casas-pueblo-3d.js`, `js/pueblos3d.js` — `house` (`casa_pueblo`) y `village_cluster` (`pueblo`). En un pueblo amurallado, `props: { roadGates: true }` (`puertasCaminos`) gira la muralla y abre las puertas donde llegan los `paths` del mapa; sin él, un camino puede acabar contra un torreón.
  - `js/asset-registry.js` — modelos CC0. Los del catálogo (`MODELOS_LOCALES`) se leen de `assets/models/cc0/`; si añades uno, ejecuta `node tools/preparar-modelos-cc0.mjs`. Los demás se descargan de Poly Haven. **Un modelo que se repite mucho tiene que ser ligero**: ponlo en `LIGEROS` de esa herramienta o pásalo por `node tools/aligerar-glb.mjs <archivo.glb> <triángulos>` (la farola de los pueblos bajó de 30 000 a 5 000). Con un tercer número guarda además una versión mínima solo para su sombra (`SOMBRA` en la herramienta).
  - `js/pieza-sencilla.js` — una geometría con dos versiones en el mismo índice, completa y sencilla: `sombraSencilla(malla)` proyecta la sombra con la sencilla. La usan la hierba y las flores (también a más de `DETALLE` metros) y los modelos del catálogo que la traen (`extras.sombra`). Si recorres `geometry.index` de una de estas mallas, respeta `drawRange`.
  - `js/farolas.js` — farolas y faroles que se encienden solos al anochecer (cristal que brilla, halo y, en los pueblos, charco de luz y ventanas): `Escena3D.setHora` ajusta `setLuzFaroles` y `setLuzPueblos`. Un farol nuevo del catálogo funciona si su cristal se llama `…_glass` (transparente) y su bombilla `…_bulb`. No son luces de Three.js: no gastan `maxLuces`.
  - `js/unir-piezas.js` — `unirPiezas(raiz)`: al construir un elemento de `TIPOS_UNIBLES`, `Escena3D` une las mallas quietas que comparten material (menos órdenes de dibujo, misma imagen). **Si un constructor anima una malla o un grupo** (lo mueve, gira, escala u oculta), márcalo con `userData.movil = true`; si no, quedará soldado al resto. Los materiales con `onBeforeCompile` solo se unen con `material.userData.unible = true` (su shader no debe usar la posición local). Se desactiva con `escena.o.unirPiezas = false`.
  - `js/recorte-lejano.js` — con `recorteLejano: true` (activo en `js/runtime.js`; no en el editor ni en el visor) `Escena3D` deja de dibujar las piezas que por distancia ocupan unos píxeles. Un personaje u objeto móvil se apunta con `userData.recorte = { radio, alto, distancia }` en su grupo (`distancia` en metros, o por perfil) y se oculta entero lejos o fuera de cuadro: hazlo siempre con mallas de esqueleto y `frustumCulled = false`. Usa `layers`, no `visible`. Para que una pieza no se oculte nunca: `userData.sinRecorte = true`.
  - Sombras (`Escena3D.render` y `SistemaSombrasCascada.turnoSombras`): los mapas se calculan una vez por fotograma aunque la escena se dibuje varias (SSAO, agua realista); fuera del editor la cascada media se rehace 1 de cada 3 fotogramas y la lejana 1 de cada 9. Cada luz puntual cuesta en todos los píxeles: `maxLuces` (opción de `crearMundo` / `escena.o`) limita cuántas hay a la vez.
  - No guardes texturas ni materiales en `userData` de un material como propiedad normal: `Material.clone()` lo pasa a JSON y convierte cada imagen a texto. Hazla no enumerable, como `pbrInfo` y `pbrSet` en `js/fotorrealismo.js`.
  - `js/resolucion-dinamica.js` — con `resolucionDinamica: { objetivo, minima }` (opción de `crearMundo` / `escena.o`; apagada por defecto) `Escena3D` baja el `pixelRatio` si no se llega a los FPS objetivo y lo recupera cuando sobra. No llames a `renderer.setPixelRatio` por tu cuenta en una app que la use.
  - `js/escenario-core.js` — núcleo de datos, rejilla de alturas, biomas, trazador y suavizado de caminos (`caminos`) y serialización `.escenario.json`.
- **Publicación (`tools/empaquetar.mjs`):** en desarrollo `js/` se sirve en módulos sueltos; al publicar, el workflow de Pages ejecuta `npm run empaquetar`, que junta con esbuild los módulos de cada página en `_site/paquete/` (three incluido, sin CDN), reduce cada worker a un archivo y comprime el resto. No toca las fuentes. Al escribir código del motor:
  - Rutas a recursos: relativas a la página (`assets/…`, con `rutaMundos`) o `new URL('./x', import.meta.url)`; ambas siguen valiendo empaquetadas.
  - Workers: siempre `new Worker(new URL('./x.js', import.meta.url), { type: 'module' })`, para que el empaquetador los encuentre.
  - Los módulos que se inyectan en marcha se leen de `SCRIPTS` en `js/pueblos3d.js`. Una lista nueva en otro archivo hay que añadirla a `modulosInyectados()`.
  - Si actualizas three, cambia a la vez el `importmap` de las páginas y `devDependencies.three` (el empaquetador falla si no coinciden).
- **Terreno, materiales PBR, vegetación y skyboxes:**
  - `js/suelos.js` descarga al principio solo las capas de suelo básicas (`CAPAS_BASE`); el resto (nieve, arena, hielo, otras rocas…) llega con `suelos.pedirCapas(indices)` cuando la mezcla del terreno, un camino o un acantilado las usa. Si un shader nuevo muestrea una capa fija, añádela a `CAPAS_BASE`. Las celdas del atlas (`assets/terreno/celda-NN.webp`) se sacan con `node tools/preparar-celdas-suelo.mjs`.
  - `js/suelos.js` — malla 3D del terreno, shader triplanar, mezcla de piedra/musgo por pendiente y micro-relieve en caminos de tierra.
  - Praderas y colinas lejanas (bloque «Praderas y colinas» de `materialTerreno` en `js/suelos.js`): el suelo de hierba lleva manchas de pasto seco y frondoso, y desde unos 70 m matas pintadas que continúan las de `js/pradera.js` (`uMatas`, según `terreno.hierbaAuto`). Las matas pintadas se apagan vistas desde arriba y en calidad `baja`. Si cambias el alcance de la hierba, ajusta esas distancias.
  - `js/montes-borde.js` — colinas o montañas que cierran el mapa (`terreno.bordes`: `colinas` | `montanas`; WorldAPI `mapEdge`, `mountains` por defecto en los Blueprints). Un anillo fuera del mapa, con el material del terreno, que nace a la altura del borde; `Escena3D._montesAlDia` lo rehace cuando cambia el borde del relieve o el agua. Se oculta si la cámara sale del mapa. Sus árboles (`terreno.arbolesBorde`, WorldAPI `edgeTrees`; `sitiosLadera`) los dibuja `js/vegetacion.js` con las especies de los bosques del mapa. No choca: el límite lo pone `resolverCapsula`.
  - `js/rocas.js` — formaciones rocosas y acantilados (`caliza_estratificada`, `granito_anguloso`, `basalto_columnar`, `volcanica_obsidiana`).
  - `js/pbr-locales.js`, `js/pbr-relieve.js`, `js/texturas-lib.js`, `js/fotorrealismo.js` — carga y caché de texturas PBR (locales en `assets/terreno/`, `assets/rocas/`, `assets/texturas/` y Poly Haven 2K), CSM, IBL y 5 pilares.
  - `js/vegetacion.js`, `js/arboles-ez.js`, `js/pradera.js`, `js/matorral-ladera.js`, `js/matorral-desierto.js` — bosques instanciados, wrap lighting en copas, matorral de transición en laderas y pradera orgánica.
  - Copas de los árboles (`js/vegetacion.js`): el shader de las hojas (`OPACIDAD_COPA`, `LUZ_CIELO_COPA`, mandos en `COPA`) mantiene la copa llena al alejarse y evita que el cielo la tiña de azul. `FOTO` es la luz de la foto que se usa de lejos: si cambias el sombreado cercano, iguálala. Tono de una especie: `tinteCopa` en `ARBOLES_GLB` (`js/escenario-core.js`).
  - Sombra de los árboles lejanos (y de todos en calidad `baja`): `Vegetacion._pintarSombras` dibuja la huella de las copas en una textura (`vegetacion.sombras`) y `materialTerreno` oscurece el suelo con ella donde ya no hay sombra real. Sale sola para todo lo que pase por `vegetacion.registrar`.
  - `js/pradera.js` (con `js/pradera-atlas.js`) dibuja la hierba en lotes anclados al mundo (32 m cerca, 64 m lejos) que cámara y sombras descartan por separado. Cada mata 3D se parte en base y detalle: el detalle solo se dibuja cerca (`DETALLE`) y no da sombra; las sombras de hierba llegan hasta `SOMBRA` metros y saltan la cascada lejana. Son los tres mandos si hay que ganar rendimiento o densidad. Los claros se rellenan con mata corta (`camino`) hasta `RELLENO` metros. El color de las briznas está en `COLOR_BRIZNA` (`js/pradera-atlas.js`), en lineal y a juego con el césped de `js/suelos.js`: si cambias uno, mira el otro.
  - Cada mata de hierba sale distinta en el propio shader (`bloqueDesplazamientoViento` en `js/pradera-atlas.js`): abre, gira, estira y tiñe cada brizna alrededor de su raíz (`aRaiz`) según el sitio. No hacen falta más geometrías para dar variedad.
  - `js/plantas-silvestres.js` — plantas de WeedsJS mezcladas con la hierba según el lugar (`LUGARES`: bosque, orilla, pradera, seco, camino). Salen solas donde hay hierba automática; cantidad en `terreno.plantasSilvestres` (0–1, por defecto 0,6; WorldAPI `wildPlants`). Mandos de rendimiento: `RADIO`, `CERCA`, `TUPIDO` y `TOPE`. Antes de añadir una especie mira sus triángulos en el nivel `far`: si pasa de 2000, ponla en `PESADAS`.
  - `js/mapa-ilustrado.js` — `dibujarMapa(Escenario, esc, { ancho, centro, lado })`: mapa tipo pergamino del mundo para enseñar al jugador (relieve, agua, caminos, bosques, pueblos). Devuelve `{ canvas, aMapa(x, z), aMundo(u, v) }`; los marcadores los pone la app encima (`apps/cronicas/js/mapa.js`). Tarda unas décimas: dibújalo una vez.
  - `js/animales.js` — animales de tierra (tipo `animales`): 26 especies de animaJS (catálogo `ANIMALES` en `js/escenario-core.js`, modelos en `assets/models/animales/`). **Para dar vida a un mundo pon `wildlife: true` (o 0–1) en el Blueprint**: `js/world-fauna.js` reparte manadas según bioma y lugar y las deja como POIs sueltos. Para un sitio concreto, POI `type: "wildlife"` con `species`, `count` y `radius`. En un juego, llama cada fotograma a `escena.espantarAnimales(quien, pos, { fuerza })` para que huyan. Los depredadores (`caza` en el catálogo) persiguen de vez en cuando a sus presas (`hunt: false` lo evita). Para animales que maneja el juego (un compañero, un rebaño que te sigue, una presa) usa `escena.animales`: `soltar`, `guiar`, `gesto`, `cerca`, `asustar`, `acosar`, `abatir`; están al principio de `js/animales.js` y `apps/cronicas/js/pastoreo.js` es un ejemplo. Otra especie: `tools/animales/hornear.mjs` y una entrada en `ANIMALES`.
  - `js/hierba-pisada.js` — la hierba, las plantas silvestres y los plantíos (`HUELLAS`) se tumban bajo quien pasa y se levantan solos. **En un juego, llama cada fotograma a `escena.pisarHierba(quien, pos, { radio })`** por cada personaje o rueda (ya lo hacen el Modo Prueba, el paseo del visor, Crónicas y el 2.5D). La altura de la hierba: `terreno.hierbaAlto` (mapa) y `terreno.alturaHierba` (pintada), en WorldAPI `grassHeight` y `paint[].height`.
  - `js/navegacion.js` — personajes que encuentran solos el camino (navcat, copia local en `js/vendor/navcat/`, MIT, sin WebGPU). `new Navegacion(mundo.sdk)`, `await nav.construir({ centro })` en la carga (en un worker, 1–3 s en un mapa de 512 m) y luego `nav.ruta(desde, hasta)` o `nav.agente({ x, z, velocidad })` + `a.irA(x, z)` + `nav.actualizar(dt)` cada fotograma. Si el juego ya mueve a sus personajes: `nav.guiar(quien, pos, destino)` da el punto al que ir ahora y `nav.sujetar(pos, antes)`, tras moverlos, no deja que entren en muros ni en el agua (ejemplo: `_mover` y `_sujetar` en `apps/cronicas/js/enemigos.js`). **En un juego, úsalo para enemigos, vecinos y compañeros en vez de ir en línea recta.** Con un `radio` mayor que 0,4 se cierran puertas y pasos estrechos de los pueblos. La malla sale de los colisionadores de `js/mundo-sdk.js` (`js/navegacion-malla.js`), así que solo rodea lo que también frena al jugador: los árboles de un `bosque` no chocan. Los pueblos y construcciones nuevos los recoge sola; tras abrir una puerta (`desactivado`) llama a `nav.rehacer()`. Si añades una `forma` de colisionador que se pise, añádela a `MundoSDK.alturaSobre`.
  - `js/habitantes.js` — **gente que da vida a un pueblo**: `new Habitantes({ scene, escena, alturaEn })`, `gente.nav = nav` (la `Navegacion` del juego), `gente.poner({ id, datos, sitios, casa, papel })` y `gente.actualizar(dt, { pos, camara, noche, peligros })` cada fotograma (ya llama a `nav.actualizar`: no lo llames tú otra vez). Pasean, charlan, montan guardia, saludan, se recogen de noche y huyen de los peligros. Un sitio con `oficio: 'yunque'` pone un yunque y a quien va, a martillar; `trasnocha: true` lo deja en la calle de noche; `al: { golpe, charla }` avisa para ponerle sonido. Se animan por código sobre los huesos de los modelos de `apps/cronicas/herramientas/aldeanos/`, con una malla ligera de lejos. Ejemplo: `apps/cronicas/js/ciudadanos.js` (quién, dónde y qué dice).
  - `js/sonido-lugares.js` — **sonidos con sitio en el mapa, sin archivos**: `new SonidoLugares(audioCtx, salida, { eco })`, `poner({ id, tipo, x, z, alcance, volumen })` para bucles (`agua`, `cascada`, `fuego`, `gentio`, `grillos`), `sonar('martillo' | 'campana', { x, z })` para golpes, `voz(texto, { quien, x, z, tono, garganta })` para murmurar un texto con su ritmo y sus vocales, y `actualizar({ x, z, rumbo })` cada fotograma. La síntesis está en `js/sonidos-sintesis.js` (funciones puras; un sonido nuevo va ahí) y corre en `js/sonidos-worker.js`. Ejemplo: `_actualizarSonidos` en `apps/cronicas/js/aventura.js`.
  - `js/ciclo-dia.js` — `new CicloDia(escena, { hora, luna, minutosDia, minutosNoche })` y `ciclo.actualizar(dt)`: día y noche para una app. Usa `escena.setHora(h, { suave: true })`, que solo rehace el reflejo del cielo cada cuarto de hora de juego. `esc.ambiente.luna` va de 0 a 1; hasta 2 aclara la noche para poder jugar.
  - `js/musica-generativa.js` — `new MusicaGenerativa(audioCtx, salida)`, `poner('calma' | 'noche' | 'combate' | 'jefe' | null)` y `actualizar()` cada fotograma: música compuesta en marcha, sin archivos.
  - `js/clima-allweather.js` — clima con AllWeatherJS (copia local en `js/vendor/allweatherjs/`, MIT, sin WebGPU): `ambiente.climaRealista` (lluvia, nieve y rayos que chocan con el suelo y respetan los techos; WorldAPI `atmosphere.realisticWeather`) y el cielo `volumetrico` (nubes 3D que siguen al clima y dan sombra al terreno; WorldAPI `skyboxPreset: 'volumetric_clouds'`). `js/clima-audio.js` sigue con el clima clásico y el audio.
  - `js/escena-3d.js` — motor de renderizado Three.js, sincronización de niebla exponencial (`FogExp2`), sol, cámaras y colisionadores.
  - `js/mar-oceanico.js` — «Mar oceánico» del agua general (`terreno.agua.oceano`; WorldAPI `water.ocean`): oleaje FFT de Ultra Water (copia local parcial en `js/vendor/ultrawater/`, MIT; necesita WebGL2 + `EXT_color_buffer_float`, si no, agua clásica) en una malla polar centrada en la cámara, con el material PBR del motor. Las olas son solo visuales: la física usa el nivel plano. `js/agua.js` sigue con ríos, lagos, láminas y el agua clásica.
  - Lagos en un Blueprint: excavan su vaso al cargar (`settleLakeBasin` en `js/world-api.js`). `waterDepth` fija los metros de agua en el centro y `keepCliffs: true` conserva las paredes que toquen (lago al pie de una cascada). `carveBasin: false` deja el relieve como esté: solo si ya trae el hueco, o el lago saldrá medio seco.
  - `js/lago-wateryjs.js` — «Agua realista» de los lagos (`lago.props.realista`; WorldAPI `lake.realistic`): WateryJS (copia local parcial en `js/vendor/wateryjs/`, MIT; solo WebGL2, sin WebGPU) dibuja la escena en su búfer y compone encima el agua con refracción, cáusticas, reflejos y vista bajo el agua. Se engancha en `PipelinePostprocesado.dibujarEscena` (`js/postprocesado.js`), con y sin EffectComposer. Máximo 4 lagos a la vez; sin WebGL2 con búferes en coma flotante, agua clásica. También dibuja **una** lámina libre, la más cercana a la cámara: la cascada con `cascada.props.realista` (WorldAPI `waterfall.realistic`; chorro en caída libre, necesita una pared casi vertical) o el tramo de río con `camino.realista` (WorldAPI `paths[].realistic`; rápidos de hasta 42 m, con pendiente suave y sin escalones). Donde el terreno no lo permite avisa en la consola y deja el agua clásica. `js/vendor/wateryjs/` lleva un cambio local en `profile.js` (ver su README).
  - `js/cielo-dinamico.js`, `js/cielo-foto.js`, `js/cielo-islas.js` — modos de cielo (`dinamico`, `foto`, `islas`, `procedural`; el modo `volumetrico` está en `js/clima-allweather.js`) usando los recursos locales de **`assets/cielos/`** (`dia.webp`, `atardecer.webp`, `noche.webp` y mapas PBR de islas flotantes en `assets/cielos/islas/`).
- **Runtime del motor y aplicaciones (`apps/`):** el motor solo crea y ejecuta mundos; las aplicaciones (juegos, recorridos…) viven aparte.
  - `js/runtime.js` — API para apps: `crearMundo({ contenedor })` devuelve `{ escena, camara, renderer, scene, esc, sdk, worldApi, cargarBlueprint(url|obj), cargarEscenario(url|json), alFotograma(fn), dibujar, preparar(), destruir() }`. Para cargar sin tirones: pon `mundo.dibujar = false` tras crearlo, `await mundo.preparar()` con la cámara ya en su sitio (termina los pueblos, compila los materiales y sube las texturas; `Escena3D.preparar`) y luego `mundo.dibujar = true`. Monta el renderer y `Escena3D` sin editor (no guarda en el almacén del usuario) y conecta `window.WorldAPI`.
  - Cada app en `apps/<nombre>/` con su `index.html` (importmap + scripts clásicos del motor + `<base href="../../">` para que el motor resuelva `assets/…`), sus módulos, CSS, mundo y tests (`apps/*/test/*.test.js`, incluidos en `npm test`).
  - El editor (`editor.html`, `js/editor.js`) y el visor no deben importar nada de `apps/`.
  - `apps/cronicas/` — Action-RPG «Crónicas del Umbral Roto» (ver `apps/cronicas/README.md`): `http://localhost:3000/apps/cronicas/`. Su mapa es `apps/cronicas/mundo/cronicas-umbral-roto.blueprint.json`; `apps/cronicas/js/mundo.js` localiza sus POIs por `_bpId`, así que si renombras ids del Blueprint actualiza también ese módulo. Sus fieras (`js/fieras.js`) son modelos de animaJS horneados con `tools/animales/hornear.mjs fieras`; el juego no carga esa biblioteca. Sus animales pacíficos son POIs `wildlife` del Blueprint. La historia (capítulos, pasos y qué abre cada Sello) está en `js/historia.js`: si añades un encargo o una prueba, enlázalo allí para que la guía lleve hasta él.

---

## 4. Flujo obligatorio para generar o editar mundos (navegador + `window.WorldAPI`)

Sigue siempre este protocolo paso a paso al crear o iterar un escenario:

1. **Arrancar y comprobar entorno:**
   - Ejecuta `npm run dev` y abre `http://localhost:3000/editor.html` en el navegador automatizado.
   - Comprueba que no hay errores de consola y que `typeof window.WorldAPI === 'object'` es `true`.
2. **Consultar el esquema vivo (nunca inventar IDs):**
   - Ejecuta `window.WorldAPI.getBlueprintSchema()` en la consola del navegador para leer los valores válidos actuales de `biome`, `skyboxPreset`, `rockStyle`, `terrain.preset`, `pois[].type`, `zone` y `paths[].style`.
   - Coordenadas en metros con el origen en el centro: `x` al este, `z` al sur; `rotation` 0 mira al sur y 90 al este.
   - **Para un mapa preciso, trabaja por fases** (relieve → agua → caminos → lugares principales → detalle y pintura) y mide antes de colocar:
     - `WorldAPI.surveyTerrain({ cells, center, size })`: mapa de alturas en texto, con agua, laderas y paredes.
     - `WorldAPI.probe({ x, z })`, `probe([puntos])` o `probe({ from, to, step })`: medidas exactas o perfil entre dos puntos.
     - `WorldAPI.findSites({ kind, near, within, … })`: explanadas (`flat`), paredes (`cliff`, con `rotation` y si admite cascada realista), orillas (`shore`), cimas (`summit`) y cauces suaves (`river`, con sus `points`).
     - `WorldAPI.captureMap({ center, size, grid })` o el preset `'map'` de `captureViews`: plano cenital con cuadrícula, curvas de nivel y los `id` de los objetos.
     - `paint` (en `loadBlueprint` y `patch`): suelo y vegetación en círculos, franjas o polígonos exactos. `terrainZones` en `patch` retoca el relieve sin rehacer el mundo.
     - El código está en `js/world-medicion.js`.
     - **Relieve desde una imagen** (`js/world-imagen.js`): `await WorldAPI.loadHeightImage(ruta, { min, max })` devuelve una zona `heightmap` para `terrain.zones` (blanco = `max`, negro = `min`); con `apply: true` la aplica al mundo actual.
     - **Avisos con arreglo** (`js/world-revision.js`): cada `warning` de `getSceneReport()` trae `at` y, si se puede, `fix`, listo para `WorldAPI.patch(w.fix)`. `captureMap` los numera en rojo.
     - **Caminos sin cuestas** (`js/world-rutas.js`): `route: "gentle"` en un `path` busca sola la ruta (rodea agua, paredes y objetos, y usa los puentes que ya haya); `findRoute({ from, to })` la calcula sin tocar nada y `patch({ updatePaths: [{ id, … }] })` cambia un camino sin rehacer los demás. Los caminos no deforman el suelo ya llano de los edificios (`basesLlanas`, `opts.bases` de `E.ajustarTerrenoACamino`).
     - **Dibujar y componer** (`js/world-composicion.js`): zonas `ridge`, `valley`, `coast`, `island` (con `points`) y `heightmap`; `relativeTo`/`front`/`left`/`faceTo` en un POI; `place` para repetir a lo largo de un camino, en corro o en cuadrícula; `type: "set"` para conjuntos prefabricados (`CONJUNTOS`) o propios (`sets`). Todo se convierte en POIs sueltos. Ejemplo: `mundos/puerto-de-la-cresta.blueprint.json` (guardado con `place` y `set` sin expandir, para que sirva de plantilla).
     - Ejemplo hecho así, con cascada y rápidos realistas, zonas en metros y pintura: `mundos/garganta-de-los-rapidos.blueprint.json`.
3. **Generar el mundo base:**
   - Ejecuta `const res = window.WorldAPI.loadBlueprint(blueprintJson)` y verifica que `res.ok === true`.
   - Puedes partir de `mundos/ejemplo-pandora.blueprint.json` como plantilla de referencia.
4. **Auditar combinando datos + visión (siempre ambos):**
   - Ejecuta `const report = window.WorldAPI.getSceneReport()` para inspeccionar `warnings`, pendientes de POIs, draw calls, triángulos y FPS medios.
   - Ejecuta `const views = await window.WorldAPI.captureViews(['hero', 'aerial', 'walk_start'])` para obtener las 3 vistas limpias sin UI (`dataUrl` en JPEG).
5. **Revisión visual obligatoria de las 3 capturas (`hero`, `aerial`, `walk_start`):**
   - Ningún POI flotando ni en pendientes extremas (`> 35°`, salvo `cave` o `waterfall` encajadas deliberadamente en acantilado).
   - Los `paths` no deben trepar por paredes casi verticales ni cortarse de forma antinatural.
   - Cada POI debe coincidir visualmente con su tipo (sin duplicados accidentales, solapamientos graves ni modelos equivocados).
   - La cámara `hero` (y `walk_start`) no debe estar tapada por árboles, follaje o rocas; las sombras en acantilados y copas no deben empastarse a negro puro.
   - Coherencia visual entre `skyboxPreset`, `fogDensity`, `timeOfDay`, `sunAzimuth`, `exposure` y `ambientLight`.
6. **Iterar con parches incrementales (2–3 pasadas máximo):**
   - Aplica mejoras rápidas sin regenerar el terreno usando `window.WorldAPI.patch(partialJson)` (atmósfera, luz, `skyboxPreset`, `rockStyle`, mover/escalar/rotar/añadir/eliminar POIs por `id` o reajustar `paths`), y vuelve a capturar y auditar.
   - Si detectas un bug real en un constructor de POI (`js/geo/*`), en `js/world-api.js` o en el trazador de caminos (`js/escenario-core.js`), corrige el código fuente, recarga la página (o espera la recarga automática de Vite si aplica) y vuelve a validar con `getSceneReport()` + `captureViews()`.
7. **Guardar el resultado en disco antes de terminar:**
   - Guarda el Blueprint final verificado (`window.WorldAPI.getCurrentBlueprint()`) en **`mundos/<nombre>.blueprint.json`**.

---

## 5. Reglas de seguridad del código

- **Compatibilidad intocable:** NO rompas nunca la exportación/importación `.escenario.json`, los controles del editor manual, los modos de cámara (**Órbita / Vuelo / Paseo / Modo Prueba**) ni los colisionadores.
- **Sin APIs de generación de imágenes de pago:** NO añadas llamadas a generadores de imágenes externos ni de pago. Usa los presets locales de `assets/cielos/` o registra nuevos presets locales mediante `window.WorldAPI.registerSkyboxPreset(id, { mode, texture, fogColor, horizonHeight })`.
- **Secretos:** Nunca guardes claves de API en el código ni en archivos commiteados (`.env` está en `.gitignore`; cualquier clave de Gemini se lee únicamente en `server.js` desde `process.env.GEMINI_API_KEY`).
- **Verificación tras editar código del motor:** Ejecuta siempre `npm run build` y `npm test` (y `node --check <archivo>` en los módulos ES modificados) tras cualquier cambio en el motor.
