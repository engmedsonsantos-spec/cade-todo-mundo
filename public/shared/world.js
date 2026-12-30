// Regras e mapas usados tanto pelo servidor quanto pelo navegador.
// Medidas em metros. y = altura. Um mapa é uma lista de paredes + objetos.

import { NEW_TYPES, NEW_OPTIONAL, NEW_MAPS } from './mapas-novos.js';

export const RULES = {
  maxPlayers: 4, hideTime: 25, endTime: 9,
  walk: 3.6, run: 5.4, jump: 5.2, gravity: 14,
  ammo: 18, shotCooldown: 350, wall: 3.1,
};

// nome, largura (x), altura (y), profundidade (z), corações, pode virar?
const T = (nome, w, h, d, hearts, hide = true) => ({ nome, w, h, d, hearts, hide });
const P = (nome, w, h, d, hearts) => ({ nome, w, h, d, hearts, hide: true, parede: true });
export const TYPES = {
  mesa: T('Mesa de escritório', 1.5, .75, .75, 3),
  cadeiraGiro: T('Cadeira giratória', .6, 1.02, .6, 2),
  monitor: T('Monitor', .6, .5, .2, 1),
  caixa: T('Caixa de papelão', .5, .42, .42, 1),
  lixeira: T('Lixeira', .34, .42, .34, 1),
  planta: T('Vaso de planta', .52, 1.2, .52, 2),
  impressora: T('Impressora', .66, .98, .6, 2),
  bebedouro: T('Bebedouro', .36, 1.28, .36, 2),
  arquivo: T('Arquivo de aço', .46, 1.22, .55, 2),
  sofa: T('Sofá', 1.8, .8, .8, 3),
  estante: T('Estante de livros', 1.1, 1.95, .38, 3),
  extintor: T('Extintor', .24, .56, .24, 1),
  cafeteira: T('Cafeteira', .3, .4, .3, 1),
  geladeira: T('Geladeira', .7, 1.75, .68, 3),
  mochila: T('Mochila', .36, .46, .26, 1),
  mesaReuniao: T('Mesa de reunião', 2.8, .75, 1.2, 3, false),
  balcao: T('Balcão', 1.5, .92, .6, 3),
  pallet: T('Pallet com caixas', 1.2, 1.15, 1, 3),
  tambor: T('Tambor', .6, .9, .6, 2),
  cone: T('Cone', .4, .7, .4, 1),
  caixote: T('Caixote de madeira', .8, .8, .8, 2),
  bancada: T('Bancada', 1.8, .9, .75, 3),
  ferramentas: T('Caixa de ferramentas', .52, .32, .28, 1),
  pneus: T('Pilha de pneus', .72, .66, .72, 2),
  cilindro: T('Cilindro de gás', .3, 1.45, .3, 2),
  prateleira: T('Prateleira industrial', 2.2, 2.3, .7, 3, false),
  empilhadeira: T('Empilhadeira', 1.2, 2.1, 2.5, 3, false),
  torno: T('Torno mecânico', 1.9, 1.25, .8, 3),
  cama: T('Cama', 1.5, .75, 2.05, 3),
  criado: T('Criado-mudo', .46, .52, .4, 1),
  abajur: T('Abajur', .32, .5, .32, 1),
  poltrona: T('Poltrona', .86, .92, .8, 2),
  tv: T('Rack com TV', 1.6, 1.15, .42, 3),
  mesaJantar: T('Mesa de jantar', 1.6, .76, .9, 3),
  cadeira: T('Cadeira', .45, .94, .45, 2),
  fogao: T('Fogão', .6, .92, .6, 2),
  vaso: T('Vaso sanitário', .4, .76, .66, 2),
  lavadora: T('Máquina de lavar', .6, .9, .6, 2),
  armario: T('Guarda-roupa', 1.4, 2.05, .58, 3),
  puff: T('Puff', .56, .42, .56, 1),
  bola: T('Bola', .3, .3, .3, 1),
  ...NEW_TYPES,
  // objetos que ficam presos na parede
  quadro: P('Quadro', 1.05, .74, .06, 2), relogio: P('Relógio de parede', .46, .46, .08, 1), avisos: P('Mural de avisos', 1.3, .85, .06, 2), placaSaida: P('Placa de saída', .72, .28, .06, 1), arCond: P('Ar-condicionado', .95, .32, .24, 2), tvParede: P('TV de parede', 1.2, .7, .08, 2),
  espelho: P('Espelho', .6, .92, .05, 1), prateleirinha: P('Prateleira com vasos', .84, .4, .22, 2), telefone: P('Telefone de parede', .24, .36, .13, 1), quadroLuz: P('Quadro de luz', .5, .7, .14, 1), casinha: P('Casinha de passarinho', .34, .46, .3, 1), vasoParede: P('Vaso de parede', .5, .6, .26, 1),
};
// tipos pequenos que podem sumir de uma rodada para outra (evita decorar o mapa)
const OPTIONAL = new Set(['caixa', 'lixeira', 'planta', 'extintor', 'mochila', 'cone', 'caixote', 'ferramentas', 'pneus', 'cilindro', 'tambor', 'puff', 'bola', 'cadeira', 'cadeiraGiro', 'monitor', 'abajur', 'cafeteira', ...NEW_OPTIONAL]);

const PERSON = { w: .5, h: 1.72, d: .5, hearts: 2 };
export const shape = t => TYPES[t] || PERSON;

/* ---------- mapas ---------- */
// parede ao longo de x (horizontal no mapa) ou de z, com vãos de porta de 1,6 m
const wx = (z, a, b, doors = []) => ({ ax: 'x', c: z, a, b, doors });
const wz = (x, a, b, doors = []) => ({ ax: 'z', c: x, a, b, doors });
const H = Math.PI / 2;
const N = 0, S = Math.PI, L = H, O = -H; // frente do objeto: N=+z, S=-z, L=+x, O=-x

function workstation(x, z, r) { // mesa + monitor + cadeira
  const s = Math.sin(r), c = Math.cos(r);
  return [['mesa', x, z, r], ['monitor', x - s * .15, z - c * .15, r, .75], ['cadeiraGiro', x + s * .8, z + c * .8, r + S]];
}

export const MAPS = {
  escritorio: {
    nome: 'Escritório', w: 26, d: 18, wall: '#eef0ea', trim: '#1f7a72', floor: 'carpete', sky: '#a9d6e5',
    walls: [wx(-2, -13, 13, [-9, 0, 9]), wz(-5, -9, -2), wz(4, -9, -2), wz(7, -2, 9, [3.5])],
    seeker: [0, 1.2], hiders: [[-11.5, -.9], [-1, 6.6], [5.4, 0], [10, 1]],
    props: [
      // sala de reunião
      ['mesaReuniao', -9, -5.8, 0], ['cadeiraGiro', -10, -4.7, S], ['cadeiraGiro', -9, -4.7, S], ['cadeiraGiro', -8, -4.7, S],
      ['cadeiraGiro', -10, -6.9, N], ['cadeiraGiro', -9, -6.9, N], ['cadeiraGiro', -8, -6.9, N], ['tv', -9, -8.65, N],
      ['planta', -12.5, -8.5, 0], ['planta', -5.6, -8.5, 0], ['arquivo', -12.55, -3.2, L], ['lixeira', -5.6, -2.7, 0], ['mochila', -10.9, -5.2, .4],
      // copa
      ['balcao', -3.6, -8.55, N], ['balcao', -2.05, -8.55, N], ['cafeteira', -3.7, -8.55, N, .92], ['geladeira', -.7, -8.5, N], ['bebedouro', .3, -8.65, N],
      ['mesaJantar', 1.7, -5.5, 0], ['cadeira', 1.3, -4.7, S], ['cadeira', 2.1, -4.7, S], ['cadeira', 1.3, -6.3, N], ['cadeira', 2.1, -6.3, N],
      ['lixeira', 1.1, -8.6, 0], ['planta', 3.4, -8.5, 0], ['sofa', -4.4, -4.8, L], ['puff', -2.9, -4.2, 0], ['extintor', 3.6, -2.6, 0],
      // diretoria
      ...workstation(8, -6.2, S), ['sofa', 12.4, -5, O], ['planta', 12.5, -8.5, 0], ['estante', 5.2, -8.65, N], ['estante', 6.4, -8.65, N], ['poltrona', 10.6, -3.4, S],
      ['arquivo', 4.45, -4.6, L], ['arquivo', 4.45, -5.2, L], ['caixa', 9.8, -8.5, .2], ['caixa', 9.8, -8.5, .1, .42], ['mochila', 6.7, -5.9, .3],
      // área aberta
      ...workstation(-10.5, 2, N), ...workstation(-8.8, 2, N), ...workstation(-7.1, 2, N), ...workstation(-10.5, 1.2, S), ...workstation(-8.8, 1.2, S),
      ...workstation(-10.5, 6.4, N), ...workstation(-8.8, 6.4, N), ...workstation(-7.1, 6.4, N), ...workstation(-10.5, 5.6, S), ...workstation(-7.1, 5.6, S),
      ...workstation(-3, 4.4, N), ...workstation(-1.3, 4.4, N), ...workstation(-3, 3.6, S), ...workstation(3.6, 4.4, N), ...workstation(3.6, 3.6, S),
      ['impressora', 6.5, 6.3, O], ['impressora', 6.5, 7.1, O], ['bebedouro', 6.65, 1.4, O], ['lixeira', 6.6, 5.5, 0], ['lixeira', -5.4, 1.6, 0], ['lixeira', -12.6, 4, 0],
      ['planta', -12.5, 8.5, 0], ['planta', 6.4, 8.5, 0], ['planta', -4.6, -1.5, 0], ['planta', 4.4, -1.5, 0], ['arquivo', -4.2, 8.6, S], ['arquivo', -3.7, 8.6, S], ['arquivo', -3.2, 8.6, S],
      ['sofa', 1.4, 8.45, S], ['puff', 3, 8.3, 0], ['caixa', -12.6, -1, L], ['caixa', -12.6, -1, L, .42], ['mochila', -5.6, 6.2, 1], ['extintor', -5.5, -1.7, 0], ['mochila', 2.4, 5.4, .3],
      // almoxarifado
      ['estante', 12.75, 1, O], ['estante', 12.75, 2.2, O], ['estante', 12.75, 5.2, O], ['estante', 9, 8.75, S], ['estante', 10.2, 8.75, S],
      ['caixa', 8, 8.5, .1], ['caixa', 7.6, 7.7, 1.4], ['caixa', 8, 8.5, .3, .42], ['caixa', 10, 4.6, .5], ['caixa', 10.7, 4.8, 0], ['caixa', 10.3, 5.6, 1.1], ['caixa', 12.5, 3.6, L],
      ['arquivo', 7.45, -1.2, L], ['arquivo', 7.45, -.6, L], ['arquivo', 7.45, 0, L], ['impressora', 11.8, 8.5, S], ['cadeiraGiro', 12.4, 7.4, O], ['extintor', 7.4, 1.8, 0], ['lixeira', 7.4, 5.6, 0],
    ],
  },
  galpao: {
    nome: 'Galpão', w: 28, d: 20, wall: '#c9d0cf', trim: '#e2542b', floor: 'concreto', sky: '#f3c77b',
    walls: [wz(6, -10, 10, [-5, 5]), wx(0, 6, 14, [11.5])],
    seeker: [2, 0], hiders: [[-12, 0], [-4, 8.5], [9, -4], [11.5, 5]],
    props: [
      ['prateleira', -11, -7, 0], ['prateleira', -8.7, -7, 0], ['prateleira', -6.4, -7, 0], ['prateleira', -11, -4, 0], ['prateleira', -8.7, -4, 0], ['prateleira', -6.4, -4, 0],
      ['pallet', -13.2, -9.2, 0], ['pallet', -11.8, -9.3, 0], ['pallet', -9.5, -9.3, 0], ['pallet', -4, -7, H], ['pallet', -4, -4.2, H], ['pallet', -2.4, -9.2, 0],
      ['caixote', -7.5, -9.4, .1], ['caixote', -6.5, -9.4, 0], ['caixote', -6.5, -9.4, .2, .8], ['caixote', -13.4, -5.4, 0], ['caixote', -4.2, -2, .3],
      ['empilhadeira', -.8, -4.6, .0], ['cone', -2.3, -2.9, 0], ['cone', .7, -2.9, 0], ['cone', .8, -6.5, 0], ['cone', -2.2, -6.5, 0],
      ['tambor', 5.5, -9.5, 0], ['tambor', 4.8, -9.5, 0], ['tambor', 5.5, -8.8, 0], ['tambor', 4.1, -9.5, 0], ['tambor', 5.5, -2.2, 0], ['tambor', 5.5, -1.5, 0],
      ['cilindro', 5.7, 1, 0], ['cilindro', 5.7, 1.4, 0], ['cilindro', 5.7, 1.8, 0], ['cilindro', 5.7, 2.2, 0], ['extintor', 5.7, -3.4, 0],
      ['pallet', -13.1, 2.5, H], ['pallet', -13.1, 4, H], ['pallet', -9.4, 3, 0], ['pallet', -7.9, 3, 0], ['pallet', -9.4, 4.3, 0], ['caixote', -7.9, 4.3, 0], ['caixote', -7.9, 4.3, .2, .8],
      ['tambor', -10.6, 3, 0], ['tambor', -10.6, 3.8, 0], ['pneus', -13.4, 6.4, 0], ['pneus', -13.4, 7.3, 0], ['pneus', -12.5, 9.4, 0], ['pneus', -13.4, 9.4, 0], ['pneus', -12.9, 8.4, 0],
      ['caixa', -8, 9.5, .2], ['caixa', -7.3, 9.6, 0], ['caixa', -8, 9.5, 0, .42], ['caixa', -6.5, 9.4, .6], ['pallet', -4.5, 5, 0], ['pallet', -3, 5, 0], ['pallet', -3, 6.3, 0], ['caixote', -4.4, 6.3, .15],
      ['tambor', .5, 6, 0], ['tambor', 1.2, 6, 0], ['tambor', .8, 6.7, 0], ['cone', 2.2, 5, 0], ['caixote', 3.5, 9.4, 0], ['caixote', 4.5, 9.4, .1], ['caixote', 5.4, 9.4, 0], ['caixote', 4.5, 9.4, 0, .8],
      ['ferramentas', -.5, 9.6, 0], ['bancada', -1.8, 9.5, S], ['ferramentas', -2.1, 9.5, S, .9], ['lixeira', .3, 9.7, 0], ['cone', -5.6, 1, 0], ['cone', -11.6, 1.2, 0], ['caixa', 2.4, -9.6, .3], ['caixa', 1.6, -9.5, 0],
      // oficina
      ['torno', 8.2, -9.4, N], ['torno', 10.6, -9.4, N], ['bancada', 13.5, -7, O], ['bancada', 13.5, -5, O], ['ferramentas', 13.5, -7.2, O, .9], ['ferramentas', 13.4, -4.8, O, .9],
      ['bancada', 9.6, -6, 0], ['ferramentas', 9.3, -6, .2, .9], ['cilindro', 13.7, -9.6, 0], ['cilindro', 13.3, -9.6, 0], ['tambor', 6.5, -8, 0], ['tambor', 6.5, -7.3, 0], ['lixeira', 6.4, -3.4, 0],
      ['pneus', 7, -.7, 0], ['pneus', 7.9, -.7, 0], ['ferramentas', 9.4, -.5, 0], ['ferramentas', 12.4, -9.6, .2], ['caixote', 13.4, -2.8, 0], ['extintor', 9, -.4, 0], ['cadeiraGiro', 9.6, -5.1, S], ['prateleira', 13.4, -.6, 0, 0, 1],
      // administração
      ...workstation(8, 8.6, S), ...workstation(10, 8.6, S), ['arquivo', 13.6, 9.2, O], ['arquivo', 13.6, 8.6, O], ['arquivo', 13.6, 8, O], ['impressora', 13.5, 6.6, O], ['bebedouro', 13.7, 5.6, O],
      ['sofa', 13.4, 3.2, O], ['planta', 13.5, 1.6, 0], ['planta', 6.5, 9.5, 0], ['mesaJantar', 9.4, 5.2, 0], ['cadeira', 9, 6, S], ['cadeira', 9.8, 6, S], ['cadeira', 9, 4.4, N], ['cadeira', 9.8, 4.4, N],
      ['estante', 7.6, .35, N], ['estante', 8.8, .35, N], ['lixeira', 6.4, 3.4, 0], ['extintor', 6.35, 6.6, 0], ['mochila', 11.4, 8.9, .3], ['caixa', 12, 9.5, 0],
    ].filter(p => !(p[0] === 'prateleira' && p[5])),
  },
  casa: {
    nome: 'Casa', w: 22, d: 16, wall: '#f4e3c8', trim: '#8f3f2b', floor: 'madeira', sky: '#9fd0a4',
    walls: [wx(0, -11, 11, [-7, .5, 7.5]), wz(-3, -8, 0), wz(3, -8, 0), wz(1.5, 0, 8, [2.2]), wz(8, 0, 8, [5])],
    seeker: [-4, 2], hiders: [[-6, -3], [0, -3], [6, -3.4], [5, 2]],
    props: [
      // quarto de casal
      ['cama', -7.4, -6.8, N], ['criado', -8.6, -7.65, N], ['criado', -6.2, -7.65, N], ['abajur', -8.6, -7.65, 0, .52], ['abajur', -6.2, -7.65, 0, .52], ['armario', -10.6, -3.8, L], ['armario', -10.6, -2.3, L],
      ['poltrona', -3.7, -7.3, O], ['puff', -4.2, -5.6, 0], ['planta', -3.5, -.5, 0], ['mochila', -4.7, -7.6, .2], ['caixa', -10.6, -7.6, 0], ['caixa', -10.6, -7.6, .2, .42], ['tv', -10.7, -5.6, L], ['lixeira', -9, -.4, 0],
      // banheiro e escritório
      ['vaso', -2.4, -7.55, N], ['balcao', -.8, -7.6, N], ['lixeira', -1.8, -7.7, 0], ['lavadora', .7, -7.6, N], ['caixa', 1.4, -7.6, 0], ['planta', 2.6, -7.6, 0], ['armario', 2.6, -5, O], ['puff', -2.6, -4.6, 0],
      ['estante', -2.7, -2.6, L], ['caixa', 2.6, -3.6, .3], ['bola', 2.7, -.4, 0],
      // quarto das crianças
      ['cama', 9.8, -6.8, N], ['cama', 5, -6.8, N], ['criado', 8.7, -7.65, N], ['abajur', 8.7, -7.65, 0, .52], ['criado', 6.2, -7.65, N], ['abajur', 6.2, -7.65, 0, .52], ['bola', 7.4, -4.2, 0], ['bola', 5.2, -3, 0], ['puff', 7.6, -7.3, 0], ['puff', 3.7, -2.6, 0],
      ['armario', 10.6, -2.4, O], ['estante', 3.35, -4.4, L], ['mochila', 3.5, -5.3, .1], ['mochila', 6.8, -6, .5], ...workstation(5, -.6, S), ['caixa', 10.6, -.5, 0], ['caixa', 10.6, -1.1, .2],
      // sala
      ['sofa', -7, 5.6, S], ['sofa', -9.4, 3.8, L], ['poltrona', -4.8, 4.2, O], ['tv', -5.2, .4, N], ['puff', -7.4, 3.6, 0], ['puff', -6.6, 3.7, 0], ['estante', -10.7, 6.6, L], ['estante', -10.7, 5.4, L], ['planta', -10.5, .5, 0], ['planta', -10.5, 7.5, 0],
      ['criado', -8.4, 5.7, S], ['abajur', -8.4, 5.7, 0, .52], ['mesaJantar', -2, 5.8, H], ['cadeira', -2.8, 5.4, L], ['cadeira', -2.8, 6.2, L], ['cadeira', -1.2, 5.4, O], ['cadeira', -1.2, 6.2, O], ['planta', 1.1, 7.5, 0], ['bola', -5.4, 7.6, 0], ['mochila', -4.6, 7.7, .2], ['lixeira', 1.2, .5, 0], ['criado', -2.6, .4, N], ['abajur', -2.6, .4, 0, .52],
      // cozinha
      ['geladeira', 2, 7.5, S], ['balcao', 3.2, 7.6, S], ['fogao', 4.35, 7.6, S], ['balcao', 5.5, 7.6, S], ['balcao', 7, 7.6, S], ['cafeteira', 5.4, 7.6, S, .92], ['mesaJantar', 4.6, 3.6, 0], ['cadeira', 4.2, 4.4, S], ['cadeira', 5, 4.4, S], ['cadeira', 4.2, 2.8, N], ['cadeira', 5, 2.8, N],
      ['bebedouro', 7.7, 3.2, O], ['lixeira', 7.7, 2.6, 0], ['planta', 2, .5, 0], ['geladeira', 5.6, .45, N], ['caixa', 7.6, 1.6, 0],
      // lavanderia
      ['lavadora', 10.6, 7.2, O], ['lavadora', 10.6, 6.4, O], ['balcao', 10.6, 5, O], ['ferramentas', 10.6, 4.9, O, .92], ['caixa', 8.5, 7.6, 0], ['caixa', 8.5, 7.6, .3, .42], ['caixa', 9.2, 7.6, .1], ['cilindro', 10.8, .3, 0], ['lixeira', 8.4, 2.6, 0], ['bola', 8.4, 3.2, 0], ['ferramentas', 10.6, 3.4, H], ['estante', 10.7, 1.6, O], ['mochila', 8.4, 6.7, .3], ['lixeira', 9.6, .4, 0],
    ],
  },
  ...NEW_MAPS,
};

/* ---------- construção ---------- */
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// caixa alinhada aos eixos que envolve um objeto girado
export function aabb(type, x, y, z, r, pad = 0) {
  const s = shape(type), c = Math.abs(Math.cos(r)), n = Math.abs(Math.sin(r));
  const hx = s.c ? s.c / 2 + pad : (s.w * c + s.d * n) / 2 + pad, hz = s.c ? hx : (s.w * n + s.d * c) / 2 + pad;
  return { x0: x - hx, x1: x + hx, y0: y, y1: y + s.h + pad, z0: z - hz, z1: z + hz };
}
export const overlaps = (a, b, e = 0) => a.x0 < b.x1 - e && a.x1 > b.x0 + e && a.y0 < b.y1 - e && a.y1 > b.y0 + e && a.z0 < b.z1 - e && a.z1 > b.z0 + e;

export function buildMap(id, seed = 0, all = false) {
  const m = MAPS[id], rand = rng(seed), t = .1, W = m.w / 2, D = m.d / 2, top = m.top || RULES.wall;
  const walls = [
    { x0: -W - .2, x1: W + .2, y0: 0, y1: top, z0: -D - .2, z1: -D }, { x0: -W - .2, x1: W + .2, y0: 0, y1: top, z0: D, z1: D + .2 },
    { x0: -W - .2, x1: -W, y0: 0, y1: top, z0: -D, z1: D }, { x0: W, x1: W + .2, y0: 0, y1: top, z0: -D, z1: D },
  ];
  const put = (w, a, b, y0, y1) => b - a > .01 && walls.push(w.ax === 'x'
    ? { x0: a, x1: b, y0, y1, z0: w.c - t, z1: w.c + t } : { x0: w.c - t, x1: w.c + t, y0, y1, z0: a, z1: b });
  for (const w of m.walls) {
    let p = w.a;
    for (const d of w.doors) { put(w, p, d - .8, 0, top); if (!m.outdoor) put(w, d - .8, d + .8, 2.25, top); p = d + .8; }
    put(w, p, w.b, 0, top);
  }
  const src = m.props.map(([type, x, z, r = 0, y = 0]) => ({ type, x, y, z, r }));
  const holds = p => src.some(q => q !== p && q.y > p.y && Math.hypot(q.x - p.x, q.z - p.z) < .35);
  const props = src.filter(p => { const cut = rand() < .22; return all || !(cut && OPTIONAL.has(p.type) && !holds(p)); });
  props.forEach((p, i) => { p.i = i; p.box = aabb(p.type, p.x, p.y, p.z, p.r); });
  const { itens, vagas } = decora(id, m, walls, props, rng(seed + 77), all); for (const p of itens) { p.i = props.length; props.push(p); }
  const floor = { x0: -W - 1, x1: W + 1, y0: -1, y1: 0, z0: -D - 1, z1: D + 1 };
  const ceil = { x0: -W - 1, x1: W + 1, y0: top, y1: top + 1, z0: -D - 1, z1: D + 1 };
  return { id, def: m, walls, props, vagas, solids: [...walls, ...props.filter(p => !TYPES[p.type].parede).map(p => p.box), floor, ceil] };
}

/* ---------- paredes ---------- */
const NA_PAREDE = { padrao: ['quadro', 'relogio', 'avisos', 'placaSaida', 'arCond', 'tvParede', 'prateleirinha', 'telefone', 'espelho'], galpao: ['avisos', 'relogio', 'placaSaida', 'quadroLuz', 'telefone', 'quadroLuz', 'arCond'], casa: ['quadro', 'relogio', 'espelho', 'prateleirinha', 'arCond', 'quadro', 'tvParede'], parque: ['casinha', 'vasoParede', 'casinha', 'placaSaida'], escola: ['quadro', 'relogio', 'avisos', 'placaSaida', 'prateleirinha', 'arCond'], hotel: ['quadro', 'espelho', 'relogio', 'prateleirinha', 'telefone', 'placaSaida', 'quadro'] };
export function faces(walls) { // lados das paredes inteiras: n = para onde o lado olha, c = posição do plano, a..b = extensão
  const l = []; for (const w of walls) { if (w.y0 > 0) continue; const dx = w.x1 - w.x0, dz = w.z1 - w.z0; if (dx >= dz) l.push({ ax: 'x', nx: 0, nz: 1, c: w.z1, a: w.x0, b: w.x1, top: w.y1 }, { ax: 'x', nx: 0, nz: -1, c: w.z0, a: w.x0, b: w.x1, top: w.y1 }); else l.push({ ax: 'z', nx: 1, nz: 0, c: w.x1, a: w.z0, b: w.z1, top: w.y1 }, { ax: 'z', nx: -1, nz: 0, c: w.x0, a: w.z0, b: w.z1, top: w.y1 }); } return l;
}
export const naFace = (f, u, d) => f.ax === 'x' ? { x: u, z: f.c + f.nz * d } : { x: f.c + f.nx * d, z: u };
export const giroFace = f => Math.atan2(f.nx, f.nz);
export function facePerto(x, z, walls, max = 2) { let m = max, r = null; for (const f of faces(walls)) { const u = f.ax === 'x' ? x : z, d = f.ax === 'x' ? (z - f.c) * f.nz : (x - f.c) * f.nx; if (d > -.05 && d < m && u > f.a && u < f.b) { m = d; r = f; } } return r; }
function decora(id, m, walls, props, rand, all) { // espalha objetos nas paredes, sem tapar janela nem ficar atrás de móvel alto
  const itens = [], vagas = [], W = m.w / 2, D = m.d / 2, tipos = NA_PAREDE[id] || NA_PAREDE.padrao; let k = rand() * tipos.length | 0;
  for (const f of faces(walls)) {
    const fora = f.ax === 'x' ? Math.abs(Math.abs(f.c) - D) < .01 : Math.abs(Math.abs(f.c) - W) < .01; if (Math.abs(f.c) > (f.ax === 'x' ? D : W) + .01) continue; const a = Math.max(f.a, f.ax === 'x' ? -W : -D), b = Math.min(f.b, f.ax === 'x' ? W : D), us = [];
    if (fora && !m.outdoor) { const L = f.b - f.a, n = Math.floor(L / 4.5); for (let i = 1; i < n; i++) us.push((f.a + f.b) / 2 - L / 2 + i * L / n); } else for (let u = a + 1.1; u < b - 1; u += 2.3) us.push(u + (rand() - .5) * .5);
    for (const u of us) { const type = tipos[k++ % tipos.length], t = TYPES[type], y = type === 'placaSaida' || type === 'arCond' ? 2.15 : 1.75 - t.h / 2, q = naFace(f, u, t.d / 2 + .005), o = { type, x: q.x, y, z: q.z, r: giroFace(f), face: f }; o.box = aabb(type, o.x, o.y, o.z, o.r); if (u - t.w / 2 < a || u + t.w / 2 > b || y + t.h > f.top - .05 || props.some(p => overlaps(p.box, o.box, -.04)) || walls.some(w => overlaps(w, o.box, .01)) || itens.some(p => overlaps(p.box, o.box, -.1))) continue; (rand() < (all ? .8 : .55) ? itens : vagas).push(o); }
  } return { itens, vagas };
}

/* ---------- física e raios ---------- */
export function body(type) { // corpo usado para andar (independe do giro)
  const s = shape(type);
  return { r: Math.min(.42, Math.max(.13, (s.c || Math.min(s.w, s.d)) / 2)), h: Math.min(s.h, 1.9) };
}
const at = (p, b) => ({ x0: p.x - b.r, x1: p.x + b.r, y0: p.y + .001, y1: p.y + b.h, z0: p.z - b.r, z1: p.z + b.r });
export const blocked = (p, b, solids) => { const a = at(p, b); return solids.some(s => overlaps(a, s, .0005)); };

export function move(p, vx, vz, dt, b, solids) { // p: {x,y,z,vy,ground}
  for (const [k, v] of [['x', vx], ['z', vz]]) {
    const old = p[k]; if (!v) continue;
    const stuck = blocked(p, b, solids);
    p[k] += v * dt;
    if (blocked(p, b, solids) && !stuck) {
      const y = p.y; p.y += .22; // sobe degraus pequenos
      if (!p.ground || blocked(p, b, solids)) { p.y = y; p[k] = old; }
    }
  }
  p.vy -= RULES.gravity * dt;
  const y = p.y, ny = y + p.vy * dt;
  p.y = ny; p.ground = false;
  const a = at(p, b);
  for (const s of solids) if (overlaps(a, s, .0005)) {
    if (p.vy <= 0 && y >= s.y1 - .3) { p.y = Math.max(p.y, s.y1); p.vy = 0; p.ground = true; }
    else if (p.vy > 0 && y + b.h <= s.y0 + .05) { p.y = Math.min(p.y, s.y0 - b.h - .002); p.vy = 0; }
  }
  if (p.y < 0) { p.y = 0; p.vy = 0; p.ground = true; }
}

// tira um corpo de dentro de paredes ou móveis quando ele cresce
export function unstick(p, b, solids) {
  if (!blocked(p, b, solids)) return true;
  for (let d = .1; d < 2.2; d += .1) for (let k = 0; k < 16; k++) {
    const q = { x: p.x + Math.cos(k * Math.PI / 8) * d, y: p.y, z: p.z + Math.sin(k * Math.PI / 8) * d };
    if (!blocked(q, b, solids)) { p.x = q.x; p.z = q.z; return true; }
  }
  return false;
}

export function rayBox(o, d, b, tmin = 0) {
  let t0 = tmin, t1 = 1e9;
  for (const [k, lo, hi] of [['x', b.x0, b.x1], ['y', b.y0, b.y1], ['z', b.z0, b.z1]]) {
    if (Math.abs(d[k]) < 1e-8) { if (o[k] < lo || o[k] > hi) return Infinity; continue; }
    let a = (lo - o[k]) / d[k], c = (hi - o[k]) / d[k]; if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return Infinity;
  }
  return t0;
}
export function rayWorld(o, d, solids, tmin = 0) {
  let t = Infinity; for (const s of solids) t = Math.min(t, rayBox(o, d, s, tmin)); return t;
}
export function rayActor(o, d, a, tmin = 0) { // a: {x,y,z,r,prop} — caixa girada
  const s = shape(a.prop), c = Math.cos(a.r), n = Math.sin(a.r), dx = o.x - a.x, dz = o.z - a.z, g = .05;
  return rayBox({ x: dx * c - dz * n, y: o.y - a.y, z: dx * n + dz * c }, { x: d.x * c - d.z * n, y: d.y, z: d.x * n + d.z * c },
    { x0: -s.w / 2 - g, x1: s.w / 2 + g, y0: 0, y1: s.h + g, z0: -s.d / 2 - g, z1: s.d / 2 + g }, tmin);
}
