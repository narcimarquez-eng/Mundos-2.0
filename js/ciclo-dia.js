// Día y noche para un juego: hace avanzar la hora de Escena3D poco a poco y sin tirones.
//   const ciclo = new CicloDia(escena, { hora: 14 });  ciclo.actualizar(dt); // cada fotograma
//   ciclo.esNoche, ciclo.hora, ciclo.ponerHora(6.5), ciclo.activo = false (cuando manda otra atmósfera)
export class CicloDia {
  // minutosDia / minutosNoche: lo que duran jugando. luna: luz de luna (esc.ambiente.luna, 0–2)
  constructor(escena, o = {}) {
    this.escena = escena;
    this.amanecer = o.amanecer == null ? 6 : o.amanecer; this.anochecer = o.anochecer == null ? 19 : o.anochecer;
    this.minutosDia = o.minutosDia || 14; this.minutosNoche = o.minutosNoche || 7;
    this.cada = o.cada || 2; // s entre un movimiento del sol y el siguiente
    this.luna = o.luna == null ? 1 : o.luna;
    this.hora = o.hora == null ? 14 : o.hora; this.activo = true; this._t = 0;
  }

  get esNoche() { return this.hora >= this.anochecer || this.hora < this.amanecer; }

  // horas de juego por segundo real
  get ritmo() { const dia = this.anochecer - this.amanecer; return this.esNoche ? (24 - dia) / (this.minutosNoche * 60) : dia / (this.minutosDia * 60); }

  ponerHora(h) { this.hora = ((h % 24) + 24) % 24; this._t = 0; this._aplicar(); }

  _aplicar(suave) {
    const e = this.escena;
    if (e.esc && e.esc.ambiente) e.esc.ambiente.luna = this.luna;
    e.setHora(this.hora, { suave });
  }

  actualizar(dt) {
    if (!this.activo) return;
    this.hora = (this.hora + dt * this.ritmo) % 24;
    this._t += dt;
    if (this._t >= this.cada) { this._t = 0; this._aplicar(true); }
  }
}
