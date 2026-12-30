// Só na Cabeça: tiro em equipe, até 5 contra 5, em 12 mapas.
import { Sala, nums, num, clamp, pick, rnd, f2, FAST } from './salas.js';
import { F, ARMAS, PRINCIPAIS, MAPAS, altura, acerta, dano, passoGranada, rayWorld, naMao, facada } from '../public/shared/fundo.js';
import { move, blocked } from '../public/shared/world.js';
export const TIMES = ['Laranja', 'Azul'], COR = ['#ff7a1f', '#2f7de1'];
const NOMES = ['Zeca', 'Nina', 'Tião', 'Lia', 'Juca', 'Bia', 'Téo', 'Rui', 'Dora', 'Gil'].map(n => 'Robô ' + n), NIVEL = { facil: { e: .062, r: [.75, 1.3] }, normal: { e: .034, r: [.55, 1.05] }, dificil: { e: .018, r: [.3, .6] } };
const giro = a => Math.atan2(Math.sin(a), Math.cos(a)), dirDe = (r, p) => ({ x: Math.sin(r) * Math.cos(p), y: Math.sin(p), z: Math.cos(r) * Math.cos(p) });
export class Fundo extends Sala {
  static humanos = 10; static lugares = 10; static hz = 20; static fim = 5;
  static cfg = { bots: true, modo: 'rodadas', porTime: 5, alvo: 6, nivel: 'normal', mapa: 'sorteio', dano: 'normal' }; static opcoes = { mapa: ['sorteio', ...Object.keys(MAPAS)], dano: ['normal', 'cabeca'], modo: ['rodadas', 'volta'], porTime: [1, 2, 3, 4, 5], alvo: [4, 6, 8], nivel: ['facil', 'normal', 'dificil'] };
  total() { return this.acabou ? this.round : 99; }
  extra(p) { return { time: p.time, vivo: !!p.vivo, k: p.k || 0, d: p.d || 0 }; }
  conta(t) { return this.players.filter(p => p.time === t).length; }
  novo(o) { const p = super.novo(o); p.time = o.time ?? (this.conta(0) <= this.players.filter(q => q !== p && q.time === 1).length ? 0 : 1); if (o.time == null) { const n = [0, 1].map(t => this.players.filter(q => q !== p && !q.bot && q.time === t).length); p.time = n[0] <= n[1] ? 0 : 1; } p.color = COR[p.time]; p.arma ??= 'fuzil'; return p; }
  on(p, m) { if (m.t === 'time' && this.phase === 'lobby') { const o = 1 - p.time; if (this.conta(o) >= 5) return this.aviso('O outro time já tem 5 jogadores.', p); p.time = o; p.color = COR[o]; return this.info(); } super.on(p, m); }
  robos() {
    this.players = this.players.filter(p => p.bot || p.ws); const h = [0, 1].map(t => this.players.filter(p => !p.bot && p.time === t).length), alvo = this.cfg.bots ? Math.max(this.cfg.porTime, ...h) : 0;
    for (const t of [0, 1]) { while (this.conta(t) > Math.max(alvo, h[t])) { const i = this.players.findLastIndex(p => p.bot && p.time === t); if (i < 0) break; this.players.splice(i, 1); } while (this.conta(t) < alvo) { const u = new Set(this.players.map(p => p.name)); this.novo({ bot: true, time: t, name: NOMES.find(x => !u.has(x)) || 'Robô', arma: pick(['fuzil', 'fuzil', 'luneta', 'rajada', 'escopeta']) }); } }
  }
  start() { const hs = this.humans(); if (!this.cfg.bots && [0, 1].some(t => !hs.some(p => p.ws && p.time === t))) return this.send(this.players.find(p => p.id === this.host), { t: 'err', m: 'Os dois times precisam de gente. Troque alguém de time ou ligue os robôs.' }); this.mapa = this.cfg.mapa === 'sorteio' ? this.sorteiaMapa() : this.cfg.mapa; this.placar = [0, 0]; this.acabou = false; for (const p of this.players) p.k = p.d = 0; super.start(); }
  sorteiaMapa() { if (!this.fila?.length) this.fila = Object.keys(MAPAS).sort(() => Math.random() - .5); return this.fila.pop(); }
  preparar() { this.M = MAPAS[this.mapa ||= 'fundo']; this.S = this.M.solidos; this.nav = this.M.nav(); this.duracao = this.cfg.modo === 'volta' ? 420 : 100; this.gr = []; this.idg = 0; if (this.cfg.modo === 'volta') this.placar = [0, 0]; const n = [0, 0]; this.players.forEach(p => { p.k ??= 0; p.d ??= 0; p.kr = 0; this.nasce(p, n[p.time]++); }); return 6; }
  nasce(p, n) { const s = this.M.saida(p.time, n); Object.assign(p, { x: s.x, y: s.y, z: s.z, r: s.r, pit: 0, vy: 0, ground: true, hp: F.vida, vivo: true, ag: 0, mov: 0, mao: 0, mira: 0, usa: p.arma, mun: [ARMAS[p.arma].pente, ARMAS.pistola.pente], rec: 0, tt: 0, gran: 1, hist: [], visto: Date.now(), cota: 3, lag: 150, nasceu: Date.now(), ia: { rota: [], t: 0, alvo: null, reag: 0, lado: 1, tl: 0, olha: 0, erra: 1 } }); }
  naMao(p) { return naMao(p.mao, p.usa); }
  eu(p) { return { t: 'eu', hp: Math.ceil(p.hp), usa: p.usa, arma: p.arma, mun: p.mun, gran: p.gran, vivo: p.vivo }; }
  rodada(p) { return { mapa: this.mapa, modo: this.cfg.modo, alvo: this.cfg.alvo, placar: this.placar, pos: p.spec ? null : [p.x, p.y, p.z, p.r] }; }
  sincroniza(p) { if (!p.spec) this.send(p, this.eu(p)); }
  vivos(t) { return this.players.filter(p => p.vivo && !p.spec && (t == null || p.time === t)); }
  passo(dt, now) {
    if (this.phase === 'play') {
      const n = Math.max(1, Math.ceil(dt / .05)); for (let i = 0; i < n; i++) for (const p of this.vivos()) if (p.bot) this.robo(p, dt / n, now);
      this.gr = this.gr.filter(g => { passoGranada(g, dt, this.S); g.t -= dt; if (g.t > 0) return true; this.explode(g, now); return false; });
      if (this.cfg.modo === 'volta') { for (const p of this.players) if (!p.vivo && !p.spec && now > p.volta) { const usados = this.vivos(p.time).map(q => q.nasceu > now - 900 ? 1 : 0).reduce((a, b) => a + b, 0); this.nasce(p, (Math.random() * 5 | 0) + usados); this.send(p, { ...this.eu(p), nasce: [p.x, p.y, p.z, p.r] }); this.info(); } } else this.confere();
    }
    for (const p of this.players) if (p.rec && now > p.rec) { p.rec = 0; p.mun[p.mao] = ARMAS[this.naMao(p)].pente; if (!p.bot) this.send(p, this.eu(p)); }
    const e = []; for (const p of this.vivos()) { p.hist.push([now, p.x, p.y, p.z, p.ag]); if (p.hist.length > 14) p.hist.shift(); e.push([p.id, f2(p.x), f2(p.y), f2(p.z), f2(p.r), f2(p.pit), (p.ag ? 1 : 0) | (p.mov ? 2 : 0) | (p.rec ? 4 : 0) | (now - p.nasceu < 1500 && this.cfg.modo === 'volta' ? 8 : 0), this.naMao(p)]); } this.all({ t: 's', e, g: (this.gr || []).map(g => [g.id, f2(g.x), f2(g.y), f2(g.z)]) });
  }
  // tiros: cada bago é uma direção; o alvo é conferido na posição que quem atirou estava vendo
  atira(p, o, ds, now, lag = 0) {
    const a = this.naMao(p), A = ARMAS[a]; p.mun[p.mao]--; p.tt = now; p.nasceu = 0; const fim = [], total = new Map();
    for (const d of ds) { let t = Math.min(120, rayWorld(o, d, this.S)), al = null, pt; for (const q of this.vivos(1 - p.time)) { if (now - q.nasceu < 1500 && this.cfg.modo === 'volta') continue; let c = q; if (lag) { const h = q.hist.findLast(h => h[0] <= now - lag); if (h) c = { x: h[1], y: h[2], z: h[3], ag: h[4] }; } const k = acerta(o, d, c); if (k && k.t < t) { t = k.t; al = q; pt = k.parte; } } const vale = al && (this.cfg.dano !== 'cabeca' || pt === 'cab'); fim.push([f2(o.x + d.x * t), f2(o.y + d.y * t), f2(o.z + d.z * t), al ? 1 : 0]); if (vale) { const s = total.get(al) || { d: 0, c: false }; s.d += dano(a, pt, t); s.c ||= pt === 'cab'; total.set(al, s); } }
    this.all({ t: 'tiro', id: p.id, a, e: fim }, p.bot ? null : p); for (const [q, s] of total) this.fere(q, s.d, p, a, s.c); if (p.mun[p.mao] <= 0) this.recarrega(p, now);
  }
  corta(p, r, now, lag) {
    p.tt = now; p.nasceu = 0; let m = null; for (const q of this.vivos(1 - p.time)) { if (now - q.nasceu < 1500 && this.cfg.modo === 'volta') continue; const h = q.hist.findLast(h => h[0] <= now - lag), c = h ? { x: h[1], y: h[2], z: h[3], r: q.r } : q, k = facada(p, r, c, this.S), l = Math.hypot(c.x - p.x, c.z - p.z); if (k && (!m || l < m.l)) m = { q, k, l }; }
    this.all({ t: 'faca', id: p.id, h: m ? 1 : 0 }); if (m) this.fere(m.q, m.k === 2 ? ARMAS.faca.costas : ARMAS.faca.dano, p, 'faca', false, m.k === 2);
  }
  recarrega(p, now) { const A = ARMAS[this.naMao(p)]; if (A.corte || p.rec || p.mun[p.mao] >= A.pente) return; p.rec = now + A.recarga * 1000 / FAST; this.send(p, { t: 'rec', s: A.recarga }); }
  fere(q, d, de, a, cab, costas) {
    if (!q.vivo || this.phase !== 'play') return; q.hp -= d; const morto = q.hp <= 0; if (de !== q && !de.bot) this.send(de, { t: 'acertou', m: morto ? 1 : 0, c: cab ? 1 : 0, d: Math.round(d) }); if (!q.bot) this.send(q, { t: 'dano', hp: Math.max(0, Math.ceil(q.hp)), x: f2(de.x), z: f2(de.z) }); if (q.bot && !q.ia.alvo && de !== q) { q.ia.olha = Math.atan2(de.x - q.x, de.z - q.z); q.ia.vira = Date.now() + 1500; } if (!morto) return;
    q.hp = 0; q.vivo = false; q.d++; q.rec = 0; q.volta = Date.now() + F.troca * 1000 / FAST; if (de !== q) { de.k++; de.kr++; de.gain++; if (this.cfg.modo === 'volta') this.placar[de.time]++; } this.all({ t: 'morte', id: q.id, por: de.id, a, c: cab ? 1 : 0, k: costas ? 1 : 0, p: this.placar }); this.info();
  }
  explode(g, now) { this.all({ t: 'bum', p: [f2(g.x), f2(g.y), f2(g.z)] }); for (const q of this.vivos()) { if (q.time === g.de.time && q !== g.de) continue; const c = { x: q.x, y: q.y + altura(q) * .6, z: q.z }, l = Math.hypot(c.x - g.x, c.y - g.y, c.z - g.z); if (l > F.raioG) continue; const d = { x: (c.x - g.x) / l, y: (c.y - g.y) / l, z: (c.z - g.z) / l }; if (l > .6 && rayWorld({ x: g.x, y: g.y + .1, z: g.z }, d, this.S) < l - .4) continue; this.fere(q, 115 * (1 - l / F.raioG) * (q === g.de ? .6 : 1), g.de, 'granada'); } }
  joga(p, d) { p.gran = 0; const v = 15; this.gr.push({ id: ++this.idg, de: p, x: p.x + d.x * .5, y: p.y + altura(p) - .15, z: p.z + d.z * .5, vx: d.x * v, vy: d.y * v + 2.6, vz: d.z * v, t: 1.7 }); if (!p.bot) this.send(p, this.eu(p)); }
  confere() { if (this.phase !== 'play') return; const a = this.vivos(0).length, b = this.vivos(1).length; if (a && b) return; this.vence(a ? 0 : b ? 1 : -1, 'O time adversário foi todo eliminado.'); }
  vence(t, txt) { if (t >= 0 && this.cfg.modo !== 'volta') this.placar[t]++; if (this.cfg.modo === 'volta' || Math.max(...this.placar) >= this.cfg.alvo) this.acabou = true; this.acabar(t < 0 ? 'Empate!' : `Time ${TIMES[t]} venceu${this.cfg.modo === 'volta' || this.acabou ? ' a partida' : ' a rodada'}!`, txt, { placar: this.placar, vence: t }); }
  tempo() { if (this.cfg.modo === 'volta') { const [a, b] = this.placar; return this.vence(a === b ? -1 : a > b ? 0 : 1, `Eliminações: Laranja ${a}, Azul ${b}.`); } const a = this.vivos(0), b = this.vivos(1), s = l => l.reduce((n, p) => n + p.hp, 0); const t = a.length !== b.length ? (a.length > b.length ? 0 : 1) : Math.abs(s(a) - s(b)) < 1 ? -1 : s(a) > s(b) ? 0 : 1; this.vence(t, 'O tempo acabou. Vence quem tem mais gente de pé, depois mais vida.'); }
  resumo(p) { return `Time ${TIMES[p.time]}, ${p.k} eliminações e ${p.d} quedas`; }
  final() { const [a, b] = this.placar, v = a === b ? 'Empate!' : `Time ${TIMES[a > b ? 0 : 1]} venceu por ${Math.max(a, b)} a ${Math.min(a, b)}!`; return this.players.map(p => ({ name: p.name, color: p.color, score: p.score, vence: v })).sort((x, y) => y.score - x.score); }
  saiu(p) { p.vivo = false; if (this.cfg.modo !== 'volta') this.confere(); }
  msg(p, m, now) {
    if (m.t === 'classe' && PRINCIPAIS.includes(m.a)) { p.arma = m.a; if (p.vivo && this.phase === 'prep') { p.usa = m.a; p.mun = [ARMAS[m.a].pente, ARMAS.pistola.pente]; p.rec = 0; } return this.send(p, this.eu(p)); }
    if (!p.vivo || (this.phase !== 'play' && !(this.phase === 'end' && m.t === 'm'))) return;
    if (m.t === 'm' && nums(m.p, 6)) { const [x, y, z, r, pit, fl] = m.p, d = Math.hypot(x - p.x, z - p.z); p.cota = Math.min(4, p.cota + (now - p.visto) / 1000 * F.anda * 1.1 * 1.25); p.visto = now; const [x0, x1, z0, z1] = this.M.area; if (d > p.cota || x < x0 || x > x1 || z < z0 || z > z1 || y < -.1 || y > 8) return this.send(p, { t: 'fix', p: [p.x, p.y, p.z] }); p.cota -= d; Object.assign(p, { x, y, z, r, pit: clamp(pit, -1.55, 1.55), ag: fl & 1, mov: fl & 2 }); if (num(m.l)) p.lag = clamp(m.l, 0, 420); }
    else if (m.t === 'tiro' && nums(m.o, 3) && Array.isArray(m.d)) { const A = ARMAS[this.naMao(p)]; if (A.corte || p.rec || p.mun[p.mao] < 1 || now - p.tt < A.cad * .7 / FAST || m.d.length !== (A.bagos || 1) || !m.d.every(d => nums(d, 3))) return; const o = { x: m.o[0], y: m.o[1], z: m.o[2] }; if (Math.hypot(o.x - p.x, o.z - p.z) > 1.6 || Math.abs(o.y - p.y - 1.4) > 1.3) return; this.atira(p, o, m.d.map(d => { const l = Math.hypot(...d) || 1; return { x: d[0] / l, y: d[1] / l, z: d[2] / l }; }), now, p.lag); }
    else if (m.t === 'faca' && p.mao === 2 && num(m.r) && now - p.tt >= ARMAS.faca.cad * .8 / FAST) this.corta(p, m.r, now, p.lag); else if (m.t === 'rec') this.recarrega(p, now); else if (m.t === 'mao') { p.mao = [0, 1, 2].includes(m.i) ? m.i : 0; p.rec = 0; p.tt = now - 1e4; } else if (m.t === 'gran' && p.gran && nums(m.d, 3)) { const l = Math.hypot(...m.d) || 1; this.joga(p, { x: m.d[0] / l, y: m.d[1] / l, z: m.d[2] / l }); }
  }
  /* ----- robôs ----- */
  ve(p, q) { const o = { x: p.x, y: p.y + altura(p) - .15, z: p.z }; for (const h of [altura(q) - .2, altura(q) * .55]) { const d = { x: q.x - o.x, y: q.y + h - o.y, z: q.z - o.z }, l = Math.hypot(d.x, d.y, d.z); d.x /= l; d.y /= l; d.z /= l; if (rayWorld(o, d, this.S) > l - .3) return h; } return 0; }
  robo(p, dt, now) {
    const I = p.ia, N = NIVEL[this.cfg.nivel], a = this.naMao(p), A = ARMAS[a]; let vx = 0, vz = 0;
    if (now > (I.busca || 0)) { I.busca = now + 130 / FAST; let m = null; for (const q of this.vivos(1 - p.time)) { const l = Math.hypot(q.x - p.x, q.z - p.z), an = Math.abs(giro(Math.atan2(q.x - p.x, q.z - p.z) - p.r)); if (an > 1.15 && q !== I.alvo && now - q.tt > 600) continue; const h = this.ve(p, q); if (h && (!m || l < m.l)) m = { q, l, h }; } if (m) { if (I.alvo !== m.q) { I.alvo = m.q; I.reag = now + rnd(...N.r) * 1000 / FAST; I.erra = 1; } I.h = m.h; I.sumiu = 0; } else if (I.alvo) { I.sumiu ||= now; if (now - I.sumiu > 700 / FAST || !I.alvo.vivo) I.alvo = null; } }
    if (I.alvo?.vivo && !I.sumiu) {
      const q = I.alvo, l = Math.hypot(q.x - p.x, q.z - p.z), r = Math.atan2(q.x - p.x, q.z - p.z), e = giro(r - p.r); p.r = giro(p.r + clamp(e, -7 * dt, 7 * dt)); p.pit = Math.atan2(q.y + I.h - p.y - altura(p) + .15, l); I.erra = Math.max(.35, I.erra - dt * .5);
      if ((I.tl -= dt) < 0) { I.tl = rnd(.35, 1.1); I.lado = pick([-1, 1, 0]); p.ag = l > 18 && Math.random() < .25 ? 1 : 0; } if (a !== 'luneta' || now < I.reag) { vx = Math.cos(p.r) * I.lado; vz = -Math.sin(p.r) * I.lado; } if (a === 'escopeta' && l > 9) { vx += Math.sin(p.r) * 1.2; vz += Math.cos(p.r) * 1.2; }
      if (p.gran && l > 11 && l < 24 && Math.random() < dt * .14) this.joga(p, dirDe(p.r + rnd(-.06, .06), p.pit + l * .012));
      if (now > I.reag && !p.rec && p.mun[p.mao] > 0 && Math.abs(e) < .2 && now - p.tt > (A.cad + (A.auto ? 0 : 130)) / FAST && now > (I.pausa || 0)) { const s = N.e * I.erra * (a === 'luneta' ? .55 : 1) * (1 + (p.mov ? .4 : 0)), o = { x: p.x, y: p.y + altura(p) - .15, z: p.z }, al = { x: q.x, y: q.y + I.h - (this.cfg.dano === 'cabeca' || Math.random() < { facil: .08, normal: .18, dificil: .35 }[this.cfg.nivel] ? 0 : I.h > 1 ? .5 : .12), z: q.z }, r0 = Math.atan2(al.x - o.x, al.z - o.z) + (rnd(-1, 1) + rnd(-1, 1)) * s, p0 = Math.atan2(al.y - o.y, l) + (rnd(-1, 1) + rnd(-1, 1)) * s * .8; this.atira(p, o, Array.from({ length: A.bagos || 1 }, () => dirDe(r0 + (A.bagos ? rnd(-.05, .05) : 0), p0 + (A.bagos ? rnd(-.05, .05) : 0))), now); I.raj = (I.raj || 0) + 1; if (I.raj > 3 + Math.random() * 6) { I.raj = 0; I.pausa = now + rnd(250, 600) / FAST; } }
    } else {
      p.ag = 0; p.pit *= .9; if (p.mun[p.mao] < A.pente * .45) this.recarrega(p, now); if (I.vira > now) p.r = giro(p.r + clamp(giro(I.olha - p.r), -6 * dt, 6 * dt));
      else if (I.t > 0) { I.t -= dt; const r = (p.time ? -1 : 1) * Math.PI / 2 + Math.sin(now / 900 + p.id) * .3; p.r = giro(p.r + clamp(giro(r - p.r), -4 * dt, 4 * dt)); }
      else { const P = this.nav.pontos; if (!I.rota.length) { let de = 0, m = 1e9; P.forEach((q, i) => { if (Math.abs(q.y - p.y) > .7) return; const l = Math.hypot(q.x - p.x, q.z - p.z); if (l < m && l < 9 && !this.bate(p, q)) { m = l; de = i; } }); const L = P.map((q, i) => i).filter(i => i !== de && (P[i].l !== p.time ? Math.random() < .8 : P[i].ab && Math.random() < .45)), w = P.map(() => rnd(.6, 1.9)); I.rota = [...(m > .5 ? [de] : []), ...this.nav.rota(de, pick(L.length ? L : [de ? 0 : 1]), i => w[i])]; I.preso = 0; }
        const q = P[I.rota[0]]; if (q) { const l = Math.hypot(q.x - p.x, q.z - p.z), r = Math.atan2(q.x - p.x, q.z - p.z); p.r = giro(p.r + clamp(giro(r - p.r), -6 * dt, 6 * dt)); vx = Math.sin(r); vz = Math.cos(r); if (l < .45) { I.rota.shift(); for (let k = 0; k < 4 && I.rota.length > 1; k++) { const w = P[I.rota[1]], v = P[I.rota[0]]; if (Math.abs(v.y - p.y) > .05 || Math.abs(w.y - p.y) > .05 || this.bate(p, w)) break; I.rota.shift(); } if (!I.rota.length || (q.ab && Math.random() < .35)) I.t = rnd(.4, q.ab ? 3 : 1.2); } } }
    }
    const l = Math.hypot(vx, vz), v = F.anda * A.v * (p.ag ? .45 : 1) * (I.alvo ? .62 : .9), ax = p.x, az = p.z; p.mov = l > .1 ? 2 : 0; move(p, l ? vx / l * v : 0, l ? vz / l * v : 0, dt, F.corpo, this.S); if (l && Math.hypot(p.x - ax, p.z - az) < v * dt * .3) { I.preso = (I.preso || 0) + dt; if (I.preso > .5) { if (p.ground && Math.random() < .4) p.vy = F.pulo; I.rota = []; I.preso = 0; I.lado *= -1; } } else I.preso = 0;
  }
  bate(a, q) { const d = Math.hypot(q.x - a.x, q.z - a.z), n = Math.ceil(d / .4); for (let i = 1; i <= n; i++) if (blocked({ x: a.x + (q.x - a.x) * i / n, y: a.y, z: a.z + (q.z - a.z) * i / n }, F.corpo, this.S)) return true; return false; }
}
