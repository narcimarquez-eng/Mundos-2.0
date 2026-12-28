// Vidrieras de las catedrales: el dibujo (se pinta en un lienzo al cargar, sin archivos), el cristal que deja pasar la luz de
// fuera, el resplandor que lo rodea y las manchas de color que caen al suelo.
import * as THREE from 'three';
import { azar } from './plano.js';
import { ojiva } from './catedral.js';
import { VENTANAS } from './trazado.js';

const C = { azul: [22, 58, 196], noche: [10, 28, 118], rubi: [196, 14, 26], granate: [120, 6, 22], ambar: [250, 172, 30], oro: [255, 208, 92], verde: [14, 138, 74], hoja: [70, 160, 60], violeta: [106, 36, 158], cielo: [96, 172, 240], blanco: [236, 232, 214], agua: [40, 168, 170], piel: [246, 204, 164], tierra: [150, 82, 34] };
const PLOMO = '#050505', { PI, cos, sin, min, max } = Math;

class Pintor {
  constructor(g, rnd) { this.g = g; this.rnd = rnd; this.plomo = 3.4; }
  // Un trozo de vidrio: color con sus aguas, más oscuro junto al plomo
  vidrio(camino, color, { plomo = this.plomo, luz = 1 } = {}) {
    const { g, rnd } = this, p = camino instanceof Path2D ? camino : poligono(camino), k = luz * (0.78 + rnd() * 0.34), t = (rnd() - 0.5) * 16, b = this.caja || [0, 0, 1024, 1024];
    g.fillStyle = `rgb(${color.map((v, i) => Math.round(max(0, min(255, v * k + (i - 1) * t)))).join()})`; g.fill(p); g.save(); g.clip(p);
    const a = rnd() * 6.28, r = 60 + rnd() * 60, x = this.x + (rnd() - 0.5) * 40, y = this.y + (rnd() - 0.5) * 40, d = g.createLinearGradient(x - cos(a) * r, y - sin(a) * r, x + cos(a) * r, y + sin(a) * r); d.addColorStop(0, 'rgba(255,255,255,.2)'); d.addColorStop(0.5, 'rgba(255,255,255,0)'); d.addColorStop(1, 'rgba(0,0,0,.26)'); g.fillStyle = d; g.fillRect(...b);
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = plomo * 3.2; g.stroke(p); g.restore(); if (plomo) { g.strokeStyle = PLOMO; g.lineWidth = plomo; g.lineJoin = 'round'; g.stroke(p); }
  }
  en(x, y) { this.x = x; this.y = y; return this; }
  // Trazo de grisalla: la pintura oscura con la que se dibujan caras y pliegues
  trazo(ps, w = 2, a = 0.7) { const { g } = this; g.strokeStyle = `rgba(28,14,8,${a})`; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(ps[0], ps[1]); if (ps.length === 6) g.quadraticCurveTo(...ps.slice(2)); else for (let i = 2; i < ps.length; i += 2) g.lineTo(ps[i], ps[i + 1]); g.stroke(); }
  disco(x, y, r, color, o) { const p = new Path2D(); p.arc(x, y, r, 0, 7); this.en(x, y).vidrio(p, color, o); }
  lobulos(x, y, r, n, color, giro = 0, o) { const p = new Path2D(), q = r * 0.52; for (let k = 0; k < n; k++) { const a = giro + k * 2 * PI / n, c = 2 * PI / n * 0.93; p.arc(x + cos(a) * q, y + sin(a) * q, r * (n > 5 ? 0.36 : 0.48), a - c, a + c); } p.closePath(); this.en(x, y).vidrio(p, color, o); }
  estrella(x, y, r, n, color, giro = -PI / 2, dentro = 0.45, o) { this.en(x, y).vidrio(Array.from({ length: n * 2 }, (_, k) => { const a = giro + k * PI / n, q = k % 2 ? r * dentro : r; return [x + cos(a) * q, y + sin(a) * q]; }), color, o); }
  // Fondo de rombos
  rombos(x0, y0, x1, y1, w, h, colores) { for (let j = 0, y = y0; y < y1 + h; j++, y += h / 2) for (let x = x0 + (j % 2 ? w / 2 : 0); x < x1 + w; x += w) { const c = colores[(j + Math.round(x / w) * 2) % colores.length]; this.en(x, y).vidrio([[x, y - h / 2], [x + w / 2, y], [x, y + h / 2], [x - w / 2, y]], c, { plomo: 2.2 }); if (w > 24) { this.g.fillStyle = 'rgba(10,8,20,.5)'; this.g.beginPath(); this.g.arc(x, y, w * 0.08, 0, 7); this.g.fill(); } } }
  hoja(x, y, l, a, color, w = 0.42) { const p = new Path2D(), X = x + cos(a) * l, Y = y + sin(a) * l, n = [-sin(a) * l * w, cos(a) * l * w]; p.moveTo(x, y); p.quadraticCurveTo((x + X) / 2 + n[0], (y + Y) / 2 + n[1], X, Y); p.quadraticCurveTo((x + X) / 2 - n[0], (y + Y) / 2 - n[1], x, y); p.closePath(); this.en((x + X) / 2, (y + Y) / 2).vidrio(p, color, { plomo: 2 }); this.trazo([x, y, X - cos(a) * l * 0.2, Y - sin(a) * l * 0.2], 1.3, 0.5); }
}
const poligono = ps => { const p = new Path2D(); ps.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };

// Rey o santo de pie: `cx` centro, `pie` y `alto` en píxeles
function figura(P, cx, pie, alto, { manto, tunica, halo, corona, atributo, barba }) {
  const e = alto / 400, X = v => cx + v * e, Y = v => pie - v * e, q = ps => poligono(ps.map(([x, y]) => [X(x), Y(y)])), { g } = P;
  P.en(X(0), Y(352)); P.disco(X(0), Y(352), 47 * e, halo); g.strokeStyle = 'rgba(60,24,0,.5)'; g.lineWidth = 1.6; g.beginPath(); g.arc(X(0), Y(352), 39 * e, 0, 7); g.stroke(); for (let k = 0; k < 18; k++) { const a = k * PI / 9; P.trazo([X(cos(a) * 33), Y(352 + sin(a) * 33), X(cos(a) * 38), Y(352 + sin(a) * 38)], 1.6, 0.5); }
  P.en(X(-20), Y(8)).vidrio(q([[-32, 14], [-6, 16], [-4, 2], [-38, 0]]), C.tierra); P.en(X(20), Y(8)).vidrio(q([[32, 14], [6, 16], [4, 2], [38, 0]]), C.tierra);
  P.en(X(0), Y(150)).vidrio(q([[-26, 290], [26, 290], [30, 200], [40, 14], [0, 8], [-40, 14], [-30, 200]]), tunica); for (const x of [-22, -8, 7, 21]) P.trazo([X(x * 0.6), Y(215), X(x * 1.1), Y(110), X(x * 1.5), Y(20)], 2.4, 0.6);
  P.en(X(0), Y(226)).vidrio(q([[-29, 222], [29, 222], [30, 208], [-30, 208]]), C.ambar, { plomo: 2.4 });
  // manto abierto, con su orla
  P.en(X(-38), Y(170)).vidrio(q([[-22, 306], [-46, 288], [-60, 200], [-62, 24], [-34, 18], [-22, 150], [-13, 262]]), manto); P.en(X(38), Y(170)).vidrio(q([[22, 306], [46, 288], [60, 200], [62, 24], [34, 18], [22, 150], [13, 262]]), manto);
  for (const s of [-1, 1]) { P.trazo([X(s * 14), Y(262), X(s * 25), Y(150), X(s * 37), Y(22)], 4, 0.45); P.trazo([X(s * 40), Y(270), X(s * 48), Y(150), X(s * 46), Y(30)], 2.2, 0.65); P.trazo([X(s * 32), Y(250), X(s * 34), Y(170), X(s * 40), Y(80)], 1.8, 0.5); P.trazo([X(s * 53), Y(210), X(s * 57), Y(120), X(s * 55), Y(40)], 1.8, 0.6); }
  // cabeza
  P.en(X(0), Y(310)).vidrio(q([[-10, 326], [10, 326], [15, 298], [-15, 298]]), C.piel, { plomo: 2 }); const pelo = new Path2D(); pelo.ellipse(X(0), Y(350), 27 * e, 34 * e, 0, 0, 7); P.en(X(0), Y(350)).vidrio(pelo, barba ? C.tierra : [196, 128, 44], { plomo: 2.4 });
  const cara = new Path2D(); cara.ellipse(X(0), Y(347), 18.5 * e, 26 * e, 0, 0, 7); P.vidrio(cara, C.piel, { plomo: 1.6, luz: 1.12 }); for (const s of [-1, 1]) { P.trazo([X(s * 13), Y(358), X(s * 8), Y(362), X(s * 3.5), Y(358)], 1.8, 0.85); P.trazo([X(s * 11), Y(352), X(s * 7.5), Y(355), X(s * 4.5), Y(351)], 1.6, 0.9); g.fillStyle = 'rgba(20,8,4,.9)'; g.beginPath(); g.arc(X(s * 7.5), Y(351.5), 2 * e, 0, 7); g.fill(); }
  P.trazo([X(1), Y(357), X(4), Y(344), X(-2), Y(341)], 1.5, 0.7); P.trazo([X(-6), Y(333), X(0), Y(330.5), X(6), Y(333)], 1.7, 0.85); if (barba) { g.fillStyle = 'rgba(90,46,18,.72)'; g.beginPath(); g.ellipse(X(0), Y(325), 13 * e, 11 * e, 0, 0, 7); g.fill(); for (let k = -3; k < 4; k++) P.trazo([X(k * 3.4), Y(329), X(k * 3), Y(314)], 1.2, 0.6); }
  if (corona) { P.en(X(0), Y(384)).vidrio(q([[-23, 370], [23, 370], [27, 398], [14, 384], [0, 404], [-14, 384], [-27, 398]]), C.oro, { plomo: 2.4 }); for (const x of [-13, 0, 13]) { g.fillStyle = x ? '#b0101a' : '#1438c0'; g.beginPath(); g.arc(X(x), Y(377), 3 * e, 0, 7); g.fill(); } }
  // manos y lo que llevan
  const mano = (x, y) => { const m = new Path2D(); m.ellipse(X(x), Y(y), 9 * e, 11 * e, 0.4, 0, 7); P.en(X(x), Y(y)).vidrio(m, C.piel, { plomo: 1.8 }); for (const k of [-3, 0, 3]) P.trazo([X(x + k), Y(y + 2), X(x + k), Y(y + 8)], 1, 0.6); };
  if (atributo === 'espada') { P.en(X(0), Y(120)).vidrio(q([[-5, 222], [5, 222], [4, 40], [0, 24], [-4, 40]]), C.blanco, { plomo: 2 }); P.vidrio(q([[-26, 230], [26, 230], [26, 222], [-26, 222]]), C.oro, { plomo: 2 }); P.disco(X(0), Y(254), 6 * e, C.rubi, { plomo: 2 }); mano(-3, 240); mano(4, 236); }
  else if (atributo === 'baculo') { P.en(X(44), Y(200)).vidrio(q([[40, 330], [47, 330], [47, 6], [40, 6]]), C.oro, { plomo: 2 }); g.strokeStyle = PLOMO; g.lineWidth = 13 * e; g.beginPath(); g.arc(X(33), Y(336), 14 * e, -PI * 1.15, 0.2); g.stroke(); g.strokeStyle = '#ffc850'; g.lineWidth = 7.5 * e; g.stroke(); mano(42, 214); P.en(X(-20), Y(224)).vidrio(q([[-36, 246], [-6, 240], [-8, 204], [-38, 210]]), C.rubi, { plomo: 2.2 }); P.trazo([X(-30), Y(238), X(-12), Y(234)], 2); mano(-16, 212); }
  else if (atributo === 'torre') { P.en(X(0), Y(235)).vidrio(q([[-20, 262], [20, 262], [20, 214], [-20, 214]]), C.blanco, { plomo: 2.2 }); P.vidrio(q([[-24, 262], [0, 292], [24, 262]]), C.rubi, { plomo: 2.2 }); g.fillStyle = 'rgba(20,10,6,.8)'; for (const x of [-9, 9]) g.fillRect(X(x) - 3 * e, Y(252), 6 * e, 18 * e); mano(-20, 208); mano(20, 208); }
  else { P.en(X(0), Y(225)).vidrio(q([[-11, 250], [11, 250], [8, 226], [3, 220], [3, 206], [12, 200], [-12, 200], [-3, 206], [-3, 220], [-8, 226]]), C.oro, { plomo: 2 }); P.disco(X(0), Y(266), 11 * e, C.blanco, { plomo: 2 }); mano(-15, 216); mano(15, 216); }
}
// Emblemas de los medallones, en un círculo de radio r
const EMBLEMAS = [
  (P, x, y, r) => { P.estrella(x, y, r * 0.95, 12, C.ambar, 0, 0.6); P.disco(x, y, r * 0.42, C.oro); for (const s of [-1, 1]) P.trazo([x + s * r * 0.2, y - r * 0.08, x + s * r * 0.12, y - r * 0.13, x + s * r * 0.05, y - r * 0.07], 1.8, 0.8); P.trazo([x - r * 0.13, y + r * 0.13, x, y + r * 0.2, x + r * 0.13, y + r * 0.13], 1.8, 0.8); },
  (P, x, y, r) => { P.en(x, y).vidrio([[x - r * 0.42, y - r * 0.5], [x + r * 0.42, y - r * 0.5], [x + r * 0.28, y], [x + r * 0.08, y + r * 0.12], [x + r * 0.08, y + r * 0.45], [x + r * 0.34, y + r * 0.62], [x - r * 0.34, y + r * 0.62], [x - r * 0.08, y + r * 0.45], [x - r * 0.08, y + r * 0.12], [x - r * 0.28, y]], C.oro); P.disco(x, y - r * 0.6, r * 0.24, C.blanco, { plomo: 2 }); P.trazo([x - r * 0.3, y - r * 0.3, x + r * 0.3, y - r * 0.3], 2, 0.6); },
  (P, x, y, r) => { P.en(x, y).vidrio([[x - r * 0.4, y + r * 0.65], [x - r * 0.4, y - r * 0.3], [x + r * 0.4, y - r * 0.3], [x + r * 0.4, y + r * 0.65]], C.blanco); for (const k of [-1, 0, 1]) P.vidrio([[x + k * r * 0.3 - r * 0.11, y - r * 0.3], [x + k * r * 0.3 - r * 0.11, y - r * 0.55], [x + k * r * 0.3 + r * 0.11, y - r * 0.55], [x + k * r * 0.3 + r * 0.11, y - r * 0.3]], C.ambar, { plomo: 2 }); for (let j = 0; j < 4; j++) P.trazo([x - r * 0.38, y - r * 0.12 + j * r * 0.2, x + r * 0.38, y - r * 0.12 + j * r * 0.2], 1.3, 0.5); P.vidrio([[x - r * 0.13, y + r * 0.65], [x - r * 0.13, y + r * 0.28], [x, y + r * 0.12], [x + r * 0.13, y + r * 0.28], [x + r * 0.13, y + r * 0.65]], C.granate, { plomo: 2 }); },
  (P, x, y, r) => { P.en(x, y).vidrio([[x - r * 0.07, y + r * 0.75], [x - r * 0.06, y - r * 0.2], [x + r * 0.06, y - r * 0.2], [x + r * 0.07, y + r * 0.75]], C.tierra, { plomo: 2 }); for (let k = 0; k < 9; k++) { const a = -PI / 2 + (k - 4) * 0.52; P.hoja(x, y - r * 0.05 + Math.abs(k - 4) * r * 0.05, r * 0.72, a, k % 2 ? C.verde : C.hoja, 0.3); } for (const [a, b] of [[-0.3, -0.25], [0.32, -0.3], [0, -0.55], [-0.45, 0.08], [0.46, 0.05]]) P.disco(x + a * r, y + b * r, r * 0.09, C.rubi, { plomo: 1.6 }); },
  (P, x, y, r) => { P.en(x, y).vidrio([[x - r * 0.6, y + r * 0.35], [x - r * 0.7, y - r * 0.4], [x - r * 0.33, y - r * 0.02], [x, y - r * 0.62], [x + r * 0.33, y - r * 0.02], [x + r * 0.7, y - r * 0.4], [x + r * 0.6, y + r * 0.35]], C.oro); P.vidrio([[x - r * 0.6, y + r * 0.35], [x + r * 0.6, y + r * 0.35], [x + r * 0.58, y + r * 0.58], [x - r * 0.58, y + r * 0.58]], C.ambar); for (const k of [-1, 0, 1]) P.disco(x + k * r * 0.34, y + r * 0.46, r * 0.09, k ? C.rubi : C.azul, { plomo: 1.6 }); },
  (P, x, y, r) => { for (let k = 0; k < 8; k++) P.hoja(x, y, r * 0.88, k * PI / 4 + 0.39, C.verde, 0.3); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - PI / 2; P.disco(x + cos(a) * r * 0.36, y + sin(a) * r * 0.36, r * 0.3, k % 2 ? C.rubi : [214, 40, 60], { plomo: 2.2 }); } P.disco(x, y, r * 0.2, C.oro, { plomo: 2.2 }); },
  (P, x, y, r) => { const p = new Path2D(); p.moveTo(x - r * 0.72, y + r * 0.05); p.quadraticCurveTo(x - r * 0.3, y - r * 0.45, x + r * 0.2, y - r * 0.15); p.quadraticCurveTo(x + r * 0.45, y - r * 0.5, x + r * 0.72, y - r * 0.22); p.quadraticCurveTo(x + r * 0.5, y + r * 0.35, x - r * 0.05, y + r * 0.38); p.closePath(); P.en(x, y).vidrio(p, C.blanco); P.hoja(x - r * 0.05, y, r * 0.62, -2.0, C.cielo, 0.35); P.hoja(x + r * 0.05, y, r * 0.55, -1.5, C.blanco, 0.32); P.trazo([x + r * 0.5, y - r * 0.24, x + r * 0.52, y - r * 0.24], 3.4, 0.95); P.hoja(x + r * 0.68, y - r * 0.18, r * 0.3, 0.5, C.verde, 0.3); }
];

const lanceta = (P, cx, m) => { const p = new Path2D(), w = 78 - m; p.moveTo(cx - w, 1020 - m); p.lineTo(cx - w, 1020 - 620); for (let i = 0; i <= 24; i++) { const u = -1 + i / 12; p.lineTo(cx + u * w, 1020 - 620 - (150 - m * 1.4) * ojiva(u)); } p.lineTo(cx + w, 1020 - m); p.closePath(); return p; };
function orla(P, cx, a, b) { // tira de piezas de color que rodea la lanceta
  const N = 30, h = 620 / N, w = 78; for (const s of [-1, 1]) for (let k = 0; k < N; k++) { const y = 1020 - k * h, c = k % 3 === 0 ? C.oro : k % 3 === 1 ? a : b; P.en(cx + s * 70, y).vidrio([[cx + s * w, y], [cx + s * (w - 15), y], [cx + s * (w - 15), y - h], [cx + s * w, y - h]], c, { plomo: 2.4 }); }
  for (let i = 0; i < 16; i++) { const u = v => [cx + v * w, 1020 - 620 - 150 * ojiva(v)], d = v => [cx + v * (w - 15), 1020 - 620 - 129 * ojiva(v)], q = -1 + i / 8, z = q + 1 / 8; P.en(...u(q)).vidrio([u(q), u(z), d(z), d(q)], i % 2 ? a : b, { plomo: 2.4 }); }
}
function ventanaPintada(P, tipo) {
  const { g } = P; P.caja = [0, 0, 340, 1020]; const arco = new Path2D(); arco.moveTo(0, 1020); for (let i = 0; i <= 40; i++) { const u = -1 + i / 20; arco.lineTo(170 + u * 170, 340 - 340 * ojiva(u)); } arco.lineTo(340, 1020); arco.closePath(); g.save(); g.clip(arco);
  P.rombos(0, 0, 340, 460, 34, 46, tipo === 2 ? [C.blanco, C.cielo, C.blanco] : [C.azul, C.noche, C.azul, C.violeta]);
  // óculo
  const col = [[C.rubi, C.oro], [C.verde, C.rubi], [C.azul, C.ambar]][tipo]; for (let k = 0; k < 16; k++) { const a = k * PI / 8, p = new Path2D(); p.arc(170, 170, 84, a, a + PI / 8); p.arc(170, 170, 66, a + PI / 8, a, true); p.closePath(); P.en(170 + cos(a) * 75, 170 + sin(a) * 75).vidrio(p, k % 2 ? C.oro : col[0]); } P.disco(170, 170, 66, tipo === 1 ? C.azul : C.noche); P.lobulos(170, 170, 62, 4, col[0], PI / 4); P.lobulos(170, 170, 40, 4, col[1], 0); EMBLEMAS[[0, 6, 4][tipo]](P, 170, 170, 27);
  for (const l of [0, 1]) {
    const cx = l ? 255 : 85; g.save(); g.clip(lanceta(P, cx, 0));
    if (tipo === 0) {
      P.rombos(cx - 80, 230, cx + 80, 1030, 32, 42, l ? [C.rubi, C.granate, C.rubi] : [C.azul, C.noche, C.azul]);
      P.en(cx, 950).vidrio([[cx - 62, 1020], [cx - 62, 880], [cx + 62, 880], [cx + 62, 1020]], l ? C.noche : C.granate); for (const [i, j] of [[-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) { P.disco(cx + i * 41, 915 + j * 50, 19, C.ambar, { plomo: 2.4 }); P.lobulos(cx + i * 41, 915 + j * 50, 16, 4, (i + j) % 2 ? C.verde : C.rubi, 0, { plomo: 2 }); } P.vidrio([[cx - 66, 882], [cx - 60, 866], [cx + 60, 866], [cx + 66, 882]], C.blanco);
      figura(P, cx, 866, 425, l ? { manto: C.azul, tunica: C.verde, halo: C.oro, atributo: 'baculo', barba: true } : { manto: C.rubi, tunica: C.cielo, halo: C.ambar, corona: true, atributo: 'espada', barba: true });
      // doselete: gablete con pináculos
      P.en(cx, 380).vidrio([[cx - 64, 422], [cx - 48, 422], [cx, 336], [cx + 48, 422], [cx + 64, 422], [cx + 6, 300], [cx, 284], [cx - 6, 300]], C.blanco); for (const s of [-1, 1]) { P.vidrio([[cx + s * 64, 440], [cx + s * 50, 440], [cx + s * 50, 350], [cx + s * 57, 322], [cx + s * 64, 350]], C.oro); for (let k = 0; k < 4; k++) P.disco(cx + s * (14 + k * 11), 318 + k * 22, 5, C.ambar, { plomo: 1.8 }); } P.lobulos(cx, 390, 19, 3, C.rubi, -PI / 2, { plomo: 2.4 }); P.estrella(cx, 268, 15, 4, C.oro, 0, 0.35, { plomo: 2 });
    } else if (tipo === 1) {
      P.rombos(cx - 80, 240, cx + 80, 1030, 20, 24, l ? [C.azul, C.rubi, C.azul, C.noche] : [C.rubi, C.azul, C.granate, C.azul]);
      for (let k = 0; k < 5; k++) { const y = 955 - k * 132, f = [C.azul, C.rubi][(k + l) % 2]; if (k % 2) P.lobulos(cx, y, 66, 4, C.oro, PI / 4); else P.disco(cx, y, 62, C.oro); P.disco(cx, y, 50, f); const n = 14; for (let i = 0; i < n; i++) { const a = i * 2 * PI / n; g.fillStyle = 'rgba(40,16,0,.55)'; g.beginPath(); g.arc(cx + cos(a) * 56, y + sin(a) * 56, 2.3, 0, 7); g.fill(); } EMBLEMAS[(k * 2 + l * 3 + 1) % 7](P, cx, y, 40); if (k < 4) for (const s of [-1, 1]) { P.lobulos(cx + s * 54, y - 66, 13, 4, C.verde, 0, { plomo: 2 }); P.disco(cx + s * 54, y - 66, 4.5, C.oro, { plomo: 1.4 }); } }
    } else {
      P.rombos(cx - 80, 240, cx + 80, 1030, 26, 34, [C.blanco, [214, 222, 206], C.blanco, [226, 214, 176]]);
      for (let k = 0; k < 7; k++) { const y = 975 - k * 98; for (const s of [-1, 1]) { g.strokeStyle = PLOMO; g.lineWidth = 11; g.beginPath(); g.moveTo(cx, y + 49); g.bezierCurveTo(cx + s * 74, y + 30, cx + s * 74, y - 30, cx, y - 49); g.stroke(); g.strokeStyle = k % 2 ? '#c01020' : '#2350d0'; g.lineWidth = 6; g.stroke(); } for (let i = 0; i < 6; i++) P.hoja(cx, y, 34, i * PI / 3 + PI / 6, i % 2 ? C.hoja : C.verde, 0.34); P.estrella(cx, y, 17, 6, k % 2 ? C.azul : C.rubi, 0, 0.6, { plomo: 2.2 }); P.disco(cx, y, 6.5, C.oro, { plomo: 1.8 }); if (k < 6) P.lobulos(cx, y - 49, 14, 4, C.ambar, PI / 4, { plomo: 2.2 }); }
    }
    orla(P, cx, tipo === 1 ? C.verde : C.rubi, tipo === 2 ? C.verde : C.azul); g.restore(); g.strokeStyle = PLOMO; g.lineWidth = 8; g.stroke(lanceta(P, cx, 0));
  }
  g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineWidth = 2.6; for (let y = 1020 - 124; y > 300; y -= 124) { g.beginPath(); g.moveTo(0, y); g.lineTo(340, y); g.stroke(); } // barras que sujetan los paños
  g.lineWidth = 10; g.strokeStyle = PLOMO; g.stroke(arco); g.restore();
}
function rosetonPintado(P) {
  const { g } = P, R = 508, c = 512, S = 16, en = (r, a) => [c + cos(a) * r, c + sin(a) * r], sector = (r0, r1, a0, a1) => { const p = new Path2D(); p.arc(c, c, r1, a0, a1); p.arc(c, c, r0, a1, a0, true); p.closePath(); return p; };
  P.caja = [0, 0, 1024, 1024]; g.save(); g.beginPath(); g.arc(c, c, R, 0, 7); g.clip(); P.plomo = 5;
  for (let k = 0; k < S * 4; k++) for (let j = 0; j < 9; j++) { const a = k * PI / 32; P.en(...en(R * (0.17 + j * 0.095), a)).vidrio(sector(R * (0.16 + j * 0.094), R * (0.16 + (j + 1) * 0.094), a, a + PI / 32), [C.azul, C.noche, C.azul, C.violeta, C.noche][(k + j) % 5], { plomo: 2.6 }); }
  const petalo = (r0, r1, a, w, col, m = 0) => { const p = new Path2D(), n = (r, d) => [c + cos(a) * r - sin(a) * d, c + sin(a) * r + cos(a) * d]; p.moveTo(...n(r0 + m, 0)); p.quadraticCurveTo(...n(r0 + (r1 - r0) * 0.45, w - m), ...n(r0 + (r1 - r0) * 0.72, w - m)); p.quadraticCurveTo(...n(r1 - m * 0.5, w * 0.72 - m), ...n(r1 - m, 0)); p.quadraticCurveTo(...n(r1 - m * 0.5, -w * 0.72 + m), ...n(r0 + (r1 - r0) * 0.72, -w + m)); p.quadraticCurveTo(...n(r0 + (r1 - r0) * 0.45, -w + m), ...n(r0 + m, 0)); p.closePath(); P.en(...en((r0 + r1) / 2, a)).vidrio(p, col); };
  for (let k = 0; k < S; k++) { const a = k * PI / 8 + PI / 16; petalo(R * 0.43, R * 0.79, a, R * 0.112, C.oro); petalo(R * 0.43, R * 0.79, a, R * 0.112, k % 2 ? C.rubi : C.verde, 11); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const [x, y] = en(R * (0.52 + i * 0.045), a); P.hoja(x, y, 26 + i * 5, a + s * 0.75, k % 2 ? C.ambar : C.blanco, 0.32); } const [x, y] = en(R * 0.68, a); P.disco(x, y, 29, C.azul, { plomo: 4 }); g.save(); g.translate(x, y); g.rotate(a + PI / 2); P.x = P.y = 0; EMBLEMAS[k % 7](P, 0, 0, 24); g.restore(); }
  for (let k = 0; k < S; k++) { const [x, y] = en(R * 0.875, k * PI / 8); P.disco(x, y, R * 0.097, C.oro); P.disco(x, y, R * 0.078, k % 2 ? C.azul : C.rubi); P.lobulos(x, y, R * 0.074, 4, k % 2 ? C.rubi : C.cielo, k * PI / 8, { plomo: 3.4 }); P.disco(x, y, R * 0.024, C.oro, { plomo: 3 }); const [u, v] = en(R * 0.9, k * PI / 8 + PI / 16); P.lobulos(u, v, R * 0.05, 3, C.verde, k * PI / 8 + PI / 16, { plomo: 3 }); }
  for (let k = 0; k < 8; k++) { const a = k * PI / 4 + PI / 8; petalo(R * 0.18, R * 0.44, a, R * 0.098, C.ambar); petalo(R * 0.18, R * 0.44, a, R * 0.098, k % 2 ? C.azul : C.rubi, 10); const [x, y] = en(R * 0.35, a); P.estrella(x, y, 25, 8, C.oro, a, 0.55, { plomo: 3 }); P.disco(x, y, 9, k % 2 ? C.rubi : C.azul, { plomo: 2.4 }); }
  P.disco(c, c, R * 0.185, C.oro); P.disco(c, c, R * 0.15, C.rubi); P.lobulos(c, c, R * 0.15, 8, C.azul, 0, { plomo: 4 }); P.estrella(c, c, R * 0.095, 8, C.blanco, 0, 0.6, { plomo: 3.4 }); P.disco(c, c, R * 0.034, C.oro, { plomo: 3 });
  g.strokeStyle = PLOMO; for (const r of [0.185, 0.44, 0.785]) { g.lineWidth = 8; g.beginPath(); g.arc(c, c, R * r, 0, 7); g.stroke(); } for (let k = 0; k < S; k++) { const a = k * PI / 8; g.lineWidth = 7; g.beginPath(); g.moveTo(...en(R * (k % 2 ? 0.44 : 0.185), a)); g.lineTo(...en(R * 0.785, a)); g.stroke(); } g.restore();
}
let lienzo = null;
export function pintarVidrieras(lado = 1024) {
  if (lienzo && lienzo.height >= lado) return lienzo;
  const cv = document.createElement('canvas'); cv.width = lado * 2; cv.height = lado; const g = cv.getContext('2d'), k = lado / 1024, rnd = azar(77); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  for (let v = 0; v < VENTANAS; v++) { g.setTransform(k, 0, 0, k, (v * 341.33 + 0.67) * k, 2 * k); ventanaPintada(new Pintor(g, rnd), v); }
  g.setTransform(k, 0, 0, k, 1024 * k, 0); rosetonPintado(new Pintor(g, rnd));
  // siglos de polvo, burbujas y rayas del vidrio
  g.setTransform(k, 0, 0, k, 0, 0); for (let i = 0; i < 5200; i++) { const x = rnd() * 2048, y = rnd() * 1024, r = 0.5 + rnd() * rnd() * 2.2; g.fillStyle = rnd() < 0.62 ? `rgba(12,8,4,${0.12 + rnd() * 0.25})` : `rgba(255,255,255,${0.06 + rnd() * 0.16})`; g.beginPath(); g.ellipse(x, y, r, r * (1 + rnd()), rnd() * 3, 0, 7); g.fill(); }
  return (lienzo = cv);
}

// --- cristal, resplandor y manchas de luz -------------------------------
const FIN = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', NIEBLA = 'exp(-uDensidad * uDensidad * vZ * vZ)';
export class Vidrieras {
  constructor(comunes, estilo, { lado = 1024 } = {}) {
    this.textura = new THREE.CanvasTexture(pintarVidrieras(lado)); this.textura.colorSpace = THREE.SRGBColorSpace; this.textura.anisotropy = 8; this.textura.wrapS = this.textura.wrapT = THREE.ClampToEdgeWrapping;
    const t = estilo.colores.cristal, m = Math.max(...t), tono = new THREE.Vector3(...t.map(v => 0.62 + 0.38 * v / m)); this.uniforms = { ...comunes, uVidrio: { value: this.textura }, uCielo: { value: tono }, uSol: { value: new THREE.Vector3(0, -1, 0) } };
    this.cristal = new THREE.ShaderMaterial({ name: 'mazmorra-cristal', uniforms: this.uniforms, defines: { DITHERING: '' },
      vertexShader: /* glsl */`attribute vec3 aLuz; varying vec2 vUv; varying vec3 vP, vN, vLuz; varying float vZ; uniform vec3 uOrigen;
void main() { vUv = uv; vLuz = aLuz; vec4 p = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vP = p.xyz - uOrigen; vec4 v = viewMatrix * p; vZ = -v.z; gl_Position = projectionMatrix * v; }`,
      fragmentShader: /* glsl */`precision highp float; uniform sampler2D uVidrio; uniform vec3 uCielo, uSol, uOjo, uNiebla, uFarolPos, uFarolColor; uniform float uDensidad, uTiempo, uFarolAlcance; varying vec2 vUv; varying vec3 vP, vN, vLuz; varying float vZ;
#include <common>
#include <dithering_pars_fragment>
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float r2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec3 N = normalize(vN), T = normalize(vec3(N.z, 0.0, -N.x)), D = normalize(vP - uOjo); vec2 q = vec2(dot(vP, T), vP.y);
  // el vidrio soplado no es plano: cada zona desvía un poco lo que se ve a su través
  vec2 o = vec2(r2(q * 7.0) + 0.5 * r2(q * 17.0), r2(q * 7.0 + 31.0) + 0.5 * r2(q * 17.0 + 9.0)) - 0.75;
  vec3 c = texture2D(uVidrio, vUv + o * 0.0011).rgb; float claro = max(c.r, max(c.g, c.b)), cos1 = max(0.25, abs(dot(D, N)));
  c = pow(c, vec3(mix(1.12, 1.5, clamp((1.0 / cos1 - 1.0) * 0.5, 0.0, 1.0)))); // de lado hay más vidrio que atravesar
  // lo de fuera: cielo con nubes, a varios metros por detrás; se desplaza al caminar
  vec2 f = q + vec2(dot(D, T), D.y) / cos1 * 7.0 + o * 1.6; float nube = r2(f * 0.32) * 0.6 + r2(f * 0.8 + 5.0) * 0.4;
  float cielo = mix(0.5, 1.35, smoothstep(0.25, 0.75, nube)) * (0.8 + 0.25 * smoothstep(-0.4, 0.8, D.y)); float sol = pow(max(dot(D, -uSol), 0.0), 7.0);
  vec3 col = c * uCielo * (cielo * 1.75 + sol * 2.2) + c * c * sol * 0.8;
  // brillo de las velas y del farol en la cara de dentro, y plomo mate
  vec3 n = normalize(N + (T * o.x + vec3(0.0, 1.0, 0.0) * o.y) * 0.22), F = uFarolPos - vP; float df = length(F), fres = 0.04 + 0.5 * pow(1.0 - cos1, 5.0), plomo = 1.0 - smoothstep(0.004, 0.05, claro);
  col += vLuz * (fres * (0.5 + o.x) * (1.0 - plomo) + 0.035 * plomo); col += uFarolColor * pow(max(dot(n, normalize(F / df - D)), 0.0), 60.0) * max(0.0, 1.0 - df / uFarolAlcance) * 0.5;
  gl_FragColor = vec4(mix(uNiebla, col, ${NIEBLA}), 1.0);
  ${FIN}#include <dithering_fragment>
}` });
    // aire que se ilumina delante de la ventana: la misma vidriera, muy borrosa y algo más grande
    this.resplandor = new THREE.ShaderMaterial({ name: 'mazmorra-resplandor', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.uniforms,
      vertexShader: 'attribute vec2 aSitio; varying vec2 vUv, vS; varying float vZ; void main(){ vUv = uv; vS = aSitio; vec4 v = modelViewMatrix * vec4(position, 1.0); vZ = -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: `precision highp float; uniform sampler2D uVidrio; uniform vec3 uCielo; uniform float uDensidad; varying vec2 vUv, vS; varying float vZ;
void main(){ vec2 d = max(abs(vS) - vec2(0.45), 0.0) / 0.55; float m = max(0.0, 1.0 - length(d)); m *= m; gl_FragColor = vec4(texture2D(uVidrio, vUv, 5.5).rgb * uCielo * m * 0.22 * ${NIEBLA} * smoothstep(0.5, 5.0, vZ), 1.0);
${FIN}}` });
    // mancha de colores en el suelo: multiplica lo que ya hay pintado, así se ven la piedra y la alfombra debajo
    this.mancha = new THREE.ShaderMaterial({ name: 'mazmorra-mancha', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, uniforms: this.uniforms,
      vertexShader: 'attribute float aFuerza; varying vec2 vUv; varying float vZ, vF; void main(){ vUv = uv; vF = aFuerza; vec4 v = modelViewMatrix * vec4(position, 1.0); vZ = -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: `precision highp float; uniform sampler2D uVidrio; uniform vec3 uCielo; uniform float uDensidad, uTiempo; varying vec2 vUv; varying float vZ, vF;
void main(){ vec3 c = (texture2D(uVidrio, vUv, 2.2).rgb + texture2D(uVidrio, vUv + vec2(0.0016, 0.003), 2.2).rgb + texture2D(uVidrio, vUv - vec2(0.0016, 0.003), 2.2).rgb) / 3.0;
gl_FragColor = vec4(pow(c, vec3(0.8)) * uCielo * vF * (0.93 + 0.07 * sin(uTiempo * 0.4)) * ${NIEBLA}, 1.0); }` });
    this.lista = [this.cristal, this.resplandor, this.mancha]; this.tono = tono.clone();
  }
  // Cuánta luz entra de fuera: 0 noche cerrada, 1 lo normal. En un juego: maz.vidrieras.brillo(k)
  brillo(k) { this.uniforms.uCielo.value.copy(this.tono).multiplyScalar(k); }
  // `ventanas`: [{ x, y, z, r, a, alto, trozo, sol: [dx, dy, dz] | null }], con (x, y, z) en el centro de abajo y `suelo` la altura del piso
  resplandores(ventanas) {
    const pos = [], uv = [], sitio = [], idx = [];
    for (const v of ventanas) { const g = v.r * PI / 180, X = [cos(g), -sin(g)], N = [sin(g), cos(g)], m = 0.8, n = pos.length / 3, H = v.alto / 2, L = v.a + H * m * 0.6, A = H * (1 + m * 0.5); for (const sy of [-1, 1]) for (const sx of [-1, 1]) { pos.push(v.x + X[0] * sx * L + N[0] * 0.75, v.y + H + sy * A, v.z + X[1] * sx * L + N[1] * 0.75); sitio.push(sx, sy); const c = max(-1, min(1, sx * L / v.a)), h = max(-1, min(1, sy * A / H)); uv.push((v.trozo.u0 + v.trozo.u1) / 2 + c * (v.trozo.u1 - v.trozo.u0) * 0.36, (v.trozo.v0 + v.trozo.v1) / 2 + h * (v.trozo.v1 - v.trozo.v0) * 0.36); } idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
    return this._malla({ position: [pos, 3], uv: [uv, 2], aSitio: [sitio, 2] }, idx, this.resplandor, 4);
  }
  manchas(ventanas, suelo) {
    const pos = [], uv = [], f = [], idx = [];
    for (const v of ventanas) { if (!v.sol) continue; const g = v.r * PI / 180, X = [cos(g), -sin(g)], n = pos.length / 3; for (const [sx, k] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const y = v.y + v.alto * k, t = (y - suelo) / -v.sol[1]; pos.push(v.x + X[0] * sx * v.a + v.sol[0] * t, suelo + 0.05, v.z + X[1] * sx * v.a + v.sol[2] * t); uv.push(sx < 0 ? v.trozo.u0 : v.trozo.u1, k ? v.trozo.v1 : v.trozo.v0); f.push(v.fuerza || 3); } idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
    const m = this._malla({ position: [pos, 3], uv: [uv, 2], aFuerza: [f, 1] }, idx, this.mancha, 2); return m;
  }
  _malla(at, idx, mat, orden) { const g = new THREE.BufferGeometry(); for (const [k, [v, n]] of Object.entries(at)) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(idx); g.computeBoundingSphere(); mat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mat); m.renderOrder = orden; m.name = mat.name; m.matrixAutoUpdate = false; return m; }
  soltar() { for (const m of this.lista) m.dispose(); this.textura.dispose(); }
}
