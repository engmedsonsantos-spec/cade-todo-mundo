// Pombo Infiltrado: agentes escondidos no meio de pombos comuns.
import { Sala, nums, num, clamp, pick, rnd, f2, FAST } from './salas.js';
import { P, POMBAL } from '../public/shared/pombo-mapas.js';
import { rayWorld } from '../public/shared/world.js';
import { caminhoLivre } from '../public/shared/pombo-fisica.js';
const A = { parado: 0, anda: 1, bica: 2, voa: 3, corre: 4 }, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Pombo extends Sala {
  static humanos = 10; static cfg = { bots: true, mapa: 'todos', agentes: 4 }; static opcoes = { agentes: [4, 6, 8, 10], mapa: ['todos', ...Object.keys(POMBAL)] };
  lugares() { return this.cfg.agentes; } total() { return 3; }
  preparar() {
    this.mapa = this.cfg.mapa === 'todos' ? this.sorteia('m', Object.keys(POMBAL)) : this.cfg.mapa; this.M = POMBAL[this.mapa]; this.S = this.M.solidos(); this.E = this.M.espaco(); this.duracao = P.tempo; this.sai0 = P.sai0; this.sai1 = P.sai1; this.reta = this.avisou = false;
    this.aves = []; this.idAve = 1 + (Math.random() * 500 | 0); this.montes = []; for (let i = 0; i < 12 + Math.max(0, this.players.length - 4); i++) this.monte();
    const ini = this.M.inicio.map(x => x).sort(() => Math.random() - .5);
    const comuns = P.comuns + Math.max(0, this.players.length - 4) * 2; for (let i = 0; i < comuns; i++) { const e = this.ave(); if (i % 5 === 0) { const q = this.poleiro(e); if (q) Object.assign(e, q); } }
    this.players.forEach((p, i) => { const e = this.ave(ini[i] || this.nasceLonge()); e.p = p; Object.assign(p, { e, cocoEm: 0, mira: 0, vivo: true, balas: P.balas, comeu: 0, pousou: 0, susp: 0, missao: false, arma: 0, bico: 0, tiroEm: 0, cota: 3, visto: Date.now(), ia: { t: rnd(9, 18) }, lag: 200 }); });
    this.aves.sort(() => Math.random() - .5); this.enviaMontes(); return 5;
  }
  livre(x, y, z) { return !this.E.tapado(x, y, z); }
  ponto(perto, r = 99) { const [a, b, c, d] = this.M.area; for (let i = 0; i < 60; i++) { const x = perto ? perto.x + rnd(-r, r) : rnd(a, b), z = perto ? perto.z + rnd(-r, r) : rnd(c, d); if (x > a && x < b && z > c && z < d && this.livre(x, 0, z)) return { x, y: 0, z }; } return { x: this.M.inicio[0][0], y: 0, z: this.M.inicio[0][1] }; }
  ave(ini) { const q = ini ? { x: ini[0], y: 0, z: ini[1] } : this.ponto(); const e = { id: this.idAve += 1 + (Math.random() * 3 | 0), ...q, r: rnd(6.28), a: 0, g: 0, viva: true, t: rnd(2), hist: [] }; this.aves.push(e); return e; }
  nasceLonge() { let m = -1, r; for (let i = 0; i < 25; i++) { const q = this.ponto(), d = Math.min(9, ...this.aves.filter(e => e.p).map(e => dist(e, q))); if (d > m) { m = d; r = q; } } return [r.x, r.z]; }
  monte() { const q = this.ponto(); this.montes.push({ x: q.x, z: q.z, n: 5 + (Math.random() * 5 | 0) }); }
  enviaMontes() { this.all({ t: 'mig', m: this.montes.map(m => [f2(m.x), f2(m.z), m.n]) }); }
  poleiro(e) { const l = this.M.poleiros.filter(q => !this.aves.some(o => o !== e && o.viva && Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z) < .4 || (o.voo && o !== e && Math.hypot(o.voo.x - q.x, o.voo.z - q.z) < .4))); return l.length ? { ...pick(l) } : null; }

  rodada(p) { return { mapa: this.mapa, eu: p.spec ? null : p.e.id, pos: p.spec ? null : [p.e.x, p.e.y, p.e.z], agentes: this.vivos().length, comuns: this.comuns() }; }
  sincroniza(p) { this.cheio = 0; this.send(p, { t: 'mig', m: this.montes.map(m => [f2(m.x), f2(m.z), m.n]) }); this.estado(p); }
  vivos() { return this.players.filter(p => p.vivo && !p.spec); } comuns() { return this.aves.filter(e => !e.p && e.viva && !e.sai).length; }
  extra(p) { return { vivo: !!p.vivo }; }
  estado(p) { if (!p.bot && !p.spec) this.send(p, { t: 'eu', balas: p.balas, comeu: p.comeu, pousou: p.pousou >= 1 ? 1 : 0, susp: Math.round(p.susp), missao: p.missao, vivo: p.vivo }); }
  resumo(p) { return [p.vivo ? 'sobreviveu' : 'eliminado', p.missao && 'missão completa'].filter(Boolean).join(', '); }

  /* ----- pombos do computador ----- */
  reto(a, b) { const d = dist(a, b), n = Math.ceil(d / .15); for (let i = 1; i <= n; i++) if (!this.livre(a.x + (b.x - a.x) * i / n, a.y, a.z + (b.z - a.z) * i / n)) return false; return true; }
  decide(e) {
    const k = Math.random(); e.alvo = null;
    if (e.y > .05) { if (k < .45) { e.a = 0; e.t = rnd(2, 7); e.giro = e.r + rnd(-1, 1); } else if (k < .6) { e.a = 2; e.t = rnd(.8, 1.6); } else this.decola(e, k < .8 ? this.poleiro(e) : null); return; }
    if (k < .07) return this.decola(e, Math.random() < .55 ? this.poleiro(e) : null);
    if (k < .38) { e.a = A.bica; e.t = .55 * (1 + (Math.random() * 5 | 0)); return; }
    if (k < .56) { e.a = 0; e.t = rnd(.5, 2.8); if (Math.random() < .5) e.giro = e.r + rnd(-1.6, 1.6); return; }
    const m = Math.random() < .55 ? this.montes.map(m => [Math.hypot(m.x - e.x, m.z - e.z), m]).sort((a, b) => a[0] - b[0])[Math.random() * 3 | 0]?.[1] : null;
    for (let i = 0; i < 6; i++) { const q = m && i < 3 ? { x: m.x + rnd(-.5, .5), y: e.y, z: m.z + rnd(-.5, .5) } : this.ponto(e, 3.2); if (this.livre(q.x, e.y, q.z) && this.reto(e, q)) { e.alvo = q; e.a = A.anda; e.v = rnd(.75, 1); if (Math.random() < .07) { e.a = A.corre; e.v = 2.2; } e.t = 12; return; } }
    e.a = 0; e.t = 1;
  }
  // escolhe um voo que não passe por dentro de parede, árvore nem telhado; sem nenhum livre, fica no chão
  decola(e, para) {
    for (let i = 0; i < 7; i++) {
      const q = i < 3 && para ? para : this.ponto(e, i % 2 ? 5 : 30), d = Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z), h = Math.max(.7, Math.min(1.8, d * .25)) + (i % 3) * .9, v = { x0: e.x, y0: e.y, z0: e.z, x: q.x, y: q.y, z: q.z, t: 0, T: Math.max(.8, d / 3.1), h }, n = Math.max(5, Math.ceil(d / .35)); let ok = true;
      for (let j = 1; j < n && ok; j++) { const p = this.noVoo(v, j / n); if (p.y > 6.6 || this.E.tapado(p.x, p.y, p.z, .16, .36)) ok = false; } if (!ok) continue; e.a = A.voa; e.voo = v; e.alvo = null; e.giro = Math.atan2(q.x - e.x, q.z - e.z); return true;
    } e.a = 0; e.t = rnd(.5, 1.5); return false;
  }
  noVoo(v, k) { const topo = Math.max(v.y0, v.y) + v.h; return { x: v.x0 + (v.x - v.x0) * k, z: v.z0 + (v.z - v.z0) * k, y: (1 - k) ** 2 * v.y0 + 2 * k * (1 - k) * (2 * topo - (v.y0 + v.y) / 2) + k * k * v.y }; }
  // o bando vai indo embora aos poucos, até sobrarem só alguns pombos comuns
  t() { return P.tempo - this.left() / 1000 * FAST; }
  debanda() {
    const t = this.t(); if (t < this.sai0 || this.reta) return; if (!this.avisou) { this.avisou = true; this.inicial = this.comuns(); this.aviso('Os pombos começaram a ir embora!'); }
    const alvo = Math.max(P.sobram, Math.round(this.inicial + (P.sobram - this.inicial) * (t - this.sai0) / Math.max(1, this.sai1 - this.sai0))); let n = this.comuns(), foi = false;
    while (n > alvo) { const l = this.aves.filter(e => !e.p && e.viva && !e.sai); this.parte(pick(l)); n--; foi = true; } if (foi) this.all({ t: 'conta', a: this.vivos().length, c: n });
    if (n <= P.sobram) { this.reta = true; for (const p of this.vivos()) if (p.balas < 1) { p.balas = 1; this.estado(p); } this.aviso(`Reta final! Só ${n} pombos comuns ficaram. Quem estava sem bala ganhou uma`); this.all({ t: 'reta' }); }
  }
  parte(e) { const [x0, x1, z0, z1] = this.M.area; let d = e.x > (x0 + x1) / 2 ? 1 : -1, q; for (let i = 0; i < 40; i++) { const l = i % 4 === 3 ? -d : d; q = { x: l > 0 ? x1 : x0, y: rnd(1.4, 6), z: clamp(e.z + rnd(-1, 1) * (1 + i * .3), z0 + .4, z1 - .4) }; if (caminhoLivre(this.E, e, q, 30)) { d = l; break; } } e.voo = e.alvo = null; e.a = A.voa; e.sai = [q, { x: (d > 0 ? x1 : x0) + d * 24, y: rnd(9, 15), z: e.z + rnd(-9, 9) }]; }
  coco(e, p) { // cai reto; quem estiver embaixo fica sujo
    const y = e.y + .12, k = rayWorld({ x: e.x, y, z: e.z }, { x: 0, y: -1, z: 0 }, this.S), g = Number.isFinite(k) ? Math.max(0, y - k) : 0; let h = null; if (e.y > .5) for (const o of this.aves) if (o !== e && o.viva && o.y < e.y - .3 && o.y > g - .1 && Math.hypot(o.x - e.x, o.z - e.z) < .32 && (!h || o.y > h.y)) h = o;
    this.all({ t: 'coco', p: [f2(e.x), f2(y), f2(e.z), f2(h ? h.y + .3 : g)], h: h?.id ?? null }); if (h && p && !p.bot) { if (p.mira < 5) { p.mira++; p.gain += 5; this.aviso('Na mosca! +5', p); } else this.aviso('Na mosca!', p); }
  }
  move(e, dt) {
    if (e.sai) { const q = e.sai[0], d = Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z), s = 4.6 * dt; e.giro = Math.atan2(q.x - e.x, q.z - e.z); if (d <= s) { e.sai.shift(); if (!e.sai.length) { e.viva = false; e.foi = true; } } else { e.x += (q.x - e.x) / d * s; e.y += (q.y - e.y) / d * s; e.z += (q.z - e.z) / d * s; } const g = Math.atan2(Math.sin(e.giro - e.r), Math.cos(e.giro - e.r)); e.r += clamp(g, -7 * dt, 7 * dt); return; }
    if (e.voo) { const v = e.voo; v.t += dt; const k = Math.min(1, v.t / v.T); Object.assign(e, this.noVoo(v, k)); if (k >= 1) { e.y = v.y; e.voo = null; e.a = 0; e.t = rnd(.4, 2); } }
    else if (e.alvo) { const d = dist(e, e.alvo), s = e.v * dt; e.giro = Math.atan2(e.alvo.x - e.x, e.alvo.z - e.z); if (d <= s || (e.t -= dt) < 0) { e.alvo = null; e.a = Math.random() < .7 ? A.bica : 0; e.t = e.a ? .55 * (1 + (Math.random() * 5 | 0)) : rnd(.4, 2); } else { const c = Math.cos(Math.atan2(Math.sin(e.giro - e.r), Math.cos(e.giro - e.r))); if (c > .3) { e.x += (e.alvo.x - e.x) / d * s; e.z += (e.alvo.z - e.z) / d * s; } } }
    else if ((e.t -= dt) < 0) this.decide(e);
    if (e.giro != null) { const g = Math.atan2(Math.sin(e.giro - e.r), Math.cos(e.giro - e.r)); e.r += clamp(g, -7 * dt, 7 * dt); }
  }
  espanta(x, z, r) { for (const e of this.aves) if (e.viva && !e.voo && !e.sai && (!e.p || e.p.bot) && Math.hypot(e.x - x, e.z - z) < r && Math.random() < .75) { if (Math.random() < .5) this.decola(e); else { const a = Math.atan2(e.x - x, e.z - z) + rnd(-.6, .6), q = { x: e.x + Math.sin(a) * 1.8, y: e.y, z: e.z + Math.cos(a) * 1.8 }; if (e.y < .05 && this.livre(q.x, 0, q.z) && this.reto(e, q)) { e.alvo = q; e.a = A.corre; e.v = 2.3; e.t = 3; } } } }

  /* ----- agente do computador ----- */
  robo(p, dt, now) {
    const e = p.e; this.move(e, dt); if (this.phase !== 'play') return; p.ia.t -= dt;
    if (p.ia.mira) { const o = p.ia.mira; if (!o.vivo) { p.ia.mira = null; p.arma = 0; return; } e.alvo = null; e.voo = null; e.a = 0; e.t = 1; e.giro = Math.atan2(o.e.x - e.x, o.e.z - e.z); if (p.ia.t < 0) { const erra = Math.random() > .5 ? .55 : .05; this.tiro(p, { x: o.e.x + rnd(-erra, erra), y: o.e.y + .2, z: o.e.z + rnd(-erra, erra) }, now); p.ia.mira = null; p.ia.t = rnd(14, 26); setTimeout(() => { p.arma = 0; }, 900); } return; }
    if (p.ia.t < 0) {
      p.ia.t = rnd(3, 6); if (p.balas < 1) return; if (e.y < .05 && p.comeu < P.migalhas && Math.random() < .3) { this.come(p, true); }
      const vis = this.vivos().filter(o => o !== p && dist(o.e, e) < 11 && this.ve(e, o.e)).map(o => [(o.arma ? 60 : 0) + (now - o.tiroEm < 5000 ? 50 : 0) + o.susp * .5 + (this.reta ? 30 : 0) + rnd(10), o]).sort((a, b) => b[0] - a[0])[0];
      if (vis && Math.random() * 100 < vis[0]) { p.ia.mira = vis[1]; p.arma = 1; p.ia.t = rnd(.9, 1.5); }
    }
  }
  ve(a, b) { const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, l = Math.hypot(d.x, d.y, d.z) || 1; d.x /= l; d.y /= l; d.z /= l; return rayWorld({ x: a.x, y: a.y + .4, z: a.z }, d, this.S) > l - .3; }

  passo(dt, now) {
    if (this.phase === 'play') { this.debanda(); for (const e of this.aves) if (e.viva && !e.sai && (!e.p || e.p.bot) && Math.random() < dt / 70) this.coco(e); }
    for (const e of this.aves) if (e.viva) { if (!e.p) { if (this.phase !== 'end' || e.voo) this.move(e, dt); } else if (e.p.bot) this.robo(e.p, dt, now); }
    for (const e of this.aves) if (e.foi) this.all({ t: 'foi', id: e.id }); this.aves = this.aves.filter(e => !e.foi);
    if (this.phase === 'play') for (const p of this.vivos()) {
      const e = p.e; if (!p.bot) p.susp = clamp(p.susp + ((e.a === A.corre ? 26 : 0) + (p.arma ? 13 : 0) - (e.a === A.corre || p.arma ? 0 : 7)) * dt, 0, 100);
      if (p.susp >= 100) { p.susp = 45; this.all({ t: 'alerta', id: e.id }); this.aviso('Você deu muito na vista!', p); }
      const q = this.M.pouso; if (p.pousou < 1 && e.a !== A.voa && Math.abs(e.y - q.y) < .12 && Math.abs(e.x - q.x) < q.rx && Math.abs(e.z - q.z) < q.rz) { p.pousou += dt / 1.5; if (p.pousou >= 1) { p.gain += 30; this.missao(p, `${q.nome}: feito! +30`); } }
      if (!p.bot && (p.conta = (p.conta || 0) + 1) % 4 === 0) this.estado(p);
    }
    // manda só quem mudou; a cada 2 segundos vai a lista completa
    const todos = (this.cheio = (this.cheio || 0) - 1) < 0, t = [], M = { t: 's', e: t }; if (todos) this.cheio = 30; else M.d = 1; for (const e of this.aves) if (e.viva) { const l = [e.id, f2(e.x), f2(e.y), f2(e.z), f2(e.r), e.a, e.p?.arma ? 1 : 0], k = l.join(); if (todos || k !== e.k) { t.push(l); e.k = k; } e.hist.push([now, e.x, e.y, e.z]); if (e.hist.length > 12) e.hist.shift(); }
    this.all(M);
  }
  missao(p, txt) { this.aviso(txt, p); if (!p.missao && p.pousou >= 1 && p.comeu >= P.migalhas) { p.missao = true; p.balas++; p.gain += 40; this.aviso('Missão completa! +40 e uma bala extra', p); } this.estado(p); }
  come(p, fora) {
    const e = p.e, m = this.montes.find(m => Math.hypot(m.x - e.x, m.z - e.z) < P.alcance && e.y < .1); if (!m && !fora) return; if (m) { if (--m.n <= 0) { this.montes.splice(this.montes.indexOf(m), 1); this.monte(); } this.enviaMontes(); }
    if (p.comeu >= P.migalhas) return; p.comeu++; this.send(p, { t: 'nham' }); if (p.comeu === P.migalhas) { p.gain += 30; this.missao(p, 'Barriga cheia! +30'); } else this.estado(p);
  }
  msg(p, m, now) {
    const e = p.e; if (!p.vivo || (this.phase !== 'play' && this.phase !== 'prep')) return;
    if (m.t === 'm' && nums(m.p, 5)) {
      const [x, y, z, r, a] = m.p, d = Math.hypot(x - e.x, z - e.z), [x0, x1, z0, z1] = this.M.area; p.cota = Math.min(3.5, p.cota + (now - p.visto) / 1000 * P.voa * 1.3); p.visto = now;
      if (d > p.cota || x < x0 - 1 || x > x1 + 1 || z < z0 - 5 || z > z1 + 1 || y < -.1 || y > 8) return this.send(p, { t: 'fix', p: [e.x, e.y, e.z] }); p.cota -= d; Object.assign(e, { x, y, z, r, a: [0, 1, 2, 3, 4].includes(a) ? a : 0 }); if (num(m.l)) p.lag = clamp(m.l, 0, 450);
    } else if (m.t === 'bica') { if (now - p.bico < 600) return; p.bico = now; this.come(p); }
    else if (m.t === 'coco') { if (this.phase !== 'play' || now - p.cocoEm < P.coco * 900 / FAST) return; p.cocoEm = now; this.coco(e, p); }
    else if (m.t === 'arma') { const on = m.on ? 1 : 0; if (on && !p.arma) p.sacou = now; p.arma = on; }
    else if (m.t === 'tiro' && this.phase === 'play' && p.arma && p.balas > 0 && now - p.sacou > P.saque * 500 && now - p.tiroEm > 760 && nums(m.o, 3) && nums(m.d, 3)) {
      const [ox, oy, oz] = m.o, l = Math.hypot(...m.d); if (l < .5 || Math.hypot(ox - e.x, oy - e.y - .5, oz - e.z) > 3.4) return; this.raio(p, { x: ox, y: oy, z: oz }, { x: m.d[0] / l, y: m.d[1] / l, z: m.d[2] / l }, now, p.lag);
    }
  }
  tiro(p, alvo, now) { const e = p.e, o = { x: e.x, y: e.y + .38, z: e.z }, d = { x: alvo.x - o.x, y: alvo.y - o.y, z: alvo.z - o.z }, l = Math.hypot(d.x, d.y, d.z); this.raio(p, o, { x: d.x / l, y: d.y / l, z: d.z / l }, now, 0); }
  raio(p, o, d, now, lag) {
    const e = p.e, tm = Math.max(0, (e.x - o.x) * d.x + (e.y + .3 - o.y) * d.y + (e.z - o.z) * d.z); let t = rayWorld(o, d, this.S, tm), hit = null; if (!Number.isFinite(t)) t = 40;
    for (const a of this.aves) { if (!a.viva || a === e) continue; let q = a; if (lag) { const h = a.hist.findLast(h => h[0] <= now - lag); if (h) q = { x: h[1], y: h[2], z: h[3] }; } // compensa o atraso da rede
      const cx = q.x - o.x, cy = q.y + .24 - o.y, cz = q.z - o.z, k = cx * d.x + cy * d.y + cz * d.z; if (k < tm || k > t) continue; if (Math.hypot(cx - d.x * k, cy - d.y * k, cz - d.z * k) < .27) { t = k; hit = a; } }
    p.balas--; p.tiroEm = now; p.susp = clamp(p.susp + 30, 0, 99); this.all({ t: 'tiro', id: e.id, e: [f2(o.x + d.x * t), f2(o.y + d.y * t), f2(o.z + d.z * t)], hit: hit?.id ?? null });
    if (hit) { hit.viva = false; hit.voo = null;
      if (hit.p) { const v = hit.p; v.vivo = false; p.gain += 100; p.balas = Math.min(P.balas + 1, p.balas + 1); this.all({ t: 'caiu', id: hit.id, quem: v.id, por: p.id }); this.aviso(`${v.name} era agente e foi eliminado!`); this.info(); this.estado(v); }
      else { p.gain -= 10; this.all({ t: 'caiu', id: hit.id }); this.aviso('Tiro disparado! Um pombo comum caiu'); }
      this.all({ t: 'conta', a: this.vivos().length, c: this.comuns() });
    } else this.aviso('Tiro disparado! Ninguém foi atingido');
    this.espanta(e.x, e.z, 3.2); if (hit) this.espanta(hit.x, hit.z, 2.4); this.estado(p); this.confere();
  }
  confere() { if (this.phase !== 'play') return; const v = this.vivos(); if (v.length <= 1) { if (v[0]) v[0].gain += 50; this.acabar(v[0] ? `${v[0].name} é o último agente` : 'Ninguém sobrou', 'O bando voltou a ser só de pombos.', { agentes: this.players.map(p => [p.e?.id, p.id]) }); } else if (v.every(p => p.balas < 1)) { if (this.reta) this.tempo('Acabaram as balas de todo mundo.'); else { const t = this.t(); if (this.sai1 > t + 12) { if (!this.avisou || this.sai0 > t) this.sai0 = Math.min(this.sai0, t); this.sai1 = t + 12; this.aviso('Ninguém tem mais bala: o bando está indo embora!'); } } } }
  tempo(m = 'O tempo acabou.') { for (const p of this.vivos()) p.gain += 25; this.acabar('Ainda tem agente no bando!', m, { agentes: this.players.map(p => [p.e?.id, p.id]) }); }
  saiu(p) { if (p.e) p.e.p = null; p.vivo = false; this.all({ t: 'conta', a: this.vivos().length, c: this.comuns() }); this.confere(); }
}
