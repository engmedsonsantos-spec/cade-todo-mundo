// Física do pombo: formas de verdade dos objetos, busca rápida de vizinhos e movimento que não atravessa nada.
import { rayBox } from './world.js';
import { FORMAS } from './formas.js';
export const CORPO = { r: .2, h: .44, pe: .11 }; // corpo contra paredes e móveis, pé para pousar em coisas finas
export function forma(tipo, x, y, z, r, k = 1) { // caixas de um objeto pronto, já giradas
  const c = Math.cos(r), n = Math.sin(r), ac = Math.abs(c), an = Math.abs(n); return FORMAS[tipo].map(([a, b, y0, y1, d, e]) => { const mx = (a + b) / 2 * k, mz = (d + e) / 2 * k, hx = (b - a) / 2 * k, hz = (e - d) / 2 * k, X = x + mx * c + mz * n, Z = z - mx * n + mz * c, w = hx * ac + hz * an, q = hx * an + hz * ac; return { x0: X - w, x1: X + w, y0: y + y0 * k, y1: y + y1 * k, z0: Z - q, z1: Z + q }; });
}
export class Espaco { // sólidos separados em quadrados do chão, para olhar só o que está perto
  constructor(S, t = 1.4) { this.S = S; this.t = t; this.m = new Map(); this.n = 0; this.v = new Map(); for (const s of S) { s.i = this.n++; for (let i = Math.floor((s.x0 - .3) / t); i <= Math.floor((s.x1 + .3) / t); i++) for (let j = Math.floor((s.z0 - .3) / t); j <= Math.floor((s.z1 + .3) / t); j++) { const k = i * 4096 + j; if (!this.m.has(k)) this.m.set(k, []); this.m.get(k).push(s); } } }
  perto(x, z) { return this.m.get(Math.floor(x / this.t) * 4096 + Math.floor(z / this.t)) || VAZIO; } // vale para corpos de até 30 cm de raio
  tapado(x, y, z, r = CORPO.r, h = CORPO.h) { for (const s of this.perto(x, z)) if (x + r > s.x0 + .001 && x - r < s.x1 - .001 && z + r > s.z0 + .001 && z - r < s.z1 - .001 && y + h > s.y0 + .001 && y < s.y1 - .001) return true; return false; }
  chao(x, y, z, pe = CORPO.pe) { let c = 0; for (const s of this.perto(x, z)) if (s.y1 <= y && s.y1 > c && x + pe > s.x0 && x - pe < s.x1 && z + pe > s.z0 && z - pe < s.z1) c = s.y1; return c; }
  raio(o, d, tm = 0) { let t = Infinity; for (const s of this.S) t = Math.min(t, rayBox(o, d, s, tm)); return t; }
}
const VAZIO = [];
const bate = (p, s, sobe) => p.x + CORPO.r > s.x0 && p.x - CORPO.r < s.x1 && p.z + CORPO.r > s.z0 && p.z - CORPO.r < s.z1 && p.y + CORPO.h > s.y0 + .002 && s.y1 > p.y + sobe;
export function anda(p, vx, vz, dt, E) { // p: { x, y, z, vy, ground }
  const sobe = p.ground ? .22 : .06;
  for (const [k, v] of [['x', vx], ['z', vz]]) { if (!v) continue; const era = p[k], antes = E.perto(p.x, p.z).filter(s => bate(p, s, sobe)); p[k] += v * dt; for (const s of E.perto(p.x, p.z)) if (bate(p, s, sobe) && !antes.includes(s)) { p[k] = era; break; } }
  // se algo ficou por dentro (caiu rente a uma parede, por exemplo), empurra para fora pelo lado mais curto
  for (const s of E.perto(p.x, p.z)) if (bate(p, s, sobe)) { const l = [[p.x + CORPO.r - s.x0, -1, 0], [s.x1 - p.x + CORPO.r, 1, 0], [p.z + CORPO.r - s.z0, 0, -1], [s.z1 - p.z + CORPO.r, 0, 1]].sort((a, b) => a[0] - b[0]); for (const [f, a, b] of l) { const m = Math.min(f + .001, Math.max(.004, dt * 3.2)), q = { x: p.x + a * m, y: p.y, z: p.z + b * m }; if (E.perto(q.x, q.z).some(o => o !== s && bate(q, o, sobe) && !bate(p, o, sobe))) continue; p.x = q.x; p.z = q.z; break; } }
  p.vy -= 14 * dt; let ny = p.y + p.vy * dt; const c = E.chao(p.x, p.y + sobe + .001, p.z); p.ground = false;
  if (p.vy > 0) for (const s of E.perto(p.x, p.z)) if (s.y0 >= p.y + CORPO.h - .03 && ny + CORPO.h > s.y0 && p.x + CORPO.pe > s.x0 && p.x - CORPO.pe < s.x1 && p.z + CORPO.pe > s.z0 && p.z - CORPO.pe < s.z1) { ny = Math.min(ny, s.y0 - CORPO.h - .002); p.vy = 0; }
  // vão apertado demais para o corpo: em vez de entalar lá dentro, fica em cima
  if (p.vy <= 0) for (const s of E.perto(p.x, p.z)) if (s.y1 <= p.y + .02 && s.y1 > ny + .06 && s.y1 > c && p.x + CORPO.r > s.x0 && p.x - CORPO.r < s.x1 && p.z + CORPO.r > s.z0 && p.z - CORPO.r < s.z1) { const f = [[s.x0 - CORPO.r - .002, p.z], [s.x1 + CORPO.r + .002, p.z], [p.x, s.z0 - CORPO.r - .002], [p.x, s.z1 + CORPO.r + .002]].filter(([x, z]) => Math.abs(x - p.x) + Math.abs(z - p.z) < CORPO.r); if (!f.some(([x, z]) => !E.tapado(x, ny + .02, z))) { ny = s.y1; p.vy = 0; p.ground = true; } }
  if (p.vy <= 0 && ny <= c) { ny = c; p.vy = 0; p.ground = true; } p.y = Math.max(0, ny);
}
export function solta(p, E) { for (let d = 0; d < 2.5; d += .1) for (let k = 0; k < 16; k++) { const x = p.x + Math.cos(k * .3927) * d, z = p.z + Math.sin(k * .3927) * d; if (!E.tapado(x, p.y, z)) { p.x = x; p.z = z; return; } } }
export function caminhoLivre(E, a, b, n = 8) { for (let i = 1; i < n; i++) if (E.tapado(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, a.z + (b.z - a.z) * i / n, .15, .36)) return false; return true; }
