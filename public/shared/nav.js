// Caminhos para os personagens do computador: malha de células livres e campos de distância.
import { blocked } from './world.js';
export class Nav {
  constructor(w, d, solids, r = .26, c = .3) {
    this.c = c; this.x0 = -w / 2; this.z0 = -d / 2; this.w = Math.ceil(w / c); this.h = Math.ceil(d / c); this.ok = new Uint8Array(this.w * this.h); const S = solids.filter(s => s.y0 < 1.6 && s.y1 > .05), b = { r, h: 1.6 };
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (!blocked({ x: this.x0 + (i + .5) * c, y: 0, z: this.z0 + (j + .5) * c }, b, S)) this.ok[j * this.w + i] = 1;
    let best = null; const seen = new Uint8Array(this.ok.length); // fica só com a maior área ligada
    for (let k = 0; k < this.ok.length; k++) if (this.ok[k] && !seen[k]) { const l = [k]; seen[k] = 1; for (let q = 0; q < l.length; q++) for (const n of this.viz(l[q])) if (!seen[n]) { seen[n] = 1; l.push(n); } if (!best || l.length > best.length) best = l; }
    this.ok.fill(0); for (const k of best) this.ok[k] = 1; this.livres = best;
  }
  viz(k) { const { w, h, ok } = this, i = k % w, j = k / w | 0, r = []; const f = (a, b) => a >= 0 && b >= 0 && a < w && b < h && ok[b * w + a]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (f(i + a, j + b)) r.push(k + a + b * w); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (f(i + a, j) && f(i, j + b) && f(i + a, j + b)) r.push(k + a + b * w); return r; }
  cel(x, z) { const i = Math.floor((x - this.x0) / this.c), j = Math.floor((z - this.z0) / this.c); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i; }
  pos(k) { return { x: this.x0 + (k % this.w + .5) * this.c, z: this.z0 + ((k / this.w | 0) + .5) * this.c }; }
  livre(x, z) { const k = this.cel(x, z); return k >= 0 && this.ok[k] === 1; }
  perto(x, z, max = 6) { const k = this.cel(x, z); if (k >= 0 && this.ok[k]) return k; let b = -1, d = max * this.c; for (let j = -max; j <= max; j++) for (let i = -max; i <= max; i++) { const q = this.cel(x + i * this.c, z + j * this.c); if (q < 0 || !this.ok[q]) continue; const l = Math.hypot(i, j) * this.c; if (l < d) { d = l; b = q; } } return b; }
  sorteia() { return this.pos(this.livres[Math.random() * this.livres.length | 0]); }
  campo(x, z) { const a = this.perto(x, z); if (a < 0) return null; const D = new Int16Array(this.ok.length).fill(-1); D[a] = 0; const l = [a]; for (let q = 0; q < l.length; q++) for (const n of this.viz(l[q])) if (D[n] < 0) { D[n] = D[l[q]] + 1; l.push(n); } return D; }
  reta(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / (this.c * .5)); for (let i = 1; i <= n; i++) if (!this.livre(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; }
  rumo(D, x, z, n = 12) { let k = this.perto(x, z); if (k < 0 || D[k] < 0) return null; let r = this.pos(k); for (let i = 0; i < n && D[k] > 0; i++) { let b = k; for (const v of this.viz(k)) if (D[v] >= 0 && D[v] < D[b]) b = v; if (b === k) break; k = b; const p = this.pos(k); if (i && !this.reta({ x, z }, p)) break; r = p; } return r; }
}
