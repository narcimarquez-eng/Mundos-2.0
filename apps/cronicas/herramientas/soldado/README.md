# Soldado de la Guardia — compresión del modelo

`apps/cronicas/modelos/soldado.glb` es el segundo personaje jugable (menú **Personaje**). Sale de
`soldado2_real_animado.glb`, un humanoide de Salón 3D con textura PBR y el mismo esqueleto de 19 huesos que el
caballero, más 5 huesos de tela para el faldón. El original no se guarda en el repositorio.

`comprimir.mjs` lo deja en 1,2 MB (el original pesa 5,8 MB) con estos pasos:

| Paso | Original | Juego |
|---|---|---|
| Clips | 61 (Salón + 50 `armadura_*`) | Los 13 que usa el jugador, renombrados como los del caballero: `armadura_normal_slash` pasa a ser `normal_slash`, y así el resto |
| Mallas | 22 piezas, 22 pieles y 22 materiales iguales | 1 malla, 1 piel y 1 material: **1 draw call** |
| Geometría | 63 000 triángulos | 35 000 (meshopt `simplify`, error 0,08 %) |
| Texturas | 2 JPEG de 2048² (1,6 MB) | 2 WebP de 1024² (400 KB) |
| Datos | float32 | Cuantizados (`KHR_mesh_quantization`) y comprimidos con `EXT_meshopt_compression` |

El mismo script comprime `modelos/elfo_mago.glb` (Mago Elfo), que sale de `elfo_mago_mezcla_animado_1.glb`. Tiene
la misma estructura: 24 piezas, túnica con 5 huesos de tela y bastón. Pasa de 6,7 MB a 1,35 MB y de 75 000 a
41 000 triángulos.

El juego carga los dos con el `MeshoptDecoder` de Three, configurado en `js/modelos.js`. Los clips llevan los nombres del
caballero, así que `jugador.js` usa las mismas tablas de golpes, esquiva y salto para los dos personajes. Los
tiempos de impacto coinciden porque los clips de combate vienen del mismo robot alado de Salón.

## Reconstruir

```bash
cd apps/cronicas/herramientas/soldado
ln -s /ruta/a/salon-3d-mejoras/node_modules node_modules   # gltf-transform, meshoptimizer y sharp
node comprimir.mjs ../../modelos/soldado.glb /ruta/a/soldado2_real_animado.glb
node comprimir.mjs ../../modelos/elfo_mago.glb /ruta/a/elfo_mago_mezcla_animado_1.glb
```
