// Na Gaveta: salas do duelo de faltas 1x1.
import { randomBytes, randomInt } from 'node:crypto';
import { F, DIFF, makeSpots, PENALTY, KICKS, cleanShot, addError, flight, wallHit, resolve, botShot, botDive, decided } from './public/shared/falta.js';

const FAST = Number(process.env.GAME_SPEED) || 1;
const rooms = new Map(), LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const num = v => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const clean = s => String(s ?? '').replace(/[\p{C}]/gu, '').trim().slice(0, 14) || 'Jogador';

class Duel {
  constructor() {
    do this.code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); while (rooms.has(this.code));
    rooms.set(this.code, this); this.players = []; this.nextId = 1; this.phase = 'lobby'; this.host = null; this.cfg = { diff: 'normal' }; this.timers = new Set();
  }
  after(s, f) { const t = setTimeout(() => { this.timers.delete(t); f(); }, s * 1000); this.timers.add(t); }
  stop() { for (const t of this.timers) clearTimeout(t); this.timers.clear(); }
  close() { this.stop(); rooms.delete(this.code); }
  humans() { return this.players.filter(p => !p.bot); }
  send(p, m) { if (p?.ws?.readyState === 1) p.ws.send(JSON.stringify(m)); }
  all(m, not) { for (const p of this.players) if (p !== not) this.send(p, m); }
  add(ws, name) {
    const side = this.players.some(p => p.side === 0) ? 1 : 0;
    const p = { id: this.nextId++, token: randomBytes(12).toString('hex'), ws, name: clean(name), side, bot: false, hist: [] };
    this.players.push(p); this.host ??= p.id; return p;
  }
  info() { this.all({ t: 'room', code: this.code, host: this.host, cfg: this.cfg, phase: this.phase, players: this.players.map(p => ({ id: p.id, name: p.name, side: p.side, bot: p.bot, on: p.bot || !!p.ws, hist: p.hist })) }); }

  start() {
    this.stop(); this.players = this.players.filter(p => !p.bot && p.ws); if (!this.players.length) return;
    if (this.players.length < 2) this.players.push({ id: this.nextId++, name: 'Robô Paredão', side: 1 - this.players[0].side, bot: true, hist: [] });
    for (const p of this.players) p.hist = [];
    this.spots = makeSpots(); this.first = randomInt(2); this.n = 0; this.turn();
  }
  turn() {
    this.spot = this.spots[this.n >> 1] ?? PENALTY; // os dois batem do mesmo lugar; depois das faltas, só pênalti
    this.shooter = this.players[(this.first + this.n) % 2]; this.keeper = this.players[(this.first + this.n + 1) % 2];
    this.phase = 'aim'; this.kick = null; this.dive = null; this.z0 = 0; this.moved = 0; this.until = Date.now() + F.aimTime * 1000;
    this.info(); this.all(this.turnMsg()); const n = this.n;
    if (this.shooter.bot) this.after((2.2 + Math.random() * 1.6) / FAST, () => this.shoot(botShot(this.spot, this.cfg.diff)));
    else this.after(F.aimTime / FAST, () => { if (this.n === n && this.phase === 'aim') this.shoot({ z: 0, y: 1, pow: .2, eff: 0 }); });
  }
  turnMsg() { return { t: 'turn', n: this.n, spot: this.spot, shooter: this.shooter.id, keeper: this.keeper.id, left: Math.max(0, this.until - Date.now()), extra: this.n >= KICKS * 2 }; }
  shoot(k) {
    if (this.phase !== 'aim') return; this.stop(); this.phase = 'fly';
    this.kick = addError(cleanShot(k)); this.hitAt = Date.now() + F.runup * 1000; // instante em que o pé toca a bola
    this.all({ t: 'kick', k: this.kick });
    if (this.keeper.bot) { this.dive = botDive(this.spot, this.kick, 0, this.cfg.diff); if (this.dive) this.all({ t: 'dive', z0: 0, d: this.dive }); }
    this.after(F.runup + (wallHit(this.spot, this.kick)?.t ?? flight(this.spot, this.kick)) + F.grace, () => this.finish());
  }
  finish() {
    const r = resolve(this.spot, this.kick, this.z0, this.dive); this.shooter.hist.push(r.r === 'gol'); this.phase = 'show'; this.n++;
    const [a, b] = this.players, end = decided(a.hist, b.hist, KICKS);
    this.all({ ...r, t: 'res', z0: this.z0, d: this.dive }); this.info();
    this.after(F.showTime / FAST, () => { if (!end) return this.turn(); const g = p => p.hist.filter(Boolean).length; this.phase = 'over'; this.info(); this.all({ t: 'over', winner: (g(a) > g(b) ? a : b).id }); });
  }
  on(p, m) {
    const host = p.id === this.host, idle = this.phase === 'lobby' || this.phase === 'over';
    if (m.t === 'cfg' && host && idle) { if (Object.hasOwn(DIFF, m.diff)) this.cfg.diff = m.diff; this.info(); }
    else if (m.t === 'start' && host && idle) this.start();
    else if (m.t === 'lobby' && host) this.toLobby();
    else if (m.t === 'shot' && p === this.shooter && this.phase === 'aim' && [m.z, m.y, m.pow, m.eff].every(num)) this.shoot(m);
    else if (m.t === 'keep' && p === this.keeper && num(m.z) && !this.dive && (this.phase === 'aim' || this.phase === 'fly')) { // anda até a bola chegar, no ritmo normal
      const now = Date.now(), far = (now - (this.moved || 0)) / 1000 * F.keeperRun * 1.3 + .35; this.moved = now;
      this.z0 = clamp(clamp(m.z, this.z0 - far, this.z0 + far), -F.keeperMax, F.keeperMax); this.send(this.shooter, { t: 'keep', z: this.z0 }); }
    else if (m.t === 'dive' && p === this.keeper && this.phase === 'fly' && !this.dive && [m.at, m.z, m.y].every(num)) {
      const now = (Date.now() - this.hitAt) / 1000; // aceita o relógio do goleiro, descontando só o atraso da rede
      this.dive = { t: clamp(m.at, now - .45, now), z: clamp(m.z, -3.4, 3.4), y: clamp(m.y, .2, 2.6) }; this.all({ t: 'dive', z0: this.z0, d: this.dive }, p);
    }
  }
  toLobby(msg) { this.stop(); this.phase = 'lobby'; this.players = this.players.filter(p => !p.bot); for (const p of this.players) p.hist = []; this.all({ t: 'lobby', m: msg }); this.info(); }
  leave(p) {
    this.players = this.players.filter(q => q !== p); if (!this.humans().length) return this.close();
    if (this.host === p.id) this.host = this.humans()[0].id;
    if (this.phase !== 'lobby') this.toLobby(`${p.name} saiu da partida.`); else this.info();
  }
}

export function futebol(ws) {
  let room = null, me = null, count = 0; const refill = setInterval(() => { count = 0; }, 1000);
  ws.on('message', raw => {
    if (++count > 60) return; let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    if (me) return room.on(me, m); if (m.t !== 'join') return;
    const fail = t => ws.send(JSON.stringify({ t: 'err', m: t })), code = String(m.room || '').toUpperCase();
    if (code) {
      const r = rooms.get(code); if (!r) return fail('Essa sala não existe mais. Confira o código ou crie outra.');
      me = m.token && r.humans().find(p => p.token === m.token);
      if (me) { const old = me.ws; me.ws = ws; old?.close(); }
      else {
        if (r.humans().length >= 2) return fail('Essa sala já tem dois jogadores.');
        if (r.players.some(p => p.bot)) r.toLobby('Chegou um adversário de verdade!'); // tira o robô
        me = r.add(ws, m.name);
      }
      room = r;
    } else { if (rooms.size > 200) return fail('Servidor lotado, tente mais tarde.'); room = new Duel(); me = room.add(ws, m.name); }
    ws.send(JSON.stringify({ t: 'you', id: me.id, token: me.token, code: room.code })); room.info();
    if (['aim', 'fly', 'show'].includes(room.phase)) room.send(me, room.turnMsg());
  });
  ws.on('close', () => { clearInterval(refill); if (!me || me.ws !== ws) return; const p = me, r = room; p.ws = null; r.info(); setTimeout(() => { if (!p.ws && r.players.includes(p)) r.leave(p); }, 15000); });
}
