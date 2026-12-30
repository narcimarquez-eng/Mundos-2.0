#!/bin/bash
# Muestrario de un escenario: kit/fotos.sh ID [cuántas, par]   → salida/fotos_ID/todas.jpg; la primera vez deja además la portada
cd "$(dirname "$0")/.."; export NIVEL=${1:?ID} CUANTAS=${2:-6} SAL=$PWD/salida/fotos_$1; rm -rf $SAL; mkdir -p $SAL; touch salida/.gdignore
xvfb-run -a godot --path . --rendering-method gl_compatibility --rendering-driver opengl3 --resolution 960x540 --fixed-fps 60 -s pruebas/fotos_kit.gd -- --como-web 2>&1 | grep -E "SCRIPT|SHADER"
ffmpeg -y -loglevel error -i $SAL/p%d.png -vf "tile=2x$((CUANTAS/2))" -q:v 3 $SAL/todas.jpg; [ -f niveles/$NIVEL/portada.jpg ] || ffmpeg -y -loglevel error -i $SAL/p1.png -q:v 3 niveles/$NIVEL/portada.jpg; echo $SAL/todas.jpg
