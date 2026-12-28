// Estádio, bonecos e bola do Na Gaveta. A linha do gol fica em x = 0; o campo vai para x negativo.
import * as T from 'three';
import { F } from './shared/falta.js';
export const RED = '#e8452a', BLUE = '#2f7de1';
const M = {}, mat = c => M[c] ??= new T.MeshLambertMaterial({ color: c });
const put = (geo, c, x, y, z, p, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, mat(c)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
const G = {}, boxGeo = (w, h, d) => G[[w, h, d]] ??= new T.BoxGeometry(w, h, d);
const box = (w, h, d, c, ...a) => put(boxGeo(w, h, d), c, ...a), cyl = (a, b, h, c, ...q) => put(new T.CylinderGeometry(a, b, h, 16), c, ...q);
const signs = {};
function sign(tx, w, h, bg, fg) { return signs[tx + bg] ??= (() => { const c = document.createElement('canvas'); c.width = w * 64; c.height = h * 64; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = `${h * 42}px Titan`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tx, c.width / 2, c.height / 2 + 2); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshLambertMaterial({ map: t }); })(); }

export function stadium(s) {
  s.background = new T.Color('#8fd3f5'); s.add(new T.HemisphereLight('#fff', '#9ab08c', 2));
  const sun = new T.DirectionalLight('#fff3da', 2.3); sun.position.set(-26, 26, 14); sun.target.position.set(-11, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 16, bottom: -16, far: 70 }); sun.shadow.normalBias = .04; s.add(sun, sun.target);
  const L = 17, D = 13.5, ox = -L; // campo de x -34 a 0
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1626; const g = c.getContext('2d'), k = 2048 / (L * 2), H = 1626, mid = H / 2;
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#58ab55' : '#68bb62'; g.fillRect(i * 2048 / 12, 0, 2048 / 12 + 1, H); }
  let q = 5; const R = n => (q = q * 16807 % 2147483647) % n; for (let i = 0; i < 26000; i++) { g.fillStyle = i % 2 ? '#ffffff12' : '#00000012'; g.fillRect(R(2048), R(H), 3, 6); }
  g.strokeStyle = '#f7faf2'; g.lineWidth = 7; g.strokeRect(4, 14, 2040, H - 28); g.beginPath(); g.arc(0, mid, 4 * k, 0, 7); g.stroke(); g.strokeRect(2044 - 12.5 * k, mid - 9.7 * k, 12.5 * k, 19.4 * k); g.strokeRect(2044 - 4 * k, mid - 5.4 * k, 4 * k, 10.8 * k); g.fillStyle = '#fff'; g.beginPath(); g.arc(2044 - 9 * k, mid, 7, 0, 7); g.fill();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const f = new T.Mesh(new T.PlaneGeometry(L * 2, D * 2), new T.MeshLambertMaterial({ map: t })); f.rotation.x = -Math.PI / 2; f.position.x = ox; f.receiveShadow = true; s.add(f);
  box(130, .1, 100, '#4c9a4c', -17, -.07, 0, s);
  const ads = [['CADÊ A BOLA?', '#ffcf33', '#1d2433'], ['VAI, TIME!', '#1f7a72', '#fff'], ['HORA DO CAFÉ', '#e8452a', '#fff'], ['GOOOL', '#fff8e1', '#1d2433'], ['SÓ MAIS UMA', '#2f7de1', '#fff']];
  const board = (p, x, z, ry, i) => { const a = ads[i % 5], m = new T.Mesh(boxGeo(5.6, .95, .18), sign(a[0], 5.6, .95, a[1], a[2])); m.position.set(x, .48, z); m.rotation.y = ry; m.receiveShadow = true; p.add(m); };
  const behind = new T.Group(); s.add(behind); for (let i = 0; i < 5; i++) board(behind, 2.6, -11.4 + i * 5.7, -Math.PI / 2, i + 2);
  const sides = [new T.Group(), new T.Group()]; s.add(...sides);
  for (let i = 0; i < 6; i++) { board(sides[0], -2.8 - i * 5.7, -D - .9, 0, i); board(sides[1], -2.8 - i * 5.7, D + .9, Math.PI, i + 2); }
  const P = [], stand = (p, x, z, ry, n) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); for (let l = 0; l < 6; l++) { box(n, .7 + l * .7, 1.1, l % 2 ? '#d5dad8' : '#c3cac8', 0, (.7 + l * .7) / 2, -l * 1.1, g).castShadow = false; for (let i = 0; i < n / .75; i++) if ((i * 7 + l * 13 + i * l) % 5) P.push([g, -n / 2 + .4 + i * .75, .7 + l * .7, -l * 1.1, (i * 5 + l * 3) % 8]); } };
  stand(behind, 4.2, 0, -Math.PI / 2, 30); stand(sides[0], -16, -D - 2.6, 0, 36); stand(sides[1], -16, D + 2.6, Math.PI, 36); stand(s, -38, 0, Math.PI / 2, 26); s.updateMatrixWorld(true);
  const cs = [RED, BLUE, '#ffcf33', '#fff8e1', '#1f7a72', RED, BLUE, '#8f3fa0'], sk = ['#e8b088', '#8a5a3c', '#c98d62', '#f0c6a0'], m = new T.Matrix4();
  const sets = [behind, ...sides, s].map(home => { // a torcida atrás do gol some junto com a arquibancada na visão do goleiro
    const list = P.filter(q => q[0].parent === home), bod = new T.InstancedMesh(boxGeo(.42, .6, .3), new T.MeshLambertMaterial(), list.length), hd = new T.InstancedMesh(boxGeo(.28, .28, .28), new T.MeshLambertMaterial(), list.length);
    list.forEach(([, , , , c], i) => { bod.setColorAt(i, new T.Color(cs[c])); hd.setColorAt(i, new T.Color(sk[i * 7 % 4])); }); bod.frustumCulled = hd.frustumCulled = false; home.add(bod, hd); return { list, bod, hd };
  });
  const crowd = (t, joy) => { for (const { list, bod, hd } of sets) { list.forEach(([g, x, y, z], i) => { const j = joy ? Math.abs(Math.sin(t * 7 + i * 1.7)) * .4 : (i * 37 % 10) / 60 + Math.sin(t * 1.6 + i) * .02; bod.setMatrixAt(i, m.makeTranslation(x, y + .3 + j, z).premultiply(g.matrixWorld)); hd.setMatrixAt(i, m.makeTranslation(x, y + .76 + j, z).premultiply(g.matrixWorld)); }); bod.instanceMatrix.needsUpdate = hd.instanceMatrix.needsUpdate = true; } }; crowd(0);
  const w = F.goalW, h = F.goalH, goal = new T.Group(); s.add(goal); for (const z of [-w, w]) cyl(.09, .09, h, '#fff', .02, h / 2, z, goal); cyl(.09, .09, w * 2 + .18, '#fff', .02, h, 0, goal, Math.PI / 2);
  const pts = []; for (let i = 0; i <= 20; i++) { const z = -w + i * w / 10; pts.push(0, h, z, 1.5, 0, z); } for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(1.5 * u, h * (1 - u), -w, 1.5 * u, h * (1 - u), w); for (const z of [-w, w]) pts.push(0, h * (1 - u), z, 1.5 * u, h * (1 - u), z); }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); const net = new T.LineSegments(b, new T.LineBasicMaterial({ color: '#fff', transparent: true, opacity: .7 })); goal.add(net);
  return { sun, behind, sides, crowd, net };
}
export function makeBall() {
  const g = new T.Group(), R = .22, f = (1 + Math.sqrt(5)) / 2; put(new T.SphereGeometry(R, 22, 16), '#fbfbf6', 0, 0, 0, g);
  for (const [a, b] of [[1, f], [-1, f], [1, -f], [-1, -f]]) for (const v of [[0, a, b], [a, b, 0], [b, 0, a]]) { const o = put(new T.SphereGeometry(R * 1.012, 10, 6, 0, 6.3, 0, .36), '#1d2433', 0, 0, 0, g); o.castShadow = false; o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...v).normalize()); }
  return g;
}
// boneco: g gira em y; body inclina; pernas e braços giram
export function footballer(shirt, { num = '9', hair = '#4a2c1a', skin = '#e8b088', glove = false } = {}) {
  const g = new T.Group(), b = new T.Group(); g.scale.setScalar(1.1); g.add(b); b.position.y = .72;
  box(.44, .52, .26, shirt, 0, .28, 0, b); box(.45, .16, .27, '#fff', 0, -.02, 0, b); const n = new T.Mesh(new T.PlaneGeometry(.26, .26), sign(num, 1, 1, shirt, '#fff')); n.position.set(0, .33, -.133); n.rotation.y = Math.PI; b.add(n);
  box(.32, .32, .3, skin, 0, .74, 0, b); box(.35, .1, .33, hair, 0, .92, 0, b); box(.35, .18, .08, hair, 0, .8, -.14, b); for (const e of [-.075, .075]) { box(.06, .07, .01, '#fff', e, .76, .153, b); box(.03, .045, .012, '#11151c', e, .76, .156, b); }
  const limb = (x, y, f) => { const l = new T.Group(); l.position.set(x, y, 0); b.add(l); f(l); return l; };
  const leg = l => { box(.18, .2, .2, '#fff', 0, -.08, 0, l); box(.14, .24, .16, skin, 0, -.26, 0, l); box(.15, .24, .17, shirt, 0, -.48, 0, l); box(.17, .1, .28, '#1d2433', 0, -.64, .05, l); }, arm = l => { box(.13, .22, .15, shirt, 0, -.1, 0, l); box(.1, .3, .11, skin, 0, -.34, 0, l); if (glove) box(.18, .18, .16, '#ffcf33', 0, -.55, 0, l); };
  g.userData = { b, ll: limb(-.12, 0, leg), lr: limb(.12, 0, leg), al: limb(-.29, .5, arm), ar: limb(.29, .5, arm) }; return g;
}
export function pose(g, { ll = 0, lr = 0, al = 0, ar = 0, az = .12, lean = 0, spread = 0 } = {}) { const u = g.userData; u.ll.rotation.set(ll, 0, -spread); u.lr.rotation.set(lr, 0, spread); u.al.rotation.set(al, 0, -az); u.ar.rotation.set(ar, 0, az); u.b.rotation.x = lean; }
