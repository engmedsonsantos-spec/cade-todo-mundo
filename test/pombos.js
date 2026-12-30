// Confere os mapas do Pombo Infiltrado: pouso alcançável, poleiros, saídas e área livre.
import assert from 'node:assert'; import { POMBAL, P } from '../public/shared/pombo-mapas.js'; import { blocked, move } from '../public/shared/world.js';
for (const id in POMBAL) {
  const M = POMBAL[id], S = M.solidos(), [a, b, c, d] = M.area, livre = (x, y, z) => !blocked({ x, y, z }, P.corpo, S), q = M.pouso;
  const pousa = [0, 1, -1, .6, -.6].flatMap(i => [0, 1, -1, .6, -.6].map(k => [q.x + i * q.rx * .8, q.z + k * q.rz * .8])).filter(([x, z]) => livre(x, q.y + .01, z)).some(([x, z]) => { const e = { x, y: q.y + .25, z, vy: 0, ground: false }; for (let i = 0; i < 100; i++) move(e, 0, 0, .02, P.corpo, S); return Math.abs(e.y - q.y) < .12; }); assert(pousa, id + ': pouso não segura o pombo');
  let n = 0, t = 0; for (let x = a; x <= b; x += .4) for (let z = c; z <= d; z += .4) { t++; if (livre(x, 0, z)) n++; }
  // busca em grade 3D: do chão até o pouso voando
  const g = .3, gy = .1, K = (x, y, z) => x + ',' + y + ',' + z, [ix, iz] = M.inicio[0], fila = [[Math.round(ix / g), 0, Math.round(iz / g)]], v = new Set([K(...fila[0])]); let ok = false; while (fila.length && v.size < 900000) { const [x, y, z] = fila.pop(); if (Math.abs(x * g - q.x) < q.rx && Math.abs(z * g - q.z) < q.rz && Math.abs(y * gy - q.y) < .4 && y * gy >= q.y - .05) { ok = true; break; } for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) { const X = x + i, Y = y + j, Z = z + k, s = K(X, Y, Z); if (Y < 0 || Y * gy > 6.6 || X * g < a - .5 || X * g > b + .5 || Z * g < c - 3 || Z * g > d + .5 || v.has(s) || !livre(X * g, Y * gy + .01, Z * g)) continue; v.add(s); fila.push([X, Y, Z]); } }
  assert(ok, id + ': não dá para voar até o pouso'); for (const [x, z] of M.inicio) assert(livre(x, 0, z), id + ': saída tapada'); const pl = M.poleiros.filter(p => livre(p.x, p.y + .01, p.z)).length; assert(pl >= 12, id + ': poucos poleiros ' + pl); console.log(id, `chão livre ${Math.round(n / t * 100)}%`, 'poleiros', pl, 'peças', S.length);
}
console.log('mapas do pombo ok');
