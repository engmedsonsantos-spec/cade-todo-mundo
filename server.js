// Idle games: servidor das páginas, partidas do Cadê Todo Mundo? e ligação com os outros jogos.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes, randomInt } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { futebol } from './futebol.js';
import { conecta } from './jogos/salas.js';
import { Pombo } from './jogos/pombo.js';
import { Robo } from './jogos/robo.js';
import { Tinta } from './jogos/tinta.js';
import { Carros } from './jogos/carros.js';
import { Gp } from './jogos/gp.js';
import { Fundo } from './jogos/fundo.js';
import { Rush } from './jogos/rush.js';
import { RULES, MAPS, TYPES, buildMap, shape, blocked, body, rayWorld, rayActor } from './public/shared/world.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const FAST = Number(process.env.GAME_SPEED) || 1; // só para testes: acelera os tempos

const JOGOS = { pombo: conecta(Pombo), robo: conecta(Robo), tinta: conecta(Tinta), carros: conecta(Carros), gp: conecta(Gp), cabeca: conecta(Fundo), rush: conecta(Rush) };

/* ---------- arquivos ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const THREE = path.join(ROOT, 'node_modules/three/build'), PUBLIC = path.join(ROOT, 'public');
const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/saude') return res.end('ok');
    if (/^\/fundo\/?$/.test(p)) { res.writeHead(302, { location: '/cabeca' + (req.url.match(/\?.*/)?.[0] || '') }); return res.end(); } // endereço antigo
    const page = { '/': '/index.html', '/esconde': '/esconde.html', '/futebol': '/futebol.html' }[p.length > 1 ? p.replace(/\/$/, '') : p];
    if (page) p = page; else if (Object.hasOwn(JOGOS, p.replace(/\//g, ''))) p = '/jogo.html';
    const base = p.startsWith('/three/') ? THREE : PUBLIC;
    const file = path.normalize(path.join(base, base === THREE ? p.slice(6) : p));
    if (!file.startsWith(base + path.sep) || !MIME[path.extname(file)]) throw 0;
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[path.extname(file)], 'cache-control': base === THREE || p.endsWith('.woff2') ? 'public, max-age=86400' : 'no-cache', 'x-content-type-options': 'nosniff' });
    res.end(data);
  } catch { res.writeHead(404).end('Não encontrado'); }
});

/* ---------- salas ---------- */
const rooms = new Map();
const COLORS = ['#ff5a3c', '#2f7de1', '#17a673', '#b04ad8'];
const BOTS = ['Robô Zeca', 'Robô Nina', 'Robô Tião'];
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const pick = a => a[randomInt(a.length)];
const num = v => typeof v === 'number' && Number.isFinite(v);
const clean = s => String(s ?? '').replace(/[\p{C}]/gu, '').trim().slice(0, 14) || 'Jogador';

class Room {
  constructor() {
    do this.code = Array.from({ length: 4 }, () => pick(LETTERS)).join(''); while (rooms.has(this.code));
    rooms.set(this.code, this);
    this.players = []; this.nextId = 1; this.phase = 'lobby'; this.round = 0; this.order = []; this.host = null;
    this.cfg = { map: 'sorteio', time: 150, bots: true }; this.until = 0;
    this.timer = setInterval(() => this.tick(), 66);
  }
  add(ws, name) {
    const used = new Set(this.players.map(p => p.color));
    const p = { id: this.nextId++, token: randomBytes(12).toString('hex'), ws, name: clean(name), color: COLORS.find(c => !used.has(c)), score: 0, bot: false, ...this.fresh() };
    this.players.push(p); this.host ??= p.id; return p;
  }
  fresh() { return { role: 'spec', alive: false, prop: null, damage: 0, x: 0, y: 0, z: 0, r: 0, mv: 0, gain: 0, lastShot: 0, lastTaunt: 0, nextAuto: 0, budget: 2, seen: Date.now() }; }
  humans() { return this.players.filter(p => !p.bot); }
  online() { return this.humans().filter(p => p.ws); }
  send(p, m) { if (p.ws?.readyState === 1) p.ws.send(JSON.stringify(m)); }
  all(m, not) { const s = JSON.stringify(m); for (const p of this.players) if (p !== not && p.ws?.readyState === 1) p.ws.send(s); }
  left() { return Math.max(0, this.until - Date.now()); }
  seeker() { return this.players.find(p => p.role === 'seek'); }
  hiders() { return this.players.filter(p => p.role === 'hide'); }

  info() {
    this.all({ t: 'room', code: this.code, host: this.host, cfg: this.cfg, phase: this.phase, players: this.players.map(p => ({ id: p.id, name: p.name, color: p.color, score: p.score, bot: p.bot, on: p.bot || !!p.ws, role: p.role, alive: p.alive })) });
  }
  roundMsg() { return { t: 'round', map: this.map.id, seed: this.seed, round: this.round, rounds: this.order.length, seeker: this.seeker()?.id, phase: this.phase, left: this.left(), ammo: this.ammo, pos: this.players.map(p => [p.id, p.x, p.y, p.z, p.r]) }; }
  look(p) { const max = shape(p.prop).hearts; return { t: 'look', id: p.id, prop: p.prop, hearts: max - p.damage, max }; }
  sendLook(p) { const m = this.look(p); this.all(m, this.phase === 'hide' ? this.seeker() : null); }
  resync(p) { // quem entra ou volta no meio da partida
    if (this.phase === 'lobby') return;
    this.send(p, this.roundMsg());
    if (p.role !== 'seek' || this.phase !== 'hide') for (const h of this.hiders()) this.send(p, this.look(h));
  }

  start() {
    this.players = this.players.filter(p => !p.bot && p.ws);
    const n = this.players.length;
    if (this.cfg.bots) for (let i = 0; n + i < RULES.maxPlayers; i++) {
      const used = new Set(this.players.map(p => p.color));
      this.players.push({ id: this.nextId++, name: BOTS[i], color: COLORS.find(c => !used.has(c)), bot: true, ...this.fresh() });
    }
    if (this.players.length < 2) return this.send(this.players[0], { t: 'err', m: 'Precisa de pelo menos 2 jogadores, ou ligue os bots.' });
    for (const p of this.players) p.score = 0;
    this.order = this.humans().map(p => p.id).sort(() => Math.random() - .5);
    this.round = 0; this.newRound();
  }
  nextMap() { // sorteia sem repetir até passar por todos
    if (!this.bag?.length) this.bag = Object.keys(MAPS).map(m => [Math.random(), m]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    return this.bag.pop();
  }
  newRound() {
    // pula caçadores que saíram
    while (this.round < this.order.length && !this.online().some(p => p.id === this.order[this.round])) this.order.splice(this.round, 1);
    if (this.round >= this.order.length) return this.toLobby(true);
    const seek = this.order[this.round++];
    this.seed = randomInt(1e9);
    this.map = buildMap(this.cfg.map === 'sorteio' ? this.nextMap() : this.cfg.map, this.seed);
    this.phase = 'hide'; this.until = Date.now() + RULES.hideTime * 1000 / FAST; this.ammo = RULES.ammo;
    const spots = [...this.map.def.hiders]; let k = 0;
    for (const p of this.players) {
      Object.assign(p, this.fresh(), { alive: true, role: p.id === seek ? 'seek' : 'hide' });
      [p.x, p.z] = p.role === 'seek' ? this.map.def.seeker : spots[k++ % spots.length];
      if (p.bot) this.hideBot(p);
    }
    this.info(); this.all(this.roundMsg());
    for (const h of this.hiders()) this.sendLook(h);
  }
  hideBot(p) { // o bot vira um objeto perto de outro parecido, ou se pendura em uma vaga da parede
    if (this.map.vagas.length && Math.random() < .3) { const v = pick(this.map.vagas); if (!this.players.some(o => o !== p && o.bot && Math.hypot(o.x - v.x, o.z - v.z) < 1)) { Object.assign(p, { x: v.x, y: v.y, z: v.z, r: v.r, prop: v.type }); return; } }
    const c = this.map.props.filter(q => TYPES[q.type].hide && q.y === 0 && TYPES[q.type].w < 1);
    const far = (x, z) => Math.hypot(x - this.map.def.seeker[0], z - this.map.def.seeker[1]) > 3;
    for (let i = 0; i < 400; i++) {
      const q = pick(c), a = Math.random() * 7, d = .7 + Math.random() * 1.6, s = shape(q.type);
      const at = { x: q.x + Math.cos(a) * d, y: 0, z: q.z + Math.sin(a) * d };
      if (!far(at.x, at.z) || blocked(at, { r: Math.max(s.w, s.d) / 2 + .02, h: s.h }, this.map.solids)) continue;
      if (this.players.some(o => o !== p && o.bot && Math.hypot(o.x - at.x, o.z - at.z) < 1.2)) continue;
      // não deixa o bot do outro lado de uma parede
      if (rayWorld({ x: q.x, y: 2.9, z: q.z }, { x: Math.cos(a), y: 0, z: Math.sin(a) }, this.map.walls) < d) continue;
      Object.assign(p, at, { prop: q.type, r: q.r + (Math.random() < .5 ? 0 : Math.PI / 2) }); return;
    }
    p.prop = pick(c).type;
  }
  hunt() {
    this.phase = 'hunt'; this.until = Date.now() + this.cfg.time * 1000 / FAST;
    const now = Date.now(); this.huntStart = now;
    this.all({ t: 'phase', phase: 'hunt', left: this.left() });
    for (const h of this.hiders()) { h.nextAuto = now + (16000 + Math.random() * 8000) / FAST; this.send(this.seeker(), this.look(h)); }
  }
  finish(why) {
    if (this.phase !== 'hunt' && this.phase !== 'hide') return;
    const alive = this.hiders().filter(h => h.alive), s = this.seeker();
    if (this.phase === 'hunt') for (const h of alive) h.gain += 100;
    if (!alive.length && s) s.gain += 50;
    for (const p of this.players) { p.gain = Math.round(p.gain); p.score += p.gain; }
    this.phase = 'end'; this.until = Date.now() + RULES.endTime * 1000 / FAST;
    this.all({ t: 'end', left: this.left(), why, winner: alive.length ? 'hide' : 'seek', last: this.round >= this.order.length, rows: this.players.map(p => ({ id: p.id, gain: p.gain, score: p.score, role: p.role, alive: p.alive, prop: p.role === 'hide' ? p.prop : null })) });
    this.info();
  }
  toLobby(done) {
    this.phase = 'lobby';
    const rows = this.players.map(p => ({ name: p.name, color: p.color, score: p.score, bot: p.bot })).sort((a, b) => b.score - a.score);
    this.players = this.players.filter(p => !p.bot && p.ws);
    if (!this.players.length) return this.close();
    if (!this.players.some(p => p.id === this.host)) this.host = this.players[0].id;
    for (const p of this.players) Object.assign(p, this.fresh());
    this.all({ t: 'lobby', final: done ? rows : null }); this.info();
  }
  whistle(h, now) { h.lastTaunt = now; this.all({ t: 'taunt', id: h.id, x: h.x, y: h.y, z: h.z }); }

  tick() {
    const now = Date.now();
    if (this.phase === 'lobby') return;
    if (this.phase === 'hide' && now > this.until) this.hunt();
    else if (this.phase === 'hunt') {
      const late = this.left() < 30000 / FAST;
      for (const h of this.hiders()) if (h.alive && now > h.nextAuto) { this.whistle(h, now); h.nextAuto = now + ((late ? 9000 : 20000) + Math.random() * 5000) / FAST; }
      if (now > this.until) this.finish('tempo');
    } else if (this.phase === 'end' && now > this.until) this.newRound();
    if (this.phase === 'lobby') return;
    const row = p => [p.id, +p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +p.r.toFixed(3), p.mv];
    const live = this.players.filter(p => p.alive), s = this.seeker();
    this.all({ t: 's', p: live.map(row) }, s);
    if (s) this.send(s, { t: 's', p: live.filter(p => this.phase !== 'hide' || p === s).map(row) }); // caçador não recebe posições enquanto conta
  }

  close() { clearInterval(this.timer); rooms.delete(this.code); }
  leave(p) {
    this.players = this.players.filter(q => q !== p);
    if (this.host === p.id) this.host = this.online()[0]?.id ?? null;
    if (!this.humans().length) return this.close();
    if (this.phase === 'hide' || this.phase === 'hunt') {
      if (p.role === 'seek') { this.all({ t: 'msg', m: 'O caçador saiu. Próxima rodada!' }); this.finish('saiu'); }
      else if (!this.hiders().some(h => h.alive)) this.finish('achou');
    }
    this.info();
  }
  drop(p, ws) { // caiu a conexão: guarda o lugar por 20 s
    if (p.ws !== ws) return;
    p.ws = null; this.info();
    setTimeout(() => { if (!p.ws && this.players.includes(p)) this.leave(p); }, 20000);
  }

  on(p, m) {
    const now = Date.now(), host = p.id === this.host;
    if (m.t === 'cfg' && host && this.phase === 'lobby') {
      if (m.map === 'sorteio' || Object.hasOwn(MAPS, m.map)) this.cfg.map = m.map;
      if ([90, 150, 210].includes(m.time)) this.cfg.time = m.time;
      if (typeof m.bots === 'boolean') this.cfg.bots = m.bots;
      this.info();
    } else if (m.t === 'start' && host && this.phase === 'lobby') this.start();
    else if (m.t === 'quit' && host && this.phase !== 'lobby') this.toLobby(false);
    else if (m.t === 'm') this.moved(p, m, now);
    else if (m.t === 'prop' && p.role === 'hide' && p.alive && (this.phase === 'hide' || this.phase === 'hunt')) {
      const q = this.map.props[m.i];
      if (!q || !TYPES[q.type].hide || Math.hypot(q.x - p.x, q.z - p.z) > 4.5) return;
      p.prop = q.type; p.r = q.r; p.damage = Math.min(p.damage, shape(p.prop).hearts - 1); this.sendLook(p);
    } else if (m.t === 'taunt' && p.role === 'hide' && p.alive && this.phase === 'hunt' && now - p.lastTaunt > 6000) {
      p.gain += 10; p.nextAuto = now + 20000; this.whistle(p, now); this.send(p, { t: 'msg', m: '+10 pela provocação' });
    } else if (m.t === 'shot') this.shot(p, m, now);
  }
  moved(p, m, now) {
    if (!p.alive || this.phase === 'end' || this.phase === 'lobby' || !Array.isArray(m.p) || !m.p.every(num) || m.p.length !== 3 || !num(m.r)) return;
    if (p.role === 'seek' && this.phase === 'hide') return;
    const [x, y, z] = m.p, d = Math.hypot(x - p.x, z - p.z), W = this.map.def.w / 2, D = this.map.def.d / 2;
    p.budget = Math.min(4, p.budget + (now - p.seen) / 1000 * RULES.run * 1.25); p.seen = now;
    if (d > p.budget || Math.abs(x) > W || Math.abs(z) > D || y < -.1 || y > RULES.wall) return this.send(p, { t: 'fix', p: [p.x, p.y, p.z] });
    p.budget -= d; Object.assign(p, { x, y, z, r: m.r, mv: m.mv ? 1 : 0 });
  }
  shot(p, m, now) {
    if (p.role !== 'seek' || this.phase !== 'hunt' || this.ammo <= 0 || now - p.lastShot < RULES.shotCooldown * .8) return;
    if (![m.o, m.d].every(v => Array.isArray(v) && v.length === 3 && v.every(num))) return;
    const o = { x: m.o[0], y: m.o[1], z: m.o[2] }, l = Math.hypot(...m.d); if (l < .5) return;
    const d = { x: m.d[0] / l, y: m.d[1] / l, z: m.d[2] / l };
    if (Math.hypot(o.x - p.x, o.y - p.y - 1.4, o.z - p.z) > 5) return;
    p.lastShot = now;
    const tmin = Math.max(0, (p.x - o.x) * d.x + (p.y + 1.4 - o.y) * d.y + (p.z - o.z) * d.z);
    let t = rayWorld(o, d, this.map.solids, tmin), hit = null;
    for (const h of this.hiders()) if (h.alive) { const k = rayActor(o, d, h, tmin); if (k <= t + .02) { t = k; hit = h; } }
    if (!Number.isFinite(t)) t = 30;
    if (!hit) this.ammo--;
    this.all({ t: 'shot', by: p.id, e: [o.x + d.x * t, o.y + d.y * t, o.z + d.z * t], hit: hit?.id ?? null, ammo: this.ammo });
    if (hit) {
      hit.damage++; this.sendLook(hit);
      if (hit.damage >= shape(hit.prop).hearts) {
        hit.alive = false; hit.gain += (now - this.huntStart) / 1000 * FAST * .5; p.gain += 60; this.ammo = Math.min(RULES.ammo, this.ammo + 3);
        this.all({ t: 'found', id: hit.id, ammo: this.ammo }); this.info();
        if (!this.hiders().some(h => h.alive)) this.finish('achou');
      }
    } else if (this.ammo <= 0) this.finish('tinta');
  }
}

/* ---------- conexões ---------- */
const wss = new WebSocketServer({ server, maxPayload: 2048 });
wss.on('connection', (ws, req) => {
  ws.live = true; ws.on('pong', () => { ws.live = true; }); ws.on('error', () => {});
  if (req.url.startsWith('/futebol')) return futebol(ws);
  const jogo = req.url.match(/^\/ws\/(\w+)/)?.[1]; if (jogo) return Object.hasOwn(JOGOS, jogo) ? JOGOS[jogo](ws) : ws.close();
  let room = null, me = null, count = 0;
  const refill = setInterval(() => { count = 0; }, 1000);
  ws.on('message', raw => {
    if (++count > 80) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const fail = t => ws.send(JSON.stringify({ t: 'err', m: t, fatal: true }));
    if (!me) {
      if (m.t !== 'join') return;
      const code = String(m.room || '').toUpperCase();
      if (code) {
        room = rooms.get(code); if (!room) return fail('Essa sala não existe mais. Confira o código ou crie outra.');
        me = m.token && room.humans().find(p => p.token === m.token);
        if (me) { const old = me.ws; me.ws = ws; old?.close(); }
        else {
          if (room.players.length >= RULES.maxPlayers) { // um bot dá lugar a quem chegou
            const b = room.players.find(p => p.bot && (!p.alive || room.phase === 'end' || room.hiders().filter(h => h.alive).length > 1));
            if (!b) { const full = room.humans().length >= RULES.maxPlayers; room = null; return fail(full ? 'A sala está cheia (4 jogadores).' : 'A rodada está no finzinho. Tente de novo em alguns segundos.'); }
            room.players = room.players.filter(p => p !== b);
          }
          me = room.add(ws, m.name);
          if (room.phase !== 'lobby') room.order.push(me.id); // joga a partir da próxima rodada
        }
      } else { if (rooms.size > 200) return fail('Servidor lotado, tente mais tarde.'); room = new Room(); me = room.add(ws, m.name); }
      ws.send(JSON.stringify({ t: 'you', id: me.id, token: me.token, code: room.code }));
      room.info(); room.resync(me);
    } else room.on(me, m);
  });
  ws.on('close', () => { clearInterval(refill); if (me) room.drop(me, ws); });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.live) { ws.terminate(); continue; } ws.live = false; ws.ping(); } }, 15000);
server.listen(PORT, () => console.log(`Jogo no ar: http://localhost:${PORT}`));
