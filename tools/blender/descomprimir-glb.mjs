// Quita la compresión meshopt de un .glb para que Blender pueda abrirlo.
// Uso: node descomprimir-glb.mjs entrada.glb salida.glb   (necesita @gltf-transform/core, @gltf-transform/extensions y meshoptimizer)
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const d=await io.read(process.argv[2]);d.getRoot().listExtensionsUsed().filter(e=>/meshopt|quant/i.test(e.extensionName)).forEach(e=>e.dispose());await io.write(process.argv[3],d);
