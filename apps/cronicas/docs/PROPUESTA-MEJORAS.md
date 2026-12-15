# Crónicas del Umbral Roto — propuesta de mejoras para un acabado profesional

Revisión del juego actual y de todo lo que ofrece **Salón 3D** (`salon-3d-mejoras`), con lo ya hecho y lo que
propongo hacer después, ordenado por impacto.

## 1. Qué ofrece Salón 3D para este juego

Salón 3D es una fábrica de modelos: React + TypeScript con motor de *scripting* tipo Blender (`bpy`), un generador
de humanos y criaturas con esqueleto (`src/human/`, `src/enemigos/`), un generador de humanos a partir de fotos
(frente y espalda), armas (`humanWeapons.ts`), pintado de texturas por zonas, compresión Draco/meshopt y
exportación GLB. Además trae **MakeHuman (MPFB2, recursos CC0)** para generar cuerpos humanos paramétricos,
**Python real** (CPython en Pyodide) para modelar con `bpy`, auto-rig humanoide y cuadrúpedo con pesos por difusión
de calor (`voxel_heat`), horneado PBR y una API de automatización (`window.salon3d`). Tiene unos 70 modelos
exportados. Los útiles para el juego:

| Modelo | Tris | Esqueleto y clips | Veredicto |
|---|---|---|---|
| `orco_hacha_animado` | 5 k | 19 huesos · Idle, Walk, Attack, StunCombo, ElementalShot, WhirlwindSpin, Hit, Death | ✅ **Usado**: Saqueador del Umbral |
| `esqueleto_guerrero_ligero_animado` | 24 k | igual | ✅ **Usado**: Centinela Caído |
| `orco_chaman_animado` | 4 k | igual | ✅ **Usado**: Chamán del Umbral |
| `lobo_acorazado_animado` | 8 k | 30 huesos · Idle, Walk, Trot, Run, Pounce, Attack, Bite, Hit, Death | ✅ **Usado**: Bestia Acorazada (enemigo nuevo) |
| `orco_arquero_animado`, `esqueleto_arquero_animado` | 20–45 k | humanoide | 🟡 Arqueros (enemigo a distancia nuevo); traen un nodo suelto a −10 m que hay que limpiar |
| `orco_chaman_profundidad_animado` | 20 k | humanoide | 🟡 Variante «élite» del chamán (pelaje y bastón ramificado) |
| `monstruo_cuadrupedo_animado`, `oso_animado` | 8–13 k | cuadrúpedo | 🟡 Más variedad de bestias |
| `dragon_animado` | 8 k | 40 huesos · Flap, Glide, TakeOff, Land, Bite… | 🟡 Sobrevuelo en la cumbre o jefe opcional |
| `robot_alado_animaciones_armadura` | 46 k | **50 clips de combate**: combos de espada, tajo pesado, estocada, esquiva, salto, voltereta, victoria… | ⭐ Sus animaciones sirven para **cualquier** humanoide (mismo esqueleto de 19 huesos con los mismos nombres) → base para el jugador |
| `ciervo_felino`, `conejo`, `lobo`, `carnero`, `poni` | — | cuadrúpedo | 🟡 Fauna ambiental no hostil |
| `aldeanos/*` (alcalde, molinera, ermitaño) | 4 k | sin esqueleto | 🟡 Personajes de la ciudadela con diálogos de lore |
| `pinsapo`, `pino_pilonero`, `tronco` | 16–19 k, 3–4 MB | estáticos | 🟡 Solo como árboles «protagonistas» sueltos (demasiado pesados para un bosque instanciado) |
| `minotauro` | 80 k | humanoide | ❌ Textura deformada de perfil y armas provisionales (bloques) |
| `titan*`, `goku` | — | — | ❌ Copian personajes con derechos de autor (anime): no publicables |
| Edificios andaluces (Giralda, Plaza de España…), coches, muelles | — | — | ❌ No encajan con la fantasía épica |

## 2. Hecho en esta pasada

- **Enemigos con modelos animados de Salón 3D** (`js/modelos.js`, `modelos/`, unos 3,8 MB en total):
  - Centinelas Caídos (esqueletos) en el Bastión de las Ruinas y la cumbre; Saqueadores (orcos con hacha y escudo)
    en el valle, el bosque y la cascada; los acólitos pasan a ser **Chamanes del Umbral**, con un brillo arcano en
    la mano del bastón.
  - Nuevo enemigo, la **Bestia Acorazada**: cuerpo a cuerpo rápido, con carga corta y salto (Pounce). Hay tres:
    dos en la cuenca y una en el bosque.
  - Animaciones según la IA: reposo, caminar y correr a la velocidad real, ataque **sincronizado con el
    telegrafiado** (el impacto del clip cae justo al acabar la carga), reacción al golpe y animación de muerte
    (después el cuerpo se hunde en el suelo).
  - Si un `.glb` no carga, el enemigo usa su versión procedural: el juego nunca se queda sin enemigos.
- Probado en partida automatizada: combate real a espada, conjuro del chamán, salto de la bestia y muerte. El jefe
  y los sellos no cambian.
- **Jugador animado (A1, hecho)**: el **Caballero Rúnico** (`modelos/caballero.glb`, 1,1 MB, 8 draw calls) se
  construye entero con Salón 3D:
  - cuerpo de MakeHuman (MPFB2);
  - armadura de placas de 68 piezas modelada en Python `bpy`: yelmo con visera y cresta, hombreras, guanteletes,
    escarpes, espada rúnica y escudo de cometa;
  - auto-rig humanoide de Salón;
  - clips de combate del robot alado.

  Tiene una animación para cada acción:

  | Acción | Animación |
  |---|---|
  | Combo de 3 golpes | tajo, tajo pesado y estocada, con el impacto sincronizado con la ventana de daño |
  | Movimiento | reposo, paso y carrera a la velocidad real |
  | Esquiva y salto | animación propia de cada una |
  | Lanza | lanzamiento |
  | Recibir daño | reacción al golpe |
  | Sobrecarga | runas en oro y animación arcana |
  | Final de partida | muerte y victoria |

  La capa sigue ondeando y ahora cuelga del hueso del pecho. El pipeline se puede repetir con
  `herramientas/caballero/construir.sh`. Si el `.glb` falta, se usa el caballero procedural.

| En combate | Tajo | Esquiva | Sobrecarga |
|---|---|---|---|
| ![Combate](capturas/jugador-combate.jpg) | ![Tajo](capturas/jugador-golpe1.jpg) | ![Esquiva](capturas/jugador-esquiva.jpg) | ![Sobrecarga](capturas/jugador-sobrecarga.jpg) |

| Saqueador cargando el hachazo | Centinela Caído | Chamán conjurando | Muerte |
|---|---|---|---|
| ![Saqueador](capturas/enemigos-saqueador.jpg) | ![Centinela](capturas/enemigos-centinela.jpg) | ![Chamán](capturas/enemigos-chaman.jpg) | ![Muerte](capturas/enemigos-muerte.jpg) |

## 3. Propuestas (por prioridad)

### A · Alto impacto

1. ✅ **Jugador con modelo animado de verdad** — *hecho* (ver §2). El texto original de la propuesta:
   el caballero actual es procedural (cilindros) y es lo que más delata «prototipo» porque siempre está en pantalla.
   - *Cómo*: generar en Salón 3D un caballero con el generador de humanos (o desde fotos frente y espalda con el
     panel «humano desde imágenes») más un arma de `humanWeapons.ts`, con el esqueleto estándar de 19 huesos.
   - *Animaciones*: reutilizar los clips del `robot_alado` (`normal_combo`, `normal_heavy`, `thrust_lunge`,
     `dodge`, `jump`, `run`, `hit`, `victory`, `arcane_tempest` para la Sobrecarga…). Encajan sin retoque porque
     los huesos se llaman igual.
   - *Lugar*: solo la app (`jugador.js`), con el mismo sistema que los enemigos (`modelos.js`).
2. **Murallas y puertas con más cuerpo.** De cerca la piedra va bien. De lejos las murallas del valle se leen como
   bloques lisos azulados.
   - Almenas con variación de altura y desgaste, contrafuertes, antorchas y estandartes.
   - Rastrillo de la puerta que se abre con animación al empezar la partida (ahora es estático).
   - Material PBR de sillería con suciedad en la base.
   - *Lugar*: motor (`js/geo/arcos-puertas.js` y los constructores de muralla). Mejora todos los mundos, no solo el
     juego.
3. **Árboles.** Los pinos del valle tienen copas muy ralas (parecen secos) y los del bosque se repiten mucho.
   - Ajustar los presets de `arboles-ez.js`: más densidad de hoja, 3–4 variantes por especie, color por bioma.
   - Añadir unos pocos árboles «protagonistas» (`pinsapo` de Salón) en los cruces de caminos.
   - *Lugar*: motor (vegetación) más el Blueprint.
4. **Hierba.** Con sol bajo las briznas se leen como paja gris oscura y tapan la lectura del suelo en combate.
   - Hierba más corta y verde en el valle.
   - Que la densidad baje alrededor de los caminos y de la arena del jefe.
   - Más viento, para que se mueva.
   - *Lugar*: motor (`pradera.js`). Opción para la app: pasar parámetros de pradera desde `crearMundo()`.
5. **Arqueros enemigos** (`orco_arquero`, `esqueleto_arquero`): flechas con trayectoria visible que se pueden
   esquivar o bloquear. Añaden variedad táctica sin tocar el motor.

### B · Pulido de juego

6. **Sensación de golpe**: parón de 50–80 ms al impactar, números de daño discretos, polvo al pisar y al rodar, y
   un retículo de objetivo fijado más claro.
7. **Jefe**: el Guardián Colosal procedural encaja con el lore (gólem de piedra). Se puede pulir con un modelo
   hecho en el generador de criaturas de Salón y los clips `StunCombo` y `WhirlwindSpin` para el barrido y el
   golpe sísmico. En la fase 2, un **dragón** (`dragon_animado`) que sobrevuela la cumbre como amenaza ambiental.
8. **Vida en el mundo**: fauna no hostil (ciervos, conejos) que huye al acercarse, y los tres aldeanos de Salón en
   la ciudadela con una línea de diálogo cada uno que cuente el lore y guíe al primer sello.
9. **Audio**: el audio procedural cumple, pero música y ambientes grabados (CC0) por región suben mucho el acabado.
   También pasos distintos según el suelo.
10. **Menú de opciones**: calidad gráfica, sensibilidad e inversión del ratón, volumen por canales, mando
    (Gamepad API) y subtítulos.

### C · Técnico y publicación

11. **Rendimiento**: unas 2 100 *draw calls* y 2,5 M de triángulos por fotograma.
    - Comprimir los GLB con Draco o meshopt; Salón ya trae `dracoCompress.ts` y el motor carga `DRACOLoader`.
    - LOD para enemigos lejanos.
    - Revisar el instanciado de rocas y vegetación.
12. **Cinemática de introducción** (20–30 s) sobre el mapa antes del título, con el texto del lore.
13. **Pantalla de carga** con consejos y una barra de progreso real (modelos, texturas, terreno).

## 4. Orden sugerido

1. ~~Jugador animado (A1)~~ — hecho.
2. Hierba y árboles (A3, A4). Son ajustes del motor que benefician a todos los mundos.
3. Murallas y puertas (A2).
4. Arqueros y sensación de golpe (A5, B6).
5. El resto según prioridades.
