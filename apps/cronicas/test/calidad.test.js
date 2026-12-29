// Pruebas de la calidad gráfica (apps/cronicas/js/calidad.js): niveles, preferencia guardada y aplicación al motor.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const cargar = () => import(pathToFileURL(path.join(__dirname, '..', 'js', 'calidad.js')).href);
const almacen = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };

test('Automática: Baja en táctil, Media en escritorio; un nivel explícito se respeta', async () => {
  const C = await cargar();
  assert.strictEqual(C.resolverCalidad('auto', true), 'baja');
  assert.strictEqual(C.resolverCalidad('auto', false), 'media');
  assert.strictEqual(C.resolverCalidad('alta', true), 'alta');
  assert.strictEqual(C.resolverCalidad('rara', false), 'media');
});

test('Automática usa la calidad medida en este dispositivo; la elegida en el menú manda', async () => {
  const C = await cargar(), a = almacen();
  const { guardarMedida } = await import(pathToFileURL(path.join(__dirname, '../../../js/calidad-dispositivo.js')).href);
  guardarMedida(C.MAPA, 'media', a);
  assert.strictEqual(C.calidadMedida(a), true);
  assert.strictEqual(C.resolverCalidad('auto', true, a), 'media');
  assert.strictEqual(C.resolverCalidad('baja', true, a), 'baja');
});

test('la preferencia se guarda y un valor inválido vuelve a Automática', async () => {
  const C = await cargar();
  const a = almacen();
  assert.strictEqual(C.leerPreferencia(a), 'auto');
  C.guardarPreferencia('baja', a);
  assert.strictEqual(C.leerPreferencia(a), 'baja');
  a.setItem(C.CLAVE_CALIDAD, 'ultra');
  assert.strictEqual(C.leerPreferencia(a), 'auto');
});

test('solo entrar o salir de Baja exige recrear el mundo', async () => {
  const C = await cargar();
  assert.strictEqual(C.requiereRecarga('media', 'alta'), false);
  assert.strictEqual(C.requiereRecarga('alta', 'media'), false);
  assert.strictEqual(C.requiereRecarga('media', 'baja'), true);
  assert.strictEqual(C.requiereRecarga('baja', 'alta'), true);
});

test('aplicarCalidad configura el motor (perfil, resolución, efectos y hierba)', async () => {
  const C = await cargar();
  const llamadas = [];
  let hierba = null;
  const escena = { o: {}, setFotorrealismo: (p, o) => llamadas.push([p, o]), pradera: { setVisible: v => { hierba = v; } } };
  C.aplicarCalidad(escena, 'baja');
  assert.deepStrictEqual(llamadas[0][0], { perfil: 'movil', pixelRatio: 0.85, bloom: false, ssao: false, autoFps: false });
  assert.strictEqual(hierba, false);
  assert.strictEqual(escena.o.pradera, false);
  C.aplicarCalidad(escena, 'alta');
  assert.strictEqual(llamadas[1][0].perfil, 'cinematografico');
  assert.strictEqual(llamadas[1][0].ssao, true);
  assert.strictEqual(hierba, true);
});

test('el agua realista de los lagos se apaga en Baja y vuelve a encenderse', async () => {
  const C = await cargar();
  const lamina = { userData: { aguaLago: true }, visible: false };
  const lago = { id: 'l1', tipo: 'lago', props: { realista: true } };
  const clasico = { id: 'l2', tipo: 'lago', props: {} };
  const escena = {
    o: {}, esc: { elementos: [lago, clasico, { id: 'x', tipo: 'roca', props: {} }] },
    objetos: new Map([['l1', { traverse: f => f(lamina) }]]),
    lagosWatery: { _firma: 'a', activos: ['l1'] }
  };
  C.aplicarCalidad(escena, 'baja');
  assert.strictEqual(lago.props.realista, false);
  assert.strictEqual(lamina.visible, true, 'la lámina clásica vuelve a verse');
  assert.deepStrictEqual(escena.lagosWatery.activos, []);
  C.aplicarCalidad(escena, 'alta');
  assert.strictEqual(lago.props.realista, true);
  assert.strictEqual(clasico.props.realista, undefined, 'un lago clásico del Blueprint sigue siendo clásico');
  assert.strictEqual(escena.lagosWatery._firma, '#', 'WateryJS vuelve a tomar el lago');
});

test('contador de FPS: oculto por defecto en táctil, visible en ordenador, y se recuerda lo elegido', async () => {
  const C = await cargar();
  const a = almacen();
  assert.strictEqual(C.leerVerFps(true, a), false);
  assert.strictEqual(C.leerVerFps(false, a), true);
  C.guardarVerFps(true, a);
  assert.strictEqual(C.leerVerFps(true, a), true);
  C.guardarVerFps(false, a);
  assert.strictEqual(C.leerVerFps(false, a), false);
});

test('el texto de carga reparte el tiempo por etapas', async () => {
  const C = await cargar();
  assert.strictEqual(C.textoCarga(null), '');
  assert.strictEqual(C.textoCarga({ codigo: 1200, mundo: 9000 }), '');
  assert.strictEqual(C.textoCarga({ codigo: 1200, mundo: 9000, titulo: 12500 }), 'Carga: 12,5 s (programa 1,2 · mundo 7,8 · gráficos y personajes 3,5)');
});

test('texturas: enteras en un ordenador, más pequeñas en móviles y en Baja', async () => {
  const C = await cargar();
  assert.strictEqual(C.texturasDe('media'), 0);
  assert.strictEqual(C.texturasDe('alta', { tactil: true }), 0, 'una tableta en Alta las conserva');
  assert.strictEqual(C.texturasDe('media', { tactil: true }), 1024);
  assert.strictEqual(C.texturasDe('media', { tactil: true, movil: true }), 512);
  assert.strictEqual(C.texturasDe('alta', { tactil: true, movil: true }), 512);
  assert.strictEqual(C.avisoSitioOrdenador(true, 1), null);
  assert.strictEqual(C.avisoSitioOrdenador(false, 0.5), null);
  assert.match(C.avisoSitioOrdenador(true, 0.45), /Sitio de ordenador/);
  assert.strictEqual(C.texturasDe('baja'), 512);
  assert.strictEqual(C.texturasDe('alta', { ligero: true }), 512);
  assert.strictEqual(C.esMovil(true, { width: 393, height: 851 }), true);
  assert.strictEqual(C.esMovil(true, { width: 1163, height: 800 }), false);
  assert.strictEqual(C.esMovil(false, { width: 393, height: 851 }), false);
});

test('si el dispositivo retira la gráfica: primero texturas ligeras, luego Baja y luego parar', async () => {
  const C = await cargar(), a = almacen();
  C.guardarPreferencia('alta', a);
  assert.strictEqual(C.apuntarPerdida(true, a, 1000), 'repetir');
  assert.strictEqual(C.leerLigero(a), false, 'en segundo plano no es culpa de la memoria');
  assert.strictEqual(C.apuntarPerdida(false, a, 2000), 'ligero');
  assert.strictEqual(C.leerLigero(a), true); assert.strictEqual(C.leerPreferencia(a), 'alta');
  assert.strictEqual(C.apuntarPerdida(false, a, 3000), 'baja');
  assert.strictEqual(C.leerPreferencia(a), 'baja');
  assert.strictEqual(C.apuntarPerdida(false, a, 4000), 'parar');
  C.olvidarPerdidas(a);
  assert.strictEqual(C.leerLigero(a), false); assert.strictEqual(C.apuntarPerdida(false, a, 5000), 'ligero');
  for (const q of ['repetir', 'ligero', 'baja', 'parar']) assert.ok(C.TEXTO_PERDIDA[q]);
  assert.strictEqual(C.apuntarPerdida(false, { getItem() { return null; }, setItem() { throw new Error('lleno'); } }), 'parar', 'sin almacenamiento no se entra en un bucle');
});
