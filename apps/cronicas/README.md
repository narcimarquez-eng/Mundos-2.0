# Crónicas del Umbral Roto

Action-RPG en tercera persona: una **aplicación independiente** construida sobre el motor de Mundos 3D.
El motor (editor + `js/runtime.js`) solo crea y ejecuta el mundo; todo el juego vive en esta carpeta.
El mapa se genera con `window.WorldAPI.loadBlueprint()` a partir de [`mundo/cronicas-umbral-roto.blueprint.json`](mundo/cronicas-umbral-roto.blueprint.json)
(768 m × 768 m) y sigue siendo un escenario normal del editor, exportable a `.escenario.json`.

## Estructura

```
apps/cronicas/
  index.html     página del juego (importmap + scripts clásicos del motor + js/main.js)
  js/main.js     crea el mundo con crearMundo() de js/runtime.js y arranca ModoAventura
  js/*.js        lógica del juego (ver Arquitectura)
  css/           HUD
  mundo/         Blueprint del mapa
  modelos/       jugador y enemigos animados (.glb con esqueleto) generados con Salón 3D (salon-3d-mejoras)
  herramientas/  pipeline reproducible del caballero (MakeHuman + armadura en Python bpy + auto-rig de Salón)
                 y compresión del soldado y del mago elfo (una malla, WebP, cuantización + meshopt); el
                 guerrero león con la espada del soldado trasplantada (herramientas/guerrero/)
  test/          tests de la lógica pura (se ejecutan con npm test)
  docs/capturas/ capturas de validación
```

`index.html` usa `<base href="../../">` para que los módulos del motor encuentren sus texturas (`assets/…`);
los recursos propios del juego se resuelven desde sus módulos con `import.meta.url`.

## Editar el mapa

El mapa es un Blueprint normal: ábrelo en el editor (botón «✏️ Editar el mapa» de la portada, que abre `http://localhost:3000/editor.html?blueprint=apps/cronicas/mundo/cronicas-umbral-roto.blueprint.json`; «✨ Generar con IA» → Puente JSON, o
`window.WorldAPI.loadBlueprint(...)` desde la consola), retócalo y guarda `window.WorldAPI.getCurrentBlueprint()`
en `apps/cronicas/mundo/cronicas-umbral-roto.blueprint.json`. `js/mundo.js` localiza los POIs por `_bpId`: si
renombras ids del Blueprint, actualiza también ese módulo.

Todos los mapas menos el Corro llevan lomas suaves (`terrain.undulation`). Los pueblos, las pruebas, los colosos y las arenas de los jefes están en su lista `calm`,
que los deja llanos: si añades un sitio que deba serlo, apúntalo ahí (`test/lomas.test.js` lo comprueba para los pueblos, las lecciones y los colosos).

## Cómo jugar

1. `npm run dev` y abre `http://localhost:3000/apps/cronicas/` (en GitHub Pages: `https://<usuario>.github.io/Mundos-2.0/apps/cronicas/`).
2. El reino se genera y aparece la pantalla de título sobre una panorámica en vivo.
3. **Comenzar la travesía**, eliges de quién es la historia y la dificultad (o **Continuar** si hay una partida guardada). El primer clic sobre la vista captura el ratón.
4. Pausa: botón **☰ Menú** (arriba a la derecha) o **Esc**. **Guardar y volver al título** recarga la app; la partida queda guardada en el navegador.

**Directo a la Cripta de los Doce:** `apps/cronicas/?cripta` empieza abajo, con los tres Sellos, las reliquias de sus jefes y las mejoras
a nivel 2 (`js/directo.js`). Se guarda aparte: no toca la partida normal.

**Directo al Valle de los Gremios:** `apps/cronicas/?gremios`, también con su propia partida.

**Directo a Sierra Callada (la nieve):** `apps/cronicas/?nieve`, igual.

**Directo a las Arenas de Nahir (el desierto):** `apps/cronicas/?desierto`, igual.

**Directo a la Fragua Honda (el volcán):** `apps/cronicas/?volcan`, igual.

**Directo a los pueblos natales, desde el principio de su historia:** `apps/cronicas/?cantalba` (Aelis), `apps/cronicas/?altaguarda` (Darian),
`apps/cronicas/?calallave` (Zuri) y `apps/cronicas/?claraluz` (Lyra).

**Directo al Corro de los Doce (el examen del grado SR):** `apps/cronicas/?corro`, igual.

## Controles

| Tecla | Acción |
|---|---|
| W A S D / flechas | Moverse (relativo a la cámara) |
| Shift | Correr (gasta estamina) |
| Espacio | Saltar |
| Alt / Ctrl | Esquiva con invulnerabilidad (i-frames de 0,36 s). Se recomienda Alt: algunos navegadores reservan Ctrl+W |
| Clic izquierdo | Combo de espada rúnica de 3 golpes (el 3.º es una estocada fuerte). Un tajo bien medido devuelve los orbes de los acólitos |
| 1 · 2 · 3 | Habilidades del arma que llevas |
| Clic derecho | Lanza Arcana: daño a distancia, interrumpe los casteos y activa puzles (tótems, cristales, braseros) |
| Tab / clic central | Fijar objetivo |
| Q | Sobrecarga Rúnica (con la esencia llena): onda expansiva y daño ×1,85 durante 9 s |
| R | Vial de Éter (+48 de vida, 3 cargas; se rellenan en las hogueras) |
| H | Silbar al poni; junto a él, montar; montado, desmontar |
| E | Interactuar: hablar con los vecinos, montar, hogueras (descansar, guardar, viaje rápido), cofres, tótems, pedestal, braseros |
| V | Primera / tercera persona |
| Rueda | Distancia de la cámara |
| N | Mapa del reino |
| J | Diario: capítulos, pasos y lo que hay por tu cuenta (también tocando el objetivo) |
| M | Silenciar el audio |
| K / botón ❔ | Qué hace cada botón y cada habilidad |
| F / botón ⛶ | Pantalla completa |
| Esc | Pausa |

### Ayuda dentro del juego (`js/ayuda.js`)

El botón ❔ (o «Botones y habilidades» en el título y en la pausa) cuenta qué hace cada botón y cada habilidad del arma que se lleva: daño, si ralentiza o quema,
alcance, lo que tarda en volver, lo que gasta y cuándo conviene. Al aprender una habilidad el juego se detiene y enseña su ficha, y la primera vez que se juega en un dispositivo
sale «Lo básico». Los números se sacan de los datos del juego y del héroe con lo que lleva puesto, así que no hay que tocarlos al equilibrar. **Una habilidad nueva
necesita su `CONSEJO`; un efecto nuevo, su línea en `efectos`, y un botón nuevo, su entrada en `botones`** (lo comprueba `test/ayuda.test.js`).

### Personaje (`js/personajes.js`)

Al empezar una partida se elige entre los cuatro héroes que se ponen las armaduras de los gremios; los otros tres se unen durante la historia
(ver [Las cuatro historias](#las-cuatro-historias-jsorigenesjs-jsprologojs-jscompanerosjs)). En la pausa, «Personaje» cambia entre los que ya van contigo, fuera de una pelea. Cada uno tiene su cara, sus armas (`ARMAS_DE` en `js/armaduras.js`) y su estilo (`ESTILOS` en
`js/estado.js`), y solo se pone conjuntos hechos para sus armas:

| Héroe | Gremio | Arma | Estilo |
|---|---|---|---|
| Darian, de Altaguarda | Yunque | Espada (y mandoble, con las armaduras de grado A y SR) | Golpes equilibrados y +10 de vida. Con mandoble: +40 %, 0,8 m más de alcance y el tercer golpe quema; un 18 % más lento y cansa un 25 % más |
| Aelis, del Bosque | Halcón | Arco | El ataque normal dispara flechas (−30 % de daño, con la runa de la herrería y ayuda de puntería); −15 de vida. De cerca sigue cortando flechas y devolviendo orbes |
| Zuri, de Calallave | Halcón | Hojas gemelas | Un 40 % más rápida y ×1,8 por la espalda; cada tajo −28 %, −10 de vida |
| Lyra, de la Vega | Velo | Bastón | La Lanza Arcana (+10 %) salta a otros 2 enemigos, con un 30 % menos en cada salto; −10 de vida y golpes −15 % |

**Empiezan con ropa humilde** (`ROPA` en `js/armaduras.js`): camisa remendada, ropa de caza, chaleco viejo o vestido de telar, y un arma sencilla. Todo lo que dan los gremios
tiene que lucir más que eso. Los trajes de gala de cada héroe (Placas de Dragón, Alba Dorada, Sombra Carmesí y Vitral) son conjuntos que se ganan con el grado; el menú
de elegir héroe los enseña. Una partida anterior a este cambio conserva una armadura de su grado (`ropa` en el guardado).

El Caballero Rúnico, el Soldado, el Guerrero León y el Mago Elfo ya no se eligen: `RELEVO` pasa sus partidas a Darian (los tres primeros) y a Lyra,
con el grado, las mejoras y, si pueden llevarla, la armadura que tenían puesta.

Las mejoras, los ecos y las reliquias son de la partida, no del héroe. Al elegir quién empieza, el héroe se ve delante de la cámara. Solo se descarga
el modelo elegido; los demás se descargan cuando los eliges.

### Habilidades (`js/habilidades.js`)

Tres por arma, que se aprenden de una en una (`aprendidas` en `js/origenes.js`), con las animaciones, los nombres y los colores del estudio de Armaduras-glb. Dependen del arma que se lleva puesta. Se lanzan con
**1**, **2** y **3** o con los tres botones de color en táctil. Cada una gasta aliento y tarda en volver; su daño sube con el grado del gremio
y con las mejoras de la hoguera (Filo rúnico, o Saber arcano con el bastón).

| Arma | 1 (6–9 s) | 2 (10–13 s) | 3 (23–25 s) |
|---|---|---|---|
| Espada | Corte Relámpago: un tajo que vuela y atraviesa | Asalto Relámpago: tres golpes a la carrera | Espada Celestial: cae sobre el enemigo y quienes le rodean |
| Mandoble | Tajo Titánico: dos barridos que queman | Onda de Titanio: media luna ancha que atraviesa | Hendidura Colosal: parte el suelo a su alrededor |
| Arco | Flecha Glacial: estalla en hielo y ralentiza | Descarga de Meteoros: cinco flechas de fuego | Lluvia Prisma: flechas sobre toda una zona |
| Hojas | Paso de Sombra: aparece a su espalda | Zigzag Relámpago: salta de un enemigo a otro | Ráfaga Sombría: seis cortes a su alrededor |
| Bastón | Cañón Solar: rayo que atraviesa y gira | Lluvia de Meteoros: cinco, y queman | Supernova Astral: estalla alrededor |

Van a quien esté fijado o, si no, al que esté más cerca y de frente. Un golpe no las corta; la esquiva, sí. Los números están en `HABILIDADES`,
lo que hace cada `tipo` en `js/habilidades-escena.js` y las animaciones en `modelos/habilidades/<arma>.glb` (35–65 KB, solo huesos).

### Calidad gráfica (`js/calidad.js`)

En el título y en la pausa, «Calidad gráfica» ofrece cuatro opciones. La elección se guarda en el navegador.

| Nivel | Qué hace |
|---|---|
| **Automática** | La que recomendó la prueba de rendimiento del motor (`rendimiento.html`) en ese dispositivo. Si no se ha hecho, Baja en móviles y tabletas y Media en ordenadores |
| **Baja** | Mundo creado en calidad baja: sin sombras, texturas de suelo de 256 px y sin adornos de detalle. Perfil `movil`, resolución ×0,85, sin bloom ni hierba; el lago con el agua clásica y la tormenta con la lluvia clásica |
| **Media** | Sombras en cascada, hierba y bloom a resolución ×1,25 como máximo. Agua realista en el lago |
| **Alta** | Perfil cinematográfico con SSAO y resolución nativa hasta 2× |

Entre Media y Alta el cambio es instantáneo (`escena.setFotorrealismo`). Pasar a Baja o salir de ella recrea el mundo
con `crearMundo({ calidad })`: el juego guarda la partida y se recarga.

El título aparece cuando el mundo está listo (pueblo construido, materiales compilados y texturas subidas): así no hay
tirones al empezar. Mientras tanto no se dibuja nada detrás de la pantalla de carga.

El mismo menú muestra los FPS, lo que ha tardado la carga por etapas (programa, mundo, gráficos y personajes) y el botón
«Mostrar/Ocultar FPS» del contador en pantalla (oculto por defecto en móviles; la elección se guarda).

Si el equipo no llega a 60 FPS, el motor baja la resolución en escalones y la recupera cuando le sobra
(`js/resolucion-dinamica.js`; límite en `resolucion.minima` de cada nivel). El contador de FPS muestra el tamaño real
de la imagen y el porcentaje.

Los niveles fijan también cuántas luces puntuales hay a la vez (`maxLuces`), y los enemigos no se dibujan a partir de cierta
distancia (`RECORTE` en `js/enemigos.js`), siempre mayor que los 90 m a los que despiertan.

### Móvil y tableta (`js/tactil.js`)

Los mandos táctiles aparecen solos en pantallas táctiles, o al primer toque. Para probarlos con ratón en el
escritorio, abre el juego con `?tactil=1`. Al pulsar «Comenzar», el juego pasa a pantalla completa y gira a
horizontal, en los navegadores que lo permiten.

| Mando | Acción |
|---|---|
| Joystick (mitad izquierda) | Moverse. Es analógico y aparece donde apoyas el pulgar; empujado hasta el borde, corres |
| Arrastrar (mitad derecha) | Girar la cámara |
| ⚔ | Espada rúnica. Mantenlo pulsado para encadenar el combo |
| 💨 / ⤒ / ✦ | Esquiva / saltar / Lanza Arcana |
| ◎ / ✴ / ⚗ / ✋ | Fijar objetivo / Sobrecarga / Vial de Éter / interactuar |
| 🐴 | Llamar al poni, montar y desmontar. Montado, el joystick al borde es galope |
| ⛶ y ☰ (arriba) | Pantalla completa y menú de pausa |

✴ y ✋ brillan cuando están disponibles; el aviso de interacción también se puede tocar.

En **iPhone**, Safari no permite la pantalla completa en páginas web. Hay que usar Compartir → «Añadir a pantalla
de inicio» y abrir el juego desde ese icono, que lo muestra sin barras gracias a `manifest.webmanifest` y las
etiquetas `apple-mobile-web-app-*`.

## Combate y mejoras

- **Esquiva perfecta**: si el golpe cae mientras esquivas (o estabas en su zona al empezar a esquivar), los enemigos van
  0,8 s a cámara lenta, ganas esencia y el siguiente tajo, durante 2,6 s, es un **contraataque**.
- **Ecos (❖)**: los sueltan los lobos (7), los demás enemigos (12–18), el Ciervo Espectral (45), los campeones (90), la dragona (220), los cofres (40) y los sellos (60). Los vecinos los pagan por sus encargos. De noche, los enemigos dan un 50 % más. No se pierden al morir.
- **Forja rúnica**: en cualquier hoguera, los ecos compran Vigor (vida), Aliento, Filo rúnico (espada) y Saber arcano
  (Lanza), con 5 niveles cada una (`MEJORAS` en `js/estado.js`).
- **Campeones** (`CAMPEONES` en `js/enemigos.js`): Vharek (Bastión), Colmillo Gris y Zarpa Negra (Bosque) y Grom (Cascada). Son más
  grandes, tienen barra propia, encadenan dos tajos y solo los aturden los golpes fuertes. Al caer no vuelven; en su lugar
  sale un enemigo normal. La brújula los marca con ☠ a menos de 110 m.
- **Rodean casas y muros**: los enemigos buscan camino con `js/navegacion.js` del motor (`GestorEnemigos.nav`; `_mover` y
  `_sujetar`). Se calcula en segundo plano al cargar; hasta que está, van en línea recta. No cruzan paredes ni al saltar o
  embestir, no golpean a través de ellas (`_tapado`) y, si no pueden llegar, esperan lo más cerca posible. La dragona y el
  Guardián se mueven a su manera (`sinNav`).
- **Lobos del Umbral**: manadas de tres (`MANADAS` en `js/aventura.js`). Rodean al jugador y salta uno cada vez, al sitio que
  marca el círculo. Cualquier golpe corta el salto (`LOBO` en `js/enemigos.js`).
  - **Cazan** (`CACERIA`): cada 30–70 s, si no andas cerca, una manada acecha y persigue a la cierva, el corzo, el conejo o la
    liebre más próximos; unas escapan y otras no. No entran en la ciudadela. Van tan pendientes que no te ven hasta 12 m (8 m
    si comen): se les puede sorprender. Si les cortas la carrera, la presa se salva y ganas 8 ❖.
- **Fieras corrompidas** (`js/fieras.js`; `FIERAS` tiene sus números):
  - *Jabalí Corrompido*: escarba, marca una franja en el suelo y embiste en línea recta sin poder girar. Si choca con una
    roca, un árbol o un muro queda aturdido 2,7 s. La Lanza o un golpe de 28 o más le cortan la carga.
  - *Zarpa Negra, el Oso del Umbral* (campeón, prado al sur del Bosque de los Monolitos): dos dentelladas y luego se alza y
    aplasta el suelo; ahí queda expuesto 1,7 s. A media vida ruge y encadena dos aplastamientos.
  - *Ciervo Espectral* (`NOCHE`, solo de noche): brama y lanza tres orbes en abanico, que la espada devuelve, y embiste.
- **Animales pacíficos**: ciervas, corzos, zorros, conejos, liebres, ardillas, nutrias, rebecos y las ovejas del molino. Son
  POIs `wildlife` del Blueprint (`mundo/cronicas-umbral-roto.blueprint.json`) y los mueve el motor (`js/animales.js` de la raíz):
  para poner más basta con otro POI. Huyen de quien se acerca, antes si corre o va a caballo; las ovejas no. No se les puede herir.
- **Brasa, la última dragona** (capítulo V, cubil al sureste): duerme hasta que te acercas. En el suelo muerde de cerca y escupe
  fuego de lejos; cada tres ataques despega, vuela en círculos lanzando bolas de fuego (allí solo llega la Lanza) y cae en
  picado, tras lo que queda expuesta casi 3 s. Por debajo de media vida va más deprisa. Si te alejas, vuelve a su cubil y se
  cura. No reaparece, y deja la **Escama de Brasa** (−10 % de daño recibido).
  Con menos de media vida añade la **pasada rasante**: avisa con una franja en el suelo y la cruza dejándola en llamas.

### Escenas (`js/escenas.js`)

Cada capítulo empieza con una escena de tres planos con texto (menos de 24 s), y al vencer al Guardián la historia acaba en la
plaza, al amanecer, con los tres vecinos y los maestros de los gremios que hayan dado su marca (`MAESTROS_FINAL`). La primera vez que se
entra en otro mapa hay otra (`LLEGADAS`). Un toque, clic, Espacio o E pasa al plano siguiente; «Saltar escena», Enter o Esc la
terminan. Al retomar una partida no se repiten: sale solo el título del capítulo.

Para cambiarlas basta con editar los datos de `ESCENAS`: puntos `[x, z, metros sobre el suelo]` de la cámara (`de` → `a`) y de la
mirada (`mira` → `miraA`), quién habla y qué dice. `PLAZA` dice dónde se coloca cada uno en el final.

### Dificultad (`js/dificultad.js`)

Se elige al empezar una partida y se cambia en la pausa, con efecto inmediato. Es una preferencia del navegador, no de la partida.

| Nivel | Daño que recibes | Vida de los enemigos | Ecos |
|---|---|---|---|
| Historia | ×0,55 | ×0,75 | ×1 |
| Aventura | ×1 | ×1 | ×1 |
| Leyenda | ×1,4 | ×1,3 | ×1,25 |

## Las cuatro historias (`js/origenes.js`, `js/prologo.js`, `js/companeros.js`)

Cada héroe empieza en un sitio, a una hora distinta y con su propio prólogo jugable, en su pueblo y con su mazmorra (unos diez
minutos):

| Héroe | Prólogo | Dónde empieza | Qué hace |
|---|---|---|---|
| Darian | La última guardia | Altaguarda, su pueblo, en otro mapa | Subir a la fortaleza, relevar a la guardia de Vharek en una mazmorra, y cruzar al reino (ver abajo) |
| Aelis | El bosque callado | Cantalba, su pueblo, en otro mapa | Buscar a los pájaros y a Ivo en una mazmorra, y cruzar al reino (unos diez minutos; ver abajo) |
| Zuri | La deuda | Calallave, su pueblo, en otro mapa | Saldar la deuda con el Fiador, forzar su caja fuerte y cruzar al reino (ver abajo) |
| Lyra | El color que falta | Claraluz, su pueblo, en otro mapa | Llevar la luz a tres vidrieras bajo el lago, devolver los colores y cruzar al reino (ver abajo) |

Los cuatro encuentran una **esquirla** del Sello Mayor y la siguen hasta la Ciudadela. Ahí empieza el capítulo I, que es el mismo para todos.

- **Los demás se unen con cada Sello:** Aelis en el bosque, Lyra en el lago y Zuri en el Bastión. Donde tocaría el héroe elegido aparece Darian
  (`encuentroEn`), así que con los tres Sellos siempre están los cuatro. Esperan junto a la hoguera de la plaza, comentan cómo va la historia y
  se les puede dar el relevo. No pelean a tu lado.
- **Se juntan en la hoguera del Ermitaño** al ir a verlo en el capítulo VII (escena `cuatro`). Desde entonces las habilidades vuelven un 15 % antes.
- **Las habilidades** las despierta la esquirla: la primera en el prólogo, la segunda con el primer Sello y la tercera con el tercero. Los botones
  de las que faltan no salen, y el de la recién aprendida brilla hasta que se usa. El primer contrato de un gremio da a sus héroes un 20 % más de
  daño con ellas.
- **Las partidas de antes** no tienen prólogo: conservan el héroe que llevaban y tienen a quienes corresponde a sus Sellos (`adoptar`, `sanearOrigen`).
  `?cripta` y `?gremios` lo traen todo abierto (`libre`).

### Cantalba, el pueblo de Aelis (`js/natal.js`, `js/natal-escena.js`, `js/raices-escena.js`)

Un pueblo del bosque donde los pájaros han callado. Aelis habla con su abuela Oriana, sigue las plumas hasta el Árbol Madre y baja a
**Las Raíces Hondas**, la mazmorra que hay debajo. Allí:

1. **Tres campanas mudas**, que se tocan de un flechazo. Cada una aturde a lo que haya subido de las raíces en su sala.
2. **La esquirla**, en mitad de la sima, apretada por las raíces. Al cogerla se aprende la Flecha Glacial, y hay que usarla.
3. **Silvan**, un sátiro que ha encantado a los pájaros y a Ivo con su flauta. Cuando toca se cura y hace brotar raíces: un flechazo a una
   de las dos campanas de la sala lo deja aturdido.
4. **Ivo y los pájaros** vuelven a casa. Oriana reconoce la esquirla y Aelis cruza el arco del este, al reino.

El arco del reino está en un claro al oeste, junto a los Monolitos. Aelis puede volver cuando quiera; los demás héroes, cuando ella ya va
en el grupo. Con el pueblo en paz queda la mazmorra: enemigos, cinco cofres y el *Reclamo de Cantalba* (+15 de estamina).
Las partidas de Aelis de antes siguen donde estaban, en el reino.

- El mapa es `mundo/cantalba.blueprint.json`. El plano de la mazmorra está guardado en `mundo/raices-hondas.plano.json`
  (`herramientas/raices/plano.mjs --nueva`): no lo rehagas sin querer otra distinta, porque cambiaría la de las partidas guardadas.

### Altaguarda, el pueblo de Darian (`js/guardia-escena.js`)

Un pueblo amurallado de montaña que vive de espaldas a La Guarda, la fortaleza de Vharek (`la_guarda`: recinto, torre del homenaje, palacio y
patio, con la entrada a la mazmorra dentro). Su familia vive en las afueras y nadie pronuncia su nombre. Una noche
suena arriba el toque de relevo. Darian habla con Rodrigo, su padre, cruza el puente leyendo las tres estelas de los suyos, se defiende de las
gárgolas del patio y baja a **La Guardia Baja**: la guarnición sigue en su puesto, siglos después, porque nadie fue a relevarla.

1. **Tres cadenas** sostienen la jaula de la esquirla. La guardia de cada sala está en formación, quieta, hasta que cae su cadena o alguien
   les pega. Se cortan al lado o con la Lanza Arcana.
2. **La esquirla.** Al cogerla se aprende el Corte Relámpago, y los guardias vienen en fila para probarlo.
3. **Malrec, capitán de la Guardia.** Su coraza deja pasar cuatro de cada diez puntos de daño. Hay que llevarlo bajo una de las cuatro
   lámparas (el círculo del suelo) y soltar su cadena, al lado o con la Lanza: queda aturdido y le entra todo. A media vida llama a su guardia.
4. **El relevo:** firmar el libro de guardia. Las luces de la Guarda se apagan y el pueblo vuelve a hablar a la familia.

El arco del reino está en la Linde del Sur. Con el relevo hecho solo rondan gárgolas, y quedan cinco cofres y el *Cuerno de la Guardia* (+15 de
vida). Las partidas de Darian de antes siguen en el reino. El mapa es `mundo/altaguarda.blueprint.json` y el plano,
`mundo/guardia-baja.plano.json` (`herramientas/guardia/plano.mjs --nueva`; tampoco se rehace sin querer).

### Calallave, el pueblo de Zuri (`js/caja-escena.js`, `js/cerradura.js`)

Un pueblo blanco junto al mar donde se hacen todas las llaves del reino y nadie cierra una puerta. Bajo la cala vive **Varn, el Fiador**, un
prestamista que no quiere monedas: se queda en prenda la risa de la panadera, la luz del faro o la voz de Marina, la madre de Zuri, que desde
entonces escribe en una pizarra (`muda` en su ficha: no se la oye). Zuri robó para los orcos por pagarle. Lee los avisos de embargo, sorprende
por la espalda a las dos cobradoras de la cala y baja a **La Caja Honda**.

1. **Tres cerraduras** cierran la caja fuerte. Se fuerzan con ganzúa: una aguja da vueltas y hay que pulsar cuando pasa por el hueco, tres
   veces, cada una más deprisa (`GANZUA`). Los vigilantes duermen de pie al lado; el segundo fallo los despierta. También se les puede
   atacar dormidos. Moverse o recibir un golpe suelta la ganzúa.
2. **La esquirla**, envuelta en el contrato con el que Gromak pagó que Zuri no volviera. Al cogerla se aprende su primera habilidad.
3. **Varn.** De frente solo le entra un tercio del daño; por la espalda, todo (`flanco` en el bestiario). Es avaro: si se vuelca una de sus
   cuatro huchas (al lado o de un tiro), va a contar las monedas y da la espalda unos cuatro segundos (`distraer` en `bestias-ia.js`). A media
   vida llama a los deudores ahogados.
4. **El arca de las prendas** devuelve al pueblo lo suyo: anochece, el faro se enciende y Marina habla.

El arco del reino está al oeste, al pie del Bastión. Con la deuda saldada solo quedan ratas, cinco cofres y la *Ganzúa de Marina* (+15 de
esencia). Las partidas de Zuri de antes siguen en el reino. El mapa es `mundo/calallave.blueprint.json` y el plano,
`mundo/caja-honda.plano.json` (`herramientas/caja/plano.mjs --nueva`; tampoco se rehace sin querer).

### Claraluz, el pueblo de Lyra (`js/catedral-escena.js`)

Un pueblo de vidrieros junto a un lago. Una mañana los colores empiezan a irse: el mundo pierde de verdad el azul, el ámbar y el verde, y solo
queda el violeta, el que Lyra teje. Habla con Violante, su abuela, recoge las tres últimas gotas de color (cada una se lleva un color del mundo),
las defiende en la orilla, cruza el puente a la isla y baja a **La Catedral Hundida**.

1. **Tres vidrieras apagadas.** En cada sala, un foco y uno, dos o tres cristales: se giran de octavo en octavo hasta que la luz llega a la
   vidriera, y con ella vuelve un color a todo el mundo.
2. **La esquirla**, dentro de una flor de vidrio. Al cogerla se aprende su primera habilidad.
3. **Nerthul, el Pescador de Colores**, en la nave, de 34 m de alto. Su farol tiene un color y en el suelo hay tres charcos de luz: solo le hace
   daño quien pega desde el del color de su farol (`farol` en el bestiario, `CHARCO` en `natal.js`). Al rato se le rompe el color, queda aturdido
   y le entra todo. A media vida los charcos giran y llama a las ratas del farol.
4. **El rosetón.** Lyra teje el centro que faltaba y la catedral se enciende entera.

El arco del reino está al este. Con los colores en su sitio quedan ratas, siete cofres y el *Prisma de Violante* (las habilidades hacen un 6 % más
de daño). Las partidas de Lyra de antes siguen en el reino. El mapa es `mundo/claraluz.blueprint.json` y el plano,
`mundo/catedral-hundida.plano.json` (`herramientas/catedral/plano.mjs --nueva`; tampoco se rehace sin querer). Qué colores faltan en cada
momento sale de `coloresDe` (`natal.js`).

### Cómo están hechos, y cómo añadir otro

- **El aspecto de cada pueblo** va en el `cfg` de su POI, en el Blueprint: Cantalba tiene un arroyo con cuatro puentes, iglesia de madera y paseo de
  flores; Altaguarda, iglesia románica en lo alto de la escalinata y alameda de arces; Calallave, ermita de espadaña y paseo de cipreses;
  Claraluz, un canal con su puente, iglesia gótica y paseo de flores. Si cambias una de esas opciones, las casas se mueven: revisa las puertas (`casa`)
  y los `sitios` de su gente en `natal.js`, y los del prólogo en `origenes.js`.
- `natal.js` tiene las reglas, sin Three.js (con `test/natal.test.js`); `natal-escena.js`, el mapa (`ModoNatal`, una región más);
  `mazmorra-natal.js` (`MazmorraNatal`), lo común de las mazmorras: boca cerrada, tres toques, esquirla, oleada, jefe, cofres y guía;
  `raices-escena.js` y `guardia-escena.js`, lo propio de cada una.
- **Otro pueblo natal:** una entrada en `NATALES`, su mapa en `MAPAS` (`regiones.js`), `lugar`, `inicio`, `llega` y `pasos` en
  `ORIGENES`, la clase de su mazmorra en `MAZMORRAS` (`natal-escena.js`), su modo en `main.js` y su puerta en el reino con
  `abierta: puertaNatal(…)`. Pasos que ya existen: `habla`, `marcas`, `pelea`, `bajar`, `campanas` o `cadenas` (los tres toques), `esquirla`,
  `jefe`, `rescate` o `relevo` (lo que deja el pueblo en paz), `puerta` y `llegar`; los que llevan `dentro` ocurren en la mazmorra.

Para cambiar un prólogo basta con sus datos en `ORIGENES`: `pasos` (`marcas`, `pelea`, `esquirla`, `llegar`), lo que lo rodea (`decorado`) y sus
escenas. Los planos con `en` se encuadran solos donde esté ese héroe (`encuadre`). Mientras dura, las fieras del reino no salen a menos de 45 m de sus sitios
(`despejado`). Quien se va antes de acabarlo (habla con un vecino o cruza una
puerta) sigue con la historia sin quedarse atascado.

## La historia (`js/historia.js`, `js/guia.js`)

Los encargos de los vecinos y la misión principal son una sola historia, en diez capítulos que van en orden:

| Capítulo | Pasos |
|---|---|
| I · El pan del valle | Curro y sus sacos → **Runa de Savia** → primera mejora en la forja → los tótems → **Raigón** → Sello del Bosque |
| II · La puerta de piedra | Curro cuenta adónde lleva la puerta que ha encendido el Sello → cruzarla → alistarse → **el primer contrato** de un gremio, con su armadura |
| III · La canción del agua | Rosario: los lobos y después las ovejas (con Trufa) → **Canción del Agua** → los cristales → **Ondina** → Sello de la Cascada |
| IV · El invierno de los Doce ⚒️ | De vuelta al valle: el maestro manda a **Sierra Callada** → Sabina, tres almenaras y **Cryon** → un **arma de grado C** → la armadura del **grado C** |
| V · El fuego del juramento | El Ermitaño y la dragona Brasa → **Ascua del Juramento** → **Gromak** → Sello del Bastión |
| VI · Los que no volvieron ⚒️ | El segundo contrato del gremio, para dar descanso a uno de los suyos → **las Arenas de Nahir**: Zulema, tres relojes de sol y **Nekhemet** → un arma y la armadura de **grado B** |
| VII · El último velador | El Ermitaño → la Cripta de los Doce: tres lámparas y **Orvan** → contárselo al Ermitaño |
| VIII · Lo que callan los gremios ⚒️ | El tercer contrato, con el señor del gremio → **la marca**, que abre la cúpula de la cumbre → **la Fragua Honda**: Candela, tres fraguas y **Brontes** → un arma y la armadura de **grado A** |
| IX · Los doce votos ⚒️ | La puerta violeta → **el Corro de los Doce**: el Ermitaño, tres rondas con los otros tres héroes al lado y un duelo a solas con **tu reflejo** → la armadura de **grado SR**, y los tres suben contigo a la cumbre |
| X · El Umbral Roto | El Arco de los Titanes → la cumbre → el Guardián Colosal, que pide grado SR |

**Los capítulos ⚒️ son de entrenamiento** (`entreno` en `CAPITULOS`): cada grado de armadura llega con uno, después de una prueba que ha
costado. Al empezarlo se pregunta (`_preguntarEntreno` en `js/aventura.js`) si se vuelve al valle o se sigue con lo puesto, y la respuesta se guarda en
`partida.entreno` (`{ C: 'va' | 'salta' }`). Quien lo salta puede retomarlo desde el diario. Solo la marca del capítulo VIII es obligatoria.

**La dureza por grado** (`js/nivel.js`): `PIDE` dice qué grado pide cada zona de cada mapa. Por debajo, los enemigos aguantan y pegan más: con un
grado de menos, ×1,6 de vida y ×1,9 de daño; con dos, ×2,2 y ×3; con tres o más, ×3 y ×4,5. Lo avisan el título de la zona (☠), el Ermitaño y lo que se lee al
caer. Con el grado que toca, el juego es como siempre. En `?cripta` y en la partida `libre` no se aplica.

- La prueba de cada Sello duerme tras una cortina de runas hasta que el vecino entrega lo que la despierta (`selloAbierto`,
  `premio` en `encargos.js`). Al tocarla antes, dice a quién hay que ver. El resto del mapa se puede explorar sin orden.
- El paso actual está siempre arriba, con su capítulo; en la brújula, con distancia (si queda a un lado, pegado al borde con
  una flecha); en el mundo, con una columna de luz dorada, y en el mapa, con una marca que late.
- El capítulo y el paso **no se guardan**: se deducen de la partida (`pasoActual`). En una partida anterior, un Sello que ya
  brilla da por hecho su capítulo, y los encargos que quedaran son opcionales.
- El Arco se abre con el tercer Sello, pero la cúpula de la cumbre solo deja pasar con los tres Sellos y la marca de un gremio
  (`cimaAbierta`): vale cualquiera de los tres, y también si se ganó antes de llegar al capítulo VIII. La Cripta no es obligatoria: quien
  venza al Guardián sin bajar la encuentra abierta en el diario (`aparte`). Una partida ya terminada sigue terminada.
- Cada gremio cuyo señor se vence cuenta un secreto del Guardián Colosal que ayuda en el combate final (`SECRETOS` y `ayudas`, en
  `js/gremios.js`): el Yunque, +20 % de daño; el Halcón, avisos un 25 % más largos; el Velo, dos Cristales de Enlace en vez de tres.
- **La puerta de piedra** duerme tras una cortina de runas hasta el primer Sello (`puertaAbierta`, `estadoPuerta` y lo que dice Curro, en
  `js/gremios.js`; `sincronizarPuerta` en `js/mundo.js`) y se enciende en la escena del capítulo II. Rosario no pide nada hasta que se lleva la
  armadura de un gremio (`trasGremio`, `conGremio`). Al llegar al valle, una escena dice dónde se está y llama quien dirige el gremio del héroe
  (`escenaLlegada`); allí, en cuanto la historia sigue en el reino, la guía lleva de vuelta a la puerta (`_paso` en `js/expedicion.js`).
- Los capítulos II, IV, VI, VIII y IX acaban en el otro mapa: `partida.verCap` recuerda que la escena del siguiente está por ver, y se ve al volver al reino.
- Para añadir un paso: una entrada `{ texto, destino, hecho }` en `CAPITULOS` y, si el `destino` es de un tipo nuevo, su sitio
  en `_destino()` de `js/aventura.js`. `test/historia.test.js` recorre la historia entera.
- Por tu cuenta quedan las Antorchas del Viento, los cofres y los campeones.

## Los jefes de los Sellos (`js/jefes.js`, `js/jefes-ia.js`, `js/jefes-gromak.js`)

Las pruebas de los tres Sellos despiertan a un jefe, y el Sello brilla al vencerlo. Cada uno se vence con lo que su prueba enseñó:

| Jefe | Está protegido por | Cómo herirlo | Ataques | Reliquia |
|---|---|---|---|---|
| Raigón, el Primer Roble | Su corteza | Atraerlo hasta el haz de luz de los tótems (una franja en el suelo marca por dónde pasa), que se la quema 7 s. El haz tarda 13 s en volver | Zarpazo, raíces en línea, semillas que dejan zarzas | Savia de Raigón: los viales curan un 25 % más |
| Ondina, la Voz Ahogada | Ser de agua | Devolverle su canción: disparar la Lanza a los cristales que ha encendido, en orden. Cuaja 7,5 s | Chorros bajo los pies, agujas de agua, coletazo y ola (se salta) | Perla de Ondina: la Lanza cuesta un 30 % menos |
| Gromak, Caudillo del Umbral | Su armadura | Esquivar su embestida delante de un pebetero encendido (la franja del suelo se vuelve dorada si va a chocar). Se estrella y el fuego le pone la armadura al rojo 7 s. Ese pebetero tarda 9 s más en volver a arder | Tajo de hacha, sismo (se salta), embestida y, desde los dos tercios, salto | Cuerno de Gromak: la Sobrecarga dura un 40 % más |

- A los dos tercios y al tercio de su vida atacan más deprisa, Raigón echa más raíces y la canción de Ondina gana una nota (1, 2 y 3). Gromak llama entonces a dos orcos, que caen con él.
- Protegidos les llega el 18 % del daño (`CORAZA`), así que insistir no sirve. La barra azul indica que lo están; la naranja, que se les puede herir.
- Al morir, descansar o alejarse se curan y vuelven a dormir junto a su prueba. La prueba no se repite.
- El jefe pendiente **no se guarda**: se deduce de la prueba hecha y el Sello apagado (`jefesPendientes`). Un Sello que ya brillaba sigue brillando.
- Mientras pelean, las demás criaturas de alrededor se apartan (`_apartarse` en `enemigos.js`).
- Los modelos de Raigón y Ondina se hacen por código (corteza con la textura de Poly Haven del motor; Ondina, un tubo que se rehace en cada fotograma). No añaden descargas ni luces.
- Gromak (`js/jefes-gromak.js`) usa un modelo animado, `modelos/gromak.glb`. Su explanada y sus tres pebeteros, que salen del suelo al arder los braseros, están en `FRAGUA` y `PEBETEROS` (`js/jefes.js`).

## La Cripta de los Doce (`js/cripta.js`, `js/cripta-escena.js`)

Mazmorra de dos pisos, hecha con el generador del motor. Es el capítulo VII: el Ermitaño manda bajar, y a él se le cuenta el final
(`estadoCripta`, `DICHOS_CRIPTA`). Su puerta está en el Bastión, junto a las ruinas, con un velo de runas que se deshace al vencer a
Gromak.

- **Tres lámparas votivas** (Aldara, Teón y Nadir). Con la sala despejada se encienden: curan, guardan, prenden el arma 40 s (un 40 %
  más de daño a los esqueletos) y son el sitio donde se despierta al caer. Descansar en una encendida devuelve a los enemigos de las
  otras salas. Con las tres se abre la puerta alta de la catedral.
- **Cofres y llave**: la llave de la cámara del tesoro está en una capilla. Dentro, el *Cáliz de los Doce* (+1 vial). En la última
  lámpara espera **Urzog, Saqueador de Tumbas**.
- **Orvan, el Velador** (`js/jefes-velador.js`), en la nave. Su armadura está helada: solo le hiere un arma que arda, y se prende al
  pasar junto a un pebetero encendido (11 s; el pebetero tarda 13 en volver). Cada cinco ataques sopla el frío y lo apaga todo: con
  bastante daño de fuego mientras alza la espada se le rompe la guardia, y si no, toca alejarse. A media vida levanta a tres muertos.
  Deja la *Vela del Velador*: levanta una vez al caer, hasta el próximo descanso.
- El mapa (M) enseña dentro el plano de lo descubierto, por pisos, y la guía sigue el camino real por los pasillos.

Cómo está hecho: `cripta.js` son las reglas, sin Three.js (con `test/cripta.test.js`); `mazmorra-escena.js`, lo común a cualquier mazmorra del
juego (la clase `Mazmorra`: bajar, subir, puertas, cofres, guía y plano); `cripta-escena.js`, lo propio de la Cripta: lámparas y velos; `cripta-enemigos.js`, el gestor de enemigos de dentro (rutas por la rejilla de la mazmorra, sin ver ni pegar a
través de los muros). `aventura.js` usa dentro un fotograma aparte (`_actualizarDentro`): el reino espera quieto.

El plano va hecho en `mundo/cripta.plano.json`, no como semilla: así la Cripta no cambia aunque cambie el generador, y las partidas
guardadas siguen valiendo. Salió de la versión 1 del generador, que ya no se puede repetir. `herramientas/cripta/plano.mjs --nueva`
hace otro con las opciones del POI `cripta_doce`, pero mueve las salas de sitio: solo si se quiere una Cripta distinta.

## El Valle de los Gremios (`js/regiones.js`, `js/expedicion.js`)

Segundo mapa del juego (896 m), al que se cruza por la puerta que hay fuera de la Ciudadela. Tiene tres aldeas, una para cada manera
de pelear, y en cada una un maestro con tres contratos, un armero y un señor que vencer. En la historia son los capítulos II (la primera armadura), IV, VI, VIII y IX (los siguientes grados): los gremios
armaron a los Doce y, por encargo de Osric, al Guardián Colosal; la grieta ha despertado lo que enterraron. Se puede volver cuando se quiera desde el primer Sello:

| Aldea | Gremio y héroes | Maestro | Material | Señor |
|---|---|---|---|---|
| Peñahierro | Yunque: Darian | Brunilda | Hierro negro | Magmor, que hace llover rocas |
| Hondarama | Halcón: Aelis y Zuri | Leandra | Cuero curtido | Asterón, que embiste y se aturde contra las piedras |
| Torrevela | Velo: Lyra | Isaura | Éter cuajado | Osric, que llama a sus muertos y mientras tanto es invulnerable |

- **El aspecto de cada aldea** va en el `cfg` de su POI: Peñahierro lleva muralla ciclópea con torre señorial, plaza de soportales, iglesia románica
  y paseo de setos; Hondarama, plaza triangular, arroyo con dos puentes, iglesia de madera y alameda; Torrevela, arroyo, iglesia de cúpulas y paseo de
  flores. Los caminos del cruce entran por sus puertas. Si cambias una opción o un camino, las casas se mueven: revisa puertas, `sitios` y guardias en `valle.js`.
- **Armaduras por grado** (`js/armaduras.js`): D → C → B → A → SR, una escala por gremio. Alistarse da el D, y todos los héroes de ese gremio se lo ponen; los demás los forja el
  armero con ecos y material, y cada uno pide un contrato más. El segundo contrato no se ofrece hasta el tercer Sello, ni el tercero hasta vencer a Orvan (`ofrece` en `js/gremios.js`), y además el C pide la lección de la nieve, el B, la de la arena, el A, la del fuego, y el SR, los doce votos del Corro (`LECCIONES` en `js/gremios.js`). Lo recién forjado se lleva puesto. Quien ya hubiera acabado la historia y vencido a los tres señores puede forjar el SR sin pasar por el Corro. Lo que mejora cada grado
  depende del gremio (`bonos` en `CLASES`) y vale también en el reino; el **aspecto** se elige aparte (menú de pausa → «Armadura») y el conjunto trae su arma, que manda en la forma de pelear.
- **Viajar recarga la página**: dos mundos a la vez no caben en la memoria de una tableta. `partida.lugar` dice en qué mapa estás y
  `partida.sitios` guarda lo de los demás (posición, hogueras, marca y zonas vistas).

### Sierra Callada (`js/nieve.js`, `js/nieve-escena.js`)

Tercer mapa (640 m), al que se cruza por la puerta blanca del valle cuando el maestro del gremio lo manda. Es la lección del grado C:

- **El frío** (`FRIO` y `enfriar`): sube al raso, más de noche, y baja junto a las hogueras y las almenaras encendidas. Correr y pelear lo frenan y un
  vial lo quita casi del todo. Con la barra ❄ llena se pierde vida. Vencido Cryon, el héroe queda `curtido` y apenas lo nota.
- **Tres almenaras** (`ALMENARAS`): cada una se enciende cuando no queda ningún enemigo a menos de 26 m. Con las tres se deshace la cortina del Glaciar.
- **Cryon** alza una ventisca de la que solo salva una pira encendida, que al acabar queda apagada un rato. Mientras sopla no se mueve, y se le puede pegar.
- `ModoNieve` hereda de `ModoRegion`. Pruebas: `test/nieve.test.js`.

### Arenas de Nahir (`js/desierto.js`, `js/desierto-escena.js`)

Cuarto mapa (640 m), por la puerta dorada del valle cuando lo manda el maestro del gremio. Es la lección del grado B, y cuenta por qué los Doce
eran doce: los gremios habían mandado allí a cuarenta. La nieve enseña a no pararse; la arena, a no ceder el sitio:

- **Tres relojes de sol** (`RELOJES`, `RELOJ`, `aguantar`): al tocar uno salen tres oleadas de la arena, y hay que aguantar 45 s dentro del círculo.
  Fuera, el sol retrocede (y si llega a cero, se vuelve a empezar); sin nadie en pie, corre el triple. Lo que queda al acabar se deshace, sin botín.
- **Nekhemet** se hunde en la arena, persigue por debajo y sale donde esté el jugador (`ARENA` en `js/bestias-ia.js`). Si está sobre una de las cuatro
  **losas** enteras, se estrella contra ella y queda aturdido; la losa se parte y tarda 24 s en recomponerse. Con furia lo hace dos veces seguidas.
- Otro mapa con su lección: sus reglas (como `desierto.js`), su `Modo…` (hereda de `ModoRegion`) en `js/main.js`, su entrada en `MAPAS` y en `PIDE`, y
  en `LECCIONES` y `LECCION` (`js/gremios.js`); lo que pide su grado, en `faltaForja`. El recinto cerrado hasta ganárselo es el `cierre` de `MAPAS`.
  Pruebas: `test/desierto.test.js`.

### La Fragua Honda (`js/volcan.js`, `js/volcan-escena.js`, `js/rojo.js`)

Quinto mapa (640 m), por la puerta roja del valle, con el tercer contrato hecho. Es la lección del grado A: aquí forjaron los gremios la coraza del
Guardián Colosal. La nieve enseña a no pararse, la arena a no ceder el sitio y el fuego, a esperar el momento:

- **Lo que está al rojo** (`rojo` en `BESTIAS`, `js/rojo.js`): quema a quien le pega de cerca y aguanta mucho. Mojado se queda frío unos segundos: no quema y
  se parte. Se moja volcando una de las **cubas de temple** (`CUBAS`), con E o haciendo que un enemigo la rompa de un golpe. Se llenan solas.
- **Tres fraguas** (`FRAGUAS`): vencido su capataz, se forja un eslabón: el hierro sube de color y hay que golpear tres veces **en amarillo** (`HIERRO`).
  Pronto no se mueve; tarde, se pasa y hay que volver a calentarlo. Con las tres se queda sin aire la caldera.
- **Brontes** pelea al rojo: hay que llevarlo hasta las cubas. La **lava** quita un poco de vida, igual con cualquier armadura, y devuelve al último sitio seguro.
- `ModoVolcan` hereda de `ModoRegion`. Pruebas: `test/volcan.test.js`.

### El Corro de los Doce (`js/corro.js`, `js/corro-escena.js`)

El examen del grado SR, antes de la cumbre. Se entra por la puerta violeta del valle, al norte del cruce, con el grado A y los tres contratos de un
gremio. Doce estatuas en corro: cada una es un voto y se enciende al ganarlo. Las rondas se empiezan tocando el espejo del centro.

- **Tres rondas** (`RONDAS`), con los otros tres héroes peleando al lado. Cada una da tres votos y repasa una lección: en la del frío cae hielo donde
  estés (`HIELO`); en la de la arena hay que aguantar en el círculo del centro (`SITIO`); en la del fuego los enemigos van al rojo y se apagan con cada
  campanada (`CAMPANA`). Quien cae repite solo esa ronda. `avanzarRonda` lleva la cuenta, sin Three.js.
- **El duelo** (`js/reflejo.js`): tu armadura, tu arma y tus tres habilidades, en penumbra. Si repites el mismo golpe más de `aprende` veces, lo para;
  otro distinto, o una pausa, se lo hace olvidar. Tras su tercera habilidad queda sin aliento (`rendido`). Una habilidad nueva del héroe la sabe hacer sola,
  por su `tipo` (`golpesDe`).
- **Compañeros que pelean** (`js/aliados.js`; reglas en `js/auxilios.js`): `new Aliados(G)`, `traer()`, `poner(datos, sitios)` y `pelear(true)`. Cada uno busca
  enemigo, los de cuerpo a cuerpo se llevan a alguno (`e.rival`: ese enemigo pelea igual, pero contra el compañero) y cada tanto dan su ayuda: Darian cubre,
  Aelis entumece, Zuri marca y Lyra cura. Hincan la rodilla, pero no caen.
- **En la cumbre**: con los doce votos (`acompanan`), los tres pelean también contra el Guardián Colosal (`_subirAliados` en `js/aventura.js`). Pegan poco
  (`CIMA`): lo que cuenta son sus ayudas.
- Quien salta el examen puede subir igual, pero a solas y con la cumbre más dura (`PIDE.reino.cumbre` es 5).
- `ModoCorro` hereda de `ModoRegion`. Pruebas: `test/corro.test.js`.

### Las armas (`js/arsenal.js`, `js/arsenal-escena.js`)

Veinte familias de armas, cuatro por grado (`FAMILIAS`), con una pieza para cada manera de pelear: espada con escudo, mandoble, hojas, bastón y arco. Una
familia vale para los cuatro héroes; cada uno empuña la suya. El grado da daño (`DANO`) y cada familia tiene su `rasgo`. Se consiguen de cuatro maneras:

| Cómo | Cuáles |
|---|---|
| Al alistarse | Recluta (D) |
| Forjándolas (`pide`): los enemigos sueltan seis clases de **trofeos** (`SUELTA`), y cualquier armero las hace con ellos y con ecos | tres de D, tres de C, tres de B, dos de A y dos de SR |
| Quitándosela a un **coloso** | Cruzado (C), Glaciar (B), Tormenta (A), Dragón Soberano (SR) y, con los cuatro vencidos, Vacío (SR) |
| En la **Cripta de los Doce** | Carmesí (B), que lleva Urzog y también se puede forjar, y Cristal Nocturno (A), en la cámara del tesoro. A quien ya pasó por allí se le dan al volver a bajar |

- En los capítulos IV, VI y VIII el arma va **antes** que la armadura (`arma` en `js/historia.js`); vale cualquiera de ese grado o mejor, venga de donde venga, y quien ya tiene la armadura no la necesita. La guía
  dice qué cazar y dónde (`armaQueToca` en `js/gremios.js`, `_caza` en `js/expedicion.js`). Un arma va, como mucho, un grado por delante de la armadura.
- El modelo del héroe lleva su arma en un material aparte (`Arma` y `Escudo`): `Manos` la oculta y pone la forjada en la mano. Un conjunto nuevo tiene que salir así de `herramientas/heroes/componer.mjs`.
- Las piezas salen de Armaduras-glb con `herramientas/armas/hornear.mjs`, y sus fotos del menú, con `fotos.mjs`. Otra familia: su nombre en `TEMAS`, sus archivos y una entrada en `FAMILIAS`.

### Los cotos de caza y Yago, el forjador (`js/cotos.js`, `js/oficio.js`, `js/cotos-escena.js`, `js/forjador.js`)

El reino mide 768 m. Alrededor de lo de siempre, que no se ha movido, hay cinco **cotos** donde los monstruos vuelven a los 40 s:

| Coto | Grado de lo que sueltan | Dónde | Cabecilla |
| --- | --- | --- | --- |
| Los Barbechos | D | al sur | Osorio, el Aparcero |
| El Encinar de los Colmillos | C | al oeste | Abuela Zarza |
| La Cantera Rota | B | al este | Drogga, la Capataz |
| Los Túmulos | A | al noroeste | El Rey de Debajo |
| La Herida | SR | al nordeste | Lo que Cayó |

- **Monedas** 🪙: las suelta cualquier enemigo, en todos los mapas. En un coto, encadenar enemigos (racha) las multiplica hasta ×2.
- **Piezas**: una por grado, solo en su coto. Cuatro de un grado se funden en una del siguiente.
- **Recetas** 📜: caen a veces y siempre del cabecilla, que sale al caer doce enemigos de su coto. También se compran.
- **Yago**, en su fragua junto al camino de entrada, forja (receta + piezas + monedas), templa (tres veces, +4 % de daño cada una) y da
  tareas. Es otro camino a las mismas armas: los gremios siguen forjándolas con trofeos y ecos, con la misma condición de grado.

`oficio.js` son solo reglas y precios (tests en `test/oficio.test.js`). Un coto nuevo: su entrada en `COTOS`, su hoguera `puesto_…` en el
Blueprint, su grado en `PIDE.reino` (`js/nivel.js`) y su rótulo en `js/mapa.js`; si usa enemigos que el reino no carga, en `carga`. Solo está
poblado el coto en el que se está. Las hogueras `puesto_…` no cuentan entre las doce.

### Los colosos (`js/colosos.js`, `js/colosos-ia.js`)

Uno por mapa, de 7 a 12 m, con un arma clavada en el lomo. Son opcionales y duermen medio enterrados hasta que alguien se acerca. De pie casi no notan los golpes; los
seguidos los hacen caer de rodillas (`RODILLA`), y entonces duele. Barren, pisan, hacen llover rocas y saltan sobre quien se aleja.

| Coloso | Dónde | Grado que pide | Arma |
|---|---|---|---|
| Oldrun | Valle de los Gremios | D | Cruzado (C) |
| Mammorak | Sierra Callada | C | Glaciar (B) |
| Karkinos | Arenas de Nahir | B | Tormenta (A) |
| Ferrum | La Fragua Honda | A | Dragón Soberano (SR) |

Otro coloso: su entrada en `COLOSOS`, su ficha con `coloso`, `arma` y `lomo` en `BESTIAS`, su sitio en `bestias` y su zona (`…_ensayo`) en `MAPAS` y en `PIDE`. Pruebas: `test/arsenal.test.js`.

### Ampliarlo

| Para añadir… | Se hace |
|---|---|
| un enemigo | `node tools/enemigos/traer.mjs <kit-web> <id>`, su ficha en `BESTIAS` (`js/bestiario.js`) y su sitio en `bestias` del mapa. Cómo se mueve y golpea ya está en `js/bestias-ia.js` |
| un conjunto | se exporta con `herramientas/heroes/` y la cara del héroe que lleva esa arma, va a `modelos/conjuntos/<id>.glb` con su foto `.webp` y se apunta en `CONJUNTOS` |
| un contrato | una entrada más en `contratos` de `js/gremios.js` (`GREMIOS`) |
| un vecino | una entrada en `GENTE_VALLE` (`js/valle.js`) |
| otro mapa | su Blueprint en `mundo/`, una entrada en `MAPAS` (`js/regiones.js`) y una puerta que lleve a él. Lo abre `ModoRegion` (`js/expedicion.js`), que hereda del reino el combate, el HUD, las hogueras y el guardado |

`test/gremios.test.js` comprueba que todo lo que nombran esos datos existe y que cada contrato se puede cumplir. Los modelos de los
enemigos salen del kit de Enemigos-juveniles- y los de los conjuntos, de Armaduras-glb.

## Las doce hogueras (`js/doce.js`, `js/apagadas.js`)

Después de vencer al Guardián, el Ermitaño pide encender las seis hogueras que se apagaron. Las cenizas están en el mapa desde el
principio, cada una con una losa que recuerda a su Guardián. Se hacen en el orden que se quiera, y la guía lleva a la más cercana
o a la que se toque en el mapa.

| Hoguera | Dónde | Prueba |
|---|---|---|
| De la Linde | Suroeste | Reunir tres haces de leña |
| De las Piedras | Oeste | Repetir el canto de cuatro piedras: tres rondas de 3, 4 y 5 notas |
| De Levante | Este del lago | Dar a cinco fuegos fatuos con la Lanza en 40 s |
| De la Cañada | Norte | Llevar la llama desde la Hoguera del Arco en 28 s; cada golpe quita 4 s |
| De la Brecha | Norte | Solo de noche: resistir tres oleadas |
| Del Primer Guardián | Cumbre | Duelo contra su sombra |

- Cada hoguera encendida es una más: se descansa y se viaja a ella. Con más de cinco destinos, se viaja desde el mapa.
- Morir, descansar o alejarse cancela la prueba en curso, sin más pérdida.
- Al volver con el Ermitaño hay una escena nocturna y se recibe la **Llama de los Doce** (+25 % de daño). Desde entonces, cada
  noche se ven doce columnas de luz.
- Se guarda en `partida.doce` y en `partida.hogueras`. Tiempos, oleadas y leña están en `RETO`.

## Vecinos y encargos (`js/encargos.js`, `js/vecinos.js`)

Tres vecinos cuentan qué pasó en el reino y hacen sus encargos cuando la historia llega a ellos. Un «!» sobre la cabeza indica que tienen algo que pedir.

| Vecino | Dónde | Encargo | Ecos |
|---|---|---|---|
| Curro, el alcalde | Junto a la puerta de la ciudadela | Recuperar 4 sacos de grano | 90 |
| Rosario, la molinera | Al lado del molino | Ahuyentar 6 lobos | 100 |
| Rosario (después) | Al lado del molino | Llevar 3 ovejas perdidas al corral del molino | 120 |
| El Ermitaño | En el campo, al este | Vencer a Brasa | 150 |

El encargo del capítulo es el objetivo principal (los demás salen debajo), y la brújula y el mapa marcan los sacos, los lobos, las ovejas o el cubil.

**Ovejas y Trufa** (`js/pastoreo.js`). Acércate a una oveja perdida y llámala (E o el botón de usar): te sigue, y puedes llevar
varias. Si se le acerca un enemigo que está peleando se asusta y hay que volver a llamarla; si la dejas a más de 42 m, espera
donde está. Con el encargo, Rosario te presta a **Trufa**, su perra pastora: va contigo (también a caballo), ladra hacia los
enemigos a menos de 30 m que aún no te han visto —salen 7 s en la brújula con 🐾— y hacia las ovejas que faltan, y el rebaño anda
más ligero. No pelea ni la atacan. Hablando con Rosario puedes dejarla en el molino o llevártela otra vez.

### La gente de la Ciudadela (`js/ciudadanos.js`)

Diez habitantes con nombre: guardias en la puerta sur (uno hace la ronda), panadera, aprendiz, mercader con su puesto, tejedora,
hortelana, herrero y carretero. **Vuelven con la historia**: tres o cuatro al empezar, más con cada Sello, todos al final, y
en la plaza saludan en la escena de cierre. Van solos de un sitio a otro por las calles, se paran, charlan entre ellos, saludan,
de noche se meten en casa y, si se acerca un enemigo, corren a refugiarse; los guardias, no. Al pasar cerca dicen algo en un
bocadillo; con E (o ✋) se paran y siguen hablando. La primera frase de cada tramo orienta hacia lo que toca hacer.

**Sonidos** (`_actualizarSonidos`; motor: `js/sonido-lugares.js`): la cascada (casi muda hasta recuperar su Sello), la fuente, las hogueras, el gentío del mercado y de la plaza (más
fuerte cuanta más gente ha vuelto; de noche o en combate, callado), los grillos de noche, el martillo de Bruno en su yunque y la
campana de la torre, que toca tres veces al anochecer y dos al alba. Se oyen según la distancia y el lado. Al hablar, cada uno
murmura con su voz (`VOCES`) siguiendo el ritmo del texto: habitantes, vecinos y escenas. En la pausa, «Voces: sí/no». Todo se
sintetiza en el navegador, y al cambiar de aplicación el juego se calla.

En calidad Baja solo salen cinco. Para añadir a alguien: una entrada en `CIUDADANOS` (cinco listas de frases, una por tramo),
su sitio en `PUBLICO` y, si estrena modelo, `herramientas/aldeanos/` y `MODELOS` con `aparte: true`.

### Los favores de los habitantes (`js/favores.js`, `js/favores-escena.js`)

Seis encargos cortos y opcionales, cada uno distinto. Quien pide algo lleva un «!»; quien espera noticias, un «?». Salen en la
brújula, en el mapa y en el diario, pero la guía de la historia no pasa por ellos: solo señala el camino mientras se está
haciendo uno. No faltan ni en calidad baja.

| Quién | Desde | Qué hay que hacer |
| --- | --- | --- |
| Jimena | 1 Sello | Encontrar tres tintes con tres adivinanzas. Al terminar, su bandera ondea en la puerta sur |
| Anselmo | 1 Sello | Defender la puerta sur de noche, con él y Benito, en tres oleadas. Se puede esperar a que anochezca |
| Casilda | 2 Sellos | Llevar pan a tres hogueras en 80 s (con el poni) |
| Elvira | 2 Sellos | Atrapar cinco cerdos sueltos por las calles |
| Benito | 2 Sellos | Seguir unas migas hasta Nico y traerlo. Se encoge si hay enemigos cerca |
| Lope | 3 Sellos | Escoltar su carreta del lago a la plaza. Se para si te alejas o si hay asalto |

- Los que se pueden perder (puerta, pan y carreta) se repiten hablando otra vez con quien los pide.
- Los enemigos con `e.meta = { x, z, r }` van a por ese sitio, no a por ti, hasta que les pegas o te cruzas (`_aMeta` en `enemigos.js`).
- La carreta sigue `CARRETA.ruta`, comprobada contra casas y árboles. Si cambias el pueblo o el camino del lago, revísala.

### El puesto de Samir y la herrería de Bruno (`js/comercio.js`)

Se paga con ecos (❖). Los dos salen en el mapa y, de cerca, en la brújula (🏺 y ⚒️); atienden también de noche y en calidad Baja.

- **Samir**, en la plaza desde el primer Sello: dos frascos (+1 vial cada uno, para siempre), comida que dura 8 minutos de juego
  (+30 de aliento, +30 de vida o +20 % de daño; solo una a la vez) y rumores, que marcan en el mapa el cofre o el campeón más cercano
  que no conoces.
- **Bruno**, junto a su yunque desde el segundo Sello: graba una runa en el arma a cambio de ecos y del trofeo de un campeón. Hay cuatro,
  con tres niveles; se lleva una puesta y cambiarla es gratis. Vharek da la de Ascua (el tajo sigue quemando), Colmillo Gris la de
  Sangre (recuperas vida), Grom la de Escarcha (los enemigos van más lentos; el Guardián y la dragona, la mitad) y Zarpa Negra la de
  Trueno (el tercer tajo descarga rayos). La estela de la espada toma el color de la runa.

Los campeones vencidos en una partida anterior cuentan como trofeo. Los efectos sobre los enemigos están en `Enemigos.quemar` y
`Enemigos.enfriar`; los del jugador, en `_runa` (`aventura.js`).

## Poni, día y noche, música

- **Poni** (`js/montura.js`): espera cerca de la puerta de la ciudadela y acude al silbido desde cualquier sitio. Va a
  7,5 m/s al paso y a 15,5 m/s al galope, sin gastar estamina (a pie son 5,8 y 10,2). Atacar, esquivar, beber, hablar o
  recibir un golpe desmonta. No entra en la arena del Guardián.
- **Día y noche** (`js/ciclo-dia.js` del motor): el día dura unos 14 minutos y la noche, 7. De noche salen dos manadas y tres
  enemigos más (`MANADAS_NOCHE` y `NOCHE`), que se van al alba. En las hogueras se puede dormir hasta el alba o esperar a la
  noche. La hora se guarda con la partida. En la tormenta del Guardián, el ciclo se detiene.
- **Música** (`js/musica-generativa.js` del motor): se compone sola, sin archivos, con cuatro climas: calma, noche, combate y
  jefe. Se quita y se pone en el menú de pausa.

## Mapa del reino (`js/mapa.js`)

Botón 🗺, tecla N o «Mapa» en la pausa y en las hogueras. El terreno lo dibuja el motor (`js/mapa-ilustrado.js`).

- Las regiones sin pisar salen tapadas (`partida.regiones`). Los sellos se ven siempre; las hogueras, al descubrirlas; los
  campeones y los cofres, al entrar en su región. ✓ marca lo ya hecho.
- Tocar el mapa o un marcador pone una marca 📍 (`partida.marca`) que sale en la brújula y se quita al llegar.
- Si se abre descansando, tocar otra hoguera descubierta viaja hasta ella.

## Progresión

- **Sello del Bosque** (oeste): gira los tres tótems (E o Lanza) hasta que el haz recorra los tres y llegue al santuario.
- **Sello de la Cascada** (este): toca el pedestal junto al lago, memoriza la melodía de los cristales y dispárales con la Lanza en el mismo orden antes de 22 s. Los tres cristales rodean el lago a 20–55 m del pedestal, dentro del alcance de la Lanza (unos 80 m). Una pasarela de madera (KonstruktJS) entra en el lago para apuntar mejor. En la región, la brújula los marca con ◆.
  El lago usa el agua realista del motor (WateryJS, `lake.realistic`): refracción del fondo, cáusticas, reflejos y
  espuma en la orilla. Al caminar o esquivar por el agua salen ondas, y la Lanza que cae al lago salpica. En calidad
  Baja, o sin WebGL2 con búferes en coma flotante, se ve el agua clásica.
- **Sello del Bastión** (noroeste): enciende los tres Braseros del Juramento (E de cerca o la Lanza), defendidos por centinelas:
  1. al pie de la rampa, junto a una arcada en ruinas;
  2. arriba de la rampa, junto a un muro de sillares;
  3. en el centro del Templete del Juramento, en la meseta.

  Apagados echan humo y brasas tenues, y la brújula marca con 🔥 los que faltan. Dos agujas de arenisca (GeoloJS) rodean la meseta.
- Cada sello lanza una cinemática con un pilar de luz que forma un arco hacia el Portal Norte. Con los tres se disuelven las barreras del Arco de los Titanes y de la cumbre.
- **Guardián Colosal del Umbral** (cumbre): barrido, golpe sísmico (salta o esquiva la onda) y aplastamiento. Al 50 % de vida, `WorldAPI.patch()` desata una tormenta con clima realista (AllWeatherJS: lluvia que choca con el suelo y rayos con trueno; en calidad Baja, la lluvia clásica). El jefe se protege con un escudo y hay que destruir 3 Cristales de Enlace. La victoria aplica otro `patch()` con un amanecer dorado.
  Al 25 %, las ondas sísmicas vienen de dos en dos y llueven rocas de la grieta (círculos en el suelo). Las ondas viajan hasta 24 m aunque el Guardián ya esté en otra cosa.
- **Prueba del Viento** (opcional, sureste): en el **Desfiladero de las Agujas**, un pasillo entre paredes y agujas de arenisca (GeoloJS) con una arcada en ruinas a la entrada (KonstruktJS).
  - Enciende a mano (E) las 4 Antorchas del Viento, de llama azul, antes de que pasen 30 s desde la primera. Si no, el viento las apaga.
  - Lo custodian una bestia, un orco y un chamán.
  - Al lograrlo se abre el cofre del abrigo de roca del fondo, con la Pluma del Halcón.
- 4 cofres con reliquias: Corazón de Granito (+25 de vida), Aliento del Viento (+25 de estamina), Filo del Alba (+20 % de daño) y Pluma del Halcón (+1 vial de curación).
- Hay seis hogueras, y otras seis apagadas que se encienden después del final. El Ermitaño te cede la suya al aceptar su encargo: si caes ante la dragona, vuelves allí.
- Autoguardado en `localStorage` (`cronicas-umbral-roto.v1`) cada 25 s, en hogueras, sellos y cofres.

## Arquitectura (`js/`)

| Módulo | Responsabilidad |
|---|---|
| `estado.js` | Lógica pura (sin Three.js ni DOM): estadísticas, daño, Sobrecarga, viales, puzles y guardado. Probado en `test/estado.test.js` |
| `comercio.js` | Lógica pura del puesto de Samir y la herrería de Bruno: precios, comidas, rumores, runas y su guardado |
| `audio.js` | Web Audio procedural: música (`js/musica-generativa.js`), viento, pads, tajos, impactos, cristales, rugidos, fanfarria |
| `vfx.js` | Partículas en pool, estelas, telegrafiados, ondas, pilares de los sellos, barreras rúnicas, haces |
| `jugador.js` | Héroe animado (los cuatro de `herramientas/heroes/` y sus armaduras, un clip por acción del combate: `CLIPS_HEROE` y lo que cambie `animacion` en `MODELOS`); si el modelo falta, caballero procedural. Física con `MundoSDK.resolverCapsula` (colisiones reales) y cámara de hombro con cinemáticas |
| `enemigos.js` | IA y combate: Centinelas Caídos y Saqueadores (cuerpo a cuerpo; el Saqueador lanza además su hacha a media distancia, ajustes en `HACHA`), Chamanes (orbes a distancia), Arqueros (flechas rectas que se esquivan, se cortan con la espada o paran las rocas; ajustes en `TIRO`), Bestias Acorazadas (salto rápido) y el Guardián Colosal, con ataques telegrafiados |
| `origenes.js` | Las cuatro historias: prólogos, encuentros, quién se ha unido, qué habilidades se han aprendido y partidas de antes (datos y reglas) |
| `prologo.js` | El prólogo en marcha: marcas, peleas y decorado |
| `companeros.js` | Los otros héroes en el reino: encuentros, la plaza y la reunión de los cuatro |
| `personajes.js` | Los cuatro héroes jugables y el último que se llevó (`localStorage`). El estilo de combate está en `ESTILOS` (`estado.js`) |
| `ayuda.js` | Qué hace cada botón y cada habilidad, con sus números (`test/ayuda.test.js`) |
| `habilidades.js`, `habilidades-escena.js` | Las tres habilidades de cada arma: datos y reglas puras (`test/habilidades.test.js`), y objetivo, movimiento, daño y efectos |
| `jefes.js`, `jefes-ia.js`, `jefes-gromak.js` | Jefes de los Sellos: reglas puras, y modelos y comportamiento |
| `natal.js`, `natal-escena.js`, `mazmorra-natal.js`, `raices-escena.js`, `guardia-escena.js`, `caja-escena.js`, `catedral-escena.js` | Los pueblos natales: reglas (lógica pura), su mapa, y sus mazmorras (lo común, la de Cantalba, la de Altaguarda, la de Calallave y la de Claraluz) |
| `cerradura.js` | Abrir una cerradura con ganzúa: reglas y el aro que se dibuja en pantalla |
| `mazmorra-escena.js` | Clase `Mazmorra`: lo común a las mazmorras del juego. La usan la Cripta y Las Raíces Hondas |
| `cripta.js`, `cripta-escena.js`, `cripta-enemigos.js`, `jefes-velador.js` | La Cripta de los Doce: reglas, escena, enemigos bajo tierra y su jefe |
| `modelos.js` | Carga los `.glb` animados de `modelos/` y reproduce sus clips (Idle, Walk, Run, Attack, Pounce, ElementalShot, Hit, Death) sincronizando el impacto con el telegrafiado. Si un modelo falta, el enemigo usa su versión procedural |
| `mundo.js` | Capa jugable sobre los POIs del Blueprint (por `_bpId`): puzles, hogueras, cofres, barreras, arena y cristales de enlace |
| `nivel.js` | Qué grado de armadura pide cada zona y cuánto más duro es ir con menos. Lógica pura (`test/nieve.test.js`) |
| `nieve.js`, `nieve-escena.js` | Sierra Callada: reglas (lógica pura) y escena |
| `desierto.js`, `desierto-escena.js` | Arenas de Nahir: reglas (lógica pura) y escena |
| `volcan.js`, `volcan-escena.js`, `rojo.js` | La Fragua Honda: reglas (lógica pura), escena y enemigos al rojo |
| `cotos.js`, `cotos-escena.js` | Cotos de caza: datos, y cómo se pueblan, la racha y el cabecilla |
| `oficio.js`, `forjador.js` | Monedas, piezas, recetas, temple y tareas (lógica pura), y el panel de Yago |
| `arsenal.js`, `arsenal-escena.js` | Armas por grado: trofeos, recetas y lo que cambia cada una (lógica pura), y el arma en la mano |
| `colosos.js`, `colosos-ia.js` | Colosos: reglas (lógica pura) y comportamiento |
| `corro.js`, `corro-escena.js`, `reflejo.js` | El Corro de los Doce: reglas (lógica pura), escena y duelo con el reflejo |
| `aliados.js`, `auxilios.js` | Los otros tres héroes peleando a tu lado, y sus ayudas (`auxilios.js`, lógica pura) |
| `historia.js` | Los diez capítulos: paso actual, pruebas cerradas y diario. Lógica pura (`test/historia.test.js`) |
| `dificultad.js` | Historia, Aventura y Leyenda: multiplicadores y preferencia (`test/dificultad.test.js`) |
| `doce.js` | Las doce hogueras: datos de las seis apagadas, sus pruebas y sus reglas. Lógica pura (`test/doce.test.js`) |
| `apagadas.js` | Lo que se ve y se toca de esas seis: losas, leña, piedras, fuegos fatuos, oleadas y columnas de luz |
| `escenas.js` | Planos y textos de las escenas de cada capítulo y del final (`test/escenas.test.js`) |
| `guia.js` | Columna de luz sobre el destino de la historia |
| `encargos.js` | Vecinos, diálogos y encargos: datos y lógica pura (probada en `test/encargos.test.js`) |
| `vecinos.js` | Modelos de los vecinos animados por código, avisos «!» y sacos de grano |
| `favores.js` | Los favores de los habitantes: textos, sitios, reglas y guardado (lógica pura, `test/favores.test.js`) |
| `favores-escena.js` | Lo que se ve y se toca de ellos: tintes, bandera, cerdos, migas, Nico, puerta y carreta |
| `ciudadanos.js` | La gente de la Ciudadela: quién vive en ella, por dónde anda y qué dice en cada tramo (lógica pura, `test/ciudadanos.test.js`). La anima el motor: `js/habitantes.js` |
| `pastoreo.js` | Las ovejas perdidas y Trufa, la perra pastora, sobre `escena.animales` del motor |
| `montura.js` | El poni: llamada, animación y postura del jinete |
| `mapa.js` | Mapa del reino: marcadores según lo explorado (lógica probada en `test/mapa.test.js`) y panel |
| `calidad.js` | Niveles de calidad gráfica (Automática/Baja/Media/Alta), preferencia guardada y aplicación al motor (incluido el agua realista del lago) |
| `tactil.js` | Mandos táctiles (joystick analógico, cámara por arrastre, botones de acción con multitáctil) y pantalla completa con giro a horizontal |
| `hud.js` | HUD DOM (`css/aventura.css`): título, brújula con marcadores, barras, sellos, avisos, paneles |
| `aventura.js` | Orquestador: carga, entrada, combate, jefe, cinemáticas, guardado, salida limpia |
| `main.js` | Arranque: `crearMundo()` del motor + `ModoAventura` enganchado a `mundo.alFotograma(dt)` |

El motor no sabe nada del juego: el editor no tiene ningún botón ni gancho. La app solo usa la API pública de
`js/runtime.js` (`crearMundo`, `alFotograma`, `escena`, `camara`, `renderer`) y `window.WorldAPI`.
Las luces decorativas del juego son halos y llamas emisivas, no `PointLight`: así no cambia el número de luces de la
escena ni se recompilan todos los materiales cuando aparecen o mueren enemigos.

## Capturas

| | |
|---|---|
| ![Título](docs/capturas/fase3-01-titulo.jpg) | ![Combate](docs/capturas/fase3-03-combate.jpg) |
| Pantalla de título sobre la panorámica en vivo | Combate con objetivo fijado contra un Centinela |
| ![Sello](docs/capturas/fase3-05-sello-cinematica.jpg) | ![Jefe](docs/capturas/fase3-06-jefe.jpg) |
| Cinemática del Sello del Bastión | Guardián Colosal: aplastamiento telegrafiado |
| ![Fase 2](docs/capturas/fase3-07-jefe-fase2.jpg) | ![Victoria](docs/capturas/fase3-08-victoria.jpg) |
| Fase 2: tormenta vía `WorldAPI.patch()` y escudo | Victoria |

Vistas de auditoría del mapa (`captureViews`): [hero](docs/capturas/fase2-hero.jpg), [aerial](docs/capturas/fase2-aerial.jpg), [walk_start](docs/capturas/fase2-walk_start.jpg).

Las capturas de juego salen de una partida automatizada en Chromium sin GPU (SwiftShader, sin bloom). Para que el
render por software cupiese en memoria se ocultó la hierba de pradera *solo en esa prueba*; en el juego real la hierba
está activa. Con GPU real el bloom hace brillar runas, pilares y barreras.

## Modelos de Salón 3D

El jugador y los enemigos comunes usan modelos creados con [salon-3d-mejoras](https://github.com/narcimarquez-eng/salon-3d-mejoras)
(generador de criaturas con esqueleto y animaciones):

| Archivo | Enemigo | Origen en Salón 3D |
|---|---|---|
| `modelos/esqueleto_guerrero.glb` | Centinela Caído (Bastión de las Ruinas, cumbre) | `esqueleto_guerrero/esqueleto_guerrero_ligero_animado.glb`. Pesos y animaciones rehechos en [`herramientas/humanoides/aldric/`](herramientas/humanoides/aldric/hacer.sh): lleva a dos manos el mandoble de hueso (hueso `Mandoble`) y suma `run` y los gestos de centinela `Guardia`, `Habla`, `Vigila` y `Saluda`. Sin patinar, a escala 1: `Walk` 1,25 u/s y `run` 3,6 u/s. El tajo de `Attack` cae a los 1,38 s de 2,51 y el de `StunCombo` a los 0,80 s |
| `modelos/orco_saqueador.glb` | Saqueador del Umbral (valle, bosque, cascada) y Grom | Del estudio de Armaduras-glb, como los héroes: Gromak con otras pieles y armas. 18.000 triángulos, una malla, 0,6 MB. Ver [`herramientas/heroes/`](herramientas/heroes/README.md). Pesos y animaciones rehechos después en [`herramientas/humanoides/saqueador/`](herramientas/humanoides/saqueador/hacer.sh): telas y escudo con hueso propio y clip `run`. Sin patinar, a escala 1: `Walk` 1,05 u/s y `run` 5,67 u/s. `AxeThrow` suelta el hacha a los 0,80 s de 2 (hueso `Hacha`, a escala 0 hasta que saca otra a los 1,42 s). El hacha es la del Dragón de Armaduras-glb (`piezas/weapon/220.glb`); el golpe de `Attack` cae entre 0,79 y 0,87 s |
| `modelos/orco_brujo.glb` | Chamán del Umbral (lanza orbes) | Igual: 17.000 triángulos, 0,5 MB. Pesos y animaciones rehechos en [`herramientas/humanoides/brujo/`](herramientas/humanoides/brujo/hacer.sh): túnica, mangas, libro y bastón con hueso propio y clip `run`. Sin patinar, a escala 1: `Walk` 1,05 u/s y `run` 3,7 u/s. `ElementalShot` suelta el orbe a 1,0 s de 2,4, desde el hueso `Cristal` |
| `modelos/esqueleto_arquero.glb` | Arquero Caído (arco de los titanes, Bastión) | `esqueleto_arquero/esqueleto_arquero_animado.glb`: piezas unidas (16 → 3 órdenes de dibujo), de 45.000 a 18.000 triángulos y de 2,8 a 0,6 MB. Ver [`herramientas/arqueros/`](herramientas/arqueros/unir-piezas.mjs) |
| `modelos/orco_flechero.glb` | Arquero del Umbral (bosque, cascada, agujas) | Igual: 18.000 triángulos, 0,4 MB |
| `modelos/gromak.glb` | Gromak, jefe del Sello del Bastión | Igual: 38.000 triángulos, 0,9 MB |
| `modelos/velador.glb` | Orvan, jefe de la Cripta | Igual, receta `velador` de `herramientas/heroes/heroes.mjs`: 0,9 MB. Solo se descarga al bajar a la Cripta |
| `modelos/bestia_acorazada.glb` | Bestia Acorazada (cuenca y bosque) | `lobo_acorazado/lobo_acorazado_animado.glb` |
| `modelos/lobo.glb` | Lobo del Umbral | Lobo de Salón 3D: una malla, 10.500 triángulos, 0,4 MB. Esqueleto y animaciones rehechos: ver [`herramientas/fauna/lobo/`](herramientas/fauna/lobo/hacer.sh). Sin patinar, a escala 1: `Walk` 0,85 m/s, `Trot` 1,37 y `Run` 4,21 |
| `modelos/dragon.glb` | Brasa, la última dragona | Dragón de Salón 3D, igual: 8.200 triángulos, 0,5 MB |
| `modelos/poni.glb` | Poni | Poni de Salón 3D con el esqueleto recolocado (`preparar.mjs --poni`): 5.300 triángulos, 0,3 MB |
| `modelos/jabali.glb`, `oso.glb`, `ciervoEspectral.glb` | Fieras corrompidas | Jabalí, oso pardo y ciervo rojo de [animaJS](https://github.com/maxliebscher/animaJS) (MIT, © 2026 maxliebscher; `modelos/LICENCIA-animaJS.txt`), mutados y horneados con [`tools/animales/`](../../tools/animales/hornear.mjs): 8.000 triángulos, 0,3 MB cada uno |
| `modelos/{curro,rosario,ermitano}.glb` | Vecinos | Del estudio de Armaduras-glb (caras de MakeHuman, CC0; pelo y ropa del propio proyecto): una malla con ocho huesos y dos materiales, 40 000–46 000 triángulos, 0,7–0,8 MB cada uno. Ver [`herramientas/aldeanos/`](herramientas/aldeanos/README.md) |
| `../../assets/models/habitantes/{guardia,herrero,panadera,mercader,mozo,tejedora,carretero,hortelana}.glb` | Gente de la Ciudadela | Del mismo estudio: con piernas, 17 000–23 000 triángulos y otra malla de 2 400 para verlos de lejos, 0,3–0,4 MB cada uno. Se descargan con el juego ya en marcha |
| `modelos/soldado.glb` | Sin usar (era jugable): Soldado de la Guardia | `soldado2_real_animado.glb` (Salón 3D, textura PBR) comprimido de 5,8 a 1,2 MB: una malla, WebP 1024, cuantización + meshopt. Ver [`herramientas/soldado/`](herramientas/soldado/README.md) |
| `modelos/elfo_mago.glb` | Sin usar (era jugable): Mago Elfo | `elfo_mago_mezcla_animado_2.glb` (Salón 3D, textura PBR) comprimido de 6,6 a 1,3 MB con el mismo script que el soldado; aura arcana azul en la Sobrecarga |
| `modelos/guerrero_leon.glb` | Sin usar (era jugable): Guerrero León | `guerrero_leon_real_animado.glb` (Salón 3D, texturas PBR) con la espada de `soldado2_real_animado.glb` en la mano derecha; de 14,2 a 2,4 MB y 3 draw calls; aura dorada en la Sobrecarga. Ver [`herramientas/guerrero/`](herramientas/guerrero/README.md) |
| `modelos/{darian,aelis,zuri,lyra}.glb` | **Jugador**, con la ropa con la que empieza | Del mismo estudio: las caras de los héroes con ropa de sus aldeanos y armas sencillas. 34 000–38 000 triángulos, 0,7–0,9 MB cada uno |
| `modelos/{caballero_dragon,arquera_alba,sombra_carmesi,maga_vitral}.glb` | Armaduras de leyenda de los cuatro héroes (`glb` en `CONJUNTOS`) | Del estudio de Armaduras-glb: 230 000–420 000 triángulos en 40 piezas → 45 000–48 000 en una malla con esqueleto y dos materiales, 0,9–1 MB cada uno. Ver [`herramientas/heroes/`](herramientas/heroes/README.md) |
| `modelos/habilidades/*.glb` | Animaciones de las habilidades | Del mismo estudio, solo esqueleto y clips; las comparten todos los conjuntos de cada arma |
| `modelos/caballero.glb` | Sin usar en el juego (era jugable); `componer.mjs` toma de él la animación de muerte | Construido en Salón 3D: cuerpo MakeHuman (MPFB2), armadura en Python `bpy`, auto-rig humanoide y clips de combate de `robot_alado/robot_alado_animaciones_armadura.glb`. Pipeline: [`herramientas/caballero/`](herramientas/caballero/README.md) |

Los cinco modelos base (enemigos y Caballero Rúnico) están comprimidos con [`herramientas/comprimir-modelo.mjs`](herramientas/comprimir-modelo.mjs):
de 5,0 a 1,6 MB, con la misma geometría, huesos y clips.

Para cambiar un enemigo basta con sustituir su `.glb` por otro con los mismos nombres de clips, o añadir una
entrada en `MODELOS` (`js/modelos.js`) y usarla en `SPAWNS` (`js/aventura.js`). Propuestas de mejora:
[`docs/PROPUESTA-MEJORAS.md`](docs/PROPUESTA-MEJORAS.md).

### Hornear otro animal

`tools/animales/hornear.mjs` (en la raíz del repositorio) convierte cualquiera de los 315 animales de animaJS en un `.glb`
ligero. Las fieras del juego están en `FIERAS` y los animales del motor en `ANIMALES`: paquete, clave, triángulos, velocidades
y clips; y, si es un enemigo, `mutar` (pelo, corpulencia, púas, color de las vetas, resplandor). Los clips se muestrean de las
acciones del animal (`walk`, `run`, `rest`…) o se componen con
`Taller` (cabezazo, dolor, mareo, muerte). El juego no carga animaJS. En `js/modelos.js`, `paso` y `carrera` son los m/s a
los que no patinan las patas.
