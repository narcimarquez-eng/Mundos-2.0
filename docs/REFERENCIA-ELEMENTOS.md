# Guía de referencia de elementos

Referencia completa de todos los tipos de elemento registrados en `js/escenario-core.js` y dibujados en `js/escena-3d.js` / `js/accidentes-geo.js`. Pensada para saber de un vistazo **qué propiedades tiene cada tipo, hacia dónde mira y dónde conviene colocarlo**.

---

## 1. Reglas globales de colocación, altura y giro

### Coordenadas y giro (`rotY`)
Todos los elementos comparten el mismo sistema de coordenadas (metros, ejes Three.js):

| Campo | Significado |
|---|---|
| `x`, `z` | Posición horizontal sobre el terreno (el terreno va de `-tam/2` a `+tam/2`). |
| `y` | Desplazamiento vertical **relativo al suelo** en `(x, z)`. La altura real en mundo es siempre `baseY = Escenario.alturaEn(esc, x, z) + (y \|\| 0)`. |
| `rotY` | Giro alrededor del eje vertical en **grados** (regla de la mano derecha sobre `+Y`). Ignorado en elementos de `forma: "area"`. |
| `escala` | Escala uniforme del objeto (`1` por defecto). Ignorada en elementos de `forma: "area"` (usan `props.radio`). |

Dirección hacia la que apunta el **eje local `+Z`** según `rotY`:

| `rotY` | `+Z` local apunta a… | `+X` local apunta a… |
|---|---|---|
| `0°` | `+Z` (sur / hacia delante) | `+X` (este / derecha) |
| `90°` | `+X` | `-Z` |
| `180°` | `-Z` (norte / hacia atrás) | `-X` |
| `270°` (`-90°`) | `-X` | `+Z` |

### Chuleta rápida de ejes (los casos que más confunden)

| Elemento | Eje principal / Hacia dónde mira | Punto de anclaje `(x, y, z)` |
|---|---|---|
| `puente` (GLB) | Cruza a lo largo de **`X` local** (`±largo/2`). | Centro del puente, base en el suelo/cauce. |
| `puente_colgante` | Cruza a lo largo de **`Z` local** (`±largo/2`). | Centro del vano, a la altura de las orillas/estribos. |
| `cueva` | Boca mirando a **`+Z`**, galerías excavan hacia **`-Z`**. | Centro del suelo de la boca exterior en la ladera. |
| `cascada` | Cae y avanza hacia **`+Z`**. | **Pie** de la cascada (`y = 0` abajo; el labio superior queda a `baseY + alto`). |
| `arco_roca` | El arco cruza a lo largo de **`X`**, se pasa por debajo en **`Z`**. | Centro de la base bajo la clave del arco. |
| `puerta_monumental` / `portal_magico` | Marco en **`X`**, fachada hacia **`+Z`**, se atraviesa en **`Z`**. | Centro del umbral a nivel del suelo. |
| `rampa` / `escalera` | Sube hacia **`+Z`** (baja en `-largo/2`, alta en `+largo/2`). | Centro en planta, base apoyada en `baseY`. |
| `escalera_mano` | Se sube desde **`+Z`** hacia la pared en **`-Z`**. | Pie de la fachada (la base de la escalera se separa hacia `+Z`). |
| `muro` / `ruina` / `meta` / `checkpoint` / `cartel` | Ancho/largo en **`X`**, frente hacia **`+Z`**. | Centro en planta, base apoyada en `baseY`. |
| `fumarola_lava` (`grieta_lava`) | La grieta se alarga en **`Z`**, ancho en **`X`**. | Centro de la grieta sobre el suelo. |
| `molino` (`viento`) | Puerta y aspas miran hacia **`+Z`**. | Centro de la torre en el suelo. |
| `molino` (`noria`) | Caseta en **`-X`**, rueda hidráulica en **`+X`**, puerta en **`+Z`**. | Borde entre la orilla (`-X`) y el cauce del río (`+X`). |
| `cofre_tesoro` | Cerradura/frente hacia **`+Z`**, bisagra en **`-Z`**. | Centro de la base del cofre sobre el suelo. |
| `monolito` (`estatua_guardian`) | El guardián mira hacia **`+Z`**. | Centro del pedestal en el suelo. |
| `inicio` / `camara` | Flecha / objetivo mira hacia **`+Z`**. | Base en el suelo (`camara` eleva el punto de vista `props.altura` m). |

---

## 2. Formas básicas (`basicos`)

### `caja` — Caja
- **Forma**: `punto`
- **Orientación**: simétrica en planta (`ancho` en `X`, `fondo` en `Z`, `alto` en `Y`).
- **Colocación**: apoyada en el suelo con su cara inferior en `baseY` (centrada en `X` y `Z`).
- **Propiedades**:
  - `ancho` (`4`, 0.1–500 m)
  - `alto` (`4`, 0.1–500 m)
  - `fondo` (`4`, 0.1–500 m)
  - `material` (`''` normal | `'hielo'` PBR glaciar local `frozen_water`)
  - `textura` (`'madera/t01'`, textura local o `''`)
  - `color` (`'#ffffff'`, tiñe la textura)
  - `material` (opcional: `'hielo'` = hielo glaciar con la textura PBR `frozen_water`, brillante y azulado; ignora la textura). También en `cilindro` y en `plataforma` con estilo color

### `plataforma` — Plataforma
- **Forma**: `punto`
- **Orientación**: `ancho` en `X`, `fondo` en `Z`. Con `estilo: 'islote'` o `'piedra'` se dibuja como elipse orgánica; con `'madera'` o `'color'` como caja.
- **Colocación**: la cara pisable superior queda en `baseY + grosor`. Si tiene `movimiento`, `(x, y, z)` es el centro del recorrido.
- **Propiedades**:
  - `ancho` (`8`, 0.5–500 m), `fondo` (`8`, 0.5–500 m), `grosor` (`1`, 0.1–50 m)
  - `estilo` (`'color'` | `'islote'` | `'piedra'` | `'madera'`)
  - `piedra` (`'granito'` | `'gris'` | `'musgo'` | `'estratos'` | `'ocre'` | `'oscura'` | `'nevada'`)
  - `material` (`''` normal | `'hielo'` PBR glaciar en `estilo: 'color'`)
  - `textura`, `color` (`'#8c7a6b'`), `borde` (`'#5fa04a'`, color superior)
  - Opcionales de juego: `suelo` (id de material en islotes), `movimiento: { tipo: 'vaiven'|'circular', eje, amplitud, periodo, fase }`, `cae` (segundos antes de caer).

### `rampa` — Rampa
- **Forma**: `punto`
- **Orientación**: **sube hacia `+Z`** (empieza a altura `0` en `z = -largo/2` y alcanza `alto` en `z = +largo/2`). Ancho en `X`.
- **Colocación**: centrada en `(x, z)` con la base en `baseY`.
- **Propiedades**: `ancho` (`8`), `alto` (`3`), `largo` (`12`), `textura`, `color` (`'#9a8f80'`).

### `cilindro` — Cilindro
- **Forma**: `punto`
- **Orientación**: vertical simétrico (eje `Y`).
- **Colocación**: base apoyada en `baseY`, altura total `alto`.
- **Propiedades**: `radio` (`2`), `alto` (`6`), `material` (`''` | `'hielo'`), `textura`, `color` (`'#a0a4a8'`).

### `esfera` — Esfera
- **Forma**: `punto`
- **Orientación**: simétrica.
- **Colocación**: polo inferior apoyado en `baseY` (centro en `baseY + radio`).
- **Propiedades**: `radio` (`3`), `color` (`'#c9b37a'`).

### `muro` — Muro
- **Forma**: `punto`
- **Orientación**: se extiende a lo largo de **`X` local** (`±largo/2`), espesor en `Z` (`grosor`), caras principales mirando a `±Z`.
- **Colocación**: base enterrada 0.3 m bajo `baseY` para evitar huecos en pendientes.
- **Propiedades**: `largo` (`20`), `alto` (`4`), `grosor` (`1.2`), `textura` (`'piedra/t01'`), `color` (`'#ffffff'`).

### `puerta_monumental` — Puerta monumental
- **Forma**: `punto`
- **Orientación**: marco extendido en **`X`** (`±ancho/2`), fachada principal con runas y antorchas mirando a **`+Z`**. Se atraviesa a lo largo del eje **`Z`**.
- **Colocación**: en el umbral de una cueva, muralla o paso entre acantilados; incluye contrafuertes y rocas basales enterradas en el terreno. Interactiva en modo prueba (`E` o proximidad).
- **Propiedades**:
  - `estilo` (`'durin'` | `'enana'` | `'fortaleza'` | `'madera'`)
  - `ancho` (`6.5`, 2.4–24 m), `alto` (`7.8`, 2.6–26 m), `grosor` (`2.2`, 0.8–8 m)
  - `modoApertura` (`'manual'` | `'automatica'` | `'cerrada'`), `abierta` (`false`), `velocidad` (`0.9`, 0.25–2.8)
  - `runasBrillo` (`1.35`, 0–2.8), `piedra` (`'auto'` o piedra local), `marcoPolyHaven` (`''`), `hojaPolyHaven` (`''`)
  - `antorchas` (`true`), `sonido` (`true`), `semilla` (`1`)

### `ruina` — Ruinas antiguas
- **Forma**: `punto`
- **Orientación**:
  - `arco_roto` y `muralla`: se extienden a lo largo de **`X`**, frente hacia **`+Z`**.
  - `torre_vigia`: torre circular visitable con entrada mirando hacia **`+Z`**.
  - `templo_ruinas`: columnata y altar orientados con eje principal en **`Z`**.
- **Colocación**: cimentación enterrada bajo `baseY` para adaptarse a colinas y claros; incluye musgo PBR, hiedra y escombros.
- **Propiedades**:
  - `estilo` (`'arco_roto'` | `'torre_vigia'` | `'muralla'` | `'templo_ruinas'`)
  - `ancho` (`11`, 5–28 m), `alto` (`8.5`, 3.5–20 m)
  - `piedraPolyHaven` (`'medieval_blocks_05'` | `'stone_wall'` | `'rock_wall_04'` | `'rustic_stone_wall_02'` | `'castle_brick_02_red'`)
  - `musgo` (`0.9`, 0–1.5), `hiedra` (`true`), `escombros` (`true`), `semilla` (`1`)

### `monolito` — Monolito / Estatua / Fuente
- **Forma**: `punto`
- **Orientación**: `estatua_guardian` mira hacia **`+Z`**; `obelisco_runico`, `menhir_circulo` y `fuente_antigua` son centrados/radiales (con glifos o frente principal hacia `+Z`).
- **Colocación**: apoyado sobre `baseY` con base anclada al terreno. En `fuente_antigua` pinta humedad alrededor en el suelo. Interactivo en modo prueba (bendición temporal).
- **Propiedades**:
  - `estilo` (`'obelisco_runico'` | `'estatua_guardian'` | `'menhir_circulo'` | `'fuente_antigua'`)
  - `tam` (`1.2`, 0.6–2.6), `colorRunas` (`'#4ae6ff'`)
  - `piedraPolyHaven` (`'stone_wall'` | `'medieval_blocks_05'` | `'rock_wall_04'` | `'mossy_rock'`)
  - `musgo` (`0.75`, 0–1.5), `luz` (`true`), `semilla` (`1`)

### `escalera` — Escalera de piedra
- **Forma**: `punto`
- **Orientación**: **sube hacia `+Z`** (como `rampa`, ancho en `X`).
- **Colocación**: centrada en `(x, z)`, primer peldaño en `-largo/2`, último arriba en `+largo/2` a altura `alto`.
- **Propiedades**: `ancho` (`1.8`), `alto` (`4`), `largo` (`5.4`), `textura` (`'piedra/t05'`).

### `escalera_mano` — Escalera de mano
- **Forma**: `punto`
- **Orientación**: se sube desde **`+Z`** mirando hacia la fachada en **`-Z`**.
- **Colocación**: `(x, z)` se coloca exactamente **al pie de la fachada**; el extremo superior apoya ahí arriba y el pie se separa automáticamente hacia `+Z` con inclinación natural.
- **Propiedades**: `ancho` (`0.6`), `alto` (`5`).

### `andamio` — Andamio
- **Forma**: `punto`
- **Orientación**: `ancho` en `X`, `fondo` en `Z`.
- **Colocación**: base en `baseY`; tablones horizontales atravesables desde abajo a las alturas indicadas en `niveles`.
- **Propiedades**: `ancho` (`2.6`), `fondo` (`1.6`), `niveles` (`[1.4, 2.8]`), `grosor` (`0.12`).

---

## 3. Naturaleza (`naturaleza`)

### `arbol` — Árbol individual
- **Forma**: `punto`
- **Orientación**: tronco vertical; `rotY` gira la copa para variar silueta.
- **Colocación**: base del tronco apoyada en `baseY`.
- **Propiedades**:
  - `especie` (`'liquidambar'` por defecto). Modelos GLB: `liquidambar`, `pinsapo`, `pino_pinonero`, `palmera_datilera`. EZ-Tree PBR: `cerezo`, `almendro`, `roble_real`, `abedul_real`, `sauce_lloron`, `arce_rojo`, `olivo`, `cipres`, `pino_acantilado`, `pino_mediterraneo`. Sencillos: `roble`, `pino`, `abeto`, `palmera`, `abedul`, `seco`, `cactus`.
  - `alto` (`0` = altura natural de la especie, 0–60 m), `semilla` (`0`), `variacion` (`0.7`, 0–1).

### `bosque` — Bosque (área)
- **Forma**: `area` (ignora `rotY` y `escala`; usa `props.radio`).
- **Colocación**: reparte árboles dentro del círculo de radio `radio`, respetando caminos (`holgura`), agua y el filtro global de pendiente máxima (~28°–30° para evitar árboles en paredes verticales).
- **Propiedades**:
  - `radio` (`40`, 5–2000 m), `especie` (`'mixto'` o cualquier especie de `arbol`)
  - `densidad` (`6`, árboles cada 1000 m²), `tamano` (`1`, multiplicador de altura en modelos)
  - `altoMin` (`6`), `altoMax` (`13`), `rocas` (`0.15`), `holgura` (`0` m libres junto a caminos)
  - `sotobosque` (`'natural'` | `'hierba'` | `'hierbaAlta'` | `'flores'` | `'prado'` | `'nada'`), `densidadSoto` (`0.6`)
  - `variacion` (`0.75`), `semilla` (`1`)

### `plantio` — Plantío / jardín (área, plantas WeedsJS)
- **Forma**: `area` (ignora `rotY` y `escala`; usa `props.radio`). En `WorldAPI`: `garden` (huerto por defecto) y `flower_meadow` (pradera de flores).
- **Colocación**: planta especies de WeedsJS sobre el terreno, fuera del agua (salvo `humedal`), de pendientes > ~37° y de los caminos (`holgura`). Los estilos con surcos dibujan un bancal de tierra. Las plantas no tienen colisión.
- **Rendimiento**: una malla instanciada por especie y variante; detalle medio hasta `radio + 15` m, lejano después y nada más allá de `radio + 450` m. Máximo ~4000 plantas por área (×0.5 en calidad baja).
- **Propiedades**:
  - `radio` (`12`, 2–120 m), `estilo`: `'pradera_flores'` | `'huerto'` | `'jardin'` | `'girasoles'` | `'helechal'` | `'sotobosque_primavera'` | `'humedal'` | `'borde_camino'`
  - `densidad` (`1`, ×), `tamano` (`1`, ×), `madurez` (vacío = la del estilo; 0.2 capullo · 0.5 flor · 0.8 fruto · 1 seco)
  - `viento` (`0.6`, 0–2), `borde` (`0.35`, borde difuso), `orientacion` (`0`°, surcos), `holgura` (`0` m), `semilla` (`1`)

### `afloramiento` — Afloramiento rocoso (GeoloJS)
- **Forma**: `punto`. `rotY` orienta la cara libre (en local mira a `+Z`, donde caen las piedras); `escala` y `tam` lo agrandan. En `WorldAPI`: `outcrop` (`style`: `sandstone` | `limestone` | `granite` | `gohrisch`; `form`: `wall` | `shelf` | `pillar` | `alcove`; y las formaciones `sea_stack`, `tor`, `columns`, `causeway` y `mesa`, con `style` `basalt` además).
- **Geometría**: pared generada por GeoloJS (copia local en `js/vendor/geolojs/`) en un worker de módulo, con caché por roca/forma/semilla. Dos niveles de detalle (~12 000 triángulos de cerca, ~1 500 a partir de `60 × tam` m). Las piedras caídas se calculan en el hilo principal y cada una se asienta en la altura real del terreno.
- **Material**: fotos PBR de `js/rocas.js` proyectadas en 3 ejes; los colores de GeoloJS (estratos, pátina) solo modulan su luminosidad.
- **Colocación**: se hunde hasta la cota más baja de su huella menos `hundir × tam`. Colisión: caja orientada transitable por encima.
- **Propiedades**:
  - `roca`: `'arenisca'` (estratos horizontales) | `'caliza'` (agujas) | `'granito'` (bolos) | `'gohrisch'` (arenisca en bancos)
  - `forma`: `'pared'` | `'repisa'` y `'pilar'` (solo arenisca) | `'abrigo'` (solo gohrisch); una combinación no válida usa `'pared'`
  - Formaciones (GeoloJS 0.9, `js/geo/formaciones.js`; ancho × alto a `tam` 1): `'farallon'` (basalto, caliza, granito o arenisca; 10,5 × 6,6 m; se apoya en el nivel del agua y baja hasta el fondo), `'torre'` (granito; 9,5 × 5,5), `'columnas'` y `'calzada'` (basalto; 10,3 × 5,6 y 8,8 × 2,1) y `'mesa'` (arenisca o caliza; 17 × 4,9). `roca: 'basalto'` solo tiene estas. De 6 000 a 13 000 triángulos de cerca. Chocan con cajas que siguen su silueta
  - `piedra` (`'auto'` = la de la roca, o una piedra local), `tam` (`2`, 0.5–8; 1 ≈ 12 m de ancho en pared), `derrubio` (`0.5`, 0–1), `hundir` (`0.25`, 0–1), `semilla` (`1`)

### `roca` — Roca suelta
- **Forma**: `punto`
- **Orientación**: irregular, `rotY` rota su perfil.
- **Colocación**: parcialmente asentada en `baseY` para no flotar en laderas.
- **Propiedades**: `tam` (`3`, 0.2–100 m), `forma` (`'variada'` | `'canto'` | `'losa'` | `'bloque'` | `'aguja'` | `'partida'`), `piedra` (`'mezcla'` | `'granito'` | `'gris'` | `'musgo'` | `'estratos'` | `'ocre'` | `'oscura'` | `'nevada'`), `color` (`'#7d7a74'`).

### `rocas` — Pedregal (área)
- **Forma**: `area`
- **Colocación**: dispersa `cantidad` rocas sobre el terreno dentro de `radio`.
- **Propiedades**: `radio` (`25`), `cantidad` (`30`, 1–600), `tamMin` (`0.6`), `tamMax` (`4`), `forma`, `piedra`, `color` (`'#7d7a74'`), `semilla` (`1`).

### `riscos` — Riscos (área)
- **Forma**: `area`
- **Colocación**: genera grandes bloques/riscos anclados en el terreno dentro de `radio`, priorizando laderas empinadas y cumbres cuando `pendiente: true`.
- **Propiedades**: `radio` (`60`), `cantidad` (`12`, 1–200), `altoMin` (`6`), `altoMax` (`22`), `piedra` (`'auto'` o piedra local), `pendiente` (`true`), `semilla` (`1`).

### `agua` — Lámina de agua
- **Forma**: `punto`
- **Orientación**: rectángulo de `ancho` (`X`) × `largo` (`Z`). Si `corriente > 0`, el flujo corre a lo largo de `Z` local.
- **Colocación**: plano horizontal a altura `baseY`; solo es visible donde el terreno queda por debajo (ideal para ríos encajados en cañones o canales). Los bloques rocosos de acantilado excluyen automáticamente el área bajo la lámina de agua.
- **Propiedades**: `ancho` (`20`), `largo` (`20`), `color` (`'#2f6f8f'`), `corriente` (`0`, 0–3), `congelada` (`false`, hielo glaciar), `escarcha` (`1` por defecto, 0–1: reduce o elimina la escarcha/blanqueo en láminas congeladas poco hondas), opcionales `lava` (`boolean`), `nadable` (`boolean`).

### `lago` — Lago (área)
- **Forma**: `area`
- **Colocación**: coloca una lámina orgánica en el círculo de radio `radio` a altura `alturaEn(x, z) + nivel`. Si `excavar: true`, hunde el vaso del terreno automáticamente. Los bloques rocosos de acantilado no se generan sobre la superficie del lago (esté helado o líquido).
- **Propiedades**: `radio` (`30`), `nivel` (`0`, -20 a +20 m), `color` (`'#2f6f8f'`), `excavar` (`true`), `forma` (`1`, semilla de orilla), `congelada` (`false`, hielo glaciar), `escarcha` (`1` por defecto, 0–1: controla escarcha/blanqueo en lagos helados poco hondos), opcional `lava` (`boolean`), `realista` (`false`).
- **Agua realista** (`realista: true`; WorldAPI `lake` con `realistic: true`): WateryJS (`js/lago-wateryjs.js`, copia local en `js/vendor/wateryjs/`) dibuja el agua con refracción del fondo, cáusticas, reflejos, espuma de orilla y vista bajo el agua. Se aplica a 4 lagos como mucho a la vez (los más cercanos a la cámara, hasta 650 m del borde); los demás, los helados y los de lava se ven con la lámina clásica, igual que si el equipo no tiene WebGL2 con búferes en coma flotante. La física (nado, nivel) no cambia.

### `cascada` — Cascada
- **Forma**: `punto`
- **Orientación**: el agua nace arriba (`y = alto`) y **cae proyectándose hacia `+Z`** hasta el pie (`y = 0`). El ancho va en **`X`**.
- **Colocación**: colocar `(x, z)` al **pie del acantilado o salto de agua**, orientando `rotY` hacia fuera de la pared (`+Z` alejándose de la montaña). Si `alto` sube hasta la cornisa, el motor detecta la pared real de la montaña para encajar el lecho, el nacimiento rocoso con musgo y las mesetas escalonadas.
- **Propiedades**:
  - `ancho` (`5`, 0.5–60 m), `alto` (`10`, 0.5–200 m), `salto` (`2.2`, 0.4–20 m hacia `+Z`)
  - `estiloAgua` (`'cristalina'` | `'espumosa'` | `'turquesa'` | `'esmeralda'` | `'oscura'` | `'termal'` | `'hielo'` | `'lava'`), `color` (`'#2c6c7a'`), `aguaPolyHaven` (`''`)
  - `bruma` (`0.85`, 0–1), `poza` (`true`), `lava` (`false`)
  - `rocas` (`true`), `rocaModo` (`'montana'` | `'piedra'` | `'polyhaven'`), `piedra` (`'auto'` o local), `rocaPolyHaven` (`''`)
  - `cantidadRocas` (`16`, 0–40), `tamMinRocas` (`0.75`), `tamMaxRocas` (`2.6`), `distribucionRocas` (`'natural'` | `'bordes'` | `'escalonada'` | `'caotica'`), `dispersionRocas` (`1.0`), `semilla` (`1`)
  - `realista` (`false`)
- **Agua realista** (`realista: true`; WorldAPI `waterfall` con `realistic: true`): un solo salto, sin escalones, que dibuja el motor, y poza de WateryJS con refracción y reflejos (solo la de la cascada realista más cercana a la cámara, y si no toca un río, un lago o el mar: entonces sigue el agua de estos). Luce más en una pared casi vertical.
- **Rápidos realistas de un río** (`realista: true` en un camino de tipo `riachuelo`; WorldAPI `paths[].realistic`; casilla en el panel del río): lámina de hasta 42 m en el tramo más cercano a la cámara (hasta 160 m), con la corriente rodeando las rocas del río. Necesita pendiente suave (14 % como mucho) y sin escalones; si no, agua clásica.
- WateryJS solo tiene una lámina libre: se dibuja lo más cercano a la cámara, la cascada o los rápidos (a menos de 60 m del salto manda la cascada). La física no cambia.

### `cueva` — Cueva transitable
- **Forma**: `punto`
- **Orientación**: la **boca de entrada está en `z = 0` mirando hacia `+Z`**, y todas las bóvedas/galerías se adentran hacia **`-Z`** dentro de la montaña.
- **Colocación**: apoyar `(x, z)` en la base de una ladera o acantilado con `+Z` apuntando hacia el valle exterior y `-Z` hacia el interior del monte. El shader del terreno recorta automáticamente la boca y las cámaras interiores.
- **Propiedades**:
  - Geometría: `ancho` (`6.5`, 3–28 m), `alto` (`5.0`, 2.5–22 m), `fondo` (`20`), `numBovedas` (`4`, 1–6), `bovedas` (`null` o configuración por sala), `tunel` (`false`, salida trasera), `perfilBoveda` (`'organica'` | `'ojival'` | `'moria'`)
  - Materiales: `paredModo` (`'polyhaven'` | `'piedra'`), `piedra` (`'auto'`), `paredPolyHaven` (`'rock_wall_04'`), `suelo` (`'empedrado'`, `'lajas'`, `'grava'`, `'tierra_piedras'`, `'rocas_sueltas'`, `'losas_enanas'`, `'adoquin'`, `'baldosas'`, `'natural'`, `'tierra'`, `'marmol'`, `'agua'`, `'abismo_viaducto'`, `'abismo_colgante'`, `'abismo_hierro'`, `'polyhaven'`), `sueloPolyHaven` (`'floor_tiles_06'`), `escalaTex` (`3.2`)
  - Arquitectura y flora: `columnas` (`'ninguna'` | `'pilares_roca'` | `'templo'` | `'moria'` | `'ruinas'` | `'mixto'`), `densidadColumnas` (`0.7`), `columnaPolyHaven` (`''`), `detallesPared` (`'ninguno'` | `'arcos_costilla'` | `'hornacinas'` | `'raices_cristales'` | `'santuario'` | `'moria'`), `detallePolyHaven` (`''`), `estalactitas` (`true`), `gotas` (`true`), `intensidadGotas` (`0.55`), `hierbas` (`true`), `densidadHierbas` (`0.75`), `puentesAbismo` (`true`)
  - Iluminación: `iluminacion` (`'antorchas'` | `'braseros_moria'` | `'puerta'` | `'cristales'` | `'natural'` | `'oscura'`), `luzPuerta` (`1.25`), `alcanceLuzPuerta` (`32`), `hazPuerta` (`true`), `intensidadAntorchas` (`1.0`), `alcanceAntorchas` (`1.0`), `densidadAntorchas` (`1.0`), `luzAmbienteCueva` (`0.06`), `semilla` (`1`)

### `arco_roca` — Arco natural de roca
- **Forma**: `punto`
- **Orientación**: los dos pilares apoyan a lo largo del eje **`X` local** (`±vano/2`). Los caminos o jugadores pasan **por debajo a lo largo de `Z`** y pueden cruzar **por encima a lo largo de `X`**.
- **Colocación**: centrar en el paso o barranco; los extremos descienden ligeramente bajo `baseY` con rocas de anclaje.
- **Propiedades**: `vano` (`16`, 6–60 m), `alto` (`10`, 3–40 m libre bajo clave), `grosor` (`4.5`, ancho en `Z`), `espesor` (`2.6`, grosor vertical en clave), `piedra` (`'auto'` o local), `polyHaven` (`''`), `musgo` (`true`), `semilla` (`1`).

### `cristal_magico` — Cristales luminosos
- **Forma**: `punto`
- **Orientación**: racimo radial de prismas minerales; `rotY` varía el perfil.
- **Colocación**: apoyado sobre suelo, roca o interior de cueva en `baseY`.
- **Propiedades**: `color` (`'mithril'` | `'amatista'` | `'esmeralda'` | `'ambar'` | `'rubi'`), `tam` (`1.6`, 0.4–5 m), `cantidad` (`9`, 4–16), `brillo` (`1.5`), `luz` (`true`), `alcance` (`22`), `semilla` (`1`).

### `fumarola_lava` — Fumarola / Grieta de lava
- **Forma**: `punto`
- **Orientación**: `grieta_lava` se extiende a lo largo de **`Z` local** (`±largo/2`) con abertura `ancho` en `X`; `fumarola` y `crater_lava` son circulares.
- **Colocación**: se adapta al relieve real del terreno alrededor de `(x, z)` mediante `alturaEn`.
- **Propiedades**: `estilo` (`'grieta_lava'` | `'fumarola'` | `'crater_lava'`), `largo` (`12`, 4–34 m), `ancho` (`2.8`, 1.2–12 m), `intensidad` (`1.35`), `humo` (`true`), `cenizas` (`true`), `luz` (`true`), `semilla` (`1`).

### `animales` — Animales de tierra (manada)
- **Forma**: `area` (`rotY` y `escala` no cuentan).
- **Qué hace** (`js/animales.js`): una manada que pasta, pasea, se echa y vigila dentro del radio; sigue el relieve, esquiva agua, paredes y cortes y tumba la hierba. Los salvajes huyen de quien se acerca (Modo Prueba, paseo del visor y las apps que llamen a `escena.espantarAnimales`); los de granja no. Los lobos, zorros y linces cazan de vez en cuando a las presas cercanas (`props.caza: false` lo evita). No tienen colisión.
- **Colocación**: en seco. Si el centro cae en agua o en una casa, cada animal busca sitio libre dentro del radio.
- **Propiedades**: `especie` (`ciervo`, `cierva`, `corzo`, `jabali`, `zorro`, `lobo`, `lince`, `oso`, `conejo`, `liebre`, `ardilla`, `tejon`, `nutria`, `rebeco`, `ibice`, `reno`, `alce`, `bisonte`, `marmota`; de granja: `caballo`, `burro`, `vaca`, `oveja`, `cabra`, `cerdo`, `perro`), `cantidad` (`4`, 1–24), `radio` (`18`, 3–200 m), `caracter` (`'auto'` | `'huidizo'` | `'manso'`), `tamano` (`1`, 0.4–2.5), `semilla` (`1`).
- **Modelos**: animaJS (MIT), en `assets/models/animales/`, 0,15–0,22 MB cada uno; solo se descargan las especies que usa el mundo.

### `fauna` — Fauna ambiental
- **Forma**: `punto`
- **Orientación**: movimiento orbital/orgánico alrededor de `(x, baseY + altura, z)`.
- **Colocación**: `pajaros` sobre valles/montañas (`altura` ~18 m), `murcielagos` dentro de bóvedas de cuevas, `luciernagas` a ras de bosques/grutas, `peces` bajo la superficie de lagos o ríos (`y` negativo o bajo nivel de agua).
- **Propiedades**: `especie` (`'pajaros'` | `'murcielagos'` | `'luciernagas'` | `'peces'`), `cantidad` (`14`, 4–48), `radio` (`26`, 4–90 m), `altura` (`18`, 0.4–80 m), `velocidad` (`1.0`), `semilla` (`1`).

### `adorno` — Adorno decorativo (sin colisión)
- **Forma**: `punto`
- **Orientación**: los adornos lineales (`valla`, `murete`, `ruina`, `tendedero`, `banderines`, `tronco`) se extienden a lo largo de **`X` local** (`±largo/2`).
- **Colocación**: apoyado en `baseY`, solo visual (no bloquea el paso).
- **Propiedades**: `tipo` (`'valla'`, `'murete'`, `'ruina'`, `'carro'`, `'pozo'`, `'farol'`, `'tendedero'`, `'banderines'`, `'seta'`, `'tronco'`, `'hito'`, `'cantos'`, `'huesos'`, `'fumarola'`, `'cactus'`), `largo` (`4`), `detalle` (`1` siempre, `2` se oculta en calidad baja/móvil), `semilla` (`1`).

---

## 4. Casas y Pueblos (`casas`)

### `casa_pueblo` — Casa del pueblo (catálogo 3D)
- **Forma**: `punto`
- **Orientación**: fachada principal/puerta orientada según el modelo (por convenio del generador, frente hacia **`+Z`**; usar `rotY` para encararla a la calle y `espejo: true` para invertir asimetría).
- **Colocación**: apoyada en `baseY` con zócalo de cimentación; reserva solar `huella` cuando está dentro de un pueblo.
- **Propiedades**:
  - `modelo` (`'casa_entramado'`, `'cabana'`, `'casa_andaluza_5v'`, `'casa_andaluza_5v_b'`, `'casa_rustica'`, `'casa_dos_plantas'`, `'madera_cabana'`, `'madera_piedra'`, `'madera_taller'`, `'madera_choza'`, `'madera_rota'`, `'piedra_aldeana'`, `'piedra_senorial'`, `'piedra_torre'`, `'piedra_enana'`)
  - `variante` (`0`–`11`), `espejo` (`false`)
  - `tejado` (`''` auto o `t01`–`t10`), `piedra` (`''` auto o `t01`–`t10`), `madera` (`''` auto o `t01`–`t10`)
  - `plantas` (`2`, 1–3 en casas de piedra), `aleatorio` (`true`), `semilla` (`1`), `huella` (`[7.4, 8.0]`)

### `casa` — Casa (sólido exacto para plataformas)
- **Forma**: `punto`
- **Orientación**: `ancho` en **`X`**, `fondo` en **`Z`**. Con `tejado: 'dos_aguas'`, la cumbrera corre a lo largo de `X` (`ancho`).
- **Colocación**: paredes bajan 0.5 m bajo `baseY`; techo pisable exactamente a `baseY + alto` (en `plano`).
- **Propiedades**: `ancho` (`6`), `fondo` (`6`), `alto` (`4`), `tejado` (`'plano'` | `'dos_aguas'`), `altoTejado` (`2`), `pared` (`'piedra/t07'`), `cubierta` (`'tejados/t01'`).

### `molino` — Molino / Noria de agua
- **Forma**: `punto`
- **Orientación**:
  - `estilo: 'viento'`: puerta de entrada y rotor con 4 aspas giratorias miran hacia **`+Z`**.
  - `estilo: 'noria'`: caseta de piedra en **`-X`**, rueda hidráulica de paletas sobresaliendo en **`+X`** y puerta de la caseta hacia **`+Z`**.
- **Colocación**: el molino de viento se asienta en colinas o campos; la noria se coloca en el borde de un río o canal dejando `+X` metido en el agua.
- **Propiedades**: `estilo` (`'viento'` | `'noria'`), `alto` (`12.5`, 4.5–22 m), `radioAspas` (`5.6`, 2–9.5 m), `velocidad` (`1.0`, 0.1–3), `piedraPolyHaven` (`'medieval_blocks_05'`), `tejadoPolyHaven` (`'roof_slates_02'`), `semilla` (`1`).

### `pueblo` — Pueblo completo (área)
- **Forma**: `area` (el giro del pueblo se guarda en `props.cfg.rotation`, no en `el.rotY`).
- **Colocación**: centro del asentamiento; genera calles, murallas, río interior, plazas y casas adaptadas al terreno. Se instancia completo al acercarse la cámara (< 900 m).
- **Propiedades**: `radio` (`100`), `nivel` (`1`), `notas` (`''`), `cfg` (`style`: `'andaluz'` | `'l2_fantasy'` | `'european'` | `'frontier'` | `'fortified'` | `'trade'` | `'dwarven'` | `'elven'`, `size`: 2–5, y las demás de abajo).
- **Opciones de `cfg`** (valores y límites en `MundoAPI.capacidades().opcionesPueblo`; entre paréntesis, su nombre en `village_cluster` de `WorldAPI`): `trazado` (`layout`), `forma` (`form`), `seed`, `casas` (`houses`), `casaVar` (`houseVariety`), `hasWalls` (`walls`), `hasFences` (`fences`), `hasGardens` (`gardens`), `hasLamps` (`lamps`), `hasProps` (`furniture`), `puestos` (`stalls`), `hasMagic` (`magic`), `vida` (`people`), `fiesta` (`festive`), `houseDensity`, `treeDensity`, `maxFloors`, `specialCount` (`buildings`), `roadWidth`, `curve`, `streetTexture` (`paving`), `rotation` (`turn`). `exits` lo rellenan los caminos. El río y el relieve son los del mapa.

---

## 5. Puentes (`puentes`)

### `puente` — Puente (GLB)
- **Forma**: `punto`
- **Orientación**: **cruza a lo largo de `X` local** (estribos en `-largo/2` y `+largo/2`, ancho de calzada en `Z`).
- **Colocación**: centrar sobre el río o barranco. Si tiene `camino`, el trazado del camino sube automáticamente sobre el tablero.
- **Propiedades**:
  - `modelo` (`'romano'` [16.07 m], `'torreon'` [22 m], `'madera'` [11.49 m], `'riotinto'` [16.2 m], `'muelle'` [12.2 m])
  - `largo` (`0` = largo original del modelo, 0–200 m), `ancho` (`0` = calzada original, 0–40 m), `camino` (`''`, id del camino)

### `puente_colgante` — Puente colgante / Viaducto
- **Forma**: `punto`
- **Orientación**: **cruza a lo largo de `Z` local** (estribos en `z = -largo/2` y `z = +largo/2`, ancho del tablero en `X`). *(Ojo: es perpendicular al `puente` GLB).*
- **Colocación**: centrar sobre el barranco a la altura de ambas orillas (`baseY`); los estribos y pilas bajan profundamente para anclarse al terreno. Transitable con catenaria/arco real.
- **Propiedades**:
  - `estilo` (`'cuerda'` | `'piedra_enana'` | `'hierro'`)
  - `largo` (`22`, 6–120 m), `ancho` (`3.4`, 1.8–12 m), `flecha` (`1.8`, 0.2–6.5 m)
  - `maderaPolyHaven` (`'dark_wood'`), `piedraPolyHaven` (`''`)
  - `antorchas` (`true`), `balanceo` (`true`), `semilla` (`1`)

### `vidriera` — Vidriera en ruinas
- **Forma**: Punto (`x`, `z`, `rotY`). WorldAPI: `stained_glass`.
- **Propiedades**: `estilo` (`'ojival'` un paño de muro con una ventana, `'triple'` tres, `'roseton'` una fachada con puerta que se cruza), `alto` (3–24 m), `dibujo` (0–2), `piedra` (`'caliza'`, `'granito'`, `'oscura'`, `'musgo'`), `rota` (muro caído a medias), `encendido` (de noche brilla sola), `semilla`.
- De día la atraviesa el sol: el vidrio se enciende y deja su mancha de colores en el suelo, que se mueve con la hora. Choca por sus pilares y su muro.

### `construccion` — Construcción (KonstruktJS)
- **Grupo**: `construcciones`. WorldAPI: POI `structure` (`kind` acepta el id del catálogo o el *kind* de KonstruktJS, p. ej. `archBridge`).
- **Forma**: `punto`. Las de tramo (vallas, muros, puentes, pérgolas…) van **a lo largo de `X` local**, de `-largo/2` a `+largo/2`; las de centro (`cenador`, `templete`, `laberinto`) se centran en el punto y su entrada mira a `+X`.
- **Colocación**: se adapta sola al terreno; los puentes (y cenador, pabellón) también al agua. Choca pieza a pieza y sus tableros, peldaños y suelos se pisan.
- **Propiedades**:
  - `estructura`: vallas y muros `valla_estacas`, `valla_troncos`, `cerca_zigzag`, `empalizada`, `seto`, `cercado_puerta`, `muro_piedra_seca`, `muro_sillares`, `muro_gaviones`, `muro_bancal`, `portada_verja`, `arcada_ruina`; puentes `puente_piedra`, `puente_arco_madera`, `puente_cubierto`, `puente_colgante_tablas`, `pasarela`, `pasaderas`; jardín y pueblo `pergola`, `cenador`, `templete`, `pabellon`, `invernadero`, `mercado`, `fuente_piedra`, `escalinata`, `laberinto`
  - `largo` (`0` = el de la estructura, 0–60 m), `ancho` y `alto` (`0` = automáticos), `curva` (−20–20 m, solo vallas, muros y caminos)
  - `acabado` (`'fotos'` = texturas del motor | `'procedural'` = acabados de KonstruktJS), `semilla` (`1`)

---

## 6. Marcas de juego (`juego`)

### `inicio` — Punto de inicio
- **Forma**: `punto` · **Mira hacia**: `+Z` (bandera y flecha en el suelo) · **Colocación**: suelo transitable en `baseY`.
- **Propiedades**: `color` (`'#2ecc71'`).

### `meta` — Meta
- **Forma**: `punto` · **Orientación**: arco extendido en **`X`** (`±ancho/2`), se cruza a lo largo de **`Z`** · **Colocación**: centrado sobre el camino/pista.
- **Propiedades**: `ancho` (`14`), `alto` (`6`).

### `checkpoint` — Punto de control
- **Forma**: `punto` · **Orientación**: arco extendido en **`X`**, se atraviesa en **`Z`** · **Colocación**: sobre la ruta, ordenados por `orden`.
- **Propiedades**: `orden` (`1`), `ancho` (`12`), `alto` (`5`), `color` (`'#3498db'`), `estilo` (`'arco'` | `'faro'`: pilar alado con cristal; un juego lo enciende con `userData.setActivo(true)`).

### `moneda` / `gema` — Coleccionables
- **Forma**: `punto` · **Orientación**: giran sobre `Y` · **Colocación**: flotan sobre `baseY` (ajustar `el.y` para altura de salto).
- **Propiedades**: `moneda` (`color: '#f1c40f'`, `tam: 1`); `gema` (`orden: 1`, `color: '#3fb6c8'`, `tam: 0.8`).

### `antorcha` — Antorcha / Brasero real
- **Forma**: `punto`
- **Orientación**: `pared` tiene el soporte trasero en **`-Z`** y sobresale hacia **`+Z`**; `pie`, `brasero` y `pilar_moria` son simétricos.
- **Colocación**: apoyado en `baseY` (`pared` a media altura usando `el.y`).
- **Propiedades**: `estilo` (`'pie'` | `'pared'` | `'brasero'` | `'pilar_moria'`), `colorLlama` (`'#ff8a24'`), `tam` (`1.0`), `intensidad` (`6.5`), `alcance` (`26`), `chispas` (`true`).

### `hoguera` — Hoguera / Campamento
- **Forma**: `punto` · **Orientación**: radial (`asientos` rodean el fuego) · **Colocación**: suelo relativamente llano en `baseY`.
- **Propiedades**: `estilo` (`'campamento'` | `'brasero_piedra'` | `'gran_pira'`), `tam` (`1.15`), `colorLlama` (`'#ff7a1c'`), `intensidad` (`11`), `alcance` (`28`), `caldero` (`true`), `asientos` (`true`), `humo` (`true`), `semilla` (`1`).

### `portal_magico` — Portal mágico
- **Forma**: `punto` · **Orientación**: marco en **`X`**, plano del vórtice mirando a **`±Z`** (se cruza en `Z`) · **Colocación**: apoyado en `baseY`. Empareja automáticamente todos los portales que compartan el mismo `canal`.
- **Propiedades**: `estilo` (`'arcano'` | `'runico_enano'` | `'feerico'`), `color` (`'#46c8ff'`), `ancho` (`3.6`), `alto` (`5.4`), `canal` (`'santuario'`), `piedraPolyHaven` (`'stone_wall'`), `luz` (`true`), `semilla` (`1`).

### `cofre_tesoro` — Cofre del tesoro
- **Forma**: `punto` · **Orientación**: cerradura/frente hacia **`+Z`**, bisagra de tapa en **`-Z`** · **Colocación**: apoyado en `baseY`. Interactivo (`E` en modo prueba).
- **Propiedades**: `estilo` (`'real'` | `'pirata'` | `'enano'`), `tam` (`1.15`), `botin` (`'oro'` | `'gemas'` | `'reliquia'`), `abierto` (`false`), `luz` (`true`), `semilla` (`1`).

### `luz` — Luz puntual
- **Forma**: `punto` · **Orientación**: omnidireccional · **Colocación**: a altura `baseY` (usar `el.y` para colgarla en el aire).
- **Propiedades**: `color` (`'#ffd38a'`), `intensidad` (`40`), `alcance` (`30`).

### `cartel` — Cartel
- **Forma**: `punto` · **Orientación**: tabla extendida en **`X`**, texto legible desde **`+Z`** y **`-Z`** · **Colocación**: poste clavado en `baseY`.
- **Propiedades**: `texto` (`'Cartel'`), `color` (`'#8b5a2b'`).

### `camara` — Punto de vista
- **Forma**: `punto` · **Orientación**: apunta hacia **`+Z`** con cabeceo `inclinacion` (° negativo mira hacia abajo). Solo visible en el editor.
- **Colocación**: el trípode nace en `baseY` y la cámara se sitúa a `baseY + altura`.
- **Propiedades**: `altura` (`12`), `inclinacion` (`-20`, -89° a +45°).

### `trigger` — Volumen Trigger
- **Forma**: `punto` · **Orientación**: caja rotada por `rotY` (`ancho` en `X`, `fondo` en `Z`); esfera y cilindro son radiales · **Colocación**: base en `baseY` (visible en el editor como volumen translúcido).
- **Propiedades**: `forma` (`'caja'` | `'esfera'` | `'cilindro'`), `ancho` (`12`), `alto` (`6`), `fondo` (`12`), `radio` (`8`), `etiqueta` (`'evento'` | `'combate'` | `'dialogo'` | `'clima'` | `'musica'` | `'teletransporte'` | `'checkpoint'` | `'peligro'`), `accion` (`''`), `unaVez` (`false`), `color` (`'#3fa7d6'`).

### Mecánicas de plataformas (`trampolin`, `geiser`, `zona_deslizar`, `tirolina`, `viento`, `potenciador`, `apilado`, `peligro`)
- **`trampolin`**: simétrico en `baseY` (`radio: 1.4`, `alto: 0.6`, `impulso: 6`, `forma: 'seta'|'tronco'`).
- **`geiser`**: chorro vertical en `baseY` (`radio: 1.4`, `impulso: 6`, `periodo: 4`, `activo: 2`, `fase: 0`, `agua: true`).
- **`zona_deslizar`**: invisible (usa material del suelo); rectángulo `ancho` (`X`) × `largo` (`Z`) girado `rotY`, o círculo si `radio > 0` (`superficie: 'hielo'|'arena'|'barro'|'hierba'`).
- **`tirolina`**: poste en `(x, baseY, z)` de altura `alto`; cable desciende hasta las coordenadas absolutas `hasta: { x, y, z }`.
- **`viento`**: volumen `ancho × largo × alto` (o cilindro con `radio > 0`) desde `baseY` hacia arriba; empuja en el vector unitario mundial `direccion` con `fuerza` m/s². Dibuja ráfagas finas en su dirección a velocidad proporcional a `fuerza` (opcional `visible`: `true` por defecto; se oculta automáticamente cuando la cámara está lejos). Si el clima activo es `nieve`, `lluvia` o `tormenta`, los copos/gotas dentro del volumen se desvían en la dirección del viento.
- **`potenciador`**: flotante sobre `baseY` (`tipo: 'doble_salto'|'velocidad'|'iman'|'planeador'`, `duracion: 15`).
- **`apilado`**: conjunto de peldaños adosados a una fachada (`medio: 'cajas'`, `piezas: [{ x, z, ancho, fondo, alto, aspecto }]`).
- **`peligro`**: `clase` (`'pinchos'` | `'rodante'` | `'patrulla'` | `'pendulo'` | `'llamarada'`), `aspecto`, `ancho` (`X`), `fondo` (`Z`), `alto`, `radio` (ver física detallada en `docs/FORMATO-ESCENARIO.md`).
  - **Troncos de verdad**: los péndulos con `aspecto` `'tronco'`, `'tronco_helado'` o `'tronco_ardiente'` (la cabeza, el poste y la viga) y los `rodante` con `ancho` (tronco de lado a lado) se dibujan con trozos del tronco escaneado `glb/naturaleza/tronco.glb`, cortados a la medida por `js/troncos.mjs`: corteza con relieve, nudos y muñones de ramas, y anillos en los cortes. El trozo sale de un tramo al azar del tronco (siempre el mismo para el mismo elemento; `semilla` lo cambia). `tronco_helado` lleva escarcha y nieve en la cara de arriba (aunque gire) y `tronco_ardiente`, brasas. Mientras carga el modelo se ve un cilindro sencillo.

---

## 7. Modelos GLB y RPG (`modelos`, `rpg`)

### `glb` — Modelo GLB personalizado
- **Forma**: `punto` · **Orientación**: depende del `.glb` (normalmente frente hacia `+Z`; rotar con `rotY`) · **Colocación**: se centra automáticamente en `X`/`Z` y apoya su caja envolvente inferior en `baseY`.
- **Propiedades**: `modelo` (`''`, ruta `rpg:...`, `local:...` o URL), `alturaObjetivo` (`0` = tamaño original), `sombras` (`true`), opcional `huella: [ancho, fondo]`.

### `enemigo` — Enemigo (GLB)
- **Forma**: `punto` · **Orientación**: frente del modelo (normalmente `+Z`) · **Colocación**: apoyado en `baseY`.
- **Propiedades**: `modelo` (`''`), `alturaObjetivo` (`2.4`), `nivel` (`1`).

### `zona` — Zona de combate (área)
- **Forma**: `area` · **Colocación**: círculo de radio `radio` sobre el terreno donde aparecen los enemigos configurados.
- **Propiedades**: `radio` (`60`), `subtipo` (`'caza'` | `'elite'` | `'jefe'` | `'pvp'` | `'segura'` | `'arena'`), `nivelMin` (`1`), `nivelMax` (`5`), `enemigos` (`[{ modelo, cantidad, alto }]`), `semilla` (`1`).

### `mazmorra` — Mazmorra
- **Forma**: `punto` · **Orientación**: entrada hacia `+Z` · **Colocación**: acceso en `baseY`, enlazado con el Creador de Mazmorras.
- **Propiedades**: `nivel` (`10`), `dungeon` (`null` o configuración de mazmorra).

### `solar` — Solar reservado
- **Forma**: `punto` (no se dibuja) · **Orientación**: rectángulo `huella: [ancho, fondo]` girado `rotY` · **Colocación**: dentro de un `pueblo` para impedir que se generen casas, calles o árboles en esa parcela.
- **Propiedades**: `huella` (`[10, 10]`).

---

## 8. Opciones adicionales del terreno (`esc.terreno`)

- **`terreno.agua.congelada`** (`boolean`, opcional): convierte el agua global y los ríos en hielo glaciar.
- **`terreno.agua.oceano`** (`true` u objeto, opcional; ausente = agua clásica): el agua general se vuelve un mar oceánico con oleaje FFT de Ultra Water (4 cascadas de olas que siguen el viento, espuma en las crestas y en la orilla, y olas que se amansan en lo somero). Objeto: `viento` (m/s, 0,5–30; si falta, sale de `ambiente.viento`), `direccion` (grados), `picado` (0–1,5, por defecto 0,85) y `marDeFondo` (0–1,5, por defecto 0,7). Solo visual: la física sigue con el nivel plano. Se ignora con `congelada`. Sin WebGL2 + `EXT_color_buffer_float`, agua clásica. En WorldAPI: `water: { ocean: true | { windSpeed, windDirection, choppiness, swell } }`.
- **`terreno.agua.escarcha`** (`0–1`, por defecto `1`): controla la cantidad de escarcha nevada y blanqueo de orilla cuando `terreno.agua.congelada` está activo (útil en láminas poco profundas).
- **`terreno.sinBloques`** (`Array<[x0, x1, z0, z1]>`, opcional): lista de rectángulos en coordenadas de mundo `XZ` donde el motor no coloca bloques rocosos de acantilado (`_construirBloquesAcantilado`). Coexiste con cualquier filtro propio de los juegos (p. ej. `esc.juego.sinRocas`) y se suma a la exclusión automática bajo elementos `agua` y `lago`.
- **`ambiente.cielo`** (`'dinamico'` | `'volumetrico'` | `'islas'` | `'foto'` | `'procedural'`): modo de domo celeste. `'volumetrico'` usa AllWeatherJS (`js/clima-allweather.js`, copia local en `js/vendor/allweatherjs/`): nubes volumétricas que siguen al clima (cubierta, lluvia, tormenta, nieve, viento), crepúsculo, luna y estrellas; las nubes atenúan el sol del motor y proyectan su sombra real sobre el terreno. Se carga bajo demanda y necesita WebGL 2 con `EXT_color_buffer_float` (si no lo hay, se usa `'dinamico'`). En WorldAPI: `skyboxPreset: 'volumetric_clouds'`. `'islas'` activa el cielo PBR de islas flotantes (`assets/cielos/islas/{albedo,normal,roughness,depth}.jpg`) con Sol HDR dinámico que se oculta tras las islas según el mapa de profundidad, rayos crepusculares, reiluminación por normales, brillos especulares en cascadas y estrellas nocturnas.
- **`ambiente.climaRealista`** (`boolean`, opcional; ausente = `false`): con `clima` `'lluvia'`, `'tormenta'` o `'nieve'` la precipitación la hace AllWeatherJS: gotas y copos alrededor de la cámara llevados por el viento, que chocan con el suelo real (salpicaduras; anillos solo sobre el agua), no caen bajo techo (colisionadores de casas, ruinas…) y, en tormenta, rayos visibles con destello y trueno que llega con el retraso del sonido. `'polvo'`, `'ceniza'` y `'luciernagas'` siguen con las partículas clásicas. En WorldAPI: `atmosphere.realisticWeather: true`.
- **`ambiente.color`** (`0–1,5`, opcional; ausente = `1`): cuánto color tiene la imagen. `0`, blanco y negro; más de `1`, más vivo (WorldAPI `atmosphere.color`). En un juego, `escena.setColores({ azul, ambar, verde, violeta }, segundos)` apaga o devuelve cada familia de tonos por separado (`null`, todos). Necesita la pasada de efectos; sin ella se aplica un filtro al lienzo con la media.
- **`ambiente.fotorrealismo.pixelRatio`** (`'auto'` | `0.5–3` | `'nativo'`, opcional): tope de `devicePixelRatio` independiente del perfil de rendimiento (por defecto `'auto'`, que usa `1.25` en *Móvil*, `1.6` en *Equilibrado* y `2.0` en *Cinematográfico*). También se puede ajustar en vivo con `escena.setPixelRatio(valor)`.


