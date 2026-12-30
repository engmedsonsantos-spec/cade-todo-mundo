// Joga partidas inteiras dos jogos novos com clientes simulados. Uso: node test/jogos.js [jogo]
import { spawn } from 'node:child_process'; import WebSocket from 'ws'; import assert from 'node:assert';
import { Pista, largaKart, passoKart } from '../public/shared/gp.js'; import { novoCarro, passoCarro, toque } from '../public/shared/carros.js';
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
  async robo() {
    await sobe(1); const [a, b] = await dupla('robo', { mapa: 'escritorio' }); await ate(() => a.fase === 'play' && a.s && a.eu, 9, 'jogar'); assert.equal(a.s.e.length, 32); const eu = c => a.s.e.find(e => e[0] === c.r.eu);
    const vai = async (c, x, z, d0 = .3) => { for (let i = 0; i < 260; i++) { const P = a.s.e.find(e => e[0] === c.r.eu); if (!P) return; const d = Math.hypot(x - P[1], z - P[3]); if (d < d0) return; const s = Math.min(d, .18) / d; c.send({ t: 'm', p: [P[1] + (x - P[1]) * s, P[3] + (z - P[3]) * s, 0, 1] }); await wait(66); } };
    const t = b.eu.tar[0]; await vai(b, t[2], t[3]); for (let i = 0; i < 90 && !b.eu.tar[0][1]; i++) { const P = eu(b); if (!P) break; b.send({ t: 'm', p: [P[1], P[3], 0, 2] }); await wait(66); } assert(b.eu.tar[0][1], 'tarefa feita');
    const rb = a.s.e.find(e => ![a, b].some(c => c.r.eu === e[0])); await vai(a, rb[1], rb[3], 1); for (let i = 0; i < 30; i++) { const o = a.s.e.find(e => e[0] === rb[0]), P = eu(a); if (Math.hypot(o[1] - P[1], o[3] - P[3]) < 1.5) break; await vai(a, o[1], o[3], 1); } a.send({ t: 'pega', id: rb[0] }); await wait(400); const errou = a.eu.pal === 2; await wait(1000);
    const q = eu(b); await vai(a, q[1], q[3], .8); a.send({ t: 'pega', id: b.r.eu }); await wait(300); assert(tem(a, 'mascara', m => m.quem === b.id && m.por === a.id), 'desmascarou'); console.log('  tarefa, palpite errado:', errou, 'e desmascarar ok');
    await sobe(10); const [c] = await dupla('robo'); await ate(() => tem(c, 'lobby'), 120, 'fim'); console.log('  ', c.log.filter(m => m.t === 'round').map(m => m.mapa).join(', '), '|', c.log.filter(m => m.t === 'end').map(m => m.title).join(' | '));
  },
  async tinta() {
    await sobe(1); const [a, b] = await dupla('tinta', { mapa: 'galpao' }); await ate(() => a.fase === 'play' && a.s, 9, 'jogar'); const eu = c => a.s.e.find(e => e[0] === c.id);
    for (let i = 0; i < 12; i++) { const P = eu(a); a.send({ t: 'tiro', p: [P[1] + Math.sin(i) * 2.5, 0, P[3] + Math.cos(i) * 2.5] }); await wait(190); } await wait(900); const c = a.r.cores.find(x => x[0] === a.id)[1], n = a.log.filter(m => m.t === 'sp' && m.c === c).length; assert(n >= 8, 'pintou ' + n); assert(a.log.filter(m => m.t === 'pct').pop().p[c - 1] > 1); console.log('  manchas', n, a.log.filter(m => m.t === 'pct').pop().p.join('/'));
    await sobe(8); const [d] = await dupla('tinta'); await ate(() => tem(d, 'lobby'), 120, 'fim'); console.log('  ', d.log.filter(m => m.t === 'round').map(m => m.mapa).join(', '), '|', d.log.filter(m => m.t === 'end').map(m => m.title + ' ' + m.rows.map(r => r.gain).join('/')).join(' | '));
  },
  async carros() {
    await sobe(1); const [a, b] = await dupla('carros', { tempo: 180 }); await ate(() => a.fase === 'play' && a.s, 9, 'jogar'); assert.equal(a.s.e.length, 4); assert.notEqual(a.room.players.find(p => p.id === a.id).time, a.room.players.find(p => p.id === b.id).time);
    { const c = novoCarro(); const p = a.r.pos.find(p => p[0] === a.id); [c.x, c.z, c.r] = p.slice(1); let u = Date.now(), hits = 0; for (let i = 0; i < 150 && hits < 3; i++) { await wait(33); const n = Date.now(), b = a.s.b, d = Math.atan2(b[0] - c.x, b[2] - c.z) - c.r; passoCarro(c, { f: 1, s: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(d), Math.cos(d)) * 2.5)) }, (n - u) / 1000); u = n; const B = { x: b[0], y: b[1], z: b[2], vx: b[3], vy: b[4], vz: b[5] }; if (toque(c, B) > .5) { hits++; a.send({ t: 'hit', b: [B.x, B.y, B.z, B.vx, B.vy, B.vz], l: 0 }); await wait(80); console.log('  chute do jogador: bola a', Math.hypot(...a.s.b.slice(3)).toFixed(1), 'm/s'); } a.send({ t: 'm', p: [c.x, c.y, c.z, c.r, c.vx, c.vy, c.vz, 0] }); } assert(hits > 0, 'encostou na bola'); }
    a.ws.close(); await wait(200); const c = cli('carros', 'Ana', a.code, a.token); await ate(() => c.r, 3, 'voltar'); assert.equal(c.id, a.id); c.ws.close(); b.ws.close();
    await sobe(6); const s = cli('carros', 'Solo'); await ate(() => s.code, 3); s.send({ t: 'start' }); await ate(() => tem(s, 'lobby'), 100, 'fim'); console.log('  gols', s.log.filter(m => m.t === 'gol').length, s.log.find(m => m.t === 'end').title, s.log.find(m => m.t === 'end').text);
  },
  async gp() {
    await sobe(1); const [a] = await dupla('gp', { pista: 'copa' }); await ate(() => a.fase === 'play' && a.s, 9, 'jogar'); assert.equal(a.s.e.length, 8); await wait(9000); const bots = a.s.e.filter(e => a.room.players.find(p => p.id === e[0]).bot); console.log('  robôs após 9 s:', bots.map(e => e[7]).join(' ')); assert(bots.every(e => e[7] > 40), 'robôs andam');
    // uma pessoa corre a prova inteira pela rede
    const h = cli('gp', 'Piloto'); await ate(() => h.code, 3); h.send({ t: 'cfg', cfg: { pista: 'escritorio', voltas: 3 } }); h.send({ t: 'start' }); await ate(() => h.fase === 'play' && h.s, 9); const P = new Pista('escritorio'), k = largaKart(P, 0); [k.x, k.y, k.z, k.r, k.prog] = h.r.eu; k.i = P.perto(k.x, k.z).i; let u = Date.now(), usei = 0, derr = 0; h.ouve = m => { if (m.t === 'item') setTimeout(() => { usei++; h.send({ t: 'usa' }); }, 600); if (m.t === 'roda' && m.id === h.id) k.gira = 1.1; };
    await ate(() => { const n = Date.now(); if (n - u < 45) return false; for (let q = 0; q < 5; q++) { const e = P.em(k.i + 13, Math.sin(k.prog / 25) * 3), a = Math.atan2(e.x - k.x, e.z - k.z) - k.r, d = Math.atan2(Math.sin(a), Math.cos(a)), s = passoKart(k, { f: 1, s: Math.max(-1, Math.min(1, -d * 2.5)), der: Math.abs(d) > .32 }, (n - u) / 5000, P); if (s) derr++; } u = n; h.send({ t: 'm', p: [k.x, k.y, k.z, k.r, k.v, k.prog, k.ar ? 16 : 0] }); return tem(h, 'fim1', m => m.id === h.id); }, 130, 'piloto chegar'); const f = h.log.find(m => m.t === 'fim1' && m.id === h.id); console.log('  piloto humano:', f.pos + 'º', f.tempo / 1000, 's, itens', usei, 'turbos de derrapagem', derr, 'correções', h.log.filter(m => m.t === 'fix').length); await ate(() => tem(h, 'end'), 10, 'encerrar'); h.ws.close();
    await sobe(4); const s = cli('gp', 'Solo'); await ate(() => s.code, 3); s.send({ t: 'start' }); await ate(() => tem(s, 'lobby'), 280, 'fim'); for (const e of s.log.filter(m => m.t === 'end')) console.log('  ', e.text, e.title, e.rows.map(r => r.sub).sort().slice(0, 7).join(' | ')); console.log('   itens', s.log.filter(m => m.t === 'usou').length, 'rodadas na pista', s.log.filter(m => m.t === 'roda').length);
  },
};
export { T, cli, dupla, ate, tem, sobe, wait };
for (const k of process.argv[2] ? [process.argv[2]] : Object.keys(T)) { console.log(k); await T[k](); }
if (erros.trim()) { console.error(erros); srv.kill(); process.exit(1); } console.log('jogos ok'); srv.kill(); process.exit(0);
