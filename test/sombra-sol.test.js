// Un solo sol con tres mapas de sombra (js/sombra-sol.js): el cambio en los shaders de Three.js sigue encajando.
const { test } = require('node:test');
const assert = require('node:assert');

test('el sol se calcula una vez y cada píxel lee un mapa de sombra', async () => {
  const THREE = await import('three');
  const { SOL_UNICO } = await import('../js/sombra-sol.js');
  assert.ok(SOL_UNICO, 'Three.js ha cambiado el bucle de luces direccionales: revisa js/sombra-sol.js');
  const c = THREE.ShaderChunk.lights_fragment_begin, f = THREE.ShaderChunk.shadowmap_pars_fragment;
  assert.match(c, /NUM_DIR_LIGHT_SHADOWS == 3[\s\S]*directionalLights\[ 0 \][\s\S]*sombraSol\(\)/);
  assert.match(c, /int i = 3; i < NUM_DIR_LIGHTS/, 'las otras luces direccionales (el rebote) siguen contando');
  assert.match(c, /int i = 0; i < NUM_DIR_LIGHTS/, 'sin las tres cascadas, el bucle de siempre');
  for (let i = 0; i < 3; i++) assert.ok(f.includes(`directionalShadowMap[ ${i} ]`));
  // Cada #if con su #endif: un descuido aquí deja en negro todos los materiales
  for (const s of [c, f]) assert.equal((s.match(/#if/g) || []).length, (s.match(/#endif/g) || []).length);
});

test('las cascadas llevan todo el sol en la primera luz', async () => {
  const THREE = await import('three');
  const { SistemaSombrasCascada } = await import('../js/fotorrealismo.js');
  const escena = new THREE.Scene(), sol = new THREE.DirectionalLight('#fff', 2);
  escena.add(sol);
  const s = new SistemaSombrasCascada(escena, sol, { calidad: 'media' });
  s.configurar({ activo: true, sombras: true, perfil: 'equilibrado', calidad: 'media' });
  s.aplicarLuz(null, 3);
  assert.deepEqual(s.luces.map(l => l.intensity), [3, 0, 0]);
  assert.deepEqual(s.luces.map(l => l.castShadow), [true, true, true]);
  assert.ok(s.luces[1].visible && s.luces[2].visible, 'aunque valgan 0, sus mapas hacen falta');
});

test('las luces que no llegan a un píxel no se calculan, y las direccionales siempre', async () => {
  const THREE = await import('three');
  await import('../js/sombra-sol.js');
  const c = THREE.ShaderChunk.lights_fragment_begin;
  assert.equal(c.split('if ( directLight.visible ) RE_Direct(').length - 1, 2, 'puntuales y focos');
  assert.ok(c.lastIndexOf('if ( directLight.visible ) RE_Direct(') < c.indexOf('NUM_DIR_LIGHTS > 0 ) && defined'), 'el sol no lleva condición');
});

test('sombraLod cambia todas las lecturas de sombra y nada más', async () => {
  const THREE = await import('three'), { conLod } = await import('../js/sombra-sol.js');
  const antes = THREE.ShaderChunk.shadowmap_pars_fragment, d = conLod(antes);
  assert.equal(d.split('textureLod( shadowMap').length - 1, 5); assert.ok(!/[^a-zA-Z]texture\( shadowMap, vec3\( shadowCoord\.xy/.test(d));
  assert.equal(d.replace(/textureLod\((.*), 0\.0 \)/g, 'texture($1 )'), antes);
});

test('ajustes de la gráfica: sin ninguno, el suelo lleva todo; cada uno quita lo suyo', async () => {
  const { ponerAjustes, definicionesSuelo } = await import('../js/ajustes-grafica.js'), de = (a, baja) => { ponerAjustes(a); return Object.keys(definicionesSuelo(baja)).join(); };
  assert.equal(de({ sinMatas: true }), 'DETALLE_ROCA,RELIEVE_SUELO'); assert.equal(de({ sinRelieve: true }), 'DETALLE_ROCA,MATAS_SUELO');
  assert.equal(de({ sinDetalle: true }), ''); assert.equal(de({ sueloBasico: true, sueloSinSombra: true }), 'TERRENO_BAJA,SUELO_SIN_SOMBRA');
  assert.equal(de(null, true), 'TERRENO_BAJA'); assert.equal(de(null, false), 'DETALLE_ROCA,RELIEVE_SUELO,MATAS_SUELO');
});

test('una gráfica conocida se ajusta sola por su nombre, y las demás no', async () => {
  const { ponerAjustes, ajustarPorGrafica } = await import('../js/ajustes-grafica.js'), de = n => { ponerAjustes(null); return Object.entries(ajustarPorGrafica(n)).filter(q => q[1]).map(q => q[0]).join(); };
  assert.equal(de('ARM, Mali-G925-Immortalis MC12, OpenGL ES 3.2'), 'sinMatas');
  for (const n of ['Qualcomm, Adreno (TM) 830, OpenGL ES 3.2', 'ARM, Mali-G710 MC10, OpenGL ES 3.2', '', undefined]) assert.equal(de(n), '');
  ponerAjustes(null);
});
