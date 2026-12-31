// Peças 3D compartilhadas pelos jogos novos.
import * as T from 'three';
import { buildMap, RULES } from '/shared/world.js';
import { geometry, MAT } from '/models.js';
export { T, geometry, MAT };
const M = {}, G = {};
export const mat = c => M[c] ??= new T.MeshLambertMaterial({ color: c });
const cx = (k, f) => G[k] ??= f();
export const canv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
export const letras = () => Promise.race([Promise.all([document.fonts.load('30px Titan'), document.fonts.load('700 17px Nunito')]), new Promise(r => setTimeout(r, 2500))]);
export function sorte(q = 11) { return () => (q = q * 16807 % 2147483647) / 2147483647; }

export function cena(S, { fov = 60, sombra = 20, perto = .05 } = {}) {
  const r = new T.WebGLRenderer({ canvas: S.canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const s = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, perto, 320); const hemi = new T.HemisphereLight('#fff', '#a89b8c', 2); s.add(hemi);
  const sun = new T.DirectionalLight('#fff3da', 2.2); sun.position.set(9, 24, 11); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.bias = -.0004; s.add(sun, sun.target);
  const C = { r, s, cam, sun, hemi, T };
  C.sombra = (x, y, far = 70) => { Object.assign(sun.shadow.camera, { left: -x, right: x, top: y, bottom: -y, near: 1, far }); sun.shadow.camera.updateProjectionMatrix(); }; C.sombra(sombra, sombra * .8);
  C.tam = () => { r.setPixelRatio(S.light ? Math.min(1, devicePixelRatio) : Math.min(1.5, devicePixelRatio)); sun.castShadow = !S.light; r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', C.tam); S.aoLeve = C.tam; C.tam();
  C.put = (g, c, x = 0, y = 0, z = 0, p = s, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(g, typeof c === 'string' ? mat(c) : c); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  C.box = (w, h, d, c, ...a) => C.put(cx('b' + [w, h, d], () => new T.BoxGeometry(w, h, d)), c, ...a);
  C.cil = (a, b, h, c, ...k) => C.put(cx('c' + [a, b, h], () => new T.CylinderGeometry(a, b, h, 20)), c, ...k);
  C.bola = (a, c, ...k) => C.put(cx('s' + a, () => new T.SphereGeometry(a, 14, 10)), c, ...k);
  C.piso = (w, d, m, x, y, z, p = s) => { const o = new T.Mesh(new T.PlaneGeometry(w, d), typeof m === 'string' ? mat(m) : m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; p.add(o); return o; };
  C.obj = (t, x, z, a = 0, y = 0, k = 1, p = s) => { const m = new T.Mesh(geometry(t), MAT); m.position.set(x, y, z); m.rotation.y = a; m.scale.setScalar(k); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  C.grupo = (x = 0, y = 0, z = 0, ry = 0, p = s) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
  C.tira = o => { if (!o) return; o.parent?.remove(o); o.traverse?.(m => { if (m.isInstancedMesh) m.dispose(); }); };
  C.nome = (nome, cor, k = 1) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 56; const g = c.getContext('2d'); g.font = '28px Titan, sans-serif'; const w = Math.min(250, g.measureText(nome).width + 28); g.fillStyle = cor; g.beginPath(); g.roundRect(128 - w / 2, 4, w, 46, 12); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(nome, 128, 37);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const o = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false })); o.scale.set(1.3 * k, .285 * k, 1); o.renderOrder = 5; s.add(o); return o;
  };
  // partículas simples
  const bits = [], bg = new T.BoxGeometry(1, 1, 1);
  C.solta = (x, y, z, cor, n = 12, { v = 4, tam = .07, vida = 1, g = 10 } = {}) => { for (let i = 0; i < n; i++) { const o = new T.Mesh(bg, mat(Array.isArray(cor) ? cor[i % cor.length] : cor)); const k = tam * (.6 + Math.random() * .8); o.scale.set(k, k * .6, k); o.position.set(x, y, z); s.add(o); bits.push({ o, v: new T.Vector3((Math.random() - .5) * v, Math.random() * v * .8 + v * .15, (Math.random() - .5) * v), life: vida, g }); } };
  C.bits = dt => { for (let i = bits.length; i--;) { const b = bits[i]; b.life -= dt; b.v.y -= b.g * dt; b.o.position.addScaledVector(b.v, dt); b.o.rotation.x += dt * 8; b.o.rotation.y += dt * 6; if (b.o.position.y < .02) { b.o.position.y = .02; b.v.multiplyScalar(.5); } if (b.life <= 0) { s.remove(b.o); bits.splice(i, 1); } } };
  C.desenha = () => r.render(s, cam);
  C.vitrine = (raio, alt, t, y = 0) => { const a = t * .06 + .6; cam.position.set(Math.sin(a) * raio, alt, Math.cos(a) * raio); cam.lookAt(0, y, 0); cam.setViewOffset(innerWidth, innerHeight, innerWidth > 900 ? -200 : 0, 0, innerWidth, innerHeight); C.desenha(); };
  C.semVitrine = () => { if (cam.view?.enabled) cam.clearViewOffset(); };
  return C;
}

/* ---------- mapas do esconde-esconde ---------- */
export function pisoTex(kind) {
  return canv(512, 512, g => {
    const R = sorte(9), f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, pts = (n, cs, w, h) => { for (let i = 0; i < n; i++) f(cs[R() * cs.length | 0], R() * 512, R() * 512, w, h || w); };
    if (kind === 'carpete') { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) f((i + j) % 2 ? '#6f8f9a' : '#7899a3', i * 128, j * 128, 128, 128); pts(9000, ['#ffffff14', '#00000014'], 2); }
    else if (kind === 'madeira') for (let i = 0; i < 8; i++) { let x = -R() * 200; while (x < 512) { const w = 170 + R() * 120; f(['#c08a52', '#b98149', '#c9955d', '#b57d47'][R() * 4 | 0], x, i * 64, w, 64); f('#7a4f2866', x, i * 64, 3, 64); x += w; } f('#7a4f2888', 0, i * 64, 512, 3); }
    else if (kind === 'azulejo') { f('#aebcbc', 0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) f((i + j) % 2 ? '#f1f1ea' : '#dce6e3', i * 64 + 2, j * 64 + 2, 60, 60); }
    else if (kind === 'carpeteVinho') { f('#8c3f56', 0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.save(); g.translate(i * 64 + 32, j * 64 + 32); g.rotate(Math.PI / 4); f((i + j) % 2 ? '#a5546c' : '#7a3349', -17, -17, 34, 34); f('#d9a066', -4, -4, 8, 8); g.restore(); } }
    else if (kind === 'marmore') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { f((i + j) % 2 ? '#e9e1d3' : '#c7a98c', i * 128, j * 128, 128, 128); f('#00000018', i * 128, j * 128, 128, 2); }
    else if (kind === 'borracha') { f('#4b5160', 0, 0, 512, 512); pts(7000, ['#6d7690', '#353a46', '#8c5a52'], 3); }
    else if (kind === 'grama') { f('#79b356', 0, 0, 512, 512); pts(9000, ['#6aa449', '#89c265', '#5f9a43'], 2, 7); }
    else if (kind === 'trilha' || kind === 'areia') { const p = kind === 'areia' ? ['#ecd08d', '#e0c079', '#f5dea6'] : ['#d3b78c', '#c3a576', '#e2caa3']; f(p[0], 0, 0, 512, 512); pts(7000, p, 3); }
    else { f('#a3a7a5', 0, 0, 512, 512); pts(6000, ['#ffffff12', '#00000010'], 4, 3); g.strokeStyle = '#7d8280'; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512); g.strokeRect(0, 0, 256, 512); }
  });
}
const TAM = { concreto: 8, grama: 6 }, texs = {}, tex = k => texs[k] ??= (t => { t.wrapS = t.wrapT = T.RepeatWrapping; return t; })(pisoTex(k));
export const ZONAS = { escritorio: [[-5, -9, 4, -2, 'azulejo'], [7, -2, 13, 9, 'concreto']], galpao: [[6, 0, 14, 10, 'carpete']], casa: [[-3, -8, 3, 0, 'azulejo'], [1.5, 0, 11, 8, 'azulejo']] };
export function mapa(C, id, seed = 1, all = false, { teto = true } = {}) { // monta um dos 10 mapas e devolve { g, ...dados }
  const w = buildMap(id, seed, all), m = w.def, g = C.grupo(); C.s.background = new T.Color(m.sky);
  const chao = (x0, z0, x1, z1, y, k) => { const W = x1 - x0, D = z1 - z0, t = tex(k), q = TAM[k] || 4, o = C.piso(W, D, new T.MeshLambertMaterial({ map: t }), (x0 + x1) / 2, y, (z0 + z1) / 2, g), uv = o.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * W / q, uv.getY(i) * D / q); };
  chao(-m.w / 2, -m.d / 2, m.w / 2, m.d / 2, 0, m.floor); for (const [a, b, c, d, k] of m.zones || ZONAS[id] || []) chao(a, b, c, d, .004, k);
  w.walls.forEach((b, i) => {
    const W = b.x1 - b.x0, D = b.z1 - b.z0, H = b.y1 - b.y0, X = (b.x0 + b.x1) / 2, Z = (b.z0 + b.z1) / 2; C.box(W, H, D, m.wall, X, b.y0 + H / 2, Z, g); if (b.y0 === 0) C.box(W + .03, .13, D + .03, m.trim, X, .065, Z, g);
    if (i < 4 && !m.outdoor) { const al = W > D, L = al ? W : D, n = Math.floor(L / 4.5), into = al ? (Z < 0 ? b.z1 : b.z0) : (X < 0 ? b.x1 : b.x0), sg = (al ? Z : X) < 0 ? 1 : -1; for (let k = 0; k < n; k++) { const u = -L / 2 + (k + .5) * L / n; for (const [a, h, d, c] of [[1.9, 1.1, .02, mat(m.trim)], [1.72, .92, .03, new T.MeshBasicMaterial({ color: m.sky })]]) C.box(al ? a : d, h, al ? d : a, c, al ? u : into + sg * d / 2, 2.15, al ? into + sg * d / 2 : u, g); } }
  });
  const by = {}; for (const p of w.props) (by[p.type] ??= []).push(p); const o = new T.Object3D();
  for (const t in by) { const im = new T.InstancedMesh(geometry(t), MAT, by[t].length); by[t].forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.y = p.r; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); }
  if (teto && !m.outdoor) { const c = C.piso(m.w, m.d, new T.MeshBasicMaterial({ color: '#e9ebe6' }), 0, RULES.wall, 0, g); c.rotation.x = Math.PI / 2; for (let x = -m.w / 2 + 2.5; x < m.w / 2; x += 4.2) for (let z = -m.d / 2 + 2.5; z < m.d / 2; z += 4.2) { const l = C.piso(1.3, .5, new T.MeshBasicMaterial({ color: '#fffbe6' }), x, RULES.wall - .01, z, g); l.rotation.x = Math.PI / 2; } }
  return { ...w, g };
}

/* ---------- peças fundidas e instanciadas (muitos bichos com poucos desenhos) ---------- */
export function pecas(f) { // junta várias formas coloridas em uma geometria só
  const L = [], add = (g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz))); L.push([g, new T.Color(c)]); };
  f({ add, box: (w, h, d, c, ...a) => add(new T.BoxGeometry(w, h, d), c, ...a), cil: (a, b, h, c, ...k) => add(new T.CylinderGeometry(a, b, h, 14), c, ...k), bola: (r, c, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => add(new T.SphereGeometry(r, 14, 10), c, x, y, z, rx, 0, 0, sx, sy, sz), cone: (r, h, c, ...k) => add(new T.ConeGeometry(r, h, 10), c, ...k), toro: (r, t, c, ...k) => add(new T.TorusGeometry(r, t, 8, 18), c, ...k) });
  let n = 0; for (const [g] of L) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3); let o = 0;
  for (const [g, c] of L) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); for (let i = 0; i < g.attributes.position.count; i++, o++) c.toArray(K, o * 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(K, 3)); return g;
}
export class Lote { // InstancedMesh que é preenchido de novo a cada quadro
  constructor(C, geo, max, material = MAT) { this.m = new T.InstancedMesh(geo, material, max); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.n = 0; this.max = max; C.s.add(this.m); }
  zera() { this.n = 0; } poe(mx, cor) { if (this.n >= this.max) return; this.m.setMatrixAt(this.n, mx); if (cor) this.m.setColorAt(this.n, cor); this.n++; }
  pronto() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}
