# De un mapa de Mundos 2.0 a un nivel de Miko

    mapas/importa.sh MAPA.escenario.json ID ["Nombre del camino"]     # unos 30 s; luego se prueba solo
    kit/fotos.sh ID 6      # muestrario      pagina/preparar.sh ID     # versión web

En el editor: dibuja el terreno, un **camino** (por donde irá Miko) y lo que quieras alrededor, y pulsa Exportar. También vale un `.blueprint.json`.

- Camino: el que se nombre, uno que se llame «Miko» o el más largo. Que avance hacia un lado: si vuelve atrás, ese trozo se salta. Hasta 320 m.
- El lado del camino con más cosas queda al fondo. Lo que tape el paso o la cámara no se pone, y se dice cuál es.
- Pasan: relieve, agua (mar, lagos, ríos), caminos, casas, construcciones y adornos del repositorio. Los árboles se cambian por los ligeros del juego, en el mismo sitio.
- No pasan: jardines y piezas de más de 60 000 triángulos, el cielo y el clima del mapa, pueblos enteros y cuevas (sin probar).
- Si el mapa tiene `moneda`, `gema`, `checkpoint`, `meta` o `plataforma` junto al camino, se usan; si no, se reparten solos con enemigos, setas y nubes.

Partes: `saca.cjs` abre el mapa en el propio editor y saca `mapa.json` y `mapa.glb`; `blender/mapa.py` hace los datos del nivel; `guiones/montaje_mapa.gd`, la escena.
