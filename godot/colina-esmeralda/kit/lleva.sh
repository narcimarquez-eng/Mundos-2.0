#!/bin/bash
# Lleva el kit a un trabajo nuevo: kit/lleva.sh /ruta/del/proyecto "Nombre del juego"   (motor, modelos, texturas, sonidos y fichas; sin los niveles de este juego)
set -e; cd "$(dirname "$0")/.."; O=${1:?carpeta nueva}; T=${2:-Juego nuevo}; [ -e "$O/project.godot" ] && { echo "ya hay un proyecto en $O"; exit 1; }
mkdir -p "$O/niveles" "$O/escenas" "$O/pruebas" "$O/pagina"; cp -r blender guiones sombreadores texturas modelos sonidos letra personajes herramientas kit "$O/"; rm -rf "$O"/blender/__pycache__
cp niveles/rehacer.sh niveles/rehacer_costa.sh niveles/LEEME.md niveles/catalogo.jpg "$O/niveles/"; cp pruebas/{nivel,parones,tirones,fotos,fotos_kit}.gd "$O/pruebas/"; cp pagina/index.html pagina/preparar.sh "$O/pagina/"; printf '.godot/\nsalida/\n__pycache__/\n' > "$O/.gitignore"; : > "$O/export_presets.cfg"
python3 - "$O" "$T" <<'P'
import json, re, sys
o, t = sys.argv[1:]; p = open('project.godot').read(); p = re.sub(r'run/main_scene[^\n]*\n', '', p); p = re.sub(r'config/name="[^"]*"', lambda m: 'config/name='+json.dumps(t, ensure_ascii=False), p); open(o+'/project.godot', 'w').write(p.replace('[application]\n', '[application]\n\nrun/main_scene=""\n', 1))
P
echo "kit en $O ($(du -sh "$O" | cut -f1)). Sigue con: cd $O && kit/nuevo.sh mi_nivel costa \"Mi escenario\" && niveles/rehacer.sh mi_nivel"
