# Objetos del lago

Generan los GLB de `glb/lago/`. Vienen del juego *El cruce de caminos* (`rpg-cruce-de-caminos`, `herramientas/blender/`).

```bash
python3.11 -m venv /tmp/blender && /tmp/blender/bin/pip install bpy==4.5.18 numpy scipy shapely
B=/tmp/blender/bin/python
$B telas.py /tmp/telas.glb                       # telas con simulación de Blender
$B cristales.py /tmp/cristal.glb
$B ermita_piezas.py espejo /tmp/espejo.glb       # o lente, botellas, nenufar
python3 pintar_telas.py <rough_linen 1k> /tmp/tex   # telas.png y lino_*.jpg
$B suelto.py /tmp/telas.glb /tmp/tex ../../../glb/lago/tendedero_telas.glb
```

- `valle.py`: las piezas de `glb/valle/` (`$B valle.py torre /tmp/torre.glb`). La torre y la compuerta llevan otra pieza unida:
  `$B suelto.py /tmp/torre.glb+/tmp/aguja.glb,0,15,3.34,60+/tmp/aguja.glb,0,15,3.39,-120 …`.
- `umbral.py`: las piezas de `glb/umbral/` (`$B umbral.py muro /tmp/muro.glb`).
- `cumbre.py`: las de La Cumbre, en la misma carpeta. `coloso.py`: el Guardián Colosal, con su esqueleto y sus animaciones (`$B coloso.py /tmp/coloso.glb`).
- `altaguarda.py`, `cantalba.py`, `claraluz.py` y `cruce2.py`: las piezas de `glb/cruce/`. Dos llevan otra unida:
  `$B suelto.py /tmp/horca.glb+/tmp/jaula_colgada.glb,0,4.55,1.5 …` y `$B suelto.py /tmp/barrera.glb+/tmp/barrera_palo.glb,-3,1.12,0.55 …`.
- `taller.py`: lo común (tornos, barridos, palos de madera, UV en metros, oclusión en los vértices).
- `suelto.py`: pone los materiales con sus texturas. La carpeta de texturas necesita además `madera_diff.jpg`, `madera_nor.jpg`,
  `revoco_diff.jpg`, `revoco_nor.jpg`, `roca_diff.jpg`, `roca_nor.jpg`, `corteza_*.jpg`, `piedra_*.jpg` y `pizarra_*.jpg` (en `assets/materiales/` del juego). El color de `vidriera_rota` es el cuarto argumento: `r,g,b`.
