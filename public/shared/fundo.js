// Só na Cabeça: armas, corpo e regras de tiro, iguais no servidor e no navegador. Os mapas ficam em fundo-mapas.js.
import { blocked, rayBox, rayWorld } from './world.js';
export const F = { corpo: { r: .34, h: 1.75 }, agach: { r: .34, h: 1.2 }, anda: 5, pulo: 5.2, vida: 100, troca: 3, raioG: 6.5 };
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
export function facada(p, r, q, S) { const l = Math.hypot(q.x - p.x, q.z - p.z), a = Math.atan2(q.x - p.x, q.z - p.z), g = (u, v) => Math.abs(Math.atan2(Math.sin(u - v), Math.cos(u - v))); if (l > ARMAS.faca.alcance || Math.abs(q.y - p.y) > 1.3 || (l > .5 && g(a, r) > .75)) return 0; if (l > .1 && rayWorld({ x: p.x, y: p.y + 1.1, z: p.z }, { x: Math.sin(a), y: 0, z: Math.cos(a) }, S) < l - .2) return 0; return g(q.r, a) < 1 ? 2 : 1; }
export const PRINCIPAIS = ['fuzil', 'luneta', 'rajada', 'escopeta'];
export { MAPAS } from './fundo-mapas.js';
export const altura = p => p.ag ? F.agach.h : F.corpo.h;
export function acerta(o, d, q) { // onde o tiro pega: { t, parte } ou nada
  const h = altura(q), cb = rayBox(o, d, { x0: q.x - .17, x1: q.x + .17, y0: q.y + h - .33, y1: q.y + h + .02, z0: q.z - .17, z1: q.z + .17 }), tr = rayBox(o, d, { x0: q.x - .29, x1: q.x + .29, y0: q.y + h * .42, y1: q.y + h - .33, z0: q.z - .29, z1: q.z + .29 }), pr = rayBox(o, d, { x0: q.x - .24, x1: q.x + .24, y0: q.y, y1: q.y + h * .42, z0: q.z - .24, z1: q.z + .24 }); const t = Math.min(cb, tr, pr); return t < 1e8 ? { t, parte: t === cb ? 'cab' : t === tr ? 'corpo' : 'perna' } : null;
}
export const dano = (a, parte, dist) => ARMAS[a].dano * (parte === 'cab' ? ARMAS[a].cab : parte === 'perna' ? ARMAS[a].perna : 1) * Math.max(.35, 1 - Math.max(0, dist - 8) * ARMAS[a].cai);
export function passoGranada(g, dt, S) { const n = Math.ceil(dt / .02), k = dt / n; for (let i = 0; i < n; i++) { g.vy -= 14 * k; for (const [e, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']]) { const a = g[e]; g[e] += g[v] * k; if (blocked({ x: g.x, y: g.y - .08, z: g.z }, { r: .08, h: .16 }, S)) { g[e] = a; g[v] *= -.42; if (e === 'y') { g.vx *= .8; g.vz *= .8; } } } } }
export { rayWorld };
