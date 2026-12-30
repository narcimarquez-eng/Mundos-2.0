# Plantilla de niveles

**Para empezar un escenario o un trabajo nuevo: [kit/LEEME.md](../kit/LEEME.md).**

Un nivel es una ficha corta (`niveles/n13/ficha.json`): piezas de izquierda a derecha y lo que lleva cada una. De ahí salen solos el terreno, la física, el agua, las cuevas, la decoración, la escena y la prueba.

`niveles/rehacer.sh n13` lo hace todo y `pagina/preparar.sh n13` lo exporta (hace falta su ajuste en `export_presets.cfg`, su `run/main_scene.n13` en `project.godot` y `portada.jpg`).

![catálogo](catalogo.jpg)

## Piezas
| pieza | datos | qué hace |
|---|---|---|
| `llano` | largo | camino recto |
| `cuesta` | largo, sube (negativo baja), resbala | con `resbala` acelera |
| `cortado` | sube, ayuda: `liana`, `repisas` o `seta` | escalón vertical; sin ayuda, hasta 2,2 m |
| `agua` | largo, hondo, baja, salto | menos de 1 m se vadea; más, se nada. `salto`: distancia de la cascada del fondo |
| `barranco` | largo, fondo, puente, hueco | río abajo y liana para volver; `hueco` deja el puente roto |
| `{"abre": "cueva"}` … `{"cierra": "cueva"}` | alto, techo | mete las piezas de en medio dentro del acantilado; el techo es otra ruta |

## Cosas (`pon`), con x desde el principio de la pieza y altura sobre el suelo
`["anillos", x, alto, cuántos, separación]`, `["anillos_arco", x0, x1, cuántos, alto]`, `["gema", x, alto]`, `["corazon", x, alto]`, `["bicho", "orugin|saltarin|croak|mariquin", x, recorrido]`, `["bloques", x, alto]`, `["seta", x]`, `["nube", x, alto]`, `["nenufar", x]`, `["turbo", x]`, `["loop", x, radio]`, `["control", x]` (dos por nivel), `["casa", modelo, x, z, giro]`, `["meta", x]`. Sobre una cueva: `anillos_arriba` (x, cuántos, separación), `bicho_arriba`, `corazon_arriba`.

Del viento (1-4): `["viento", x, ancho, alto]` corriente que sube, `["tirolina", x, alto del poste, largo, alto al llegar]`, `["molino", x, alto del eje, radio]`, `["volador", "zumbon|nimbo", x, recorrido, alto]`, y `anillos_alto` (en columna), `gema_borde`, `corazon_borde` y `nube_borde`, medidos desde el principio de la pieza y no desde el fondo. `cortado` admite `"ayuda": "viento"`, `barranco` admite `sube`, y la ficha `"luz": "atardecer"`.

De la noche (1-5): `["farol", x, grupo, segundos]` y `["luz_borde", x, alto, grupo]` (seta que solo existe con su farol encendido), `["columpio", x, alto del nudo, largo, grados, fase]`; `"ayuda": "luces"` y `"luz": "noche"`.
Del jefe (1-6): `["persecucion", x, largo]`, `["ruedo", x, ancho]` y `"luz": "tormenta"`. La pelea está en `guiones/jefe.gd` y se prueba con `pruebas/jefe.gd`.

**Pueblo (1-1).** `["tejado", x, largo, alero, sube]` casa por cuyo tejado se corre; por debajo se pasa · `["tendedero", x]` lona que lanza hacia arriba · `["heno", x]` carro que se pisa · `["huerto", x, largo]` · `["rueda", x, eje, radio]` rueda de molino con cuatro tablas · `["campanario", x, disparo, z]` escena del robo.

**La vida pasada.** Botón C, E, Y o el gato de la pantalla: rebobina 5 s y deja un fantasma sólido que repite lo hecho (`guiones/eco.gd`). `["losa", x, grupo]` y `["puerta", x, grupo]`: la reja solo está abierta mientras alguien pisa su losa. `["gema_eco", x, alto]`: gema a 4,75 m, que solo se alcanza desde los hombros del fantasma. El explorador se salta puertas y gemas de estas; las comprueba `pruebas/partida_n11.gd`.

## Regla: cada nivel estrena algo
| nivel | mecánica nueva | enemigo nuevo | ambiente |
|---|---|---|---|
| 1-1 | la vida pasada, tejados, tendederos, losa y reja | | amanecer |
| 1-2 | loops, setas, noria | Mariquín | mañana |
| 1-3 | trepar, nadar, cueva | Orugín, Saltarín, Croak | mediodía |
| 1-4 | corrientes de aire, tirolinas, molino | Zumbón, Nimbo | atardecer |
| 1-5 | faroles y setas de luz, lianas que se balancean | Noctul, Champi | noche |
| 1-6 | persecución y jefe en tres fases | Cornelio | tormenta que escampa |

## De dónde sale cada cosa
Casas: del creador de pueblos (`js/pueblo-casas.js`), con `node herramientas/casas.cjs saca herramientas/casas_medievales.json modelos/casas`; `foto` hace un muestrario para elegir estilo y semilla. Puente: `glb/puente3.glb`. Enemigos: Enemigos juveniles. Losa de cueva, liana, repisa y cristales: `blender/cueva.py`.

## La prueba
`pruebas/nivel.gd` explora el nivel probando todos los mandos en cada sitio y dice si se llega a la meta y qué objeto no se puede coger. Da por quietas las plataformas que se mueven y no cuenta los enemigos. Con `DESDE` y `HASTA` se prueba un tramo.

## Costa (mundo 2)
`niveles/rehacer_costa.sh n21`. La roca no se arma con piezas: `blender/costa.py` esculpe la costa entera como un volumen y el camino, los pilares, el arco, las repisas y la cueva salen de la misma piedra. El mar está en y = 0 y `"alto"` es la altura del primer suelo.

`"agua"` con `"mar": true` · `["pilar", x, medio ancho, altura]` · `["arco", x, largo, sube]` roca en voladizo · `["cornisa", x, altura, medio ancho]` · `["barco", x, largo, popa, proa]` cubierta que se anda · `["barca", x]` sube y baja con las olas · `["firme", x, altura, medio ancho]` · `["vista", x, aleja, grados, alza]` encuadre de cada sitio · `["faro", x, z]` · `"mision": {"aviso", "fin"}` enciende la barra hacia el faro, la tarde que avanza y su luz al llegar (`guiones/costa.gd`). Con altura sobre el mar: `gema_alta`, `corazon_alto`, `anillos_a`.

Faro, barcas y veleros: `js/geo/puerto.js`, con `node herramientas/casas.cjs puerto herramientas/puerto.json modelos/puerto`. Barco, cartel y gaviota: `python blender/modelos.py barco`.

`"costa"` (opcional) fija el relieve: `pared`, `fondo`, `playa`, `islotes`, `rocas`, `plantas`, `veleros`; lo que falte lo inventa `inventa()` en `blender/costa.py` según el recorrido y la semilla.
