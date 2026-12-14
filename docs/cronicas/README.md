# Crónicas del Umbral Roto — Modo Aventura

Action-RPG en tercera persona construido sobre el motor de Mundos 3D. El mapa se genera con
`window.WorldAPI.loadBlueprint()` a partir de [`mundos/cronicas-umbral-roto.blueprint.json`](../../mundos/cronicas-umbral-roto.blueprint.json)
(512 m × 512 m) y sigue siendo un escenario normal del editor, exportable a `.escenario.json`.

## Cómo jugar

1. `npm run dev` y abre `http://localhost:3000/`.
2. Pulsa **⚔️ Jugar Aventura** (primer botón de la barra superior). El reino se genera y aparece la pantalla de título sobre una panorámica en vivo.
3. **Comenzar la travesía** (o **Continuar** si hay una partida guardada). El primer clic sobre la vista captura el ratón.
4. Para volver al editor: botón **✕ Editor** (arriba a la derecha) o **Esc → Guardar y volver al editor**. Se reabre el escenario que tenías abierto.

## Controles

| Tecla | Acción |
|---|---|
| W A S D / flechas | Moverse (relativo a la cámara) |
| Shift | Correr (gasta estamina) |
| Espacio | Saltar |
| Alt / Ctrl | Esquiva con invulnerabilidad (i-frames de 0,36 s). Se recomienda Alt: algunos navegadores reservan Ctrl+W |
| Clic izquierdo | Combo de espada rúnica de 3 golpes (el 3.º es una estocada fuerte). Un tajo bien medido devuelve los orbes de los acólitos |
| Clic derecho | Lanza Arcana: daño a distancia, interrumpe los casteos y activa puzles (tótems, cristales, braseros) |
| Tab / clic central | Fijar objetivo |
| Q | Sobrecarga Rúnica (con la esencia llena): onda expansiva y daño ×1,85 durante 9 s |
| R | Vial de Éter (+48 de vida, 3 cargas; se rellenan en las hogueras) |
| E | Interactuar: hogueras (descansar, guardar, viaje rápido), cofres, tótems, pedestal, braseros |
| V | Primera / tercera persona |
| Rueda | Distancia de la cámara |
| M | Silenciar el audio |
| Esc | Pausa |

## Progresión

- **Sello del Bosque** (oeste): gira los tres tótems (E o Lanza) hasta que el haz recorra los tres y llegue al santuario.
- **Sello de la Cascada** (este): toca el pedestal junto al lago, memoriza la melodía de los cristales y dispárales con la Lanza en el mismo orden antes de que se disipe.
- **Sello del Bastión** (noroeste): enciende los tres Braseros del Juramento de la rampa y la fortaleza, defendidos por centinelas.
- Cada sello lanza una cinemática con un pilar de luz que forma un arco hacia el Portal Norte. Con los tres se disuelven las barreras del Arco de los Titanes y de la cumbre.
- **Guardián Colosal del Umbral** (cumbre): barrido, golpe sísmico (salta o esquiva la onda) y aplastamiento. Al 50 % de vida, `WorldAPI.patch()` cambia el cielo a tormenta, el jefe se protege con un escudo y hay que destruir 3 Cristales de Enlace. La victoria aplica otro `patch()` con un amanecer dorado.
- 3 cofres con reliquias: Corazón de Granito (+25 de vida), Aliento del Viento (+25 de estamina) y Filo del Alba (+20 % de daño).
- Autoguardado en `localStorage` (`cronicas-umbral-roto.v1`) cada 25 s, en hogueras, sellos y cofres.

## Arquitectura (`js/aventura/`)

| Módulo | Responsabilidad |
|---|---|
| `estado.js` | Lógica pura (sin Three.js ni DOM): estadísticas, daño, Sobrecarga, viales, puzles y guardado. Probado en `test/aventura-estado.test.js` |
| `audio.js` | Web Audio procedural: viento, pads, tajos, impactos, cristales, rugidos, fanfarria |
| `vfx.js` | Partículas en pool, estelas, telegrafiados, ondas, pilares de los sellos, barreras rúnicas, haces |
| `jugador.js` | Caballero procedural, física con `MundoSDK.resolverCapsula` (colisiones reales) y cámara de hombro con cinemáticas |
| `enemigos.js` | Centinelas, acólitos y el Guardián Colosal con ataques telegrafiados |
| `mundo.js` | Capa jugable sobre los POIs del Blueprint (por `_bpId`): puzles, hogueras, cofres, barreras, arena y cristales de enlace |
| `hud.js` | HUD DOM (`css/aventura.css`): título, brújula con marcadores, barras, sellos, avisos, paneles |
| `aventura.js` | Orquestador: carga, entrada, combate, jefe, cinemáticas, guardado, salida limpia |

El editor solo conoce el botón y el gancho del bucle (`js/editor.js`). El módulo se importa bajo demanda y, al salir,
libera geometrías, materiales, partículas y audio, devuelve la cámara y la órbita y reabre el escenario anterior.
Las luces decorativas del juego son halos y llamas emisivas, no `PointLight`: así no cambia el número de luces de la
escena ni se recompilan todos los materiales cuando aparecen o mueren enemigos.

## Capturas

| | |
|---|---|
| ![Título](capturas/fase3-01-titulo.jpg) | ![Combate](capturas/fase3-03-combate.jpg) |
| Pantalla de título sobre la panorámica en vivo | Combate con objetivo fijado contra un Centinela |
| ![Sello](capturas/fase3-05-sello-cinematica.jpg) | ![Jefe](capturas/fase3-06-jefe.jpg) |
| Cinemática del Sello del Bastión | Guardián Colosal: aplastamiento telegrafiado |
| ![Fase 2](capturas/fase3-07-jefe-fase2.jpg) | ![Victoria](capturas/fase3-08-victoria.jpg) |
| Fase 2: tormenta vía `WorldAPI.patch()` y escudo | Victoria |

Vistas de auditoría del mapa (`captureViews`): [hero](capturas/fase2-hero.jpg), [aerial](capturas/fase2-aerial.jpg), [walk_start](capturas/fase2-walk_start.jpg).

Las capturas de juego salen de una partida automatizada en Chromium sin GPU (SwiftShader, sin bloom). Para que el
render por software cupiese en memoria se ocultó la hierba de pradera *solo en esa prueba*; en el juego real la hierba
está activa. Con GPU real el bloom hace brillar runas, pilares y barreras.
