// Mais 7 mapas e os objetos que só existem neles. Formato igual ao de world.js.
const T = (nome, w, h, d, hearts, hide = true) => ({ nome, w, h, d, hearts, hide });
export const NEW_TYPES = {
  // mercado
  gondola: T('Gôndola', 2.4, 1.7, .7, 3, false), freezer: T('Freezer', 1.6, .92, .8, 3), carrinho: T('Carrinho de compras', .56, 1, .9, 2),
  checkout: T('Caixa do mercado', 1.7, 1.12, .7, 3), frutas: T('Banca de frutas', 1.3, .95, .9, 3), cesta: T('Cesta de compras', .44, .34, .32, 1), melancia: T('Melancia', .4, .3, .3, 1),
  // escola
  carteira: T('Carteira escolar', .66, .76, .5, 2), lousa: T('Lousa', 1.9, 1.8, .5, 3), globo: T('Globo terrestre', .38, .56, .38, 1), escaninho: T('Armário escolar', .9, 1.8, .46, 3),
  // clínica
  maca: T('Maca', .76, .98, 1.95, 3), soro: T('Suporte de soro', .5, 1.75, .5, 2), cadeiraRodas: T('Cadeira de rodas', .66, .95, .95, 2), esqueleto: T('Esqueleto de aula', .5, 1.72, .4, 2), balanca: T('Balança', .4, 1.3, .52, 2), biombo: T('Biombo', 1.5, 1.7, .32, 3),
  // restaurante
  mesaRedonda: T('Mesa redonda', 1, .77, 1, 3), banqueta: T('Banqueta', .38, .72, .38, 1), fogaoGrande: T('Fogão industrial', 1.4, .98, .75, 3), barril: T('Barril', .62, .86, .62, 2), pizzas: T('Pilha de pizzas', .46, .4, .46, 1), jukebox: T('Jukebox', .82, 1.5, .55, 3),
  // academia
  esteira: T('Esteira', .78, 1.35, 1.7, 3), bicicleta: T('Bicicleta ergométrica', .5, 1.2, 1.05, 2), halteres: T('Suporte de halteres', 1.5, .95, .5, 3), supino: T('Banco de supino', 1.4, 1.15, 1.5, 3), kettlebell: T('Kettlebell', .24, .32, .2, 1), saco: T('Saco de pancada', .46, 1.7, .46, 2), bolaPilates: T('Bola de pilates', .66, .66, .66, 2),
  // hotel
  mala: T('Mala', .46, .72, .28, 1), carrinhoMalas: T('Carrinho de malas', 1.1, 1.75, .62, 3), piano: T('Piano', 1.5, 1.3, .66, 3), refri: T('Máquina de refrigerante', .9, 1.85, .76, 3),
  // parque
  arvore: { ...T('Árvore', 1.3, 2.5, 1.3, 3), c: .5 } /* c = largura do tronco, para poder passar embaixo da copa */, arbusto: T('Arbusto', .9, .78, .9, 2), banco: T('Banco de praça', 1.5, .86, .6, 3), poste: T('Poste de luz', .4, 2.45, .4, 2), pedra: T('Pedra', .84, .55, .7, 2), anao: T('Anão de jardim', .3, .64, .28, 1),
  hidrante: T('Hidrante', .36, .76, .36, 1), churrasqueira: T('Churrasqueira', .72, 1.02, .5, 2), piquenique: T('Mesa de piquenique', 1.6, .77, 1.5, 3), escorregador: T('Escorregador', .8, 1.9, 2.5, 3), fonte: T('Fonte', 2.2, 1.35, 2.2, 3, false),
};
export const NEW_OPTIONAL = ['cesta', 'melancia', 'globo', 'carrinho', 'soro', 'cadeiraRodas', 'banqueta', 'barril', 'pizzas', 'kettlebell', 'bolaPilates', 'saco', 'mala', 'arbusto', 'pedra', 'anao', 'hidrante', 'carteira'];

const wx = (z, a, b, doors = []) => ({ ax: 'x', c: z, a, b, doors });
const wz = (x, a, b, doors = []) => ({ ax: 'z', c: x, a, b, doors });
const N = 0, S = Math.PI, L = Math.PI / 2, O = -L;
const line = (t, x, z, dx, dz, n, r = 0, y) => Array.from({ length: n }, (_, i) => [t, x + dx * i, z + dz * i, r, ...(y ? [y] : [])]);
const aluno = (x, z) => [['carteira', x, z, S], ['cadeira', x, z + .55, S]]; // olhando para -z
const mesa4 = (x, z) => [['mesaRedonda', x, z, 0], ['cadeira', x, z - .82, N], ['cadeira', x, z + .82, S], ['cadeira', x - .82, z, L], ['cadeira', x + .82, z, O]];
const posto = (x, z, r) => { const s = Math.sin(r), c = Math.cos(r); return [['mesa', x, z, r], ['monitor', x - s * .15, z - c * .15, r, .75], ['cadeiraGiro', x + s * .8, z + c * .8, r + S]]; };

export const NEW_MAPS = {
  mercado: {
    nome: 'Supermercado', w: 26, d: 18, wall: '#f6f1e4', trim: '#d8342b', floor: 'azulejo', sky: '#9fd3ee', zones: [[-13, -9, 13, -5, 'concreto']],
    walls: [wx(-5, -13, 13, [-8, 6]), wz(1, -9, -5)],
    seeker: [4, 7.6], hiders: [[-10.6, 4], [-4.5, -3.8], [9.5, 2.6], [-5, -7]],
    props: [
      ...[-9, -6, -3, 0, 3].flatMap(x => line('gondola', x, -1.9, 0, 2.42, 3, L)),
      ...line('freezer', -12.5, -3.6, 0, 1.7, 4, L), ...line('geladeira', -12.6, 3.4, 0, .75, 3, L), ...line('checkout', -9, 6.6, 3, 0, 4, L),
      ...line('frutas', 6.2, -2.4, 1.9, 0, 3), ...line('frutas', 6.2, .2, 1.9, 0, 3), ['frutas', 12.4, -3, O], ['frutas', 12.4, -1.4, O], ['melancia', 7.1, 1.2, .3], ['melancia', 5.3, 1.1, 1], ['melancia', 9.1, -1.3, .5], ['melancia', 12.6, 0, 0], ['melancia', 12.6, .4, .6],
      ...line('carrinho', 12.4, 4, 0, 1, 4, O), ['carrinho', -4.6, .4, .2], ['carrinho', 1.6, 3.9, 1.2], ['carrinho', -7.6, -2.6, N], ['carrinho', 7.6, 4.6, .4],
      ['cesta', 11.4, 8.6, 0], ['cesta', 10.9, 8.6, 0], ['cesta', 10.4, 8.6, 0], ['cesta', -1.5, -2.2, .5], ['cesta', 4.6, 2.1, 1], ['cesta', -10.7, .4, .3],
      ['refri', -12.5, 8.3, L], ['refri', -12.5, 7.3, L], ['planta', 6.4, 8.5, 0], ['planta', 2.4, 8.5, 0], ['lixeira', -10.4, 8.6, 0], ['lixeira', 1.6, 7.9, 0], ['extintor', 12.8, 2.6, 0], ['extintor', -2, -4.7, 0], ['bebedouro', 9, 8.7, S], ['caixa', 9.4, -4.6, .2], ['caixa', 10.2, -4.6, 0], ['caixa', 2.8, -4.6, 0],
      // estoque e açougue
      ...line('pallet', -12.2, -8.4, 1.5, 0, 3), ['pallet', -5, -8.4, 0], ['caixote', -3.4, -8.5, .1], ['caixote', -2.5, -8.5, 0], ['caixote', -2.5, -8.5, .2, .8], ['caixa', -12.6, -5.6, 0], ['caixa', -12.6, -5.6, .2, .42], ['caixa', -12, -5.5, .1], ['caixa', -.9, -8.5, .3], ['caixa', .3, -8.6, 0], ['carrinho', -.2, -5.8, L], ['caixa', -7.2, -8.4, .4],
      ...line('balcao', 2.2, -8.6, 1.55, 0, 3, N), ['geladeira', 7.2, -8.5, N], ['geladeira', 8, -8.5, N], ['freezer', 9.6, -8.5, N], ['freezer', 11.4, -8.5, N], ['balanca', 12.6, -7, O], ['lixeira', 12.6, -5.5, 0], ['mesaJantar', 4, -6.4, 0], ['tambor', 1.5, -5.6, 0], ['caixa', 10, -5.5, 0],
    ],
  },
  escola: {
    nome: 'Escola', w: 26, d: 18, wall: '#f7e6b2', trim: '#2f62b5', floor: 'azulejo', sky: '#8ed0f0', zones: [[-13, -9, -4.4, -2, 'madeira'], [-4.4, -9, 4.4, -2, 'carpete'], [-13, 1.4, -3, 9, 'madeira']],
    walls: [wx(-2, -13, 13, [-6, 0, 9]), wx(1.4, -13, 13, [-5, 5]), wz(-4.4, -9, -2), wz(4.4, -9, -2), wz(-3, 1.4, 9)],
    seeker: [0, -.4], hiders: [[-11.8, -4], [2.8, -3], [-12, 4], [10.8, 6.4]],
    props: [
      ['lousa', -8.7, -8.6, N], ...[-11, -9.5, -8, -6.5].flatMap(x => [...aluno(x, -6.4), ...aluno(x, -4.8)]), ['estante', -12.75, -6, L], ['globo', -12.5, -8.5, 0], ['lixeira', -4.8, -8.6, 0], ['mochila', -10.3, -6.1, .2], ['mochila', -7.2, -4.4, .1], ['mochila', -5.6, -6.2, 1], ['planta', -6, -8.5, 0],
      // biblioteca
      ...line('estante', -3.7, -8.75, 1.15, 0, 3, N), ...line('estante', 1.6, -8.75, 1.15, 0, 2, N), ['estante', -2.6, -6, 0], ['estante', -1.45, -6, 0], ['estante', 1.5, -6, 0], ['estante', 2.65, -6, 0], ['poltrona', -3.8, -3.6, L], ['puff', -3, -2.8, 0], ['puff', 3.6, -4.4, 0], ['globo', .1, -8.6, 0], ['planta', 4, -2.5, 0], ['mochila', 3.9, -7.6, .2],
      // sala dos professores
      ['mesaReuniao', 8.6, -5.6, 0], ...line('cadeira', 7.6, -4.7, 1, 0, 3, S), ...line('cadeira', 7.6, -6.5, 1, 0, 3, N), ['sofa', 12.4, -5, O], ['balcao', 6, -8.6, N], ['cafeteira', 5.8, -8.6, N, .92], ['impressora', 7.3, -8.6, N], ['bebedouro', 8.1, -8.7, N], ['arquivo', 12.6, -8.5, O], ['arquivo', 12.6, -7.9, O], ['planta', 5, -2.6, 0], ['lixeira', 12.6, -2.5, 0], ['globo', 10, -8.6, 0],
      // corredor
      ...line('escaninho', -12.4, -1.65, .95, 0, 5, N), ...line('escaninho', 2.2, -1.65, .95, 0, 5, N), ...line('escaninho', -2.5, 1.05, .95, 0, 6, S), ...line('escaninho', 7.4, 1.05, .95, 0, 5, S), ['bebedouro', -7, 1.1, S], ['bebedouro', -7.5, 1.1, S], ['lixeira', -8.2, 1, 0], ['mochila', -10, 1.1, S], ['mochila', -11, 1.1, S], ['extintor', 12.7, -.4, 0], ['planta', -12.6, .9, 0],
      // sala 2
      ['lousa', -12.6, 5.6, L], ...[4, 5.6, 7.2].flatMap(z => [-9.6, -8, -6.4].flatMap(x => [['carteira', x, z, O], ['cadeira', x + .6, z, O]])), ['globo', -12.5, 2.2, 0], ['estante', -10, 8.75, S], ['estante', -8.8, 8.75, S], ['mochila', -8.8, 4.7, .3], ['mochila', -4.2, 8.5, .4], ['lixeira', -3.5, 2.2, 0], ['planta', -12.5, 8.4, 0],
      // refeitório
      ...[[0, 4.6], [0, 7], [4.6, 7]].flatMap(([x, z]) => [['mesaJantar', x, z, 0], ['cadeira', x - .4, z - .75, N], ['cadeira', x + .4, z - .75, N], ['cadeira', x - .4, z + .75, S], ['cadeira', x + .4, z + .75, S]]), ...line('balcao', 12.6, 4, 0, 1.55, 3, O), ['geladeira', 12.5, 8.5, O], ['refri', 9.4, 8.5, S], ['refri', 10.4, 8.5, S], ['lixeira', 8.5, 8.6, 0], ['lixeira', 8, 8.6, 0], ['bola', 7.2, 3, 0], ['bola', 10.4, 2.4, 0], ['bola', -2.4, 8.6, 0], ['cone', 9, 3.2, 0], ['cone', 10, 5.4, 0], ['mochila', 2.4, 5, .2], ['mochila', 2.6, 8.6, .3],
    ],
  },
  clinica: {
    nome: 'Clínica', w: 24, d: 16, wall: '#e6f3f1', trim: '#2a9d8f', floor: 'azulejo', sky: '#bfe3f2',
    walls: [wx(-1.6, -12, 12, [-9, -3, 3, 9]), wx(1.6, -12, 12, [-7, 6]), wz(-6, -8, -1.6), wz(0, -8, -1.6), wz(6, -8, -1.6), wz(0, 1.6, 8)],
    seeker: [0, 0], hiders: [[-9, -3], [3, -3.2], [-10.6, 4.4], [6, 3.4]],
    props: [
      ...[-12, -6, 0, 6].flatMap((x, i) => [['maca', x + 1.7, -6.8, N], ['balanca', x + 5.6, -6, O], ['cadeira', x + .5, -4, L], ['lixeira', x + .4, -2.2, 0], ['soro', x + .8, -7.4, 0], ...(i % 2 ? [['mesa', x + 4, -7.5, N], ['monitor', x + 4, -7.6, N, .75], ['cadeiraGiro', x + 4, -6.7, S]] : [['balcao', x + 4, -7.6, N], ['banqueta', x + 4, -6.7, 0]])]),
      ['esqueleto', -6.5, -7.5, O], ['esqueleto', 5.5, -7.5, O], ['biombo', -9.2, -5.4, L], ['biombo', 2.9, -5.4, L], ['armario', -.5, -3.8, O], ['armario', 11.5, -3.8, O], ['cadeiraRodas', -5.2, -3, L], ['cadeiraRodas', 7, -5.2, .3], ['planta', 5.5, -2.2, 0], ['planta', -.6, -2.2, 0], ['caixa', -6.5, -2.2, 0], ['extintor', 11.7, -2, 0],
      // corredor
      ['maca', -5.8, .9, L], ['maca', 9.6, .9, L], ['cadeiraRodas', 1.6, 1, O], ['cadeiraRodas', -11.4, .8, L], ['soro', -4.5, 1.1, 0], ['bebedouro', 11.7, -.8, O], ['planta', -11.6, -1.1, 0], ['planta', 11.6, 1.2, 0], ['lixeira', .2, 1.2, 0], ['extintor', -6, -1.3, 0], ['soro', 6, -1.2, 0],
      // sala de espera
      ...line('cadeira', -11.6, 3, 0, .6, 6, L), ...line('cadeira', -8.6, 7.6, .6, 0, 7, S), ...line('cadeira', -7.8, 4.9, .6, 0, 5, S), ...line('cadeira', -7.8, 4.4, .6, 0, 5, N), ['sofa', -.7, 6, O], ['balcao', -3.4, 2.4, N], ['balcao', -1.85, 2.4, N], ['monitor', -3.1, 2.4, N, .92], ['tv', -10.4, 1.95, N], ['planta', -11.6, 7.5, 0], ['planta', -.5, 7.5, 0], ['refri', -10.4, 7.5, S], ['bebedouro', -9.4, 7.7, S], ['puff', -9.7, 5.6, 0], ['lixeira', -4, 7.6, 0], ['mochila', -11.5, 6.8, .2],
      // enfermaria
      ...line('maca', 1.6, 6.9, 2.4, 0, 5, S), ...line('soro', 2.4, 7.5, 2.4, 0, 4), ...line('criado', .8, 7.6, 2.4, 0, 1, S), ['biombo', 4.5, 5.2, L], ['biombo', 9.2, 5.2, L], ['armario', 11.6, 3.4, O], ['cadeiraRodas', 2, 2.6, N], ['cadeiraRodas', 3, 2.6, N], ['cadeiraRodas', 9.8, 3, L], ['esqueleto', .6, 4, L], ['balanca', .5, 5, L], ['lixeira', 8, 2.1, 0], ['cadeira', 7.8, 4.6, S], ['caixa', 11.6, 5, 0], ['mala', 5.4, 7.6, .2],
    ],
  },
  restaurante: {
    nome: 'Restaurante', w: 24, d: 16, wall: '#f3d3b0', trim: '#7b2d26', floor: 'madeira', sky: '#f2a65a', zones: [[-12, -8, 7, -3, 'azulejo'], [7, -8, 12, -3, 'azulejo']],
    walls: [wx(-3, -12, 12, [-6, 3, 9.6]), wz(7, -8, -3)],
    seeker: [-1.6, 1.4], hiders: [[-10.8, -4], [5, -4.4], [-10.6, 6.6], [6, 6.6]],
    props: [
      ...[[-9.6, 0], [-9.6, 4], [-5.6, 0], [-5.6, 4], [-1.6, 4], [2.4, 4], [2.4, 0]].flatMap(([x, z]) => mesa4(x, z)),
      ...line('balcao', 7.4, .2, 0, 1.55, 4, O), ...line('banqueta', 6.6, 0, 0, .8, 7), ...line('barril', 11.6, -1.4, 0, .75, 3), ['geladeira', 11.6, 1.8, O], ['estante', 11.75, 3, O], ['estante', 11.75, 4.2, O], ['cafeteira', 7.4, .2, O, .92], ['barril', 11.6, 6.4, 0], ['pizzas', 7.4, 3.3, 0, .92],
      ['jukebox', -11.65, 2, L], ['piano', -7.6, 7.5, S], ['banqueta', -7.6, 6.7, 0], ['sofa', 1.2, 7.5, S], ['sofa', 3.4, 7.5, S], ['planta', -11.6, 7.5, 0], ['planta', -11.6, -2.5, 0], ['planta', 11.6, 7.5, 0], ['planta', -3.6, -2.4, 0], ['planta', 5.6, -2.4, 0], ['barril', -10.2, 7.5, 0], ['barril', -9.5, 7.5, 0], ['lixeira', .4, -2.6, 0], ['extintor', -7.4, -2.7, 0], ['pizzas', -3.4, 7.6, 0], ['bebedouro', -2.7, 7.7, S], ['puff', 5.2, 7.4, 0],
      // cozinha
      ...line('fogaoGrande', -10, -7.6, 1.5, 0, 3, N), ...line('balcao', -5.2, -7.65, 1.55, 0, 3, N), ...line('balcao', -9.6, -5.2, 1.55, 0, 3, N), ...line('balcao', -2.4, -5.2, 1.55, 0, 3, N), ['geladeira', -.5, -7.6, N], ['geladeira', .3, -7.6, N], ['freezer', 1.7, -7.55, N], ['freezer', 3.4, -7.55, N], ['pizzas', -8, -5.2, 0, .92], ['pizzas', -.9, -5.2, .2, .92], ['pizzas', 6.6, -7.6, 0], ['pizzas', 6.6, -7.1, 0], ['caixote', 5.4, -7.5, 0], ['caixa', -11.6, -7.6, 0], ['caixa', -11.6, -6.9, .1], ['caixa', -11.6, -7.6, .1, .42], ['barril', 6.6, -5.6, 0], ['lixeira', -11.7, -3.4, 0], ['lixeira', 6.6, -3.4, 0], ['cilindro', -11.7, -5.6, 0], ['cilindro', -11.7, -5.2, 0], ['extintor', 1.6, -3.4, 0], ['melancia', -5.1, -7.6, .3, .92], ['banqueta', .2, -4.2, 0],
      // banheiro
      ['vaso', 8, -7.6, N], ['vaso', 9.4, -7.6, N], ['vaso', 10.8, -7.6, N], ['balcao', 11.6, -5, O], ['lixeira', 11.7, -3.5, 0], ['planta', 7.5, -3.6, 0], ['lixeira', 8.7, -7.7, 0], ['lixeira', 10.1, -7.7, 0],
    ],
  },
  academia: {
    nome: 'Academia', w: 24, d: 16, wall: '#d9dde3', trim: '#e0492f', floor: 'borracha', sky: '#a9c7ff', zones: [[5, -8, 12, 0, 'azulejo'], [5, 0, 12, 8, 'madeira']],
    walls: [wz(5, -8, 8, [-4, 4]), wx(0, 5, 12, [10.6])],
    seeker: [2.8, 0], hiders: [[-10.4, 0], [-3, 5.6], [8.4, -3], [8.4, 4]],
    props: [
      ...line('esteira', -10.8, -6.9, 1.2, 0, 7, S), ...line('bicicleta', -10.8, -3.6, 1.2, 0, 7, S), ...line('halteres', -11.6, 2.6, 0, 1.6, 3, L), ...line('supino', -8.4, 2.6, 2.2, 0, 3, N), ['supino', -8.4, 6.4, N], ['supino', -6.2, 6.4, N], ...line('kettlebell', -10.4, 7.6, .4, 0, 5), ['kettlebell', -9.9, 4.4, 0], ['kettlebell', -5, 5.2, 0], ['kettlebell', -2.6, 3.4, .4],
      ...line('saco', -.6, 3.6, 1.6, 0, 3), ...line('saco', -.6, 6, 1.6, 0, 3), ['bolaPilates', 4.4, 7.4, 0], ['bolaPilates', 3.6, 7.5, 0], ['bebedouro', 4.7, -6.5, O], ['bebedouro', 4.7, -6, O], ['refri', -1, -7.5, N], ['refri', 0, -7.5, N], ['balcao', 2.2, -5.4, N], ['balcao', 3.7, -7.6, N], ['cadeiraGiro', 2.2, -6.2, N], ['monitor', 2.2, -5.4, S, .92], ['planta', -11.6, .8, 0], ['planta', 4.5, 1.6, 0], ['lixeira', 4.6, -2.2, 0], ['lixeira', -3.4, 7.6, 0], ['extintor', 4.7, -1.4, 0], ['mochila', -11.6, -2.2, .2], ['mochila', -2.4, -5.6, .4], ['sofa', 1.2, -2.4, N], ['pneus', -3.6, .6, 0], ['pneus', -2.8, .6, 0], ['caixote', -1.6, .6, 0], ['caixote', -.6, .7, .1],
      // vestiário
      ...line('escaninho', 5.9, -7.7, .95, 0, 6, N), ...line('escaninho', 11.7, -5.4, 0, .95, 3, O), ['banco', 7.4, -5.4, 0], ['banco', 9.4, -5.4, 0], ['banco', 7.4, -2.4, 0], ['mochila', 8.6, -2.4, .2], ['mochila', 8.4, -5.4, .3], ['mochila', 6, -.5, .1], ['balanca', 5.4, -2.4, L], ['lixeira', 11.6, -2, 0], ['vaso', 5.5, -.9, L], ['kettlebell', 11.7, -7.5, 0], ['lavadora', 7.6, -.45, S], ['lavadora', 8.3, -.45, S],
      // sala de dança
      ['bolaPilates', 11.5, 7.5, 0], ['bolaPilates', 10.7, 7.5, 0], ['bolaPilates', 11.5, 6.7, 0], ['bolaPilates', 6.4, 2.2, 0], ['bolaPilates', 7.6, 6.2, 0], ['caixote', 5.7, 7.5, 0], ['piano', 8.6, 7.6, S], ['planta', 11.6, 3, 0], ['puff', 5.6, 1, 0], ['puff', 6.4, .6, 0], ['kettlebell', 11.7, 4.4, 0], ['kettlebell', 11.7, 4.8, 0], ['bola', 9.2, 1, 0], ['mochila', 5.4, 6, L], ['tv', 7.8, .4, N], ['saco', 10.2, 5, 0],
    ],
  },
  hotel: {
    nome: 'Hotel', w: 26, d: 18, wall: '#f1ddd0', trim: '#7a2f55', floor: 'carpeteVinho', sky: '#c9b8ea', zones: [[-13, 1.8, 13, 9, 'marmore']],
    walls: [wx(-1.5, -13, 13, [-8, -1.5, 5, 11.5]), wx(1.8, -13, 13, [-6, 6]), wz(-6.5, -9, -1.5), wz(0, -9, -1.5), wz(6.5, -9, -1.5)],
    seeker: [0, .2], hiders: [[-8, -3.2], [5, -3.2], [-10, 6], [9, 6]],
    props: [
      ...[-13, -6.5, 0, 6.5].flatMap((x, i) => [['cama', x + 1.7, -7.8, N], ['criado', x + .6, -8.6, N], ['abajur', x + .6, -8.6, 0, .52], ['criado', x + 2.8, -8.6, N], ['abajur', x + 2.8, -8.6, 0, .52], ['armario', x + .45, -4.4, L], ['tv', x + 1.6, -2.2 + .3, S], ['mala', x + 3.4, -8.5, .1 * i], ['poltrona', x + 5.7, -8.3, O], ['balcao', x + 6.05, -6, O], ['planta', x + 6, -4.6, 0], ['lixeira', x + 4.4, -8.6, 0], [i % 2 ? 'puff' : 'mala', x + 2.9, -5.8, .4]]),
      // corredor
      ['carrinhoMalas', -11.4, 1.2, 0], ['planta', -12.6, -1, 0], ['planta', 12.6, 1.3, 0], ['refri', 9, 1.25, S], ['extintor', -4.6, -1.2, 0], ['extintor', 7.6, 1.5, 0], ['mala', -9.6, 1.45, 0], ['criado', 2.4, 1.45, S], ['abajur', 2.4, 1.45, 0, .52], ['criado', -2.6, 1.45, S], ['abajur', -2.6, 1.45, 0, .52], ['mala', 8, -1.2, 0], ['poltrona', 1.8, -.95, N],
      // saguão
      ...line('balcao', -3.1, 7.2, 1.55, 0, 5, N), ['monitor', -1.6, 7.2, S, .92], ['monitor', 1.6, 7.2, S, .92], ['cadeiraGiro', -1.6, 8.3, S], ['cadeiraGiro', 1.6, 8.3, S], ['sofa', -10, 3, N], ['sofa', -10, 7.4, S], ['poltrona', -12.3, 5.2, L], ['poltrona', -7.8, 5.2, O], ['mesaRedonda', -10, 5.2, 0], ['sofa', 10.4, 3, N], ['poltrona', 8.2, 5.2, L], ['poltrona', 12.4, 5.2, O], ['mesaRedonda', 10.4, 5.2, 0], ['piano', 8.4, 8.55, S], ['banqueta', 8.4, 7.8, 0], ['carrinhoMalas', 3.6, 3, .2], ['carrinhoMalas', -3.4, 3.2, 1.4],
      ...line('mala', 11.2, 8.6, .6, 0, 3), ['mala', 2.4, 4.2, .3], ['mala', -2.2, 4.4, .8], ['mala', 5.4, 8.5, 0], ['planta', -12.5, 8.4, 0], ['planta', -4.6, 8.4, 0], ['planta', 4.6, 8.4, 0], ['planta', -12.5, 2.4, 0], ['planta', 12.5, 2.4, 0], ['planta', -.6, 2.4, 0], ['abajur', -10, 5.2, 0, .77], ['refri', -7, 8.5, S], ['bebedouro', -6.2, 8.7, S], ['lixeira', 6.4, 8.6, 0], ['jukebox', .6, 2.25, N],
    ],
  },
  parque: {
    nome: 'Parque', w: 28, d: 20, top: 2.7, outdoor: true, wall: '#3f8f45', trim: '#2c6a34', floor: 'grama', sky: '#8fd3f5', zones: [[-14, -1, 14, 1, 'trilha'], [-1, -10, 1, 10, 'trilha'], [5, 3, 13, 9, 'areia']],
    walls: [wx(-2, -14, -2, [-8]), wx(2.2, 2, 14, [8]), wz(-3, 2.2, 10, [6])],
    seeker: [-3.4, 0], hiders: [[-11, -6], [9, -5], [-10, 6], [9, 6]],
    props: [
      ['fonte', 0, 0, 0], ['banco', 2.6, -1.6, N], ['banco', -2.4, 1.6, S], ['banco', 7, -1.5, N], ['banco', -9, 1.6, S], ['banco', 11, -1.5, N], ...line('poste', -12, 1.4, 6, 0, 2), ...line('poste', 4.6, -1.4, 4.4, 0, 2), ['poste', -1.4, -6, 0], ['poste', 1.4, 6.6, 0], ['hidrante', 13.4, 1.4, 0], ['hidrante', -4.6, -1.5, 0],
      // bosque
      ...[[-12.8, -8.8], [-10, -8.4], [-7.4, -8.8], [-4.6, -8.4], [-12.6, -5.6], [-9.4, -5.4], [-6, -5.8], [-3.2, -5.2], [-11.4, -3.4]].map(([x, z], i) => ['arvore', x, z, i]), ...[[-11.4, -7.4], [-8.6, -7], [-5.6, -7.2], [-3, -8.8], [-7.6, -4], [-13.2, -4], [-4.6, -3.4]].map(([x, z], i) => ['arbusto', x, z, i]), ['pedra', -8.6, -9.2, .3], ['pedra', -12.8, -7.2, 1], ['pedra', -4.4, -4.6, .6], ['pedra', -10.6, -4.6, .2], ['anao', -8, -5.6, .4], ['anao', -5.8, -9.4, 0], ['anao', -2.8, -3.2, 1],
      // piquenique
      ['piquenique', 5, -7, 0], ['piquenique', 8.6, -7, 0], ['piquenique', 5, -4, 0], ['piquenique', 11.6, -4.6, L], ['churrasqueira', 13.3, -8, O], ['churrasqueira', 11, -9.4, N], ['churrasqueira', 3, -9.4, N], ['tambor', 12.4, -9.4, 0], ['tambor', 6.8, -9.5, 0], ['tambor', 13.4, -2.4, 0], ['arvore', 1.9, -8, 1], ['arvore', 13, -6.4, 2], ['arvore', 8.4, -3.6, 3], ['arbusto', 2, -4, 0], ['arbusto', 9.4, -9.2, 1], ['arbusto', 5, -9.4, 2], ['cesta', 6.4, -5.6, .3], ['cesta', 9.9, -5.8, 1], ['cesta', 3.4, -5.6, 0], ['melancia', 6.6, -7.6, .3], ['melancia', 10.2, -7, .8], ['bola', 7, -3, 0], ['cadeira', 3.2, -7.2, L], ['mochila', 7, -6, .2], ['pedra', 13.2, -3.6, .4],
      // jardim
      ...line('arbusto', -13.3, 3.4, 0, 1.4, 5), ...line('arbusto', -11, 9.3, 1.6, 0, 4), ['arvore', -10.4, 4.4, 1], ['arvore', -6.8, 4.2, 2], ['arvore', -7.4, 7.6, 3], ['banco', -8.6, 5.8, N], ['banco', -11.7, 7, L], ...[[-12, 4.4], [-9.4, 7.8], [-5.6, 5.6], [-4, 9.3], [-5, 3], [-8.4, 3]].map(([x, z], i) => ['anao', x, z, i]), ['pedra', -5.6, 7.4, .5], ['pedra', -10.2, 8.2, 1.2], ['planta', -4, 3, 0], ['planta', -4, 8, 0], ['planta', -9, 4.2, 0],
      // parquinho
      ['escorregador', 6.6, 6, 0], ['escorregador', 11.4, 6.4, S], ['bola', 9, 7.8, 0], ['bola', 8, 4.2, 0], ['bola', 12.6, 4, 0], ['pneus', 9.2, 5, 0], ['pneus', 5.6, 8.4, 0], ['pneus', 12.6, 8.4, 0], ['caixote', 9.4, 8.9, 0], ['cone', 7.8, 8, 0], ['cone', 10, 3.6, 0], ['banco', 7, 9.5, S], ['banco', 11, 9.5, S], ['arvore', 3, 4, 1], ['arvore', 3, 8.4, 2], ['arbusto', 2.2, 6, 0], ['arbusto', 4, 9.3, 1], ['arbusto', 13.4, 9.3, 2], ['pedra', 4.2, 5.4, .3], ['hidrante', 13.4, 3, 0], ['mochila', 5, 9.4, .3], ['anao', 2.4, 9.3, 0],
    ],
  },
};
