// Hora do Rush: pistas, obstáculos e movimento, iguais no servidor e no navegador. Os obstáculos dependem só do relógio da rodada.
export const R = { r: .36, h: 1.5, v: 6.3, pulo: 8.4, g: 22, passo: .36, merg: 9.5, queda: .62 };
const PI2 = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sorte = q => () => (q = (q * 16807) % 2147483647) / 2147483647, sgn = v => v < 0 ? -1 : 1;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/* ---------- posição dos obstáculos em um instante ---------- */
const desde = (d, t) => d.ini == null ? t : Math.max(0, t - d.ini);
export const angulo = (d, t) => { t = desde(d, t); return d.fase + d.om * t + (d.ac || 0) * t * t / 2; };
export const giro = (d, t) => d.ini != null && t < d.ini ? 0 : d.om + (d.ac || 0) * desde(d, t);
export function onda(d, t) { const f = PI2 * t / d.per + d.fase, s = Math.sin(f); return d.q ? clamp(s * 3, -1, 1) : s; }
export function caixaMov(d, t) { const v = onda(d, t) * d.amp, u = (onda(d, t + .02) * d.amp - v) / .02, b = { x: d.x, y: d.y, z: d.z, vx: 0, vy: 0, vz: 0 }; b[d.eixo] += v; b['v' + d.eixo] = u; return b; }
export function alturaCarimbo(d, t) { const u = ((t + d.fase) % d.per + d.per) % d.per / d.per; return u < .5 ? d.alto : u < .56 ? d.alto * (1 - ((u - .5) / .06) ** 2) : u < .74 ? 0 : d.alto * (u - .74) / .26; }
export function bolaPendulo(d, t) { const f = PI2 * t / d.per + d.fase, a = d.amp * Math.sin(f), w = d.amp * PI2 / d.per * Math.cos(f); return { x: d.x + Math.sin(a) * d.L, y: d.y - Math.cos(a) * d.L, z: d.z, v: w * d.L * Math.cos(a), a }; }
export function bolaRola(d, t) { if (d.ini) { t -= d.ini; if (t + d.fase < 0) return { x: d.x0, y: -90, z: d.z0, u: 0, vx: 0, vz: 0 }; } const n = (t + d.fase) / d.per, u = n - Math.floor(n), x = d.x0 + (d.x1 - d.x0) * u, z = d.z0 + (d.z1 - d.z0) * u, y = d.y0 + (d.y1 - d.y0) * u + d.r; return { x, y, z, u, vx: (d.x1 - d.x0) / d.per, vz: (d.z1 - d.z0) / d.per }; }
export function muralha(d, t) { const n = (t + d.fase) / d.per + (d.ac || 0) * t * t, k = Math.floor(n), u = n - k; return { p: d.a + (d.b - d.a) * u, k, vao: d.vaos[((k % d.vaos.length) + d.vaos.length) % d.vaos.length], v: (d.b - d.a) * (1 / d.per + 2 * (d.ac || 0) * t) }; }
// quadros do calendário: piscam e somem em ondas cada vez mais rápidas. 0 firme, 1 avisando, 2 sumido
export function dia(M, i, t) { t -= 4; if (t < 0) return 0; let k = 0, T = 5.2; while (t > T && k < 60) { t -= T; k++; T = Math.max(2.6, 5.2 - k * .22); } const q = Math.min(.88, (.38 + k * .05)), h = Math.sin((i + 1) * 12.9898 + (k + 1) * 78.233 + M.seed) * 43758.5453; if (h - Math.floor(h) > q) return 0; return t < T * .45 ? 1 : t < T * .82 ? 2 : 0; }
export const cafe = (M, t) => M.sobe ? M.sobe.y + Math.max(0, t - M.sobe.ini) * M.sobe.v : -1e9;

/* ---------- construção ---------- */
const COR = { a: ['#ffe3a3', '#ffd67d'], b: ['#bfe6f7', '#a5daf0'], c: ['#ffc6d6', '#ffb1c6'], d: ['#c9efd2', '#b0e4bd'], e: ['#dccbf5', '#cbb6ef'], f: ['#ffd9b8', '#ffc798'], g: ['#e9edf2', '#d7dee6'] }, FORTE = { a: '#ff9a1f', b: '#2f7de1', c: '#d9467a', d: '#17a673', e: '#8a4fd0', f: '#e8602a', g: '#5b6b80' };
class Obra {
  constructor(seed) { this.z = 0; this.y = 0; this.x = 0; this.w = 12; this.c = 'a'; this.plats = []; this.rampas = []; this.dyn = []; this.cps = []; this.rota = []; this.falsas = []; this.dec = []; this.R = sorte(seed + 11); }
  rnd(a = 1, b) { return b == null ? this.R() * a : a + this.R() * (b - a); }
  cor(c) { this.c = c; return this; }
  p(x, z, w, d, y, m = {}) { const o = { x, z, w, d, y, h: 1.2, cor: FORTE[this.c], tx: COR[this.c], ...m }; this.plats.push(o); return o; }
  cx(x, z, w, d, h, cor, m = {}) { return this.p(x, z, w, d, (m.base ?? this.y) + h, { h, cor, tx: null, obst: 1, ...m }); }
  piso(d, m = {}) { const o = this.p(this.x, this.z + d / 2, m.w || this.w, d, this.y, { borda: 1, ...m }); this.z += d; return o; }
  cp() { this.piso(3.4, { w: Math.min(this.w, 12) }); this.cps.push({ x: this.x, y: this.y, z: this.z - 1.7 }); return this.via(this.z - .9, 3); }
  via(z, f = this.w / 2 - 1.4, x = this.x) { this.rota.push([[x, z, f]]); return this; } alt(...l) { this.rota.push(l); return this; }
  largada() { this.piso(14); this.dec.push({ k: 'portal', z: 11, y: 0, x: 0, w: this.w, t: 'LARGADA', cor: '#e8452a' }); this.cps.push({ x: 0, y: 0, z: 5 }); return this.via(12); }
  chegada(relogio = 1) { this.cp(); this.cor('a'); const z = this.z; this.piso(20, { w: 14 }); this.dec.push({ k: 'portal', z: z + 5, y: this.y, x: this.x, w: 13, t: 'CHEGADA', cor: '#1f7a72' }); if (relogio) this.dec.push({ k: 'relogio', z: z + 17, y: this.y, x: this.x }); this.fim = z + 5; this.fimY = this.y; return this.via(z + 9, 4); }

  /* ---- trechos ---- */
  reta(n = 10) { const z = this.z; this.piso(n); for (let i = 0; i < n / 5; i++) this.cx(this.x + this.rnd(-4.4, 4.4), z + 2.5 + i * 5, 1.5, 1.5, .85, this.rnd() < .5 ? '#c98d62' : '#e0b04a', { caixa: 1 }); return this.via(z + n - 1); }
  reguas(n = 3, v = 1.35) { this.cp(); const z = this.z, L = n * 7 + 3; this.piso(L); for (let i = 0; i < n; i++) this.dyn.push({ k: 'regua', x: this.x + (i % 2 ? 2.6 : -2.6) * (n > 1 ? 1 : 0), z: z + 5 + i * 7, y: this.y + .5, L: 8.6, om: (i % 2 ? -1 : 1) * v * (.85 + this.rnd(.35)), fase: this.rnd(6), cor: ['#ffcf33', '#ff8fab', '#8fe0a8', '#7fc4e8'][i % 4] }); for (let i = 0; i < n; i++) this.via(z + 5 + i * 7, 3.4); return this.via(z + L - 1); }
  postits(f = 4, gap = 4.1) { this.cp(); const z = this.z; let ant = null; for (let i = 0; i < f; i++) { const m = i % 2 ? [-4.2, 0, 4.2] : [-2.3, 2.3], l = []; m.forEach((x, k) => { const q = this.p(this.x + x + this.rnd(-.3, .3), z + 2.2 + i * gap + this.rnd(-.25, .25), 2.7, 2.7, this.y + this.rnd(-.1, .25), { h: .3, cor: ['#ffcf33', '#ff8fab', '#8fe0a8', '#7fc4e8'][(i + k) % 4], tx: null, postit: 1 }); l.push([q.x, q.z, .5]); }); this.alt(...l); } this.z = z + f * gap + 1; return this; }
  carimbos(n = 3, per = 3.2) { this.cp(); const z = this.z, L = n * 7 + 2; this.piso(L); const T = [['ATRASADO', '#e8452a'], ['NEGADO', '#2f7de1'], ['REFAZER', '#17a673'], ['URGENTE', '#b04ad8']]; for (let i = 0; i < n; i++) { for (const k of [-1, 0, 1]) this.dyn.push({ k: 'carimbo', x: this.x + k * 4, z: z + 4 + i * 7, y: this.y, w: 3, alto: 4.4, per, fase: ((i * 1.3 + (k + 1) * (i % 2 ? 1 : 2)) % 3) * per / 3, t: T[i % 4][0], cor: T[i % 4][1] }); this.alt(...[-1, 0, 1].map(k => [this.x + k * 4, z + 1.4 + i * 7, .5])); this.alt(...[-1, 0, 1].map(k => [this.x + k * 4, z + 6.6 + i * 7, .5])); } return this.via(z + L - .8); }
  ladeira(L = 24, H = 5.4, n = 4, m = {}) { this.cp(); const z = this.z, r = { x: this.x, z0: z, z1: z + L, y0: this.y, y1: this.y + H, w: this.w, cor: FORTE[this.c], tx: COR[this.c], ...m }; this.rampas.push(r); for (let i = 0; i < n; i++) { const q = this.x + [-3.6, 2.8, -.5, 4.3, -1.9, 1.2][i % 6], rr = [1.15, 1.35, 1.05, 1.2][i % 4]; this.dyn.push({ k: 'bola', x0: q, x1: q, z0: z + L - .5, z1: z - .5, y0: this.y + H, y1: this.y, r: rr, per: L / 6.4, fase: i * L / 6.4 / n + this.rnd(.4) }); } for (let i = 1; i <= 4; i++) this.via(z + L * i / 4, 4.4); this.z += L; this.y += H; return this; }
  tobogan(L = 26, H = 6) { this.cp(); const z = this.z; this.rampas.push({ x: this.x, z0: z, z1: z + L, y0: this.y, y1: this.y - H, w: this.w, cor: FORTE[this.c], tx: COR[this.c], gelo: 1, empurra: 7 }); for (let i = 0; i < 4; i++) { const u = (i + 1) / 5; this.p(this.x + [-3.4, 1.4, 4, -1.2][i], z + L * u, 1.6, 1.2, this.y - H * u + 1.5, { h: 2.6, cor: '#e8452a', tx: null, obst: 1, poste: 1 }); } for (let i = 1; i <= 4; i++) this.via(z + L * i / 4, 4.4); this.z += L; this.y -= H; return this; }
  pendulos(n = 3, w = 4.4) { this.cp(); const z = this.z, L = n * 6 + 3; this.piso(L, { w, borda: 0 }); for (let i = 0; i < n; i++) this.dyn.push({ k: 'pendulo', x: this.x, z: z + 4.4 + i * 6, y: this.y + 8, L: 6.7, r: 1.15, amp: 1.02, per: 3 + this.rnd(.5), fase: i * 1.9, v: ['caneca', 'bola'][i % 2] }); for (let i = 0; i <= n; i++) this.via(z + 1.4 + i * 6, .8); return this.via(z + L - .6, 1); }
  portas(n = 3) { this.cp(); const z = this.z, L = n * 6 + 2; this.piso(L); for (let i = 0; i < n; i++) { const Z = z + 4 + i * 6; for (const k of [-1, 1]) this.dyn.push({ k: 'mov', eixo: 'x', x: this.x + k * 3.05, y: this.y, z: Z, w: 3.2, h: 2.8, d: .5, amp: 1.55, per: 3.4 + this.rnd(.6), fase: i * 1.4 + (k > 0 ? Math.PI : 0), cor: '#aeb9bf', porta: 1 }); for (const k of [-1, 1]) this.cx(this.x + k * 5.6, Z, .9, .6, 3, FORTE[this.c]); this.cx(this.x, Z, .5, .6, 3, FORTE[this.c], { vaoPorta: 1 }); this.alt([this.x - 3, Z - 1.6, .4], [this.x + 3, Z - 1.6, .4]); this.alt([this.x - 1.1, Z + 1, .2], [this.x + 1.1, Z + 1, .2], [this.x - 4.6, Z + 1, .1], [this.x + 4.6, Z + 1, .1]); } return this.via(z + L - .8); }
  falsos(n = 3) { this.cp(); const z = this.z, L = n * 7 + 2; this.piso(L); for (let i = 0; i < n; i++) { const Z = z + 4.5 + i * 7, ok = new Set([this.R() * 5 | 0, this.R() * 5 | 0]); for (let k = 0; k < 5; k++) { const x = this.x + (k - 2) * 2.4; if (ok.has(k)) this.falsas.push({ i: this.falsas.length, x, z: Z, y: this.y, w: 2, h: 2.7 }); else this.p(x, Z, 2, .4, this.y + 2.7, { h: 2.7, cor: '#ffcf33', tx: null, porta: 1, obst: 1 }); } for (let k = 0; k < 6; k++) this.cx(this.x + (k - 2.5) * 2.4, Z, .42, .7, 3, FORTE[this.c]); this.cx(this.x, Z, 12.4, .7, .5, FORTE[this.c], { base: this.y + 2.75, sup: 1 }); this.via(Z - 2.2, 4); this.alt(...[...ok].map(k => [this.x + (k - 2) * 2.4, Z + .2, .3])); } return this.via(z + L - .8); }
  esteiras(n = 3) { this.cp(); const z = this.z; for (let i = 0; i < n; i++) { const Z = this.z; for (const k of [-1, 0, 1]) this.p(this.x + k * 4, Z + 3.6, 4, 7.2, this.y, { vz: (k + i) % 2 ? -3.4 : 2.6, cor: '#2b313c', tx: null, esteira: 1 }); this.cx(this.x + (i % 2 ? 4 : -4), Z + 3.6, 1.6, 1.2, 1, '#c98d62', { caixa: 1 }); this.z += 7.2; this.alt(...[-1, 0, 1].filter(k => !((k + i) % 2)).map(k => [this.x + k * 4 + (k === (i % 2 ? 1 : -1) ? 1.3 : 0), Z + 6.4, .4])); } this.piso(3); return this.via(this.z - 1); }
  discos(n = 3) { this.cp(); const z = this.z; for (let i = 0; i < n; i++) { const x = this.x + (i % 2 ? 2 : -2), Z = z + 4.6 + i * 8; this.dyn.push({ k: 'disco', x, z: Z, y: this.y, r: 3.6, om: (i % 2 ? -1 : 1) * (.7 + this.rnd(.4)), fase: 0, cor: ['#ff8fab', '#7fc4e8', '#ffcf33'][i % 3] }); this.alt([x, Z - 1.4, .5]); this.alt([x + (i % 2 ? -1 : 1), Z + 2.2, .4]); } this.z = z + n * 8 + 1.8; return this; }
  moveis(n = 3) { this.cp(); const z = this.z; for (let i = 0; i < n; i++) { const Z = z + 3.4 + i * 5.2, d = { k: 'mov', eixo: 'x', x: this.x, y: this.y - .5, z: Z, w: 4, h: .5, d: 3, amp: 3.4, per: 5 + this.rnd(1), fase: i * 2.1, cor: ['#ffcf33', '#8fe0a8', '#ff8fab'][i % 3], gaveta: 1 }; this.dyn.push(d); this.alt([this.x, Z, .3, d]); } this.z = z + n * 5.2 + 1; return this; }
  sobe(n = 3) { this.cp(); const z = this.z; for (let i = 0; i < n; i++) { this.y += 2.1; const Z = z + 3 + i * 5; this.p(this.x, Z + 1.6, this.w, 3.4, this.y, { borda: 0 }); const d = { k: 'mov', eixo: 'y', x: this.x + (i % 2 ? 3 : -3), y: this.y - 1.4 - .5, z: Z - 1.4, w: 3.4, h: .5, d: 2.4, amp: 1.3, per: 4, fase: i, cor: '#ff9a1f' }, e = { ...d, x: this.x + (i % 2 ? -3 : 3), fase: i + Math.PI, cor: '#2f7de1' }; this.dyn.push(d, e); this.alt([d.x, Z - 1.4, .3, d], [e.x, Z - 1.4, .3, e]); this.via(Z + 1.6, 3); } this.z = z + n * 5 + 1.3; return this; }
  trampolins(n = 2) { this.cp(); for (let i = 0; i < n; i++) { const Z = this.z; this.piso(5); this.y += 2.6; for (const k of [-1, 1]) this.dyn.push({ k: 'tramp', x: this.x + k * 3, z: Z + 3.4, y: this.y - 2.6, r: 1.25, v: 13.2, cor: k > 0 ? '#ff8fab' : '#58c4dd' }); this.alt([this.x - 3, Z + 3.4, .2], [this.x + 3, Z + 3.4, .2]); this.z += 2.2; } this.piso(6); return this.via(this.z - 1.4); }
  vigas(L = 16, vento = 1) { this.cp(); const z = this.z; for (const k of [-3.6, 0, 3.6]) this.p(this.x + k, z + L / 2, 1.15, L, this.y, { cor: k ? '#ffcf33' : '#ff8fab', tx: null, regua: 1, h: .5 }); if (vento) for (let i = 0; i < 2; i++) this.dyn.push({ k: 'vento', x: this.x, z: z + L * (.3 + i * .42), y: this.y, w: 12, d: 3.6, f: i ? -7 : 7, per: 4, fase: i * 2 }); this.alt(...[-3.6, 0, 3.6].map(k => [this.x + k, z + .8, .1])); this.alt(...[-3.6, 0, 3.6].map(k => [this.x + k, z + L / 2, .1])); this.alt(...[-3.6, 0, 3.6].map(k => [this.x + k, z + L - .4, .1])); this.z += L; this.piso(3); return this.via(this.z - 1); }
  gelo(L = 18) { this.cp(); const z = this.z; this.piso(L, { gelo: 1, tx: ['#7a4c33', '#6b4029'], cor: '#4d2d1c' }); for (let i = 0; i < 6; i++) this.cx(this.x + (i % 2 ? 1 : -1) * (1 + (i * 2.3) % 4), z + 3 + i * 2.5, 1.1, 1.1, 1.3, '#fff8e1', { acucar: 1 }); return this.via(z + L / 2, 2).via(z + L - 1); }
  cola(L = 12) { this.cp(); const z = this.z; this.piso(L); for (let i = 0; i < 3; i++) this.p(this.x + [-2.8, 2.6, -1][i], z + 2.6 + i * 3.4, 5.4, 2.4, this.y + .03, { h: .03, cola: 1, cor: '#fbfdff', tx: null }); return this.alt([this.x + 4, z + 2.6, .4]).alt([this.x - 4, z + 6, .4]).via(z + L - 1); }
  muros(n = 3) { this.cp(); const z = this.z, L = n * 5 + 2; this.piso(L); for (let i = 0; i < n; i++) { this.cx(this.x, z + 3 + i * 5, 12, .8, 1.05, i % 2 ? '#e8452a' : '#2f7de1', { muro: 1 }); this.via(z + 1.6 + i * 5, 4.6).via(z + 4.2 + i * 5, 4.6); } return this.via(z + L - .6); }
  gavetas(n = 4) { this.cp(); const z = this.z, L = n * 4 + 2; this.piso(L, { w: 7, borda: 0 }); for (let i = 0; i < n; i++) { const l = i % 2 ? 1 : -1; this.dyn.push({ k: 'mov', eixo: 'x', q: 1, x: this.x + l * 5.4, y: this.y, z: z + 3 + i * 4, w: 5, h: 1.9, d: 1.8, amp: 2.6, per: 3.6, fase: i * 1.5, cor: '#8d99a3', arquivo: l }); this.via(z + 1 + i * 4, .3, this.x + l * 1.6).via(z + 4.4 + i * 4, .3, this.x - l * 1.8); } for (const l of [-1, 1]) this.dec.push({ k: 'arquivo', x: this.x + l * 9.4, z: z + L / 2, y: this.y, d: L }); return this.via(z + L - .6, 1.6); }
  rolos(n = 3) { this.cp(); const z = this.z; for (let i = 0; i < n; i++) { const Z = z + 3.2 + i * 5; this.p(this.x, Z, this.w, 3.2, this.y, { vx: i % 2 ? 3 : -3, h: 3.2, cor: '#ff9a1f', tx: null, rolo: 1 }); this.via(Z, 2.4); } this.z = z + n * 5 + .8; return this; }
  andar(d) { this.x += d; return this; } alarga(w) { this.w = w; return this; }
}
const nova = (seed, f) => { const o = new Obra(seed); f(o); return o; };

/* ---------- mapas ---------- */
const corrida = (nome, tema, f) => ({ nome, tipo: 'corrida', tema, f }), CR = {
  rush: corrida('Hora do rush', 'cidade', o => o.largada().cor('b').reguas(3).postits(4).cor('c').carimbos(3).cor('d').ladeira(24, 5.6, 4).cor('a').discos(2).cor('b').portas(2).chegada()),
  elevador: corrida('Elevador lotado', 'cidade', o => o.largada().cor('e').portas(3).moveis(3).cor('b').sobe(3).cor('f').portas(2).cor('a').trampolins(2).gavetas(3).chegada()),
  cafezinho: corrida('Pausa do cafezinho', 'cafe', o => o.largada().gelo(18).cor('f').pendulos(3).cor('a').gelo(14).discos(3).cor('f').postits(3).cor('c').reguas(2).chegada()),
  impressora: corrida('Impressora travada', 'papel', o => o.largada().cor('g').esteiras(3).cor('d').rolos(3).cor('g').esteiras(2).cor('b').ladeira(20, 4.6, 3).cor('c').carimbos(2).postits(3).chegada()),
  senha: corrida('Esqueci a senha', 'papel', o => o.largada().cor('b').falsos(4).cor('e').reguas(2).cor('c').falsos(3).cor('d').moveis(3).cor('a').muros(2).chegada()),
  telhado: corrida('Pelo telhado', 'tarde', o => o.largada().cor('f').vigas(16).cor('c').trampolins(2).cor('b').vigas(14, 0).cor('f').tobogan(24, 5.6).cor('a').pendulos(3).postits(3).chegada()),
  almoxarifado: corrida('Almoxarifado', 'papel', o => o.largada().cor('a').reta(12).gavetas(4).cor('f').muros(3).postits(4).cor('d').portas(3).cor('a').reguas(2).chegada()),
  segunda: corrida('Segunda-feira', 'chuva', o => o.largada().cor('g').cola(12).cor('b').carimbos(3, 2.8).cor('g').cola(12).pendulos(3).cor('e').falsos(2).moveis(2).chegada()),
  metas: corrida('Bater a meta', 'tarde', o => o.largada().cor('d').trampolins(3).cor('a').ladeira(22, 5, 4).cor('d').moveis(3).cor('b').reguas(3).cor('c').carimbos(2).chegada()),
  neve: corrida('Ar-condicionado no 16', 'neve', o => o.largada().cor('b').gelo(16).tobogan(26, 6.4).cor('g').discos(3).cor('b').gelo(12).reguas(2).cor('e').pendulos(3).chegada()),
  reuniao: corrida('Reunião sem fim', 'noite', o => o.largada().cor('e').carimbos(4, 3).cor('b').portas(3).cor('c').carimbos(2, 2.6).cor('d').falsos(3).postits(3).chegada()),
  jangada: corrida('Home office na praia', 'praia', o => o.largada().cor('a').postits(5).cor('d').discos(3).cor('a').vigas(14).cor('b').postits(4).cor('c').pendulos(3).cor('a').trampolins(2).chegada()),
  hora: corrida('Hora extra', 'noite', o => o.largada().cor('b').reguas(2, 1.7).cor('e').gavetas(4).cor('c').pendulos(4).cor('b').sobe(2).cor('d').carimbos(3, 2.8).postits(3).chegada()),
  estagio: corrida('Primeiro dia de estágio', 'cidade', o => o.largada().cor('d').reta(14).muros(2).cor('a').reguas(2, 1.1).postits(3, 3.8).cor('d').reta(8).cor('b').portas(2).cor('c').pendulos(2).chegada()),
  mudanca: corrida('Dia de mudança', 'tarde', o => o.largada().cor('f').reta(12).esteiras(3).cor('a').moveis(3).cor('f').ladeira(20, 4.8, 4).cor('d').gavetas(3).rolos(2).chegada()),
  planilha: corrida('Planilha infinita', 'papel', o => o.largada().cor('d').falsos(3).discos(2).cor('b').portas(2).cor('d').rolos(3).falsos(2).cor('a').gavetas(3).chegada()),
  selva: corrida('Selva de pedra', 'selva', o => o.largada().cor('d').pendulos(3).postits(4).cor('f').tobogan(22, 5).cor('d').vigas(16).cor('a').muros(3).discos(2).chegada()),
  espacial: corrida('Filial na Lua', 'espaco', o => o.largada().cor('e').trampolins(2).discos(3).cor('g').reguas(3, 1.5).cor('e').moveis(3).cor('d').vigas(14).cor('c').tobogan(20, 5).chegada()),
  feriado: corrida('Véspera de feriado', 'praia', o => o.largada().cor('c').rolos(3).cor('a').muros(3).cor('c').tobogan(24, 6).cor('b').pendulos(3).cor('d').reguas(2).postits(3).chegada()),
  prazo: corrida('Prazo pra ontem', 'noite', o => o.largada().cor('c').reguas(3, 1.8).cor('e').carimbos(2, 2.6).cor('b').vigas(14).cor('c').ladeira(24, 6, 5).cor('d').portas(3, 1).discos(2).chegada()),
};
// arenas de sobrevivência
const quadros = (o, nx, nz, t, k, y = 0, m = {}) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) o.p((i - (nx - 1) / 2) * t, (j - (nz - 1) / 2) * t, t - .16, t - .16, y, { h: .7, tx: null, cor: (i + j) % 2 ? '#fff8e1' : '#ffe3a3', [k]: 1, i, j, ...m }); };
const arena = (nome, tema, f, m = {}) => ({ nome, tipo: 'sobra', tema, f, ...m }), LET = '1234567890QWERTYUIOPASDFGHJKLÇZXCVBNM,.;';
const AR = {
  teclado: arena('Teclado que cai', 'cafe', o => { for (const [y, nr, nq, c] of [[0, 5, 11, '#fff8e1'], [-6, 5, 10, '#d9e4ea'], [-12, 4, 8, '#ffd9b8']]) for (let r = 0; r < nr; r++) for (let q = 0; q < nq; q++) o.p((q - (nq - 1) / 2) * 2.5 + (r % 2) * .6 - .3, (r - (nr - 1) / 2) * 2.5, 2.32, 2.32, y, { h: .9, tx: null, cor: c, cai: 1, letra: LET[((nr - 1 - r) * nq + nq - 1 - q) % LET.length] }); }),
  andares: arena('Arranha-céu', 'cidade', o => { for (const [y, n, c] of [[0, 9, '#7fc4e8'], [-6, 9, '#ff8fab'], [-12, 9, '#ffcf33'], [-18, 8, '#8fe0a8']]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (Math.hypot(i - (n - 1) / 2, j - (n - 1) / 2) < n / 2 + .1) o.p((i - (n - 1) / 2) * 2.3, (j - (n - 1) / 2) * 2.3, 2.14, 2.14, y, { h: .5, tx: null, cor: c, cai: 1 }); }),
  calendario: arena('Fim do mês', 'papel', o => quadros(o, 7, 5, 3, 'dia')),
  ponteiros: arena('Relógio de ponto', 'tarde', o => { o.dyn.push({ k: 'disco', x: 0, z: 0, y: 0, r: 9.4, om: 0, fase: 0, cor: '#fff8e1', relogio: 1 }, { k: 'regua', x: 0, z: 0, y: .5, L: 18, ini: 1.2, om: .95, ac: .021, fase: 0, cor: '#e8452a' }, { k: 'regua', x: 0, z: 0, y: .5, L: 13, ini: 1.2, om: -.55, ac: -.012, fase: 1.4, cor: '#2f7de1' }); }),
  paredes: arena('Prensa de arquivos', 'noite', o => { o.cor('e').p(0, 0, 13, 16, 0, { borda: 0 }); const v = []; for (let i = 0; i < 24; i++) v.push(-4.5 + (i * 7 % 10)); o.dyn.push({ k: 'muro', ac: .0011, a: -13, b: 13, per: 6.2, fase: -5, y: 0, w: 13, h: 2.6, d: .9, vao: 2.5, vaos: v, cor: '#8d99a3' }, { k: 'muro', ac: .0009, a: 13, b: -13, per: 7.4, fase: -8.4, y: 0, w: 13, h: 2.6, d: .9, vao: 2.9, vaos: v.slice().reverse(), cor: '#c98d62' }); }),
  papeis: arena('Chuva de papel', 'papel', o => { o.cor('b').p(0, 0, 13, 13, 0, { borda: 0 }); for (let i = 0; i < 7; i++) { const q = -5.4 + i * 1.8, e = i % 2 ? 1 : -1; o.dyn.push(i % 3 === 2 ? { k: 'bola', x0: q, x1: q, z0: -11 * e, z1: 11 * e, y0: 0, y1: 0, r: 1.05, per: 4.4 + i * .22, fase: 0, ini: 2 + i * 2.6 } : { k: 'bola', z0: q, z1: q, x0: -11 * e, x1: 11 * e, y0: 0, y1: 0, r: 1.05, per: 4 + i * .25, fase: 0, ini: 2 + i * 2.6 }); } o.dyn.push({ k: 'regua', x: 0, z: 0, y: .5, L: 9, ini: 1.2, om: .8, ac: .012, fase: 0, cor: '#ffcf33' }); }),
};
const final = (nome, tema, f, m = {}) => ({ nome, tipo: 'final', tema, f, ...m }), FI = {
  promocao: final('Promoção!', 'tarde', o => o.largada().cor('c').ladeira(24, 6.4, 5).cor('e').reguas(2, 1.7).cor('b').ladeira(22, 6.4, 5).cor('a').postits(3).chegada()),
  cafesobe: final('O café está subindo', 'cafe', o => { o.largada().cor('f').sobe(3).cor('a').trampolins(2).cor('d').ladeira(18, 5, 3).cor('e').sobe(2).chegada(); o.subida = { y: -7, ini: 9, v: .3 }; }),
  ultimatecla: final('Última tecla', 'cafe', o => { for (const [y, nr, nq, c] of [[0, 6, 8, '#fff8e1'], [-6, 5, 6, '#ffc6d6']]) for (let r = 0; r < nr; r++) for (let q = 0; q < nq; q++) o.p((q - (nq - 1) / 2) * 2.5, (r - (nr - 1) / 2) * 2.5, 2.32, 2.32, y, { h: .9, tx: null, cor: c, cai: 1, letra: LET[((nr - 1 - r) * nq + nq - 1 - q + 5) % LET.length] }); }, { sobra: 1 }),
  cadeira: final('Dança dos ponteiros', 'noite', o => { o.dyn.push({ k: 'disco', x: 0, z: 0, y: 0, r: 6.4, ini: 0, om: .35, fase: 0, cor: '#fff8e1', relogio: 1 }, { k: 'regua', x: 0, z: 0, y: .5, L: 12.4, ini: 1.2, om: 1.3, ac: .035, fase: 0, cor: '#e8452a' }, { k: 'regua', x: 0, z: 0, y: .5, L: 9, ini: 1.2, om: -.7, ac: -.02, fase: 2, cor: '#ffcf33' }); }, { sobra: 1 }),
};
export const PISTAS = { ...CR, ...AR, ...FI };
export const tipoDe = id => PISTAS[id].tipo;
export class Mapa {
  constructor(id, seed = 1) {
    const d = PISTAS[id], o = nova(seed, x => d.f(x)); Object.assign(this, { id, seed, def: d, tema: d.tema, sobra: d.tipo === 'sobra' || !!d.sobra, plats: o.plats, rampas: o.rampas, dyn: o.dyn, cps: o.cps, rota: o.rota, falsas: o.falsas, dec: o.dec, fim: o.fim ?? null, fimY: o.fimY, sobe: o.subida || null });
    this.plats.forEach((p, i) => { p.n = i; p.some = Infinity; p.dur = 0; }); this.quebradas = new Set(); this.g = new Map(); const add = (k, v, z0, z1) => { for (let i = Math.floor((z0 - 1.2) / 5); i <= Math.floor((z1 + 1.2) / 5); i++) { if (!this.g.has(i)) this.g.set(i, { plats: [], rampas: [], dyn: [], falsas: [], min: 1e9 }); const c = this.g.get(i); c[k].push(v); c.min = Math.min(c.min, v.y ?? Math.min(v.y0, v.y1)); } };
    for (const p of this.plats) add('plats', p, p.z - p.d / 2, p.z + p.d / 2); for (const r of this.rampas) add('rampas', r, r.z0, r.z1); for (const f of this.falsas) add('falsas', f, f.z - 1, f.z + 1);
    for (const q of this.dyn) { const m = q.k === 'regua' ? q.L / 2 + 1 : q.k === 'pendulo' || q.k === 'disco' || q.k === 'tramp' ? q.r + .6 : q.k === 'mov' ? q.d / 2 + (q.eixo === 'z' ? q.amp : 0) + .6 : q.k === 'carimbo' ? q.w / 2 + .6 : q.k === 'vento' ? q.d / 2 : 0; if (q.k === 'bola') add('dyn', q, Math.min(q.z0, q.z1) - q.r, Math.max(q.z0, q.z1) + q.r); else if (q.k === 'muro') add('dyn', q, -14, 14); else add('dyn', q, q.z - m, q.z + m); }
    this.min = Math.min(...[...this.g.values()].map(c => c.min)); this.comeco = this.cps[0]?.z ?? 0;
  }
  perto(z) { return this.g.get(Math.floor(z / 5)) || VAZIO; }
  morte(z) { const c = this.g.get(Math.floor(z / 5)); return (this.sobra ? this.min : Math.min(c?.min ?? 1e9, this.g.get(Math.floor(z / 5) - 1)?.min ?? 1e9, this.g.get(Math.floor(z / 5) - 2)?.min ?? 1e9, this.g.get(Math.floor(z / 5) - 3)?.min ?? 1e9)) - 6.5; }
  firme(p, t) { return (t < p.some || t > p.some + p.dur) && !(p.dia && dia(this, p.n, t) === 2); }
  largada(n, tot) { if (this.sobra) { if (this.plats.some(p => p.cai || p.dia)) { const l = this.plats.filter(p => p.y === 0), passo = Math.max(1, Math.floor(l.length / tot)), p = l[(n * passo + (passo >> 1)) % l.length]; return { x: p.x, y: p.y, z: p.z, r: Math.atan2(-p.x, -p.z) }; } const a = n / tot * PI2, q = this.id === 'cadeira' ? 4.2 : 4.6; return { x: Math.cos(a) * q, y: 0, z: Math.sin(a) * q, r: Math.atan2(-Math.cos(a), -Math.sin(a)) }; } return { x: (n % 5 - 2) * 2.1, y: 0, z: 6.4 - (n / 5 | 0) * 2.4, r: 0 }; }
  volta(z, n = 0) { let c = this.cps[0]; for (const q of this.cps) if (q.z <= z + .5) c = q; return { x: c.x + (n % 4 - 1.5) * .9, y: c.y, z: c.z }; }
  // chão mais alto embaixo do ponto, até a altura "ate". Devolve também a velocidade dele
  chao(x, y, z, t, ate = R.passo, pe = .2) {
    const c = this.perto(z), m = y + ate; let b = null, h = -1e9;
    for (const p of c.plats) if (p.y <= m && p.y > h && Math.abs(x - p.x) < p.w / 2 + pe && Math.abs(z - p.z) < p.d / 2 + pe && this.firme(p, t)) { h = p.y; b = p; }
    for (const r of c.rampas) if (Math.abs(x - r.x) < r.w / 2 + pe && z >= r.z0 - .01 && z <= r.z1 + .01) { const q = r.y0 + (r.y1 - r.y0) * (z - r.z0) / (r.z1 - r.z0); if (q <= m + .15 && q > h) { h = q; b = r; } }
    for (const d of c.dyn) { if (d.k === 'disco' && d.y <= m && d.y > h && Math.hypot(x - d.x, z - d.z) < d.r + pe * .5) { h = d.y; b = d; } else if (d.k === 'mov') { const q = caixaMov(d, t), T = q.y + d.h; if (T <= m + .12 && T > h && Math.abs(x - q.x) < d.w / 2 + pe && Math.abs(z - q.z) < d.d / 2 + pe) { h = T; b = { mov: 1, vx: q.vx, vy: q.vy, vz: q.vz }; } } }
    return b && { y: h, b };
  }
}
const VAZIO = { plats: [], rampas: [], dyn: [], falsas: [], min: 1e9 };

/* ---------- perigos ---------- */
export function perigo(M, x, y, z, t, folga = 0) { // o que acertaria um corpo nesse ponto e instante
  for (const d of M.perto(z).dyn) {
    if (d.k === 'regua') { if (y > d.y + .5 || y + R.h < d.y - .1) continue; const a = angulo(d, t), dx = x - d.x, dz = z - d.z, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); if (Math.abs(u) < d.L / 2 + .3 + folga && Math.abs(v) < R.r + .14 + folga) return d; if (dx * dx + dz * dz < 1) return d; }
    else if (d.k === 'pendulo') { const b = bolaPendulo(d, t); if (Math.hypot(x - b.x, y + .75 - b.y, z - b.z) < d.r + .5 + folga) return d; }
    else if (d.k === 'bola') { const b = bolaRola(d, t); if (Math.hypot(x - b.x, y + .7 - b.y, z - b.z) < d.r + .42 + folga) return d; }
    else if (d.k === 'carimbo') { if (Math.abs(x - d.x) < d.w / 2 + .3 + folga && Math.abs(z - d.z) < d.w / 2 + .3 + folga && alturaCarimbo(d, t) < 1.7 && y < d.y + 1.6) return d; }
    else if (d.k === 'muro') { const m = muralha(d, t); if (Math.abs(z - m.p) < d.d / 2 + .5 + folga && Math.abs(x - m.vao) > d.vao / 2 - .3 && Math.abs(x) < d.w / 2 + .3) return d; }
  } return null;
}

/* ---------- movimento ---------- */
export const corpo = (x, y, z, r = 0) => ({ x, y, z, r, vx: 0, vy: 0, vz: 0, ground: true, tonto: 0, merg: 0, amass: 0, livre: 0, preso: 0 });
const derruba = (p, vx, vy, vz, s = .85) => { p.vx = vx; p.vy = vy; p.vz = vz; p.tonto = s; p.merg = 0; p.ground = false; p.livre = s + .45; p.bateu = 1; };
export function passo(p, inp, dt, t, M) { // inp: { x, z (direção já no mundo), pula, mergulha }
  p.tonto = Math.max(0, p.tonto - dt); p.livre = Math.max(0, p.livre - dt); p.amass = Math.max(0, p.amass - dt); p.preso = Math.max(0, p.preso - dt); if (p.merg) p.merg = Math.max(0, p.merg - dt); p.salto = 0;
  const c = M.perto(p.z), sob = p.ground ? M.chao(p.x, p.y, p.z, t) : null, b = sob?.b, gelo = b?.gelo, cola = b?.cola, l = Math.hypot(inp.x, inp.z), manda = !p.tonto && !p.amass && !p.merg, vm = R.v * (cola ? .42 : 1) * (p.preso ? .45 : 1) * (p.segura ? .7 : 1), ax = manda && l > .01 ? inp.x / Math.max(1, l) * vm : 0, az = manda && l > .01 ? inp.z / Math.max(1, l) * vm : 0;
  const k = p.amass ? 40 : !p.ground ? manda ? 3.4 : .2 : p.tonto || p.merg ? 2.2 : gelo ? 1.5 : 13, m = 1 - Math.exp(-k * dt); p.vx += (ax - p.vx) * m; p.vz += (az - p.vz) * m; if (b?.empurra) p.vz += b.empurra * dt * (p.vz < 11 ? 1 : 0);
  if (manda && l > .01) { const a = Math.atan2(inp.x, inp.z), g = Math.atan2(Math.sin(a - p.r), Math.cos(a - p.r)); p.r += clamp(g, -12 * dt, 12 * dt); }
  if (manda && p.ground && inp.pula) { p.vy = R.pulo + Math.max(0, b?.vy || 0) * .6; p.ground = false; p.salto = 1; if (b?.mov) { p.vx += b.vx * .7; p.vz += (b.vz || 0) * .7; } }
  else if (manda && inp.mergulha && !p.merg) { const a = l > .01 ? Math.atan2(inp.x, inp.z) : p.r; p.r = a; p.vx = Math.sin(a) * R.merg; p.vz = Math.cos(a) * R.merg; p.vy = Math.max(p.vy, p.ground ? 3.4 : 2.2); p.merg = .72; p.ground = false; }
  for (const d of c.dyn) if (d.k === 'vento' && Math.abs(p.x - d.x) < d.w / 2 && Math.abs(p.z - d.z) < d.d / 2 && p.y < d.y + 3 && Math.sin(PI2 * t / d.per + d.fase) > -.2) p.vx += d.f * dt * (p.ground ? 2.3 : 1);
  // anda e desvia do que é sólido
  let dx = p.vx * dt, dz = p.vz * dt; if (p.ground && b) { if (b.k === 'disco' || b.om != null) { const w = b.om, rx = p.x - b.x, rz = p.z - b.z; dx += rz * w * dt; dz -= rx * w * dt; p.r += w * dt; } else { dx += (b.vx || 0) * dt; dz += (b.vz || 0) * dt; } } p.x += dx; p.z += dz;
  const fora = (x, z, w, d, vx = 0, vz = 0) => { const a = w / 2 + R.r - Math.abs(p.x - x), e = d / 2 + R.r - Math.abs(p.z - z); if (a <= 0 || e <= 0) return false; if (a < e) { const s = sgn(p.x - x); p.x += s * a; if (p.vx * s < vx * s) p.vx = vx; } else { const s = sgn(p.z - z); p.z += s * e; if (p.vz * s < vz * s) p.vz = vz; } return true; }, sobe = p.ground ? R.passo : .12;
  for (const q of c.plats) if (q.y > p.y + sobe && q.y - q.h < p.y + R.h - .05 && M.firme(q, t)) { if (fora(q.x, q.z, q.w, q.d) && p.merg && q.obst && q.y > p.y + .7) derruba(p, -Math.sin(p.r) * 3, 3, -Math.cos(p.r) * 3, .7); }
  for (const f of c.falsas) if (!M.quebradas.has(f.i) && Math.abs(p.x - f.x) < f.w / 2 + .2 && Math.abs(p.z - f.z) < .5 && p.y < f.y + f.h && p.y > f.y - 1) { M.quebradas.add(f.i); p.quebrou = f.i; p.vx *= .5; p.vz *= .5; }
  for (const d of c.dyn) {
    if (d.k === 'mov') { const q = caixaMov(d, t); if (q.y + d.h > p.y + sobe + (d.eixo === 'y' ? .12 : 0) && q.y < p.y + R.h - .05) { if (d.eixo === 'y' && q.y > p.y + .8) { if (p.vy > 0) p.vy = 0; } else if (fora(q.x, q.z, d.w, d.d, q.vx * 1.15, 0) && d.arquivo && Math.abs(q.vx) > 3 && !p.livre && sgn(q.vx) === sgn(p.x - q.x)) derruba(p, sgn(q.vx) * 9, 4.5, p.vz * .3, .7); } }
    else if (d.k === 'carimbo') { const h = d.y + alturaCarimbo(d, t); if (Math.abs(p.x - d.x) < d.w / 2 + R.r && Math.abs(p.z - d.z) < d.w / 2 + R.r && p.y + R.h * (p.amass ? .2 : 1) > h && p.y < h + .8) { const dentro = Math.abs(p.x - d.x) < d.w / 2 - .05 && Math.abs(p.z - d.z) < d.w / 2 - .05; if (dentro && p.y < d.y + 1.2) { if (!p.amass) p.bateu = 2; p.amass = 1; p.vx = p.vz = 0; p.merg = 0; p.y = Math.min(p.y, Math.max(d.y, h - .15)); } else if (!p.amass) fora(d.x, d.z, d.w, d.w); } }
    else if (d.k === 'muro') { const q = muralha(d, t); if (p.y < d.y + d.h && p.y > d.y - .8 && Math.abs(p.x - q.vao) > d.vao / 2 - R.r && Math.abs(p.x) < d.w / 2 + R.r && Math.abs(p.z - q.p) < d.d / 2 + R.r) { const dentro = Math.abs(p.x - q.vao) < d.vao / 2 + R.r * .6; if (dentro) p.x += sgn(q.vao - p.x) * Math.min(.12, Math.abs(q.vao - p.x)); else { const s = sgn(q.v); p.z = q.p + s * (d.d / 2 + R.r); if (p.vz * s < q.v * s) p.vz = q.v * 1.02; } } }
    else if (d.k === 'tramp' && p.vy <= 0 && Math.hypot(p.x - d.x, p.z - d.z) < d.r + .2 && p.y < d.y + .45 && p.y > d.y - .5) { p.vy = d.v; p.y = d.y + .46; p.ground = false; p.merg = 0; p.pulou = 1; }
  }
  if (!p.livre) { const d = perigo(M, p.x, p.y, p.z, t); if (d) {
    if (d.k === 'regua') { const w = giro(d, t), rx = p.x - d.x, rz = p.z - d.z, L = Math.hypot(rx, rz) || 1; if (L < 1.05) { p.x = d.x + rx / L * 1.06; p.z = d.z + rz / L * 1.06; } else { const f = clamp(Math.abs(w) * L * 1.15, 5, 13) * sgn(w); derruba(p, rz / L * f + rx / L * 2.4, 5.4, -rx / L * f + rz / L * 2.4); } }
    else if (d.k === 'pendulo') { const q = bolaPendulo(d, t), s = sgn(q.v || p.x - q.x); derruba(p, s * clamp(Math.abs(q.v) * 1.1, 6, 12), 5.2, sgn(p.z - q.z) * 1.6, .95); } else if (d.k === 'bola') { const q = bolaRola(d, t); derruba(p, q.vx * 1.25 + sgn(p.x - q.x) * 2.6, 5, q.vz * 1.25 + (q.vx ? sgn(p.z - q.z) * 2.6 : 0), .9); }
  } }
  p.vy -= R.g * dt; const era = p.ground, ny = p.y + p.vy * dt, f = M.chao(p.x, p.y, p.z, t, era ? R.passo : Math.max(.14, -p.vy * dt + .04)); p.ground = false;
  if (f && p.vy <= 0.01 + (f.b.mov ? 2 : 0) && (ny <= f.y + .02 || (era && p.y - f.y < .3))) { p.y = f.y; if (p.vy < -9) p.pousou = 1; p.vy = 0; p.ground = true; if (p.merg) p.merg = Math.min(p.merg, .34); } else p.y = ny;
  return p;
}
