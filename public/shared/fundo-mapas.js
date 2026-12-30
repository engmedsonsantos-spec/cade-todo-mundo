// Mapas do Só na Cabeça. Cada um é desenhado só do lado Laranja (x < 0): o lado Azul é o mesmo, girado meia volta, para ser justo.
// b = caixa, c = cilindro, o = objeto pronto, x = caixote. piso: dá para andar em cima; v: só desenho; inv: só colisão; t: textura
import { blocked, aabb, move } from './world.js';
export const CORPO = { r: .34, h: 1.75 };
const b = (x, z, w, d, h, cor, y = 0, m = {}) => ({ f: 'b', x, z, w, d, h, cor, y, ...m }), c = (x, z, r, h, cor, y = 0, m = {}) => ({ f: 'c', x, z, r, w: r * 1.8, d: r * 1.8, h, cor, y, ...m }), o = (tipo, x, z, r = 0) => ({ f: 'o', tipo, x, z, r, y: 0 }), cx = (x, z, t, y = 0) => ({ f: 'x', x, z, w: t, d: t, h: t, y });
const muro = (x0, x1, z0, z1, h, cor, t = 'tijolo', y = 0, m = {}) => b((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, h, cor, y, { t, ...m }), saco = (x, z, y = 0) => b(x, z, .8, 3, 1.1, '#b9a06a', y, { saco: 1 });
const borda = (W, D, h, cor, t, m) => [muro(-W - 1, W + 1, -D - 1, -D, h, cor, t, 0, m), muro(-W - 1, W + 1, D, D + 1, h, cor, t, 0, m), muro(-W - 1, -W, -D, D, h, cor, t, 0, m), muro(W, W + 1, -D, D, h, cor, t, 0, m)];
// escada: começa em (x, z) no chão e sobe h na direção dir; devolve os degraus e o caminho para os robôs
const escada = (x, z, dir, h, larg, cor, t) => { const n = Math.round(h / .2), k = .36, [dx, dz] = { l: [1, 0], o: [-1, 0], s: [0, 1], n: [0, -1] }[dir], P = Array.from({ length: n }, (_, i) => { const q = (i + .5) * k; return b(x + dx * q, z + dz * q, dx ? k : larg, dx ? larg : k, .2 * (i + 1), cor, 0, { t }); }); P[0].liga = [[x - dx * .6, 0, z - dz * .6], [x + dx * (n * k + .6), h, z + dz * (n * k + .6)]]; return P; };
const M = '#e3c08a', M2 = '#d6ae74', M3 = '#c99a62', MU = { muro: 1 };
export const MAPAS = {
  fundo: {
    nome: 'Deserto: só no fundo', W: 41, D: 13, chao: 'areia', sp: [[-38.4, -6.6], [-38.4, 5], [-36.4, -6.2], [-37, 7], [-35.4, 5.4]],
    pt: [[-36, -1.6], [-36, 5.5], [-30, 0], [-24.6, 0], [-18, 1.8], [-16.5, -2.4], [-22.3, 5.9, 1], [-15.4, -6, 1], [-11, 1.8, 1], [-10.6, -1.6], [-6.4, 5.6], [-6.4, 8], [-6.4, 11], [-3.2, 3.6], [-3.2, -3.4], [-31, 11, 1], [-24, 11.2], [-20, 11, 1], [-16, 11], [-10.4, 11.4, 1], [-28.9, -3.4, 1], [-28.9, 3.4, 1]],
    lado: [muro(-43, -41, -15, 15, 7.5, M), muro(-41, -27, -11, -9, 7, M2), muro(-41, 0, 13, 15, 7, M2), muro(-27.5, 0, -9, -7, 6.4, M), muro(-27.5, -8.5, 7, 9, 6.4, M), muro(-4.2, 0, 7, 9, 6.4, M), muro(-4.2, -2.2, 9, 13, 6.4, M2),
      muro(-27.5, -26.5, -7, -1.75, 5.6, M3), muro(-27.5, -26.5, 1.75, 7, 5.6, M3), muro(-27.5, -26.5, -1.75, 1.75, 2, M3, 'tijolo', 3.6), muro(-18.4, -17.6, 9, 10.1, 6, M3), muro(-18.4, -17.6, 12, 13, 6, M3), muro(-18.4, -17.6, 10.1, 12, 2.8, M3, 'tijolo', 3.2),
      cx(-20, 5.95, 1.75), cx(-18.35, 6.2, .88), cx(-20, 5.95, .88, 1.75), cx(-13.2, -5.95, 1.75), cx(-13.2, -4.35, .88), saco(-9.6, 1.8), b(-23, -6.2, 5, 1.6, .85, M2, 0, { t: 'tijolo' }), cx(-24.6, -6.3, .88, .85), cx(-33, -4.6, 1.75), cx(-33, -2.95, .88), cx(-33.4, 8.4, 1.75), o('barril', -12, 9.8), o('barril', -22.6, 12.4), cx(-24.4, 9.75, .88), o('tambor', -4.9, -6.4), o('tambor', -5.6, -6.5), o('barril', -28.6, -8.2), o('barril', -29.4, -8.4)],
    meio: [c(0, 0, 1.45, .95, '#d6ae74', 0, { fonte: 1 })],
  },
  arena: {
    nome: 'Arena da mureta', W: 14, D: 8, chao: 'concreto', sp: [[-12.7, 0], [-12.7, -3], [-12.7, 3], [-12.7, -5.8], [-12.7, 5.8]],
    lado: [muro(-9.3, -8.7, -5.9, 5.9, 1.32, '#e07a4a'), muro(-5, -4.4, -5.6, -1.5, 1.32, '#d8d2c4'), muro(-5, -4.4, 1.5, 5.6, 1.32, '#d8d2c4'), b(-6.9, 0, 1, 1, 3.4, '#b9b2a2', 0, { t: 'concreto' }), b(-1.4, 7.1, 1.8, 1.8, 3.4, '#b9b2a2', 0, { t: 'concreto' })],
    meio: [...borda(14, 8, 5, '#c9c2b2', 'tijolo'), b(0, 0, .6, 4.4, 1.32, '#d8d2c4', 0, { t: 'tijolo' })],
  },
  templo: {
    nome: 'Templo da selva', W: 23, D: 14, chao: 'pedra', sp: [[-21.4, 0, 2.4], [-21.4, -3, 2.4], [-21.4, 3, 2.4], [-20, -6.5, 2.4], [-20, 6.5, 2.4]],
    lado: [muro(-23, -7.6, -14, 14, 2.4, '#9fb08a', 'tijolo', 0, { piso: 1 }), ...escada(-3.28, -9.2, 'o', 2.4, 3, '#b7bfa2', 'tijolo'), muro(-16.6, -15.7, -4.6, 4.6, 3.4, '#a9b48f', 'tijolo', 2.4), muro(-17, -15.3, -5, -4.2, 3.8, '#c0c7a6', 'tijolo', 2.4), muro(-17, -15.3, 4.2, 5, 3.8, '#c0c7a6', 'tijolo', 2.4), c(-8.6, -2.3, .4, 3.6, '#c0c7a6', 2.4), c(-8.6, 2.3, .4, 3.6, '#c0c7a6', 2.4),
      muro(-9, -8.3, 5, 8.6, .95, '#a9b48f', 'tijolo', 2.4), muro(-13.4, -11.8, 8.6, 10.2, 1.7, '#a9b48f', 'tijolo', 2.4), cx(-12.4, -7.6, 1.75, 2.4), cx(-12.4, -6.1, .88, 2.4), muro(-11.4, -10.6, 1.8, 3.4, 1.2, '#c0c7a6', 'tijolo', 2.4), ...[0, 1, 2, 3].map(i => muro(-22.6 + i * .5, -17.8 - i * .5, 9.6 + i * .5, 13.6 - i * .4, 1, i % 2 ? '#a9b48f' : '#c0c7a6', 'tijolo', 2.4 + i)), b(-3.2, 5.6, 1.7, 1.5, 1.25, '#7f8a78', 0, { t: 'concreto' }), b(-5.6, 1.2, 1.2, 1.2, 1.5, '#7f8a78', 0, { t: 'concreto' })],
    meio: [...borda(23, 14, 9, '#7f9a63', 'folha'), b(0, 0, 15.3, 3, .25, '#a8794c', 2.15, { t: 'madeira', piso: 1 }), ...[-1.55, 1.55].flatMap(z => [b(0, z, 15.3, .06, .06, '#6b4a2b', 3.25, { v: 1 }), ...[-6, -3, 0, 3, 6].map(x => b(x, z, .1, .1, .9, '#6b4a2b', 2.4, { v: 1 }))])],
  },
  caixotes: {
    nome: 'Galpão dos caixotes', W: 15, D: 9, chao: 'concreto', teto: 6.5, sp: [[-13.7, 0], [-13.7, -2.6], [-13.7, 2.6], [-13.7, -5.4], [-13.7, 5.4]],
    lado: [cx(-9.4, -3.8, 1.75), cx(-9.4, -2.1, .88), cx(-9.2, 4.3, 1.75), cx(-7.45, 4.3, 1.75), cx(-9.2, 4.3, 1.75, 1.75), cx(-7.6, 2.95, .88), cx(-4.4, .2, 1.75), cx(-4.4, 1.55, .88), cx(-4.4, .2, .88, 1.75), cx(-3.8, -6.6, 1.75), cx(-3.8, -5.2, .88), cx(-12.4, 8, 1.75), cx(-6.6, -8.1, 1.75), cx(-6.6, -8.1, 1.75, 1.75), o('tambor', -1.6, 7.9), o('tambor', -.9, 8.3), o('cone', -10.6, 7.6)],
    meio: borda(15, 9, 6.5, '#b9c3c4', 'metal'),
  },
  trem: {
    nome: 'Pátio dos trens', W: 20, D: 11, chao: 'brita', sp: [[-18.6, 0], [-18.6, -3], [-18.6, 3], [-18.6, -6.5], [-18.6, 6.5]],
    lado: [b(-9.6, -4.4, 9.6, 2.5, 3.3, '#b8453a', 0, { t: 'metal' }), b(-8.8, 4.2, 8, 2.5, 3.3, '#3f7f9a', 0, { t: 'metal' }), cx(-2.6, -7.8, 1.75), cx(-2.6, -6.4, .88), cx(-15.6, -.6, 1.75), cx(-15.6, .85, .88), cx(-12.2, 8.9, 1.75), cx(-10.5, 9.3, .88), cx(-1.7, 0, .88, .95), o('barril', -5.6, 1.6), o('barril', -16, 9.8), o('tambor', -7.4, -9.9), o('tambor', -6.7, -10.1), muro(-15.2, -14.4, -10.9, -7.6, 2.6, '#a9aca8', 'concreto')],
    meio: [...borda(20, 11, 5.5, '#b7a58c', 'tijolo'), b(0, 0, 6.4, 2.4, .95, '#59636b', 0, { t: 'metal' })],
  },
  neve: {
    nome: 'Posto nevado', W: 17, D: 10, chao: 'neve', sp: [[-15.6, 0], [-15.6, -3], [-15.6, 3], [-15.6, -6], [-15.6, 6]],
    lado: [muro(-11, -10.4, -2.9, 2.9, 1.25, '#9aa7b0', 'concreto'), muro(-11, -10.4, -2.9, 2.9, .9, '#9aa7b0', 'concreto', 2.05), muro(-11, -10.4, 4.7, 10, 2.95, '#9aa7b0', 'concreto'), muro(-11, -10.4, -10, -4.7, 2.95, '#9aa7b0', 'concreto'), muro(-11.6, -9.8, -10, 10, .3, '#f4f9fd', 'liso', 2.95), saco(-5.4, -3.4), saco(-6.2, 5), cx(-7.4, -7.8, 1.75), cx(-5.7, -8.2, .88), c(-3.1, 1.5, .32, 5, '#7a5236', 0, { pinho: 1 }), c(-2.6, -6.4, .32, 5, '#7a5236', 0, { pinho: 1 }), b(-3.4, 7.8, 2.6, 1.6, 1.3, '#e6f0f7', 0, { t: 'liso' }), o('barril', -13, 9.2), cx(-13, -9, .88)],
    meio: [...borda(17, 10, 4.6, '#dfeaf2', 'concreto'), b(0, 0, 1.2, 3, 1.2, '#9aa7b0', 0, { t: 'concreto' })],
  },
  piscina: {
    nome: 'Piscina vazia', W: 16, D: 9, chao: 'azulejo', teto: 6, sp: [[-14.6, 0, 1.2], [-14.6, -2.6, 1.2], [-14.6, 2.6, 1.2], [-14.6, -5.4, 1.2], [-14.6, 5.4, 1.2]],
    lado: [muro(-16, -9, -9, 9, 1.2, '#e9f3f2', 'azulejo', 0, { piso: 1 }), ...escada(-6.84, 0, 'o', 1.2, 2.4, '#bfe3ea', 'azulejo'), b(-3, -2.5, 1, 1.8, 1.32, '#ffcf33', 0, { t: 'azulejo' }), b(-3.6, 2.7, 1.8, 1, 1.75, '#ff8f5a', 0, { t: 'azulejo' }), b(-9.6, -5.4, .8, .8, 4.8, '#d3e6e6', 1.2, { t: 'azulejo' }), b(-9.6, 5.4, .8, .8, 4.8, '#d3e6e6', 1.2, { t: 'azulejo' }), muro(-12.4, -11.9, -4.6, -1.4, 1.3, '#58b5c4', 'azulejo', 1.2), muro(-12.4, -11.9, 1.4, 4.6, 1.3, '#58b5c4', 'azulejo', 1.2), b(-4.6, -7, 1.6, 1.4, 1.75, '#f3f4f0', 1.2, { t: 'azulejo' }), b(-2.4, 6.2, .5, 2, 1.25, '#58b5c4', 1.2, { t: 'azulejo' })],
    meio: [...borda(16, 9, 6, '#cfe8e8', 'azulejo'), muro(-9, 9, -9, -4.4, 1.2, '#e9f3f2', 'azulejo', 0, { piso: 1 }), muro(-9, 9, 4.4, 9, 1.2, '#e9f3f2', 'azulejo', 0, { piso: 1 })],
  },
  firma: {
    nome: 'Escritório', W: 16, D: 9.5, chao: 'carpete', teto: 3.3, sp: [[-14.6, 0], [-14.6, -2.6], [-14.6, 2.6], [-14.6, -5.4], [-14.6, 5.4]],
    lado: [muro(-9.8, -9.4, -9.5, -6.2, 3.3, '#e6e0d2', 'liso'), muro(-9.8, -9.4, -3.6, 3.4, 3.3, '#e6e0d2', 'liso'), muro(-9.8, -9.4, 6, 9.5, 3.3, '#e6e0d2', 'liso'), muro(-6.8, -2.6, -4.6, -4.4, 1.35, '#1f7a72', 'liso'), muro(-4.8, -4.6, -7.2, -4.6, 1.35, '#1f7a72', 'liso'), muro(-7, -2.8, 3.4, 3.6, 1.35, '#e8752a', 'liso'), muro(-5, -4.8, 3.6, 6.2, 1.35, '#e8752a', 'liso'), o('mesa', -6, -5.3), o('mesa', -3.6, -5.3), o('mesa', -6.2, 4.3, Math.PI), o('mesa', -3.7, 4.3, Math.PI), o('arquivo', -8.9, .6, 1.57), o('impressora', -5.6, -.4), o('planta', -8.8, -8.9), o('bebedouro', -8.8, 8.9, 1.57), o('sofa', -12.4, 8.8, Math.PI), o('estante', -12.4, -9.1), muro(-2.2, -1.8, 7, 9.5, 3.3, '#e6e0d2', 'liso')],
    meio: [...borda(16, 9.5, 3.3, '#e6e0d2', 'liso'), b(0, 0, 1, 3.6, 1.2, '#b9783f', 0, { t: 'madeira' })],
  },
  navio: {
    nome: 'Navio cargueiro', W: 19, D: 8, chao: 'deque', sp: [[-17.7, 0], [-17.7, -2.6], [-17.7, 2.6], [-17.7, -5.2], [-17.7, 5.2]],
    lado: [b(-10, -5.5, 6, 2.4, 2.6, '#e8452a', 0, { t: 'metal' }), b(-10.4, -5.5, 6, 2.4, 2.6, '#ffcf33', 2.6, { t: 'metal' }), b(-7.6, .9, 6, 2.4, 2.6, '#2f7de1', 0, { t: 'metal' }), b(-13, 5.8, 6, 2.4, 2.6, '#17a673', 0, { t: 'metal' }), cx(-2.7, -3.8, 1.75), cx(-2.7, -2.4, .88), cx(-4.6, 6, 1.75), cx(-6.1, 6.5, .88), o('barril', -15.4, -7.2), o('barril', -14.6, -7.4), c(-3.6, -7.1, .28, .9, '#2b313c')],
    meio: [...borda(19, 8, 8, '#fff', 'liso', { inv: 1 }), ...[-8.1, 8.1].flatMap(z => [b(0, z, 38.4, .08, .08, '#fff', 1.1, { v: 1 }), b(0, z, 38.4, .08, .08, '#fff', .6, { v: 1 }), ...Array.from({ length: 13 }, (_, i) => b(-18 + i * 3, z, .09, .09, 1.1, '#fff', 0, { v: 1 }))]), b(0, 0, 1.4, 1.4, 1.25, '#ff7a1f', 0, { t: 'metal' })],
  },
  metro: {
    nome: 'Estação do metrô', W: 19, D: 8, chao: 'brita', teto: 5.6, sp: [[-17.6, 4.4, 1], [-17.6, -4.4, 1], [-17.6, 6.4, 1], [-17.6, -6.4, 1], [-15.8, 5.4, 1]],
    lado: [b(-6.6, 0, 7.4, 2.6, 3.1, '#c7d0d5', .1, { t: 'metal' }), ...escada(-12, -.4, 'n', 1, 1.5, '#b9b2a2', 'concreto'), ...escada(-14.4, .4, 's', 1, 1.5, '#b9b2a2', 'concreto'), ...[-13.6, -8, -2.6].flatMap(x => [b(x, 4.9, .7, .7, 4.6, '#1f7a72', 1, { t: 'azulejo' }), b(x, -4.9, .7, .7, 4.6, '#1f7a72', 1, { t: 'azulejo' })]), b(-10.8, 7.2, 2.2, .7, .5, '#a8713a', 1, { t: 'madeira' }), b(-5.6, -7.3, 1.1, .9, 1.9, '#e8452a', 1, { t: 'liso' }), b(-5, 6.4, 2, 1.6, 1.3, '#ffcf33', 1, { t: 'liso' }), cx(-10.6, -6.4, .88, 1)],
    meio: [...borda(19, 8, 5.6, '#e6e0d2', 'azulejo'), muro(-19, 19, 2.2, 8, 1, '#c9c2b2', 'concreto', 0, { piso: 1 }), muro(-19, 19, -8, -2.2, 1, '#c9c2b2', 'concreto', 0, { piso: 1 })],
  },
  vila: {
    nome: 'Vila antiga', W: 18, D: 11, chao: 'pedra', sp: [[-16.6, 0], [-16.6, -3], [-16.6, 3], [-16.6, -6.5], [-16.6, 6.5]],
    lado: [muro(-11, -4.4, -6.6, -2.4, 6, '#e8b27a', 'reboco', 0, { casa: 1 }), muro(-10.4, -5, 3, 7, 5.4, '#e58f6b', 'reboco', 0, { casa: 1 }), cx(-13.4, .6, 1.75), cx(-13.4, 2, .88), b(-7.6, -10.2, 2.4, 1.3, 1.3, '#a8713a', 0, { t: 'madeira' }), saco(-3, 8.6), o('barril', -4, -7.3), o('barril', -3.3, -6.8), o('planta', -11.6, 4.4), o('planta', -4, 2.6), muro(-13, -12.4, -10.9, -7.8, 2.6, '#d9c79c', 'reboco'), cx(-9.4, 9.9, .88), b(-3.4, -.4, .6, 1.8, 1.1, '#c9b28a', 0, { t: 'tijolo' })],
    meio: [...borda(18, 11, 6.4, '#f0cf9a', 'reboco'), c(0, 0, 1.4, .95, '#c9c2b2', 0, { fonte: 1 })],
  },
  telhados: {
    nome: 'Telhados à noite', W: 18, D: 10.5, chao: 'asfalto', sp: [[-16.6, 0, 2.6], [-16.6, -2.6, 2.6], [-16.6, 2.6, 2.6], [-15, -5.6, 2.6], [-14.6, 1.4, 2.6]],
    lado: [muro(-18, -4, -10.5, 10.5, 2.6, '#8d5a4a', 'tijolo', 0, { piso: 1, topo: '#6f7480' }), ...escada(-3.2, -5.2, 's', 2.6, 1.6, '#59636b', 'metal'), b(-3.2, .4, 1.6, 1.84, 2.6, '#59636b', 0, { t: 'metal', piso: 1 }), b(-9.2, -3, 1.3, 1.3, 2.4, '#a8604a', 2.6, { t: 'tijolo' }), b(-10.6, 3.6, 2, 1.3, 1.25, '#c7d0d5', 2.6, { t: 'metal' }), c(-12.6, -8, 1.3, 2.4, '#7a4f38', 2.6), b(-15.4, 7.6, 3.4, 3.6, 2.7, '#9a6a58', 2.6, { t: 'tijolo' }), muro(-4.4, -4, 2.4, 4.6, .9, '#a8604a', 'tijolo', 2.6), muro(-4.4, -4, -4.6, -1.2, .9, '#a8604a', 'tijolo', 2.6), b(-7, 8.4, 1.6, 1.6, 1.7, '#8d99a3', 2.6, { t: 'metal' }), b(-1.6, 8.9, 1.6, 1.4, 1.4, '#17a673', 0, { t: 'metal' })],
    meio: [...borda(18, 10.5, 9, '#fff', 'liso', { inv: 1 }), b(0, -6.6, 8.2, 1.7, .2, '#a8794c', 2.4, { t: 'madeira', piso: 1 }), b(0, 6.6, 8.2, 1.7, .2, '#a8794c', 2.4, { t: 'madeira', piso: 1 })],
  },
};
const gira = p => ({ ...p, x: -p.x, z: -p.z, r: (p.r || 0) + (p.f === 'o' ? Math.PI : 0), liga: p.liga?.map(([x, y, z]) => [-x, y, -z]) });
const caixa = p => p.f === 'o' ? aabb(p.tipo, p.x, 0, p.z, p.r) : { x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y, y1: p.y + p.h, z0: p.z - p.d / 2, z1: p.z + p.d / 2 };
for (const id in MAPAS) {
  const m = MAPAS[id]; m.id = id; m.pecas = [...m.meio, ...m.lado, ...m.lado.map(gira)]; m.area = [-m.W, m.W, -m.D, m.D]; m.solidos = [...m.pecas.filter(p => !p.v).map(caixa), { x0: -m.W - 4, x1: m.W + 4, y0: -1, y1: 0, z0: -m.D - 4, z1: m.D + 4 }]; if (m.teto) m.solidos.push({ x0: -m.W - 4, x1: m.W + 4, y0: m.teto, y1: m.teto + 1, z0: -m.D - 4, z1: m.D + 4 });
  m.saida = (time, n) => { const [x, z, y = 0] = m.sp[n % 5], s = time ? -1 : 1; return { x: x * s, y, z: z * s, r: time ? -Math.PI / 2 : Math.PI / 2 }; };
  let N; m.nav = () => N ??= navega(m);
}
// pontos de caminho dos robôs: uma grade pelo chão e plataformas, ligada só onde dá mesmo para andar
function anda(a, q, S) { const p = { x: a.x, y: a.y, z: a.z, vy: 0, ground: true }, d = Math.hypot(q.x - a.x, q.z - a.z); for (let i = 0; i < d / 4.5 / .05 * 1.35 + 14; i++) { const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < .3 && Math.abs(p.y - q.y) < .3 && p.ground) return true; const v = l < .12 ? 0 : Math.min(4.5, l / .05) / l; move(p, dx * v, dz * v, .05, CORPO, S); } return false; }
function navega(m) {
  const S = m.solidos, G = { r: .4, h: 1.75 }, abrigo = (x, y, z) => S.some(s => s.y1 - y > 1 && s.y0 < y + .5 && s.x1 - s.x0 < 6 && x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1); let P = [];
  if (m.pt) P = [0, 1].flatMap(l => m.pt.map(([x, z, ab]) => ({ x: l ? -x : x, y: 0, z: l ? -z : z, ab, l })));
  else { const pisos = m.pecas.filter(p => p.piso).map(caixa), k = 1.2, nx = Math.floor((m.W - .7) / k), nz = Math.floor((m.D - .7) / k); for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) { const x = i * k, z = j * k; for (const y of new Set([0, ...pisos.filter(s => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1).map(s => +s.y1.toFixed(2))])) if (!blocked({ x, y: y + .01, z }, G, S)) P.push({ x, y, z, ab: abrigo(x, y, z), l: x < 0 ? 0 : 1 }); } for (const p of m.pecas) if (p.liga) { const a = P.length; p.liga.forEach(([x, y, z], i) => P.push({ x, y, z, l: x < 0 ? 0 : 1, par: a + 1 - i })); } }
  const max = m.pt ? 13 : 1.75; let V = P.map((a, i) => P.map((q, j) => [j, Math.hypot(q.x - a.x, q.z - a.z)]).filter(([j, d]) => j !== i && (a.par === j || (d < max && P[j].y - a.y < .3)) && anda(a, P[j], S)));
  const s = m.saida(0, 0); let ini = 0, b0 = 1e9; P.forEach((p, i) => { const d = Math.hypot(p.x - s.x, p.z - s.z) + Math.abs(p.y - s.y) * 9; if (d < b0) { b0 = d; ini = i; } }); const R = P.map(() => []); V.forEach((l, i) => l.forEach(([j]) => R[j].push([i]))); const alc = L => { const v = new Set([ini]), f = [ini]; while (f.length) for (const [j] of L[f.pop()]) if (!v.has(j)) { v.add(j); f.push(j); } return v; }, A = alc(V), B = alc(R), fica = P.map((_, i) => A.has(i) && B.has(i)), novo = []; let n = 0; fica.forEach((k, i) => { novo[i] = k ? n++ : -1; });
  V = V.filter((_, i) => fica[i]).map(l => l.filter(([j]) => fica[j]).map(([j, d]) => [novo[j], d])); P = P.filter((_, i) => fica[i]);
  const rota = (de, ate, peso = () => 1) => { // Dijkstra com fila de prioridade
    const D = new Float64Array(P.length).fill(1e9), O = [], H = [[0, de]], poe = x => { let i = H.push(x) - 1; while (i) { const q = (i - 1) >> 1; if (H[q][0] <= H[i][0]) break; [H[q], H[i]] = [H[i], H[q]]; i = q; } }, tira = () => { const t = H[0], u = H.pop(); if (H.length) { H[0] = u; for (let i = 0; ;) { let q = i * 2 + 1; if (q >= H.length) break; if (q + 1 < H.length && H[q + 1][0] < H[q][0]) q++; if (H[q][0] >= H[i][0]) break; [H[q], H[i]] = [H[i], H[q]]; i = q; } } return t; }; D[de] = 0;
    while (H.length) { const [d, u] = tira(); if (u === ate) break; if (d > D[u]) continue; for (const [v, w] of V[u]) { const q = d + w * peso(v); if (q < D[v]) { D[v] = q; O[v] = u; poe([q, v]); } } } const r = []; for (let u = ate; u !== de; u = O[u]) { if (u == null) return []; r.unshift(u); } return r; };
  return { pontos: P, viz: V, rota };
}
