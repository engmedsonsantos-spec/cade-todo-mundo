// Hora do Rush: corrida de obstáculos e sobrevivência para até 10 pessoas.
import { Sala, nums, num, clamp, pick, rnd, f2, FAST } from './salas.js';
import { R, PISTAS, Mapa, corpo, passo, perigo, cafe, dia, caixaMov, dist, muralha } from '../public/shared/rush.js';
const IDS = Object.keys(PISTAS), de = t => IDS.filter(i => PISTAS[i].tipo === t), TEMPO = 0.95, VOLTA = 4.5; // segundos até a tecla pisada cair
export class Rush extends Sala {
  static humanos = 10; static lugares = 10; static hz = 20; static fim = 7;
  static cfg = { bots: true, vagas: 10, mapa: 'copa', sai: 'sim' }; static opcoes = { vagas: [4, 6, 8, 10], mapa: ['copa', 'corridas', 'arenas', ...IDS], sai: ['sim', 'nao'] };
  lugares() { return this.cfg.vagas; } total() { return this.acabou ? this.round : { copa: 3, corridas: 3, arenas: 3 }[this.cfg.mapa] || 1; }
  start() { this.acabou = false; this.campeao = null; for (const p of this.players) p.fora = false; super.start(); }
  novo(o) { const p = super.novo(o); p.fora = this.round > 0 && this.phase !== 'lobby'; p.dentro = false; return p; }
  copa() { return this.cfg.mapa === 'copa'; } elimina() { return this.copa() && this.cfg.sai === 'sim'; }
  extra(p) { return { fora: !!p.fora, passou: !!p.passou, vivo: !!p.dentro }; }
  escolhe() { const m = this.cfg.mapa; if (m === 'corridas') return this.sorteia('c', de('corrida')); if (m === 'arenas') return this.sorteia('a', de('sobra')); if (m !== 'copa') return m; return this.round === 1 ? this.sorteia('c', de('corrida')) : this.round === 2 ? (Math.random() < .55 ? this.sorteia('a', de('sobra')) : this.sorteia('c', de('corrida'))) : this.sorteia('f', de('final')); }
  preparar() {
    if (this.round === 1) for (const p of this.players) p.fora = false; const L = this.players.filter(p => !p.fora || !this.elimina()); for (const p of this.players) { p.dentro = L.includes(p); p.passou = false; p.lugar = 0; p.prog = 0; p.melhor = -9; p.passouEm = 0; p.seq = 0; p.caiu = false; p.c = null; }
    this.mapa = this.escolhe(); this.seed = 1 + (Math.random() * 1e6 | 0); this.M = new Mapa(this.mapa, this.seed); const n = L.length, ult = this.round >= this.total(); this.quota = this.copa() && !ult ? Math.max(2, Math.min(n - 1, this.round === 1 ? Math.ceil(n * .7) : Math.ceil(n * .6))) : this.M.sobra || (this.copa() && ult) ? 1 : n; this.ordem = []; this.cairam = [];
    this.duracao = this.M.sobra ? 130 : 150; this.t0 = Date.now() + 5000 / FAST; L.sort(() => Math.random() - .5).forEach((p, i) => { const q = this.M.largada(i, n); p.c = corpo(q.x, q.y, q.z, q.r); p.a = 0; p.cota = 4; p.visto = Date.now(); p.hist = 0; p.ia = { h: rnd(.72, .97), wp: 0, alvo: null, pensa: 0, x: 0, z: 1, trav: 0, zz: q.z, m: rnd(-1, 1) }; }); this.nIni = n; return 5;
  }
  T(now = Date.now()) { return (now - this.t0) / 1000 * FAST; }
  rodada(p) { return { mapa: this.mapa, seed: this.seed, k: this.T(), quota: this.quota, np: this.nIni, pos: p.dentro && p.c ? [p.c.x, p.c.y, p.c.z, p.c.r] : null, eu: !!p.dentro && !p.caiu, seq: p.seq || 0, passou: p.passou, elim: this.elimina(), queb: [...this.M.quebradas], tec: this.M.plats.filter(q => q.some < 1e9).map(q => [q.n, q.some, q.dur]) }; }
  jogando() { return this.players.filter(p => p.dentro && !p.passou && !p.caiu); }
  resumo(p) { return !p.dentro ? 'assistiu' : p.lugar ? `${p.lugar}º lugar` : ''; }
  final() { const l = super.final(), c = this.campeao; return c ? [{ name: c.name, color: c.color, score: c.score, vence: `${c.name} é o campeão!` }, ...l.filter(x => x.name !== c.name)] : l; }

  passo(dt, now) {
    const t = this.T(now), M = this.M; if (this.phase === 'end') { this.foto(t); return; }
    if (this.phase === 'play') {
      const n = Math.max(1, Math.ceil(dt / .034)); for (const p of this.jogando()) if (p.bot) for (let i = 0; i < n; i++) this.robo(p, dt / n, t - dt + dt * (i + 1) / n);
      for (const p of this.jogando()) {
        const c = p.c; p.prog = c.z; if (c.quebrou != null) { this.quebra(c.quebrou); c.quebrou = null; }
        if (M.sobra && c.ground) for (const q of M.perto(c.z).plats) if (q.cai && (q.some === Infinity || t > q.some + q.dur) && Math.abs(q.y - c.y) < .1 && Math.abs(c.x - q.x) < q.w / 2 + .1 && Math.abs(c.z - q.z) < q.d / 2 + .1) { q.some = f2(t + TEMPO); q.dur = f2(VOLTA + t * .12); this.all({ t: 'tec', n: q.n, s: q.some, d: q.dur }); }
        if (M.fim != null && c.z > M.fim && Math.abs(c.y - M.fimY) < 3) this.chegou(p); else if (c.y < M.morte(c.z) || c.y < cafe(M, t)) this.caiu(p, t);
      }
    }
    this.foto(t); this.confere();
  }
  foto(t) { const e = []; for (const p of this.players) if (p.dentro && p.c && !p.caiu && !(p.passou && this.M.fim != null && this.T() - p.passouEm > 5)) { const c = p.c; e.push([p.id, f2(c.x), f2(c.y), f2(c.z), f2(c.r), p.bot ? this.anim(c) : p.a]); } this.all({ t: 's', k: Math.round(t * 1000), e }); }
  anim(c) { return c.amass ? 5 : c.tonto ? 4 : c.merg ? 3 : !c.ground ? 2 : Math.hypot(c.vx, c.vz) > .8 ? 1 : 0; }
  quebra(i) { if (this.M.quebradas.has(i) && this['q' + i] === this.seed) return; this['q' + i] = this.seed; this.M.quebradas.add(i); this.all({ t: 'queb', i }); }
  chegou(p) { if (p.passou) return; p.passou = true; p.passouEm = this.T(); this.ordem.push(p); p.lugar = this.ordem.length; this.ponto(p); this.all({ t: 'chegou', id: p.id, l: p.lugar, q: this.quota }); this.info(); }
  ponto(p) { p.gain += Math.max(10, 60 - (p.lugar - 1) * 6); }
  caiu(p, t) {
    const v = this.M.sobra ? null : this.M.volta(p.melhor, p.id); if (v && v.y > cafe(this.M, t) + .3) { Object.assign(p.c, corpo(v.x, v.y + .1, v.z)); p.ia.wp = 0; p.ia.zz = v.z; p.seq++; this.all({ t: 'volta', id: p.id, n: p.seq, p: [f2(v.x), f2(v.y + .1), f2(v.z)] }); return; }
    p.caiu = true; this.cairam.push(p); this.all({ t: 'fora', id: p.id, r: this.jogando().length, q: this.quota }); this.info();
  }
  confere() {
    if (this.phase !== 'play') return; const L = this.jogando(), M = this.M;
    if (M.sobra) { if (L.length <= this.quota) this.termina(); } else if (this.ordem.length >= this.quota || !L.length) this.termina();
  }
  tempo() { this.termina('O tempo acabou.'); }
  termina(txt) {
    const M = this.M, resta = this.jogando(), ult = this.round >= this.total();
    if (M.sobra) { for (const p of resta.sort(() => Math.random() - .5)) { this.ordem.push(p); p.lugar = this.ordem.length; } for (const p of this.cairam.slice().reverse()) { this.ordem.push(p); p.lugar = this.ordem.length; } } else { for (const p of resta.sort((a, b) => b.prog - a.prog)) { this.ordem.push(p); p.lugar = this.ordem.length; } for (const p of this.cairam.slice().reverse()) if (!p.lugar) { this.ordem.push(p); p.lugar = this.ordem.length; } }
    const jaTem = new Set(this.players.filter(p => p.passou)); this.ordem.forEach((p, i) => { if (!jaTem.has(p)) this.ponto(p); }); const passam = this.ordem.slice(0, this.quota); if (this.elimina()) for (const p of this.ordem) p.fora = !passam.includes(p); for (const p of this.players) p.passou = passam.includes(p);
    const v = this.ordem[0]; if (ult && v) { v.gain += this.copa() ? 100 : 0; this.campeao = this.copa() ? v : null; } else this.campeao = null; for (const p of this.players) p.caiu = false;
    // sem ninguém de verdade na próxima fase, os robôs não precisam continuar sozinhos
    if (this.elimina() && !ult && !this.players.some(p => !p.bot && p.ws && !p.fora)) { this.acabou = true; this.campeao = passam[0]; }
    this.acabar(ult && this.copa() ? `${v?.name} é o campeão!` : M.sobra ? `${v?.name} ficou de pé!` : `${v?.name} chegou primeiro!`, txt || (this.elimina() && !ult ? this.acabou ? 'Ninguém da turma passou. Os robôs levaram essa.' : `Passam ${passam.length} para a próxima fase.` : ''), { ordem: this.ordem.map(p => p.id), passam: passam.map(p => p.id) });
  }
  saiu(p) { p.dentro = false; this.confere(); }
  msg(p, m, now) {
    if (!p.dentro || p.caiu || !p.c || this.phase !== 'play') return; const c = p.c, t = this.T(now);
    if (m.t === 'm' && nums(m.p, 5)) { if (m.n !== p.seq) return;
      const [x, y, z, r, a] = m.p, d = Math.hypot(x - c.x, z - c.z); p.cota = Math.min(7, p.cota + (now - p.visto) / 1000 * 15 * FAST); p.visto = now; if (p.passou) { Object.assign(c, { x: clamp(x, -20, 20), y, z: Math.max(z, this.M.fim ?? z), r }); p.a = a; return; }
      if (d > p.cota || Math.abs(x) > 40 || y > 60) return this.send(p, { t: 'volta', id: p.id, n: ++p.seq, p: [c.x, c.y, c.z], fix: 1 }); p.cota -= d; Object.assign(c, { x, y, z, r, ground: a < 2 }); p.a = [0, 1, 2, 3, 4, 5, 6].includes(a) ? a : 0; if (c.ground && !this.M.sobra) p.melhor = Math.max(p.melhor, z);
    } else if (m.t === 'queb' && this.M.falsas[m.i] && Math.abs(this.M.falsas[m.i].z - c.z) < 4) this.quebra(m.i);
    else if (m.t === 'segura' || m.t === 'tranco') { const o = this.players.find(q => q.id === m.id); if (!o || o === p || !o.dentro || !o.c || o.passou || dist(o.c, c) > 2.6 || Math.abs(o.c.y - c.y) > 1.6) return; const f = m.t === 'tranco'; if (now - (p[m.t] || 0) < (f ? 1100 : 180) / FAST) return; p[m.t] = now; const l = dist(o.c, c) || 1, dx = (o.c.x - c.x) / l, dz = (o.c.z - c.z) / l; if (o.bot) { if (!f) o.c.preso = .35; else if (!o.c.livre) { Object.assign(o.c, { vx: dx * 6, vz: dz * 6, vy: 3.4, tonto: .45, livre: 1.2, ground: false }); } } else this.send(o, { t: m.t, de: p.id, d: [f2(dx), f2(dz)] }); }
  }
  /* ----- robôs ----- */
  robo(p, dt, t) {
    const c = p.c, I = p.ia, M = this.M; if (t < .15 + (1 - I.h) * 1.4) return; if ((I.pensa -= dt) <= 0) { I.pensa = .1; M.sobra ? this.pensaArena(p, t) : this.pensaCorrida(p, t); }
    const inp = { x: I.x, z: I.z, pula: I.pula && c.ground, mergulha: false }; if (I.pula && c.ground) I.pula = false; passo(c, inp, dt, t, M); for (const q of this.players) if (q !== p && q.dentro && q.c && !q.caiu && !q.passou && Math.abs(q.c.y - c.y) < 1.2) { const l = dist(q.c, c); if (l < .74 && l > .01) { const f = (.74 - l) * .5; c.x += (c.x - q.c.x) / l * f; c.z += (c.z - q.c.z) / l * f; } }
    if (!M.sobra && c.ground) p.melhor = Math.max(p.melhor, c.z);
  }
  pensaCorrida(p, t) {
    const c = p.c, I = p.ia, M = this.M, L = M.rota; while (I.wp < L.length - 1 && L[I.wp][0][1] < c.z + .35) { I.wp++; I.alvo = null; } const w = L[I.wp];
    if (!I.alvo) { const l = w.map(a => [Math.abs((a[3] ? caixaMov(a[3], t).x : a[0]) - c.x) + rnd(3), a]).sort((a, b) => a[0] - b[0])[0][1]; I.alvo = l; I.dx = rnd(-1, 1) * l[2]; }
    const a = I.alvo, ax = (a[3] ? caixaMov(a[3], t + .3).x : a[0] + I.dx), az = Math.max(a[1], c.z + .4); let dx = ax - c.x, dz = az - c.z, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (l > 6) { const k = dx; dx = k * .9; }
    I.pula = false; const v = R.v, chao = (d, te) => M.chao(c.x + dx * d, c.y, c.z + dz * d, t + te, 1.3); let anda = 1;
    if (c.ground) {
      const perto = chao(.75, .1), logo = chao(1.25, .18); if (!perto || (!logo && perto.y < c.y + .4 && Math.random() < .5)) { let pousa = null; for (const d of [2, 2.7, 3.4, 4.1, 4.6]) { const f = chao(d, d / v); if (f && f.y > c.y - 3) { pousa = d; break; } } if (pousa || Math.random() > .985) I.pula = true; else if (!perto) anda = 0; }
      else if (perto.y > c.y + R.passo || this.parede(c, dx, dz, t)) I.pula = true;
      // olha o que vem pela frente
      if (Math.random() < I.h) { for (const te of [.1, .2, .32, .46]) { const X = c.x + dx * v * te * anda, Z = c.z + dz * v * te * anda, d = perigo(M, X, c.y, Z, t + te, .12); if (!d) continue; if (d.k === 'regua') { if (te < .3) I.pula = true; } else { const fica = !perigo(M, c.x, c.y, c.z, t + .3, .2) && !perigo(M, c.x, c.y, c.z, t + .55, .2); if (fica) anda = 0; else { const s = c.x > (d.x ?? c.x) ? 1 : -1; dx = s * .9; dz = -.35; anda = 1; } } break; } }
    }
    I.x = dx * anda * (.86 + I.h * .14); I.z = dz * anda * (.86 + I.h * .14); if (c.z > I.zz + .6) { I.zz = c.z; I.trav = 0; } else if ((I.trav += .1) > 2.6) { if (I.trav > 5 && I.trav % 1 < .1) { I.alvo = null; I.pula = true; } if (I.trav > 13) { const q = M.cps.find(q => q.z > c.z + 1) || null; if (q) Object.assign(c, corpo(q.x + rnd(-1, 1), q.y + .2, q.z)); else if (M.fim) Object.assign(c, corpo(0, M.fimY + .2, M.fim + .3)); I.trav = 0; I.zz = c.z; I.alvo = null; } }
  }
  parede(c, dx, dz) { const x = c.x + dx * .8, z = c.z + dz * .8; return this.M.perto(z).plats.some(q => q.obst && !q.sup && q.y > c.y + R.passo && q.y < c.y + 1.35 && Math.abs(x - q.x) < q.w / 2 + .3 && Math.abs(z - q.z) < q.d / 2 + .3); }
  pensaTeclas(p, t) { // fica na tecla até quase cair e escolhe a próxima
    const c = p.c, I = p.ia, M = this.M, resta = q => q.some > t ? q.some - t : q.some + q.dur > t ? 0 : 99, ir = q => { const dx = q.x - c.x, dz = q.z - c.z, l = Math.hypot(dx, dz), k = l > .5 ? 1 / l : 0; I.x = dx * k; I.z = dz * k; return l; };
    if (I.alvo && (Math.abs(I.alvo.y - c.y) > 2.6 || (c.ground && ir(I.alvo) < .75))) I.alvo = null; if (!c.ground) { if (I.alvo) ir(I.alvo); else I.x = I.z = 0; return; }
    const L = M.plats.filter(q => q.cai && Math.abs(q.y - c.y) < .2), aqui = L.find(q => Math.abs(q.x - c.x) < q.w / 2 + .1 && Math.abs(q.z - c.z) < q.d / 2 + .1), falta = aqui ? resta(aqui) : 0;
    if (!I.alvo) { if (falta > .28 + (1 - I.h) * .3 && falta < 99) { I.x = I.z = 0; return; } let m = 1e9; for (const q of L) { if (q === aqui) continue; const d = Math.hypot(q.x - c.x, q.z - c.z); if (d > 5.3) continue; const r = resta(q); if (r < d / 6 + .35) continue; let n = d * 1.4 + (r < 99 ? 4 : 0) + Math.hypot(q.x, q.z) * .06 + rnd((1.05 - I.h) * 9); for (const o of this.players) if (o !== p && o.dentro && o.c && !o.caiu && Math.hypot(o.c.x - q.x, o.c.z - q.z) < 1.6) n += 2.5; if (n < m) { m = n; I.alvo = q; } } }
    if (!I.alvo) { I.x = I.z = 0; I.pula = falta < .15; return; } const l = ir(I.alvo), f = M.chao(c.x + I.x * .7, c.y, c.z + I.z * .7, t + .12, .4); if (!f && l > .9) I.pula = true;
  }
  pensaArena(p, t) {
    const c = p.c, I = p.ia, M = this.M; if (M.plats[0]?.cai) return this.pensaTeclas(p, t); if (!c.ground) return; let m = null; const muros = M.dyn.filter(d => d.k === 'muro');
    for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4 + I.m, dx = i < 8 ? Math.sin(a) : 0, dz = i < 8 ? Math.cos(a) : 0; let n = rnd(1.2) + (i === 8 ? -.3 : 0), pula = false; for (let k = 1; k <= 6; k++) { const te = k * .15, X = c.x + dx * R.v * te, Z = c.z + dz * R.v * te, f = M.chao(X, c.y, Z, t + te, .5), P = f?.b; if (!f) { n += 9 - k; if (k < 3) n += 6; break; } if (P.cai) { if (P.some < t + te + .12 && P.some + P.dur > t) n += 6; else if (P.some < 1e9 && P.some > t) n += .5; else if (k > 1) n += i < 8 && this.M.chao(c.x, c.y, c.z, t)?.b.some > t + .45 && k < 9 ? .35 : -.6; } if (P.dia && dia(M, P.n, t + te + .5)) n += 2.6 / k + (dia(M, P.n, t + te + 1) === 2 ? 1.5 : 0); const d = perigo(M, X, c.y, Z, t + te, .15); if (d) { if (d.k === 'regua') { if (k <= 2) pula = true; n += .8; } else { n += 7 - k; } } } const X = c.x + dx * 3, Z = c.z + dz * 3; n += Math.hypot(X, Z) * .05; for (const d of muros) { const q = muralha(d, t), eta = (c.z - q.p) / q.v; if (eta > 0 && eta < 3.4) n += Math.max(0, Math.abs(c.x + dx * 1.2 - q.vao) - .5) * 1.6; } if (!m || n < m.n) m = { n, dx, dz, pula }; }
    const erra = Math.random() > .9 + I.h * .1; I.x = erra ? 0 : m.dx; I.z = erra ? 0 : m.dz; I.pula = !erra && (m.pula || (!M.chao(c.x + m.dx * .9, c.y, c.z + m.dz * .9, t + .1, .5) && !!(m.dx || m.dz))); if (perigo(M, c.x, c.y, c.z, t + .16, .1)?.k === 'regua' && Math.random() < I.h) I.pula = true;
  }
}
