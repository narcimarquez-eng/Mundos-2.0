// La gente del Valle de los Gremios: quién vive en cada aldea, dónde y qué dice. Solo datos (los sitios están en regiones.js).
// frases: una lista por contratos cumplidos de su gremio (0–3). papel, sitios y casa: ver js/habitantes.js.
// Quien dirige un gremio lleva `viste` (un conjunto de armaduras.js) y no se mueve de su sitio: lo dibuja js/expedicion.js.
const P = [-245, -190], H = [-245, 235], T = [255, 5]; // las tres plazas
export const GENTE_VALLE = [
  // Peñahierro
  { id: 'brunilda', aldea: 'pesada', nombre: 'Brunilda, maestra del Yunque', viste: 'fenix', x: -238, z: -196, mira: [-225, -186], oficio: 'maestro', voz: { tono: 176, garganta: 1.1, ritmo: 0.9 } },
  { id: 'tello', aldea: 'pesada', nombre: 'Tello, el armero', modelo: 'herrero', oficio: 'armero', trasnocha: true, alto: 1.04, sitios: [{ x: -249.5, z: -228, mira: [-253.5, -222.5], oficio: 'yunque' }], voz: { tono: 92, garganta: 0.95 } },
  { id: 'urraca', aldea: 'pesada', nombre: 'Urraca, tabernera', modelo: 'panadera', falda: true, casa: { x: -222.7, z: -168.4 }, sitios: [{ x: -229.5, z: -148.2, mira: [-233.7, -156.1] }, { x: -238.1, z: -184.9, mira: P }, { x: -242.5, z: -172.7, mira: P }], voz: { tono: 204, garganta: 1.14 }, frases: [
    ['Aquí se bebe por los que no subieron de la mina. Hoy, uno más.', 'El mineral negro ya no baja de la montaña. Baja otra cosa.', 'Bruno, el herrero de la Ciudadela, aprendió aquí. Se fue cuando ya no quedaron Guardianes que armar.'],
    ['¡Anoche dormí! Los picos se han callado.', 'Brunilda no lo dirá, pero le caes bien.'],
    ['Aldric me debía tres jarras. Se las perdono.', 'La tierra quema por el norte. No es normal.'],
    ['Invita la casa. ¡Has apagado una montaña!']] },
  { id: 'gil', aldea: 'pesada', nombre: 'Gil, guardia de la puerta', modelo: 'guardia', papel: 'guardia', x: -177.6, z: -133.7, mira: [-110, -70], voz: { tono: 108 }, frases: [
    ['La bocamina está al este, junto a la hoguera. No bajes sin armadura.', 'Los que pican ahí abajo ya no son mineros.'],
    ['El Paso de Aldric queda al norte de la mina. Ni se te ocurra ir de frente.', 'Aldric fue a la cumbre con los Doce y volvió él solo. Nunca contó nada.'], ['El cráter humea. Sigue la senda de grava hasta el final.', 'Con ese fuego se forjó algo muy grande. Mi abuela no quiso decirme qué.'], ['¡Abrid, que es de la casa!']] },
  { id: 'remedios', aldea: 'pesada', nombre: 'Remedios, tejedora', modelo: 'tejedora', falda: true, casa: { x: -238.2, z: -209.2 }, sitios: [{ x: -239.5, z: -207.9, mira: P }, { x: -252.6, z: -189.4, mira: P }, { x: -282.3, z: -168.8, mira: [-287.3, -166.3] }], voz: { tono: 214, garganta: 1.16 }, frases: [
    ['Forro las corazas por dentro. Lo de fuera se lo lleva la fama.', 'El grado D pica. El C, menos. Eso no te lo cuentan.'], ['Tello ha encendido la fragua grande. Será por ti.'], ['Dicen que el grado A pesa la mitad y aguanta el doble.'], ['He bordado una montaña dormida. Por dentro, donde no se ve.']] },
  // Hondarama
  { id: 'leandra', aldea: 'ligera', nombre: 'Leandra, ojo del Halcón', viste: 'lobo', x: -239.6, z: 241.7, mira: [-226, 226], oficio: 'maestro', voz: { tono: 200, garganta: 1.12, ritmo: 1.05 } },
  { id: 'nuno', aldea: 'ligera', nombre: 'Nuño, el curtidor', modelo: 'carretero', papel: 'quieto', oficio: 'armero', trasnocha: true, x: -254.1, z: 224.6, mira: H, voz: { tono: 134 } },
  { id: 'marcela', aldea: 'ligera', nombre: 'Marcela, hortelana', modelo: 'hortelana', falda: true, casa: { x: -237.5, z: 249.5 }, sitios: [{ x: -238.8, z: 248.4, mira: H }, { x: -252.6, z: 239, mira: H }, { x: -260.5, z: 274.6, mira: [-260, 280.9] }], voz: { tono: 182, garganta: 1.14 }, frases: [
    ['No salgas del camino. Las velkaras no hacen ruido; por eso.', 'Las setas del bosque han crecido. Algunas andan.'], ['Hoy he ido a por agua sola. ¡Sola!', 'Mi prima Elvira tiene la huerta en la Ciudadela. Dile que aquí también se secó todo.'], ['Leandra lleva dos días sin hablar. Era su hermano.'], ['El bosque vuelve a oler a bosque.']] },
  { id: 'tino', aldea: 'ligera', nombre: 'Tino, aprendiz', modelo: 'mozo', velocidad: 1.45, casa: { x: -231.7, z: 207 }, sitios: [{ x: -241, z: 227.4, mira: H }, { x: -284.5, z: 199.5, mira: [-286.3, 190.8] }, { x: -246.2, z: 223.7, mira: H }], voz: { tono: 248, garganta: 1.28, ritmo: 1.15 }, frases: [
    ['¿Sabes tirar con arco? Yo sí. Casi. A veces.', 'En el claro de las piedras aúlla algo. De noche y de día.'], ['¡Cuatro velkaras! Yo he visto una. De lejos. Corriendo.'], ['Asterón embiste recto. Si hay una piedra detrás de ti… ¡apártate!'], ['Cuando sea mayor quiero tu capucha.']] },
  { id: 'ordono', aldea: 'ligera', nombre: 'Ordoño, montero', modelo: 'guardia', papel: 'guardia', x: -190.5, z: 187.2, mira: [-130, 146], alto: 0.98, voz: { tono: 118 }, frases: [
    ['La espesura está al este de aquí. Mira arriba: caen de un salto.', 'Los Doce aprendieron en este bosque. En ese árbol aún están sus marcas.'], ['El claro queda más al sur, pasada la espesura.'], ['Asterón tiene su plaza al sureste, entre rocas. Llévate viales.'], ['Hoy no hay nada que vigilar. Qué raro es esto.']] },
  // Torrevela
  { id: 'isaura', aldea: 'mago', nombre: 'Isaura, guarda del Velo', viste: 'cerezo', x: 252.3, z: -3.2, mira: [238, 2], oficio: 'maestro', voz: { tono: 210, garganta: 1.15, ritmo: 0.88 } },
  { id: 'fermin', aldea: 'mago', nombre: 'Fermín, el tejedor', modelo: 'mercader', papel: 'quieto', oficio: 'armero', trasnocha: true, x: 257.9, z: 19.6, mira: T, voz: { tono: 142, ritmo: 1.08 } },
  { id: 'aldonza', aldea: 'mago', nombre: 'Aldonza, boticaria', modelo: 'tejedora', falda: true, casa: { x: 285.8, z: 7.6 }, sitios: [{ x: 285.8, z: 6.2, mira: T }, { x: 263.6, z: 5.2, mira: T }, { x: 267.2, z: 0.2, mira: [275.3, -4.6] }], voz: { tono: 198, garganta: 1.13 }, frases: [
    ['Nadie duerme. Tengo jarabe para eso, y yo tampoco duermo.', 'La orilla se hiela en pleno verano. Mira que he visto cosas.'], ['Anoche soñé. ¡Soñé! Con peces.'], ['Morgath me enseñó a leer. No quiero hablar de ello.'], ['He tirado el jarabe. Ya no hace falta.']] },
  { id: 'baltasar', aldea: 'mago', nombre: 'Baltasar, panadero', modelo: 'herrero', casa: { x: 242.5, z: 15.8 }, sitios: [{ x: 243.5, z: 14.6, mira: T }, { x: 246.4, z: 4.3, mira: T }, { x: 248.8, z: 29.6, mira: T }], voz: { tono: 104 }, frases: [
    ['Pan de luna: sube solo. A veces, demasiado.', 'Si ves a las nivareth, no te quedes quieto.', '¿Vienes de la Ciudadela? Casilda es mi hermana. Dile que mi pan sube más.'], ['Ya se puede ir al lago sin abrigo.'], ['En el salón del norte hay luz. Y allí no vive nadie.'], ['¡Hoy hornean hasta los fantasmas! Es broma. Ya no quedan.']] },
  { id: 'ines', aldea: 'mago', nombre: 'Inés, vigía', modelo: 'guardia', papel: 'guardia', x: 182.7, z: 11.7, mira: [110, 27], voz: { tono: 126 }, frases: [
    ['El lago está al sur. Pégate a ellas: de cerca no saben qué hacer.'], ['El cementerio viejo queda al norte, siguiendo la senda del salón.'], ['El rey está al final de esa senda. No va a estar solo.', 'Osric mandó hacer un Guardián que no durmiera. Lo pagaron los tres gremios.'], ['Descansa. Hoy vigilo yo por gusto.']] }
];
// Lo que dicen los armeros
export const DICHOS_ARMERO = {
  tello: { sin: 'Sin alistarte no hay chapa. Habla con Brunilda, en la plaza.', con: '¿Qué te preparo?', forja: '¡Esto sí es acero! Pruébatelo.' },
  nuno: { sin: 'Primero que te vea Leandra. Luego te tomo medidas.', con: 'Pasa. Tengo género nuevo.', forja: 'Que no te oigan llegar.' },
  fermin: { sin: 'Isaura decide quién lleva túnica. Yo solo coso.', con: 'El telar está caliente. Dime.', forja: 'Con cuidado: ese hilo aún está soñando.' }
};
// frase n-ésima según los contratos cumplidos
export const fraseValle = (h, hechos, n = 0) => { const l = h.frases && h.frases[Math.min(hechos, h.frases.length - 1)]; return l && l.length ? l[n % l.length] : ''; };
