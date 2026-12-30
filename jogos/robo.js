// Quem é o Robô?: humanos disfarçados entre robôs de verdade.
import { Sala, nums, num, clamp, pick, rnd, f2 } from './salas.js';
import { RB, postos } from '../public/shared/robo.js';
import { Nav } from '../public/shared/nav.js';
import { MAPS, buildMap } from '../public/shared/world.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Robo extends Sala {
  static cfg = { bots: true, mapa: 'sorteio' }; static opcoes = { mapa: ['sorteio', ...Object.keys(MAPS)] };
  total() { return 3; }
  preparar() {
    this.mapa = this.cfg.mapa === 'sorteio' ? this.sorteia('m', Object.keys(MAPS)) : this.cfg.mapa; this.seed = Math.random() * 1e9 | 0; const w = this.W = buildMap(this.mapa, this.seed); this.duracao = RB.tempo;
    this.nav = new Nav(w.def.w, w.def.d, w.solids); this.P = postos(w.props, this.nav); for (const p of this.P) p.D = this.nav.campo(p.x, p.z); this.ents = []; let id = 1 + (Math.random() * 300 | 0);
    const novo = () => { let q; for (let i = 0; i < 40; i++) { q = this.nav.sorteia(); if (!this.ents.some(e => dist(e, q) < 1)) break; } const e = { id: id += 1 + (Math.random() * 3 | 0), x: q.x, z: q.z, r: rnd(6.28), a: 0, t: rnd(3), vivo: true }; this.ents.push(e); return e; };
    for (let i = 0; i < RB.comuns; i++) novo();
    for (const p of this.players) { const e = novo(); e.p = p; const l = this.P.slice().sort(() => Math.random() - .5).slice(0, RB.tarefas); Object.assign(p, { e, vivo: true, pal: RB.palpites, bat: 100, faisca: 0, tar: l.map(s => ({ s, ok: false })), prog: 0, pegou: 0, cota: 3, visto: Date.now(), fim: false }); }
    this.ents.sort(() => Math.random() - .5); return 5;
  }
  rodada(p) { return { mapa: this.mapa, seed: this.seed, eu: p.spec ? null : p.e.id, pos: p.spec ? null : [p.e.x, p.e.z, p.e.r], hum: this.vivos().length, robos: RB.comuns, tarefa: RB.tarefa }; }
  sincroniza(p) { this.estado(p); }
  vivos() { return this.players.filter(p => p.vivo && !p.spec); }
  estado(p) { if (!p.bot && !p.spec) this.send(p, { t: 'eu', vivo: p.vivo, pal: p.pal, bat: Math.round(p.bat), prog: f2(p.prog / RB.tarefa), tar: p.tar.map(t => [t.s.nome, t.ok ? 1 : 0, f2(t.s.x), f2(t.s.z), f2(t.s.px), f2(t.s.pz), f2(t.s.py)]) }); }
  resumo(p) { return `${p.tar?.filter(t => t.ok).length || 0} de ${RB.tarefas} tarefas${p.vivo ? '' : ', desmascarado'}`; }

  decide(e) {
    e.D = null; if (Math.random() < .22) { e.a = 0; e.t = rnd(.6, 3.5); e.giro = e.r + rnd(-1.5, 1.5); return; }
    let s = pick(this.P); if (e.p && this.left() < (RB.tempo - 35) * 1000 && Math.random() < .22) { const f = e.p.tar.filter(t => !t.ok); if (f.length) s = pick(f).s; } if (Math.random() < .2) { const q = this.nav.sorteia(); e.D = this.nav.campo(q.x, q.z); e.posto = null; } else { e.D = s.D; e.posto = s; } e.a = 1; e.t = 25;
  }
  move(e, dt) {
    if (e.zonzo > 0) { e.zonzo -= dt; e.a = 5; if (e.zonzo <= 0) { e.a = 0; e.t = .5; e.D = null; } return; }
    if (e.D) {
      const q = this.nav.rumo(e.D, e.x, e.z), k = this.nav.cel(e.x, e.z), fim = !q || e.D[k] === 0 || (e.D[k] > 0 && e.D[k] < 2 && dist(q, e) < .08); e.t -= dt;
      if (fim || e.t < 0) { e.D = null; if (e.posto && dist(e, e.posto) < .8) { e.a = 2; e.giro = e.posto.r; e.t = rnd(3, 6.5); if (e.p) e.t = Math.max(e.t, RB.tarefa + .3); } else { e.a = 0; e.t = rnd(.5, 2.5); } }
      else { const d = dist(q, e) || 1, g = Math.atan2(q.x - e.x, q.z - e.z), c = Math.cos(g - e.r), s = RB.anda * dt; e.giro = g; if (c > .25) { const nx = e.x + (q.x - e.x) / d * Math.min(s, d), nz = e.z + (q.z - e.z) / d * Math.min(s, d); if (this.ents.some(o => o !== e && o.vivo && Math.hypot(o.x - nx, o.z - nz) < .5 && Math.hypot(o.x - nx, o.z - nz) < dist(o, e))) { e.preso = (e.preso || 0) + dt; if (e.preso < .7) { e.a = 0; return; } } else e.preso = 0; e.a = 1; e.x = nx; e.z = nz; } }
    } else if ((e.t -= dt) < 0) this.decide(e);
    if (e.giro != null) { const g = Math.atan2(Math.sin(e.giro - e.r), Math.cos(e.giro - e.r)); e.r += clamp(g, -6 * dt, 6 * dt); }
  }
  passo(dt, now) {
    for (const e of this.ents) if (e.vivo && (!e.p || e.p.bot) && this.phase !== 'end') { this.move(e, dt); if (e.p && this.phase === 'play') this.ia(e.p, dt, now); }
    if (this.phase === 'play') for (const p of this.vivos()) {
      const e = p.e; if (!p.bot) { p.bat = clamp(p.bat + (e.a === 3 ? -24 : 5) * dt, 0, 100); if (p.bat <= 0 && !(p.faisca > now)) { p.faisca = now + 5000; p.bat = 12; this.aviso('Bateria no fim: seu disfarce está soltando faísca!', p); } }
      const t = e.a === 2 && p.tar.find(t => !t.ok && dist(t.s, e) < 1); if (t) { if (p.atual !== t) { p.atual = t; p.prog = 0; } p.prog += dt; if (p.prog >= RB.tarefa) { t.ok = true; p.prog = 0; p.gain += 30; this.aviso(`${t.s.nome}: feito! +30`, p); this.estado(p); if (p.tar.every(t => t.ok)) { p.gain += 100; return this.acabar(`${p.name} terminou as tarefas`, 'Ninguém percebeu que era gente.', { hum: this.quem() }); } } } else p.prog = Math.max(0, p.prog - dt * 2);
      if (!p.bot && (p.n = (p.n || 0) + 1) % 3 === 0) this.estado(p);
    }
    this.all({ t: 's', e: this.ents.filter(e => e.vivo).map(e => [e.id, f2(e.x), 0, f2(e.z), f2(e.r), e.a, e.p?.faisca > now ? 1 : 0]) });
  }
  quem() { return this.players.filter(p => p.e).map(p => [p.e.id, p.id]); }
  ia(p, dt, now) { // robô-agente: desconfia de quem corre, solta faísca ou anda estranho
    if ((p.iaT = (p.iaT ?? rnd(8, 14)) - dt) > 0) return; p.iaT = rnd(1.2, 2.2); if (p.pal < 1) return; const e = p.e;
    for (const o of this.vivos()) if (o !== p && dist(o.e, e) < RB.alcance) { const s = (o.faisca > now ? .7 : 0) + (o.e.a === 3 ? .5 : 0) + .05; if (Math.random() < s) return this.pega(p, o.e, now); }
    if (Math.random() < .012) { const o = this.ents.find(o => o !== e && o.vivo && !o.p && dist(o, e) < RB.alcance); if (o) this.pega(p, o, now); }
  }
  pega(p, o, now) {
    p.pegou = now; if (o.p) { const v = o.p; v.vivo = false; o.vivo = false; p.gain += 100; this.all({ t: 'mascara', id: o.id, quem: v.id, por: p.id, x: f2(o.x), z: f2(o.z), r: f2(o.r) }); this.aviso(`${v.name} foi desmascarado!`); this.estado(v); this.all({ t: 'conta', a: this.vivos().length }); this.confere(); }
    else { p.pal--; p.faisca = now + 4000; o.zonzo = 2; o.D = null; this.all({ t: 'erro', id: o.id }); this.aviso('Era robô mesmo! Você ficou soltando faísca', p); this.estado(p); }
  }
  confere() { const v = this.vivos(); if (this.phase === 'play' && v.length <= 1) { if (v[0]) v[0].gain += 100; this.acabar(v[0] ? `${v[0].name} é o último humano` : 'Só sobraram robôs', 'Todos os outros foram desmascarados.', { hum: this.quem() }); } }
  tempo() { for (const p of this.vivos()) p.gain += 25; this.acabar('Fim do expediente!', 'O tempo acabou e ainda tem gente disfarçada.', { hum: this.quem() }); }
  saiu(p) { if (p.e) p.e.p = null; p.vivo = false; this.all({ t: 'conta', a: this.vivos().length }); this.confere(); }
  msg(p, m, now) {
    const e = p.e; if (!p.vivo || this.phase === 'end') return;
    if (m.t === 'm' && nums(m.p, 4)) { const [x, z, r, a] = m.p, d = Math.hypot(x - e.x, z - e.z), D = this.W.def; p.cota = Math.min(3, p.cota + (now - p.visto) / 1000 * RB.corre * 1.25); p.visto = now; if (d > p.cota || Math.abs(x) > D.w / 2 || Math.abs(z) > D.d / 2) return this.send(p, { t: 'fix', p: [e.x, e.z] }); p.cota -= d; Object.assign(e, { x, z, r, a: [0, 1, 2, 3].includes(a) ? a : 0 }); }
    else if (m.t === 'pega' && this.phase === 'play' && p.pal > 0 && now - p.pegou > 1200) { const o = this.ents.find(o => o.id === m.id && o.vivo && o !== e); if (o && dist(o, e) < RB.alcance + .7 && !(o.zonzo > 0)) this.pega(p, o, now); }
  }
}
