// Base das telas dos jogos novos: menu, sala, conexão, som, câmera e placar. Cada jogo só define o que é dele.
export const $ = i => document.getElementById(i);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
export const angDif = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
export const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const session = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} } };

/* ---------- som ---------- */
let ac = null, out = null, volume = +store.get('volume', 60);
function audio() { if (!ac) try { ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination); out.gain.value = (volume / 100) ** 2; } catch { return; } if (ac.state === 'suspended') ac.resume(); }
export function tom(a, b, d, type = 'sine', v = .3, w = 0) { if (!ac) return; const t = ac.currentTime + w, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
export function ruido(v, d, f = 900) { if (!ac) return; const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .7; g.gain.value = v; s.connect(q).connect(g).connect(out); s.start(); }
export function motor() { // som contínuo de motor
  if (!ac) return null; const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o.connect(f).connect(g).connect(out); o.start();
  return { set(v, on = 1) { o.frequency.setTargetAtTime(45 + v * 95, ac.currentTime, .06); g.gain.setTargetAtTime(on * (.03 + v * .035), ac.currentTime, .1); }, stop() { g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => o.stop(), 300); } };
}
export const sfx = { ok: () => { tom(500, 900, .1, 'triangle', .35); tom(900, 1300, .12, 'triangle', .3, .08); }, ruim: () => tom(300, 90, .3, 'sawtooth', .2), bip: () => tom(880, 860, .06, 'square', .08), vai: () => [392, 392, 587].forEach((f, i) => tom(f, f, .18, 'square', .12, i * .16)), vitoria: () => [523, 659, 784, 1046].forEach((f, i) => tom(f, f, .25, 'triangle', .3, i * .13)) };

/* ---------- jogo ---------- */
// J = { id, titulo, lead, opcoes: { chave: [rótulo, [[valor, texto]…]] }, como: [textos], teclas, hud, trava (mouse preso), quadro(dt, agora), aoRodada(m), msg(m), aoFim(m), limpar(), vitrine(agora, dt), clique, solta, tecla }
export function jogo(J) {
  document.title = J.titulo + ' | Idle games';
  const app = $('app'), canvas = $('view'), S = { J, canvas, room: null, id: null, r: null, keys: new Set(), yaw: 0, pitch: -.15, locked: false, arrasta: false, ping: 120, light: store.get('leve', '0') === '1' };
  app.innerHTML = `
  <section id="menu" class="side"><h1></h1><p class="lead"></p><label for="name">Seu nome</label><input id="name" maxlength="14" autocomplete="off" placeholder="Como te chamam?">
    <div id="invite" hidden><p>Você foi convidado para a sala <b id="inviteCode"></b></p><button id="joinInvite" class="go">Entrar na sala</button></div>
    <button id="create" class="go">Criar sala</button><form id="joinForm"><input id="code" maxlength="4" autocomplete="off" aria-label="Código da sala" placeholder="CÓDIGO"><button>Entrar com código</button></form>
    <p id="error" role="alert"></p><a class="back" href="/">Escolher outro jogo</a></section>
  <section id="lobby" class="side" hidden><p class="small">Código da sala</p><h2 id="roomCode"></h2><button id="copy">Copiar link do convite</button><input id="link" readonly hidden aria-label="Link do convite"><ul id="slots"></ul>
    <button id="troca" hidden>Trocar de time</button><fieldset id="cfg"></fieldset><button id="start" class="go">Começar partida</button><p id="wait" class="small"></p><details><summary>Como se joga</summary><div id="como"></div></details><button id="leave">Sair da sala</button></section>
  <div id="hud" hidden><div id="gameHud"></div><ul id="feed" aria-live="polite"></ul><div id="big"></div><ul id="keys"></ul></div><div id="hurt"></div><button id="opt" hidden>Opções</button>
  <section id="pause" class="card" hidden><h2 id="pauseTitle">Tudo pronto?</h2><p id="pauseText"></p><button id="resume" class="go">Clique para jogar</button><label for="vol">Volume</label><input id="vol" type="range" min="0" max="100"><label class="check"><input type="checkbox" id="light"> Gráficos leves (para PC mais fraco)</label><div class="row"><button id="quit" hidden>Encerrar partida</button><button id="leave2">Sair da sala</button></div></section>
  <section id="result" class="card" hidden><h2 id="resTitle"></h2><p id="resText"></p><ol id="resRows"></ol><p id="resNext" class="small"></p><button id="resOk" class="go" hidden>Voltar para a sala</button></section>
  <div id="offline" hidden>Conexão perdida. Tentando voltar…</div>`;
  document.querySelector('#menu h1').textContent = J.titulo; document.querySelector('.lead').textContent = J.lead; $('gameHud').innerHTML = J.hud || ''; $('como').append(...J.como.map(t => el('p', t)));
  const campos = {}; for (const k in J.opcoes || {}) { const [rot, ops] = J.opcoes[k], l = el('label', rot), s = el('select'); s.id = 'cfg_' + k; l.htmlFor = s.id; s.append(...ops.map(([v, t]) => { const o = el('option', t); o.value = v; return o; })); s.onchange = cfg; campos[k] = [s, ops]; $('cfg').append(l, s); }
  { const l = el('label', null, 'check'), c = el('input'); c.type = 'checkbox'; c.id = 'cfgBots'; c.onchange = cfg; l.append(c, ' ' + (J.textoBots || 'Completar com robôs')); $('cfg').append(l); }
  function cfg() { const c = { bots: $('cfgBots').checked }; for (const k in campos) { const [s, ops] = campos[k]; c[k] = ops[s.selectedIndex][0]; } S.send({ t: 'cfg', cfg: c }); }

  let ws, code = null, wanted = false, retry = 0; const TK = J.id + 'Token', SL = J.id + 'Sala';
  S.send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); }; S.eu = () => S.room?.players.find(p => p.id === S.id); S.pl = id => S.room?.players.find(p => p.id === id);
  S.feed = t => { const l = el('li', t); $('feed').append(l); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => l.remove(), 3800); };
  let bigT; S.big = (t, seg = 1.4, cor = '#fff') => { const b = $('big'); b.textContent = t; b.style.color = cor; b.classList.add('on'); clearTimeout(bigT); bigT = setTimeout(() => b.classList.remove('on'), seg * 1000); };
  S.machuca = () => { $('hurt').style.opacity = .9; setTimeout(() => $('hurt').style.opacity = 0, 130); };
  S.teclas = l => $('keys').replaceChildren(...l.map(([a, b]) => { const x = el('li', ' ' + b); x.prepend(el('kbd', a)); return x; }));
  S.txt = (i, t) => { const e = $(i); if (e && e.textContent !== String(t)) e.textContent = t; };
  function show(w) { $('menu').hidden = w !== 'menu'; $('lobby').hidden = w !== 'lobby'; $('hud').hidden = w !== 'game'; $('opt').hidden = w !== 'game' || J.trava; if (w !== 'game') { $('pause').hidden = true; $('result').hidden = w === 'menu' || !$('result').dataset.final; if (S.r) { S.r = null; J.limpar?.(); } document.exitPointerLock?.(); canvas.style.cursor = ''; } }
  function toMenu(err = '') { wanted = false; ws?.close(); S.room = null; code = null; retry = 0; session.set(SL, null); session.set(TK, null); history.replaceState(null, '', '/' + J.id); $('offline').hidden = $('invite').hidden = true; $('create').classList.add('go'); $('error').textContent = err; delete $('result').dataset.final; show('menu'); }
  function connect(j) {
    wanted = true; ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws/' + J.id); const sock = ws;
    ws.onopen = () => S.send({ t: 'join', ...j }); ws.onmessage = e => { if (sock === ws) on(JSON.parse(e.data)); };
    ws.onclose = () => { if (sock !== ws || !wanted) return; if (!code || retry > 12) return toMenu(code ? 'A conexão caiu e não voltou. Entre de novo.' : 'Não consegui falar com o servidor. Tente de novo.'); retry++; $('offline').hidden = false; setTimeout(() => wanted && connect({ room: code, token: session.get(TK), name: $('name').value }), 1500); };
  }
  setInterval(() => S.send({ t: 'ping', c: performance.now() }), 2000);
  function on(m) {
    if (m.t === 'err') { if (m.fatal) toMenu(m.m); else { S.feed(m.m); $('wait').textContent = m.m; } }
    else if (m.t === 'pong') S.ping = lerp(S.ping, performance.now() - m.c, .4);
    else if (m.t === 'you') { S.id = m.id; code = m.code; retry = 0; session.set(TK, m.token); session.set(SL, code); $('offline').hidden = true; history.replaceState(null, '', `/${J.id}?sala=${code}`); if (!S.r) show('lobby'); }
    else if (m.t === 'room') { S.room = m; sala(); J.aoSala?.(m); }
    else if (m.t === 'round') { $('result').hidden = true; delete $('result').dataset.final; J.limpar?.(); S.r = { ...m, end: performance.now() + m.left }; show2(); S.spec = !!S.eu()?.spec; $('big').classList.remove('on'); J.aoRodada(m); document.activeElement?.blur?.(); if (J.trava) { $('pauseTitle').textContent = S.spec ? 'Você entra na próxima' : 'Tudo pronto?'; $('pauseText').textContent = J.dica?.(m) || ''; $('pause').hidden = S.locked || S.arrasta; } }
    else if (m.t === 'phase' && S.r) { S.r.phase = m.phase; S.r.end = performance.now() + m.left; if (m.phase === 'play') sfx.vai(); J.aoFase?.(m); }
    else if (m.t === 'msg') S.feed(m.m);
    else if (m.t === 'end' && S.r) { S.r.phase = 'end'; S.r.end = performance.now() + m.left; J.aoFim?.(m); if (!J.semPlacar?.(m)) setTimeout(() => S.r?.phase === 'end' && placar(m), J.esperaPlacar || 900); }
    else if (m.t === 'lobby') { if (m.final) final(m.final); show('lobby'); sala(); }
    else if (S.r) J.msg?.(m);
  }
  function show2() { $('menu').hidden = $('lobby').hidden = true; $('hud').hidden = false; $('opt').hidden = !!J.trava; }
  const linha = (p, sub, gain, score) => { const l = el('li'), d = el('i', null, 'dot'), s = el('span', p.name); d.style.background = p.color; if (sub) s.append(el('small', sub)); l.append(d, s); if (gain != null) l.append(el('small', '+' + gain)); l.append(el('b', score)); return l; };
  function placar(m) { $('pause').hidden = true; $('result').hidden = false; $('resOk').hidden = true; $('resTitle').textContent = m.title; $('resText').textContent = m.text || ''; $('resRows').replaceChildren(...m.rows.sort((a, b) => b.score - a.score || b.gain - a.gain).map(r => linha(r, r.sub, r.gain, r.score))); $('resNext').textContent = m.last ? 'Placar final em instantes…' : 'Próxima rodada em instantes…'; }
  function final(rows) { const r = $('result'); r.dataset.final = '1'; r.hidden = false; $('resTitle').textContent = rows[0].vence || `${rows[0].name} venceu!`; $('resText').textContent = 'Placar final da partida'; $('resRows').replaceChildren(...rows.map(p => linha(p, null, null, p.score))); $('resNext').textContent = ''; $('resOk').hidden = false; sfx.vitoria(); }
  function sala() {
    const R = S.room; if (!R) return; const host = R.host === S.id, hs = R.players.filter(p => !p.bot), n = hs.length; $('roomCode').textContent = R.code;
    const sl = hs.map(p => { const l = el('li'), d = el('span', null, 'dot'); d.style.background = p.color; l.append(d, el('span', p.name), el('small', [J.times && 'time ' + J.times[p.time], p.id === R.host && 'dono da sala', p.id === S.id && 'você', !p.on && 'reconectando'].filter(Boolean).join(', '))); return l; }); for (let i = n; i < (J.vagas ? Math.min(J.vagas, Math.max(4, n + 1)) : 4); i++) sl.push(el('li', 'Vaga livre', 'empty')); $('slots').replaceChildren(...sl);
    $('cfg').disabled = !host; for (const k in campos) campos[k][0].selectedIndex = campos[k][1].findIndex(o => o[0] === R.cfg[k]); $('cfgBots').checked = R.cfg.bots;
    $('start').hidden = !host; $('start').disabled = n < 2 && !R.cfg.bots; $('wait').textContent = !host ? 'Aguardando o dono da sala começar.' : n < 2 && !R.cfg.bots ? 'Espere mais alguém entrar ou ligue os robôs.' : ''; $('quit').hidden = !host;
  }
  $('troca').hidden = !J.times; $('troca').onclick = () => S.send({ t: 'time' });
  $('start').onclick = () => { audio(); S.send({ t: 'start' }); if (J.trava) lock(); };
  $('copy').onclick = async () => { const u = `${location.origin}/${J.id}?sala=${code}`; try { await navigator.clipboard.writeText(u); $('copy').textContent = 'Link copiado!'; } catch { $('link').hidden = false; $('link').value = u; $('link').select(); $('copy').textContent = 'Copie o link abaixo'; } setTimeout(() => $('copy').textContent = 'Copiar link do convite', 2500); };
  const enter = c => { const name = $('name').value.trim(); if (!name) { $('error').textContent = 'Escreva seu nome primeiro.'; $('name').focus(); return; } store.set('nome', name); $('error').textContent = 'Conectando…'; audio(); connect({ name, room: c }); };
  $('create').onclick = () => enter(); $('joinInvite').onclick = () => enter($('inviteCode').textContent); $('joinForm').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); c.length === 4 ? enter(c) : $('error').textContent = 'O código tem 4 letras.'; };
  $('leave').onclick = $('leave2').onclick = () => toMenu(); $('quit').onclick = () => S.send({ t: 'quit' }); $('resOk').onclick = () => { $('result').hidden = true; delete $('result').dataset.final; };
  $('vol').value = volume; $('vol').oninput = e => { volume = +e.target.value; store.set('volume', volume); audio(); if (out) out.gain.value = (volume / 100) ** 2; };
  $('light').checked = S.light; S.leve = v => { S.light = v; $('light').checked = v; store.set('leve', v ? '1' : '0'); S.aoLeve?.(); }; $('light').onchange = e => S.leve(e.target.checked);

  /* controles */
  async function lock() { audio(); if (!J.trava) { $('pause').hidden = true; return; } try { await canvas.requestPointerLock(); } catch { S.arrasta = true; $('pause').hidden = true; } }
  document.addEventListener('pointerlockchange', () => { S.locked = document.pointerLockElement === canvas; if (S.locked) S.arrasta = false; S.keys.clear(); S.botao = S.direito = false; if (S.r && J.trava && S.r.phase !== 'end') { $('pause').hidden = S.locked; if (!S.locked) { $('pauseTitle').textContent = 'Pausa (o jogo continua!)'; $('pauseText').textContent = ''; } } });
  document.addEventListener('pointerlockerror', () => { if (J.trava) { S.arrasta = true; $('pause').hidden = true; } });
  $('resume').onclick = lock; $('opt').onclick = () => { $('pauseTitle').textContent = 'Opções'; $('pauseText').textContent = ''; $('resume').textContent = 'Voltar ao jogo'; $('pause').hidden = !$('pause').hidden; };
  S.livre = () => $('pause').hidden; let drag = false;
  addEventListener('mousemove', e => { if (!S.r || !J.trava || !(S.locked || (S.arrasta && drag))) return; const mx = clamp(e.movementX, -200, 200), my = clamp(e.movementY, -200, 200), k = S.sens || 1; S.yaw -= mx * .0023 * k; S.pitch = clamp(S.pitch - my * .0021 * k, J.pitchMin ?? -1.2, J.pitchMax ?? 1.1); });
  canvas.addEventListener('mousedown', e => { audio(); if (!S.r) return; drag = true; if (J.trava && !S.locked && !S.arrasta) return lock(); if (e.button === 2) { S.direito = true; J.direito?.(true); } else if (e.button === 0) { S.botao = true; J.clique?.(); } });
  addEventListener('mouseup', e => { drag = false; if (e.button === 2) { S.direito = false; J.direito?.(false); } else if (e.button === 0) { S.botao = false; J.solta?.(); } }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (!S.r || /INPUT|SELECT/.test(e.target.tagName)) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Escape' && !J.trava) return $('opt').click(); if (!S.livre()) return; S.keys.add(e.code); J.tecla?.(e.code); });
  addEventListener('keyup', e => { S.keys.delete(e.code); J.larga?.(e.code); }); addEventListener('blur', () => { S.keys.clear(); S.botao = S.direito = false; });
  S.k = (...c) => c.some(x => S.keys.has(x)) ? 1 : 0; S.eixo = () => ({ f: S.k('KeyW', 'ArrowUp') - S.k('KeyS', 'ArrowDown'), s: S.k('KeyD', 'ArrowRight') - S.k('KeyA', 'ArrowLeft') });

  /* laço */
  let last = performance.now(), slow = 0, frames = 0, tick = -1;
  S.falta = () => Math.max(0, S.r ? (S.r.end - performance.now()) / 1000 : 0);
  function quadro(now) {
    requestAnimationFrame(quadro); const raw = now - last, dt = Math.min(.05, raw / 1000); last = now;
    if (!S.light && S.r && document.hasFocus()) { frames++; slow += raw; if (frames > 150) { if (slow / frames > 34) { S.leve(true); S.feed('Gráficos leves ligados para o jogo ficar fluido'); } frames = slow = 0; } }
    if (!S.r) return J.vitrine?.(now / 1000, dt);
    const l = Math.ceil(S.falta()); if (l !== tick) { tick = l; if (!J.relogio) S.txt('clock', `${l / 60 | 0}:${String(l % 60).padStart(2, '0')}`); if (S.r.phase === 'prep' && l > 0 && l <= 3) { S.big(l, .8, '#ffcf33'); sfx.bip(); } else if (S.r.phase === 'play' && l <= 5 && l > 0 && !J.relogio) sfx.bip(); }
    J.quadro(dt, now / 1000);
  }
  $('name').value = store.get('nome', ''); const inv = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (inv.length === 4) { $('inviteCode').textContent = inv; $('invite').hidden = false; $('create').classList.remove('go'); }
  if (inv && session.get(SL) === inv && session.get(TK)) { code = inv; connect({ room: inv, token: session.get(TK), name: $('name').value }); }
  S.liga = () => requestAnimationFrame(quadro); return S;
}

/* ---------- posições recebidas da rede, suavizadas ---------- */
export class Rastro { // cada linha: [id, x, y, z, giro, ...estado]
  constructor(atraso = .14) { this.m = new Map(); this.d = atraso; }
  recebe(linhas, t, manter) { const v = new Set(); for (const l of linhas) { v.add(l[0]); let a = this.m.get(l[0]); if (!a) this.m.set(l[0], a = []); const u = a[a.length - 1]; if (manter && u && t - u[0] > .1) a.push([t - .066, u[1]]); a.push([t, l]); if (a.length > 14) a.shift(); } if (!manter) for (const id of this.m.keys()) if (!v.has(id)) this.m.delete(id); }
  em(id, t) { const a = this.m.get(id); if (!a?.length) return null; t -= this.d; let i = a.length - 1; while (i > 0 && a[i][0] > t) i--; const [t0, p] = a[i], n = a[i + 1]; if (!n || t < t0) return p; const [t1, q] = n, k = clamp((t - t0) / (t1 - t0), 0, 1); if (Math.hypot(q[1] - p[1], q[3] - p[3]) > 4) return q; const r = q.slice(); for (let j = 1; j < 4; j++) r[j] = lerp(p[j], q[j], k); r[4] = p[4] + angDif(p[4], q[4]) * k; return r; }
}
