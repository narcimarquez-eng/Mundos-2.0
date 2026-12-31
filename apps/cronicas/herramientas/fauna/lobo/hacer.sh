#!/bin/bash
# Rehace modelos/lobo.glb: esqueleto y pesos en Blender (rig.py), animaciones por IK (animar.py) y montaje (montar.mjs).
# Uso: hacer.sh carpeta_de_trabajo   (la carpeta, fuera del repositorio, con
#   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
#   y en Python: pip install bpy scipy pillow)
# Parte del lobo anterior, que sigue en assets/models/criaturas/lobo.glb.
set -e
AQUI=$(cd "$(dirname "$0")" && pwd); cd "$1"; cp "$AQUI"/*.py "$AQUI"/*.mjs .
cp "$AQUI/../../../../../assets/models/criaturas/lobo.glb" original.glb
node leer.mjs original.glb lobo.json; node textura.mjs; python3 piezas.py; python3 rig.py; python3 animar.py
node montar.mjs original.glb lobo_nuevo.json "$AQUI/../../../modelos/lobo.glb"
node leer.mjs "$AQUI/../../../modelos/lobo.glb" nuevo.json; python3 medir.py lobo.json nuevo.json
