// El plano de La Guardia Baja (la mazmorra de Altaguarda): node apps/cronicas/herramientas/guardia/plano.mjs --nueva
// Como el de Las Raíces Hondas (herramientas/raices/): el juego lleva el plano hecho (mundo/guardia-baja.plano.json). Las opciones son
// las del POI `guardia_baja` del mapa; aquí se ensancha la isla del foso, donde cuelga la jaula, y su cofre pasa al otro lado del puente.
// Si cambia de forma, en las partidas guardadas (natal.altaguarda) quedarán vistas y cofres de la de antes.
import fs from 'node:fs';
import { generarPlano } from '../../../../js/mazmorras/plano.js';
const raiz = new URL('../../mundo/', import.meta.url), q = JSON.parse(fs.readFileSync(new URL('altaguarda.blueprint.json', raiz), 'utf8')).pois.find(p => p.id === 'guardia_baja').props;
if (!process.argv.includes('--nueva')) { console.log('Esto rehace La Guardia Baja. Si es lo que quieres, añade --nueva'); process.exit(1); }
const p = generarPlano({ semilla: q.seed, salas: q.rooms, pisos: q.floors, estilo: q.style === 'prison' ? 'prision' : q.style });
const foso = p.espacios.find(e => e.rol === 'pozo'), isla = foso && foso.desniveles.find(d => !d.y && d.rect[2] - d.rect[0] === 5 && d.rect[3] - d.rect[1] === 5);
if (!isla) throw new Error('No encuentro la isla del foso');
const [x0, z0, x1, z1] = isla.rect; isla.rect = [x0 - 2, z0 - 2, x1 + 2, z1 + 2];
for (const c of p.puntos.cofres) if (c.e === foso.id) { c.x = foso.rects[0][0] + 1.3; c.r = 90; }
const t = JSON.stringify(p, (k, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v)); fs.writeFileSync(new URL('guardia-baja.plano.json', raiz), t); console.log(p.espacios.length, 'espacios,', Math.round(t.length / 1024), 'KB');
