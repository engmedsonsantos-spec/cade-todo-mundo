// Cenários e pombos do Pombo Infiltrado.
import { T, canv, mat, mapa, sorte, pecas, Lote, geometry, MAT } from '/cena.js';
import { POMBAL } from '/shared/pombo-mapas.js';

function cidade(C, g, y0, seed) { // prédios em volta, poucos desenhos
  const R = sorte(seed * 977 + 3), cores = ['#c9785a', '#d9c6a3', '#8fa9ad', '#b9a08c', '#e0b98a', '#7f93a3', '#a86f5c'], box = new T.BoxGeometry(1, 1, 1), o = new T.Object3D(), L = cores.map(() => []), tops = [];
  for (let i = 0; i < 150; i++) { const a = R() * 6.283, d = 18 + R() * 75, w = 5 + R() * 6, h = 14 + R() * (6 + d * .32), x = Math.cos(a) * d, z = Math.sin(a) * d; L[i % 7].push([x, y0 - 22 + h / 2, z, w, h, w * (.8 + R() * .4)]); tops.push([x, y0 - 22 + h, z, w + .3, .4, w * 1.2]); }
  const poe = (l, m) => { const im = new T.InstancedMesh(box, m, l.length); l.forEach(([x, y, z, a, b, c], i) => { o.position.set(x, y, z); o.scale.set(a, b, c); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.computeBoundingSphere(); g.add(im); };
  cores.forEach((c, i) => poe(L[i], new T.MeshLambertMaterial({ map: canv(256, 512, k => { k.fillStyle = c; k.fillRect(0, 0, 256, 512); for (let y = 0; y < 12; y++) for (let x = 0; x < 6; x++) { k.fillStyle = R() < .22 ? '#ffe9a8' : '#3f5f78'; k.fillRect(16 + x * 40, 14 + y * 42, 24, 26); } }) }))); poe(tops, mat('#d5dad8'));
}
const POS = { telhado: { ceu: '#f6b98a', sol: '#ffd9a8', de: [-16, 15, 9] }, estacao: { ceu: '#bfe3f2', sol: '#fff3da', de: [-13, 12, 13] }, parque: { ceu: null, sol: '#fff3da', de: [9, 24, 11] } };

export function montar(C, id) {
  const p0 = POS[id], g = C.grupo(), s = C.s, R = sorte(7), H = Math.PI / 2;
  const B = (w, h, d, c, x = 0, y = 0, z = 0, p = g, ...r) => C.box(w, h, d, c, x, y, z, p, ...r), K = (a, b, h, c, x = 0, y = 0, z = 0, p = g, ...r) => C.cil(a, b, h, c, x, y, z, p, ...r), P = (geo, c, x = 0, y = 0, z = 0, p = g, ...r) => C.put(geo, c, x, y, z, p, ...r), O = (t, x, z, a = 0) => C.obj(t, x, z, a, 0, 1, g);
  C.sun.position.set(...p0.de); C.sun.color.set(p0.sol); C.sombra(id === 'telhado' ? 13 : 17, 12); s.fog = null; if (p0.ceu) s.background = new T.Color(p0.ceu);
  if (id === 'telhado') {
    s.fog = new T.Fog('#f6b98a', 30, 110); cidade(C, g, 0, 5);
    B(18, 22, 14, '#c9785a', 0, -11.01, 0); C.piso(18, 14, new T.MeshLambertMaterial({ map: canv(1024, 1024, k => { k.fillStyle = '#8b8f93'; k.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 26000; i++) { k.fillStyle = ['#7d8185', '#9a9ea1', '#a7a9a8'][R() * 3 | 0]; k.fillRect(R() * 1024, R() * 1024, 4, 3); } k.strokeStyle = '#5f6469'; k.lineWidth = 7; for (let i = 1; i < 5; i++) { k.beginPath(); k.moveTo(i * 205, 0); k.lineTo(i * 205, 1024); k.stroke(); } }) }), 0, .005, 0, g);
    for (const [x, z, w, d] of [[0, -7, 18.4, .35], [0, 7, 18.4, .35], [-9, 0, .35, 14], [9, 0, .35, 14]]) { B(w, .7, d, '#b86a4d', x, .35, z); B(w + .14, .09, d + .14, '#e6e0d2', x, .745, z); }
    { const q = C.grupo(4.6, 0, -4, 0, g); for (const x of [-1, 1]) for (const z of [-1, 1]) B(.13, 2.2, .13, '#59636b', x, 1.1, z, q); B(2.9, .12, 2.9, '#59636b', 0, 2.2, 0, q); K(1.2, 1.2, 1.9, '#2f7de1', 0, 3.2, 0, q); P(new T.ConeGeometry(1.35, .6, 24), '#1f5fb5', 0, 4.45, 0, q); }
    B(3.2, 2.5, 2.6, '#e6d3b3', -1.4, 1.25, -5.2); B(3.5, .14, 2.9, '#b86a4d', -1.4, 2.56, -5.2); B(.9, 1.9, .06, '#1f7a72', -1.9, .95, -3.88); K(.05, .05, .1, '#ffcf33', -1.58, .95, -3.83, g, H);
    const ac = (x, z, ry) => { const q = C.grupo(x, 0, z, ry, g); B(1.3, .9, .75, '#e7ecec', 0, .55, 0, q); for (const e of [-.5, .5]) B(.1, .1, .75, '#59636b', e, .05, 0, q); K(.33, .33, .03, '#2b313c', -.2, .55, .38, q, H); for (let i = 0; i < 4; i++) B(.6, .06, .02, '#8d99a3', -.2, .55, .4, q, 0, 0, i * .785); for (let i = 0; i < 4; i++) B(.28, .03, .02, '#8d99a3', .4, .35 + i * .12, .385, q); }; ac(1.9, -1.9, .1); ac(3.4, -1.7, -.05); ac(-5.6, -3.6, .8);
    for (const [x, z] of [[6.9, 1.9], [-6.8, 4.4]]) { K(.03, .04, 3.3, '#59636b', x, 1.65, z); for (let i = 0; i < 5; i++) B(1.3 - i * .2, .03, .03, '#59636b', x, 3.3 - i * .2, z, g, 0, .1); }
    { const d = new T.Mesh(new T.SphereGeometry(.75, 20, 10, 0, 6.3, 0, 1), new T.MeshLambertMaterial({ color: '#f3f4f0', side: T.DoubleSide })); d.rotation.set(-2.1, 0, .5); d.position.set(6.2, 1.35, -.9); d.castShadow = true; g.add(d); K(.05, .05, 1, '#59636b', 6.2, .5, -1.1); }
    for (const z of [2.6, 6]) K(.04, .04, 1.9, '#59636b', 5, .95, z); B(.02, .02, 3.4, '#f3f4f0', 5, 1.85, 4.3); ['#e8452a', '#fff', '#2f7de1', '#ffcf33', '#fff'].forEach((c, i) => B(.03, .62 + (i % 2) * .18, .5, c, 5, 1.5 - (i % 2) * .09, 3.05 + i * .62));
    for (const [x, z] of [[-3.6, 1.9], [2.6, 4.6]]) { K(.24, .24, .7, '#8d99a3', x, .35, z); P(new T.SphereGeometry(.34, 14, 8, 0, 6.3, 0, 1.5), '#aeb9bf', x, .68, z); }
  } else if (id === 'estacao') {
    B(30, 1.1, 7.4, '#a49c8c', 0, -.56, .3); C.piso(30, 7.4, new T.MeshLambertMaterial({ map: canv(1024, 1024, k => { k.fillStyle = '#cfc8ba'; k.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { k.fillStyle = ['#d8d1c3', '#cbc3b3', '#d2cabb'][(i * 3 + j * 5) % 3]; k.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }) }), 0, .005, .3, g); B(30, .03, .55, '#ffcf33', 0, .012, -3); B(30, .03, .55, '#ffcf33', 0, .012, 3.6); B(60, .1, 40, '#7b746a', 0, -1.15, 0);
    for (const z of [-4.9, -6.3, 5.4, 6.8]) B(60, .14, .12, '#59636b', 0, -.95, z); { const im = new T.InstancedMesh(new T.BoxGeometry(.24, .1, 2.3), mat('#6b4a2b'), 120), m = new T.Matrix4(); for (let i = 0; i < 60; i++) [-5.6, 6.1].forEach((z, j) => im.setMatrixAt(i * 2 + j, m.makeTranslation(-29 + i, -1.05, z))); g.add(im); }
    const q = C.grupo(3.2, -.9, -5.6, 0, g); for (let v = 0; v < 3; v++) { const x = v * 8.6 - 6; B(8.3, 2.5, 2.5, '#e8452a', x, 1.75, 0, q); B(8.32, .5, 2.54, '#fff8e1', x, 1.15, 0, q); B(8.1, .22, 2.3, '#8d99a3', x, 3.1, 0, q); for (let i = 0; i < 5; i++) { const door = i === 2; B(door ? 1.1 : 1, door ? 2 : .85, .03, door ? '#ffcf33' : '#23415c', x - 3 + i * 1.5, door ? 1.65 : 2.15, 1.27, q); if (door) B(.7, .8, .035, '#23415c', x, 2.15, 1.275, q); } for (const e of [-2.6, 2.6]) for (const k of [-.6, .6]) K(.36, .36, .2, '#2b313c', x + e + k, .3, 1.05, q, H); }
    for (const x of [-9, .75, 6.6, 12]) { K(.13, .16, 3.9, '#1f7a72', x, 1.95, .3); B(.18, .18, 5.6, '#1f7a72', x, 3.85, .3); for (const e of [-1, 1]) B(.1, 1.1, .1, '#1f7a72', x, 3.35, .3 + e * .5, g, e * .8); }
    const teto = B(30, .14, 7, '#7b2d26', 0, 4.02, .3); teto.castShadow = false; for (const z of [-3.2, 3.8]) B(30, .5, .12, '#fff8e1', 0, 3.75, z).castShadow = false;
    B(3.4, .55, .08, new T.MeshLambertMaterial({ map: canv(1024, 160, k => { k.fillStyle = '#2b5aa5'; k.fillRect(0, 0, 1024, 160); k.fillStyle = '#fff'; k.font = '84px Titan'; k.textAlign = 'center'; k.fillText('ESTAÇÃO MIGALHA', 512, 110); }) }), .1, 2.95, -.9); for (const e of [-1.4, 1.6]) B(.03, .8, .03, '#2b313c', e, 3.6, -.9);
    { const c = C.grupo(5.5, 2.9, .3, -1.2, g); K(.5, .5, .16, '#2b313c', 0, 0, 0, c, H); K(.44, .44, .17, '#fff8e1', 0, 0, 0, c, H); B(.05, .3, .18, '#2b313c', 0, .13, 0, c); B(.22, .05, .18, '#2b313c', .1, 0, 0, c); B(.04, .7, .04, '#2b313c', 0, .75, 0, c); }
    O('banco', -.4, .9); O('banco', 5.2, .9); O('banco', -6.3, 2.2); O('banco', 10, 2.2); O('refri', 8, -1.2, -1.57); O('lixeira', -1.9, 1.2); O('mala', 1.1, 1.5, .1); O('mala', 1.65, 1.6, -.1); O('mala', 4.2, -.6, .1); O('mala', -4.4, -1.6, .05); O('mochila', .9, -.5, .1); O('caixote', -10.6, -1.2); cidade(C, g, -16, 9);
  } else { C.tira(g); const m = mapa(C, 'parque', 1, true); return m.g; }
  return g;
}

/* ---------- pombos ---------- */
const K = 1.55, corpoA = '#8f9bab', esc = '#3b4350', TOM = ['#ffffff', '#f1f1f4', '#e2e6ec'].map(c => new T.Color(c)), M4 = T.Matrix4, V = T.Vector3, Q = T.Quaternion, E = T.Euler;
const mx = (x, y, z, rx = 0, ry = 0, rz = 0, k = 1) => new M4().compose(new V(x, y, z), new Q().setFromEuler(new E(rx, ry, rz)), new V(k, k, k));
export class Bando {
  constructor(C, max = 60) {
    const A = corpoA;
    this.corpo = new Lote(C, pecas(p => { p.bola(.1, A, 0, 0, 0, .92, .86, 1.5); p.bola(.075, '#6c7a90', 0, .035, .105, .95, 1.15, 1); p.box(.085, .016, .13, A, 0, -.012, -.18, .1); p.box(.088, .018, .035, esc, 0, -.018, -.24, .1); }), max);
    this.cabeca = new Lote(C, pecas(p => { p.bola(.05, '#3f8f7d', 0, .055, .012, 1, 1.5, 1); p.bola(.047, '#7a5a96', 0, .022, .02, 1.08, .8, 1.1); p.bola(.047, '#66748a', 0, .135, .03, 1, 1, 1.08); p.cone(.014, .05, '#2b313c', 0, .128, .092, Math.PI / 2); p.bola(.012, '#f3f4f0', 0, .139, .073, 1.1, .7, 1); for (const i of [-1, 1]) { p.bola(.0135, '#ff9a1f', i * .04, .145, .045, .6, 1, 1); p.bola(.0065, '#11151c', i * .0465, .145, .047, .6, 1, 1); } }), max);
    this.asa = new Lote(C, pecas(p => { p.bola(.09, A, 0, 0, -.02, .3, .72, 1.5); for (const z of [-.055, -.1]) for (const e of [-1, 1]) p.box(.012, .075, .018, esc, e * .024, -.005, z, .35); }), max * 2);
    this.aberta = new Lote(C, pecas(p => { p.bola(.1, A, .13, 0, 0, 1.5, .12, .8); p.bola(.08, esc, .27, 0, -.02, 1, .13, .8); }), max * 2);
    this.perna = new Lote(C, pecas(p => { p.cil(.007, .007, .1, '#e4705a', 0, 0, 0); p.box(.045, .008, .06, '#e4705a', 0, -.049, .012); }), max * 2);
    this.arma = new Lote(C, pecas(p => { p.box(.024, .03, .13, '#2b313c', 0, .03, .05); p.box(.022, .06, .03, '#8e5429', 0, -.005, 0, .3); p.cil(.02, .02, .034, '#8d99a3', 0, .03, .03, Math.PI / 2); }), 8);
    this.lotes = [this.corpo, this.cabeca, this.asa, this.aberta, this.perna, this.arma];
  }
  zera() { for (const l of this.lotes) l.zera(); } pronto() { for (const l of this.lotes) l.pronto(); }
  poe(id, x, y, z, r, a, arma, t) { // a: 0 parado, 1 anda, 2 bica, 3 voa, 4 corre
    const f = t + id * 1.37, voa = a === 3, passo = a === 1 ? 11 : a === 4 ? 22 : 0, cor = TOM[id % 3], bica = a === 2 ? Math.max(0, Math.sin(t * 11.4 + id)) : 0;
    const raiz = mx(x, y, z, 0, r, 0, K), mul = (m, n) => new M4().multiplyMatrices(m, n), bob = passo ? Math.sin(f * passo) * .016 : 0;
    const co = mul(raiz, mx(0, .17, 0, voa ? -.05 : bica * .62 + (a === 2 ? .1 : -.12))); this.corpo.poe(co, cor);
    this.cabeca.poe(mul(co, mx(0, .05, .12 + bob, bica * .8 + (a === 0 ? Math.sin(f * .7) * .05 : 0), a === 0 ? Math.sin(f * .9) * Math.sin(f * .37) * .7 : 0, 0)), cor);
    for (const i of [-1, 1]) {
      if (voa) this.aberta.poe(mul(co, new M4().compose(new V(i * .06, .04, 0), new Q().setFromEuler(new E(0, i < 0 ? Math.PI : 0, Math.sin(f * 24) * .85)), new V(1, 1, 1))), cor); else this.asa.poe(mul(co, mx(i * .082, .022, -.02, .05, i * -.08, i * -.12)), cor);
      this.perna.poe(mul(raiz, mx(i * .038, voa ? .1 : .055, voa ? -.05 : 0, voa ? 1.1 : passo ? Math.sin(f * passo + (i > 0 ? 0 : Math.PI)) * .5 : 0)));
    }
    if (arma) this.arma.poe(mul(co, mx(.125, .075, .1, .12, 0, 0, 1.25)));
  }
}
export { POMBAL };
