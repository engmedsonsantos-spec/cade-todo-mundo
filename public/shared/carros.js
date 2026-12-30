// Gol de Placa: física do carro e da bola, igual no servidor e no navegador.
export const CA = { L: 22, D: 14, gw: 3.6, gh: 3, gd: 2.4, teto: 12, R: 1.25, max: 14.5, turbo: 21, volta: 6, grav: 17, pads: [[0, 11], [0, -11], [-16, 9.5], [16, 9.5], [-16, -9.5], [16, -9.5]], pad: 40, padT: 6000 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const novoCarro = (x = 0, z = 0, r = 0) => ({ x, y: 0, z, r, vx: 0, vy: 0, vz: 0, tb: 40, pulos: 0, liga: false });
export function passoCarro(c, i, dt) { // i: { f, s, turbo, pulo }
  const fx = Math.sin(c.r), fz = Math.cos(c.r); let f = c.vx * fx + c.vz * fz, l = c.vx * fz - c.vz * fx; const chao = c.y <= .001; c.liga = !!i.turbo && c.tb > 0; if (c.liga) c.tb = Math.max(0, c.tb - 30 * dt); else c.tb = Math.min(100, c.tb + CA.volta * dt);
  if (chao) {
    const alvo = i.f > 0 ? CA.max : i.f < 0 ? -9 : 0; if (c.liga) f = Math.min(CA.turbo, f + 34 * dt); else if (i.f) f += clamp(alvo - f, -(f > 0 && i.f < 0 ? 42 : 20) * dt, (f < 0 && i.f > 0 ? 42 : 20) * dt); else f -= clamp(f, -9 * dt, 9 * dt);
    l *= Math.exp(-(i.freio ? 1.6 : 7) * dt); c.r -= i.s * (i.freio ? 3.7 : 2.75) * clamp(Math.abs(f) / 5, 0, 1) * (f < -.5 ? -1 : 1) * dt; c.pulos = 0;
  } else { c.r -= i.s * 2.4 * dt; if (c.liga) { f = Math.min(CA.turbo, f + 16 * dt); c.vy += 13 * dt; } }
  const gx = Math.sin(c.r), gz = Math.cos(c.r), q = chao ? 1 : 0; c.vx = (q ? gx : fx) * f + (q ? gz : fz) * l; c.vz = (q ? gz : fz) * f - (q ? gx : fx) * l;
  if (i.pulo && c.pulos < 2) { c.vy = c.pulos ? Math.max(c.vy, 0) + 6 : 7; c.pulos++; c.y = Math.max(c.y, .002); } c.vy -= CA.grav * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.y <= 0) { c.y = 0; if (c.vy < 0) c.vy = 0; } if (c.y > CA.teto - 2) { c.y = CA.teto - 2; c.vy = Math.min(0, c.vy); }
  const m = 1.15, gol = Math.abs(c.z) < CA.gw - .8 && c.y < CA.gh - 1, X = gol ? CA.L + CA.gd - m : CA.L - m; if (Math.abs(c.x) > X) { c.x = Math.sign(c.x) * X; c.vx *= -.25; } const Z = Math.abs(c.x) > CA.L - .4 ? CA.gw - .8 : CA.D - m; if (Math.abs(c.z) > Z) { c.z = Math.sign(c.z) * Z; c.vz *= -.25; } return c;
}
export function passoBola(b, dt) {
  const n = Math.max(1, Math.ceil(dt / .012)); dt /= n; for (let k = 0; k < n; k++) {
    b.vy -= 13 * dt; const d = Math.exp(-.28 * dt); b.vx *= d; b.vz *= d; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const R = CA.R;
    if (b.y < R) { b.y = R; if (b.vy < 0) b.vy = b.vy < -1.2 ? -b.vy * .7 : 0; const a = Math.exp(-.55 * dt); b.vx *= a; b.vz *= a; } if (b.y > CA.teto - R) { b.y = CA.teto - R; b.vy = -Math.abs(b.vy) * .7; }
    const boca = Math.abs(b.z) < CA.gw - R * .55 && b.y < CA.gh - R * .35, dentro = Math.abs(b.x) > CA.L; if (dentro) { const s = Math.sign(b.x); if (Math.abs(b.x) > CA.L + CA.gd - R * .6) { b.x = s * (CA.L + CA.gd - R * .6); b.vx *= -.3; } if (Math.abs(b.z) > CA.gw - R) { b.z = Math.sign(b.z) * (CA.gw - R); b.vz *= -.4; } if (b.y > CA.gh - R * .6) { b.y = CA.gh - R * .6; b.vy = -Math.abs(b.vy) * .4; } } else { if (!boca && Math.abs(b.x) > CA.L - R) { b.x = Math.sign(b.x) * (CA.L - R); b.vx = -b.vx * .78; } if (Math.abs(b.z) > CA.D - R) { b.z = Math.sign(b.z) * (CA.D - R); b.vz = -b.vz * .78; } }
  } return b;
}
export const gol = b => Math.abs(b.x) > CA.L + CA.R * .7 ? Math.sign(b.x) : 0;
export function toque(c, b) { // carro bate na bola; devolve a força (0 = não encostou)
  const s = Math.sin(c.r), k = Math.cos(c.r), dx = b.x - c.x, dy = b.y - (c.y + .62), dz = b.z - c.z, lx = dx * k - dz * s, lz = dx * s + dz * k, qx = clamp(lx, -.85, .85), qy = clamp(dy, -.6, .6), qz = clamp(lz, -1.5, 1.5); let nx = lx - qx, ny = dy - qy, nz = lz - qz, d = Math.hypot(nx, ny, nz); if (d >= CA.R) return 0; if (d < .001) { nx = 0; ny = 1; nz = 0; d = 1; }
  nx /= d; ny /= d; nz /= d; const X = nx * k + nz * s, Z = -nx * s + nz * k, r = (c.vx - b.vx) * X + (c.vy - b.vy) * ny + (c.vz - b.vz) * Z, p = CA.R - Math.min(d, CA.R); b.x += X * p; b.y = Math.max(CA.R, b.y + ny * p); b.z += Z * p; if (r <= 0) return .01; const j = r * 1.45 + 1.2; b.vx += X * j; b.vy += Math.max(0, ny) * j + Math.min(4.5, r * .22); b.vz += Z * j; const v = Math.hypot(b.vx, b.vy, b.vz); if (v > 32) { b.vx *= 32 / v; b.vy *= 32 / v; b.vz *= 32 / v; } return r;
}
export function trombada(a, o) { const dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz); if (d > 2 || d < .001 || Math.abs(a.y - o.y) > 1.2) return 0; const nx = dx / d, nz = dz / d, r = (o.vx - a.vx) * nx + (o.vz - a.vz) * nz; a.x += nx * (2 - d) * .55; a.z += nz * (2 - d) * .55; if (r > 0) { a.vx += nx * r * .8; a.vz += nz * r * .8; } return Math.max(0, r); }
export const largada = (time, i) => { const s = time ? 1 : -1; return { x: s * (i ? 15 : 9), z: i ? 0 : s * 3.5, r: s > 0 ? -Math.PI / 2 : Math.PI / 2 }; };
