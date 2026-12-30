import * as THREE from 'three';
import { facePerto, naFace, giroFace, blocked, aabb, overlaps, RULES, MAPS, TYPES, buildMap, shape, body, move, unstick, rayBox, rayWorld, rayActor } from './shared/world.js';
import { geometry, person, animate, MAT } from './models.js';

const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const session = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} } };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- cena ---------- */
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, .05, 90);
scene.add(new THREE.HemisphereLight('#ffffff', '#a89b8c', 2));
const sun = new THREE.DirectionalLight('#fff3da', 2.1); sun.position.set(7, 24, 9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 5, far: 40 }); sun.shadow.normalBias = .03; sun.shadow.bias = -.0004;
scene.add(sun);
let light = store.get('leve', '0') === '1';
function quality() {
  renderer.setPixelRatio(light ? Math.min(1, devicePixelRatio) : Math.min(1.5, devicePixelRatio));
  sun.castShadow = !light; $('light').checked = light; resize();
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

function floorTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let s = 9; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  const fill = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  let size = 4;
  if (kind === 'carpete') { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) fill((i + j) % 2 ? '#6f8f9a' : '#7899a3', i * 128, j * 128, 128, 128); for (let i = 0; i < 9000; i++) fill(R() < .5 ? '#ffffff14' : '#00000014', R() * 512, R() * 512, 2, 2); }
  else if (kind === 'madeira') { for (let i = 0; i < 8; i++) { let x = -R() * 200; while (x < 512) { const w = 170 + R() * 120; fill(['#c08a52', '#b98149', '#c9955d', '#b57d47'][R() * 4 | 0], x, i * 64, w, 64); fill('#7a4f2866', x, i * 64, 3, 64); x += w; } fill('#7a4f2888', 0, i * 64, 512, 3); } }
  else if (kind === 'carpeteVinho') { fill('#8c3f56', 0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.save(); g.translate(i * 64 + 32, j * 64 + 32); g.rotate(Math.PI / 4); fill((i + j) % 2 ? '#a5546c' : '#7a3349', -17, -17, 34, 34); fill('#d9a066', -4, -4, 8, 8); g.restore(); } }
  else if (kind === 'marmore') { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { fill((i + j) % 2 ? '#e9e1d3' : '#c7a98c', i * 128, j * 128, 128, 128); fill('#00000018', i * 128, j * 128, 128, 2); } }
  else if (kind === 'borracha') { fill('#4b5160', 0, 0, 512, 512); for (let i = 0; i < 7000; i++) fill(['#6d7690', '#353a46', '#8c5a52'][R() * 3 | 0], R() * 512, R() * 512, 3, 3); }
  else if (kind === 'grama') { size = 6; fill('#79b356', 0, 0, 512, 512); for (let i = 0; i < 9000; i++) fill(['#6aa449', '#89c265', '#5f9a43'][R() * 3 | 0], R() * 512, R() * 512, 2, 3 + R() * 7); }
  else if (kind === 'trilha' || kind === 'areia') { const p = kind === 'areia' ? ['#ecd08d', '#e0c079', '#f5deA6'] : ['#d3b78c', '#c3a576', '#e2caa3']; fill(p[0], 0, 0, 512, 512); for (let i = 0; i < 7000; i++) fill(p[1 + R() * 2 | 0], R() * 512, R() * 512, 3, 3); }
  else if (kind === 'azulejo') { fill('#aebcbc', 0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) fill((i + j) % 2 ? '#f1f1ea' : '#dce6e3', i * 64 + 2, j * 64 + 2, 60, 60); }
  else { size = 8; fill('#a3a7a5', 0, 0, 512, 512); for (let i = 0; i < 6000; i++) fill(R() < .5 ? '#ffffff12' : '#00000010', R() * 512, R() * 512, 1 + R() * 5, 1 + R() * 3); g.strokeStyle = '#7d8280'; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512); g.strokeRect(0, 0, 256, 512); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.userData = { size }; return t;
}
const texCache = {}, tex = k => texCache[k] ??= floorTexture(k);
const ZONES = { escritorio: [[-5, -9, 4, -2, 'azulejo'], [7, -2, 13, 9, 'concreto']], galpao: [[6, 0, 14, 10, 'carpete']], casa: [[-3, -8, 3, 0, 'azulejo'], [1.5, 0, 11, 8, 'azulejo']] };

let world = null, worldGroup = null, ceiling = null, worldKey = '';
function loadWorld(id, seed, all) {
  const key = id + seed + all; if (key === worldKey) return; worldKey = key;
  if (worldGroup) { scene.remove(worldGroup); worldGroup.traverse(o => { if (o.userData.own) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
  world = buildMap(id, seed, all); const m = world.def, G = worldGroup = new THREE.Group(); scene.add(G);
  scene.background = new THREE.Color(m.sky);
  const own = (geo, mat, shadow) => { const o = new THREE.Mesh(geo, mat); o.userData.own = true; o.receiveShadow = true; o.castShadow = !!shadow; G.add(o); return o; };
  const plane = (x0, z0, x1, z1, y, kind) => { const w = x1 - x0, d = z1 - z0, g = new THREE.PlaneGeometry(w, d), t = tex(kind), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w / t.userData.size, uv.getY(i) * d / t.userData.size); const o = own(g, new THREE.MeshLambertMaterial({ map: t })); o.rotation.x = -Math.PI / 2; o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); };
  plane(-m.w / 2, -m.d / 2, m.w / 2, m.d / 2, 0, m.floor);
  for (const [a, b, c, d, k] of m.zones || ZONES[id] || []) plane(a, b, c, d, .004, k);
  if (id === 'galpao') for (const [x, z, w, d] of [[-2.9, 0, .1, 18], [2.9, 0, .1, 18], [-8, .1, 10, .1]]) { const o = own(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: '#ffcf33' })); o.rotation.x = -Math.PI / 2; o.position.set(x, .006, z); }
  const wm = new THREE.MeshLambertMaterial({ color: m.wall }), tm = new THREE.MeshLambertMaterial({ color: m.trim });
  world.walls.forEach((b, i) => {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y1 - b.y0, X = (b.x0 + b.x1) / 2, Z = (b.z0 + b.z1) / 2;
    own(new THREE.BoxGeometry(w, h, d), wm, true).position.set(X, b.y0 + h / 2, Z);
    if (b.y0 === 0) own(new THREE.BoxGeometry(w + .03, .13, d + .03), tm).position.set(X, .065, Z);
    else own(new THREE.BoxGeometry(w + .02, .08, d + .04), tm).position.set(X, b.y0 + .02, Z);
    if (i < 4 && !m.outdoor) { // janelas nas paredes de fora
      const along = w > d, L = along ? w : d, n = Math.floor(L / 4.5), into = along ? (Z < 0 ? b.z1 : b.z0) : (X < 0 ? b.x1 : b.x0), sgn = (along ? Z : X) < 0 ? 1 : -1;
      for (let k = 0; k < n; k++) { const u = -L / 2 + (k + .5) * L / n; for (const [W, H, dep, mat] of [[1.9, 1.1, .02, tm], [1.72, .92, .03, new THREE.MeshBasicMaterial({ color: m.sky })], [.06, .92, .04, tm]]) own(along ? new THREE.BoxGeometry(W, H, dep) : new THREE.BoxGeometry(dep, H, W), mat).position.set(along ? u : into + sgn * dep / 2, 2.15, along ? into + sgn * dep / 2 : u); }
    }
  });
  const by = {}; for (const p of world.props) (by[p.type] ??= []).push(p);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
  for (const t in by) { const im = new THREE.InstancedMesh(geometry(t), MAT, by[t].length); by[t].forEach((p, i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.r), ONE))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); }
  if (!m.outdoor) { ceiling = own(new THREE.PlaneGeometry(m.w, m.d), new THREE.MeshBasicMaterial({ color: '#e9ebe6' })); ceiling.rotation.x = Math.PI / 2; ceiling.position.y = RULES.wall;
  for (let x = -m.w / 2 + 2.5; x < m.w / 2; x += 4.2) for (let z = -m.d / 2 + 2.5; z < m.d / 2; z += 4.2) { const o = own(new THREE.PlaneGeometry(1.3, .5), new THREE.MeshBasicMaterial({ color: '#fffbe6' })); o.rotation.x = Math.PI / 2; o.position.set(x, RULES.wall - .01, z); } }
  for (const s of splats) scene.remove(s); splats.length = 0;
}

/* ---------- som ---------- */
let ac = null, master = null, volume = +store.get('volume', 60);
function audio() { if (!ac) try { ac = new AudioContext(); master = ac.createGain(); master.connect(ac.destination); master.gain.value = (volume / 100) ** 2; } catch { return; } if (ac.state === 'suspended') ac.resume(); }
function tone(f0, f1, dur, type = 'sine', vol = .3, delay = 0, out = master) {
  if (!ac) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
}
const sfx = { shot: v => { tone(520, 90, .13, 'square', .13 * v); }, splat: v => tone(190, 60, .1, 'triangle', .3 * v), hit: () => { tone(500, 900, .1, 'triangle', .35); tone(900, 1300, .12, 'triangle', .3, .08); }, hurt: () => tone(300, 90, .25, 'sawtooth', .2), swap: () => { tone(300, 750, .12, 'sine', .3); tone(750, 480, .1, 'sine', .22, .1); }, found: () => [523, 659, 784].forEach((f, i) => tone(f, f, .16, 'triangle', .3, i * .1)), go: () => [392, 392, 587].forEach((f, i) => tone(f, f, .18, 'square', .12, i * .16)), tick: () => tone(880, 860, .06, 'square', .08), win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .25, 'triangle', .3, i * .13)) };
function whistle(x, y, z) {
  if (!ac) return; const p = ac.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'exponential'; p.refDistance = 4; p.rolloffFactor = 1.1; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; p.connect(master);
  tone(1100, 1900, .22, 'sine', .8, 0, p); tone(1900, 1250, .32, 'sine', .8, .26, p); setTimeout(() => p.disconnect(), 1200);
}

/* ---------- estado ---------- */
let ws, myId = null, room = null, code = null, joining = false, retry = 0, wanted = false;
let game = null; // rodada atual
const me = { x: 0, y: 0, z: 0, vy: 0, ground: true, r: 0 }, keys = new Set();
let yaw = 0, pitch = -.15, locked = false, dragLook = false, watch = 0;
const actors = new Map(), splats = [], bits = [];
const mine = () => room?.players.find(p => p.id === myId);
const pinfo = id => room?.players.find(p => p.id === id);
const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };

function connect(join) {
  wanted = true; joining = true;
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host); const sock = ws;
  ws.onopen = () => send({ t: 'join', ...join });
  ws.onmessage = e => { if (sock === ws) on(JSON.parse(e.data)); };
  ws.onclose = () => {
    if (sock !== ws || !wanted) return;
    if (!code || retry > 12) { toMenu(code ? 'A conexão caiu e não voltou. Entre de novo.' : 'Não consegui falar com o servidor. Tente de novo.'); return; }
    retry++; $('offline').hidden = false; setTimeout(() => wanted && connect({ room: code, token: session.get('token'), name: $('name').value }), 1500);
  };
}
function toMenu(err = '') {
  wanted = false; ws?.close(); room = null; game = null; code = null; session.set('sala', null); session.set('token', null); retry = 0; clearActors();
  document.exitPointerLock?.(); $('offline').hidden = true; $('error').textContent = err; history.replaceState(null, '', '/esconde'); $('invite').hidden = true; show('menu');
}
function show(what) { // menu | lobby | game
  $('menu').hidden = what !== 'menu'; $('lobby').hidden = what !== 'lobby'; $('hud').hidden = what !== 'game';
  if (what !== 'game') { $('pause').hidden = $('blind').hidden = true; $('result').hidden = what === 'menu' || !$('result').dataset.final; }
}

/* ---------- mensagens ---------- */
function on(m) {
  if (m.t === 'err') { if (m.fatal) toMenu(m.m); else feed(m.m); if (!$('lobby').hidden) $('wait').textContent = m.m; }
  else if (m.t === 'you') { myId = m.id; code = m.code; retry = 0; joining = false; session.set('token', m.token); session.set('sala', code); $('offline').hidden = true; history.replaceState(null, '', '/esconde?sala=' + code); if (!game) show('lobby'); }
  else if (m.t === 'room') { room = m; drawLobby(); drawWho(); if (m.phase === 'lobby' && game) endGame(); }
  else if (m.t === 'round') startRound(m);
  else if (m.t === 'phase' && game) { game.phase = m.phase; game.end = performance.now() + m.left; sfx.go(); feed(game.seeker === myId ? 'Valendo! Encontre todo mundo.' : 'O caçador está solto!'); hudRole(); }
  else if (m.t === 's' && game) snapshot(m.p);
  else if (m.t === 'look' && game) {
    const a = actor(m.id); if (!a) return; const was = a.prop, h = a.hearts; a.prop = m.prop; a.hearts = m.hearts; a.max = m.max;
    if (was !== m.prop || !a.mesh) { dress(a); if (m.id === myId) { sfx.swap(); unstick(me, body(m.prop), world.solids); me.r = m.prop ? nearestR(m.prop) : me.r; solta(); if (TYPES[m.prop]?.parede) setTimeout(() => gruda(true), 0); } if (was !== m.prop && a.now) burst(a.now.x, a.now.y + .5, a.now.z, '#ffffff', 8); }
    else if (m.id === myId && m.hearts < h) { sfx.hurt(); $('hurt').style.opacity = .9; setTimeout(() => $('hurt').style.opacity = 0, 120); }
    hudStat();
  } else if (m.t === 'shot' && game) onShot(m);
  else if (m.t === 'found' && game) { const a = actors.get(m.id), p = pinfo(m.id); if (a?.now) burst(a.now.x, a.now.y + .6, a.now.z, p?.color || '#fff', 40); sfx.found(); feed(m.id === myId ? 'Te acharam!' : `${p?.name} foi encontrado!`); removeActor(m.id); game.ammo = m.ammo; if (m.id === myId) { game.dead = true; hudRole(); } hudStat(); }
  else if (m.t === 'taunt' && game) onTaunt(m);
  else if (m.t === 'fix' && game) { me.face = null; [me.x, me.y, me.z] = m.p; me.vy = 0; }
  else if (m.t === 'msg') feed(m.m);
  else if (m.t === 'end' && game) showResult(m);
  else if (m.t === 'lobby') { endGame(); if (m.final) showFinal(m.final); }
}
function nearestR(type) { let b = null, d = 9; for (const p of world.props) if (p.type === type) { const k = Math.hypot(p.x - me.x, p.z - me.z); if (k < d) { d = k; b = p; } } return b ? b.r : me.r; }

/* ---------- personagens ---------- */
function actor(id) { if (actors.has(id)) return actors.get(id); if (!pinfo(id)) return null; const a = { id, snaps: [], prop: null, hearts: 2, max: 2, mesh: null, tag: null, now: null }; actors.set(id, a); return a; }
function dress(a) {
  if (a.mesh) scene.remove(a.mesh);
  if (a.prop) { a.mesh = new THREE.Mesh(geometry(a.prop), MAT); a.mesh.castShadow = a.mesh.receiveShadow = true; } else a.mesh = person(pinfo(a.id)?.color || '#fff', game.seeker === a.id);
  scene.add(a.mesh); if (!a.tag) { a.tag = nameTag(pinfo(a.id)); scene.add(a.tag); }
}
function nameTag(p) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 56; const g = c.getContext('2d'); g.font = '28px Titan, sans-serif'; const w = Math.min(250, g.measureText(p?.name || '').width + 28);
  g.fillStyle = p?.color || '#333'; g.beginPath(); g.roundRect(128 - w / 2, 4, w, 46, 12); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(p?.name || '', 128, 37);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.material.map.colorSpace = THREE.SRGBColorSpace; s.scale.set(1.3, .285, 1); s.renderOrder = 5; return s;
}
function removeActor(id) { const a = actors.get(id); if (!a) return; if (a.mesh) scene.remove(a.mesh); if (a.tag) { scene.remove(a.tag); a.tag.material.map.dispose(); a.tag.material.dispose(); } actors.delete(id); }
function clearActors() { for (const id of [...actors.keys()]) removeActor(id); for (const b of bits) scene.remove(b.o); bits.length = 0; outline.visible = false; }
function snapshot(list) {
  const t = performance.now(), seen = new Set();
  for (const [id, x, y, z, r, mv] of list) { seen.add(id); const a = actor(id); if (!a) continue; if (!a.mesh) dress(a); a.snaps.push({ t, x, y, z, r, mv }); if (a.snaps.length > 12) a.snaps.shift(); }
  for (const id of actors.keys()) if (!seen.has(id) && id !== myId) { const a = actors.get(id); if (a.snaps.length) removeActor(id); }
}
function interp(a, t) {
  const s = a.snaps; if (!s.length) return null; let i = s.length - 1; while (i > 0 && s[i].t > t) i--; const p = s[i], q = s[i + 1]; if (!q || t < p.t) return p;
  const k = clamp((t - p.t) / (q.t - p.t), 0, 1); if (Math.hypot(q.x - p.x, q.z - p.z) > 2) return q; let d = (q.r - p.r) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, z: p.z + (q.z - p.z) * k, r: p.r + d * k, mv: q.mv };
}

/* ---------- rodada ---------- */
function startRound(m) {
  $('result').hidden = true; delete $('result').dataset.final; clearActors(); loadWorld(m.map, m.seed, false); lobbyMap = '';
  game = { ...m, end: performance.now() + m.left, dead: false, tick: 0 };
  const pos = m.pos.find(p => p[0] === myId); if (pos) [, me.x, me.y, me.z, me.r] = pos; me.vy = 0; pitch = -.2; yaw = Math.atan2(-me.x, -me.z);
  me.face = null; show('game'); $('pauseTitle').textContent = game.seeker === myId ? 'Você é o caçador' : playing() ? 'Hora de se esconder' : 'Você entra na próxima';
  $('pauseText').textContent = game.seeker === myId ? 'Espere a contagem, depois atire tinta em tudo que parecer fora do lugar.' : playing() ? `Mapa: ${MAPS[m.map].nome}. Mire em um objeto, aperte E e escolha um bom lugar.` : 'Enquanto isso, assista à rodada.';
  $('pause').hidden = locked; hudRole(); drawWho();
}
const playing = () => { const p = mine(); return p && p.role !== 'spec'; };
const iHide = () => game && playing() && !game.dead && mine().alive && game.seeker !== myId, iSeek = () => game && game.seeker === myId;
const active = () => game && game.phase !== 'end' && (iHide() || (iSeek() && game.phase === 'hunt'));
function endGame() { game = null; clearActors(); document.exitPointerLock?.(); show('lobby'); drawLobby(); }

function hudRole() {
  if (!game) return; const seek = iSeek(), hide = iHide();
  $('blind').hidden = !(seek && game.phase === 'hide'); $('cross').className = seek ? 'shoot' : '';
  $('phase').textContent = game.phase === 'hide' ? 'Escondendo' : game.phase === 'hunt' ? 'Caçada' : 'Fim'; $('roundNo').textContent = `Rodada ${game.round} de ${Math.max(game.rounds, game.round)}`;
  const k = seek ? [['Clique', 'atirar tinta'], ['WASD', 'andar'], ['Shift', 'correr'], ['Espaço', 'pular']] : hide ? [['E', 'virar o objeto na mira'], ['F', 'prender na parede ou soltar'], ['Q', 'girar'], ['R', 'girar ao contrário'], ['T', 'assobiar (+10 pontos)'], ['Shift', 'correr'], ['Espaço', 'pular']] : [['Clique', 'trocar de câmera']];
  $('keys').replaceChildren(...k.map(([a, b]) => { const l = el('li', ' ' + b); l.prepend(el('kbd', a)); return l; })); hudStat();
}
function hudStat() {
  const s = $('stat'); if (!game) return; s.replaceChildren();
  if (iSeek()) { const n = game.ammo; s.append(el('span', `Tinta: ${n}`)); const b = el('span'); for (let i = 0; i < RULES.ammo; i += 3) b.append(el('i', null, i < n ? '' : 'off')); s.append(b); }
  else if (iHide()) { const a = actors.get(myId); s.append(el('span', a?.prop ? TYPES[a.prop].nome : 'Sem disfarce')); const b = el('span'); for (let i = 0; i < (a?.max ?? 2); i++) b.append(el('i', null, i < (a?.hearts ?? 2) ? '' : 'off')); s.append(b); }
  else { const a = [...actors.values()], t = a[watch % (a.length || 1)]; s.append(el('span', t ? `Assistindo ${pinfo(t.id)?.name}` : 'Assistindo')); }
}
function drawWho() {
  if (!room) return;
  $('who').replaceChildren(...room.players.map(p => { const l = el('li', null, p.role === 'hide' && !p.alive ? 'out' : ''); const d = el('span', null, 'dot'); d.style.background = p.color; l.append(d, el('span', p.name + (p.id === myId ? ' (você)' : '')), el('small', p.role === 'seek' ? 'caçador' : p.on ? '' : 'caiu')); return l; }));
  if (game) hudRole();
}
function feed(t) { const l = el('li', t); $('feed').append(l); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => l.remove(), 3500); }
function row(p, sub, gain, score) { const l = el('li'), d = el('i', null, 'dot'), s = el('span', p.name); d.style.background = p.color; if (sub) s.append(el('small', sub)); l.append(d, s); if (gain != null) l.append(el('small', '+' + gain)); l.append(el('b', score)); return l; }
function showResult(m) {
  game.phase = 'end'; game.end = performance.now() + m.left; hudRole(); $('pause').hidden = true; $('result').hidden = false; $('resOk').hidden = true;
  $('resTitle').textContent = m.why === 'saiu' ? 'O caçador saiu' : m.winner === 'seek' ? 'Todos encontrados!' : 'Os escondidos venceram!';
  $('resText').textContent = { tempo: 'O tempo acabou e ainda tinha gente escondida.', tinta: 'A tinta do caçador acabou.', achou: 'Não sobrou ninguém escondido.', saiu: '' }[m.why];
  $('resRows').replaceChildren(...m.rows.sort((a, b) => b.score - a.score).map(r => row(pinfo(r.id) || { name: '?', color: '#888' }, r.role === 'seek' ? 'Caçador' : r.role === 'hide' ? `${r.prop ? TYPES[r.prop].nome : 'Sem disfarce'}, ${r.alive ? 'escapou' : 'encontrado'}` : 'Assistiu', r.gain, r.score)));
  $('resNext').textContent = m.last ? 'Placar final em instantes…' : 'Próxima rodada em instantes…'; const w = (m.winner === 'seek') === iSeek(); if (w) sfx.win();
}
function showFinal(rows) { const r = $('result'); r.dataset.final = '1'; r.hidden = false; $('resTitle').textContent = `${rows[0].name} venceu!`; $('resText').textContent = 'Placar final da partida'; $('resRows').replaceChildren(...rows.map(p => row(p, null, null, p.score))); $('resNext').textContent = ''; $('resOk').hidden = false; sfx.win(); }
$('resOk').onclick = () => { $('result').hidden = true; delete $('result').dataset.final; };

/* ---------- sala ---------- */
let lobbyMap = '';
function drawLobby() {
  if (!room) return; const host = room.host === myId, n = room.players.length;
  $('roomCode').textContent = room.code; const slots = room.players.map(p => { const l = el('li'), d = el('span', null, 'dot'); d.style.background = p.color; l.append(d, el('span', p.name), el('small', [p.id === room.host && 'dono da sala', p.id === myId && 'você', !p.on && 'reconectando'].filter(Boolean).join(', '))); return l; });
  for (let i = n; i < 4; i++) slots.push(el('li', 'Vaga livre', 'empty')); $('slots').replaceChildren(...slots);
  $('cfg').disabled = !host; $('cfgMap').value = room.cfg.map; $('cfgTime').value = room.cfg.time; $('cfgBots').checked = room.cfg.bots;
  $('start').hidden = !host; $('start').disabled = n < 2 && !room.cfg.bots; $('wait').textContent = !host ? 'Aguardando o dono da sala começar.' : n < 2 && !room.cfg.bots ? 'Espere mais alguém entrar ou ligue os robôs.' : ''; $('quit').hidden = !host;
}
$('cfgMap').append(...Object.entries(MAPS).map(([id, m]) => { const o = el('option', m.nome); o.value = id; return o; }));
const cfg = () => send({ t: 'cfg', map: $('cfgMap').value, time: +$('cfgTime').value, bots: $('cfgBots').checked });
$('cfgMap').onchange = $('cfgTime').onchange = $('cfgBots').onchange = cfg;
$('start').onclick = () => { audio(); send({ t: 'start' }); lock(); };
$('copy').onclick = async () => { const u = `${location.origin}/esconde?sala=${code}`; try { await navigator.clipboard.writeText(u); $('copy').textContent = 'Link copiado!'; } catch { $('link').hidden = false; $('link').value = u; $('link').select(); document.execCommand?.('copy'); $('copy').textContent = 'Copie o link abaixo'; } setTimeout(() => $('copy').textContent = 'Copiar link do convite', 2500); };
const enter = c => { const name = $('name').value.trim(); if (!name) { $('error').textContent = 'Escreva seu nome primeiro.'; $('name').focus(); return; } store.set('nome', name); $('error').textContent = 'Conectando…'; audio(); connect({ name, room: c }); };
$('create').onclick = () => enter(); $('joinInvite').onclick = () => enter($('inviteCode').textContent);
$('joinForm').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (c.length !== 4) $('error').textContent = 'O código tem 4 letras.'; else enter(c); };

/* ---------- controles ---------- */
async function lock() { audio(); try { await canvas.requestPointerLock(); } catch { dragLook = true; $('pause').hidden = true; } }
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (locked) dragLook = false; keys.clear(); if (game && game.phase !== 'end') { $('pause').hidden = locked; if (!locked) { $('pauseTitle').textContent = 'Pausa (o jogo continua!)'; $('pauseText').textContent = ''; } } });
document.addEventListener('pointerlockerror', () => { dragLook = true; $('pause').hidden = true; });
$('resume').onclick = lock; $('leave').onclick = () => toMenu(); $('quit').onclick = () => send({ t: 'quit' });
$('vol').value = volume; $('vol').oninput = e => { volume = +e.target.value; store.set('volume', volume); audio(); if (master) master.gain.value = (volume / 100) ** 2; };
$('light').onchange = e => { light = e.target.checked; store.set('leve', light ? '1' : '0'); quality(); };
let dragging = false, moved = 0;
addEventListener('mousemove', e => { if (!game || !(locked || (dragLook && dragging))) return; const mx = clamp(e.movementX, -200, 200), my = clamp(e.movementY, -200, 200); moved += Math.abs(mx) + Math.abs(my); yaw -= mx * .0023; pitch = clamp(pitch - my * .0021, -1.25, 1.1); });
canvas.addEventListener('mousedown', e => { if (!game) return; dragging = true; moved = 0; if (!locked && !dragLook) return lock(); if (locked && e.button === 0) click(); });
addEventListener('mouseup', () => { if (dragging && dragLook && moved < 5) click(); dragging = false; });
let lastShot = 0;
function click() {
  if (!game) return; if (!iSeek() && !iHide()) { watch++; hudStat(); return; }
  if (!iSeek() || game.phase !== 'hunt' || performance.now() - lastShot < RULES.shotCooldown || game.ammo <= 0) return;
  lastShot = performance.now(); const d = camera.getWorldDirection(new THREE.Vector3()), o = camera.position; sfx.shot(1); send({ t: 'shot', o: [o.x, o.y, o.z], d: [d.x, d.y, d.z] });
}
addEventListener('keydown', e => {
  if (!game || /INPUT|SELECT/.test(e.target.tagName)) return; if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat || !$('pause').hidden) return; keys.add(e.code);
  if (e.code === 'KeyE' && iHide() && target) send({ t: 'prop', i: target.i }); if (e.code === 'KeyT' && iHide()) send({ t: 'taunt' }); if (e.code === 'KeyF' && iHide()) me.face ? solta(true) : gruda();
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

/* ---------- efeitos ---------- */
const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#ffcf33', depthTest: false })); outline.renderOrder = 4; outline.visible = false; scene.add(outline);
const bitGeo = new THREE.BoxGeometry(.07, .07, .07), splatGeo = new THREE.SphereGeometry(.09, 10, 8), ballGeo = new THREE.SphereGeometry(.06, 10, 8), mats = {}, mat = c => mats[c] ??= new THREE.MeshLambertMaterial({ color: c });
function burst(x, y, z, c, n) { for (let i = 0; i < n; i++) { const o = new THREE.Mesh(bitGeo, mat(i % 3 ? c : '#ffcf33')); o.position.set(x, y, z); scene.add(o); bits.push({ o, v: new THREE.Vector3((Math.random() - .5) * 5, Math.random() * 4 + 1, (Math.random() - .5) * 5), life: 1 }); } }
const PAINT = ['#ff3d7f', '#2fd0c8', '#ffd21f', '#7a5cff'];
function onShot(m) {
  game.ammo = m.ammo; hudStat(); const a = actors.get(m.by), e = new THREE.Vector3(...m.e), p = m.by === myId ? me : a?.now, c = PAINT[Math.random() * 4 | 0];
  if (p) { const o = new THREE.Mesh(ballGeo, mat(c)), r = m.by === myId ? yaw : p.r; const from = new THREE.Vector3(p.x + Math.sin(r) * .7 - Math.cos(r) * .28, p.y + 1.25, p.z + Math.cos(r) * .7 + Math.sin(r) * .28); scene.add(o); bits.push({ o, from, to: e, t: 0, dur: Math.max(.04, from.distanceTo(e) / 45), c, hit: m.hit != null }); }
  if (m.by !== myId && a?.now) sfx.shot(.5);
  if (m.hit != null && m.by === myId) { sfx.hit(); $('cross').classList.add('hit'); setTimeout(() => $('cross').classList.remove('hit'), 180); }
}
function splat(e, c, hit) { if (hit) return burst(e.x, e.y, e.z, c, 10); sfx.splat(.5); const o = new THREE.Mesh(splatGeo, mat(c)); o.position.copy(e); o.scale.setScalar(.8 + Math.random() * .7); scene.add(o); splats.push(o); if (splats.length > 60) scene.remove(splats.shift()); burst(e.x, e.y, e.z, c, 4); }
let pingUntil = 0, pingAt = null;
function onTaunt(m) { whistle(m.x, m.y + .4, m.z); if (m.id === myId) feed('Você assobiou'); if (iSeek()) { pingAt = m; pingUntil = performance.now() + 1400; } }

/* ---------- laço principal ---------- */
let target = null, last = performance.now(), sentAt = 0, sent = '', slow = 0, frames = 0;
const fwd = new THREE.Vector3(), look = new THREE.Vector3();
/* ---------- preso na parede ---------- */
function cabeFace(f, u, y, prop) { // o objeto cabe nesse ponto da parede?
  const s = shape(prop), q = naFace(f, u, s.d / 2 + .006), b = aabb(prop, q.x, y, q.z, giroFace(f)); if (u - s.w / 2 < f.a || u + s.w / 2 > f.b || y < 0 || y + s.h > f.top - .02) return null; return world.solids.some(o => overlaps(b, o, .012)) || world.props.some(o => o.face && overlaps(b, o.box, .012)) ? null : q;
}
function gruda(auto) {
  const prop = actors.get(myId)?.prop; if (!prop) return feed('Vire um objeto primeiro'); const f = facePerto(me.x, me.z, world.walls, auto ? 3.2 : 2); if (!f) return feed(auto ? 'Chegue perto de uma parede e aperte F' : 'Nenhuma parede por perto');
  const s = shape(prop), u0 = f.ax === 'x' ? me.x : me.z, y0 = TYPES[prop].parede ? 1.75 - s.h / 2 : Math.max(me.y, .5); for (let k = 0; k < 60; k++) { const u = u0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .12; for (const y of [y0, y0 + .5, y0 + .9, y0 - .5]) { const q = cabeFace(f, u, y, prop); if (q) { me.face = f; me.u = u; me.x = q.x; me.z = q.z; me.y = y; me.vy = 0; me.r = giroFace(f); yaw = Math.atan2(-f.nx, -f.nz); pitch = -.1; sfx.swap(); feed('Preso na parede! F solta'); return; } } } feed('Não cabe nessa parede');
}
function solta(aviso) { if (!me.face) return; const f = me.face; me.face = null; me.x += f.nx * .35; me.z += f.nz * .35; me.vy = 0; unstick(me, body(actors.get(myId)?.prop), world.solids); if (aviso) feed('Soltou da parede'); }
function naParede(dt, f, s, prop) { // A/D anda de lado, W/S sobe e desce
  const F = me.face, dir = F.ax === 'x' ? -Math.cos(yaw) : Math.sin(yaw), v = 1.5, u = me.u + s * Math.sign(dir || 1) * v * dt, y = me.y + f * v * dt; if (s && cabeFace(F, u, me.y, prop)) me.u = u; if (f && cabeFace(F, me.u, y, prop)) me.y = y; const q = naFace(F, me.u, shape(prop).d / 2 + .006); me.x = q.x; me.z = q.z; me.r = giroFace(F); return !!(f || s);
}
function control(dt) {
  if (!active() || !$('pause').hidden) return false;
  const k = c => keys.has(c) ? 1 : 0, f = (k('KeyW') || k('ArrowUp')) - (k('KeyS') || k('ArrowDown')), s = (k('KeyD') || k('ArrowRight')) - (k('KeyA') || k('ArrowLeft'));
  const l = Math.hypot(f, s) || 1, v = (k('ShiftLeft') || k('ShiftRight')) ? RULES.run : RULES.walk, a = actors.get(myId), prop = a?.prop;
  const vx = (Math.sin(yaw) * f - Math.cos(yaw) * s) / l * v, vz = (Math.cos(yaw) * f + Math.sin(yaw) * s) / l * v;
  if (me.face) { if (k('Space')) solta(true); else return naParede(dt, f, s, prop); }
  if (k('Space') && me.ground) { me.vy = RULES.jump; me.ground = false; }
  move(me, vx, vz, dt, body(prop), world.solids);
  if (iSeek()) me.r = yaw; else if (prop) me.r += (k('KeyQ') - k('KeyR')) * dt * 2.2; else if (f || s) me.r = Math.atan2(vx, vz);
  return !!(f || s);
}
function placeCamera(p, prop, dist, side) {
  const h = p.face ? shape(prop).h / 2 : prop ? Math.min(shape(prop).h * .7 + .3, 1.7) : 1.5; look.set(p.x, p.y + h, p.z); fwd.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const d = new THREE.Vector3(-fwd.x * dist - Math.cos(yaw) * side, -fwd.y * dist + .1, -fwd.z * dist + Math.sin(yaw) * side), len = d.length(); d.divideScalar(len);
  const inside = b => look.x > b.x0 - .05 && look.x < b.x1 + .05 && look.y > b.y0 && look.y < b.y1 + .05 && look.z > b.z0 - .05 && look.z < b.z1 + .05;
  let t = len + .2; for (const b of world.solids) if (!inside(b)) t = Math.min(t, rayBox(look, d, b)); t = Math.max(.05, t - .2);
  camera.position.copy(look).addScaledVector(d, t); camera.lookAt(camera.position.x + fwd.x, camera.position.y + fwd.y, camera.position.z + fwd.z); return t;
}
function aim() {
  target = null; if (!iHide() || game.phase === 'end') return; const d = camera.getWorldDirection(fwd), o = camera.position; let best = rayWorld(o, d, world.walls);
  for (const p of world.props) { const t = rayActor(o, d, { ...p, prop: p.type }); if (t < best) { best = t; target = p; } }
  if (target && (!TYPES[target.type].hide || Math.hypot(target.x - me.x, target.z - me.z) > 4.3)) target = null;
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000), raw = now - last; last = now;
  if (!light && game && document.hasFocus()) { frames++; slow += raw; if (frames >= 150) { if (slow / frames > 34) { light = true; quality(); feed('Gráficos leves ligados para o jogo ficar fluido'); } frames = slow = 0; } }
  if (!game) { // vitrine do menu: câmera girando sobre o mapa
    const id = room && room.cfg.map !== 'sorteio' ? room.cfg.map : 'escritorio'; if (lobbyMap !== id) { lobbyMap = id; loadWorld(id, 1, true); }
    const a = now * .00006 + .6, W = MAPS[id].w; camera.position.set(Math.sin(a) * W * .62, W * .52, Math.cos(a) * W * .62); camera.lookAt(0, 0, 0);
    camera.setViewOffset(innerWidth, innerHeight, innerWidth > 900 ? -200 : 0, 0, innerWidth, innerHeight); renderer.render(scene, camera); return;
  }
  if (camera.view?.enabled) camera.clearViewOffset();
  let steps = Math.max(1, Math.ceil(dt / .02)), mv = false; for (let i = 0; i < steps; i++) mv = control(dt / steps);
  const self = actors.get(myId);
  if (active() && now - sentAt > 66) { sentAt = now; const msg = [me.x, me.y, me.z].map(v => +v.toFixed(3)), key = msg + '|' + me.r.toFixed(2) + mv; if (key !== sent) { sent = key; send({ t: 'm', p: msg, r: +me.r.toFixed(3), mv: mv ? 1 : 0 }); } }
  const canTag = !iSeek();
  for (const a of actors.values()) {
    const mineNow = a.id === myId && playing() && !game.dead; a.now = mineNow ? { x: me.x, y: me.y, z: me.z, r: me.r, mv } : interp(a, now - 130); if (!a.now || !a.mesh) continue;
    a.mesh.position.set(a.now.x, a.now.y, a.now.z); a.mesh.rotation.set(0, a.now.r, 0);
    if (!a.prop) animate(a.mesh, now / 1000, a.now.mv, a.id === myId ? pitch : 0);
    a.tag.visible = canTag && a.id !== myId; a.tag.position.set(a.now.x, a.now.y + shape(a.prop).h + .35, a.now.z);
  }
  if (iSeek() || iHide()) { const t = placeCamera(me, self?.prop, iSeek() ? 2.1 : self?.prop ? 2.2 + shape(self.prop).h * .8 : 2.8, iSeek() ? .55 : self?.prop ? 0 : .6); if (self?.mesh) self.mesh.visible = t > .55; }
  else { const all = [...actors.values()].filter(a => a.now), a = all[watch % (all.length || 1)]; placeCamera(a?.now || { x: 0, y: 0, z: 0 }, a?.prop, 3.2, 0); }
  aim(); outline.visible = !!target; $('prompt').hidden = !target;
  if (target) { const s = TYPES[target.type]; outline.position.set(target.x, target.y + s.h / 2, target.z); outline.rotation.y = target.r; outline.scale.set(s.w + .05, s.h + .05, s.d + .05); const txt = `E: virar ${s.nome.toLowerCase()} (${s.hearts} ${s.hearts > 1 ? 'vidas' : 'vida'})`; if ($('prompt').textContent !== txt) $('prompt').textContent = txt; }
  for (let i = bits.length; i--;) { const b = bits[i]; if (b.from) { b.t += dt / b.dur; b.o.position.lerpVectors(b.from, b.to, Math.min(1, b.t)); if (b.t >= 1) { scene.remove(b.o); bits.splice(i, 1); splat(b.to, b.c, b.hit); } } else { b.life -= dt * 1.3; b.v.y -= 11 * dt; b.o.position.addScaledVector(b.v, dt); if (b.o.position.y < .03) { b.o.position.y = .03; b.v.multiplyScalar(.4); } b.o.scale.setScalar(Math.max(.01, b.life)); if (b.life <= 0) { scene.remove(b.o); bits.splice(i, 1); } } }
  if (pingAt) { const on = now < pingUntil; $('ping').style.opacity = on ? 1 : 0; if (on) { const a = Math.atan2(pingAt.x - me.x, pingAt.z - me.z) - yaw; $('ping').style.transform = `rotate(${-a}rad)`; } }
  if (ac) { const L = ac.listener, p = camera.position, d = camera.getWorldDirection(fwd); if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = d.x; L.forwardY.value = d.y; L.forwardZ.value = d.z; } }
  const left = Math.max(0, Math.ceil((game.end - now) / 1000)); if (left !== game.tick) { game.tick = left; $('clock').textContent = `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`; $('clock').classList.toggle('hot', left <= 10); $('blindNo').textContent = left; if (left <= 5 && left > 0 && game.phase !== 'end') sfx.tick(); }
  renderer.render(scene, camera);
}

$('name').value = store.get('nome', '');
const inv = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
if (inv.length === 4) { $('inviteCode').textContent = inv; $('invite').hidden = false; $('create').classList.remove('go'); }
if (inv && session.get('sala') === inv && session.get('token')) { code = inv; connect({ room: inv, token: session.get('token'), name: $('name').value }); } // recarregou a página
quality(); requestAnimationFrame(frame);
if (location.hash === '#teste') window.__jogo = { me, send, gruda, solta, olha: (y, p) => { yaw = y; pitch = p; }, mundo: () => world, game: () => game, id: () => myId, atores: actors, alvo: () => target };
