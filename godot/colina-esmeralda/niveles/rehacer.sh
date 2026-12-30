#!/bin/bash
# De la ficha al nivel jugable, probado: niveles/rehacer.sh n13   (PY: el Python que tiene bpy)
cd "$(dirname "$0")/.."; export NIVEL=${1:?nivel}; P=${PY:-/opt/bl/bin/python}; $P blender/plantilla.py $NIVEL || exit 1
for m in terreno pistas final cuevas tejados; do ($P blender/modelos.py $m 2>&1 | grep -E "Error|line ") & done; ($P blender/siembra_nivel.py 2>&1 | grep -E "Error|line |cerezo") & wait
godot --headless --path . --import > /tmp/import.log 2>&1
xvfb-run -a godot --path . --rendering-method gl_compatibility --rendering-driver opengl3 -s guiones/montaje_nivel.gd 2>&1 | grep -E "SCRIPT|escena:|sin material"
godot --headless --path . -s pruebas/nivel.gd 2>&1 | grep -E "bien|FALLA|SCRIPT"
