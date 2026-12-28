// Joga duelos inteiros do Na Gaveta: dois jogadores, reconexão e contra o robô.
import { spawn } from 'node:child_process'; import WebSocket from 'ws'; import assert from 'node:assert';
const PORT = 3998, srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, GAME_SPEED: 20 }, stdio: 'inherit' }), wait = ms => new Promise(r => setTimeout(r, ms));
process.on('uncaughtException', e => { console.error(e); srv.kill(); process.exit(1); }); await wait(700);
const client = (name, room, token) => { const c = { log: [], ws: new WebSocket(`ws://localhost:${PORT}/futebol`) }; c.send = m => c.ws.send(JSON.stringify(m)); c.ws.on('open', () => c.send({ t: 'join', name, room, token })); c.ws.on('message', d => { const m = JSON.parse(d); c.log.push(m); if (m.t === 'you') Object.assign(c, m); if (m.t === 'room') c.room = m; c.onmsg?.(m); }); return c; };
const play = c => { c.onmsg = m => { if (m.t === 'turn' && m.shooter === c.id) c.send({ t: 'shot', z: Math.random() * 5 - 2.5, y: 1 + Math.random(), pow: .6, eff: Math.random() * 2 - 1 }); if (m.t === 'kick') { const t = c.log.filter(x => x.t === 'turn').pop(); if (t.keeper === c.id) setTimeout(() => c.send({ t: 'dive', at: .3, z: m.k.z, y: m.k.y }), 1000); } }; };
const check = c => { const ts = c.log.filter(m => m.t === 'turn'), rs = c.log.filter(m => m.t === 'res'), n = ts.length; assert.equal(rs.length, n);
  ts.forEach((t, i) => { assert.equal(!!t.spot.pen, i >= 8, 'faltas primeiro, pênalti depois'); if (i % 2) { assert.deepEqual(t.spot, ts[i - 1].spot); assert.notEqual(t.shooter, ts[i - 1].shooter); } }); assert.equal(new Set(ts.slice(0, 8).map(t => t.spot.name)).size, Math.min(4, Math.ceil(n / 2)));
  const o = c.log.find(m => m.t === 'over'), g = c.room.players.map(p => [p.id, p.hist.filter(Boolean).length]).sort((a, b) => b[1] - a[1]); assert.equal(o.winner, g[0][0]); assert(g[0][1] > g[1][1]); console.log('  ', n, 'cobranças, placar', g.map(x => x[1]).join(' a '), rs.map(r => r.r).join(' ')); };
const a = client('Ana'); await wait(150); let b = client('Bia', a.code); await wait(150); const x = client('Extra', a.code); await wait(150); assert(/dois jogadores/.test(x.log[0].m));
play(a); play(b); b.send({ t: 'start' }); await wait(100); assert.equal(a.room.phase, 'lobby'); a.send({ t: 'start' }); await wait(1200);
const tk = b.token; b.ws.close(); await wait(100); const old = b.log; b = client('Bia', a.code, tk); play(b); await wait(200); assert.equal(b.id, old.find(m => m.t === 'you').id, 'reconectou'); assert(b.log.some(m => m.t === 'turn'));
while (!a.log.some(m => m.t === 'over')) await wait(50); check(a); b.ws.close(); a.ws.close();
const s = client('Solo'); play(s); await wait(150); s.send({ t: 'start' }); await wait(100); assert(s.room.players.some(p => p.bot)); const chal = client('Rival', s.code); await wait(200); assert(!s.room.players.some(p => p.bot) && s.room.phase === 'lobby', 'rival tira o robô'); chal.ws.close();
const r = client('Solo2'); play(r); await wait(150); r.send({ t: 'start' }); while (!r.log.some(m => m.t === 'over')) await wait(50); check(r);
console.log('futebol ok'); srv.kill(); process.exit(0);
