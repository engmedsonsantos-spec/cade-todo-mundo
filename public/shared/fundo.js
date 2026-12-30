// Só no Fundo: mapa, armas e corpo, iguais no servidor e no navegador. O mapa é igual dos dois lados (girado meia volta), para ser justo.
import { blocked, aabb, rayBox, rayWorld } from './world.js';
export const F = { corpo: { r: .34, h: 1.75 }, agach: { r: .34, h: 1.2 }, anda: 5, pulo: 5.2, vida: 100, area: [-41, 41, -13, 13], troca: 3, raioG: 6.5 };
// dano no corpo, cab = multiplicador da cabeça, cad = ms entre tiros, esp = espalhamento, rec = coice, v = velocidade andando
export const ARMAS = {
  fuzil: { nome: 'Fuzil', dano: 31, cab: 3.6, perna: .8, cad: 105, pente: 30, recarga: 2.1, esp: .004, mov: .05, rec: .0105, v: 1, auto: 1, cai: .004 },
  luneta: { nome: 'Rifle de luneta', dano: 108, cab: 2, perna: .75, cad: 1350, pente: 5, recarga: 2.9, esp: .06, mov: .1, rec: .05, v: .9, luneta: 1, cai: 0 },
  rajada: { nome: 'Submetralhadora', dano: 22, cab: 2.6, perna: .85, cad: 72, pente: 32, recarga: 1.8, esp: .011, mov: .016, rec: .0065, v: 1.1, auto: 1, cai: .012 },
  escopeta: { nome: 'Escopeta', dano: 15, cab: 1.6, perna: .9, cad: 850, pente: 6, recarga: 2.4, esp: .05, mov: .02, rec: .045, v: 1.05, bagos: 9, cai: .035 },
  pistola: { nome: 'Pistola', dano: 27, cab: 3.8, perna: .8, cad: 165, pente: 13, recarga: 1.5, esp: .006, mov: .028, rec: .014, v: 1.1, cai: .009 },
  faca: { nome: 'Faca', dano: 45, costas: 150, alcance: 2.1, cad: 480, esp: 0, mov: 0, rec: 0, v: 1.2, cai: 0, corte: 1 },
};
export const naMao = (mao, usa) => ['', 'pistola', 'faca'][mao] || usa;
// a faca pega quem está perto, na frente e sem parede no meio; pelas costas elimina de uma vez
export function facada(p, r, q) { const l = Math.hypot(q.x - p.x, q.z - p.z), a = Math.atan2(q.x - p.x, q.z - p.z), g = (u, v) => Math.abs(Math.atan2(Math.sin(u - v), Math.cos(u - v))); if (l > ARMAS.faca.alcance || Math.abs(q.y - p.y) > 1.3 || (l > .5 && g(a, r) > .75)) return 0; if (l > .1 && rayWorld({ x: p.x, y: p.y + 1.1, z: p.z }, { x: Math.sin(a), y: 0, z: Math.cos(a) }, SOLIDOS) < l - .2) return 0; return g(q.r, a) < 1 ? 2 : 1; }
export const PRINCIPAIS = ['fuzil', 'luneta', 'rajada', 'escopeta'];
const M = '#e3c08a', M2 = '#d6ae74', M3 = '#c99a62', b = (x, z, w, d, h, cor = M, y = 0, m = {}) => ({ f: 'b', x, z, w, d, h, cor, y, ...m }), c = (x, z, r, h, cor, y = 0, m = {}) => ({ f: 'c', x, z, r, w: r * 1.8, d: r * 1.8, h, cor, y, ...m }), o = (tipo, x, z, r = 0, k = 1) => ({ f: 'o', tipo, x, z, r, k, y: 0 }), cx = (x, z, t, y = 0) => ({ f: 'x', x, z, w: t, d: t, h: t, y }), muro = (x0, x1, z0, z1, h, cor, y = 0) => b((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, h, cor, y, { muro: 1 });
const LADO = [
  muro(-43, -41, -15, 15, 7.5, M), muro(-41, -27, -11, -9, 7, M2), muro(-41, 0, 13, 15, 7, M2), muro(-27.5, 0, -9, -7, 6.4, M), muro(-27.5, -8.5, 7, 9, 6.4, M), muro(-4.2, 0, 7, 9, 6.4, M), muro(-4.2, -2.2, 9, 13, 6.4, M2),
  muro(-27.5, -26.5, -7, -1.75, 5.6, M3), muro(-27.5, -26.5, 1.75, 7, 5.6, M3), muro(-27.5, -26.5, -1.75, 1.75, 2, M3, 3.6), muro(-18.4, -17.6, 9, 10.1, 6, M3), muro(-18.4, -17.6, 12, 13, 6, M3), muro(-18.4, -17.6, 10.1, 12, 2.8, M3, 3.2),
  cx(-20, 5.95, 1.75), cx(-18.35, 6.2, .88), cx(-20, 5.95, .88, 1.75), cx(-13.2, -5.95, 1.75), cx(-13.2, -4.35, .88), b(-9.6, 1.8, .8, 3, 1.1, '#b9a06a', 0, { saco: 1 }), b(-23, -6.2, 5, 1.6, .85, M2, 0, { muro: 1 }), cx(-24.6, -6.3, .88, .85), cx(-33, -4.6, 1.75), cx(-33, -2.95, .88), cx(-33.4, 8.4, 1.75), o('barril', -12, 9.8), o('barril', -22.6, 12.4), cx(-24.4, 9.75, .88), o('tambor', -4.9, -6.4), o('tambor', -5.6, -6.5), o('barril', -28.6, -8.2), o('barril', -29.4, -8.4),
];
const gira = p => ({ ...p, x: -p.x, z: -p.z, r: (p.r || 0) + (p.f === 'o' ? Math.PI : 0) });
export const PECAS = [...LADO, ...LADO.map(gira), c(0, 0, 1.45, .95, '#d6ae74')];
const caixa = p => p.f === 'o' ? aabb(p.tipo, p.x, 0, p.z, p.r) : { x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y, y1: p.y + p.h, z0: p.z - p.d / 2, z1: p.z + p.d / 2 };
export const SOLIDOS = [...PECAS.map(caixa), { x0: -45, x1: 45, y0: -1, y1: 0, z0: -16, z1: 16 }];
export const saida = (time, n) => { const [x, z] = [[-38.4, -6.6], [-38.4, 5], [-36.4, -6.2], [-37, 7], [-35.4, 5.4]][n % 5], s = time ? -1 : 1; return { x: x * s, z: z * s, r: time ? -Math.PI / 2 : Math.PI / 2 }; };
// pontos de caminho dos robôs. ab = abrigo
const P0 = [[-36, -1.6], [-36, 5.5], [-30, 0], [-24.6, 0], [-18, 1.8], [-16.5, -2.4], [-22.3, 5.9, 1], [-15.4, -6, 1], [-11, 1.8, 1], [-10.6, -1.6], [-6.4, 5.6], [-6.4, 8], [-6.4, 11], [-3.2, 3.6], [-3.2, -3.4], [-31, 11, 1], [-24, 11.2], [-20, 11, 1], [-16, 11], [-10.4, 11.4, 1], [-28.9, -3.4, 1], [-28.9, 3.4, 1]];
export const PONTOS = [...P0.map(p => ({ x: p[0], z: p[1], ab: p[2], l: 0 })), ...P0.map(p => ({ x: -p[0], z: -p[1], ab: p[2], l: 1 }))];
const reto = (a, q) => { const d = Math.hypot(q.x - a.x, q.z - a.z), n = Math.ceil(d / .3); for (let i = 0; i <= n; i++) if (blocked({ x: a.x + (q.x - a.x) * i / n, y: 0, z: a.z + (q.z - a.z) * i / n }, F.corpo, SOLIDOS)) return false; return true; };
let viz; export const vizinhos = () => viz ??= PONTOS.map((a, i) => PONTOS.map((q, j) => [j, Math.hypot(q.x - a.x, q.z - a.z)]).filter(([j, d]) => j !== i && d < 13 && reto(a, PONTOS[j])));
export function rota(de, ate, peso = () => 1) { const V = vizinhos(), D = PONTOS.map(() => 1e9), A = [], f = new Set([de]); D[de] = 0; while (f.size) { let u = -1; for (const i of f) if (u < 0 || D[i] < D[u]) u = i; f.delete(u); if (u === ate) break; for (const [v, d] of V[u]) { const n = D[u] + d * peso(v); if (n < D[v]) { D[v] = n; A[v] = u; f.add(v); } } } const r = []; for (let u = ate; u !== de; u = A[u]) { if (u == null) return []; r.unshift(u); } return r; }
export const altura = p => p.ag ? F.agach.h : F.corpo.h;
export function acerta(o, d, q) { // onde o tiro pega: { t, parte } ou nada
  const h = altura(q), cb = rayBox(o, d, { x0: q.x - .17, x1: q.x + .17, y0: q.y + h - .33, y1: q.y + h + .02, z0: q.z - .17, z1: q.z + .17 }), tr = rayBox(o, d, { x0: q.x - .29, x1: q.x + .29, y0: q.y + h * .42, y1: q.y + h - .33, z0: q.z - .29, z1: q.z + .29 }), pr = rayBox(o, d, { x0: q.x - .24, x1: q.x + .24, y0: q.y, y1: q.y + h * .42, z0: q.z - .24, z1: q.z + .24 }); const t = Math.min(cb, tr, pr); return t < 1e8 ? { t, parte: t === cb ? 'cab' : t === tr ? 'corpo' : 'perna' } : null;
}
export const dano = (a, parte, dist) => ARMAS[a].dano * (parte === 'cab' ? ARMAS[a].cab : parte === 'perna' ? ARMAS[a].perna : 1) * Math.max(.35, 1 - Math.max(0, dist - 8) * ARMAS[a].cai);
export function passoGranada(g, dt) { const n = Math.ceil(dt / .02), k = dt / n; for (let i = 0; i < n; i++) { g.vy -= 14 * k; for (const [e, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']]) { const a = g[e]; g[e] += g[v] * k; if (blocked({ x: g.x, y: g.y - .08, z: g.z }, { r: .08, h: .16 }, SOLIDOS)) { g[e] = a; g[v] *= -.42; if (e === 'y') { g.vx *= .8; g.vz *= .8; } } } } }
export { rayWorld };
