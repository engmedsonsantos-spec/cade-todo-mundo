// Joga uma partida inteira com 4 jogadores simulados contra o servidor real.
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import assert from 'node:assert';
import { buildMap, TYPES } from '../public/shared/world.js';
const PORT = 3999, srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, GAME_SPEED: 10 }, stdio: 'inherit' });
await new Promise(r => setTimeout(r, 700));
process.on('uncaughtException', e => { console.error(e); srv.kill(); process.exit(1); });
const wait = ms => new Promise(r => setTimeout(r, ms));
function client(name, room, token) {
  const c = { name, log: [], pos: {}, looks: {}, ws: new WebSocket('ws://localhost:' + PORT) };
  c.send = m => c.ws.send(JSON.stringify(m)); c.ws.on('open', () => c.send({ t: 'join', name, room, token }));
  c.ws.on('message', d => { const m = JSON.parse(d); if (m.t === 's') { if (c.phase === 'hide' && c.round?.seeker === c.id) assert(m.p.every(p => p[0] === c.id), 'caçador viu posição durante a contagem'); for (const p of m.p) c.pos[p[0]] = p; return; } c.log.push(m);
    if (m.t === 'you') Object.assign(c, { id: m.id, code: m.code, token: m.token }); if (m.t === 'room') c.room = m; if (m.t === 'round') { c.round = m; c.phase = m.phase; c.pos = {}; c.looks = {}; } if (m.t === 'phase') c.phase = m.phase; if (m.t === 'end') c.phase = 'end'; if (m.t === 'look') { if (c.phase === 'hide' && c.round.seeker === c.id) assert.fail('caçador viu disfarce'); c.looks[m.id] = m; } });
  return c;
}
try {
  const a = client('Ana'); await wait(200); const cs = [a, client('Bia', a.code), client('Caio', a.code), client('<b>Duda', a.code)]; await wait(300);
  const extra = client('Extra', a.code); await wait(200); assert(extra.log.some(m => m.t === 'err' && /cheia/.test(m.m)), 'quinto jogador deveria ser recusado');
  cs[1].send({ t: 'start' }); await wait(100); assert.equal(a.room.phase, 'lobby', 'só o dono começa');
  a.send({ t: 'cfg', map: 'casa', time: 90, bots: false }); a.send({ t: 'start' }); await wait(150);
  const seen = new Set();
  for (let r = 1; r <= 4; r++) {
    while (a.round?.round !== r || a.phase !== 'hide') await wait(20);
    const s = cs.find(c => c.id === a.round.seeker), hs = cs.filter(c => c !== s); seen.add(s.id); const map = buildMap(a.round.map, a.round.seed);
    for (const h of hs) { const [, x, y, z] = a.round.pos.find(p => p[0] === h.id); const q = map.props.filter(p => TYPES[p.type].hide).sort((u, v) => Math.hypot(u.x - x, u.z - z) - Math.hypot(v.x - x, v.z - z))[0]; h.send({ t: 'prop', i: q.i }); h.send({ t: 'm', p: [x + 50, 0, z], r: 0 }); }
    await wait(150); for (const h of hs) { assert(h.looks[h.id].prop, 'virou objeto'); assert(h.log.some(m => m.t === 'fix'), 'teleporte recusado'); }
    while (a.phase !== 'hunt') await wait(20); await wait(150); assert.equal(Object.keys(s.looks).length, 3);
    if (r === 2) { cs[3].ws.close(); await wait(100); const n = client('Duda', a.code, cs[3].token); await wait(200); assert.equal(n.id, cs[3].id, 'reconectou no mesmo lugar'); assert(n.round, 'recebeu a rodada'); cs[3] = n; }
    if (r === 1) { s.send({ t: 'shot', o: [s.pos[s.id][1], 1.4, s.pos[s.id][3]], d: [0, -1, 0] }); await wait(100); assert(s.log.some(m => m.t === 'shot' && m.hit === null && m.ammo === 17), 'erro gasta tinta'); }
    if (r === 3) { // escondidos vão até o caçador e ele acerta todos
      const [, X, , Z] = s.pos[s.id], from = hs.map(h => h.pos[h.id]);
      for (let k = 1; k <= 60; k++) { hs.forEach((h, i) => { const [, x, , z] = from[i]; const q = k / 60, g = [X + Math.cos(i * .6 - .6) * 1.2, Z + Math.sin(i * .6 - .6) * 1.2]; h.send({ t: 'm', p: [x + (g[0] - x) * q, 0, z + (g[1] - z) * q], r: 0 }); }); await wait(60); }
      while (s.phase === 'hunt') { hs.forEach(h => { const p = s.pos[h.id]; if (p && !s.log.some(m => m.t === 'found' && m.id === h.id)) s.send({ t: 'shot', o: [X, 1.4, Z], d: [p[1] - X, .1 - 1.4, p[3] - Z] }); }); await wait(300); }
      const e = a.log.filter(m => m.t === 'end').pop(); assert.equal(e.why, 'achou'); assert.equal(e.rows.find(x => x.role === 'seek').gain, 230); console.log('rodada 3 ok achou todos'); continue;
    }
    while (a.phase === 'hunt') await wait(20); const e = a.log.filter(m => m.t === 'end').pop(); assert.equal(e.winner, 'hide'); console.log('rodada', r, 'ok', e.why, e.rows.map(x => x.gain).join('/'));
  }
  assert.equal(seen.size, 4, 'todos foram caçadores'); while (!a.log.some(m => m.t === 'lobby')) await wait(20); assert(a.log.find(m => m.t === 'lobby').final.length === 4);
  // partida solo com robôs: anda até achar todos
  for (const c of cs.slice(1)) c.ws.close(); const solo = client('Solo'); await wait(200); solo.send({ t: 'start' }); await wait(200); assert.equal(solo.room.players.length, 4);
  while (solo.phase !== 'hunt') await wait(20); await wait(150); assert.equal(Object.keys(solo.looks).length, 3); assert(Object.values(solo.looks).every(l => l.prop), 'robôs disfarçados');
  console.log('partida ok');
} catch (e) { console.error(e); process.exitCode = 1; } finally { srv.kill(); setTimeout(() => process.exit(), 100); }
