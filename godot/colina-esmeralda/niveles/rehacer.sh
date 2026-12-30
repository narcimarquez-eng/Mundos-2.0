#!/bin/bash
# De la ficha al nivel jugable, probado: niveles/rehacer.sh n13   (PY: el Python que tiene bpy)
cd "$(dirname "$0")/.."; export NIVEL=${1:?nivel}; grep -q '"luz": *"costa"' niveles/$NIVEL/ficha.json && exec niveles/rehacer_costa.sh $NIVEL; P=${PY:-/opt/bl/bin/python}; $P blender/plantilla.py $NIVEL || exit 1
for m in terreno pistas final cuevas tejados; do ($P blender/modelos.py $m 2>&1 | grep -E "Error|line ") & done; ($P blender/siembra_nivel.py 2>&1 | grep -E "Error|line |cerezo") & wait
godot --headless --path . --import > /tmp/import.log 2>&1
xvfb-run -a godot --path . --rendering-method gl_compatibility --rendering-driver opengl3 -s guiones/montaje_nivel.gd 2>&1 | grep -E "SCRIPT|escena:|sin material"
M=$(python3 -c "import json;print(int(json.load(open('niveles/$NIVEL/nivel.json'))['meta']))"); A=3   # se prueba a trozos de 30 m, cuatro a la vez
while [ $A -lt $M ]; do B=$((A+30)); [ $B -gt $M ] && B=$M; (DESDE=$A HASTA=$B godot --headless --path . -s pruebas/nivel.gd 2>&1 | grep -E "bien|FALLA|SCRIPT") & A=$((A+24)); [ $(jobs -r | wc -l) -ge 4 ] && wait -n; done; wait
