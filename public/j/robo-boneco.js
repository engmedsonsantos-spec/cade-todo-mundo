// Os robôs: 5 lotes instanciados, todos iguais de propósito.
import { T, pecas, Lote } from '/cena.js';
const W = '#eef1f0', D = '#2b313c', A = '#ff8a2b', G = '#aeb9bf';
const mx = (x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));
export const geoCabeca = () => pecas(p => { p.box(.4, .34, .36, W); p.box(.33, .17, .02, D, 0, .01, .185); for (const i of [-1, 1]) { p.box(.06, .075, .01, '#58e0ff', i * .075, .01, .198); p.box(.04, .13, .13, A, i * .215, 0, 0); } p.cil(.012, .012, .14, G, 0, .24, 0); p.bola(.035, A, 0, .33, 0); });
export class Robos {
  constructor(C, max = 40) {
    this.tronco = new Lote(C, pecas(p => { p.box(.44, .46, .28, W, 0, 1, 0); p.box(.45, .07, .29, A, 0, .8, 0); p.box(.22, .17, .02, D, 0, 1.06, .145); ['#58c4dd', '#ffcf33', '#35c46a'].forEach((c, i) => p.box(.035, .035, .01, c, (i - 1) * .055, 1.06, .158)); p.box(.26, .3, .1, G, 0, 1.02, -.18); p.cil(.05, .05, .07, G, 0, 1.265, 0); }), max);
    this.cab = new Lote(C, geoCabeca(), max);
    this.perna = new Lote(C, pecas(p => { p.box(.13, .36, .15, G, 0, -.2, 0); p.box(.16, .34, .18, W, 0, -.52, 0); p.box(.18, .09, .27, D, 0, -.72, .04); }), max * 2);
    this.braco = new Lote(C, pecas(p => { p.box(.13, .14, .15, A, 0, -.03, 0); p.box(.1, .24, .11, G, 0, -.2, 0); p.box(.13, .22, .14, W, 0, -.42, 0); }), max * 2);
    this.lotes = [this.tronco, this.cab, this.perna, this.braco];
  }
  zera() { for (const l of this.lotes) l.zera(); } pronto() { for (const l of this.lotes) l.pronto(); }
  poe(id, x, z, r, a, t) { // 0 parado, 1 anda, 2 trabalha, 3 corre, 5 zonzo
    const f = t + id * .73, R = mx(x, 0, z, 0, r), m = b => new T.Matrix4().multiplyMatrices(R, b), v = a === 1 ? 7.5 : a === 3 ? 14 : 0, s = v ? Math.sin(f * v) * (a === 3 ? .8 : .45) : 0; this.tronco.poe(m(mx(0, v ? Math.abs(Math.cos(f * v)) * .015 : 0, 0, a === 3 ? .1 : 0)));
    this.cab.poe(m(mx(0, 1.46, a === 3 ? .13 : 0, a === 2 ? .22 : 0, a === 5 ? f * 14 : a === 0 ? Math.sin(f * .8) * Math.sin(f * .31) * .8 : 0, a === 5 ? Math.sin(f * 20) * .12 : 0)));
    for (const i of [-1, 1]) { this.perna.poe(m(mx(i * .11, .77, 0, i * s))); this.braco.poe(m(mx(i * .28, 1.18, a === 3 ? .1 : 0, a === 2 ? -1.15 + Math.sin(f * 6 + i) * .22 : -i * s * .9, 0, i * .06))); }
  }
}
