# Guerrero León — composición y compresión del modelo

`apps/cronicas/modelos/guerrero_leon.glb` es el cuarto personaje jugable (menú **Personaje**). Sale de
`guerrero_leon_real_animado.glb`, un humanoide de Salón 3D con armadura negra y dorada y texturas PBR, y del modelo
original del Soldado (`soldado2_real_animado.glb`), del que toma la espada. Ninguno de los dos originales se guarda
en el repositorio.

El guerrero no trae arma. `componer.mjs` le pone la espada del soldado (pieza `SO_Espada`, pesada entera al hueso
`RightHand`). La pasa del espacio de unión del soldado al del guerrero con las matrices inversas de unión de los
dos huesos `RightHand` (`v' = IBM_guerrero⁻¹ · IBM_soldado · v`). Los dos esqueletos son el mismo auto-rig de Salón
(19 huesos, mismos nombres y ejes), así que la espada queda en el puño y sigue todos los golpes.

| Paso | Original | Juego |
|---|---|---|
| Clips | 61 (Salón + 50 `armadura_*`) | Los 13 que usa el jugador, con los nombres del caballero (`armadura_normal_slash` pasa a `normal_slash`…) |
| Mallas | 17 piezas, 17 pieles y 18 materiales | 3 primitivas con 1 piel: cuerpo, cabeza y espada (**3 draw calls**) |
| Geometría | 120 000 triángulos | 65 000 (meshopt `simplify`, error 0,08 %) |
| Texturas | 6 JPEG de 2048² (color, metal/rugosidad y normales del cuerpo y de la cabeza) | 6 WebP de 1024², más los 2 de la espada a 512² |
| Datos | float32 | Cuantizados (`KHR_mesh_quantization`) y comprimidos con `EXT_meshopt_compression` |

Pasa de 14,2 MB a 2,4 MB. En la Sobrecarga brilla con un aura dorada (`aura: '#ffb02e'` en `js/modelos.js`).

## Reconstruir

```bash
cd apps/cronicas/herramientas/guerrero
ln -s /ruta/a/salon-3d-mejoras/node_modules node_modules   # gltf-transform, meshoptimizer y sharp
node componer.mjs ../../modelos/guerrero_leon.glb /ruta/a/guerrero_leon_real_animado.glb /ruta/a/soldado2_real_animado.glb
```
