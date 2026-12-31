#!/bin/bash
# Rehace modelos/orco_brujo.glb: pesos, huesos de la túnica, las mangas, el libro y el bastón y animaciones por IK (animar.py), y montaje (montar.mjs).
# Uso: hacer.sh carpeta_de_trabajo   (fuera del repositorio, con
#   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
#   y en Python: pip install numpy scipy)
# Parte del chamán que da herramientas/heroes, guardado en el historial de git.
set -e
AQUI=$(cd "$(dirname "$0")" && pwd); cd "$1"; cp "$AQUI"/*.py "$AQUI"/*.mjs .
git -C "$AQUI" cat-file blob ae6daee2421502c66815eaae832e3e5fd912d582 > original.glb
node leer.mjs original.glb original.json; python3 animar.py
node montar.mjs original.glb nuevo.json "$AQUI/../../../modelos/orco_brujo.glb"
node leer.mjs "$AQUI/../../../modelos/orco_brujo.glb" final.json; python3 medir.py original.json final.json
