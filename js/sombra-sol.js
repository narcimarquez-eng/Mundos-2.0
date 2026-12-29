// Un solo sol con tres mapas de sombra (js/fotorrealismo.js, SistemaSombrasCascada). Three.js trata cada luz con sombra
// por separado: sumar tres soles pequeños hace que una sombra cercana solo quite la parte del sol de su mapa, y nunca
// llegue a ser oscura. Aquí el sol se calcula una vez y cada píxel lee el mapa más fino en el que cae.
// Se aplica solo cuando hay exactamente tres luces direccionales con sombra, que son esas; van las primeras de la lista
// (Three.js pone delante las que dan sombra) y el color lo lleva la primera.
import * as THREE from 'three';

const FUNDE = 0.045; // parte del mapa, junto a su borde, en la que se pasa al siguiente

const lee = i => `getShadow( directionalShadowMap[ ${i} ], directionalLightShadows[ ${i} ].shadowMapSize, directionalLightShadows[ ${i} ].shadowIntensity, directionalLightShadows[ ${i} ].shadowBias, directionalLightShadows[ ${i} ].shadowRadius, vDirectionalShadowCoord[ ${i} ] )`;

const FUNCION = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
	// 1 dentro del mapa; baja a 0 al llegar a su borde
	float dentroCascada( vec4 c ) {
		vec2 b = 0.5 - abs( c.xy / c.w - 0.5 );
		return c.z / c.w > 1.0 ? 0.0 : clamp( min( b.x, b.y ) * ${(1 / FUNDE).toFixed(2)}, 0.0, 1.0 );
	}
	float sombraSol() {
		float d0 = dentroCascada( vDirectionalShadowCoord[ 0 ] ), s = 1.0;
		if ( d0 < 1.0 ) {
			float d1 = dentroCascada( vDirectionalShadowCoord[ 1 ] );
			if ( d1 < 1.0 ) {
				float d2 = dentroCascada( vDirectionalShadowCoord[ 2 ] );
				if ( d2 > 0.0 ) s = mix( 1.0, ${lee(2)}, d2 );
			}
			if ( d1 > 0.0 ) s = mix( s, ${lee(1)}, d1 );
		}
		if ( d0 > 0.0 ) s = mix( s, ${lee(0)}, d0 );
		return s;
	}
#endif
`;

// Las luces con alcance (hogueras, faroles, focos): donde no llegan, Three.js calcula igual todo el brillo del material
// para multiplicarlo por cero. Con cuatro o cinco luces casi siempre lejos, eso era una parte de cada píxel.
const SUMA = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
export const saltarLejanas = glsl => {
  const fin = glsl.search(/#if \( NUM_(SUN|DIR)_LIGHTS > 0 \) && defined\( RE_Direct \)/);
  return fin < 0 ? glsl : glsl.slice(0, fin).replaceAll(SUMA, 'if ( directLight.visible ) ' + SUMA) + glsl.slice(fin);
};

const C = THREE.ShaderChunk, BUCLE = 'for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {';
if (!C.lights_fragment_begin.includes('sombraSol')) {
  C.lights_fragment_begin = saltarLejanas(C.lights_fragment_begin);
  const partes = C.lights_fragment_begin.split(/(?=#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_DIR_LIGHTS; i \+\+ \) \{)/);
  const fin = partes[1] ? partes[1].indexOf('#pragma unroll_loop_end') + '#pragma unroll_loop_end'.length : -1;
  if (fin > 30) {
    const bucle = partes[1].slice(0, fin);
    C.lights_fragment_begin = partes[0] + `#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
		directionalLight = directionalLights[ 0 ];
		getDirectionalLightInfo( directionalLight, directLight );
		#ifndef SUELO_SIN_SOMBRA
		directLight.color *= receiveShadow ? sombraSol() : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	` + bucle.replace(BUCLE, 'for ( int i = 3; i < NUM_DIR_LIGHTS; i ++ ) {') + `
	#else
	` + bucle + `
	#endif` + partes[1].slice(fin);
    C.shadowmap_pars_fragment += FUNCION;
  }
}
// Un mapa de sombra tiene un solo nivel: con el nivel escrito se lee lo mismo sin pedir derivadas dentro de un «if», que
// alguna gráfica de móvil no lleva bien (js/ajustes-grafica.js, sombraLod). Hay que llamarla antes de compilar nada
export const conLod = glsl => glsl.replace(/texture\( (shadowMap), (vec3\( shadowCoord\.xy \+ vogelDiskSample\( \d, 5, phi \) \* radius, shadowCoord\.z \)) \)/g, 'textureLod( $1, $2, 0.0 )');
export function leerSombrasConLod() { C.shadowmap_pars_fragment = conLod(C.shadowmap_pars_fragment); }
// Sin el cambio (otra versión de Three.js con otro bucle), el sol se reparte entre las tres luces como antes
export const SOL_UNICO = C.lights_fragment_begin.includes('sombraSol');
