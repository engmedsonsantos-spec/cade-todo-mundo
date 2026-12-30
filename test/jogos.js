// Joga partidas inteiras dos jogos novos com clientes simulados. Uso: node test/jogos.js [jogo]
import { spawn } from 'node:child_process'; import WebSocket from 'ws'; import assert from 'node:assert';
const PORT = 3997, wait = ms => new Promise(r => setTimeout(r, ms)); let srv, erros = '';
const ate = async (f, s = 60, q = '') => { for (let i = 0; i < s * 40; i++) { if (f()) return; await wait(25); } throw new Error('demorou: ' + q); };
const sobe = async v => { srv?.kill(); srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, GAME_SPEED: v }, stdio: ['ignore', 'ignore', 'pipe'] }); srv.stderr.on('data', d => { erros += d; }); await wait(800); };
process.on('uncaughtException', e => { console.error(e, erros); srv?.kill(); process.exit(1); });
function cli(jogo, name, room, token) {
  const c = { log: [], ws: new WebSocket(`ws://localhost:${PORT}/ws/${jogo}`) }; c.send = m => c.ws.readyState === 1 && c.ws.send(JSON.stringify(m)); c.ws.on('open', () => c.send({ t: 'join', name, room, token }));
  c.ws.on('message', d => { const m = JSON.parse(d); if (m.t === 's') { c.s = m; c.ns = (c.ns || 0) + 1; } else c.log.push(m); if (m.t === 'you') Object.assign(c, { id: m.id, token: m.token, code: m.code }); if (m.t === 'room') c.room = m; if (m.t === 'round') { c.r = m; c.fase = m.phase; } if (m.t === 'phase') c.fase = m.phase; if (m.t === 'end') c.fase = 'end'; if (m.t === 'eu') c.eu = m; c.ouve?.(m); }); return c;
}
const tem = (c, t, f = () => true) => c.log.some(m => m.t === t && f(m));
const dupla = async (jogo, cfg = {}) => { const a = cli(jogo, 'Ana'); await ate(() => a.code, 3, 'criar'); const b = cli(jogo, 'Bia', a.code); await ate(() => b.id && a.room.players.length === 2, 3, 'entrar'); a.send({ t: 'cfg', cfg }); a.send({ t: 'start' }); await ate(() => a.r && b.r, 3, 'começar'); return [a, b]; };

const T = {
  async pombo() {
    await sobe(1); const [a, b] = await dupla('pombo', { bots: true, mapa: 'parque' }); assert.equal(a.r.mapa, 'parque'); await ate(() => a.fase === 'play' && a.s, 9, 'jogar'); assert.equal(a.s.e.length, 44); assert(!JSON.stringify(a.s).includes('bot'), 'não entrega quem é agente');
    b.send({ t: 'arma', on: true }); a.send({ t: 'arma', on: true }); await wait(500); let morreu = false;
    for (let k = 0; k < 3 && !morreu; k++) { const p = a.s.e.find(e => e[0] === a.r.eu), q = a.s.e.find(e => e[0] === b.r.eu); if (!q) break; // chega perto e atira
      for (let i = 0; i < 90; i++) { const P = a.s.e.find(e => e[0] === a.r.eu), Q = a.s.e.find(e => e[0] === b.r.eu); if (!P || !Q) break; const d = Math.hypot(Q[1] - P[1], Q[3] - P[3]); if (d < 1) break; const s = .2 / d; a.send({ t: 'm', p: [P[1] + (Q[1] - P[1]) * s, 0, P[3] + (Q[3] - P[3]) * s, 0, 4] }); await wait(66); }
      const P = a.s.e.find(e => e[0] === a.r.eu), Q = a.s.e.find(e => e[0] === b.r.eu); if (P && Q) a.send({ t: 'tiro', o: [P[1], .4, P[3]], d: [Q[1] - P[1], Q[2] + .22 - .4, Q[3] - P[3]].map(v => v / Math.hypot(Q[1] - P[1], .18, Q[3] - P[3])) }); await wait(1000); morreu = tem(a, 'caiu', m => m.quem === b.id); }
    assert(tem(a, 'tiro'), 'tiro saiu'); console.log('  eliminou o rival:', morreu);
    await sobe(12); const [c] = await dupla('pombo'); await ate(() => tem(c, 'lobby'), 90, 'fim'); const maps = c.log.filter(m => m.t === 'round').map(m => m.mapa); assert.equal(new Set(maps).size, 3); console.log('  3 rodadas', maps.join(', '), c.log.filter(m => m.t === 'end').map(m => m.title).join(' | '), 'tiros', c.log.filter(m => m.t === 'tiro').length);
  },
};
export { T, cli, dupla, ate, tem, sobe, wait };
for (const k of process.argv[2] ? [process.argv[2]] : Object.keys(T)) { console.log(k); await T[k](); }
if (erros.trim()) { console.error(erros); srv.kill(); process.exit(1); } console.log('jogos ok'); srv.kill(); process.exit(0);
