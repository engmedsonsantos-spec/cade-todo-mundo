// GP do Escritório: corrida de 8 karts com itens.
import { Sala, nums, clamp, pick, rnd, f2, FAST } from './salas.js';
import { GP, PISTAS, Pista, largaKart, passoKart, empurra } from '../public/shared/gp.js';
export class Gp extends Sala {
  static cfg = { bots: true, pista: 'copa3', voltas: 3 }; static opcoes = { pista: ['copa3', ...Object.keys(PISTAS)], voltas: [3, 5] }; static lugares = 8; static hz = 20; static fim = 10;
  total() { return this.cfg.pista === 'copa3' ? 3 : 1; }
  preparar() {
    this.pid = this.cfg.pista === 'copa3' ? this.sorteia('p', Object.keys(PISTAS)) : this.cfg.pista; this.P = new Pista(this.pid); this.duracao = 100 * this.cfg.voltas; this.chegou = []; this.cx = this.P.caixas.map(c => ({ ...this.P.em(c.i, c.o), t: 0 })); this.po = this.P.pocas.map((c, i) => ({ id: i, ...this.P.em(c.i, c.o), fixa: true })); this.idp = 100; this.bo = [];
    const ordem = this.round > 1 ? this.players.slice().sort((a, b) => b.score - a.score) : this.players.slice().sort((a, b) => (a.bot ? 0 : 1) - (b.bot ? 0 : 1) || Math.random() - .5); ordem.forEach((p, n) => { p.k = largaKart(this.P, n); p.tempo = 0; p.pos = n + 1; p.cp = 0; p.visto = Date.now(); p.ia = { o: rnd(-3, 3), t: 0, h: rnd(.9, .985), it: 0 }; p.colada = 0; }); return 5;
  }
  rodada(p) { return { pista: this.pid, voltas: this.cfg.voltas, eu: p.k ? [p.k.x, p.k.y, p.k.z, p.k.r, p.k.prog] : null, passou: this.phase === 'play' ? Date.now() - this.t0 : 0, pocas: this.po.filter(q => !q.fixa).map(q => [q.id, f2(q.x), f2(q.y), f2(q.z)]), item: p.k?.item || null, chegou: this.chegou.map(q => q.id) }; }
  jogar() { this.t0 = Date.now(); } corre(p) { return p.k && !p.tempo; }
  passo(dt, now) {
    if (this.phase === 'play') {
      const n = Math.max(1, Math.ceil(dt / .03)), vivos = this.players.filter(p => p.k), hum = vivos.filter(p => !p.bot), melhor = Math.max(...(hum.length ? hum : vivos).map(p => p.k.prog));
      for (let s = 0; s < n; s++) for (const p of vivos) if (p.bot || p.tempo) { passoKart(p.k, this.ia(p, dt / n, now), dt / n, this.P, p.bot && !p.tempo ? clamp(p.ia.h + (melhor - p.k.prog) * .0016, .8, 1.06) * (now < p.colada ? .8 : 1) : .7); if (p.bot) for (const q of vivos) if (q !== p) empurra(p.k, q.k); }
      vivos.sort((a, b) => (a.tempo || 1e12) - (b.tempo || 1e12) || b.k.prog - a.k.prog).forEach((p, i) => { p.pos = i + 1; });
      for (const p of vivos) if (this.corre(p)) {
        for (let i = 0; i < this.cx.length; i++) { const c = this.cx[i]; if (now > c.t && Math.hypot(c.x - p.k.x, c.z - p.k.z) < 1.5 && p.k.y - c.y < 1.6) { c.t = now + 4000 / FAST; this.all({ t: 'cx', i, id: p.id }); if (!p.k.item) { p.k.item = this.sorteiaItem(p.pos, vivos.length); this.send(p, { t: 'item', i: p.k.item }); p.ia.it = now + rnd(900, 3500) / FAST; } } }
        if (p.bot && !p.k.ar && !p.k.gira) { const q = this.po.find(q => Math.hypot(q.x - p.k.x, q.z - p.k.z) < 1.35 && Math.abs(q.y - p.k.y) < 1); if (q && now - (p.esc || 0) > 2500) { p.esc = now; if (Math.random() < (q.fixa ? .25 : .7)) { this.roda(p); if (!q.fixa) this.secou(q); } } if (p.k.item && now > p.ia.it) this.usa(p, now); }
        if (p.k.prog >= this.P.N * this.cfg.voltas) { p.tempo = Math.max(1, (now - this.t0) * FAST); this.chegou.push(p); this.all({ t: 'fim1', id: p.id, pos: this.chegou.length, tempo: Math.round(p.tempo) }); if (this.chegou.length === 1) this.until = Math.min(this.until, now + 45000 / FAST); }
      }
      this.bo = this.bo.filter(b => { b.vida -= dt; b.prog += GP.bola * dt / this.P.passo; const a = b.alvo; if (a && this.corre(a)) b.o += clamp(a.k.o - b.o, -7 * dt, 7 * dt); const q = this.P.em(Math.round(b.prog), b.o); Object.assign(b, { x: q.x, y: q.y, z: q.z }); const h = vivos.find(p => p !== b.de && this.corre(p) && !p.k.ar && Math.abs(p.k.prog - b.prog) < 1.8 && Math.abs(p.k.o - b.o) < 1.2); if (h) { this.roda(h, b.de); return false; } return b.vida > 0; });
      const corre = vivos.filter(p => this.corre(p)); if (!corre.length || (hum.length && !corre.some(p => !p.bot))) { if (!this.acabou) { this.acabou = now + 1800 / FAST; } else if (now > this.acabou) { this.acabou = 0; return this.tempo(); } } else this.acabou = 0;
    }
    this.all({ t: 's', e: this.players.filter(p => p.k).map(p => { const k = p.k; return [p.id, f2(k.x), f2(k.y), f2(k.z), f2(k.r), f2(k.v), (k.tb > 0 ? 1 : 0) | (k.gira > 0 ? 2 : 0) | (k.der > 0 ? 4 : 0) | (k.der < 0 ? 8 : 0), Math.round(k.prog), p.pos]; }), b: this.bo.map(b => [b.id, f2(b.x), f2(b.y), f2(b.z)]) });
  }
  sorteiaItem(pos, n) { const u = n > 1 ? (pos - 1) / (n - 1) : 0, w = { turbo: .15 + u * .85, bolinha: .55, poca: .75 - u * .65, postit: .1 + u * .35 }; let r = Math.random() * Object.values(w).reduce((a, b) => a + b); for (const k in w) if ((r -= w[k]) < 0) return k; return 'turbo'; }
  usa(p, now) {
    const i = p.k.item; if (!i) return; p.k.item = null; const frente = this.players.filter(q => q !== p && this.corre(q) && q.pos < p.pos).sort((a, b) => b.pos - a.pos)[0];
    if (i === 'turbo') { p.k.tb = 1.7; } else if (i === 'poca') { const q = { id: ++this.idp, x: p.k.x - Math.sin(p.k.r) * 2.6, y: p.k.y, z: p.k.z - Math.cos(p.k.r) * 2.6 }; this.po.push(q); this.all({ t: 'poca', q: [q.id, f2(q.x), f2(q.y), f2(q.z)] }); const s = this.po.filter(q => !q.fixa); if (s.length > 14) this.secou(s[0]); }
    else if (i === 'bolinha') this.bo.push({ id: ++this.idp, de: p, alvo: frente, prog: p.k.prog + 2.5, o: p.k.o, vida: 6 }); else { const a = this.players.filter(q => q !== p && this.corre(q)).sort((a, b) => (a.bot ? 1 : 0) - (b.bot ? 1 : 0) || a.pos - b.pos).find(q => q.pos < p.pos) || frente || this.players.find(q => q !== p && this.corre(q)); if (a) { a.colada = now + 4500 / FAST; this.send(a, { t: 'postit', de: p.name }); if (!p.bot) this.aviso(`Post-it na cara de ${a.name}!`, p); } }
    this.all({ t: 'usou', id: p.id, i });
  }
  secou(q) { this.po = this.po.filter(o => o !== q); this.all({ t: 'secou', id: q.id }); }
  roda(p, de) { if (p.k.gira > 0) return; p.k.gira = 1.1; this.all({ t: 'roda', id: p.id, de: de?.id }); if (de && !de.bot) this.aviso(`Acertou ${p.name}!`, de); }
  ia(p, dt, now) {
    const k = p.k, I = p.ia, P = this.P; I.t -= dt; if (I.t < 0) { I.t = rnd(.8, 2.4); I.o = clamp(I.o + rnd(-2.6, 2.6), -3.6, 3.6); const f = P.turbos.concat(P.caixas).filter(c => { let d = c.i - k.i; if (d < 0) d += P.N; return d > 10 && d < 34; }); if (f.length && Math.random() < .75) I.o = pick(f).o; }
    const d = 6 + Math.max(0, k.v) * .42, q = P.em(k.i + Math.round(d), I.o), e = Math.atan2(q.x - k.x, q.z - k.z) - k.r, a = Math.atan2(Math.sin(e), Math.cos(e)), c = P.p[(k.i + 16) % P.N].r - P.p[k.i].r, cv = Math.abs(Math.atan2(Math.sin(c), Math.cos(c))); return { f: Math.abs(a) > 1 && k.v > 9 ? -1 : 1, s: clamp(-a * 2.4, -1, 1), der: cv > .75 && Math.abs(a) > .2 && (k.der || Math.random() < .04) };
  }
  resumo(p) { return p.tempo ? `${p.pos}º, ${(p.tempo / 1000).toFixed(1).replace('.', ',')} s` : `${p.pos}º, não terminou`; }
  tempo() { const l = this.players.filter(p => p.k).sort((a, b) => a.pos - b.pos); l.forEach((p, i) => { p.gain += GP.pontos[i] || 0; }); this.acabar(`${l[0].name} venceu a corrida!`, PISTAS[this.pid].nome); }
  saiu() {}
  msg(p, m, now) {
    if (!p.k || p.tempo || this.phase !== 'play') return; const k = p.k;
    if (m.t === 'm' && nums(m.p, 7)) { const [x, y, z, r, v, prog, fl] = m.p, dt = (now - p.visto) / 1000; p.visto = now; p.cp = Math.min(45, p.cp + dt * 30); if (Math.abs(prog - k.prog) > p.cp + 6 || Math.hypot(x - k.x, z - k.z) > p.cp + 9) return this.send(p, { t: 'fix', p: [k.x, k.y, k.z, k.r, k.prog] }); p.cp -= Math.abs(prog - k.prog); const q = this.P.perto(x, z); Object.assign(k, { x, y, z, r, v: clamp(v, -8, 27), prog, i: q.i, o: q.o, tb: fl & 1 ? .2 : 0, gira: fl & 2 ? .2 : 0, der: fl & 4 ? 1 : fl & 8 ? -1 : 0, ar: !!(fl & 16) }); }
    else if (m.t === 'usa') this.usa(p, now); else if (m.t === 'pisou') { const q = this.po.find(q => q.id === m.id); if (q && Math.hypot(q.x - k.x, q.z - k.z) < 5) { this.all({ t: 'roda', id: p.id }, p); if (!q.fixa) this.secou(q); } }
  }
}
