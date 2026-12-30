// Base das salas dos jogos novos: entrar, sair, voltar, robôs, rodadas e placar.
import { randomBytes, randomInt } from 'node:crypto';
export const FAST = Number(process.env.GAME_SPEED) || 1; // só para testes
export const CORES = ['#ff5a3c', '#2f7de1', '#17a673', '#b04ad8', '#e0a800', '#e0608a', '#12a5b8', '#6b7785', '#8a5a36', '#8cc63f', '#1f3f7a', '#c2185b'];
const ROBOS = ['Robô Zeca', 'Robô Nina', 'Robô Tião', 'Robô Lia', 'Robô Juca', 'Robô Bia', 'Robô Téo', 'Robô Rui', 'Robô Dora', 'Robô Gil'];
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const num = v => typeof v === 'number' && Number.isFinite(v);
export const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(num);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const pick = a => a[randomInt(a.length)];
export const rnd = (a = 1, b) => b == null ? Math.random() * a : a + Math.random() * (b - a);
export const f2 = v => Math.round(v * 100) / 100;
const limpo = s => String(s ?? '').replace(/[\p{C}]/gu, '').trim().slice(0, 14) || 'Jogador';

export class Sala {
  static humanos = 4; static lugares = 4; static hz = 15; static cfg = { bots: true }; static opcoes = {}; static fim = 8;
  constructor(reg) {
    do this.code = Array.from({ length: 4 }, () => pick(LETRAS)).join(''); while (reg.has(this.code));
    reg.set(this.code, this); this.reg = reg; this.C = this.constructor;
    this.players = []; this.nextId = 1; this.host = null; this.cfg = { ...this.C.cfg }; this.phase = 'lobby'; this.round = 0; this.until = 0;
    this.last = Date.now();
    this.timer = setInterval(() => { try { this.pulso(); } catch (e) { console.error(this.C.name, e); this.lobby(); } }, 1000 / this.C.hz);
  }
  // cada jogo define: total(), preparar(), rodada(p), jogar(), passo(dt, agora), msg(p, m), saiu(p), tempo()
  lugares() { return this.C.lugares; } total() { return 1; } preparar() {} rodada() { return {}; } jogar() {} passo() {} msg() {} saiu() {} tempo() { this.acabar('Fim da rodada', ''); } sincroniza() {}

  pulso() {
    const now = Date.now(), dt = Math.min(.2, (now - this.last) / 1000); this.last = now;
    if (this.phase === 'lobby') return;
    if (now >= this.until) {
      if (this.phase === 'prep') { this.fase('play', this.duracao || 120); this.jogar(); }
      else if (this.phase === 'play') this.tempo();
      else if (this.phase === 'end') return this.round >= this.total() ? this.lobby(true) : this.novaRodada();
    }
    if (this.phase !== 'lobby') this.passo(dt * FAST, now);
  }
  fase(phase, seg) { this.phase = phase; this.until = Date.now() + seg * 1000 / FAST; this.all({ t: 'phase', phase, left: this.left() }); }
  left() { return Math.max(0, this.until - Date.now()); }
  humans() { return this.players.filter(p => !p.bot); }
  online() { return this.players.filter(p => !p.bot && p.ws); }
  send(p, m) { if (p?.ws?.readyState === 1) p.ws.send(JSON.stringify(m)); }
  all(m, not) { const s = JSON.stringify(m); for (const p of this.players) if (p !== not && p.ws?.readyState === 1) p.ws.send(s); }
  aviso(m, p) { p ? this.send(p, { t: 'msg', m }) : this.all({ t: 'msg', m }); }
  info() { this.all({ t: 'room', code: this.code, host: this.host, cfg: this.cfg, phase: this.phase, players: this.players.map(p => ({ id: p.id, name: p.name, color: p.color, score: p.score, bot: !!p.bot, on: !!(p.bot || p.ws), spec: !!p.spec, ...this.extra(p) })) }); }
  extra() { return {}; }
  novo(o) {
    const c = new Set(this.players.map(p => p.color)), p = { id: this.nextId++, color: CORES.find(x => !c.has(x)) || CORES[0], score: 0, gain: 0, spec: true, ...o };
    this.players.push(p); return p;
  }
  robos() { // ajusta a quantidade de robôs no começo de cada rodada
    this.players = this.players.filter(p => p.bot || p.ws); let n = this.players.length; const alvo = this.cfg.bots ? this.lugares() : 0;
    while (n > Math.max(alvo, this.humans().length)) { const i = this.players.findLastIndex(p => p.bot); if (i < 0) break; this.players.splice(i, 1); n--; }
    while (n < alvo) { const u = new Set(this.players.map(p => p.name)); this.novo({ bot: true, name: ROBOS.find(x => !u.has(x)) }); n++; }
  }
  start() {
    this.players = this.players.filter(p => !p.bot && p.ws); for (const p of this.players) p.score = 0; this.robos();
    if (this.players.length < 2) return this.send(this.players[0], { t: 'err', m: 'Precisa de pelo menos 2 jogadores, ou ligue os robôs.' });
    this.round = 0; this.saco = {}; this.novaRodada();
  }
  novaRodada() {
    if (!this.online().length) return this.lobby(); this.round++; this.robos(); for (const p of this.players) { p.gain = 0; p.spec = false; }
    this.preparou = this.preparar() || 3; this.phase = 'prep'; this.until = Date.now() + this.preparou * 1000 / FAST; this.info(); for (const p of this.players) this.mandaRodada(p);
  }
  mandaRodada(p) { this.send(p, { t: 'round', n: this.round, total: this.total(), phase: this.phase, left: this.left(), ...this.rodada(p) }); this.sincroniza(p); }
  sorteia(nome, lista) { if (!this.saco[nome]?.length) this.saco[nome] = lista.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(a => a[1]); return this.saco[nome].pop(); }
  acabar(title, text, extra = {}) {
    if (this.phase !== 'play' && this.phase !== 'prep') return; for (const p of this.players) { p.gain = Math.round(p.gain); p.score += p.gain; }
    this.phase = 'end'; this.until = Date.now() + this.C.fim * 1000 / FAST;
    this.all({ t: 'end', title, text, left: this.left(), last: this.round >= this.total(), rows: this.players.filter(p => !p.spec).map(p => ({ id: p.id, name: p.name, color: p.color, gain: p.gain, score: p.score, sub: this.resumo(p) })), ...extra }); this.info();
  }
  resumo() { return ''; }
  final() { return this.players.map(p => ({ name: p.name, color: p.color, score: p.score })).sort((a, b) => b.score - a.score); }
  lobby(fim) {
    const rows = fim ? this.final() : null; this.phase = 'lobby'; this.players = this.players.filter(p => !p.bot && p.ws); if (!this.players.length) return this.close();
    if (!this.players.some(p => p.id === this.host)) this.host = this.players[0].id; for (const p of this.players) p.spec = true; this.all({ t: 'lobby', final: rows }); this.info();
  }
  close() { clearInterval(this.timer); this.reg.delete(this.code); }
  leave(p) {
    this.players = this.players.filter(q => q !== p); if (!this.humans().length) return this.close(); if (this.host === p.id) this.host = (this.online()[0] || this.humans()[0]).id;
    if (this.phase !== 'lobby') { this.saiu(p); this.aviso(`${p.name} saiu.`); } this.info();
  }
  on(p, m) {
    const host = p.id === this.host, lobby = this.phase === 'lobby';
    if (m.t === 'cfg' && host && lobby) { for (const k in this.C.opcoes) if (this.C.opcoes[k].includes(m.cfg?.[k])) this.cfg[k] = m.cfg[k]; if (typeof m.cfg?.bots === 'boolean') this.cfg.bots = m.cfg.bots; this.info(); }
    else if (m.t === 'start' && host && lobby) this.start();
    else if (m.t === 'quit' && host && !lobby) this.lobby();
    else if (m.t === 'ping') this.send(p, { t: 'pong', c: m.c });
    else if (!lobby && !p.spec) this.msg(p, m, Date.now());
  }
}

export function conecta(Classe) { // devolve a função que atende cada conexão do jogo
  const reg = new Map();
  return ws => {
    let sala = null, eu = null, n = 0; const refill = setInterval(() => { n = 0; }, 1000);
    ws.on('message', raw => {
      if (++n > 90) return; let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
      if (eu) { try { sala.on(eu, m); } catch (e) { console.error(Classe.name, m.t, e); } return; } if (m.t !== 'join') return;
      const falha = t => ws.send(JSON.stringify({ t: 'err', m: t, fatal: true })), code = String(m.room || '').toUpperCase(); let s;
      if (code) {
        s = reg.get(code); if (!s) return falha('Essa sala não existe mais. Confira o código ou crie outra.');
        eu = m.token && s.humans().find(p => p.token === m.token);
        if (eu) { const old = eu.ws; eu.ws = ws; old?.close(); }
        else if (s.humans().length >= Classe.humanos) return falha(`A sala está cheia (${Classe.humanos} jogadores).`);
      } else { if (reg.size > 100) return falha('Servidor lotado, tente mais tarde.'); s = new Classe(reg); }
      if (!eu) { eu = s.novo({ ws, name: limpo(m.name), token: randomBytes(12).toString('hex') }); s.host ??= eu.id; }
      sala = s; s.send(eu, { t: 'you', id: eu.id, token: eu.token, code: s.code }); s.info(); if (s.phase !== 'lobby') s.mandaRodada(eu);
    });
    ws.on('close', () => { clearInterval(refill); if (!eu || eu.ws !== ws) return; const p = eu, s = sala; p.ws = null; s.info(); setTimeout(() => { if (!p.ws && s.players.includes(p)) s.leave(p); }, 20000); });
  };
}
