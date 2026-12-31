#!/bin/bash
# Rehace a Aldric (modelos/esqueleto_guerrero.glb): un solo mandoble en las manos, pesos, pies con punta y animaciones por IK (animar.py), y montaje (montar.mjs).
# Uso: hacer.sh carpeta_de_trabajo [ruta_de_rpg-cruce-de-caminos]   (la carpeta, fuera del repositorio, con
#   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
#   y en Python: pip install numpy scipy)
# Parte del esqueleto de salon-3d, guardado en el historial de git, y de modelos/armas/hueso-mandoble.glb.
set -e
[ -z "$2" ] || JUEGO=$(cd "$2" && pwd)/assets/modelos/entidades/aldric.glb
AQUI=$(cd "$(dirname "$0")" && pwd); cd "$1"; cp "$AQUI"/*.py "$AQUI"/*.mjs .; SAL="$AQUI/../../../modelos/esqueleto_guerrero.glb"; ARMA="$AQUI/../../../modelos/armas/hueso-mandoble.glb"
git -C "$AQUI" cat-file blob 8b1d8c09a07c27c5132487eff4ecbc8c3c9a6f48 > original.glb
node leer.mjs original.glb original.json; node leer.mjs "$ARMA" espada.json; python3 animar.py
node montar.mjs original.glb "$ARMA" nuevo.json "$SAL" web
[ -z "$JUEGO" ] || node montar.mjs original.glb "$ARMA" nuevo.json "$JUEGO" Idle Walk run Attack StunCombo WhirlwindSpin Hit Death Guardia Habla Vigila Saluda
node glb.mjs "$SAL" final.json; python3 medir.py final.json
