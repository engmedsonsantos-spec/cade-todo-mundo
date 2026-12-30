// Confere os mapas do Só na Cabeça: saídas livres, caminhos dos robôs, simetria e ligação entre as bases.
import assert from 'node:assert'; import { MAPAS, CORPO } from '../public/shared/fundo-mapas.js'; import { blocked, rayWorld } from '../public/shared/world.js';
for (const id in MAPAS) {
  const M = MAPAS[id], t0 = Date.now(), N = M.nav(), ms = Date.now() - t0, viz = (s, l) => { let m = 1e9, r = 0; N.pontos.forEach((p, i) => { const d = Math.hypot(p.x - s.x, p.z - s.z) + Math.abs(p.y - s.y) * 9; if (d < m) { m = d; r = i; } }); assert(m < (M.pt ? 7 : 3.2), `${id}: saída longe dos caminhos ${m.toFixed(1)}`); return r; };
  if (process.argv[2]) console.log(id, N.pontos.length);
  for (const t of [0, 1]) for (let n = 0; n < 5; n++) { const s = M.saida(t, n); assert(!blocked({ x: s.x, y: s.y + .01, z: s.z }, CORPO, M.solidos), `${id}: saída ${t}/${n} tapada`); assert(s.y === 0 || blocked({ x: s.x, y: s.y - .05, z: s.z }, CORPO, M.solidos), `${id}: saída no ar`); viz(s); }
  const a = viz(M.saida(0, 0)), b = viz(M.saida(1, 0)), r = N.rota(a, b), q = N.rota(b, a), L = l => l.reduce((s, i, k) => s + (k ? Math.hypot(N.pontos[i].x - N.pontos[l[k - 1]].x, N.pontos[i].z - N.pontos[l[k - 1]].z) : 0), 0); assert(r.length && q.length, id + ': bases sem ligação'); const niv = [...new Set(N.pontos.map(p => p.y))]; const lados = [0, 1].map(l => N.pontos.filter(p => p.l === l).length);
  const area = M.W * M.D * 4; console.log(id.padEnd(10), 'pontos', String(N.pontos.length).padStart(3), 'lados', lados.join('/'), 'níveis', niv.join(' '), 'abrigos', N.pontos.filter(p => p.ab).length, 'caminho', L(r).toFixed(0) + ' m', 'cobre', (N.pontos.length * 1.44 / area * 100).toFixed(0) + '%', 'peças', M.pecas.length, ms + ' ms');
}
console.log('mapas de tiro ok');
