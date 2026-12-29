const test = require('node:test'), assert = require('node:assert');
const cargar = () => import('../js/escala-pagina.js');

test('una página que cabe en su pantalla no se toca', async () => {
  const { calcularEscala, escalaPagina } = await cargar();
  assert.equal(escalaPagina(), 1, 'sin navegador');
  assert.equal(calcularEscala({ ancho: 1920, alto: 1000 }), 1);
  assert.equal(calcularEscala({ ancho: 393, alto: 750, pantalla: { width: 393, height: 851 } }), 1);
  assert.equal(calcularEscala({ ancho: 851, alto: 393, pantalla: { width: 393, height: 851 } }), 1, 'apaisado');
  assert.equal(calcularEscala({ ancho: 1280, alto: 750, pantalla: { width: 1280, height: 854 } }), 1, 'tableta');
  assert.equal(calcularEscala({ ancho: 393, alto: 750, escala: 3 }), 1, 'ampliar con dos dedos no cuenta');
});

test('con «Sitio de ordenador» en un móvil se descuenta lo que encoge la página', async () => {
  const { calcularEscala } = await cargar();
  assert.equal(calcularEscala({ ancho: 980, alto: 1888, escala: 0.45 }), 0.45);
  assert.equal(calcularEscala({ ancho: 980, alto: 1888, pantalla: { width: 444, height: 986 } }), 0.45, 'aunque el navegador no diga la escala');
  assert.equal(calcularEscala({ ancho: 980, alto: 450, pantalla: { width: 444, height: 986 } }), 1);
  const f = 0.45, pixeles = pr => Math.round(980 * pr) * Math.round(1888 * pr);
  assert.ok(pixeles(2) > 7.3e6 && pixeles(2 * f) < 1.6e6, 'en Alta, cinco veces menos');
});
