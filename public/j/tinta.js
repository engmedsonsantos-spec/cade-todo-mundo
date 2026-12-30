import { jogo, $, clamp, angDif, el, tom, ruido, sfx, Rastro } from '/base.js';
import { cena, letras, T, mapa } from '/cena.js';
import { TI, Malha, borda, noAr, bate } from '/shared/tinta.js';
import { MAPS, move, rayBox, rayWorld } from '/shared/world.js';
import { person, animate } from '/models.js';
await letras();
const COR = ['', '#ff5a3c', '#2f8df0', '#1fc07f', '#b04ad8', '#e0a800', '#e0608a', '#12a5b8'], PX = 44;
let g = null, M = null, chave = '', olha = 0, enviado = 0, tela, ctx, tex, piso, suja = false; const eu = { x: 0, y: 0, z: 0, vy: 0, ground: true, r: 0, a: 0 };
const S = jogo({
  id: 'tinta', titulo: 'Borrou Tudo', trava: true, pitchMin: -1.2, pitchMax: .6,
  lead: 'Guerra de tinta, cada um por si. Pinte o chão da sua cor, borre os outros e termine com a maior área.',
  opcoes: { mapa: ['Mapa', [['sorteio', 'Um diferente por rodada'], ...Object.entries(MAPS).map(([k, m]) => [k, m.nome])]] },
  como: ['Mire no chão e segure o clique para pintar. No fim de 2 minutos, vence quem tiver a maior área.', 'Segure Shift em cima da sua cor para deslizar rápido e encher o tanque de tinta.', 'A cor dos outros deixa você lento.', 'Três acertos borram um adversário: ele sai por 3 segundos e o chão em volta vira seu.', 'São 3 rodadas, cada uma em um mapa.'],
  hud: `<div class="box topo"><span class="tt y" id="clock"></span><div id="pct" style="display:flex;width:min(430px,44vw);height:30px;border-radius:9px;overflow:hidden;background:#566077"></div></div>
    <div class="box base" id="baixo"><div>Tinta no tanque<div class="barra" style="width:210px"><i id="tq"></i></div></div><div>Vida<div class="balas r" id="hp"></div></div></div><div id="cross" class="shoot"></div><ul id="who"></ul>`,
  dica: m => m.pos ? `Mapa: ${MAPS[m.mapa].nome}. Segure o clique e saia pintando.` : 'Enquanto isso, assista à rodada.',
  aoRodada(m) {
    carrega(m.mapa, m.seed, false, true); g = { rastro: new Rastro(.12), vivo: !!m.pos, cores: new Map(m.cores), minha: new Map(m.cores).get(S.id) || 0, bon: new Map(), jatos: [], tiro: 0, tq: 100, malha: new Malha(M), pct: [0, 0, 0, 0] }; if (m.pos) poe(m.pos); S.pitch = -.42; S.teclas(m.pos ? [['WASD', 'correr'], ['Clique', 'segurar e atirar tinta'], ['Shift', 'deslizar na sua cor e recarregar'], ['Espaço', 'pular']] : [['Clique', 'trocar de jogador']]); $('baixo').hidden = !m.pos; $('tq').style.background = COR[g.minha] || '#fff'; hp(TI.vida); quem();
  },
  aoSala() { if (g) quem(); },
  msg(m) {
    if (m.t === 's') g.rastro.recebe(m.e, performance.now() / 1000);
    else if (m.t === 'malha') { const b = Uint8Array.from(atob(m.m), c => c.charCodeAt(0)); ctx.clearRect(0, 0, tela.width, tela.height); g.malha.dono.set(b); for (let j = 0; j < g.malha.H; j++) for (let i = 0; i < g.malha.W; i++) { const c = b[j * g.malha.W + i]; if (c) { ctx.fillStyle = COR[c]; ctx.beginPath(); ctx.arc((i + .5) * TI.cel * PX, (j + .5) * TI.cel * PX, TI.cel * PX * .78, 0, 7); ctx.fill(); } } suja = true; }
    else if (m.t === 'sp') { g.malha.pinta(m.x, m.z, m.r, m.c, m.s); mancha(m); }
    else if (m.t === 'j') { const o = new T.Mesh(gota, new T.MeshLambertMaterial({ color: COR[m.c] })); o.castShadow = true; C.s.add(o); g.jatos.push({ ...m, m: o, tt: 0, u: m.o }); const d = Math.hypot(m.o[0] - C.cam.position.x, m.o[2] - C.cam.position.z); if (d < 14) tom(430 + Math.random() * 90, 150, .09, 'triangle', .22 * (1 - d / 15)); }
    else if (m.t === 'pct') barra(m.p); else if (m.t === 'eu') { g.tq = m.tq; $('tq').style.width = m.tq + '%'; hp(m.hp); } else if (m.t === 'fix') { [eu.x, eu.y, eu.z] = m.p; eu.vy = 0; }
    else if (m.t === 'ai') { S.machuca(); tom(260, 120, .16, 'sawtooth', .16); } else if (m.t === 'pou') { sfx.ok(); $('cross').classList.add('hit'); setTimeout(() => $('cross').classList.remove('hit'), 150); }
    else if (m.t === 'borrou') { const a = S.pl(m.por), b = S.pl(m.quem); S.feed(`${a?.name} borrou ${b?.name}`); C.solta(m.x, 1, m.z, COR[m.c], 40, { v: 5, tam: .13, vida: 1.1 }); ruido(.5, .3, 500); if (m.quem === S.id) { g.vivo = false; g.caido = true; hp(0); S.big('Te borraram!', 1.8, COR[m.c]); } else if (m.por === S.id) S.big('Borrou!', 1, '#ffcf33'); }
    else if (m.t === 'volta') { g.vivo = true; g.caido = false; poe(m.p); }
  },
  limpar() { if (!g) return; for (const [, b] of g.bon) { C.tira(b.m); C.tira(b.n); } for (const j of g.jatos) C.s.remove(j.m); g = null; chave = ''; },
  clique() { if (g && !g.vivo && !g.caido) olha++; }, quadro, vitrine,
});
const C = cena(S, { fov: 60 }), gota = new T.IcosahedronGeometry(.11, 1);
function poe([x, z, r]) { eu.x = x; eu.z = z; eu.y = eu.vy = 0; eu.r = S.yaw = r; }
function hp(n) { $('hp').replaceChildren(...Array.from({ length: TI.vida }, (_, i) => el('i', null, i < n ? '' : 'off'))); }
function quem() { $('who').replaceChildren(...S.room.players.filter(p => g.cores.has(p.id)).map(p => { const l = el('li'), d = el('span', null, 'dot'); d.style.background = COR[g.cores.get(p.id)]; l.append(d, el('span', p.name + (p.id === S.id ? ' (você)' : ''))); return l; })); $('who').style.top = '16px'; $('who').style.left = '16px'; }
function barra(p) { g.pct = p; const s = p.reduce((a, b) => a + b, 0) || 1; $('pct').replaceChildren(...p.map((v, i) => { const e = el('span', v >= s * .09 ? Math.round(v) + '%' : ''); e.style.cssText = `width:${v / s * 100}%;background:${COR[i + 1]};text-align:center;line-height:30px;font-size:16px;transition:width .4s`; return e; })); }
function carrega(id, seed, all, teto) { const k = id + seed + teto; if (k === chave) return; chave = k; if (M) C.tira(M.g); if (piso) C.tira(piso); M = mapa(C, id, seed, all, { teto }); C.sun.position.set(7, 24, 9); C.sombra(17, 14, 45); const d = M.def; tela = document.createElement('canvas'); tela.width = d.w * PX; tela.height = d.d * PX; ctx = tela.getContext('2d'); tex = new T.CanvasTexture(tela); tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter; piso = C.piso(d.w, d.d, new T.MeshLambertMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), 0, .012, 0); }
function mancha({ x, z, r, c, s }) {
  const X = (x + M.def.w / 2) * PX, Y = (z + M.def.d / 2) * PX; ctx.fillStyle = COR[c]; ctx.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, q = r * borda(a, s) * 1.06 * PX; ctx.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } ctx.fill(); for (let i = 0; i < 6; i++) { const a = s * 1.7 + i * 2.1, l = r * (1.05 + (s * (i + 3) % 7) * .05) * PX; ctx.beginPath(); ctx.arc(X + Math.cos(a) * l, Y + Math.sin(a) * l, (.04 + (s * (i + 2) % 5) * .018) * PX * (1 + r), 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ffffff38'; ctx.beginPath(); ctx.ellipse(X - r * PX * .3, Y - r * PX * .32, r * PX * .16, r * PX * .08, -.6, 0, 7); ctx.fill(); suja = true;
}
let upl = 0; const A = new T.Vector3(), D = new T.Vector3();
function anda(dt, now) {
  const { f, s } = S.livre() ? S.eixo() : { f: 0, s: 0 }, l = Math.hypot(f, s) || 1, em = g.malha.em(eu.x, eu.z), sh = S.k('ShiftLeft', 'ShiftRight') && em === g.minha && eu.y < .2, solta = S.r.phase === 'play' || S.r.phase === 'prep'; g.desl = sh; const v = !solta ? 0 : sh ? TI.desliza : em && em !== g.minha && eu.y < .1 ? TI.devagar : TI.anda;
  if (S.k('Space') && eu.ground && solta && S.livre()) { eu.vy = 5.2; eu.ground = false; } const vx = (Math.sin(S.yaw) * f - Math.cos(S.yaw) * s) / l * v, vz = (Math.cos(S.yaw) * f + Math.sin(S.yaw) * s) / l * v, n = Math.max(1, Math.ceil(dt / .02)); for (let i = 0; i < n; i++) move(eu, vx, vz, dt / n, TI.corpo, M.solids);
  const atira = S.botao && !sh && S.r.phase === 'play' && S.livre(), mexe = f || s; eu.r += angDif(eu.r, atira ? S.yaw : mexe ? Math.atan2(vx, vz) : eu.r) * Math.min(1, dt * 14); eu.a = sh ? 4 : mexe ? 1 : 0;
  if (now - enviado > .05) { enviado = now; S.send({ t: 'm', p: [eu.x, eu.y, eu.z, eu.r, eu.a].map(q => +q.toFixed(3)) }); }
  if (atira && performance.now() - g.tiro > TI.cad) { if (g.tq >= TI.custo) { g.tiro = performance.now(); const o = C.cam.position, d = C.cam.getWorldDirection(D), m = Math.max(0, (eu.x - o.x) * d.x + (eu.y + 1.2 - o.y) * d.y + (eu.z - o.z) * d.z) + .6, t = Math.min(16, rayWorld(o, d, M.solids, m)); S.send({ t: 'tiro', p: [o.x + d.x * t, o.y + d.y * t, o.z + d.z * t].map(q => +q.toFixed(2)) }); } else if (performance.now() - (g.seco || 0) > 1200) { g.seco = performance.now(); S.feed('Sem tinta! Deslize na sua cor com Shift'); tom(180, 150, .1, 'square', .08); } }
}
function camera(p, dist, lado) { const y = S.yaw, q = S.pitch; A.set(p.x, p.y + (g.desl ? 1 : 1.6), p.z); const fx = Math.sin(y) * Math.cos(q), fy = Math.sin(q), fz = Math.cos(y) * Math.cos(q), V = new T.Vector3(-fx * dist - Math.cos(y) * lado, -fy * dist + .15, -fz * dist + Math.sin(y) * lado), L = V.length(); V.divideScalar(L); let t = L + .2; for (const b of M.solids) if (!(A.x > b.x0 - .05 && A.x < b.x1 + .05 && A.y > b.y0 && A.y < b.y1 && A.z > b.z0 - .05 && A.z < b.z1 + .05)) t = Math.min(t, rayBox(A, V, b)); t = Math.max(.05, t - .2); C.cam.position.copy(A).addScaledVector(V, t); C.cam.lookAt(C.cam.position.x + fx, C.cam.position.y + fy, C.cam.position.z + fz); return t; }
function boneco(id) { let b = g.bon.get(id); if (!b) { const p = S.pl(id), c = COR[g.cores.get(id)] || '#888', m = person(c, true); C.s.add(m); const poca = new T.Mesh(new T.SphereGeometry(.42, 18, 10), new T.MeshLambertMaterial({ color: c })); poca.scale.set(1, .32, 1); poca.visible = false; m.add(poca); b = { m, n: C.nome(p?.name || '?', c), poca }; g.bon.set(id, b); } return b; }
function quadro(dt, now) {
  C.semVitrine(); const t = performance.now() / 1000; if (g.vivo) anda(dt, now); const ids = [...g.rastro.m.keys()]; let perto = 9; const onde = id => { const l = g.rastro.em(id, t); return l && { x: l[1], y: l[2], z: l[3], r: l[4], a: l[5] }; }; if (g.vivo || g.caido) perto = camera(eu, g.caido ? 5 : 3.7, .55); else { const p = onde(ids[olha % (ids.length || 1)]); if (p) camera(p, 4.6, 0); }
  for (const [id, b] of g.bon) if (!g.rastro.m.has(id)) b.m.visible = b.n.visible = false;
  for (const id of ids) { const meu = id === S.id && g.vivo, p = meu ? eu : onde(id); if (!p) continue; const b = boneco(id), dz = p.a === 4; b.m.visible = !(meu && perto < .7); b.n.visible = id !== S.id; b.m.position.set(p.x, p.y, p.z); b.m.rotation.y = p.r; b.n.position.set(p.x, p.y + (dz ? .8 : 2.05), p.z); b.m.children.forEach(c => c.visible = c === b.poca ? dz : !dz); if (!dz) animate(b.m, now, p.a === 1, meu ? S.pitch * .6 : 0); else if (Math.random() < .3) C.solta(p.x, .15, p.z, COR[g.cores.get(id)], 1, { v: 2, tam: .08, vida: .4 }); }
  for (let i = g.jatos.length; i--;) { const j = g.jatos[i]; j.tt += dt; const p = noAr(j.o, j.v, j.tt), h = bate(j.u, p, M.solids); j.u = p; j.m.position.set(...p); j.m.scale.setScalar(.7 + j.tt); if (h || j.tt > 2.5) { C.s.remove(j.m); j.m.material.dispose(); g.jatos.splice(i, 1); if (h) C.solta(h[0], h[1] + .05, h[2], COR[j.c], 5, { v: 2.4, tam: .07, vida: .45 }); } }
  if (suja && now - upl > .09) { upl = now; suja = false; tex.needsUpdate = true; } C.bits(dt); C.desenha();
}
let vs = 0, vq = 1;
function vitrine(now) { const r = S.room?.cfg.mapa, id = r && r !== 'sorteio' ? r : 'galpao', antes = chave; carrega(id, 1, true, false); if (chave !== antes) vq = 1; if (now - vs > .12 && vq < 260) { vs = now; vq++; const R = k => Math.abs(Math.sin(vq * k) * 43758.5) % 1; const c = 1 + vq % 4, cx = [-.5, .5, .5, -.5][c - 1], cz = [-.5, -.5, .5, .5][c - 1]; for (let i = 0; i < 3; i++) mancha({ x: M.def.w / 2 * clamp(cx + (R(1.3 + i) - .5) * 1.15, -.97, .97), z: M.def.d / 2 * clamp(cz + (R(2.7 + i) - .5) * 1.15, -.97, .97), r: .7 + R(3.1 + i) * .5, c, s: vq + i }); } if (suja && now - upl > .1) { upl = now; suja = false; tex.needsUpdate = true; } C.vitrine(M.def.w * .56, M.def.w * .46, now); }
S.liga(); if (location.hash === '#teste') window.__jogo = { S, eu, g: () => g, C };
