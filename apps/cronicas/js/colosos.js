// Los Ensayos: cuatro colosos dormidos, uno por mapa, que guardan un arma del arsenal clavada en el lomo. Reglas y textos (sin Three.js
// ni DOM), probado en test/arsenal.test.js. Cómo pelean está en js/colosos-ia.js; quién ha caído, en partida.arsenal.colosos (arsenal.js).
// Antes del Guardián Colosal, los gremios hicieron cuatro pruebas. Ninguna obedeció. Las durmieron clavándoles un arma maestra en la espalda,
// y la grieta las está despertando. A cada una le da fuerzas el sitio donde la enterraron.
// arma: la familia que lleva clavada. pide: el grado de armadura con el que se le planta cara (como PIDE en nivel.js)
export const COLOSOS = {
  oldrun: { mapa: 'gremios', nombre: 'Oldrun, el Ensayo de Madera', corto: 'Oldrun', arma: 'cruzado', pide: 1, x: 64, z: 208, donde: 'en el Valle de los Gremios',
    ruge: 'Lo hicieron de un árbol. El árbol se acuerda', cuenta: 'El primero lo hicieron de un roble de seiscientos años. Le dieron manos, y lo primero que hizo fue plantarse.' },
  mammorak: { mapa: 'nieve', nombre: 'Mammorak, el Ensayo de Carne', corto: 'Mammorak', arma: 'glaciar', pide: 2, x: 232, z: -136, donde: 'en Sierra Callada',
    ruge: 'Aún lleva la silla de quien quiso montarlo', cuenta: 'Para el segundo no fabricaron nada: buscaron un animal enorme y le pusieron silla. Tiró al jinete el primer día. Y el segundo.' },
  karkinos: { mapa: 'desierto', nombre: 'Karkinos, el Ensayo de Concha', corto: 'Karkinos', arma: 'tormenta', pide: 3, x: -32, z: 256, donde: 'en las Arenas de Nahir',
    ruge: 'Una coraza sin nadie dentro que la gobierne', cuenta: 'El tercero era todo coraza. Lo dejaron en el mar que había en Nahir. El mar se fue; él, no.' },
  ferrum: { mapa: 'volcan', nombre: 'Ferrum, el Ensayo de Hierro', corto: 'Ferrum', arma: 'soberano', pide: 4, x: -176, z: -150, donde: 'en la Fragua Honda',
    ruge: 'El que casi salió bien', cuenta: 'El cuarto casi salió bien: hierro, fuego y una voz dentro. Obedeció durante once días. Al duodécimo preguntó por qué.' }
};
export const colosoDe = mapa => Object.keys(COLOSOS).find(k => COLOSOS[k].mapa === mapa) || null;

// Aguante: cada golpe suma a la rodilla lo que quita. Al llenarla cae de rodillas unos segundos y recibe mucho más
export const RODILLA = { parte: 0.12, dura: 5.8, mult: 1.8, olvida: 0.012 }; // parte de su vida que la llena; s de rodillas; lo que se vacía por segundo
export const DURO = 0.6; // de pie, lo que le llega de cada golpe
// Un golpe (dano) a un coloso con esta rodilla (0–1). Devuelve { dano, rodilla, cae }
export function golpeColoso(vidaMax, rodilla, caido, dano) {
  if (caido) return { dano: dano * RODILLA.mult, rodilla: 0, cae: false };
  const r = rodilla + dano / (vidaMax * RODILLA.parte); return { dano: dano * DURO, rodilla: r >= 1 ? 0 : r, cae: r >= 1 };
}
// Con qué responde: turno (1, 2…), a qué distancia está el héroe y si va herido (menos de la mitad). dist y tamaño en metros
export function ataqueColoso(turno, dist, alto, herido) {
  if (dist > alto * 1.25) return turno % 2 ? 'lluvia' : 'salto';
  if (turno % 4 === 0) return herido ? 'lluvia' : 'pisoton'; if (turno % 4 === 2) return 'pisoton';
  return 'barrido';
}
