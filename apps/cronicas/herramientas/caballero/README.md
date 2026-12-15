# Caballero Rúnico — pipeline con Salón 3D

`apps/cronicas/modelos/caballero.glb`, el modelo del jugador, se genera entero con las herramientas de
**Salón 3D** (`salon-3d-mejoras`). No usa modelos de terceros y todos los recursos son CC0.

| Paso | Herramienta de Salón | Archivo |
|---|---|---|
| 1. Cuerpo humano | `salon3d.createHuman` (MakeHuman / MPFB2, CC0), sin esqueleto | `planes/1-cuerpo.json` |
| 2. Armadura de placas | `salon3d.runScript` con **Python bpy** en Pyodide (CPython real) | `armadura.py` |
| 3. Unión | gltf-transform: cuerpo como cota de malla bajo las placas | `unir.mjs` |
| 4. Esqueleto y clips base | `salon3d.animate('humanoid', { skinMethod: 'voxel_heat' })` | `planes/3-rig.json` |
| 5. Clips de combate | se copian del robot alado de Salón (mismo esqueleto de 19 huesos) | `fusionar.mjs` |
| 6. Optimización | clips del juego, unión por material (8 draw calls), cuerpo simplificado | `juntar.mjs` |

La armadura (unas 68 piezas) se ajusta a las medidas del cuerpo MPFB de 1,95 m en pose A:

- yelmo con visera en T, banda dorada y cresta;
- gola, peto con quilla y runa emisiva;
- escarcelas y faldón;
- hombreras de tres lamas;
- brazales, codales y guanteletes;
- quijotes, rodilleras, grebas y escarpes;
- espada larga con runa y escudo de cometa.

Nombres que importan al auto-rig:

- `Espada*` y `Escudo*` coinciden con su expresión de *props*, así que quedan rígidos con la mano más cercana.
- Ninguna pieza se llama «Brazo», porque esas piezas solo siguen la cadena del brazo.

## Reconstruir

```bash
# 1) Salón 3D en marcha
cd /ruta/a/salon-3d-mejoras && npx vite --port 5173 --host 127.0.0.1
# 2) Pipeline completo (deja el resultado en apps/cronicas/modelos/caballero.glb)
SALON=/ruta/a/salon-3d-mejoras apps/cronicas/herramientas/caballero/construir.sh
```

El script deja en `build/` los pasos intermedios y renders de comprobación (`armadura_*.png`, `rig_*.png`).

## Detalles técnicos

- **gltf-transform con `VertexLayout.SEPARATE`.** El auto-rig de Salón lee `attributes.position.array`, y un `.glb`
  con vértices intercalados (el formato por defecto de gltf-transform) deja el cuerpo deformado en picos.
- **Retargeting directo.** Los dos esqueletos salen del mismo auto-rig y tienen la rotación de reposo nula, así que:
  - las rotaciones locales se copian tal cual;
  - la traslación de `Hips` se reescala a la altura del caballero (×1,09) respecto a su reposo.
- **Centrado del modelo.** El auto-rig centra el modelo contando la espada, por eso la cadera queda a −0,48 m en Z.
  El juego lo compensa con `centrarCadera` en `js/modelos.js`.
- **Clips que usa el juego** (`CLIPS_CABALLERO` en `js/jugador.js`):

  | Acción | Clip |
  |---|---|
  | Reposo | `Idle` |
  | Paso | `Walk` |
  | Carrera | `run` |
  | Combo de 3 golpes | `normal_slash`, `normal_heavy` y la estocada `Attack` |
  | Lanza | `ElementalShot` |
  | Esquiva | `dodge` |
  | Salto | `jump` |
  | Recibir golpe | `Hit` |
  | Sobrecarga | `arcane_tempest` |
  | Muerte | `Death` |
  | Victoria | `victory` |

  Cada golpe se reproduce desde su instante de impacto (medido sobre el clip) menos un adelanto, para que la espada
  coincida con la ventana de daño.
