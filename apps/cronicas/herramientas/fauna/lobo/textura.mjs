// textura del lobo -> tex.png, para localizar las manchas claras
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';import sharp from 'sharp';
await MeshoptDecoder.ready;const d=await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}).read('original.glb');await sharp(d.getRoot().listTextures()[0].getImage()).png().toFile('tex.png')
