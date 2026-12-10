# Juego de plataformas 2.5D · *Robot Alado*

`juego-25d.html` es un juego de plataformas de scroll lateral montado sobre el motor de Mundos 3D. El escenario
es un mundo 3D normal del motor (terreno, agua, cielo, árboles, pueblo, plataformas, peligros…), dibujado por
`Escena3D` como en el editor y el visor. El protagonista es el robot alado `glb/personajes/robot_alado.glb`.

```bash
npm start   # y abre http://localhost:3000/juego-25d.html
```

Hay dos niveles de serie, que se eligen en la portada o con `?nivel=`:

| Nivel | Plantilla | Qué tiene |
| --- | --- | --- |
| 1 · *Valle del Robot* | `plataformas_25d` (`js/plataformas-25d.js`) | Colinas, fosos, un lago, una meseta con troncos rodantes y péndulos, un cañón con corriente de aire. |
| 2 · *Río de las Cascadas* | `plataformas_25d_rio` (`js/plataformas-25d-rio.js`) | Pozas y un lago donde se **nada** (con peces), una garganta con **puente colgante** y cascada, una **cueva-túnel** que se recorre por dentro (con un abismo y su puente), la **Gran Cascada** con un géiser bajo el agua, un **río con puente de madera** y cinco cascadas. |

Al completar el nivel 1, el panel final ofrece **▶ Siguiente nivel**.

Parámetros de la URL:

| Parámetro | Efecto |
| --- | --- |
| `?nivel=1\|2` | Nivel de serie (1 por defecto). |
| `?jugar` | Empieza sin la portada. |
| `?id=<id>` | Juega un nivel guardado en el navegador (lo usa `🎮 Probar` del editor). |
| `?semilla=<n>` | Semilla de la plantilla (decoración). |
| `?calidad=baja\|media\|alta` | Calidad gráfica (en pantallas táctiles, `baja` por defecto). |
| `?debug` | Muestra posición, velocidad, apoyo y FPS. |

## Cómo se convierte un mundo 3D en un juego 2.5D

La idea es separar **lo que se ve** (3D, el motor de siempre) de **lo que se juega** (2D, en el plano X-Y):

1. **El nivel es un escenario normal.** La plantilla `plataformas_25d` (`js/plataformas-25d.js`) genera un
   escenario con todo el recorrido sobre un **carril** en `z = 0`: el terreno sigue un perfil lateral (subidas,
   bajadas, fosos, un lago, una meseta y un cañón), por delante cae a un lago y por detrás se funde con colinas
   y montañas. Encima coloca elementos del motor: plataformas, cajas, cilindros, setas trampolín, monedas, gemas,
   puntos de control, peligros (bichos, troncos rodantes, péndulos, pinchos), géiseres, corrientes de aire,
   carteles y la meta, y además decora el fondo con casas, árboles, bosques, rocas, un molino y una ruina.
2. **El escenario guarda su información de juego** en `esc.juego`
   (`{ tipo: 'plataformas_25d', carril, limites, agua, saltos, ids }`). Se guarda en el `.escenario.json` como
   cualquier otro dato.
3. **`extraerMundo2D(esc, Escenario)`** recorre los elementos que están en el carril (`|z| ≤ 1.5 m` o lo que
   ocupen en Z) y los convierte en un mundo 2D:
   - `plataforma` → plataforma de un solo sentido (se atraviesa desde abajo); si tiene `movimiento`, es móvil y
     lleva al robot.
   - `caja` y `cilindro` → bloques sólidos. Una `caja` con `props.sorpresa = n` suelta `n` monedas al golpearla
     desde abajo.
   - `trampolin` → seta que rebota (`impulso`).
   - `moneda`, `gema`, `checkpoint`, `meta`, `inicio`, `geiser`, `viento`, `cartel` y `peligro` → coleccionables,
     controles, impulsos y enemigos con las mismas propiedades que usa el editor.
   - El suelo es el propio terreno: `alturaEn(esc, x, 0)`. Es pisable si la pendiente es ≤ 1 (45°); más
     empinado hace de pared.
   - `agua` que cruza el carril → zona donde se **nada** (salvo con `props.nadable === false`, que es decorado).
   - `puente_colgante` (atravesando el carril a lo largo de X) y `puente` del catálogo → su tablero, curvo, en
     tramos pisables de un solo sentido.
   - `cueva` en el carril → su **techo** (bloques sólidos por arriba), sus **abismos** (el carril se hunde) y los
     tableros de los **puentes** que el motor pone sobre ellos. Lo calcula `cuevaEnCarril()` a partir de la espina
     de la cueva del motor (`calcularEspinaCueva`, `calcularPuentesCueva`).
4. **La física 2D** (`js/juego25d/fisica.mjs`) es pura y no depende de Three.js, así que se prueba en Node
   (`test/juego25d.test.js` y `test/juego25d-rio.test.js`): cajas AABB, salto variable, *coyote time* y salto en
   búfer, aceleración en pendientes, plataformas móviles, cabezazos a bloques, trampolines, géiseres, corrientes de
   aire, planeo, picado y **nado** (flotar, bucear, brazadas, salir del agua de un salto, géiseres bajo el agua).
5. **El juego** (`js/juego25d/juego.js`) une todo en un bucle: lee la entrada, avanza la física, aplica las
   reglas, mueve el robot 3D y la cámara lateral y llama a `escena.actualizar()` y `escena.render()`. Los peligros
   usan `Escenario.estadoPeligro(el, t)`, el mismo cálculo con el que el motor los anima, así que lo que se ve
   coincide con lo que hace daño.

### Agua y cuevas vistas en corte

Con la cámara de lado, el agua y las cuevas necesitan un corte, como en un dibujo de un hormiguero:

- **Pozas**: delante de cada lámina de agua del carril se dibuja una cara vertical translúcida que sigue el fondo
  (más oscura cuanto más hondo) y una línea de superficie con oleaje. El robot nadando o buceando, los peces y
  las monedas sumergidas se ven a través de ella, como en una pecera.
- **Cueva**: los materiales de la cueva se clonan con un plano de recorte (`clippingPlanes`) en `z = zCorte`, así
  que su pared de delante desaparece y se ve el interior. Lo pequeño que quedaba delante (antorchas, piedras) se
  oculta. Encima, un frente de roca con la misma piedra de la cueva tapa el macizo desde el techo hasta una cresta,
  y una repisa tapa el hueco que el motor abre en el terreno bajo la cueva. Dentro, `Escena3D` oscurece el cielo y
  el sol con la opción `profundidadCueva` (la cámara está fuera, así que la penumbra la marca el robot) y la cámara
  baja para mirar de frente bajo el techo.

### Cámara

Cámara en perspectiva en `+z`, mirando al carril, que es lo que da el efecto 2.5D (paralaje real del fondo y
profundidad). Se adelanta hacia donde corre el robot, se aleja un poco a gran velocidad, solo sube en el aire si
el robot sale de un margen (no se mueve con cada salto), baja la vista sobre fosos y lagos para que se vea el
agua y se acerca en la victoria. `escena.setFoco()` concentra el detalle (hierba, sombras) alrededor del robot.

### Sonido

Los efectos (salto, monedas, chapuzones, brazadas…) se sintetizan con Web Audio en `js/juego25d/sonidos.js`. Además
se activa el sonido ambiente del motor (`AudioEntorno` de `js/clima-audio.js`, el mismo del visor): el **rumor de
las cascadas**, más fuerte cuanto más cerca está el robot (la opción `posicionOyente` de `Escena3D` hace que se oiga
desde el robot y no desde la cámara, que está lejos, de lado), y un viento suave. `M` o 🔊 lo silencian todo.

### El robot

`js/juego25d/jugador.js` carga el GLB con el `GLTFLoader` del motor (Draco/Meshopt) y elige animación según el
estado de la física: `idle`, `walk`, `run`, `jump` (controlada a mano: subida, ápice y caída), `crouch`, `swim`
(nado y planeo con las alas), `aerial_plunge` (picado), `spin_slash` (ataque), `hit` y `victory`. Gira el cuerpo hacia
la dirección de la marcha, un poco hacia la cámara, y se aplasta al aterrizar.

## Reglas

- Pisa a los bichos o derríbalos con el ataque giratorio o un picado.
- Si te golpean **con monedas**, las pierdes (salen despedidas y puedes recoger algunas) y sigues. **Sin
  monedas**, pierdes una vida. Caer al agua también cuesta una vida.
- Cada 100 monedas, una vida extra. Hay 3 gemas escondidas en cada nivel. En el 1: sobre una seta, sobre unos
  bloques y en lo alto de una corriente de aire. En el 2: en el fondo del lago, en una repisa de la cueva y sobre
  el géiser del fondo de la Gran Poza.
- **En el agua** no se muere: se flota con el pecho fuera, `↓` bucea, `Espacio` da una brazada y, asomado, salta
  fuera del agua (hasta una orilla de ~2 m). Cuidado con los peces. Caer al río del fondo de una garganta o a un
  abismo sí cuesta una vida.
- Los arcos de control guardan el punto de reaparición. Al llegar a la meta se muestran el tiempo, las monedas,
  las gemas y los enemigos derribados; el mejor tiempo se guarda en el navegador.

## Controles

| Acción | Teclado | Mando |
| --- | --- | --- |
| Moverse | `←` `→` / `A` `D` | Cruceta / stick |
| Saltar (mantener: más alto) | `Espacio` / `↑` / `W` / `K` | A |
| Planear (en el aire, mantener) | `Espacio` | A |
| Correr | `Shift` / `L` | B / gatillos |
| Agacharse · picado en el aire · bucear | `↓` / `S` | Abajo |
| En el agua: brazada · salir de un salto (asomado) | `Espacio` | A |
| Ataque giratorio | `J` / `X` / `F` | X / Y |
| Pausa · sonido · reintentar | `P` / `Esc` · `M` · `R` | Start |

En pantallas táctiles aparecen botones en pantalla y un interruptor para correr.

## En el móvil

- Se juega en **horizontal**: en vertical sale un aviso para girar el móvil (con la opción de jugar igualmente).
  Al pulsar *Jugar*, en Android se pone en pantalla completa y se bloquea en horizontal; en iPhone basta con girarlo.
- Botones: `◀` `▶` moverse · `▼` agacharse / picado · `⤒` saltar (mantener en el aire: planear) · `🌀` ataque ·
  `💨` correr siempre (activado de serie).
- En pantallas táctiles el motor usa calidad `baja` y el perfil de rendimiento `movil`.
- Para abrirlo desde el móvil hace falta servirlo en una dirección a la que llegue el móvil:
  - **En casa**: `npm start` en el ordenador y, con el móvil en la misma wifi, abre
    `http://<IP del ordenador>:3000/juego-25d.html` (el servidor escucha en `0.0.0.0`).
  - **Desde cualquier sitio**: el juego es estático (no usa la API del servidor), así que funciona en GitHub Pages
    u otro alojamiento de ficheros: `https://<usuario>.github.io/<repositorio>/juego-25d.html`.

## Editar el nivel

- En el juego, **✏️ Abrir el nivel en el editor** lo guarda y lo abre en `index.html`.
- En el editor, las plantillas aparecen en **✨ Nuevo** como *Plataformas 2.5D · Valle del Robot* y
  *Plataformas 2.5D · Río de las Cascadas*.
- Con un nivel 2.5D abierto, **🎮 Probar** (y el modo Prueba del visor) lo juega en `juego-25d.html`.
- Para que un elemento cuente en el juego tiene que estar en el carril, cerca de `z = 0`. Lo que pongas fuera
  del carril es solo decoración.

## Ampliarlo

- **Otro nivel**: toma como modelo `js/plataformas-25d-rio.js` (perfil del suelo con `crearPerfil`, cuencas
  excavadas en el carril, montañas detrás, elementos del motor encima) y registra otra plantilla con
  `esc.juego.tipo = 'plataformas_25d'` y su `nivel`; añádela a `NIVELES` en `js/juego25d/juego.js` y su
  `<script>` en `juego-25d.html`, `index.html` y `visor.html`. Pon sus saltos en `esc.juego.saltos` (y las salidas
  de las pozas en `esc.juego.salidasAgua`) para que las pruebas de Node comprueben que se pueden hacer.
- **Ajustar el tacto**: todas las constantes de movimiento están en `AJUSTES` (`js/juego25d/fisica.mjs`):
  gravedad, velocidad de salto, aceleraciones, planeo, picado…
- **Otro personaje**: cambia `RUTA_ROBOT` en `js/juego25d/jugador.js` y los nombres de las animaciones en
  `jugador.js` si el GLB usa otros.
- **Nuevos enemigos u objetos**: añade el caso en `extraerMundo2D()` y su regla en `juego.js`. Si el motor aún no
  sabe dibujarlo, regístralo con `Escenario.registrarTipo()` y un dibujo en `Escena3D`.
