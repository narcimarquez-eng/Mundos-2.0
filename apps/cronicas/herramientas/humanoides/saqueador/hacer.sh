#!/bin/bash
# Rehace modelos/orco_saqueador.glb: pesos, huesos de las telas y del escudo y animaciones por IK (animar.py), y montaje (montar.mjs).
# Uso: hacer.sh carpeta_de_trabajo   (la carpeta, fuera del repositorio, con
#   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
#   y en Python: pip install numpy scipy)
# Parte del saqueador que da herramientas/heroes, guardado en el historial de git.
set -e
AQUI=$(cd "$(dirname "$0")" && pwd); cd "$1"; cp "$AQUI"/*.py "$AQUI"/*.mjs .
git -C "$AQUI" cat-file blob f2ec5ca8cdbde118bc579397f7a816cd4429c404 > original.glb
node leer.mjs original.glb original.json; python3 animar.py
node montar.mjs original.glb nuevo.json "$AQUI/../../../modelos/orco_saqueador.glb"
node leer.mjs "$AQUI/../../../modelos/orco_saqueador.glb" final.json; python3 medir.py original.json final.json
