#!/bin/bash
# Un mapa de Mundos 2.0, jugable con Miko: mapas/importa.sh MAPA.json ID ["Nombre del camino"]   → escenas/ID.scn   (web: pagina/preparar.sh ID)
cd "$(dirname "$0")/.."; F=$(realpath "${1:?mapa .escenario.json}"); export NIVEL=${2:?ID}; D=$(mktemp -d); export NODE_PATH=${NODE_PATH:-$(npm root -g)}
grep -qs '"Mapa de Mundos 2.0' niveles/$NIVEL/ficha.json || [ ! -e niveles/$NIVEL ] || { echo "niveles/$NIVEL ya existe y no salió de un mapa: elige otro ID"; exit 1; }
node mapas/saca.cjs "$F" $D "$3" || exit 1
${PY:-/opt/bl/bin/python} blender/mapa.py $NIVEL $D || exit 1; rm -f niveles/$NIVEL/mapa.glb; [ -f $D/mapa.glb ] && cp $D/mapa.glb niveles/$NIVEL/; python3 kit/registra.py $NIVEL
godot --headless --path . --import > /tmp/import.log 2>&1
xvfb-run -a godot --path . --rendering-method gl_compatibility --rendering-driver opengl3 -s guiones/montaje_mapa.gd 2>&1 | grep -E "SCRIPT|escena:|sin material|at:.*montaje"
[ -n "$SIN_PRUEBA" ] && exit; M=$(python3 -c "import json;print(int(json.load(open('niveles/$NIVEL/nivel.json'))['meta']))"); A=3   # se prueba solo, a trozos de 30 m
while [ $A -lt $M ]; do B=$((A+30)); [ $B -gt $M ] && B=$M; (DESDE=$A HASTA=$B godot --headless --path . -s pruebas/nivel.gd 2>&1 | grep -E "bien|FALLA|SCRIPT") & A=$((A+24)); [ $(jobs -r | wc -l) -ge 4 ] && wait -n; done; wait
