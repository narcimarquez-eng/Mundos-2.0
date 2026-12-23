// Mando en primera persona: teclado y ratón, o dos pulgares (izquierdo anda, derecho mira).
export class Controles {
  constructor(vista, palanca, usar) {
    this.rumbo = 0; this.alza = 0; this.activo = false; this.teclas = new Set(); this.palanca = palanca; this.anda = null; this.mira = null; this.x = this.y = 0;
    addEventListener('keydown', e => { if (!this.activo || /INPUT|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (k === 'e' && !e.repeat) usar(); if (k.startsWith('arrow') || k === ' ') e.preventDefault(); this.teclas.add(k); });
    addEventListener('keyup', e => this.teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => this.soltar());
    vista.addEventListener('pointerdown', e => {
      if (!this.activo) return; try { vista.setPointerCapture(e.pointerId); } catch (err) { /* ya soltado */ }
      if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && !this.anda) { this.anda = { id: e.pointerId, x: e.clientX, y: e.clientY }; palanca.hidden = false; palanca.style.left = e.clientX + 'px'; palanca.style.top = e.clientY + 'px'; this._palo(0, 0); }
      else if (!this.mira) this.mira = { id: e.pointerId, x: e.clientX, y: e.clientY, s: e.pointerType === 'mouse' ? 0.0042 : 0.0062 };
    });
    vista.addEventListener('pointermove', e => {
      if (this.anda && e.pointerId === this.anda.id) this._palo(e.clientX - this.anda.x, e.clientY - this.anda.y);
      else if (this.mira && e.pointerId === this.mira.id) { const m = this.mira; this.rumbo -= (e.clientX - m.x) * m.s; this.alza = Math.max(-1.3, Math.min(1.3, this.alza - (e.clientY - m.y) * m.s)); m.x = e.clientX; m.y = e.clientY; }
    });
    const fin = e => { if (this.anda && e.pointerId === this.anda.id) { this.anda = null; this.x = this.y = 0; palanca.hidden = true; } if (this.mira && e.pointerId === this.mira.id) this.mira = null; };
    vista.addEventListener('pointerup', fin); vista.addEventListener('pointercancel', fin); vista.addEventListener('contextmenu', e => e.preventDefault());
  }
  _palo(dx, dy) { const d = Math.hypot(dx, dy), t = Math.min(1, d / 52), n = d || 1; this.x = dx / n * t; this.y = -dy / n * t; this.palanca.firstElementChild.style.transform = `translate(${dx / n * t * 52}px, ${dy / n * t * 52}px)`; }
  soltar() { this.teclas.clear(); this.anda = this.mira = null; this.x = this.y = 0; this.palanca.hidden = true; }
  // { x: a la derecha, y: adelante, corre }
  leer() {
    const t = (...k) => (k.some(q => this.teclas.has(q)) ? 1 : 0); let x = this.x + t('d', 'arrowright') - t('a', 'arrowleft'), y = this.y + t('w', 'arrowup') - t('s', 'arrowdown'); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y, corre: this.teclas.has('shift') || (this.anda && l > 0.96) };
  }
}
