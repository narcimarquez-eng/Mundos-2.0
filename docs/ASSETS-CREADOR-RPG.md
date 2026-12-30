# Assets (texturas, modelos y sonidos)

Lista de todo lo que no se ha creado a mano en el proyecto: de dónde sale, con qué licencia y dónde se usa.
Regla: solo packs con licencia libre (CC0 o equivalente). Cada entrada debe tener fuente, licencia y uso.

## Texturas de terreno (atlas de 100)

`assets/terreno/atlas.jpg`: 100 texturas reales de ambientCG (licencia CC0), a 256 px, en un atlas de 10 × 10 y
con el orden de `assets/terreno/atlas.json`. Clases: hierba (0–14), tierra y arcilla (15–55), roca (56–70),
arena y grava (71–89) y nieve (90–99). El suelo usa solo tres texturas parecidas por clase (`CAPAS` en
`js/terreno.js`; la arena toma alguna arenosa de «tierra»), copiadas a una textura array que repite sin
costuras. Se mezclan con manchas de ruido grandes e irregulares, sin celdas; lejos (más de 120–600 m) la
repetición pasa de 8 a 32 m. Las texturas se bajaron de ambientCG en su versión 1K-JPG y se redujeron a 256 px.


## Suelo HD: hierba seca, tierra y grava

- `assets/texturas/terreno_hd/camino_{adoquin,losas,grava}.jpg` y sus normales: `cobblestone_floor_08`, `grey_stone_path` y
  `dry_river_pebbles` de Poly Haven (CC0), con `tools/preparar-suelos-hd.mjs`.

`assets/texturas/terreno_hd/{hierba_seca,tierra,grava}.jpg` y sus mapas normales `_n.jpg` (512 px): texturas
`withered_grass`, `brown_mud_dry` y `floor_pebbles_01` de Poly Haven (CC0, https://polyhaven.com/a/<id>). Las prepara
`tools/preparar-suelos-hd.mjs` (color medio, contraste y manchas). Se usan en el terreno y los caminos (`js/suelos.js`).

## Arbustos

`assets/arboles/arbustos.webp` (3×2 ramas) sale de `tools/preparar-arbustos.mjs`: las ramas de fresno, roble y pino de
`assets/arboles/leaves` (ez-tree, MIT) y la retama, el brezo y las flores del majuelo, dibujadas por la propia herramienta.

## Árboles (pueblos)

Fuente: **ez-tree** (MIT, Daniel Greenheck), usado en el proyecto New-Rol
(https://github.com/narcimarquez-eng/New-Rol). Los árboles se generan con sus presets y se hornean en
`js/arboles.js` con `tools/hornear-arboles.mjs`. Texturas de corteza y hojas CC0 (Poly Haven y TextureCan, vía New-Rol),
reducidas con `tools/reducir-texturas-arboles.py`. Licencias en `assets/arboles/LICENCIA.md`.

| Especie | Preset de ez-tree | Altura | Textura de corteza | Hojas |
|---|---|---|---|---|
| `roble` | Oak Medium | 9,5 m | roble | roble |
| `alamo` | Aspen Medium | 10,5 m | abedul | álamo |
| `pino` | Pine Medium | 11 m | pino | pino |
| `arbusto` | Bush 1 | 2 m | roble | roble |

- Dos niveles de detalle: «cerca» (junto al pueblo, con más hojas) y «lejos» (el bosque, con menos ramas y hojas).
  El nivel depende de la distancia al pueblo (25 m más allá de su borde).
- Coste medido (ramas + hojas): el nivel cercano tiene entre 3.700 (álamo) y 10.700 (roble) triángulos por árbol,
  y el lejano entre 1.400 (arbusto) y 4.500 (pino). Sigue siendo alto para móviles con muchos árboles;
  se ajustará en G7 (calidad y rendimiento).
- El follaje se tiñe hacia un verde natural (color del material 0,55 / 0,92 / 0,42).

## Vallas

No hay un modelo de valla con licencia verificada, así que las vallas son **procedurales** (un tablero de 4,5 m por tramo).

## Calzadas

Las calzadas del mundo (`kind: calzada`) son procedurales: losas irregulares sombreadas en el material del visor
(celdas Voronoi en el shader, sin imagen), con juntas oscuras y bordillos a los dos lados. Las fotos de referencia de
calzadas romanas no se usan como textura porque su licencia no está verificada. Las calles de los pueblos siguen con el
atlas del pueblo; los tipos calle, calzada y sendero se distinguen por su anchura.

## Arbustos (matorrales del campo)

Fuente: **Kenney Nature Kit** (kenney.nl), licencia **CC0 1.0**. El modelo viene del repositorio de la misma cuenta
`CochesHuelva` (`modelos/arboles/arbusto.glb`). Está en `assets/vegetacion/arbusto.glb`, con 104 triángulos y una
textura, y su licencia en `assets/vegetacion/LICENCIA-kenney-nature-kit.txt`. El visor lo escala a 1,6 m de alto y
lo coloca en `js/decorado.js` como matorral (instanciado). Si no carga, se usan matorrales de código.

## Props realistas de New-Rol (rocas, arbustos y setos)

Fuente: `js/props-newrol.js`, portado del modo realista de `New-Rol` (de la misma cuenta). Son geometrías generadas
por código, sin archivos de terceros:
- `rocaGeo`: canto suelto del modo realista (`boulderGeoReal` de New-Rol), con ruido fbm.
- `arbolPartes('arbusto')` y `arbolPartes('seto')`: arbustos y setos de ez-tree (Bush 1 y Bush 3 de New-Rol),
  horneados en `js/arboles.js` con `tools/hornear-arboles.mjs`, con corteza y hojas recortadas.

Se usan en `js/decorado.js`: las rocas con material PBR, los matorrales con el arbusto de ez-tree y los setos en las
lindes de los campos. El repositorio New-Rol no declara licencia de su código propio; como es de la misma cuenta, se
usa tal cual, pero conviene confirmarlo antes de publicar el juego.

Los modelos del arbusto de Kenney (CC0, `assets/vegetacion/arbusto.glb`) quedan como respaldo si no se carga TreeLib.

## Agua, lagos y oasis

- `assets/agua/waternormals.jpg`: normales del agua copiadas de `public/assets/tex/waternormals.jpg` de New-Rol
  (misma cuenta; el repositorio no declara licencia para sus recursos). Confirmar antes de publicar.
- `js/lagos.js`: lagos en praderas y montañas, oasis y arenas movedizas en el desierto. Son huecos del relieve
  generados en código (sin archivos de terceros); el agua usa el mismo tono y las mismas normales que New-Rol.

## Rocas y setos

Las rocas son icosaedros con relieve irregular generados por código, sin textura externa. Los setos son cajas procedurales.

## Enemigos (generación procedural)

Fuente: el editor «Enemigo-rpg» de la misma cuenta (https://github.com/narcimarquez-eng/enemigo-rpg). Se copian
`enemyBuilder.ts`, `proceduralTextures.ts` y `types/enemy.ts` a `tools/enemigos-src/` y se compilan a
`js/enemigos.js` con `node tools/hornear-enemigos.mjs`. El repositorio no declara licencia; antes de publicar el
juego conviene confirmar el uso del código con su autor. Los modelos no son archivos: se construyen en el navegador,
y las animaciones se calculan cada fotograma.

Coste medido en Three r128 (40 arquetipos, mallas visibles). Sin optimizar: 73 mallas y 3.685 triángulos de media.
Con `js/enemigos-optimizar.js`: 35 mallas (−52 %). Con calidad baja además: 1.871 triángulos (−49 %). El visor quita
las hitboxes de depuración (líneas verdes y rojas), que antes se veían encima de cada enemigo.

Efectos de combate (`js/enemigos-combate.js`), encima de la animación base: golpe con el brazo y el torso; magia
con los dos brazos alzados, el núcleo brillando y un proyectil; reacción al golpe con destello rojo y empujón; y la
muerte, que dura un segundo antes de desaparecer. El daño del enemigo llega cuando el golpe o el proyectil alcanzan al héroe (proyectil: al final de su recorrido, hasta la posición del héroe), no al empezar el gesto. El enemigo mágico se elige por raza (`magical`) o arma (`arcane_staff`,
`dragon_breath_maw`); el resto usa golpe.

## Motor 3D

Three.js r186.1 (ES modules, con `importmap` desde jsDelivr). Los scripts del juego esperan `THREE` como global:
`js/three-puente.js` lo deja preparado. Las herramientas de horneado (`tools/`) usan la misma versión.

## Pendiente de añadir

| Fase | Qué | Fuente prevista |
|---|---|---|
| G3 | Hierba y arbustos de hoja | Packs gratuitos con licencia libre (por confirmar). |
| G4 | Monstruos y personaje | GLB propio del personaje; modelos de monstruos por confirmar. |
| G2 | Agua y cielo | Sin archivos: se hará con shaders. |

## Decoración variada del campo

`js/props-variados.js`: 310 variantes procedurales en 12 familias (rocas, lajas, troncos caídos, tocones, ramas,
setas, pilas de piedra, helechos, cactus, palmeras, juncos y restos de madera). Sin archivos de terceros; cada
variante sale de una semilla fija. La colocación depende del bioma.

## Simplificador de mallas (meshoptimizer)

`js/vendor/meshopt_simplifier.js`: módulo de navegador de [meshoptimizer](https://github.com/zeux/meshoptimizer)
1.3 (licencia MIT, `js/vendor/LICENSE-meshoptimizer-MIT.md`). El visor lo usa para la versión lejana de los
monstruos; `tools/simplificar-npcs.mjs` usa el mismo paquete en Node para las versiones lejanas de los NPCs.

## Texturas de casas, suelos y setos (assets/texturas)

50 texturas de 512 × 512 px recortadas de las hojas de referencia y hechas repetibles (mezcla con su
copia desplazada media baldosa): `tejados/`, `madera/` (travesaños de cabaña), `suelo/` (suelo con piedras),
`agua/` y `piedra/` (paredes de casa), cada una de `t01.jpg` a `t10.jpg` con la numeración de la hoja; y en `setos/` 4 paneles de hojas con silueta transparente (`s01.png` a `s04.png`, más las 10 muestras previas `t01.jpg`–`t10.jpg`) para setos orgánicos con recorte alfa (`alphaTest`). Los
nombres de cada una están en `CasasGLBLib.TEXTURAS` (`js/casas-glb.js`). Las de agua T-03 y T-08 y algunas de
madera traían perspectiva en la foto, así que su costura se nota algo más.

## Objetos del lago (glb/lago)

Seis piezas modeladas con Blender para *El cruce de caminos*, con sus texturas dentro, en metros y con la base en Y = 0
(lo que va clavado baja unos 30 cm). La oclusión va en el color de los vértices.

| Archivo | Qué es | Triángulos |
|---|---|---|
| `tendedero_telas.glb` | Ocho lienzos teñidos con caída simulada, cuerdas y postes; 6,8 m de largo | 16.000 |
| `estante_frascos.glb` | Estante con frascos de vidrio de cuatro formas y cinco colores | 12.600 |
| `vidriera_rota.glb` | Trozo de rosetón emplomado y esquirlas sueltas | 6.600 |
| `espejo_giratorio.glb` | Espejo de bronce en horquilla, sobre pie de piedra | 5.400 |
| `lente_tripode.glb` | Lente grande con su trípode | 3.900 |
| `nenufar.glb` | Hojas y una flor, para repetir | 600 |

En el editor: **Colocar → Modelo GLB → Elegir modelo → Colecciones** (`js/colecciones.js`). Para la IA: `{ type: 'asset', assetId: 'cruce_espejo_giratorio' }`.

Se generan con `tools/blender/lago/` (ver el README de esa carpeta). Texturas CC0 de Poly Haven (`rough_linen` y las de madera
y revoco) y tintes pintados por código. Los vidrios son transparentes: cada uno cuesta más que una pieza opaca.

## Objetos del Valle Quieto (glb/valle)

Doce piezas modeladas con Blender para *El cruce de caminos*, con sus texturas dentro, en metros y con el suelo en Y = 0.
Salen en la misma lista del editor y como `asset` (`cruce_torre_reloj`, `cruce_sello`…). Se generan con `tools/blender/lago/valle.py`.

| Archivo | Qué es | Triángulos (máx.) |
|---|---|---|
| `arco.glb` | Arco de dovelas con runas moradas, sobre dos gradas | 6.500 |
| `sello.glb` | Rueda de piedra con cuatro anillos de bronce y runas | 5.900 |
| `compuerta.glb` | Compuerta de madera con volante, cerrada; el metro de abajo va dentro del canal | 5.798 |
| `torre_reloj.glb` | Torre de 28 m con reloj, almenas y linterna | 13.030 |
| `losa_*.glb` | Cuatro losas redondas talladas: ola, hoja, muralla y vidriera | 1.900 |
| `quemado_1…3.glb` | Dos árboles y un tocón carbonizados, para repetir | 1.700 |
| `olla.glb` | Olla con sopa colgada sobre unas brasas | 3.200 |

## Objetos de la Escalera (glb/umbral)

Veintidós piezas de ruina flotante modeladas con Blender para *El cruce de caminos*, con sus texturas dentro y en metros.
Salen en la misma lista del editor y como `asset` (`cruce_peldanos`, `cruce_portal`…). Se generan con `tools/blender/lago/umbral.py`.

| Archivo | Qué es | Triángulos |
|---|---|---|
| `peldanos.glb` | Tramo de escalera de 4 m. Doce escalones gastados: 6 m de ancho, sube 2; se encadenan | 2.600 |
| `pretil.glb` | Antepecho de piedra. Cuatro metros, para repetir | 1.000 |
| `muro.glb` | Muro en ruinas con arco ciego. Cuatro metros, roto por arriba | 2.596 |
| `columna.glb` | Columna con capitel. Casi 7 m | 1.500 |
| `columna_rota.glb` | Columna rota. Con sus trozos al pie | 1.500 |
| `silla.glb` | Trono de piedra. Respaldo ojival con runas | 1.500 |
| `rosa.glb` | Medallón de los Doce. Para el suelo de una sala, 9 m de diámetro | 4.248 |
| `portal.glb` | Portal de cuatro cerrojos. Hueco de 4 por 6 m, sin hojas | 9.000 |
| `portal_hoja.glb` | Hoja del portal. Dos metros, con el gozne en X = 0; la otra es la misma, girada | 4.996 |
| `prisma.glb` | Cristal oscuro en su pedestal. Cristal de umbra | 1.196 |
| `losa_hora.glb` | Losa de reloj flotante. 2,6 m, con esfera y agujas | 1.500 |
| `isla_1.glb` | Isla flotante ancha. Tierra arrancada, plana por arriba | 970 |
| `isla_2.glb` | Isla flotante alta. La misma idea, más larga hacia abajo | 970 |
| `peana.glb` | Peana con runas. Para una estatua o una armadura | 988 |
| `quicio.glb` | Rocas de una grieta. Rodean un hueco de 2,8 por 5,4 m | 1.360 |
| `huella_losa.glb` | Losa con huellas de bota. 2,7 m, con dos huellas grabadas; para suelos que flotan | 620 |
| `giro_centro.glb` | Cruce flotante con torno. Tambor de 6 m con roca debajo y un torno de cuatro barras; se pisa en Y = 0 | 3.600 |
| `giro_brazo.glb` | Brazo de puente para el cruce. Sale del centro hacia el norte, de 2,7 a 8,5 m; con cadenas a los lados | 1.500 |
| `piedra_flota.glb` | Piedra flotante para saltar. 3 m, plana por arriba y con runas | 826 |
| `petate.glb` | Petate de viajero. Manta enrollada, taza y candil | 1.400 |
| `escudo_roto.glb` | Escudo partido en dos. Una mitad de pie contra una roca y la otra en el suelo | 256 |
| `rayas.glb` | Losa con días contados. Losa de pie con rayas de cinco en cinco; 1,8 m | 1.460 |

De La Cumbre (se generan con `cumbre.py` y `coloso.py`, en la misma carpeta):

| Archivo | Qué es | Triángulos |
|---|---|---|
| `ventana_umbral.glb` | Ventana mágica de arco apuntado. 4,7 m; el cristal es una pieza aparte, para ponerle una imagen | 2.921 |
| `abrigo.glb` | Losa para resguardarse. 3 m de ancho, con dos puntales por detrás | 1.500 |
| `nudo.glb` | Piedra con ojal. Disco de 2,3 m con runas y un aro de bronce; se pisa en Y = 0 | 868 |
| `caracola.glb` | Caracola. Tumbada, de 86 cm, con las vueltas marcadas y la boca rosada | 2.600 |
| `nidito.glb` | Nido con tres huevos. De un palmo, tejido de ramitas | 2.300 |
| `pincel.glb` | Pincel cargado de pintura. 70 cm, de pie; mango de madera y virola de bronce | 800 |
| `relicario.glb` | Estante de piedra con arcos y cosas guardadas. 3,5 m de ancho y 5 de alto | 3.800 |
| `monton.glb` | Montón de trastos: ruedas, tarros, cascos. Unos 4 m | 5.200 |
| `puente.glb` | Puente de piedra de 6 por 12 m; el piso, en Y = 0 | 3.000 |
| `balanza.glb` | Balanza de bronce de 5,8 m, con sus dos platos | 7.528 |
| `pesa.glb` | Pesa de bronce con runa. 0,8 m | 900 |
| `prision.glb` | Cárcel de cristal oscuro, con sitio para una persona | 796 |
| `aro_sello.glb` | Un doceavo de un aro de 21 m de radio | 1.500 |
| `coloso.glb` | El Guardián Colosal, 9,6 m, con esqueleto y doce animaciones: `Idle`, `Walk`, `Duerme`, `Despierta`, `Attack`, `SpecialSkill`, `Llama`, `Guarda`, `Rodilla`, `Hit`, `Death` y `Rendido` | 16.988 |

## Piezas de Altaguarda, Cantalba, Claraluz y el Valle Quieto (glb/cruce)

Veintiséis piezas de *El cruce de caminos*, con sus texturas dentro y en metros. Salen en la lista del editor y como `asset` (`cruce_corro`, `cruce_urraca`…).
Se generan con `altaguarda.py`, `cantalba.py`, `claraluz.py` y `cruce2.py`, en `tools/blender/lago/`.

| Archivo | Qué es | Triángulos |
|---|---|---|
| `barrera.glb` | Puesto de guardia con barrera. Dos torretas de piedra con tejadillo y el palo bajado; 11 m de ancho | 10.012 |
| `cuartel.glb` | Cuartel en ruinas. Muros de 19 por 19 m, abiertos, con armas y estandartes | 22.000 |
| `almenara.glb` | Almenara. Torrecilla baja con leña y cesta de hierro, para encender un fuego de aviso | 6.500 |
| `antorcha.glb` | Antorcha. De mano o para clavar en una pared; 0,8 m | 292 |
| `espada_1.glb` | Espada clavada con cinta azul. En un corro de piedras | 1.742 |
| `espada_2.glb` | Espada clavada con cinta roja. En un corro de piedras | 1.674 |
| `lapida_1.glb` | Lápida entera. Con su losa delante | 1.512 |
| `lapida_2.glb` | Lápida desgastada. Con su losa delante | 1.612 |
| `lapida_3.glb` | Lápida rota. Con su losa delante | 1.660 |
| `corro.glb` | Corro de los músicos. Suelo redondo de losas, siete piedras con música grabada y un arco; 11 m | 14.000 |
| `atril.glb` | Atril de piedra. Para dejar un libro o una hoja encima | 900 |
| `nido.glb` | Árbol seco con el nido de la urraca. 8 m de alto; en el nido hay cucharas, monedas y trapos | 7.600 |
| `cesta.glb` | Cesta boca abajo. Mimbre trenzado con cinta roja; 0,9 m | 3.600 |
| `horca.glb` | Jaula colgada de un poste. Con un mirlo dentro; 4,8 m | 4.996 |
| `polluelo.glb` | Polluelo. Medio metro, de juego: no a escala real | 1.502 |
| `urraca.glb` | Urraca con collar. 0,66 m, cola larga | 2.600 |
| `tocon.glb` | Tocón con raíces. Dos metros con las raíces | 1.200 |
| `tina.glb` | Tina de teñir. Barril ancho con aros de hierro, palo de remover y tinte azul; 1,7 m | 2.400 |
| `cobertizo.glb` | Tintorería abierta. Cobertizo de 8 por 4,6 m con tejado de pizarra, madejas colgadas y un estante de tarros | 11.000 |
| `pano.glb` | Tela tendida. Con pliegues; cuelga de una cuerda. 1,5 por 1,7 m | 999 |
| `hoja_gigante.glb` | Nenúfar gigante. Hoja de 2,6 m con el borde levantado, para saltar encima. El tallo baja 1,6 m | 1.066 |
| `boya.glb` | Farol del agua. Balsa redonda de troncos con un farol encendido | 2.040 |
| `fanal.glb` | Fanal viejo. Torre baja de piedra, algo rota, con su farol arriba; 5,8 m | 5.200 |
| `frasco.glb` | Frasco con luz. De vidrio, con corcho y cordel; 0,34 m | 536 |
| `cana_vidrio.glb` | Banco del vidriero. Mesa de piedra con la caña de soplar vidrio | 1.144 |
| `remos.glb` | Dos remos. A la medida de la barca del lago | 976 |
| `rueda_hora.glb` | Rueda de la hora. Esfera de reloj de bronce, con números, en un pie de piedra; 2,9 m | 4.200 |
| `puente_losa.glb` | Trozo de puente de piedra. 1,2 m de largo y 3 de ancho; se repite uno tras otro. Se pisa a ras de suelo | 700 |
| `estribo.glb` | Arranque de puente. Apoyo de sillares con dos pilares; el puente sale por el lado derecho | 2.400 |
| `farol_alto.glb` | Farol alto de hierro. Encendido, con pie de piedra; 3,6 m | 572 |
| `cometa.glb` | Cometa. De tela roja y amarilla, con cola de lazos | 824 |
| `hogaza.glb` | Hogaza de pan. Con tres cortes; 0,4 m | 876 |
| `sombrero.glb` | Sombrero de paja. Con cinta azul | 740 |
| `campanilla.glb` | Campanilla de mano. De bronce, con mango de madera; 0,34 m | 760 |
| `troncos.glb` | Pila de troncos atada. Con estacas y soga; 4,7 m de largo | 5.200 |
| `tronco.glb` | Tronco cortado. Tumbado, de 4,6 m; el eje pasa por el origen, para hacerlo rodar | 620 |
| `totem.glb` | Tótem con runas. Con cuernos y una llama tallada arriba; 3,2 m | 5.200 |
| `garita.glb` | Garita de guardia. De tablas, con tejadillo, campana y lanza | 5.200 |
| `carreta.glb` | Carreta cargada. De dos ruedas, con sacos, barril y varas para el animal | 6.500 |
| `almiar.glb` | Almiar. Paja apilada alrededor de un poste | 4.600 |
| `espantapajaros.glb` | Espantapájaros. Con camisa azul y sombrero de paja | 3.280 |
| `cancela.glb` | Cancela de madera. 2,4 m de hoja; gira desde el origen | 1.100 |

## Casas GLB del pueblo (glb/pueblo)

`tools/preparar-casas-glb.mjs` los genera a partir de los originales de `tools/datos/casas-origen/`
(`node tools/preparar-casas-glb.mjs`, con las dependencias de `tools/package.json` instaladas):

- `casa_entramado.glb` y `cabana.glb`, cada una con su `*_lejos.glb` (texturas de 128 px y menos triángulos:
  ~5.000 frente a ~16.000 la cabaña; la casa de entramado ya es ligera).
- `piezas/`: fuente, banco, barril, leñera, tocón con hacha, farol (pilar con farolillo), jardinera, jardinera con
  árbol, valla, muro del patio con su empedrado, y pino; separadas por componentes de la cabaña con patio.
- Materiales con nombre de papel (`tejado`, `madera`, `piedra`, `madera_troncos`…): `js/casas-glb.js` cambia su
  textura por otra de `assets/texturas/` para sacar variantes. El tejado de la casa de entramado está pintado en
  el atlas de la fachada; la herramienta lo separa por inclinación y le añade UV planas (`uv1`) para las tejas.

En el pueblo (`js/village-core.js`, campo `casas` de la configuración): `glb` pone todas las casas con estos
modelos y `variada` (por defecto) mezcla GLB, cabañas de madera y casas de siempre. Cada casa GLB lleva un giro
(±7°) y un tamaño propios, una de 3 variantes de textura por modelo, piezas sueltas a su alrededor (barriles,
leñera, tocón, banco, farol) y cambia a la versión lejana a más de 70 m de la cámara.
