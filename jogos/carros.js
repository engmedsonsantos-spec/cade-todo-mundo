// Gol de Placa: futebol de carrinhos, 2 contra 2.
import { Sala, nums, clamp, rnd, f2, FAST } from './salas.js';
import { CA, novoCarro, passoCarro, passoBola, gol, toque, trombada, largada } from '../public/shared/carros.js';
const NOME = ['Vermelho', 'Azul'];
export class Carros extends Sala {
  static cfg = { bots: true, tempo: 180, times: 'contra' }; static opcoes = { tempo: [180, 300], times: ['contra', 'juntos'] }; static hz = 30; static fim = 7;
  extra(p) { return { time: p.time }; }
  preparar() {
    this.duracao = this.cfg.tempo; this.placar = [0, 0]; const n = [0, 0], hs = this.players.filter(p => !p.bot), bs = this.players.filter(p => p.bot);
    hs.forEach((p, i) => { p.time = this.cfg.times === 'juntos' && hs.length < 3 ? 0 : i % 2; n[p.time]++; }); bs.forEach(p => { p.time = n[0] <= n[1] ? 0 : 1; n[p.time]++; }); for (const p of this.players) p.gols = 0; this.pads = CA.pads.map(() => 0); this.ouro = false; this.alinha(); return 4;
  }
  alinha() { const n = [0, 0]; this.b = { x: 0, y: CA.R, z: 0, vx: 0, vy: 0, vz: 0 }; for (const p of this.players) { const l = largada(p.time, n[p.time]++); p.carro = Object.assign(novoCarro(l.x, l.z, l.r), { tb: 40 }); p.ia = { t: 0, o: rnd(-1, 1) }; } this.ult = null; }
  pos() { return this.players.filter(p => p.carro).map(p => [p.id, f2(p.carro.x), f2(p.carro.z), f2(p.carro.r)]); }
  rodada() { return { pos: this.pos(), placar: this.placar, trava: Math.max(0, (this.trava || 0) - Date.now()), pads: this.pads.map(t => t < Date.now() ? 1 : 0) }; }
  jogar() { this.trava = 0; }
  passo(dt, now) {
    if (this.phase === 'play' && now > (this.trava || 0)) {
      if (this.golEm) { if (now > this.golEm) { this.golEm = 0; this.alinha(); this.trava = now + 3000 / FAST; this.until += 3000 / FAST; this.all({ t: 'saida', pos: this.pos(), trava: 3000 / FAST, left: this.left() }); } else { passoBola(this.b, dt); this.move(dt, now); } }
      else {
        this.move(dt, now); const n = Math.max(1, Math.ceil(dt / .017)); for (let k = 0; k < n; k++) { passoBola(this.b, dt / n); for (const p of this.players) if (p.bot && p.carro && toque(p.carro, this.b) > .5) { this.ult = p; if (now - (p.som || 0) > 250) { p.som = now; this.all({ t: 'bum', id: p.id }); } } }
        const g = gol(this.b); if (g) this.gol(g < 0 ? 1 : 0, now);
      }
      this.pads.forEach((t, i) => { if (t && t < now) { this.pads[i] = 0; this.all({ t: 'pad', i, on: 1 }); } else if (!t) for (const p of this.players) if (p.carro && p.carro.y < .6 && Math.hypot(p.carro.x - CA.pads[i][0], p.carro.z - CA.pads[i][1]) < 1.7) { this.pads[i] = now + CA.padT; if (p.bot) p.carro.tb = Math.min(100, p.carro.tb + CA.pad); this.all({ t: 'pad', i, on: 0, id: p.id }); break; } });
    }
    const b = this.b; this.all({ t: 's', b: [b.x, b.y, b.z, b.vx, b.vy, b.vz].map(f2), e: this.players.filter(p => p.carro).map(p => { const c = p.carro; return [p.id, f2(c.x), f2(c.y), f2(c.z), f2(c.r), f2(c.vx), f2(c.vy), f2(c.vz), c.liga ? 1 : 0]; }) });
  }
  move(dt, now) { const n = Math.max(1, Math.ceil(dt / .034)); for (let k = 0; k < n; k++) for (const p of this.players) if (p.bot && p.carro) { passoCarro(p.carro, this.ia(p, dt / n, now), dt / n); for (const q of this.players) if (q !== p && q.carro) trombada(p.carro, q.carro); } }
  ia(p, dt, now) {
    const c = p.carro, b = this.b, s = p.time ? -1 : 1, I = p.ia; I.t -= dt; if (I.t < 0) { I.t = rnd(.5, 1.4); I.o = rnd(-1, 1); } // s = sentido do ataque
    const par = this.players.find(q => q !== p && q.time === p.time && q.carro), d = Math.hypot(b.x - c.x, b.z - c.z), dp = par ? Math.hypot(b.x - par.carro.x, b.z - par.carro.z) : 99, frente = d <= dp + (par?.bot ? 0 : 3); const T = clamp(d / 16, 0, .8), bx = clamp(b.x + b.vx * T, -CA.L, CA.L), bz = clamp(b.z + b.vz * T, -CA.D, CA.D); let x, z;
    if (!frente && b.x * s < 6) { x = clamp(b.x - s * 11, -CA.L + 3, CA.L - 3); z = b.z * .45 + I.o * 2; } else { const gx = s * CA.L, gz = I.o * 1.6, l = Math.hypot(gx - bx, gz - bz) || 1, atras = (bx - c.x) * s > 1; if (atras) { x = bx - (gx - bx) / l * 1.1; z = bz - (gz - bz) / l * 1.1; } else { x = bx - s * 5; z = bz + (c.z > bz ? 3.6 : -3.6); } }
    const a = Math.atan2(x - c.x, z - c.z), e = Math.atan2(Math.sin(a - c.r), Math.cos(a - c.r)), v = Math.hypot(c.vx, c.vz); I.preso = v < 1.2 ? (I.preso || 0) + dt : 0; if (I.preso > 1) { I.re = now + 700; I.preso = 0; } const re = now < (I.re || 0), dist = Math.hypot(x - c.x, z - c.z);
    return { f: re ? -1 : Math.abs(e) > 2.2 && v < 6 ? -1 : dist < 1.5 && !frente ? 0 : 1, s: clamp(-e * 2.6, -1, 1) * (re ? -1 : 1), freio: Math.abs(e) > 1.3 && v > 9, turbo: Math.abs(e) < .3 && dist > 7 && c.tb > 12 && frente, pulo: frente && b.y > 2.2 && b.y < 4.5 && d < 3.4 && c.y < .01 && Math.random() < .12 };
  }
  gol(time, now) {
    this.placar[time]++; const p = this.ult && this.ult.time === time ? this.ult : null; if (p) { p.gols++; p.gain += 50; } this.golEm = now + 2600 / FAST; this.until += 2600 / FAST; this.all({ t: 'gol', time, por: p?.id, placar: this.placar, left: this.left() }); if (this.ouro) { this.golEm = 0; this.encerra(); }
  }
  tempo() { if (this.golEm) { this.until = this.golEm + 50; return; } if (this.placar[0] === this.placar[1] && !this.ouro) { this.ouro = true; this.until = Date.now() + 90000 / FAST; this.all({ t: 'ouro', left: this.left() }); return; } this.encerra(); }
  encerra() { const [a, b] = this.placar, v = a === b ? -1 : a > b ? 0 : 1; this.vence = v; for (const p of this.players) if (p.time === v) p.gain += 100; this.acabar(v < 0 ? 'Empate!' : `Time ${NOME[v]} venceu!`, `Placar: Vermelho ${a} x ${b} Azul`); }
  final() { const r = super.final(); if (r[0]) r[0].vence = this.vence < 0 ? 'Empate!' : `Time ${NOME[this.vence]} venceu!`; return r; }
  resumo(p) { return `Time ${NOME[p.time]}, ${p.gols} ${p.gols === 1 ? 'gol' : 'gols'}`; }
  saiu() { for (const t of [0, 1]) if (!this.players.some(p => p.time === t) && this.phase === 'play') return this.encerra(); }
  msg(p, m, now) {
    if (!p.carro) return; const c = p.carro;
    if (m.t === 'm' && nums(m.p, 8)) { const [x, y, z, r, vx, vy, vz, l] = m.p; if (now < (this.trava || 0) || this.phase !== 'play') return; if (Math.hypot(x - c.x, z - c.z) > 7) return this.send(p, { t: 'fix', p: [c.x, c.y, c.z, c.r] }); const lim = v => clamp(v, -26, 26); Object.assign(c, { x: clamp(x, -26, 26), y: clamp(y, 0, 12), z: clamp(z, -15, 15), r, vx: lim(vx), vy: lim(vy), vz: lim(vz), liga: !!l }); }
    else if (m.t === 'hit' && this.phase === 'play' && !this.golEm && now > (this.trava || 0) && nums(m.b, 6) && now - (p.hit || 0) > 40) { // quem encostou diz como a bola saiu; o servidor confere se é possível
      const [x, y, z, vx, vy, vz] = m.b, b = this.b; if (Math.hypot(x - c.x, y - c.y, z - c.z) > 5 || Math.hypot(x - b.x, y - b.y, z - b.z) > 6 || Math.hypot(vx, vy, vz) > 33 || Math.abs(x) > CA.L + CA.gd || Math.abs(z) > CA.D) return; p.hit = now; Object.assign(b, { x, y: clamp(y, CA.R, CA.teto), z, vx, vy, vz }); passoBola(b, clamp((m.l || 0) / 2000, 0, .15)); this.ult = p; if (now - (p.som || 0) > 250) { p.som = now; this.all({ t: 'bum', id: p.id }, p); }
    }
  }
}
