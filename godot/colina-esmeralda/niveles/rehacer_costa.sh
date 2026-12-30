#!/bin/bash
# Niveles de riscos y mar, de la ficha al nivel jugable: niveles/rehacer_costa.sh n21   (PY: el Python con bpy, scipy y scikit-image)
cd "$(dirname "$0")/.."; export NIVEL=${1:?nivel}; P=${PY:-/opt/bl/bin/python}; $P blender/plantilla.py $NIVEL || exit 1
$P blender/costa.py 2>&1 | grep -E "Error|line |costa"
godot --headless --path . --import > /tmp/import.log 2>&1
xvfb-run -a godot --path . --rendering-method gl_compatibility --rendering-driver opengl3 -s guiones/montaje_costa.gd 2>&1 | grep -E "SCRIPT|escena:"
M=$(python3 -c "import json;print(int(json.load(open('niveles/$NIVEL/nivel.json'))['meta']))"); A=3   # se prueba a trozos de 30 m, cuatro a la vez
while [ $A -lt $M ]; do B=$((A+30)); [ $B -gt $M ] && B=$M; (DESDE=$A HASTA=$B godot --headless --path . -s pruebas/nivel.gd 2>&1 | grep -E "bien|FALLA|SCRIPT") & A=$((A+24)); [ $(jobs -r | wc -l) -ge 4 ] && wait -n; done; wait
