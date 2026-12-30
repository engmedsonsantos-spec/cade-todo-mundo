// Borrou Tudo: guerra de tinta, cada um por si.
import { Sala, nums, clamp, pick, rnd, f2 } from './salas.js';
import { TI, Malha, mira, noAr, bate, buildMap } from '../public/shared/tinta.js';
import { MAPS, rayWorld } from '../public/shared/world.js';
import { Nav } from '../public/shared/nav.js';
export class Tinta extends Sala {
  static cfg = { bots: true, mapa: 'sorteio' }; static opcoes = { mapa: ['sorteio', ...Object.keys(MAPS)] }; static hz = 20;
  total() { return 3; }
  preparar() {
    this.mapa = this.cfg.mapa === 'sorteio' ? this.sorteia('m', Object.keys(MAPS)) : this.cfg.mapa; this.seed = Math.random() * 1e9 | 0; const w = this.W = buildMap(this.mapa, this.seed); this.malha = new Malha(w); this.nav = new Nav(w.def.w, w.def.d, w.solids, .3, .35); this.duracao = TI.tempo; this.voa = []; this.sem = 1;
    this.casas = []; for (let i = 0; i < 4; i++) { let b = null, m = -1; for (let k = 0; k < 60; k++) { const q = this.nav.sorteia(), d = Math.min(9, ...this.casas.map(c => Math.hypot(c.x - q.x, c.z - q.z)), 99) + (this.casas.length ? Math.min(...this.casas.map(c => Math.hypot(c.x - q.x, c.z - q.z))) : 0); if (d > m) { m = d; b = q; } } this.casas.push(b); }
    this.players.forEach((p, i) => { Object.assign(p, { c: i + 1, k: 0, casa: this.casas[i], cota: 4, visto: Date.now(), ia: { t: 0, tiro: 0 } }); this.nasce(p); this.mancha(p.casa.x, p.casa.z, 1.5, p.c, true); }); return 5;
  }
  nasce(p) { Object.assign(p, { x: p.casa.x, y: 0, z: p.casa.z, r: Math.atan2(-p.casa.x, -p.casa.z), a: 0, hp: TI.vida, tq: 100, fora: 0, dano: 0, ult: 0, nasceu: Date.now() }); }
  rodada(p) { return { mapa: this.mapa, seed: this.seed, pos: p.spec ? null : [p.x, p.z, p.r], cores: this.players.filter(q => q.c).map(q => [q.id, q.c]) }; }
  sincroniza(p) { this.send(p, { t: 'malha', m: Buffer.from(this.malha.dono).toString('base64') }); this.pct(); }
  mancha(x, z, r, c, quieto) { const s = this.sem = (this.sem * 7 + 3) % 97; this.malha.pinta(x, z, r, c, s); if (!quieto) this.all({ t: 'sp', x: f2(x), z: f2(z), r, c, s }); }
  pct() { this.all({ t: 'pct', p: this.malha.pct().map(f2) }); } resumo(p) { return `${(this.malha.pct()[p.c - 1] || 0).toFixed(0)}% do chão, ${p.k} ${p.k === 1 ? 'adversário borrado' : 'adversários borrados'}`; }
  atira(p, alvo, now) { if (p.fora || p.tq < TI.custo || now - p.ult < TI.cad * .75) return; p.ult = now; p.tq -= TI.custo; const { o, v, r } = mira(p, alvo); p.r = r; this.voa.push({ p, o, v, t: 0, u: o }); this.all({ t: 'j', id: p.id, o: o.map(f2), v: v.map(f2), c: p.c }); }
  passo(dt, now) {
    if (this.phase === 'play') {
      for (const p of this.players) {
        if (!p.c) continue; if (p.fora) { if (now > p.fora) { this.nasce(p); this.send(p, { t: 'volta', p: [p.x, p.z, p.r] }); } continue; }
        const meu = this.malha.em(p.x, p.z) === p.c; p.tq = clamp(p.tq + (p.a === 4 && meu ? 55 : 7) * dt, 0, 100); if (p.hp < TI.vida && now - p.dano > 3500) { p.hp++; p.dano = now - 1500; } if (p.bot) this.ia(p, dt, now); else if ((p.n = (p.n || 0) + 1) % 4 === 0) this.send(p, { t: 'eu', tq: Math.round(p.tq), hp: p.hp, fora: 0 });
      }
      this.voa = this.voa.filter(j => {
        for (let k = 0; k < 3; k++) { j.t += dt / 3; const b = noAr(j.o, j.v, j.t); const alvo = this.players.find(q => q !== j.p && q.c && !q.fora && Math.hypot(q.x - b[0], q.z - b[2]) < .42 && b[1] > q.y && b[1] < q.y + 1.8); if (alvo) { this.acerta(j.p, alvo, now); this.mancha(alvo.x, alvo.z, .5, j.p.c); return false; } const h = bate(j.u, b, this.W.solids); if (h) { this.mancha(h[0], h[2], h[1] < .3 ? TI.raio : .55, j.p.c); return false; } j.u = b; } return j.t < 2.5; });
      if ((this.q = (this.q || 0) + 1) % 10 === 0) this.pct();
    }
    this.all({ t: 's', e: this.players.filter(p => p.c && !p.fora).map(p => [p.id, f2(p.x), f2(p.y), f2(p.z), f2(p.r), p.a]) });
  }
  acerta(p, v, now) { if (now - v.nasceu < 1500) return; v.hp--; v.dano = now; this.send(v, { t: 'ai' }); this.send(p, { t: 'pou' }); if (v.hp > 0) return; v.fora = now + 3000; p.k++; p.gain += 10; this.mancha(v.x, v.z, 1.9, p.c); this.all({ t: 'borrou', por: p.id, quem: v.id, x: f2(v.x), z: f2(v.z), c: p.c }); }
  ia(p, dt, now) {
    const I = p.ia; I.t -= dt; if (!I.D || I.t < 0) { let q = this.nav.sorteia(); for (let i = 0; i < 12 && this.malha.em(q.x, q.z) === p.c; i++) q = this.nav.sorteia(); I.D = this.nav.campo(q.x, q.z); I.t = rnd(4, 8); }
    const q = I.D && this.nav.rumo(I.D, p.x, p.z, 6); if (!q || Math.hypot(q.x - p.x, q.z - p.z) < .1) { I.t = 0; } else { const em = this.malha.em(p.x, p.z), rec = em === p.c && p.tq < 45, v = em && em !== p.c ? TI.devagar : rec ? TI.desliza * .8 : TI.anda * .82, d = Math.hypot(q.x - p.x, q.z - p.z), s = Math.min(d, v * dt); p.x += (q.x - p.x) / d * s; p.z += (q.z - p.z) / d * s; p.r = Math.atan2(q.x - p.x, q.z - p.z); p.a = rec ? 4 : 1; if (rec) return; }
    if (now < I.tiro) return; I.tiro = now + rnd(230, 420); const o = this.players.find(o => o !== p && o.c && !o.fora && Math.hypot(o.x - p.x, o.z - p.z) < 7 && this.ve(p, o)); if (o && Math.random() < .42) { p.a = 1; this.atira(p, [o.x + rnd(-.7, .7), 1 + rnd(-.5, .4), o.z + rnd(-.7, .7)], now); } else if (p.tq > 20) { const a = p.r + rnd(-.8, .8), d = rnd(1.6, 5); this.atira(p, [p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d], now); }
  }
  ve(a, b) { const d = { x: b.x - a.x, y: 0, z: b.z - a.z }, l = Math.hypot(d.x, d.z) || 1; d.x /= l; d.z /= l; return rayWorld({ x: a.x, y: 1.2, z: a.z }, d, this.W.solids) > l - .3; }
  msg(p, m, now) {
    if (p.fora || this.phase === 'end') return;
    if (m.t === 'm' && nums(m.p, 5)) { const [x, y, z, r, a] = m.p, d = Math.hypot(x - p.x, z - p.z), D = this.W.def; p.cota = Math.min(4, p.cota + (now - p.visto) / 1000 * TI.desliza * 1.2); p.visto = now; if (d > p.cota || Math.abs(x) > D.w / 2 || Math.abs(z) > D.d / 2 || y < -.1 || y > 3) return this.send(p, { t: 'fix', p: [p.x, p.y, p.z] }); p.cota -= d; Object.assign(p, { x, y, z, r, a: [0, 1, 4].includes(a) ? a : 0 }); }
    else if (m.t === 'tiro' && this.phase === 'play' && nums(m.p, 3)) this.atira(p, m.p, now);
  }
  tempo() { const pc = this.malha.pct(); this.pct(); for (const p of this.players) p.gain += pc[p.c - 1] || 0; const v = this.players.filter(p => p.c).sort((a, b) => pc[b.c - 1] - pc[a.c - 1])[0]; this.acabar(`${v.name} borrou mais!`, `${pc[v.c - 1].toFixed(0)}% do chão ficou da cor dele(a).`.replace('dele(a)', 'de ' + v.name)); }
  saiu(p) { p.c = 0; }
}
