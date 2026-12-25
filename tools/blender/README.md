# Esculturas con Blender

Rocas, formaciones de acantilado y monumentos se esculpen con Blender (módulo `bpy`, sin ventana) y se guardan como
datos en `js/esculturas/`. El motor no necesita Blender: solo hace falta para volver a generarlos.

| Script | Genera | Contiene |
|---|---|---|
| `rocas.py` | `js/esculturas/rocas-datos.js` | 6 formas de roca × 3 variantes, 4 formaciones, el bloque saliente, 2 lienzos de pared y 2 cascotes |
| `monumentos.py` | `js/esculturas/monumentos-datos.js` | guardián, pedestal, 3 menhires, altar, obelisco y sus runas |
| `ruinas.py` | `js/esculturas/ruinas-datos.js` | sillares, dovela, cornisa, tambores, basa y capitel de las ruinas y los portones |
| `carpinteria.py` | `js/esculturas/carpinteria-datos.js` | cofre (caja, tapa y sus herrajes), tablones, bisagra, aldaba y clavo de los portones |

```bash
python -m venv /tmp/blender && /tmp/blender/bin/pip install bpy     # probado con 5.3.1 y Python 3.13
/tmp/blender/bin/python tools/blender/rocas.py
/tmp/blender/bin/python tools/blender/ruinas.py
/tmp/blender/bin/python tools/blender/carpinteria.py

# La estatua sale del Caballero Rúnico (CC0): primero hay que descomprimirlo
node tools/blender/descomprimir-glb.mjs apps/cronicas/modelos/caballero.glb /tmp/caballero.glb
/tmp/blender/bin/python tools/blender/monumentos.py /tmp/caballero.glb
```

Cada pieza se esculpe con decenas de miles de caras (planos de rotura, estratos, grietas, cantos rotos), se reduce y
conserva las normales y la oclusión de la detallada. `CAJAS` (`rocas.py`) fija el tamaño exacto de cada roca: de él
dependen cómo se colocan y cuánto se entierran en los mapas guardados, así que no lo cambies.
