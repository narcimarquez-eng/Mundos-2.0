// Hace un plano NUEVO para la Cripta de los Doce: node apps/cronicas/herramientas/cripta/plano.mjs --nueva
// El juego lleva el plano hecho (mundo/cripta.plano.json) en vez de la semilla: así la Cripta es la misma en cualquier
// navegador y no cambia si mejora el generador. Las opciones son las del POI `cripta_doce` del mapa.
// Ojo: el plano publicado salió de la versión 1 del generador, y ya no se puede repetir con su semilla. Uno nuevo cambia las
// salas de sitio, y en las partidas guardadas (cripta.vistas, cripta.cofres) quedarán las de antes.
import fs from 'node:fs';
import { generarPlano } from '../../../../js/mazmorras/plano.js';
const raiz = new URL('../../mundo/', import.meta.url), q = JSON.parse(fs.readFileSync(new URL('cronicas-umbral-roto.blueprint.json', raiz), 'utf8')).pois.find(p => p.id === 'cripta_doce').props;
if (!process.argv.includes('--nueva')) { console.log('Esto cambia la Cripta por otra. Si es lo que quieres, añade --nueva'); process.exit(1); }
const p = generarPlano({ semilla: q.seed, salas: q.rooms, pisos: q.floors, estilo: q.style, catedrales: q.cathedrals });
const t = JSON.stringify(p, (k, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v)); fs.writeFileSync(new URL('cripta.plano.json', raiz), t); console.log(p.espacios.length, 'espacios,', Math.round(t.length / 1024), 'KB');
