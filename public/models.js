// Modelos 3D feitos por código: cada objeto é uma malha única com cores por vértice.
import * as THREE from 'three';
import { TYPES } from './shared/world.js';

function kit() {
  const parts = [];
  const add = (g, color, x, y, z, rx = 0, ry = 0, rz = 0) => {
    g = g.index ? g.toNonIndexed() : g;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    parts.push([g, new THREE.Color(color)]);
  };
  return {
    // y é sempre a BASE da peça em caixas e cilindros
    box: (w, h, d, c, x = 0, y = 0, z = 0, rx, ry, rz) => add(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, rx, ry, rz),
    cyl: (r0, r1, h, c, x = 0, y = 0, z = 0, s = 14, rx, ry, rz) => add(new THREE.CylinderGeometry(r1, r0, h, s), c, x, y + h / 2, z, rx, ry, rz),
    ball: (r, c, x, y, z, s = 14) => add(new THREE.SphereGeometry(r, s, Math.ceil(s * .7)), c, x, y, z),
    leaf: (r, c, x, y, z) => add(new THREE.IcosahedronGeometry(r, 0), c, x, y, z, x * 3, z * 5, 1),
    ring: (r, t, c, x, y, z, rx = Math.PI / 2, ry = 0) => add(new THREE.TorusGeometry(r, t, 8, 18), c, x, y, z, rx, ry),
    done() {
      let n = 0; for (const [g] of parts) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
      for (const [g, c] of parts) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); for (let i = 0; i < g.attributes.position.count; i++, o++) c.toArray(C, o * 3); g.dispose(); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      return g;
    },
  };
}
const legs = (k, w, d, h, c, t = .05) => { for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(t, h, t, c, x * (w / 2 - t), 0, z * (d / 2 - t)); };
const WOOD = '#b9783f', WOOD2 = '#8e5429', STEEL = '#8d99a3', DARK = '#2b313c', WHITE = '#f3f4f0', CARD = '#c99a62';

const BUILD = {
  mesa(k) { k.box(1.5, .04, .75, '#e3c79b', 0, .71); k.box(.04, .71, .7, WHITE, -.7); k.box(.36, .56, .62, WHITE, .53, .13); for (let i = 0; i < 3; i++) k.box(.3, .15, .02, '#d5d8d3', .53, .16 + i * .18, .315); k.box(1.3, .35, .02, '#d5d8d3', 0, .34, -.33); k.box(.44, .015, .15, DARK, 0, .75, .17); k.box(.07, .025, .1, DARK, .34, .75, .17); },
  cadeiraGiro(k) { for (let i = 0; i < 5; i++) { const a = i * 1.257; k.box(.26, .035, .05, DARK, Math.cos(a) * .14, .05, Math.sin(a) * .14, 0, -a); k.ball(.03, '#111', Math.cos(a) * .26, .03, Math.sin(a) * .26, 8); } k.cyl(.03, .03, .36, STEEL, 0, .07); k.box(.5, .09, .48, '#2f6f8f', 0, .43, .02); k.box(.46, .48, .07, '#2f6f8f', 0, .54, -.24, -.08); for (const x of [-.27, .27]) { k.box(.04, .2, .04, DARK, x, .45); k.box(.06, .03, .28, DARK, x, .64); } },
  monitor(k) { k.box(.26, .015, .18, DARK); k.box(.05, .14, .04, DARK, 0, .01, -.03); k.box(.6, .36, .04, DARK, 0, .14); k.box(.56, .31, .01, '#58c4dd', 0, .165, .02); k.box(.2, .03, .012, WHITE, -.14, .4, .021); k.box(.32, .02, .012, WHITE, -.08, .35, .021); k.box(.14, .14, .012, '#ffcf33', .17, .2, .021); },
  caixa(k) { k.box(.5, .4, .42, CARD); k.box(.5, .02, .2, '#d9ac74', 0, .4, -.108); k.box(.5, .02, .2, '#d9ac74', 0, .4, .108); k.box(.08, .1, .005, '#ead3a6', 0, .3, .212); k.box(.13, .09, .005, WHITE, -.14, .08, .212); k.box(.08, .005, .42, '#ead3a6', 0, .419, 0); },
  lixeira(k) { k.cyl(.12, .16, .38, '#4b5563', 0, 0, 0, 16); k.cyl(.17, .17, .025, DARK, 0, .37, 0, 16); k.cyl(.14, .14, .01, '#11151c', 0, .394, 0, 16); k.leaf(.06, WHITE, .05, .39, .02); k.leaf(.05, '#ffe9a8', -.05, .39, -.03); },
  planta(k) { k.cyl(.14, .19, .32, '#d9673f', 0, 0, 0, 12); k.cyl(.17, .17, .01, '#5a3a22', 0, .315, 0, 12); k.cyl(.02, .015, .5, '#6b4a2b', 0, .3, 0, 6); const g = ['#2f8f4e', '#3aa85c', '#237541']; [[0, 1.0, 0, .2], [.13, .8, .05, .17], [-.13, .85, .04, .17], [.03, .72, -.13, .17], [-.05, .68, .13, .16], [.1, .95, -.08, .14]].forEach(([x, y, z, r], i) => k.leaf(r, g[i % 3], x, y, z)); },
  impressora(k) { k.box(.6, .5, .54, '#dfe3e1'); k.box(.52, .18, .01, '#c3cac8', 0, .06, .272); k.box(.52, .18, .01, '#c3cac8', 0, .27, .272); k.box(.66, .3, .58, WHITE, 0, .5); k.box(.46, .1, .02, DARK, 0, .6, .285); k.box(.4, .015, .2, WHITE, 0, .62, .2); k.box(.62, .07, .5, '#59636b', 0, .8, -.03); k.box(.24, .03, .12, '#58c4dd', .16, .84, .2, .3); k.box(.5, .1, .3, '#3c454d', -.03, .87, -.1); },
  bebedouro(k) { k.box(.34, .82, .34, WHITE); k.box(.24, .2, .02, '#aeb8bc', 0, .52, .165); k.box(.04, .05, .06, '#e2442b', -.06, .62, .16); k.box(.04, .05, .06, '#2f7de1', .06, .62, .16); k.cyl(.07, .07, .05, '#6db8e8', 0, .82, 0, 16); k.cyl(.15, .15, .34, '#6db8e8', 0, .87, 0, 16); k.cyl(.156, .156, .03, '#4b9dd1', 0, 1, 0, 16); k.cyl(.15, .1, .05, '#8accf2', 0, 1.21, 0, 16); },
  arquivo(k) { k.box(.46, 1.22, .53, '#8fa3ad'); for (let i = 0; i < 4; i++) { k.box(.41, .26, .015, '#a6b8c0', 0, .05 + i * .29, .265); k.box(.14, .02, .015, DARK, 0, .21 + i * .29, .275); k.box(.1, .04, .005, WHITE, 0, .25 + i * .29, .274); } },
  sofa(k) { const c = '#d2573f', e = '#b9442f'; k.box(1.8, .28, .74, e, 0, .1); k.box(1.8, .7, .2, e, 0, .1, -.3); for (const x of [-.81, .81]) k.box(.18, .5, .78, e, x, .1); for (const x of [-.36, .36]) { k.box(.7, .13, .56, c, x, .38, .09); k.box(.68, .34, .14, c, x, .46, -.15, -.12); } k.box(.3, .3, .1, '#ffcf33', .52, .5, .02, -.35); for (const x of [-.8, .8]) for (const z of [-.3, .3]) k.box(.06, .1, .06, DARK, x, 0, z); },
  estante(k) { for (const x of [-.53, .53]) k.box(.04, 1.95, .38, WOOD2, x); k.box(1.1, 1.95, .02, '#6f3f1f', 0, 0, -.18); const cs = ['#e2542b', '#2f7de1', '#ffcf33', '#1f7a72', '#8f3fa0', WHITE, '#17a673']; let q = 3, b = 0; for (let s = 0; s < 5; s++) { k.box(1.04, .035, .37, WOOD, 0, .06 + s * .37); let x = -.48; while (x < .38 && s < 5) { q = (q * 31 + 7) % 97; const w = .045 + q % 4 * .012, h = .2 + q % 5 * .02; if (q % 9 !== 0 && s < 5) k.box(w, h, .24, cs[(b++ * 3 + s * 2 + q % 3) % 7], x + w / 2, .095 + s * .37, 0); x += w + .006; } } k.box(1.1, .04, .38, WOOD2, 0, 1.91); },
  extintor(k) { k.cyl(.085, .085, .4, '#e02f24', 0, 0, 0, 16); k.cyl(.085, .03, .05, '#e02f24', 0, .4, 0, 16); k.cyl(.025, .025, .05, STEEL, 0, .45, 0, 8); k.box(.16, .025, .03, DARK, .03, .5); k.box(.13, .02, .03, DARK, .03, .54, 0, 0, 0, .2); k.box(.1, .14, .005, WHITE, 0, .15, .085); k.cyl(.012, .02, .3, DARK, .1, .2, 0, 8); },
  cafeteira(k) { k.box(.28, .05, .28, DARK); k.box(.28, .38, .1, DARK, 0, 0, -.09); k.box(.28, .1, .28, '#c23b2c', 0, .3); k.cyl(.08, .09, .14, '#6b4226', 0, .06, .04, 14); k.box(.03, .1, .06, DARK, .1, .08, .04); k.box(.05, .02, .01, '#ffcf33', 0, .34, .141); },
  geladeira(k) { k.box(.7, 1.75, .62, '#e7ecec', 0, 0, -.03); k.box(.67, .5, .04, WHITE, 0, 1.22, .3); k.box(.67, 1.14, .04, WHITE, 0, .05, .3); k.box(.03, .3, .03, STEEL, -.27, 1.3, .33); k.box(.03, .5, .03, STEEL, -.27, .62, .33); k.box(.1, .12, .005, '#ffcf33', .12, 1.38, .322); k.box(.09, .07, .005, '#ff5a3c', .2, .95, .322); k.box(.14, .1, .005, '#58c4dd', .02, .85, .322); },
  mochila(k) { k.box(.34, .38, .18, '#2f7de1', 0, 0, -.02); k.cyl(.17, .17, .18, '#2f7de1', 0, .27, -.02, 16, Math.PI / 2); k.box(.26, .2, .08, '#1f5fb5', 0, .03, .09); k.box(.2, .015, .005, '#ffcf33', 0, .18, .132); k.ring(.04, .01, DARK, 0, .43, -.03, 0); for (const x of [-.1, .1]) k.box(.04, .32, .03, DARK, x, .04, -.115); },
  mesaReuniao(k) { k.box(2.8, .05, 1.2, WOOD, 0, .7); k.box(2.6, .06, 1, WOOD2, 0, .64); for (const x of [-.85, .85]) { k.box(.16, .64, .5, DARK, x); k.box(.3, .04, .9, DARK, x); } k.box(.3, .015, .21, WHITE, -.6, .75, .25, 0, .2); k.box(.34, .02, .24, '#59636b', .3, .75, -.25); k.cyl(.12, .12, .03, DARK, 0, .75, 0, 16); },
  balcao(k) { k.box(1.5, .1, .5, DARK, 0, 0, -.03); k.box(1.5, .78, .56, WHITE, 0, .1); for (const x of [-.5, 0, .5]) { k.box(.46, .7, .02, '#7fb7ad', x, .14, .285); k.box(.02, .14, .02, STEEL, x + .17, .6, .3); } k.box(1.5, .04, .6, '#59636b', 0, .88); },
  pallet(k) { for (const z of [-.42, 0, .42]) k.box(1.2, .09, .1, WOOD2, 0, 0, z); for (let i = 0; i < 6; i++) k.box(.16, .03, 1, WOOD, -.52 + i * .208, .09); const c = [CARD, '#d3a66d', '#bf8e55']; let i = 0; for (const y of [.12, .63]) for (const x of [-.29, .29]) for (const z of [-.24, .24]) { k.box(.56, .5, .46, c[i++ % 3], x, y, z); k.box(.07, .505, .462, '#ead3a6', x, y, z); } },
  tambor(k) { k.cyl(.28, .28, .88, '#2f7de1', 0, 0, 0, 20); for (const y of [0, .28, .57, .86]) k.cyl(.3, .3, .035, '#1f5fb5', 0, y, 0, 20); k.cyl(.27, .27, .01, '#1a4d94', 0, .888, 0, 20); k.cyl(.04, .04, .015, STEEL, .14, .885, .05, 10); k.box(.26, .2, .02, '#ffcf33', 0, .34, .275); },
  cone(k) { k.box(.4, .04, .4, '#ff5a1f'); k.cyl(.15, .09, .3, '#ff5a1f', 0, .04, 0, 16); k.cyl(.094, .064, .14, WHITE, 0, .33, 0, 16); k.cyl(.066, .03, .22, '#ff5a1f', 0, .47, 0, 16); },
  caixote(k) { k.box(.74, .74, .74, '#c28a4c', 0, .03); for (const s of [-1, 1]) { for (const y of [0, .7]) { k.box(.8, .1, .04, WOOD2, 0, y, s * .38); k.box(.04, .1, .8, WOOD2, s * .38, y); } for (const x of [-.35, .35]) { k.box(.1, .8, .04, WOOD2, x, 0, s * .38); k.box(.04, .8, .1, WOOD2, s * .38, 0, x); } k.box(.09, .86, .02, WOOD, 0, -.03, s * .375, 0, 0, .75); } },
  bancada(k) { legs(k, 1.8, .75, .84, '#e2542b', .08); k.box(1.8, .06, .75, WOOD, 0, .84); k.box(1.6, .04, .6, STEEL, 0, .22); k.box(.5, .16, .6, '#e2542b', -.55, .66); k.box(.2, .02, .02, DARK, -.55, .74, .31); k.box(.3, .2, .3, CARD, .4, .26); k.box(.26, .26, .3, '#1f7a72', 0, .26, -.05); },
  ferramentas(k) { k.box(.52, .2, .28, '#e02f24'); k.box(.5, .06, .24, '#b8241b', 0, .2); k.box(.26, .03, .04, DARK, 0, .29); for (const x of [-.12, .12]) k.box(.03, .06, .04, DARK, x, .25); for (const x of [-.16, .16]) k.box(.05, .06, .01, STEEL, x, .16, .143); },
  pneus(k) { for (let i = 0; i < 3; i++) { k.ring(.255, .1, i % 2 ? '#2a2d33' : '#1d2025', i % 2 * .02, .11 + i * .22, 0); k.cyl(.19, .19, .1, '#3a3f47', i % 2 * .02, .06 + i * .22, 0, 14); } k.cyl(.15, .15, .01, '#0d0f12', 0, .6, 0, 14); },
  cilindro(k) { k.cyl(.14, .14, 1.16, '#1f7a72', 0, 0, 0, 18); k.cyl(.14, .05, .12, '#ffcf33', 0, 1.16, 0, 18); k.cyl(.05, .05, .12, STEEL, 0, 1.27, 0, 10); k.ring(.05, .012, '#e02f24', 0, 1.42, 0); k.cyl(.143, .143, .06, WHITE, 0, .8, 0, 18); },
  prateleira(k) { for (const x of [-1.06, 1.06]) for (const z of [-.31, .31]) k.box(.07, 2.3, .07, '#2f5fae', x, 0, z); for (const y of [.12, .85, 1.58]) { for (const z of [-.31, .31]) k.box(2.1, .09, .05, '#ff7a1f', 0, y, z); k.box(2.08, .03, .62, STEEL, 0, y + .08); } const c = [CARD, '#d3a66d', '#1f7a72', '#e2542b', '#bf8e55']; [[-.75, .5, .45], [-.2, .42, .38], [.35, .5, .5], [.8, .3, .34]].forEach(([x, w, h], i) => { for (let s = 0; s < 3; s++) k.box(w * (.85 + (i + s) % 2 * .15), h, .46, c[(i + s * 2) % 5], x, .23 + s * .73); }); },
  empilhadeira(k) { const y = '#ffb81f'; k.box(1.05, .5, 1.3, y, 0, .2, -.35); k.box(.95, .3, .45, DARK, 0, .7, -.75); k.box(.5, .12, .45, '#3c454d', 0, .72, -.2); k.box(.5, .45, .1, '#3c454d', 0, .8, -.45); for (const x of [-.48, .48]) for (const z of [-.85, .2]) k.box(.06, 1.35, .06, DARK, x, .7, z); k.box(1.1, .06, 1.2, DARK, 0, 2.03, -.32); for (const x of [-.28, .28]) { k.box(.08, 2, .1, '#59636b', x, .08, .42); k.box(.13, .05, .85, STEEL, x, .06, .82); } for (const h of [.3, .8]) k.box(.9, .08, .06, '#59636b', 0, h, .47); k.ring(.15, .02, DARK, 0, 1.1, .08, .9); for (const x of [-.48, .48]) for (const z of [-.75, .1]) k.cyl(.2, .2, .2, '#1d2025', x, .1, z, 16, 0, 0, Math.PI / 2); },
  torno(k) { const g = '#5f8f86'; k.box(.5, .6, .65, g, -.65); k.box(.4, .6, .65, g, .7); k.box(1.85, .16, .55, '#456e67', 0, .6); k.box(.55, .48, .6, g, -.65, .76); k.cyl(.17, .17, .12, STEEL, -.3, .95, 0, 18, 0, 0, Math.PI / 2); k.cyl(.05, .05, .7, '#cfd6d9', .08, .67, 0, 12, 0, 0, Math.PI / 2); k.box(.28, .26, .3, g, .72, .76); k.box(.26, .16, .62, '#59636b', .15, .76, .04); k.ring(.09, .015, DARK, .15, .8, .37, 0); k.box(.2, .12, .01, DARK, -.65, 1.02, .305); k.cyl(.03, .03, .02, '#e02f24', -.8, .86, .31, 12, Math.PI / 2); k.cyl(.03, .03, .02, '#17a673', -.7, .86, .31, 12, Math.PI / 2); k.box(1.3, .05, .7, '#3c454d', .05, .3); },
  cama(k) { k.box(1.5, .22, 2, WOOD2, 0, .1, .02); k.box(1.5, .75, .08, WOOD2, 0, 0, -.98); k.box(1.42, .2, 1.9, WHITE, 0, .32, .02); k.box(1.46, .08, 1.3, '#2f7de1', 0, .47, .34); k.box(1.46, .09, .22, '#f3f4f0', 0, .475, -.36); for (const x of [-.36, .36]) k.box(.56, .12, .36, '#ffe9a8', x, .52, -.68, -.12); for (const x of [-.7, .7]) for (const z of [-.9, .95]) k.box(.07, .1, .07, DARK, x, 0, z); },
  criado(k) { k.box(.46, .44, .38, WOOD, 0, .08); for (const y of [.12, .32]) { k.box(.4, .17, .02, '#d39a5e', 0, y, .19); k.ball(.018, DARK, 0, y + .085, .205, 8); } for (const x of [-.18, .18]) for (const z of [-.14, .14]) k.box(.04, .08, .04, DARK, x, 0, z); },
  abajur(k) { k.cyl(.08, .07, .03, DARK, 0, 0, 0, 14); k.ball(.075, '#1f7a72', 0, .1, 0); k.cyl(.012, .012, .15, STEEL, 0, .16, 0, 8); k.cyl(.16, .1, .22, '#ffe08a', 0, .28, 0, 16); },
  poltrona(k) { const c = '#1f7a72', e = '#17645d'; k.box(.82, .28, .7, e, 0, .12); k.box(.82, .8, .18, e, 0, .12, -.29, -.05); for (const x of [-.35, .35]) k.box(.15, .5, .74, e, x, .12, .02); k.box(.54, .14, .56, c, 0, .4, .08); k.box(.52, .4, .12, c, 0, .5, -.16, -.12); for (const x of [-.34, .34]) for (const z of [-.3, .3]) k.box(.05, .12, .05, WOOD2, x, 0, z); },
  tv(k) { k.box(1.6, .36, .42, WOOD, 0, .08); for (const x of [-.53, 0, .53]) k.box(.5, .28, .02, WOOD2, x, .12, .205); for (const x of [-.7, .7]) k.box(.06, .08, .3, DARK, x); k.box(.4, .02, .2, DARK, 0, .44); k.box(1.24, .68, .05, '#11151c', 0, .47); k.box(1.18, .61, .01, '#23415c', 0, .51, .026); k.box(.5, .3, .012, '#ff5a3c', -.28, .66, .027); k.box(.4, .1, .012, '#ffcf33', .3, .82, .027); k.box(.12, .1, .12, DARK, .7, .44); },
  mesaJantar(k) { legs(k, 1.5, .8, .71, WOOD2, .08); k.box(1.6, .05, .9, WOOD, 0, .71); k.box(1.4, .08, .7, WOOD2, 0, .63); },
  cadeira(k) { legs(k, .45, .43, .45, WOOD2, .04); k.box(.45, .05, .43, '#d39a5e', 0, .44); for (const x of [-.19, .19]) k.box(.04, .46, .04, WOOD2, x, .48, -.19); for (const y of [.6, .8]) k.box(.38, .1, .03, '#d39a5e', 0, y, -.19); },
  fogao(k) { k.box(.6, .84, .58, WHITE); k.box(.5, .42, .02, DARK, 0, .16, .29); k.box(.4, .24, .01, '#59414a', 0, .24, .302); k.box(.46, .025, .03, STEEL, 0, .6, .31); for (let i = 0; i < 5; i++) k.cyl(.022, .022, .03, DARK, -.2 + i * .1, .74, .295, 10, Math.PI / 2); k.box(.6, .02, .58, '#59636b', 0, .84); for (const x of [-.14, .14]) for (const z of [-.13, .13]) { k.cyl(.09, .09, .02, DARK, x, .86, z, 14); k.cyl(.035, .035, .03, STEEL, x, .865, z, 10); } k.box(.6, .06, .02, WHITE, 0, .86, -.28); },
  vaso(k) { k.cyl(.12, .16, .3, WHITE, 0, 0, .08, 16); k.cyl(.17, .2, .1, WHITE, 0, .28, .1, 18); k.cyl(.2, .2, .035, '#dfe3e1', 0, .38, .1, 18); k.box(.38, .36, .18, WHITE, 0, .36, -.22); k.box(.4, .035, .2, '#dfe3e1', 0, .72, -.22); k.box(.24, .34, .2, WHITE, 0, 0, -.18); k.cyl(.025, .025, .015, STEEL, 0, .752, -.22, 10); },
  lavadora(k) { k.box(.6, .88, .56, WHITE); k.box(.58, .12, .02, '#cfd6d9', 0, .74, .285); k.cyl(.2, .2, .03, STEEL, 0, .37 - .015 + .015, .285, 22, Math.PI / 2); k.cyl(.155, .155, .035, '#3f7ea6', 0, .37, .287, 22, Math.PI / 2); k.cyl(.035, .035, .03, DARK, .2, .785, .295, 12, Math.PI / 2); k.box(.16, .06, .01, DARK, -.17, .77, .296); k.box(.6, .02, .58, '#dfe3e1', 0, .88); },
  armario(k) { k.box(1.4, 1.97, .54, WOOD2, 0, .06); k.box(1.3, .06, .48, DARK); for (const x of [-.345, .345]) { k.box(.66, 1.86, .03, WOOD, x, .1, .27); k.box(.5, .7, .01, '#d39a5e', x, 1.12, .287); k.box(.5, .7, .01, '#d39a5e', x, .24, .287); k.box(.02, .22, .025, STEEL, x > 0 ? .06 : -.06, .95, .29); } k.box(1.4, .04, .58, WOOD2, 0, 2.01); },
  puff(k) { k.cyl(.26, .28, .32, '#8f3fa0', 0, .04, 0, 18); k.cyl(.28, .22, .06, '#a655b8', 0, .36, 0, 18); k.cyl(.25, .25, .04, DARK, 0, 0, 0, 18); k.ball(.03, '#ffcf33', 0, .415, 0, 8); },
  bola(k) { k.ball(.148, WHITE, 0, .15, 0, 18); for (const [x, y, z] of [[0, 1, 0], [.9, .4, .2], [-.3, .4, .85], [-.85, .4, -.4], [.4, .4, -.8], [.5, -.45, .75], [-.75, -.45, .5], [0, -.45, -.9], [.9, -.45, -.4]]) { const l = Math.hypot(x, y, z); k.ball(.05, DARK, x / l * .108, .15 + y / l * .108, z / l * .108, 8); } },
};

const cache = {};
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
export function geometry(type) { if (!cache[type]) { const k = kit(); BUILD[type](k); cache[type] = k.done(); } return cache[type]; }
export const missing = () => Object.keys(TYPES).filter(t => !BUILD[t]);

// boneco articulado (caçador e quem ainda não virou objeto)
export function person(color, hunter) {
  const g = new THREE.Group(), skin = '#e8b088';
  const part = f => { const k = kit(); f(k); const m = new THREE.Mesh(k.done(), MAT); m.castShadow = true; return m; };
  g.add(part(k => {
    k.box(.42, .52, .24, color, 0, .72); k.box(.43, .07, .25, DARK, 0, .7); k.cyl(.06, .06, .06, skin, 0, 1.23, 0, 10); k.box(.32, .32, .3, skin, 0, 1.28);
    k.box(.35, .1, .33, hunter ? '#ffcf33' : '#4a2c1a', 0, 1.56); if (hunter) { k.box(.35, .03, .2, '#ffcf33', 0, 1.56, .24); k.box(.2, .26, .14, '#2f7de1', 0, .85, -.19); } else k.box(.35, .16, .08, '#4a2c1a', 0, 1.42, -.14);
    for (const x of [-.075, .075]) { k.box(.06, .07, .01, WHITE, x, 1.42, .152); k.box(.03, .045, .012, '#11151c', x, 1.43, .154); } k.box(.1, .02, .01, '#a34f3a', 0, 1.35, .152);
  }));
  const limb = (x, y, f) => { const m = part(f); m.position.set(x, y, 0); g.add(m); return m; };
  const leg = k => { k.box(.17, .62, .19, '#34405a', 0, -.62); k.box(.18, .1, .28, DARK, 0, -.72, .04); };
  const arm = k => { k.box(.12, .3, .14, color, 0, -.3); k.box(.1, .22, .11, skin, 0, -.52); };
  g.userData = { legL: limb(-.11, .72, leg), legR: limb(.11, .72, leg), armL: limb(-.28, 1.22, arm), armR: limb(.28, 1.22, k => { arm(k); if (hunter) { k.box(.09, .3, .12, '#ff5a3c', 0, -.84, .02); k.cyl(.035, .035, .16, DARK, 0, -.98, .02, 10); k.cyl(.07, .07, .14, '#58c4dd', 0, -.74, .14, 12); } }), hunter };
  return g;
}
export function animate(g, t, moving, pitch = 0) {
  const u = g.userData, s = moving ? Math.sin(t * 11) * .75 : 0;
  u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s * .8 + (u.hunter ? 0 : Math.sin(t * 2) * .04);
  u.armR.rotation.x = u.hunter ? -1.45 - pitch : s * .8;
}
