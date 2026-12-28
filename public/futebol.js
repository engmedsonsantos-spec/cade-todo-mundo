import * as T from 'three';
import { F, KICKS, FOULS, wallOf, flight, ballAt, handsAt, resolve, wallHit } from './shared/falta.js';
import { stadium, makeBall, footballer, pose, RED, BLUE } from './estadio.js';

const $ = i => document.getElementById(i), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TEAM = [RED, BLUE];
const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const session = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} } };
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
await Promise.race([document.fonts.load('30px Titan'), new Promise(r => setTimeout(r, 2000))]); // letras das placas

/* ---------- cena ---------- */
const canvas = $('view'), renderer = new T.WebGLRenderer({ canvas, antialias: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 160), arena = stadium(scene), ball = makeBall(); scene.add(ball);
let light = store.get('leve', '0') === '1';
function quality() { renderer.setPixelRatio(light ? Math.min(1, devicePixelRatio) : Math.min(1.5, devicePixelRatio)); arena.sun.castShadow = !light; $('light').checked = light; resize(); }
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } addEventListener('resize', resize);
const flat = (geo, c, o = 1) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthTest: false })); m.rotation.y = Math.PI / 2; m.renderOrder = 6; m.visible = false; scene.add(m); return m; };
const hint = flat(new T.RingGeometry(.26, .34, 32), '#ffcf33'), diveMark = flat(new T.RingGeometry(.16, .22, 24), '#ffffff', .85);
// só o começo da curva aparece, sumindo aos poucos: quem bate não vê onde a bola vai chegar
const path = Array.from({ length: 8 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(.045, 8, 6), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .6 * (1 - i / 8) })); m.visible = false; scene.add(m); return m; });
const trail = Array.from({ length: 7 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(.17 - i * .018, 10, 8), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .36 - i * .045 })); m.visible = false; scene.add(m); return m; });
const bits = [], bitGeo = new T.BoxGeometry(.09, .09, .02);
function confetti() { for (let i = 0; i < 90; i++) { const o = new T.Mesh(bitGeo, new T.MeshBasicMaterial({ color: ['#ffcf33', RED, BLUE, '#fff', '#35c46a'][i % 5] })); o.position.set(-.4, 1 + Math.random(), (Math.random() - .5) * 6); scene.add(o); bits.push({ o, v: new T.Vector3(-Math.random() * 4, 3 + Math.random() * 5, (Math.random() - .5) * 5), life: 2.4 }); } }

/* ---------- som ---------- */
let ac = null, out = null, volume = +store.get('volume', 60);
function audio() { if (!ac) try { ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination); out.gain.value = (volume / 100) ** 2; } catch { return; } if (ac.state === 'suspended') ac.resume(); }
function tone(a, b, d, type = 'sine', v = .3, w = 0) { if (!ac) return; const t = ac.currentTime + w, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
function crowdSound(v, d) { if (!ac) return; const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = b; f.type = 'bandpass'; f.frequency.value = 850; f.Q.value = .6; g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + .2); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(g).connect(out); s.start(); }
const sfx = { kick: () => { tone(180, 50, .14, 'triangle', .7); tone(900, 200, .04, 'square', .12); }, whistle: () => { tone(2100, 2250, .16, 'square', .09); tone(2150, 2050, .34, 'square', .09, .2); }, gol: () => { crowdSound(.8, 2.6); [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .22, 'triangle', .25, i * .12)); }, nao: () => { crowdSound(.35, 1.1); tone(330, 180, .4, 'triangle', .2); }, trave: () => { tone(1250, 1180, .5, 'triangle', .5); crowdSound(.5, 1.2); }, save: () => { tone(240, 90, .12, 'square', .25); crowdSound(.5, 1.5); } };

/* ---------- conexão ---------- */
let ws, room = null, myId = null, code = null, wanted = false, retry = 0, g = null;
const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); }, pl = id => room?.players.find(p => p.id === id);
function connect(j) {
  wanted = true; ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/futebol'); const sock = ws;
  ws.onopen = () => send({ t: 'join', ...j }); ws.onmessage = e => { if (sock === ws) on(JSON.parse(e.data)); };
  ws.onclose = () => { if (sock !== ws || !wanted) return; if (!code || retry > 9) return toMenu(code ? 'A conexão caiu e não voltou. Entre de novo.' : 'Não consegui falar com o servidor. Tente de novo.'); retry++; $('offline').hidden = false; setTimeout(() => wanted && connect({ room: code, token: session.get('fToken'), name: $('name').value }), 1500); };
}
function show(w) { $('menu').hidden = w !== 'menu'; $('lobby').hidden = w !== 'lobby'; $('hud').hidden = $('opt').hidden = w !== 'game'; if (w !== 'game') { $('pause').hidden = $('result').hidden = true; g = null; canvas.style.cursor = ''; clearMen(); hideMarks(); } }
function toMenu(err = '') { wanted = false; ws?.close(); room = null; code = null; retry = 0; session.set('fSala', null); session.set('fToken', null); history.replaceState(null, '', '/futebol'); $('offline').hidden = true; $('invite').hidden = true; $('create').classList.add('go'); $('error').textContent = err; show('menu'); }
function on(m) {
  if (m.t === 'err') toMenu(m.m);
  else if (m.t === 'you') { myId = m.id; code = m.code; retry = 0; session.set('fSala', code); session.set('fToken', m.token); $('offline').hidden = true; history.replaceState(null, '', '/futebol?sala=' + code); if (!g) show('lobby'); }
  else if (m.t === 'room') { room = m; drawLobby(); if (g) drawScore(); }
  else if (m.t === 'turn') startTurn(m);
  else if (m.t === 'keep' && g) g.kz = m.z;
  else if (m.t === 'kick' && g) { g.k = m.k; g.hit = performance.now() / 1000 + F.runup + (g.me === 'keeper' ? 0 : F.lag); g.kicked = false; g.charge = null; hideMarks(); }
  else if (m.t === 'dive' && g) { g.dive = m.d; g.z0 = m.z0; }
  else if (m.t === 'res' && g) { g.res = m; g.dive = m.d; g.z0 = m.z0; }
  else if (m.t === 'over') over(m);
  else if (m.t === 'lobby') { show('lobby'); $('wait').textContent = m.m || ''; if (m.m) $('wait').dataset.m = m.m; }
}

/* ---------- sala ---------- */
function drawLobby() {
  const host = room.host === myId, two = room.players.length > 1; $('roomCode').textContent = room.code; const by = s => room.players.find(p => p.side === s);
  const slot = s => { const p = by(s), l = el('li', p ? null : 'Vaga livre', p ? '' : 'empty'); if (p) { const d = el('span', null, 'dot'); d.style.background = TEAM[s]; l.append(d, el('span', p.name), el('small', [p.id === myId && 'você', !p.on && 'reconectando'].filter(Boolean).join(', '))); } return l; };
  $('slots').replaceChildren(slot(0), el('li', 'contra', 'vs'), slot(1)); $('cfg').disabled = !host; $('cfgDiff').value = room.cfg.diff; $('cfgDiff').disabled = two;
  $('start').hidden = !host; $('start').textContent = two ? 'Começar duelo' : 'Jogar contra o robô'; const extra = $('wait').dataset.m; delete $('wait').dataset.m;
  $('wait').textContent = extra || (!host ? 'Aguardando o dono da sala começar.' : two ? '' : 'Mande o link para desafiar alguém, ou treine com o robô.');
}
$('cfgDiff').onchange = () => send({ t: 'cfg', diff: $('cfgDiff').value });
$('start').onclick = $('again').onclick = () => { audio(); send({ t: 'start' }); }; $('toLobby').onclick = () => { send({ t: 'lobby' }); };
$('copy').onclick = async () => { const u = `${location.origin}/futebol?sala=${code}`; try { await navigator.clipboard.writeText(u); $('copy').textContent = 'Link copiado!'; } catch { $('link').hidden = false; $('link').value = u; $('link').select(); $('copy').textContent = 'Copie o link abaixo'; } setTimeout(() => $('copy').textContent = 'Copiar link do desafio', 2500); };
const enter = c => { const name = $('name').value.trim(); if (!name) { $('error').textContent = 'Escreva seu nome primeiro.'; $('name').focus(); return; } store.set('nome', name); $('error').textContent = 'Conectando…'; audio(); connect({ name, room: c }); };
$('create').onclick = () => enter(); $('joinInvite').onclick = () => enter($('inviteCode').textContent); $('joinForm').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); c.length === 4 ? enter(c) : $('error').textContent = 'O código tem 4 letras.'; };
$('leave').onclick = $('leave2').onclick = () => toMenu(); $('opt').onclick = () => $('pause').hidden = !$('pause').hidden; $('resume').onclick = () => $('pause').hidden = true;
$('vol').value = volume; $('vol').oninput = e => { volume = +e.target.value; store.set('volume', volume); audio(); if (out) out.gain.value = (volume / 100) ** 2; }; $('light').onchange = e => { light = e.target.checked; store.set('leve', light ? '1' : '0'); quality(); };

/* ---------- cobrança ---------- */
let men = [], shooter = null, keeper = null; const cursor = new T.Vector2(0, 0), keys = new Set();
function clearMen() { for (const m of [...men, shooter, keeper]) if (m) scene.remove(m); men = []; shooter = keeper = null; for (const b of bits) scene.remove(b.o); bits.length = 0; }
function hideMarks() { for (const m of [hint, diveMark, ...path, ...trail]) m.visible = false; }
const LOOKS = [{ hair: '#4a2c1a', skin: '#e8b088' }, { hair: '#1d2433', skin: '#c98d62' }], WALL = [['#1d2433', '#8a5a3c', '4'], ['#8e5429', '#f0c6a0', '5'], ['#1d2433', '#c98d62', '6'], ['#4a2c1a', '#e8b088', '8']];
function startTurn(m) {
  clearMen(); hideMarks(); $('result').hidden = true; show2game(); const s = pl(m.shooter), k = pl(m.keeper);
  g = { ...m, me: m.shooter === myId ? 'shooter' : 'keeper', end: performance.now() / 1000 + m.left / 1000, kz: 0, z0: 0, dive: null, k: null, eff: 0, pow: 0, charge: null, res: null, done: false, sent: 0 };
  shooter = footballer(TEAM[s.side], { num: '10', ...LOOKS[s.side] }); keeper = footballer(TEAM[k.side], { num: '1', glove: true, ...LOOKS[k.side] }); scene.add(shooter, keeper);
  const w = wallOf(m.spot); for (let i = 0; i < m.spot.men; i++) { const o = (i - (m.spot.men - 1) / 2) * F.manW, p = footballer(TEAM[k.side], { hair: WALL[i][0], skin: WALL[i][1], num: WALL[i][2] }); p.position.set(w.x - w.uz * o, 0, w.z + w.ux * o); p.rotation.y = Math.atan2(-w.ux, -w.uz); pose(p, { al: -.55, ar: -.55, az: -.35 }); if (m.shooter !== myId) p.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .32; o.castShadow = false; } }); scene.add(p); men.push(p); }
  canvas.style.cursor = g.me === 'shooter' ? 'none' : 'crosshair'; arena.behind.visible = g.me === 'shooter'; $('big').className = ''; const f = g.me === 'shooter';
  $('role').textContent = f ? g.label = m.spot.pen ? 'Seu pênalti' : `Sua falta, ${m.spot.name}` : m.spot.pen ? `Pênalti para ${s.name}! Escolha um canto` : `Você é o goleiro. Falta para ${s.name}`; $('panel').hidden = !f;
  $('fkeys').replaceChildren(...(f ? [['Mouse', 'mirar'], ['A / D', 'dar efeito'], ['Clique', 'segurar e chutar']] : [['A / D', 'andar'], ['Espaço', 'pular (com A ou D, para o lado)'], ['W / S', 'pulo alto ou baixo'], ['Clique', 'pular no ponto']]).map(([a, b]) => { const d = el('div', ' ' + b); d.prepend(el('kbd', a)); return d; }));
  document.activeElement?.blur?.(); drawScore(); sfx.whistle();
}
function show2game() { $('menu').hidden = $('lobby').hidden = true; $('hud').hidden = $('opt').hidden = false; }
function drawScore() {
  for (const s of [0, 1]) { const p = room.players.find(q => q.side === s); if (!p) continue; document.querySelector('.n' + s).textContent = p.name; document.querySelector('.g' + s).textContent = p.hist.filter(Boolean).length; }
  const n = KICKS, r = (g.n / 2 | 0) + 1; $('shotNo').textContent = g.extra ? 'Alternados' : g.spot.pen ? 'Pênalti' : `Falta ${r} de ${FOULS}`;
  $('dots').replaceChildren(...[0, 1].map(s => { const p = room.players.find(q => q.side === s), l = el('li'); l.append(el('span', p?.name)); const h = p?.hist || [], from = Math.max(0, Math.max(h.length, n) - Math.max(5, n)); for (let i = from; i < Math.max(n, h.length); i++) l.append(el('i', null, h[i] == null ? '' : h[i] ? 'y' : 'x')); return l; }));
}
function over(m) {
  const w = pl(m.winner); if (!w || !g) return; const win = m.winner === myId, host = room.host === myId; $('result').hidden = false; $('resTitle').textContent = win ? 'Você venceu!' : `${w.name} venceu`;
  $('resText').textContent = win ? 'Pode pedir música.' : 'Na próxima vai na gaveta.'; $('resRows').replaceChildren(...[...room.players].sort((a, b) => (b.id === m.winner) - (a.id === m.winner)).map(p => { const l = el('li'), d = el('i', null, 'dot'); d.style.background = TEAM[p.side]; l.append(d, el('span', p.name), el('b', p.hist.filter(Boolean).length)); return l; }));
  $('again').hidden = $('toLobby').hidden = !host; $('resWait').textContent = host ? '' : 'Aguardando o dono da sala pedir revanche.'; if (win) { sfx.gol(); confetti(); }
}

/* ---------- controles ---------- */
const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(1, 0, 0), 0), hitP = new T.Vector3();
function pointed() { ray.setFromCamera(cursor, camera); return ray.ray.intersectPlane(plane, hitP) ? { z: hitP.z, y: hitP.y } : { z: 0, y: 1.2 }; }
canvas.addEventListener('pointermove', e => cursor.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2));
canvas.addEventListener('pointerdown', e => {
  audio(); cursor.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (!g || e.button) return; const now = performance.now() / 1000;
  if (g.me === 'shooter' && !g.k && !g.sentShot) { g.charge = now; try { canvas.setPointerCapture(e.pointerId); } catch {} }
  else if (g.me === 'keeper') { const p = pointed(); jump(p.z, p.y); }
});
function jump(z, y) { // goleiro pula: vale desde a corrida do batedor até a bola chegar
  if (g?.me !== 'keeper' || !g.k || g.dive || g.done || !$('pause').hidden) return;
  const at = performance.now() / 1000 - g.hit; g.z0 = g.kz; send({ t: 'keep', z: g.kz }); g.dive = { t: at, z: clamp(z, -3.4, 3.4), y: clamp(y, .2, 2.6) };
  send({ t: 'dive', at, z: g.dive.z, y: g.dive.y }); diveMark.position.set(-.05, g.dive.y, g.dive.z); diveMark.visible = true;
}
function spaceJump() { // espaço: A ou D escolhe o lado, W ou S a altura; sem lado, pula reto para cima
  const s = side(), up = keys.has('KeyW') || keys.has('ArrowUp'), low = keys.has('KeyS') || keys.has('ArrowDown');
  jump(g.kz - s * 2.7, up ? 2.2 : low ? .4 : s ? 1.35 : 2.35);
}
addEventListener('pointerup', () => { if (g?.me === 'shooter' && g.charge != null && !g.k) { g.sentShot = true; const a = g.aim; send({ t: 'shot', z: a.z, y: a.y, pow: g.pow, eff: g.eff }); g.charge = null; } });
addEventListener('keydown', e => { if (e.code === 'Escape' && g) $('pause').hidden = !$('pause').hidden; if (/INPUT|SELECT/.test(e.target.tagName)) return; keys.add(e.code); if (g && e.code === 'Space') { e.preventDefault(); if (!e.repeat) { audio(); spaceJump(); } } }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const side = () => (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);

/* ---------- laço ---------- */
const TXT = { gol: 'GOOOL!', defesa: 'DEFENDEU!', barreira: 'NA BARREIRA!', trave: 'NA TRAVE!', fora: 'PRA FORA!' }, camP = new T.Vector3(), camL = new T.Vector3(); let last = 0, slow = 0, frames = 0;
function shootCam(s) { // atrás da bola, olhando para o gol
  const d = Math.hypot(s.x, s.z), ux = -s.x / d, uz = -s.z / d; camP.set(s.x - ux * 10.5 - uz * .7, 3.5, s.z - uz * 10.5 + ux * .7); camL.set(0, -.5, 0); return clamp(28 * Math.max(1, 1.5 / camera.aspect), 20, 60);
}
function outcome() { return g.res || resolve(g.spot, g.k, g.z0, g.dive); }
function frame(ms) {
  requestAnimationFrame(frame); const now = ms / 1000, dt = Math.min(.05, now - last); const raw = now - last; last = now;
  if (!light && g && document.hasFocus()) { frames++; slow += raw; if (frames > 150) { if (slow / frames > .034) { light = true; quality(); } frames = slow = 0; } }
  let fov = 40; const joy = g?.done && g.out?.r === 'gol'; if (!light || !g) arena.crowd(now, joy);
  if (!g) { const a = now * .08; arena.behind.visible = arena.sides[0].visible = true; arena.sides[1].visible = false; ball.position.set(-9, .22, 0); camera.position.set(-15 + Math.sin(a) * 5, 5.5, 13); camera.lookAt(-3, 0, 0); camera.setViewOffset(innerWidth, innerHeight, innerWidth > 900 ? -200 : 0, 0, innerWidth, innerHeight); camera.fov = 42; camera.updateProjectionMatrix(); return renderer.render(scene, camera); }
  if (camera.view?.enabled) camera.clearViewOffset();
  const s = g.spot, t = g.k ? now - g.hit : -9, me = g.me === 'shooter', dir = Math.atan2(-s.x, -s.z);
  /* batedor */
  if (me && !g.k && $('pause').hidden) {
    g.eff = clamp(g.eff + side() * dt * 1.5, -1, 1); const p = pointed(), c = g.charge == null ? 0 : now - g.charge, u = c / 1.15 % 2; g.pow = g.charge == null ? 0 : u < 1 ? u : 2 - u;
    const w = Math.min(.24, c * .16); g.aim = { z: clamp(p.z + Math.sin(now * 3.1) * w, -4.4, 4.4), y: clamp(p.y + Math.cos(now * 4.3) * w * .8, .16, 3.6) };
    const k = { ...g.aim, pow: g.charge == null ? .5 : g.pow, eff: g.eff }, W = flight(s, k); path.forEach((m, i) => { const q = ballAt(s, k, W * (.05 + i * .04)); m.visible = !g.sentShot; m.position.set(q.x, q.y + .07, q.z); });
    $('pow').style.width = g.pow * 100 + '%'; const e = $('eff').style; e.left = g.eff < 0 ? 50 + g.eff * 50 + '%' : '50%'; e.width = Math.abs(g.eff) * 50 + '%';
  }
  const back = 2.6, ru = clamp(t / F.runup + 1, 0, 1), R = Math.min(1, ru), ang = dir + .42, bx = s.x - Math.sin(ang) * (back * (1 - R) + .42), bz = s.z - Math.cos(ang) * (back * (1 - R) + .42);
  shooter.position.set(bx, 0, bz); shooter.rotation.y = R < .8 && g.k ? ang : dir + (g.k ? 0 : .25);
  if (!g.k) pose(shooter, { al: Math.sin(now * 2) * .05, ar: -Math.sin(now * 2) * .05, az: .3, spread: .08 }); else if (t < -.1) { const q = Math.sin(t * 17); pose(shooter, { ll: q * .9, lr: -q * .9, al: -q, ar: q, lean: .15 }); } else { const q = clamp((t + .1) / .22, 0, 1), e = clamp((t - .35) / .5, 0, 1); pose(shooter, { lr: (.9 - q * 2.1) * (1 - e), ll: .25 * (1 - e), al: -1 * (1 - e), ar: .9 * (1 - e), az: .4, lean: (.1 - q * .22) * (1 - e) }); }
  if (joy && g.out) { pose(shooter, { al: -2.8, ar: -2.8, az: .35 }); shooter.position.y = Math.abs(Math.sin(now * 7)) * .35; }
  /* goleiro */
  g.mv = 0;
  if (!me && !g.dive && !g.done && $('pause').hidden) { g.mv = side(); g.kz = clamp(g.kz - side() * dt * F.keeperRun, -F.keeperMax, F.keeperMax); if (now - g.sent > .08 && g.kz !== g.last) { g.sent = now; g.last = g.kz; send({ t: 'keep', z: g.kz }); } }
  if (!g.dive) { const far = g.kz - g.z0; if (me && Math.abs(far) > .02) { g.mv = 1; g.z0 += far * Math.min(1, dt * 14); } else g.z0 = g.kz; } const h = handsAt(g.z0, g.dive, t);
  if (g.dive && t > g.dive.t) { const a = clamp(Math.atan2(h.z - g.z0, Math.max(.35, h.y - .35)) * Math.min(1, h.u * 1.6 + .2), -1.45, 1.45), len = 2.0, after = clamp((t - flight(s, g.k) - .25) / .4, 0, 1), y = Math.max(.12, h.y - Math.cos(a) * len) * (1 - after) + .12 * after; keeper.position.set(-.18, Math.abs(a) < .25 ? Math.max(0, h.y - len) * (1 - after) : y, h.z - Math.sin(a) * len); keeper.rotation.set(0, -Math.PI / 2, 0); keeper.rotateZ(-a); pose(keeper, { al: 3.0, ar: 3.0, az: .1, ll: .2, lr: -.3, spread: .1 }); }
  else { keeper.position.set(-.18, Math.abs(Math.sin(now * 4)) * .04, g.z0); keeper.rotation.set(0, -Math.PI / 2, 0); pose(keeper, { al: -.5, ar: -.5, az: .75, spread: g.mv ? .16 + Math.sin(now * 16) * .22 : .2, lean: .14 }); }
  men.forEach((m, i) => { m.position.y = t > .02 && t < .55 ? Math.sin((t - .02) / .53 * Math.PI) * .2 : 0; });
  /* bola */
  const fly = g.k ? flight(s, g.k) : 1; for (const m of trail) m.visible = false;
  if (!g.k || t < 0) ball.position.set(s.x, .22, s.z);
  else {
    if (!g.kicked) { g.kicked = true; sfx.kick(); }
    const stop = wallHit(s, g.k)?.t ?? fly;
    if (t < stop) { const p = ballAt(s, g.k, t); ball.position.set(p.x, p.y + .07, p.z); ball.rotation.z -= dt * 16; ball.rotation.y += g.k.eff * dt * 14; trail.forEach((m, i) => { const q = t - (i + 1) * .022; if (q > 0) { const b = ballAt(s, g.k, q); m.visible = true; m.position.set(b.x, b.y + .07, b.z); } }); if (!me && t > fly * .3) { hint.visible = true; hint.position.set(-.05, g.k.y, g.k.z); hint.scale.setScalar(1 + (1 - t / fly) * 2.2); } }
    else {
      if (!g.done) { g.done = true; if (!me && !g.dive) send({ t: 'keep', z: g.kz }); hint.visible = false; g.out = outcome(); const o = g.out.r, p = ballAt(s, g.k, stop), q = ballAt(s, g.k, stop - .02), v = new T.Vector3((p.x - q.x) / .02, (p.y - q.y) / .02, (p.z - q.z) / .02); g.bp = new T.Vector3(p.x, p.y + .07, p.z); if (o === 'gol') v.multiplyScalar(.25); else if (o === 'defesa') v.set(-v.x * .22, 2.5, (p.z - g.z0) * 2.6); else if (o === 'trave') v.set(-v.x * .4, 1.5, Math.sign(p.z) * 2); else if (o === 'barreira') v.set(-v.x * .25, 3, v.z * -.2 + 1); g.bv = v;
        const good = (o === 'gol') === me; $('big').textContent = o === 'gol' && g.out.gaveta ? 'NA GAVETA!' : TXT[o]; $('big').className = 'on' + (o === 'gol' ? ' gol' : ''); $('role').textContent = me ? good ? 'Gol seu!' : 'Não entrou' : good ? 'Boa, goleiro!' : 'Tomou gol'; o === 'gol' ? (sfx.gol(), confetti()) : o === 'trave' ? sfx.trave() : o === 'defesa' ? sfx.save() : sfx.nao(); }
      g.bv.y -= 9.8 * dt; g.bp.addScaledVector(g.bv, dt); if (g.bp.y < .22) { g.bp.y = .22; g.bv.y *= -.5; g.bv.x *= .8; g.bv.z *= .8; }
      if (g.out.r === 'gol') { g.bp.x = Math.min(g.bp.x, 1.3 * (1 - g.bp.y / 2.9)); g.bp.z = clamp(g.bp.z, -2.75, 2.75); } else if (g.out.r === 'fora') g.bp.x = Math.min(g.bp.x, 2.3); ball.position.copy(g.bp); ball.rotation.z -= g.bv.x * dt * 3;
    }
  }
  for (let i = bits.length; i--;) { const b = bits[i]; b.life -= dt; b.v.y -= 6 * dt; b.v.multiplyScalar(1 - dt * .8); b.o.position.addScaledVector(b.v, dt); b.o.rotation.x += dt * 7; b.o.rotation.y += dt * 5; if (b.o.position.y < .03) b.o.position.y = .03; if (b.life <= 0) { scene.remove(b.o); bits.splice(i, 1); } }
  /* câmera */
  if (me) { fov = shootCam(s); const f = clamp(t / fly, 0, 1.25) * .34; if (t > 0) { camP.lerp(new T.Vector3(-3, 2.6, s.z * .2), f); camL.lerp(ball.position, Math.min(.35, f)); } }
  else { camP.set(5.6, 2.75, s.pen ? 1.1 : 0); camL.set(-6, .75, s.z * .09); fov = clamp(50 * Math.max(1, 1.6 / camera.aspect), 40, 80); }
  arena.sides.forEach((o, i) => { o.visible = (i ? 1 : -1) * camP.z < 13; }); // não deixa a arquibancada tapar a câmera
  camera.position.copy(camP); camera.lookAt(camL); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (!g.k && me) { const l = Math.ceil(g.end - now); if (l <= 10 && !g.sentShot) $('role').textContent = `${g.label}. Chute em ${Math.max(0, l)} s`; }
  renderer.render(scene, camera);
}
$('name').value = store.get('nome', ''); const inv = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
if (inv.length === 4) { $('inviteCode').textContent = inv; $('invite').hidden = false; $('create').classList.remove('go'); }
if (inv && session.get('fSala') === inv && session.get('fToken')) { code = inv; connect({ room: inv, token: session.get('fToken'), name: $('name').value }); }
quality(); requestAnimationFrame(frame);
