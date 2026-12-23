# Juego de plataformas 2.5D · *Robot Alado*

`juego-25d.html` es un juego de plataformas de scroll lateral montado sobre el motor de Mundos 3D. El escenario
es un mundo 3D normal del motor (terreno, agua, cielo, árboles, pueblo, plataformas, peligros…), dibujado por
`Escena3D` como en el editor y el visor. El protagonista es el robot alado `glb/personajes/robot_alado.glb`.

```bash
npm start   # y abre http://localhost:3000/juego-25d.html
```

Hay cuatro niveles de serie, que se eligen en la portada o con `?nivel=`:

| Nivel | Plantilla | Qué tiene |
| --- | --- | --- |
| 1 · *Valle del Robot* | `plataformas_25d` (`js/plataformas-25d.js`) | Colinas, fosos, un lago, una meseta con troncos rodantes y péndulos, un cañón con corriente de aire. |
| 2 · *Río de las Cascadas* | `plataformas_25d_rio` (`js/plataformas-25d-rio.js`) | Pozas y un lago donde se **nada** (con peces), una garganta con **puente colgante** y cascada, una **cueva-túnel** que se recorre por dentro (con un abismo y su puente), la **Gran Cascada** con un géiser bajo el agua, un **río con puente de madera** y cinco cascadas. |
| 3 · *Ruinas del Ocaso* | `plataformas_25d_ocaso` (`js/plataformas-25d-ocaso.js`) | Se juega **del atardecer a la noche** (la hora avanza con el recorrido): campamento con hoguera, círculo de menhires, una **tirolina** sobre un barranco (con una corriente de aire y una cascada), un templo en ruinas con braseros, **llamaradas** y la **pluma del doble salto**, un **lago de lava** al pie de un volcán con una cascada de lava, un **puente de piedra** sobre una grieta de lava, un bosque de cristales con luciérnagas, un portal, un **cofre** con la gema 3, **péndulos con hachas** y una **puerta rúnica** que se abre al llegar. |
| 4 · *Cumbres Heladas* | `plataformas_25d_cumbres` (`js/plataformas-25d-cumbres.js`), bioma `nevado` | Se juega **de la noche al amanecer** (de las 5:27 a las 8:42) con **nieve que cae más o menos según el tramo**: un refugio con hoguera, una cuesta con **avalancha de bolas de nieve**, un **tobogán de hielo**, un lago helado con un **agujero de agua helada** que se cruza por **placas de hielo que crujen y se hunden**, una cascada congelada, **fuentes termales** (una poza templada donde se nada y un **géiser**), un **paso con ventisca** que frena y empuja hacia atrás (con grietas, péndulos de troncos helados y un pilar de hielo al que se sube por un bloque de hielo), un **puente de cuerda** sobre un glaciar, una **rampa helada** y la puerta de un monasterio en la cumbre. |

El nivel 4 acaba en un combate con la **Dragona de hielo**. Al completar los niveles 1, 2 y 3, el panel final ofrece **▶ Siguiente nivel**.

Parámetros de la URL:

| Parámetro | Efecto |
| --- | --- |
| `?nivel=1\|2\|3\|4` | Nivel de serie (1 por defecto). |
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
   (`test/juego25d.test.js`, `test/juego25d-rio.test.js` y `test/juego25d-ocaso.test.js`): cajas AABB, salto
   variable, *coyote time* y salto en búfer, aceleración en pendientes, plataformas móviles, cabezazos a bloques,
   trampolines, géiseres, corrientes de aire, planeo, picado, **nado** (flotar, bucear, brazadas, salir del agua de
   un salto, géiseres bajo el agua), **lava**, **tirolinas** (agarrarse al cable saltando, bajar colgado ganando
   velocidad, soltarse) y **doble salto**.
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

- **Lava**: igual que las pozas, pero la cara de delante brilla por sí misma (al rojo arriba, oscura abajo, con una
  costra que se mueve). Tocar la lava cuesta una vida.

### Del atardecer a la noche

Un nivel puede llevar `esc.juego.horas = [[x, hora], …]`: el juego interpola la hora según el punto del carril y
llama a `escena.setHora()` unas pocas veces por segundo (recalcula cielo, sol, niebla, vegetación y la luz de los
elementos). En el nivel 3 se pasa de las 16:54 a las 20:48. Al anochecer el robot enciende una luz cálida, y las
antorchas, braseros, hogueras, cristales, runas, la lava y el portal quedan como únicas luces (el motor reparte un
máximo de 10 luces puntuales, las más cercanas a la cámara). El nivel usa `esc.ambiente.luna = 1.5`: de noche la
luz direccional del motor pasa del sol, ya bajo el horizonte, a la luna que pinta el cielo dinámico (fría y suave,
con sombras tenues), así el relieve se sigue leyendo. Con `luna` a 0 (o sin ella) la noche es la de siempre; en el
editor es el deslizador «Luz de luna (noche)». Las luces sueltas (`luz`) solo se ven como poste y bombilla en el
editor: en el juego queda su resplandor.

El nivel 4 hace lo contrario: empieza de noche (con luna) y amanece por el camino, con el sol saliendo por detrás
de las montañas del fondo (`acimutSol: 170`).

### Nieve por tramos

`esc.juego.clima = { tipo: 'nieve', tramos: [[x, intensidad, viento], …] }` hace que el tiempo cambie con el
recorrido: el juego interpola intensidad y viento según la x de la cámara y llama a `escena.setClima()` unas tres
veces por segundo (solo si ha cambiado). En el nivel 4 nieva poco en el refugio, se hace ventisca cerrada en el
paso del viento y casi no nieva en la cumbre. Con nieve, el polvo que levanta el robot es blanco (y escarcha
sobre el hielo).

### Hielo, placas y agua helada

- **Hielo**: el suelo dentro de una `zona_deslizar` con `superficie: 'hielo'` (o una plataforma con `props.hielo`
  o `suelo: 12`) resbala: acelera y frena mucho menos (`hieloAcel`, `hieloFreno`, `hieloGiro` en `AJUSTES`) y en
  las cuestas se desliza aunque no pulses nada. Sirve de tobogán y obliga a coger carrerilla en las rampas.
- **Placas que se caen**: una `plataforma` con `props.cae = s` cruje al pisarla y a los `s` segundos se hunde; a
  los `props.vuelve` segundos vuelve a subir (si el robot no está en medio). En el juego tiemblan, se inclinan,
  caen al agua con una salpicadura y suben despacio.
- **Agua helada**: un `agua` con `props.helada` (y `nadable: false`) no se nada: mata como la lava, pero se ve
  como agua muy fría (cara de delante azul y quieta) y el robot se queda helado y se hunde despacio.
- **Ventisca**: una corriente de `viento` horizontal empuja también en el suelo (`vientoSuelo`) y, si caminas
  contra ella, baja tu velocidad máxima (`vientoFrena`). Corriendo se avanza; parado, aguanta. Solo las corrientes
  que suben limitan la velocidad de subida en el aire.
- **Material de hielo**: `caja`, `cilindro` y `plataforma` (estilo color) aceptan `props.material = 'hielo'`: hielo
  glaciar con la textura PBR local `frozen_water` (grietas y burbujas), brillante y con algo de luz propia azulada
  para que se lea de noche. Útil también en el editor.
- **Lago helado**: detrás del carril, el lago es una lámina de `agua` con `congelada: true` (el material de agua
  congelada del motor) sobre un fondo que baja poco a poco, así el hielo tiene hondura y escarcha en la orilla; el
  agujero queda abierto con agua helada que mata. Las paredes y riscos usan la piedra `nevada` (roca con nieve en
  las repisas) y el suelo de hielo del carril, la textura HD de hielo.
- **Sin bloques de roca en una zona**: el motor ya no pone bloques de acantilado bajo las láminas de agua, y
  `esc.terreno.sinBloques = [[x0, x1, z0, z1], …]` los quita de otras zonas (los cuatro niveles lo usan a lo largo del carril, para que ninguna roca tape al robot).
  El juego entiende además `esc.juego.sinRocas` con el mismo formato, por si un nivel solo quiere quitarlos al jugar.
- **Agujero hondo**: el agujero del lago vuelve a bajar hasta el foso; las paredes casi verticales del terreno ya se
  texturizan con proyección triplanar y no salen rayas. La ventisca se ve: el `viento` dibuja ráfagas finas en su
  dirección y desvía la nieve dentro de su volumen. El hielo del lago usa `escarcha: 0.45` (menos blanco en la orilla).

### Enemigos con conducta

Un `peligro` de clase `patrulla` con `props.criatura` se dibuja con un modelo animado (`js/criaturas.js`: `jabali`,
`lobo`, `oso`, `orco`, `bestia`, `dragon`; los GLB son de animaJS y están en `assets/models/criaturas/`, con su licencia) y en el juego
piensa por su cuenta (`js/juego25d/enemigos.mjs`). `props.conducta`:

- `patrulla`: va y viene entre `a` y `b`.
- `embiste`: si te ve a su altura avisa con un **!**, carga hacia ti sin salir de su zona y se queda sin aliento;
  en ese rato no hace daño.
- `vuela`: planea a `vuelo` metros y se lanza en picado cuando pasas por debajo.

`props.vida` son los golpes que aguanta. `Plataformas25D.propsEnemigo(criatura, xa, xb, y, fase, extra)` da todas las
propiedades con las medidas de cada criatura. Los peces y las patrullas sin `criatura` siguen el reloj del motor.

### La jefa

`esc.juego.jefe = { x0, x1, y, xEspera, titulo, nombre, tinte }` pone una dragona en una arena llana (la lógica está en
`js/juego25d/jefe.mjs`, con sus ajustes en `JEFE`). Al entrar se cierran los límites, sale su barra de vida y la música
cambia. Escupe bolas de hielo, avisa, cruza la arena a ras de suelo y se posa cansada: ahí se le pega. Una bola devuelta
con el giro o el impulso la derriba antes. Con tres golpes cae y se abre el paso; si mueres, empieza de nuevo desde el
último faro. El combate empieza siempre con un escudo.

### Estrellas, récord y fantasma

`js/juego25d/progreso.mjs` guarda en el navegador, por nivel, las tres estrellas (llegar, todas las gemas y el 80 % de las
monedas; se pueden ganar en partidas distintas), el mejor tiempo y el **rastro** de esa carrera. La siguiente vez, una
luz violeta recorre tu récord para que compitas contra ti.

### Luz, efectos y música

- `NIVELES` (en `juego.js`) fija por nivel la exposición, cuánto se aclara la noche (`noche`), el color del contorno del
  robot y las partículas de ambiente (`petalos`, `hojas`, `luciernagas`, `ascuas`).
- `js/juego25d/visuales.js`: contorno luminoso, sombra que marca dónde vas a caer, estela, escudo, fantasma, bolas de
  hielo. `js/juego25d/efectos.js`: polvo, chispas, ondas, avisos y fuegos artificiales.
- La música se compone en marcha (`js/musica-generativa.js`): `aventura`, `noche` (de noche y en cuevas), `jefe` y `calma`
  en los menús. Se apaga aparte de los efectos en el menú de pausa.
- El juego no se enseña hasta que el mundo está cargado y compilado (`escena.preparar`).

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
estado de la física: `idle`, `walk`, `run`, `jump` (controlada a mano: subida, ápice y caída; también colgado de la
tirolina), `crouch`, `swim` (nado y planeo con las alas), `backflip` (doble salto), `aerial_plunge` (picado),
`spin_slash` (ataque), `thrust_lunge` (impulso alado), `hit` y `victory`. Gira el cuerpo hacia
la dirección de la marcha, un poco hacia la cámara, y se aplasta al aterrizar.

## Reglas

- Pisa a los enemigos o derríbalos con el ataque giratorio, el impulso o un picado. Los osos y los orcos aguantan dos golpes.
- **Impulso alado**: el botón de ataque en el aire da un tirón recto (`vImpulso`, `tImpulso`). Uno por salto; se recupera al
  pisar suelo, rebotar o agarrarse. Sirve para cruzar huecos y para derribar.
- **Racha**: monedas y enemigos seguidos, con menos de 2,2 s entre uno y otro. A las 12 da un **escudo** que aguanta un golpe.
- Si te golpean **con monedas**, pierdes hasta 20 (salen despedidas y puedes recoger algunas) y sigues. **Sin
  monedas**, pierdes una vida. Caer al agua también cuesta una vida.
- Cada 100 monedas, una vida extra. Hay 3 gemas escondidas en cada nivel. En el 1: sobre una seta, sobre unos
  bloques y en lo alto de una corriente de aire. En el 2: en el fondo del lago, en una repisa de la cueva y sobre
  el géiser del fondo de la Gran Poza. En el 3: en la corriente de aire del barranco (suéltate de la tirolina en
  ella y planea), muy alta sobre la columna mayor del templo (con doble salto) y dentro del cofre del bosque de
  cristales. En el 4: sobre las placas de hielo del agujero del lago (salta desde una placa en el momento justo),
  en una repisa a la que solo llega el géiser termal y en la ventisca, sobre el pilar de hielo (sube al bloque
  de hielo que hace de escalón, de ahí al pilar, y salta desde su lado derecho: el viento te lleva hasta la gema).
- **Tirolina**: salta al cable y te agarras solo; bajas colgado cada vez más deprisa. `Espacio` te suelta con un
  salto, `↓` te deja caer y al final del cable te sueltas solo.
- **Pluma** 🪶: durante 30 s se puede saltar otra vez en el aire. Vuelve a aparecer cuando se acaba.
- **Cofre**: se abre al tocarlo (o girando a su lado) y suelta la gema que guarda.
- **Lava** y **llamaradas** queman: la lava cuesta una vida; las llamaradas salen y se apagan, espera tu momento.
- **Hielo**: resbala; frena antes de los bordes y coge carrerilla para subir rampas heladas. Las **placas** del
  lago se hunden poco después de pisarlas, y el **agua helada** cuesta una vida. La **poza termal** sí se nada.
- **Ventisca**: contra el viento corre (`Shift`) para saltar las grietas; parado no te arrastra.
- **En el agua** no se muere: se flota con el pecho fuera, `↓` bucea, `Espacio` da una brazada y, asomado, salta
  fuera del agua (hasta una orilla de ~2 m). Cuidado con los peces. Caer al río del fondo de una garganta o a un
  abismo sí cuesta una vida.
- Sin vidas se puede **seguir desde el último faro** (con el contador de monedas a cero) o empezar de nuevo.
- Los faros alados guardan el punto de reaparición. Al llegar a la meta se muestran el tiempo, las monedas,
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
| Tirolina: agarrarse (saltando) · soltarse | `Espacio` · `Espacio` / `↓` | A · A / abajo |
| Doble salto (con la pluma) | `Espacio` en el aire | A |
| Ataque giratorio · en el aire: impulso alado | `J` / `X` / `F` | X / Y |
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

- En el juego, **✏️ Abrir el nivel en el editor** lo guarda y lo abre en `editor.html`.
- En el editor, las plantillas aparecen en **✨ Nuevo** como *Plataformas 2.5D · Valle del Robot*,
  *Plataformas 2.5D · Río de las Cascadas*, *Plataformas 2.5D · Ruinas del Ocaso* y *Plataformas 2.5D · Cumbres Heladas*.
- Con un nivel 2.5D abierto, **🎮 Probar** (y el modo Prueba del visor) lo juega en `juego-25d.html`.
- Para que un elemento cuente en el juego tiene que estar en el carril, cerca de `z = 0`. Lo que pongas fuera
  del carril es solo decoración.

## Ampliarlo

- **Otro nivel**: toma como modelo `js/plataformas-25d-rio.js` (perfil del suelo con `crearPerfil`, cuencas
  excavadas en el carril, montañas detrás, elementos del motor encima) y registra otra plantilla con
  `esc.juego.tipo = 'plataformas_25d'` y su `nivel`; añádela a `NIVELES` en `js/juego25d/juego.js` y su
  `<script>` en `juego-25d.html`, `editor.html` y `visor.html`. Pon sus saltos en `esc.juego.saltos` (y las salidas
  de las pozas en `esc.juego.salidasAgua`) para que las pruebas de Node comprueben que se pueden hacer. Para que
  la hora avance con el recorrido, pon `esc.juego.horas` (ver `js/plataformas-25d-ocaso.js`); para que nieve o
  llueva por tramos, `esc.juego.clima` (ver `js/plataformas-25d-cumbres.js`).
- **Qué entiende el juego** (`extraerMundo2D`): `plataforma`, `caja`, `cilindro`, `trampolin`, `moneda`, `gema`
  (con `props.cofre` = id de un cofre, queda dentro hasta abrirlo), `checkpoint`, `meta` (o una `puerta_monumental`
  o un `portal_magico` con `props.meta`), `inicio`, `peligro`, `geiser`, `viento`, `cartel`, `agua` (`props.lava` quema;
  `props.helada` congela; `props.nadable: false` es decorado), `zona_deslizar` con `superficie: 'hielo'` (suelo
  que resbala), `puente_colgante`, `puente`, `cueva`, `tirolina`, `potenciador`
  (`doble_salto`) y `cofre_tesoro`. En las plataformas, `props.cae`/`props.vuelve` (placas que se hunden) y
  `props.hielo` (resbalan).
- **Ajustar el tacto**: todas las constantes de movimiento están en `AJUSTES` (`js/juego25d/fisica.mjs`):
  gravedad, velocidad de salto, aceleraciones, planeo, picado…
- **Probar sin jugar**: en la consola, `__juego25d.teletransportar(x)` y `__juego25d.simular(segundos, (c, t) => entrada)`.
- **Otro personaje**: cambia `RUTA_ROBOT` en `js/juego25d/jugador.js` y los nombres de las animaciones en
  `jugador.js` si el GLB usa otros.
- **Nuevos enemigos u objetos**: añade el caso en `extraerMundo2D()` y su regla en `juego.js`. Si el motor aún no
  sabe dibujarlo, regístralo con `Escenario.registrarTipo()` y un dibujo en `Escena3D`.
