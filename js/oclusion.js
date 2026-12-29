// Oclusión ambiental: oscurece rincones, juntas y el pie de lo que toca el suelo. Sustituye al SSAOPass de Three.js,
// que dibujaba otra vez toda la escena para saber las normales (casi doblaba los triángulos del fotograma) y medía las
// distancias en partes del alcance de la cámara: con 30 km de alcance, solo contaban separaciones de más de 105 m.
//
// Aquí se lee la profundidad que la escena acaba de dejar en su búfer y de ella salen la posición y la normal de cada
// píxel: no se dibuja nada otra vez, y el coste no depende de lo que haya en el mapa. Las distancias van en metros.
//
// La usa js/postprocesado.js. `fuenteProfundidad()` puede dar otra textura cuando la escena no se ha dibujado en el
// búfer de EffectComposer sino en otro (el agua realista: js/lago-wateryjs.js).
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const OCLUSION = Object.freeze({
  radio: 0.9,         // metros alrededor de cada punto en los que se busca lo que lo tapa…
  radioPorMetro: 0.02, // …y cuánto crece con la distancia, para que a lo lejos siga ocupando algún píxel
  fuerza: 1.25,
  minimo: 0.34,       // lo más oscuro que puede quedar un rincón (1 = nada)
  desde: 70, hasta: 190, // metros entre los que se apaga
  muestras: 10
});

const VERTICE = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4( position.xy, 1.0, 1.0 ); }`;

const FRAGMENTO = /* glsl */`
  precision highp float;
  uniform highp sampler2D tProfundidad;
  uniform vec2 uPixel;       // tamaño de un píxel de esta pasada
  uniform vec4 uRayo;        // de uv a la dirección del rayo en z = -1: xy escala, zw origen
  uniform float uCerca, uLejos, uRadio, uRadioMetro, uFuerza, uMinimo, uDesde, uHasta;
  varying vec2 vUv;

  // metros por delante de la cámara
  float fondo( vec2 uv ) {
    float d = texture2D( tProfundidad, uv ).x;
    return uCerca * uLejos / ( uLejos - d * ( uLejos - uCerca ) );
  }
  vec3 punto( vec2 uv, float z ) { return vec3( ( uv * uRayo.xy + uRayo.zw ) * z, -z ); }
  vec3 leer( vec2 uv ) { return punto( uv, fondo( uv ) ); }

  void main() {
    float z = fondo( vUv );
    if ( z >= uHasta ) { gl_FragColor = vec4( 1.0, z, 0.0, 1.0 ); return; }
    vec3 p = punto( vUv, z );
    // normal: de cada pareja de vecinos, el que está más cerca en profundidad (así no se dobla en las siluetas)
    vec3 a = leer( vUv + vec2( uPixel.x, 0.0 ) ) - p, b = p - leer( vUv - vec2( uPixel.x, 0.0 ) );
    vec3 c = leer( vUv + vec2( 0.0, uPixel.y ) ) - p, d = p - leer( vUv - vec2( 0.0, uPixel.y ) );
    vec3 dx = abs( a.z ) < abs( b.z ) ? a : b, dy = abs( c.z ) < abs( d.z ) ? c : d;
    vec3 n = normalize( cross( dx, dy ) );

    float radio = uRadio + uRadioMetro * z;
    vec2 enPantalla = radio / ( z * uRayo.xy );                    // el radio, en uv
    enPantalla *= min( 1.0, 0.16 / max( enPantalla.x, enPantalla.y ) ); // de muy cerca, un trozo de pantalla razonable
    // giro distinto en cada píxel de un cuadro de 4 × 4, que la pasada de suavizado junta después
    vec2 q = mod( gl_FragCoord.xy, 4.0 );
    float azar = fract( ( q.x + q.y * 4.0 ) * 0.618034 + floor( q.y * 0.5 ) * 0.25 );
    float tapado = 0.0, r2 = radio * radio, margen = 0.012 + 0.0016 * z;
    for ( int i = 0; i < MUESTRAS; i ++ ) {
      float t = ( float( i ) + 0.35 + 0.6 * azar ) / float( MUESTRAS );
      float ang = ( float( i ) * 2.399963 + azar * 6.283185 );
      vec2 uv = vUv + vec2( cos( ang ), sin( ang ) ) * enPantalla * t;
      if ( uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 ) continue;
      vec3 v = leer( uv ) - p;
      float vv = dot( v, v ), cerca = max( 0.0, 1.0 - vv / r2 );
      tapado += cerca * cerca * max( 0.0, dot( v, n ) - margen ) / sqrt( vv + 0.0025 );
    }
    float luz = max( uMinimo, 1.0 - uFuerza * 2.6 * tapado / float( MUESTRAS ) );
    gl_FragColor = vec4( mix( luz, 1.0, smoothstep( uDesde, uHasta, z ) ), z, 0.0, 1.0 );
  }`;

// Media de 4 × 4 vecinos que estén a la misma distancia: quita el grano sin manchar lo de detrás
const SUAVIZADO = /* glsl */`
  precision highp float;
  uniform highp sampler2D tOclusion;
  uniform vec2 uPixel;
  varying vec2 vUv;
  void main() {
    float z = texture2D( tOclusion, vUv ).y, suma = 0.0, peso = 0.0, tolera = 0.12 + 0.03 * z;
    for ( int i = -2; i < 2; i ++ ) for ( int j = -2; j < 2; j ++ ) {
      vec2 m = texture2D( tOclusion, vUv + vec2( float( i ), float( j ) ) * uPixel ).xy; // al centro de cada píxel
      float w = max( 0.001, 1.0 - abs( m.y - z ) / tolera );
      suma += m.x * w; peso += w;
    }
    gl_FragColor = vec4( vec3( suma / peso ), 1.0 );
  }`;

const COPIA = /* glsl */`
  uniform sampler2D tOclusion;
  varying vec2 vUv;
  void main() { gl_FragColor = vec4( texture2D( tOclusion, vUv ).rgb, 1.0 ); }`;

export class OclusionPass extends Pass {
  constructor(camara, ancho, alto, opciones) {
    super();
    this.needsSwap = false;
    this.camera = camara;
    this.fuenteProfundidad = null;
    this.soloOclusion = false; // para verla sola
    const o = this.o = Object.assign({}, OCLUSION, opciones);
    const lienzo = filtro => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: filtro, magFilter: filtro });
    this.rtOclusion = lienzo(THREE.NearestFilter); this.rtOclusion.texture.name = 'Oclusion';
    this.rtSuave = lienzo(THREE.LinearFilter); this.rtSuave.texture.name = 'Oclusion.suave';
    const base = { vertexShader: VERTICE, depthTest: false, depthWrite: false };
    this.uPixel = new THREE.Vector2();
    this.matOclusion = new THREE.ShaderMaterial(Object.assign({
      defines: { MUESTRAS: o.muestras }, fragmentShader: FRAGMENTO, blending: THREE.NoBlending,
      uniforms: {
        tProfundidad: { value: null }, uPixel: { value: this.uPixel }, uRayo: { value: new THREE.Vector4() },
        uCerca: { value: 0.1 }, uLejos: { value: 1000 }, uRadio: { value: o.radio }, uRadioMetro: { value: o.radioPorMetro },
        uFuerza: { value: o.fuerza }, uMinimo: { value: o.minimo }, uDesde: { value: o.desde }, uHasta: { value: o.hasta }
      }
    }, base));
    this.matSuave = new THREE.ShaderMaterial(Object.assign({
      fragmentShader: SUAVIZADO, blending: THREE.NoBlending,
      uniforms: { tOclusion: { value: this.rtOclusion.texture }, uPixel: { value: this.uPixel } }
    }, base));
    this.matCopia = new THREE.ShaderMaterial(Object.assign({
      fragmentShader: COPIA, transparent: true, uniforms: { tOclusion: { value: this.rtSuave.texture } },
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor
    }, base));
    this.cuadro = new FullScreenQuad(null);
    this.setSize(ancho, alto);
  }

  setSize(ancho, alto) {
    const w = Math.max(2, Math.floor(ancho)), h = Math.max(2, Math.floor(alto));
    this.rtOclusion.setSize(w, h); this.rtSuave.setSize(w, h);
    this.uPixel.set(1 / w, 1 / h);
  }

  _pasar(renderer, material, destino) {
    renderer.setRenderTarget(destino);
    this.cuadro.material = material;
    this.cuadro.render(renderer);
  }

  render(renderer, writeBuffer, readBuffer) {
    const prof = (this.fuenteProfundidad && this.fuenteProfundidad()) || readBuffer.depthTexture;
    const cam = this.camera;
    if (!prof || !cam || !cam.isPerspectiveCamera) return;
    const u = this.matOclusion.uniforms, e = cam.projectionMatrixInverse.elements;
    u.tProfundidad.value = prof;
    u.uCerca.value = cam.near; u.uLejos.value = cam.far;
    u.uRayo.value.set(2 * e[0], 2 * e[5], e[12] - e[0], e[13] - e[5]);
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    this._pasar(renderer, this.matOclusion, this.rtOclusion);
    this._pasar(renderer, this.matSuave, this.rtSuave);
    this.matCopia.blending = this.soloOclusion ? THREE.NoBlending : THREE.CustomBlending;
    this._pasar(renderer, this.matCopia, this.renderToScreen ? null : readBuffer);
    renderer.autoClear = auto;
  }

  dispose() {
    for (const x of [this.rtOclusion, this.rtSuave, this.matOclusion, this.matSuave, this.matCopia, this.cuadro]) x.dispose();
  }
}
