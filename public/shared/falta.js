// Na Gaveta: regras e física do duelo de faltas, usadas pelo servidor e pelo navegador.
// O gol fica no plano x = 0 e a cobrança vem de x negativo. z = lado, y = altura. Metros e segundos.
export const F = {
  goalW: 3, goalH: 2.44, ball: .15,      // meia largura e altura do gol, raio da bola
  runup: .7, grace: .26, lag: .28,       // corrida até a bola, tolerância de rede, atraso visual de quem bate
  aimTime: 20, showTime: 3.4,            // tempo para bater e pausa entre cobranças
  wallDist: 7, wallH: 1.95, manW: .56,   // barreira
  keeperRun: 2.6, keeperMax: 2.3, diveSpeed: 6.6, reach: .44, g: 9.8, curve: 17,
};
export const DIFF = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// cada partida: 4 faltas de lugares diferentes e 1 pênalti para cada jogador
export const KICKS = 5, FOULS = 4;
const AREAS = [ // [nome, ângulo mín, máx (graus), distância mín, máx, homens na barreira]
  ['da ponta esquerda', -46, -41, 16, 17.3, 2], ['da meia esquerda', -28, -14, 17, 21, 3], ['de frente', -7, 7, 18, 23, 4],
  ['da meia direita', 14, 28, 17, 21, 3], ['da ponta direita', 41, 46, 16, 17.3, 2],
];
export function makeSpots(rand = Math.random) {
  const a = AREAS.map(v => [rand(), v]).sort((p, q) => p[0] - q[0]).slice(0, FOULS).map(p => p[1]);
  return a.map(([name, a0, a1, d0, d1, men]) => { const g = (a0 + rand() * (a1 - a0)) * Math.PI / 180, d = d0 + rand() * (d1 - d0); return { x: -d * Math.cos(g), z: d * Math.sin(g), men, name }; });
}
export const PENALTY = { x: -9, z: 0, men: 0, pen: true, name: 'pênalti' };
// barreira: centro e direção, cobrindo o lado do gol mais perto da bola
export function wallOf(s) {
  const tz = clamp(s.z * .25, -1, 1) || .6, d = Math.hypot(s.x, tz - s.z), ux = -s.x / d, uz = (tz - s.z) / d;
  return { x: s.x + ux * F.wallDist, z: s.z + uz * F.wallDist, ux, uz, half: s.men * F.manW / 2 };
}
export const cleanShot = m => ({ z: clamp(m.z, -4.4, 4.4), y: clamp(m.y, .16, 3.6), pow: clamp(m.pow, 0, 1), eff: clamp(m.eff, -1, 1) });
export function flight(s, k) { // tempo de voo até a linha do gol
  return Math.hypot(s.x, k.z - s.z) / (15 + 15 * k.pow);
}
export function ballAt(s, k, t) {
  const T = flight(s, k), a = k.eff * F.curve; // a curva abre no caminho e fecha no alvo
  return { x: s.x - s.x / T * t, y: F.ball + ((k.y - F.ball) / T + F.g * T / 2) * t - F.g * t * t / 2, z: s.z + ((k.z - s.z) / T + a * T / 2) * t - a * t * t / 2 };
}
export function addError(k, rand = Math.random) { // chute forte demais perde a direção
  const e = .05 + Math.max(0, k.pow - .72) * 2.2, a = rand() * 6.283, r = Math.sqrt(rand()) * e;
  return { ...k, z: k.z + Math.cos(a) * r, y: Math.max(.16, k.y + Math.sin(a) * r + Math.max(0, k.pow - .85) * 2) };
}
export function wallHit(s, k) {
  if (!s.men) return null;
  const w = wallOf(s), T = flight(s, k);
  for (let i = 1; i < 120; i++) {
    const t = T * i / 120, p = ballAt(s, k, t), along = (p.x - w.x) * w.ux + (p.z - w.z) * w.uz;
    if (along >= 0) { const side = -(p.x - w.x) * w.uz + (p.z - w.z) * w.ux; return Math.abs(side) < w.half + F.ball && p.y < F.wallH + F.ball * .5 ? { t, p } : null; }
  }
  return null;
}
// mãos do goleiro no instante t. dive = {t, z, y}, z0 = posição na linha
export function handsAt(z0, dive, t) {
  const h = { z: z0, y: 1.15 }; if (!dive || t <= dive.t) return { ...h, u: 0 };
  const dz = dive.z - z0, dy = dive.y - 1.15, D = Math.hypot(dz, dy) || .001, go = Math.min(D, 3.1, F.diveSpeed * (t - dive.t));
  return { z: z0 + dz / D * go, y: h.y + dy / D * go, u: go / D };
}
export function resolve(s, k, z0, dive) {
  const w = wallHit(s, k); if (w) return { r: 'barreira', t: w.t };
  const T = flight(s, k), p = { z: k.z, y: k.y }, az = Math.abs(p.z), res = r => ({ r, t: T });
  if (az > F.goalW + .16 || p.y > F.goalH + .16) return res('fora');
  if (az > F.goalW - .1 || p.y > F.goalH - .1) return res('trave');
  const h = handsAt(z0, dive, T);
  if (h.u > 0) { // braços e corpo formam um segmento das mãos até o quadril
    const qz = z0 + (h.z - z0) * .45, qy = Math.max(.3, .9 + (h.y - 1.15) * .35), vz = qz - h.z, vy = qy - h.y, L = vz * vz + vy * vy || .001, f = clamp(((p.z - h.z) * vz + (p.y - h.y) * vy) / L, 0, 1);
    if (Math.hypot(p.z - h.z - vz * f, p.y - h.y - vy * f) < F.reach) return res('defesa');
  } else if (Math.abs(p.z - z0) < .46 && p.y < 1.95) return res('defesa');
  return { r: 'gol', t: T, gaveta: p.y > F.goalH - .75 && az > F.goalW - .95 };
}

/* ---------- robô ---------- */
const gauss = r => (r() + r() + r() + r() - 2) * 1.2;
export function botShot(s, level, rand = Math.random) {
  const sd = { facil: .75, normal: .42, dificil: .24 }[level]; let k;
  for (let i = 0; i < 40; i++) {
    k = cleanShot({ z: (rand() < .5 ? -1 : 1) * (1.5 + rand() * 1.15), y: .35 + rand() * 1.75, pow: .2 + rand() * (level === 'facil' ? .4 : .58), eff: rand() * 2 - 1 });
    if (!wallHit(s, k)) break;
  }
  return cleanShot({ ...k, z: k.z + gauss(rand) * sd, y: k.y + gauss(rand) * sd * .6 });
}
export function botDive(s, k, z0, level, rand = Math.random) {
  const [slow, sd, wrong] = { facil: [.5, .7, .25], normal: [.4, .42, .14], dificil: [.35, .36, .08] }[level];
  if (s.pen) return { t: -.12 + rand() * .16, z: Math.sign(k.z || 1) * (rand() < wrong + .3 ? -1 : 1) * (1.3 + rand() * 1.1), y: .4 + rand() * 1.3 }; // pênalti é no palpite
  const flip = rand() < wrong ? -1 : 1, t = slow + rand() * .14;
  if (Math.abs(k.z - z0) < .4 && k.y < 1.8 && flip > 0) return null;
  return { t, z: clamp(k.z * flip + gauss(rand) * sd, -3.2, 3.2), y: clamp(k.y + gauss(rand) * sd * .7, .2, 2.5) };
}

/* ---------- placar ---------- */
export function decided(a, b, n) { // a, b = listas de true/false; n = cobranças normais
  const ga = a.filter(Boolean).length, gb = b.filter(Boolean).length;
  if (a.length >= n && b.length >= n) return a.length === b.length && ga !== gb;
  return ga > gb + n - b.length || gb > ga + n - a.length;
}
