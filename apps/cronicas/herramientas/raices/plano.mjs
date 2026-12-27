// El plano de Las Raíces Hondas (la mazmorra de Cantalba): node apps/cronicas/herramientas/raices/plano.mjs
// El juego lleva el plano hecho (mundo/raices-hondas.plano.json) para que sea el mismo en cualquier navegador aunque mejore el
// generador. Las opciones son las del POI `raices_hondas` del mapa; aquí se ensancha la isla de la sima, donde va la esquirla, y se
// aparta su cofre a un rincón. Si cambia de forma, en las partidas guardadas (natal.cantalba) quedarán vistas y cofres de la de antes:
// solo lo escribe con --nueva.
import fs from 'node:fs';
import { generarPlano } from '../../../../js/mazmorras/plano.js';
const raiz = new URL('../../mundo/', import.meta.url), q = JSON.parse(fs.readFileSync(new URL('cantalba.blueprint.json', raiz), 'utf8')).pois.find(p => p.id === 'raices_hondas').props;
if (!process.argv.includes('--nueva')) { console.log('Esto rehace Las Raíces Hondas. Si es lo que quieres, añade --nueva'); process.exit(1); }
const p = generarPlano({ semilla: q.seed, salas: q.rooms, pisos: q.floors, estilo: q.style === 'mossy_ruin' ? 'ruina_verde' : q.style });
const sima = p.espacios.find(e => e.rol === 'pozo'), isla = sima.desniveles.find(d => !d.y && d.rect[2] - d.rect[0] === 5 && d.rect[3] - d.rect[1] === 5) || null;
if (process.argv.includes('--ver')) { console.log(JSON.stringify(sima, null, 1)); console.log(JSON.stringify(p.objetos.filter(o => o.e === sima.id))); console.log(JSON.stringify(p.puntos.cofres)); process.exit(0); }
if (!isla) throw new Error('No encuentro la isla de la sima: mira el plano con --ver');
const [x0, z0, x1, z1] = isla.rect; isla.rect = [x0 - 2, z0 - 2, x1 + 2, z1 + 2];
for (const c of p.puntos.cofres) if (c.e === sima.id) { const r = sima.rects[0]; c.x = r[2] - 1.6; c.z = r[3] - 1.4; }
const t = JSON.stringify(p, (k, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v)); fs.writeFileSync(new URL('raices-hondas.plano.json', raiz), t); console.log(p.espacios.length, 'espacios,', Math.round(t.length / 1024), 'KB');
