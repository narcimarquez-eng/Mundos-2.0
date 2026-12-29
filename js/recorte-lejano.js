// Recorte lejano: deja de dibujar (y de proyectar sombra) lo que por distancia ocupa unos pocos píxeles.
// Lo usa Escena3D cuando se crea con `recorteLejano: true` (js/runtime.js lo activa para las apps; el editor y el
// visor no, porque allí la cámara se aleja para ver el mapa entero).
//
//  · Piezas quietas de los elementos: cada malla suelta se oculta cuando su tamaño dividido por la distancia baja
//    de ANGULO_MINIMO[perfil]. Las instanciadas (bosques, hierba…) llevan su propio nivel de detalle.
//  · Personajes y objetos móviles: cualquier grupo de la escena con `userData.recorte = { radio, distancia }` se
//    trata como una sola cosa: se oculta entero más allá de `distancia` metros o si queda fuera de la imagen.
//    `distancia` puede ser un número o un objeto por perfil ({ movil, equilibrado, cinematografico }).
//    Su sombra se quita antes, a `sombra` metros (por defecto SOMBRA_MOVIL, más en los enormes): no se distingue y cada
//    personaje se dibuja otra vez por cada mapa de sombra.
//    Imprescindible en mallas con esqueleto y frustumCulled = false, que si no se dibujan hasta a la espalda.
//
// Se oculta con `layers` y no con `visible`, que ya usan las animaciones, el juego y las sombras de contacto.
import * as THREE from 'three';

export const ANGULO_MINIMO = Object.freeze({ movil: 0.013, equilibrado: 0.008, cinematografico: 0.006 });
const HOLGURA = 1.15;        // para que algo en el límite no parpadee
const SOMBRA_MOVIL = 60;     // metros
const MARGEN_SOMBRA = 14;    // metros alrededor: un personaje fuera de cuadro puede dar sombra dentro
const CADA_REPASO = 2;       // segundos entre búsquedas de mallas nuevas (hay constructores asíncronos)
const CADA_PIEZAS = 0.15;    // segundos entre comprobaciones de piezas quietas

const _frustum = new THREE.Frustum(), _m = new THREE.Matrix4(), _esfera = new THREE.Sphere(), _ojo = new THREE.Vector3();

function mostrar(malla, ver) {
  const u = malla.userData;
  if (ver) { if (u._capasRecorte !== undefined) { malla.layers.mask = u._capasRecorte; delete u._capasRecorte; } }
  else if (u._capasRecorte === undefined) { u._capasRecorte = malla.layers.mask; malla.layers.mask = 0; }
}

function sombra(malla, dar) {
  const u = malla.userData;
  if (dar) { if (u._sombraRecorte) { malla.castShadow = true; delete u._sombraRecorte; } }
  else if (malla.castShadow) { u._sombraRecorte = true; malla.castShadow = false; }
}

export class RecorteLejano {
  constructor(scene, raizElementos) {
    this.scene = scene;
    this.raiz = raizElementos;
    this.piezas = [];
    this.moviles = [];
    this.sucio = true;
    this._tRepaso = 0; this._tPiezas = 0;
    this._ojoPrev = new THREE.Vector3(Infinity, 0, 0);
  }

  invalidar() { this.sucio = true; }

  _repasar() {
    this.sucio = false; this._tRepaso = 0;
    this.piezas = []; this.moviles = [];
    const recorrer = (o, enElementos) => {
      if (o.userData.recorte) {
        const mallas = []; o.traverse(x => { if (x.isMesh || x.isSprite || x.isPoints) mallas.push(x); });
        this.moviles.push({ raiz: o, mallas, oculto: null, sinSombra: null });
        return;
      }
      if (o === this.raiz) enElementos = true;
      if (enElementos && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && !o.userData.sinRecorte && o.geometry && o.geometry.attributes.position) this.piezas.push(o);
      for (const h of o.children) recorrer(h, enElementos);
    };
    recorrer(this.scene, false);
  }

  // Se llama justo antes de dibujar, con el reloj real (segundos) y el perfil de rendimiento activo
  actualizar(camara, perfil, reloj) {
    const dt = this._reloj === undefined ? 1 : Math.max(0, reloj - this._reloj); this._reloj = reloj;
    this._tRepaso += dt; this._tPiezas += dt;
    if (this.sucio || this._tRepaso > CADA_REPASO) { this._repasar(); this._tPiezas = Infinity; }
    camara.updateMatrixWorld();
    _ojo.setFromMatrixPosition(camara.matrixWorld);

    if (this._tPiezas > CADA_PIEZAS || _ojo.distanceToSquared(this._ojoPrev) > 9) {
      this._tPiezas = 0; this._ojoPrev.copy(_ojo);
      const min = ANGULO_MINIMO[perfil] || ANGULO_MINIMO.equilibrado;
      for (const p of this.piezas) {
        const g = p.geometry;
        if (g.boundingSphere === null) g.computeBoundingSphere();
        _esfera.copy(g.boundingSphere).applyMatrix4(p.matrixWorld);
        const oculta = p.userData._capasRecorte !== undefined;
        const limite = 2 * _esfera.radius / min; // distancia a la que deja de verse
        const d = _esfera.center.distanceTo(_ojo) - _esfera.radius;
        mostrar(p, !(d > (oculta ? limite / HOLGURA : limite)));
      }
    }

    if (this.moviles.length) {
      _m.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse);
      _frustum.setFromProjectionMatrix(_m, camara.coordinateSystem, camara.reversedDepth);
      for (const m of this.moviles) {
        const r = m.raiz.userData.recorte;
        if (!r) { for (const x of m.mallas) { mostrar(x, true); sombra(x, true); } this.sucio = true; continue; }
        const dist = typeof r.distancia === 'object' ? (r.distancia[perfil] || r.distancia.equilibrado) : (r.distancia || Infinity);
        m.raiz.getWorldPosition(_esfera.center);
        _esfera.center.y += r.alto || r.radio;
        const d = _esfera.center.distanceTo(_ojo);
        _esfera.radius = r.radio + MARGEN_SOMBRA;
        const oculto = d > (m.oculto ? dist / HOLGURA : dist) || !_frustum.intersectsSphere(_esfera);
        if (oculto !== m.oculto) { m.oculto = oculto; for (const x of m.mallas) mostrar(x, !oculto); }
        const lejos = r.sombra || Math.max(SOMBRA_MOVIL, r.radio * 20), sinSombra = d > (m.sinSombra ? lejos / HOLGURA : lejos);
        if (sinSombra !== m.sinSombra) { m.sinSombra = sinSombra; for (const x of m.mallas) sombra(x, !sinSombra); }
      }
    }
  }

  // Vuelve a mostrarlo todo
  restaurar() {
    for (const p of this.piezas) mostrar(p, true);
    for (const m of this.moviles) for (const x of m.mallas) { mostrar(x, true); sombra(x, true); }
    this.piezas = []; this.moviles = []; this.sucio = true;
  }
}
