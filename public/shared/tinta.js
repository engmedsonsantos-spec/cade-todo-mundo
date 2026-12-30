// Borrou Tudo: regras, malha pintada e voo da tinta.
import { buildMap, rayBox } from './world.js';
export const TI = { corpo: { r: .26, h: 1.7 }, anda: 4, devagar: 2.3, desliza: 7, vel: 13, g: 10, alcance: 9.5, cad: 170, custo: 3.4, raio: .78, vida: 3, tempo: 120, cel: .25 };
export class Malha { // cada célula do chão guarda de quem é (0 = ninguém)
  constructor(w) { const c = TI.cel, d = w.def; this.W = Math.round(d.w / c); this.H = Math.round(d.d / c); this.x0 = -d.w / 2; this.z0 = -d.d / 2; this.dono = new Uint8Array(this.W * this.H); this.vale = new Uint8Array(this.W * this.H).fill(1); this.total = 0; this.n = [0, 0, 0, 0, 0]; const S = w.solids.filter(s => s.y0 < .1 && s.y1 > .1); for (let j = 0; j < this.H; j++) for (let i = 0; i < this.W; i++) { const x = this.x0 + (i + .5) * c, z = this.z0 + (j + .5) * c; if (S.some(s => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1)) this.vale[j * this.W + i] = 0; else this.total++; } }
  em(x, z) { const i = Math.floor((x - this.x0) / TI.cel), j = Math.floor((z - this.z0) / TI.cel); return i < 0 || j < 0 || i >= this.W || j >= this.H ? 0 : this.dono[j * this.W + i]; }
  pinta(x, z, r, c, s) { const k = TI.cel, a = Math.ceil(r * 1.2 / k), ci = Math.floor((x - this.x0) / k), cj = Math.floor((z - this.z0) / k); for (let j = cj - a; j <= cj + a; j++) for (let i = ci - a; i <= ci + a; i++) { if (i < 0 || j < 0 || i >= this.W || j >= this.H) continue; const q = j * this.W + i, dx = this.x0 + (i + .5) * k - x, dz = this.z0 + (j + .5) * k - z; if (!this.vale[q] || Math.hypot(dx, dz) > r * borda(Math.atan2(dz, dx), s)) continue; const o = this.dono[q]; if (o === c) continue; this.n[o]--; this.n[c]++; this.dono[q] = c; } }
  pct() { return [1, 2, 3, 4].map(c => this.n[c] / this.total * 100); }
}
export const borda = (a, s) => .88 + .1 * Math.sin(a * 5 + s) + .07 * Math.sin(a * 9 + s * 2.3); // contorno irregular da mancha
export function mira(p, alvo) { // saída da tinta e velocidade para cair no alvo
  const r = Math.atan2(alvo[0] - p.x, alvo[2] - p.z), o = [p.x + Math.sin(r) * .45, p.y + 1.25, p.z + Math.cos(r) * .45]; let d = [alvo[0] - o[0], alvo[1] - o[1], alvo[2] - o[2]], l = Math.hypot(d[0], d[2]) || .01; if (l > TI.alcance) d = d.map(v => v * TI.alcance / l); l = Math.min(l, TI.alcance); const T = Math.max(.12, Math.hypot(...d) / TI.vel); return { o, v: [d[0] / T, d[1] / T + TI.g * T / 2, d[2] / T], r };
}
export const noAr = (o, v, t) => [o[0] + v[0] * t, o[1] + v[1] * t - TI.g * t * t / 2, o[2] + v[2] * t];
export function bate(a, b, solids) { // trecho a→b encosta em algum sólido? devolve o ponto
  const d = { x: b[0] - a[0], y: b[1] - a[1], z: b[2] - a[2] }, l = Math.hypot(d.x, d.y, d.z) || 1e-6; d.x /= l; d.y /= l; d.z /= l; let t = Infinity; const o = { x: a[0], y: a[1], z: a[2] }; for (const s of solids) t = Math.min(t, rayBox(o, d, s)); return t <= l ? [a[0] + d.x * t, a[1] + d.y * t, a[2] + d.z * t] : null;
}
export { buildMap };
