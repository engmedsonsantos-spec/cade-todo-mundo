// GP do Escritório: corrida de 8 karts com itens.
import { Sala, nums, clamp, pick, rnd, f2, FAST } from './salas.js';
import { GP, PISTAS, Pista, largaKart, passoKart, empurra, vacuo } from '../public/shared/gp.js';
export class Gp extends Sala {
  static cfg = { bots: true, pista: 'copa3', voltas: 3 }; static opcoes = { pista: ['copa3', 'copa5', ...Object.keys(PISTAS)], voltas: [2, 3, 5] }; static lugares = 8; static hz = 20; static fim = 10;
  copa() { return { copa3: 3, copa5: 5 }[this.cfg.pista]; } total() { return this.copa() || 1; }
  preparar() {
    this.pid = this.copa() ? this.sorteia('p', Object.keys(PISTAS)) : this.cfg.pista; this.P = new Pista(this.pid); this.duracao = 60 + Math.round(this.P.L / 9) * this.cfg.voltas; this.chegou = []; this.cx = this.P.caixas.map(c => ({ ...this.P.em(c.i, c.o), t: 0 })); this.po = this.P.pocas.map((c, i) => ({ id: i, ...this.P.em(c.i, c.o), fixa: true, y0: 0 })); this.idp = 100; this.bo = [];
    const ordem = this.round > 1 ? this.players.slice().sort((a, b) => b.score - a.score) : this.players.slice().sort((a, b) => (a.bot ? 0 : 1) - (b.bot ? 0 : 1) || Math.random() - .5); ordem.forEach((p, n) => { p.k = largaKart(this.P, n); p.tempo = 0; p.pos = n + 1; p.cp = 0; p.visto = Date.now(); p.ia = { o: rnd(-3, 3), t: 0, h: rnd(.9, .985), it: 0 }; p.colada = 0; p.ef = {}; p.usos = 0; }); return 5;
  }
  rodada(p) { return { pista: this.pid, voltas: this.cfg.voltas, eu: p.k ? [p.k.x, p.k.y, p.k.z, p.k.r, p.k.prog] : null, passou: this.phase === 'play' ? Date.now() - this.t0 : 0, pocas: this.po.filter(q => !q.fixa).map(q => [q.id, f2(q.x), f2(q.y), f2(q.z), q.cola ? 1 : 0]), item: p.k?.item || null, usos: p.usos || 0, chegou: this.chegou.map(q => q.id) }; }
  jogar() { this.t0 = Date.now(); for (const p of this.players) if (p.bot && p.k && Math.random() < .35) p.k.tb = .8; } corre(p) { return p.k && !p.tempo; }
  passo(dt, now) {
    if (this.phase === 'play') {
      const n = Math.max(1, Math.ceil(dt / .03)), vivos = this.players.filter(p => p.k), hum = vivos.filter(p => !p.bot), melhor = Math.max(...(hum.length ? hum : vivos).map(p => p.k.prog));
      for (let s = 0; s < n; s++) for (const p of vivos) if (p.bot || p.tempo) { passoKart(p.k, this.ia(p, dt / n, now), dt / n, this.P, p.bot && !p.tempo ? clamp(p.ia.h + (melhor - p.k.prog) * .0011, .82, 1.05) * (now < p.colada ? .8 : 1) : .7); if (p.bot) { for (const q of vivos) if (q !== p) empurra(p.k, q.k); if (!p.tempo) vacuo(p.k, vivos.filter(q => q !== p).map(q => q.k), dt / n); } }
      vivos.sort((a, b) => (a.tempo || 1e12) - (b.tempo || 1e12) || b.k.prog - a.k.prog).forEach((p, i) => { p.pos = i + 1; });
      for (const p of vivos) if (this.corre(p)) {
        for (let i = 0; i < this.cx.length; i++) { const c = this.cx[i]; if (now > c.t && Math.hypot(c.x - p.k.x, c.z - p.k.z) < 1.5 && p.k.y - c.y < 1.6) { c.t = now + 4000 / FAST; this.all({ t: 'cx', i, id: p.id }); if (!p.k.item) { p.k.item = this.sorteiaItem(p.pos, vivos.length); p.usos = p.k.item === 'tripla' ? 3 : 1; this.send(p, { t: 'item', i: p.k.item, n: p.usos }); p.ia.it = now + rnd(900, 3500) / FAST; } } }
        if (p.bot && !p.k.ar && !p.k.gira) { const q = this.po.find(q => Math.hypot(q.x - p.k.x, q.z - p.k.z) < 1.35 && Math.abs(q.y - p.k.y) < 1); if (q && q.cola) { if (!this.tem(p, 'energetico', 'escudo')) p.k.grude = Math.max(p.k.grude, .5); } else if (q && now - (p.esc || 0) > 2500) { p.esc = now; if (Math.random() < (q.fixa ? .25 : .7)) { this.roda(p); if (!q.fixa) this.secou(q); } } if (p.k.item && now > p.ia.it) this.usa(p, now); }
        if (p.k.prog >= this.P.N * this.cfg.voltas) { p.tempo = Math.max(1, (now - this.t0) * FAST); this.chegou.push(p); this.all({ t: 'fim1', id: p.id, pos: this.chegou.length, tempo: Math.round(p.tempo) }); if (this.chegou.length === 1) this.until = Math.min(this.until, now + 45000 / FAST); }
      }
      for (const p of vivos) if (this.corre(p) && this.tem(p, 'energetico', 'aviao')) for (const q of vivos) if (q !== p && this.corre(q) && Math.hypot(q.k.x - p.k.x, q.k.z - p.k.z) < 2 && Math.abs(q.k.y - p.k.y) < 1.6) this.roda(q, p);
      this.bo = this.bo.filter(b => { b.vida -= dt; if (b.balao) { b.t += dt; b.prog += 46 * dt / this.P.passo; const q = this.P.em(Math.round(b.prog), b.o); Object.assign(b, { x: q.x, y: q.y + Math.sin(Math.min(1, b.t / b.T) * Math.PI) * 5, z: q.z }); const bate = b.t > .25 && vivos.some(p => p !== b.de && this.corre(p) && Math.hypot(p.k.x - b.x, p.k.z - b.z) < 1.6 && Math.abs(p.k.y - b.y) < 1.8); if (b.t < b.T && !bate) return true; this.all({ t: 'ploc', p: [f2(b.x), f2(q.y), f2(b.z)] }); for (const p of vivos) if (p !== b.de && this.corre(p) && Math.hypot(p.k.x - b.x, p.k.z - b.z) < 5.2 && Math.abs(p.k.y - q.y) < 3) this.roda(p, b.de); return false; }
 b.prog += GP.bola * dt / this.P.passo; const a = b.alvo; if (a && this.corre(a)) b.o += clamp(a.k.o - b.o, -7 * dt, 7 * dt); const q = this.P.em(Math.round(b.prog), b.o); Object.assign(b, { x: q.x, y: q.y, z: q.z }); const h = vivos.find(p => p !== b.de && this.corre(p) && !p.k.ar && Math.abs(p.k.prog - b.prog) < 1.8 && Math.abs(p.k.o - b.o) < 1.2); if (h) { this.roda(h, b.de); return false; } return b.vida > 0; });
      const corre = vivos.filter(p => this.corre(p)); if (!corre.length || (hum.length && !corre.some(p => !p.bot))) { if (!this.acabou) { this.acabou = now + 1800 / FAST; } else if (now > this.acabou) { this.acabou = 0; return this.tempo(); } } else this.acabou = 0;
    }
    this.all({ t: 's', e: this.players.filter(p => p.k).map(p => { const k = p.k; return [p.id, f2(k.x), f2(k.y), f2(k.z), f2(k.r), f2(k.v), (k.tb > 0 ? 1 : 0) | (k.gira > 0 ? 2 : 0) | (k.der > 0 ? 4 : 0) | (k.der < 0 ? 8 : 0) | (k.ar ? 16 : 0) | (this.tem(p, 'escudo') ? 32 : 0) | (this.tem(p, 'energetico') ? 64 : 0) | (this.tem(p, 'mini') ? 128 : 0) | (this.tem(p, 'aviao') ? 256 : 0) | (this.tem(p, 'ima') ? 512 : 0), Math.round(k.prog), p.pos]; }), b: this.bo.map(b => [b.id, f2(b.x), f2(b.y), f2(b.z), b.balao ? 1 : 0]) });
  }
  // efeitos com tempo: o servidor manda e quem dirige aplica no próprio kart
  tem(p, ...l) { const n = Date.now(); return l.some(e => p.ef?.[e] > n); }
  efeito(p, e, seg = GP.dura[e]) { p.ef[e] = seg ? Date.now() + seg * 1000 / FAST : 0; p.k[e] = seg; this.all({ t: 'ef', id: p.id, e, s: seg }); }
  sorteiaItem(pos, n) { // quem está atrás recebe poderes melhores
    const u = n > 1 ? (pos - 1) / (n - 1) : 0, w = { turbo: .3 + u * .4, tripla: u > .3 ? u * .6 : 0, bolinha: .55, balao: .35, poca: .65 - u * .6, cola: .45 - u * .35, postit: .15 + u * .3, escudo: .5 - u * .2, ima: u > 0 ? .3 : 0, energetico: u > .45 ? u * .6 : 0, apagao: u > .55 ? .3 : 0, aviao: u > .7 ? .5 : 0 };
    let r = Math.random() * Object.values(w).reduce((a, b) => a + b); for (const k in w) if ((r -= w[k]) < 0) return k; return 'turbo';
  }
  larga(p, cola) { const q = { id: ++this.idp, x: p.k.x - Math.sin(p.k.r) * (cola ? 3.4 : 2.6), y: p.k.y, z: p.k.z - Math.cos(p.k.r) * (cola ? 3.4 : 2.6), cola }; if (p.k.ar) q.y = this.P.perto(q.x, q.z, p.k.i).a.y; this.po.push(q); this.all({ t: 'poca', q: [q.id, f2(q.x), f2(q.y), f2(q.z), cola ? 1 : 0] }); const s = this.po.filter(q => !q.fixa); if (s.length > 16) this.secou(s[0]); }
  usa(p, now) {
    const i = p.k.item; if (!i) return; if (--p.usos > 0) { p.ia.it = now + rnd(700, 1800) / FAST; this.send(p, { t: 'item', i, n: p.usos }); } else p.k.item = null; const frente = this.players.filter(q => q !== p && this.corre(q) && q.pos < p.pos).sort((a, b) => b.pos - a.pos)[0];
    if (i === 'turbo' || i === 'tripla') p.k.tb = i === 'turbo' ? 1.7 : 1.3; else if (i === 'poca') this.larga(p); else if (i === 'cola') this.larga(p, true); else if (['escudo', 'energetico', 'ima', 'aviao'].includes(i)) this.efeito(p, i);
    else if (i === 'bolinha') this.bo.push({ id: ++this.idp, de: p, alvo: frente, prog: p.k.prog + 2.5, o: p.k.o, vida: 7 }); else if (i === 'balao') { const d = frente ? clamp(frente.k.prog - p.k.prog, 14, 44) - 2 : 0; this.bo.push({ id: ++this.idp, balao: true, de: p, prog: p.k.prog + 2, o: frente ? frente.k.o : p.k.o, t: 0, T: d ? clamp(d / (46 - clamp(frente.k.v, 0, 26)), .35, 1.9) : .8, vida: 5 }); }
    else if (i === 'apagao') { for (const q of this.players) if (q !== p && this.corre(q) && !this.tem(q, 'energetico', 'aviao')) { if (this.tem(q, 'escudo')) this.efeito(q, 'escudo', 0); else this.efeito(q, 'mini'); } this.all({ t: 'apagao', id: p.id }); this.aviso(`${p.name} derrubou a energia!`); }
    else { const a = this.players.filter(q => q !== p && this.corre(q)).sort((a, b) => (a.bot ? 1 : 0) - (b.bot ? 1 : 0) || a.pos - b.pos).find(q => q.pos < p.pos) || frente || this.players.find(q => q !== p && this.corre(q)); if (a) { a.colada = now + 4500 / FAST; this.send(a, { t: 'postit', de: p.name }); if (!p.bot) this.aviso(`Post-it na cara de ${a.name}!`, p); } }
    this.all({ t: 'usou', id: p.id, i });
  }
  secou(q) { this.po = this.po.filter(o => o !== q); this.all({ t: 'secou', id: q.id }); }
  roda(p, de) {
    const now = Date.now(); if (p.k.gira > 0 || now < (p.livre || 0) || this.tem(p, 'energetico', 'aviao')) return; p.livre = now + 2400 / FAST; if (this.tem(p, 'escudo')) { this.efeito(p, 'escudo', 0); this.aviso('O guarda-chuva te salvou!', p); return; }
    p.k.gira = 1.1; this.all({ t: 'roda', id: p.id, de: de?.id }); if (de && !de.bot) this.aviso(`Acertou ${p.name}!`, de);
  }
  ia(p, dt, now) {
    const k = p.k, I = p.ia, P = this.P; I.t -= dt; if (I.t < 0) { I.t = rnd(.8, 2.4); I.o = clamp(I.o + rnd(-3, 3), -4.6, 4.6); const f = P.turbos.concat(P.caixas).filter(c => { let d = c.i - k.i; if (d < 0) d += P.N; return d > 10 && d < 34; }); if (f.length && Math.random() < .75) I.o = pick(f).o; }
    const d = 6 + Math.max(0, k.v) * .5, q = P.em(k.i + Math.round(d), I.o), e = Math.atan2(q.x - k.x, q.z - k.z) - k.r, a = Math.atan2(Math.sin(e), Math.cos(e)), c = P.p[(k.i + 18) % P.N].r - P.p[k.i].r, cv = Math.abs(Math.atan2(Math.sin(c), Math.cos(c))); return { f: Math.abs(a) > 1 && k.v > 9 ? -1 : 1, s: clamp(-a * 2.4, -1, 1), der: cv > .75 && Math.abs(a) > .2 && (k.der || Math.random() < .04) };
  }
  resumo(p) { return p.tempo ? `${p.pos}º, ${(p.tempo / 1000).toFixed(1).replace('.', ',')} s` : `${p.pos}º, não terminou`; }
  tempo() { const l = this.players.filter(p => p.k).sort((a, b) => a.pos - b.pos); l.forEach((p, i) => { p.gain += GP.pontos[i] || 0; }); this.acabar(`${l[0].name} venceu a corrida!`, PISTAS[this.pid].nome); }
  saiu() {}
  msg(p, m, now) {
    if (!p.k || p.tempo || this.phase !== 'play') return; const k = p.k;
    if (m.t === 'm' && nums(m.p, 7)) { const [x, y, z, r, v, prog, fl] = m.p, dt = (now - p.visto) / 1000; p.visto = now; p.cp = Math.min(60, p.cp + dt * 42); if (Math.abs(prog - k.prog) > p.cp + 6 || Math.hypot(x - k.x, z - k.z) > p.cp + 9) return this.send(p, { t: 'fix', p: [k.x, k.y, k.z, k.r, k.prog] }); p.cp -= Math.abs(prog - k.prog); const q = this.P.perto(x, z, null, y); Object.assign(k, { x, y, z, r, d: r, v: clamp(v, -8, 36), prog, i: q.i, o: q.o, tb: fl & 1 ? .2 : 0, gira: fl & 2 ? .2 : 0, mini: this.tem(p, 'mini') ? 1 : 0, der: fl & 4 ? 1 : fl & 8 ? -1 : 0, ar: !!(fl & 16) }); }
    else if (m.t === 'usa') this.usa(p, now); else if (m.t === 'pisou') { const q = this.po.find(q => q.id === m.id); if (q && !q.cola && Math.hypot(q.x - k.x, q.z - k.z) < 6) { if (this.tem(p, 'escudo')) this.efeito(p, 'escudo', 0); else { p.livre = now + 2400 / FAST; this.all({ t: 'roda', id: p.id }, p); } if (!q.fixa) this.secou(q); } }
  }
}
