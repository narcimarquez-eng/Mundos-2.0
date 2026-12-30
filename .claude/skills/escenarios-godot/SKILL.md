---
name: escenarios-godot
description: Crea escenarios 2.5D jugables en Godot (costa con riscos y mar, pueblo, cueva, viento, noche, tormenta) con el kit de este repositorio, en este juego o en un proyecto nuevo. Úsala cuando se pida un nivel, un escenario, un mundo o un juego de plataformas nuevo, o cambiar uno hecho con el kit.
---
# Escenarios con el kit

El kit está en `godot/colina-esmeralda/kit`. Lee `kit/LEEME.md` y, para las piezas, `niveles/LEEME.md`. No modeles un escenario a mano si una ficha lo da.

1. Proyecto nuevo: `kit/lleva.sh DESTINO "Nombre"` y trabaja allí. En este juego, sigue en su carpeta.
2. `kit/nuevo.sh ID ESTILO "Nombre"`; edita `niveles/ID/ficha.json` y `niveles/rehacer.sh ID`.
3. Todo tiene que salir `bien`. Si sale `FALLA`, mira qué cosa no se alcanza y corrige la ficha.
4. `kit/fotos.sh ID 6`, abre `todas.jpg` y corrige lo que se vea mal antes de entregar.
5. `pagina/preparar.sh ID`, pruébalo en un navegador y entrégalo.

Si falta `bpy`: `pip install bpy numpy scipy scikit-image pillow` en un entorno propio y `PY=` apuntando a él.

Lo que inventes para un escenario va a la plantilla (`blender/plantilla.py` y su línea en `niveles/LEEME.md`), nunca suelto dentro de un nivel.
Saltos: 2,35 m de alto; las cuevas, de 4,1 m o más de alto (`"alto": 4.3`), o los saltos darán en el techo.

## Que se invente solo, con desniveles
Si la persona pide un escenario sin dar detalles, o con muchas alturas: `python3 kit/inventa.py ID SEMILLA "Nombre"` y `niveles/rehacer.sh ID`. No hacen falta agentes. Prueba varias semillas (la ficha sale al instante) y construye solo la mejor.

## Desde un mapa de Mundos 2.0
Si la persona trae un `.escenario.json` (o pide usar un mapa de su editor): `mapas/importa.sh MAPA.json ID`. Lee `mapas/LEEME.md`.
