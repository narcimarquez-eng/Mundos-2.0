#!/bin/bash
# Niveles de riscos y mar, de la ficha al nivel jugable: niveles/rehacer_costa.sh n21   (PY: el Python con bpy, scipy y scikit-image)
cd "$(dirname "$0")/.."; export NIVEL=${1:?nivel}; P=${PY:-/opt/bl/bin/python}; $P blender/plantilla.py $NIVEL || exit 1
$P blender/costa.py 2>&1 | grep -E "Error|line |costa"
godot --headless --path . --import > /tmp/import.log 2>&1
xvfb-run -a godot --path . --rendering-method gl_compatibility --rendering-driver opengl3 -s guiones/montaje_costa.gd 2>&1 | grep -E "SCRIPT|escena:"
for t in "3 30" "42 64" "62 92" "86 120" "122 153"; do set -- $t; DESDE=$1 HASTA=$2 godot --headless --path . -s pruebas/nivel.gd 2>&1 | grep -E "bien|FALLA|SCRIPT"; done
