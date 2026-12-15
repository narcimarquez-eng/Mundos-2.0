#!/usr/bin/env bash
# Reconstruye apps/cronicas/modelos/caballero.glb con las herramientas de Salón 3D (salon-3d-mejoras).
# Requisitos: Salón 3D en marcha en http://127.0.0.1:5173 (npx vite --port 5173 --host 127.0.0.1) y, en esta
# carpeta, un enlace node_modules → <salon-3d-mejoras>/node_modules (gltf-transform, meshoptimizer, playwright).
# Uso: SALON=/ruta/a/salon-3d-mejoras ./construir.sh
set -euo pipefail
cd "$(dirname "$0")"
: "${SALON:?Define SALON con la ruta de salon-3d-mejoras}"
[ -e node_modules ] || ln -s "$SALON/node_modules" node_modules
mkdir -p build
ROBOT="$SALON/robot_alado/robot_alado_animaciones_armadura.glb"
CLIPS=Idle,Walk,Attack,Hit,Death,ElementalShot,run,jump,dodge,normal_slash,normal_heavy,arcane_tempest,victory
node salon.js planes/1-cuerpo.json      # 1. cuerpo MakeHuman (MPFB2), sin esqueleto
node salon.js planes/2-armadura.json    # 2. armadura de placas en Python (bpy, Pyodide), piezas sin fusionar
node unir.mjs build/caballero_estatico.glb build/cuerpo.glb build/armadura.glb        # 3. cuerpo + armadura
node salon.js planes/3-rig.json         # 4. auto-rig humanoide de Salón (19 huesos, clips base)
node fusionar.mjs build/caballero_todo.glb build/caballero_animado.glb "$ROBOT"     # 5. clips de combate del robot
node juntar.mjs ../../modelos/caballero.glb build/caballero_todo.glb "$CLIPS"         # 6. clips del juego + unión por material
