// Confere os mapas: nada fora do lugar, portas livres, tudo alcançável.
import { MAPS, buildMap, overlaps, blocked, body, TYPES } from '../public/shared/world.js';
let bad = 0; const err = m => { bad++; console.log('  x', m); };
for (const id in MAPS) {
  const m = buildMap(id, 1, true), W = m.def.w / 2, D = m.def.d / 2; console.log(id, m.props.length, 'objetos');
  const n = p => `${p.type}(${p.x.toFixed(2)},${p.z.toFixed(2)},y${p.y})`;
  for (const p of m.props) {
    if (!TYPES[p.type]) err('tipo ' + p.type);
    for (const w of m.walls) if (overlaps(p.box, w, .03)) err(n(p) + ' na parede');
    for (const q of m.props) if (q.i > p.i && overlaps(p.box, q.box, .06)) err(n(p) + ' x ' + n(q));
    if (TYPES[p.type].parede) continue;
    if (p.y > 0 && !m.props.some(q => Math.abs(q.box.y1 - p.y) < .03 && q.box.x0 < p.x && q.box.x1 > p.x && q.box.z0 < p.z && q.box.z1 > p.z)) err(n(p) + ' flutuando');
  }
  const b = body(null), g = .2, seen = new Set(), q = [m.def.seeker]; const k = (x, z) => Math.round(x / g) + ',' + Math.round(z / g);
  seen.add(k(...q[0])); if (blocked({ x: q[0][0], y: 0, z: q[0][1] }, b, m.solids)) err('início do caçador bloqueado');
  while (q.length) { const [x, z] = q.pop(); for (const [a, c] of [[g, 0], [-g, 0], [0, g], [0, -g]]) { const X = x + a, Z = z + c, K = k(X, Z); if (seen.has(K) || Math.abs(X) > W || Math.abs(Z) > D || blocked({ x: X, y: 0, z: Z }, b, m.solids)) continue; seen.add(K); q.push([X, Z]); } }
  for (const [x, z] of m.def.hiders) { if (blocked({ x, y: 0, z }, b, m.solids)) err('início bloqueado ' + x + ',' + z); if (![-1, 0, 1].some(i => [-1, 0, 1].some(j => seen.has(k(x + i * g, z + j * g))))) err('inalcançável ' + x + ',' + z); }
  for (const w of m.def.walls) for (const d of w.doors) { const [x, z] = w.ax === 'x' ? [d, w.c] : [w.c, d]; if (![-1, 0, 1].some(i => [-1, 0, 1].some(j => seen.has(k(x + i * g, z + j * g))))) err('porta fechada ' + x + ',' + z); }
  console.log('  área alcançável', (seen.size * g * g).toFixed(0), 'm² de', m.def.w * m.def.d);
}
console.log(bad ? bad + ' problemas' : 'mapas ok'); process.exit(bad ? 1 : 0);
