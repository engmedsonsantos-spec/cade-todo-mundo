import { jogo, $, clamp, lerp, angDif, el, tom, ruido, sfx, Rastro } from '/base.js';
import { cena, letras } from '/cena.js';
import { R, PISTAS, Mapa, corpo, passo, cafe } from '/shared/rush.js';
import { PistaCena, Gente, solta } from './rush-cena.js';
await letras();
const ids = t => Object.entries(PISTAS).filter(([, m]) => m.tipo === t).map(([k, m]) => [k, m.nome]), DICA = { teclado: 'A tecla pisada fica laranja e despenca. Não pare!', ultimatecla: 'A tecla pisada fica laranja e despenca. Não pare!', andares: 'O quadrado pisado cai. São quatro andares até o chão.', calendario: 'Saia do dia que piscar em laranja.', ponteiros: 'Pule os ponteiros. Eles aceleram.', cadeira: 'Pule os ponteiros. Eles aceleram.', paredes: 'Passe pelo vão dos arquivos.', papeis: 'Desvie das bolas de papel.', cafesobe: 'O café sobe. Quem cair nele está fora.' };
const MOV = [['WASD', 'correr'], ['Espaço', 'pular'], ['Shift', 'mergulhar'], ['Clique', 'empurrar ou segurar']];
let g = null, M = null, P = null, chave = '', c = corpo(0, 0, 0), acum = 0, enviado = 0, quem = 0, cam = { x: 0, y: 0, z: 0 }, pulo = 0, merg = 0, aperta = 0;
const S = jogo({
  id: 'rush', titulo: 'Hora do Rush', trava: true, vagas: 10, pitchMin: -.95, pitchMax: .25, esperaPlacar: 2600,
  lead: 'Todo mundo atrasado para bater o ponto. Corra, pule e mergulhe por pistas malucas. Os últimos ficam pelo caminho.',
  opcoes: { mapa: ['O que jogar', [['copa', 'Torneio: 3 fases, 30 pistas'], ['corridas', '3 corridas'], ['arenas', '3 arenas de sobrevivência'], ...ids('corrida'), ...ids('sobra').map(([k, n]) => [k, 'Arena: ' + n]), ...ids('final').map(([k, n]) => [k, 'Final: ' + n])]], vagas: ['Quantos na pista', [[4, '4'], [6, '6'], [8, '8'], [10, '10']]], sai: ['No torneio', [['sim', 'Os últimos são eliminados'], ['nao', 'Todos jogam as 3 fases']]] },
  como: ['WASD corre, Espaço pula e Shift mergulha. Pular e mergulhar no ar leva você mais longe.', 'Nas corridas, quem cai volta para o último ponto seguro. Chegue antes que as vagas acabem.', 'Nas arenas, quem cai está fora da fase. Fique de pé até sobrarem poucos.', 'Clique perto de alguém para empurrar. Segure o botão para agarrar e atrasar a pessoa.', 'No torneio são 3 fases: corrida, corrida ou arena, e a final. Quem vence a final é o campeão.'],
  hud: `<div class="box topo"><span id="fase"></span><span class="tt y" id="clock"></span><span><span id="rotq"></span> <b class="tt y" id="nq"></b></span></div>
    <div class="box" id="pos" style="left:16px;top:16px;min-width:206px"><div class="tt y" style="font-size:21px" id="nomeP"></div><div id="lis"></div></div>
    <div id="prog"><em></em></div><p id="vendo" class="box" hidden></p>`,
  dica: m => (PISTAS[m.mapa].tipo === 'corrida' ? `Pista: ${PISTAS[m.mapa].nome}. ` : `${PISTAS[m.mapa].nome}. `) + (DICA[m.mapa] || 'Corra até a chegada.'),
  aoRodada(m) {
    carrega(m.mapa, m.seed); g = { m, rastro: new Rastro(.13), eu: m.eu && !m.passou, gente: new Map(), tags: new Map(), k0: performance.now() / 1000 - m.k, off: null, seq: m.seq, prog: new Map(), chegou: new Set(), fora: new Set(), cp: 0 };
    for (const i of m.queb) { M.quebradas.add(i); P.quebra(i); } for (const [n, s, d] of m.tec) { M.plats[n].some = s; M.plats[n].dur = d; } if (m.pos) { c = corpo(...m.pos); cam = { x: c.x, y: c.y, z: c.z }; S.yaw = M.sobra ? c.r : 0; S.pitch = M.sobra ? -.5 : -.3; }
    const copa = S.room.cfg.mapa === 'copa'; S.txt('fase', m.total > 1 || copa ? `Fase ${m.n} de ${m.total}` : 'Fase única'); S.txt('nomeP', PISTAS[m.mapa].nome); conta(); lista(); S.teclas(g.eu ? MOV : [['Clique', 'trocar de pessoa']]); $('prog').hidden = M.sobra; barra(); S.big(PISTAS[m.mapa].nome, 2.2, '#ffcf33');
  },
  aoFase(m) { if (m.phase === 'play') S.big('Valendo!', .9, '#ffcf33'); },
  msg(m) {
    const agora = performance.now() / 1000;
    if (m.t === 's') { const o = agora - S.ping / 2000 - m.k / 1000; g.off = g.off == null ? o : Math.abs(o - g.off) > .5 ? o : o < g.off ? lerp(g.off, o, .25) : lerp(g.off, o, .02); g.rastro.recebe(m.e, agora); if (!M.sobra) for (const e of m.e) g.prog.set(e[0], Math.max(0, Math.min(1, (e[3] - 5) / (M.fim - 5)))); }
    else if (m.t === 'volta') { if (m.id === S.id) { const r = S.yaw; if (!m.fix) { sfx.ruim(); } c = corpo(...m.p, m.fix ? c.r : 0); g.seq = m.n; if (!m.fix) { S.yaw = 0; cam = { ...c }; } } else g.rastro.m.delete(m.id); }
    else if (m.t === 'queb') { M.quebradas.add(m.i); const p = P.quebra(m.i); if (p) { C.solta(p.x, p.y + 1.4, p.z, ['#ffcf33', '#f0b51c', '#e8452a'], 16, { v: 6, tam: .25 }); if (Math.abs(p.z - cam.z) < 25) ruido(.35, .18, 700); } }
    else if (m.t === 'tec') { M.plats[m.n].some = m.s; M.plats[m.n].dur = m.d; }
    else if (m.t === 'chegou') { g.chegou.add(m.id); conta(); const p = S.pl(m.id); if (m.id === S.id) { g.fim = agora; S.big(`${m.l}º lugar!`, 2, '#ffcf33'); sfx.vitoria(); C.solta(c.x, c.y + 1.5, c.z, ['#ffcf33', '#e8452a', '#58c4dd', '#35c46a', '#fff'], 46, { v: 6, tam: .12, vida: 1.8, g: 5 }); } else { S.feed(`${p?.name} chegou em ${m.l}º`); sfx.bip(); } }
    else if (m.t === 'fora') { g.fora.add(m.id); conta(); const p = S.pl(m.id); if (m.id === S.id) { g.eu = false; S.big('Caiu!', 1.8, '#ff8a70'); sfx.ruim(); S.teclas([['Clique', 'trocar de pessoa']]); } else S.feed(`${p?.name} caiu`); }
    else if (m.t === 'segura') { c.preso = .35; if (agora - (g.avisou || 0) > 2) { g.avisou = agora; S.feed(`${S.pl(m.de)?.name} está segurando você!`); } }
    else if (m.t === 'tranco' && !c.livre) { Object.assign(c, { vx: m.d[0] * 6, vz: m.d[1] * 6, vy: 3.4, tonto: .45, livre: 1.2, ground: false }); ruido(.4, .12, 500); S.machuca(); }
  },
  aoFim(m) { g.fimR = m; g.acabou = performance.now(); if (!g.m.eu && !m.passam.includes(S.id)) return; const ok = m.passam.includes(S.id), i = m.ordem.indexOf(S.id) + 1; const copa = S.room.cfg.mapa === 'copa'; if (m.last && ok && i === 1) { S.big('Você venceu!', 2.4, '#ffcf33'); sfx.vitoria(); } else if (g.m.elim && !m.last) { S.big(ok ? 'Classificado!' : 'Eliminado', 2.2, ok ? '#7fe3a0' : '#ff8a70'); ok ? sfx.ok() : sfx.ruim(); } else S.big(`${i}º lugar`, 2, '#ffcf33'); },
  limpar() { if (!g) return; for (const p of g.gente.values()) { C.tira(p.g); solta(p.g); } for (const t of g.tags.values()) C.tira(t); g = null; chave = ''; $('vendo').hidden = true; },
  clique() { if (!g?.eu) quem++; else aperta = performance.now(); },
  solta() { if (g?.eu && aperta && performance.now() - aperta < 260 && podeir()) { const o = alvo(); if (o) { S.send({ t: 'tranco', id: o }); ruido(.3, .1, 420); } } aperta = 0; },
  tecla(k) { if (k === 'Space') pulo = .13; if (k === 'ShiftLeft' || k === 'ShiftRight') merg = .1; }, quadro, vitrine,
});
const C = cena(S, { fov: 58, sombra: 24 }), podeir = () => S.r?.phase === 'play' || (S.r?.phase === 'end' && g.chegou.has(S.id));
function carrega(id, seed) { const k = id + seed; if (k === chave) return; chave = k; P?.fim(); M = new Mapa(id, seed); P = new PistaCena(C, M, S.light); P.bate = d => ruido(.35 * (1 - d / 18), .16, 180); C.sombra(26, 24, 95); }
const T = () => performance.now() / 1000 - (g.off ?? g.k0);
function conta() { const m = g.m; if (M.sobra) { S.txt('rotq', 'Ainda de pé'); S.txt('nq', `${m.np - g.fora.size}` + (m.quota > 1 ? `, passam ${m.quota}` : '')); } else { S.txt('rotq', 'Chegaram'); S.txt('nq', `${g.chegou.size} / ${m.quota}`); } }
function lista() {
  if (M.sobra) { const d = el('div', DICA[g.m.mapa]); d.style.maxWidth = '230px'; $('lis').replaceChildren(d); return; }
  const v = S.room.players.filter(p => g.prog.has(p.id) && !g.fora.has(p.id)).map(p => [p, g.chegou.has(p.id) ? 9 - [...g.chegou].indexOf(p.id) * .1 : g.prog.get(p.id)]).sort((a, b) => b[1] - a[1]).map((x, i) => [...x, i + 1]), top = v.slice(0, 5), eu = v.find(x => x[0].id === S.id); if (eu && eu[2] > 5) top[4] = eu;
  $('lis').replaceChildren(...top.map(([p, q, i]) => { const l = el('div', null, 'linha'), d = el('i'); d.style.cssText = `background:${p.color};border-radius:50%`; const n = el('span', `${i}º ${p.name}`), b = el('b', q > 1 ? 'chegou' : Math.round(q * 100) + '%'); b.style.cssText = 'margin-left:auto;padding-left:20px'; if (p.id === S.id) l.style.color = '#ffcf33'; l.append(d, n, b); return l; }));
}
function barra() { if (M.sobra) return; const B = $('prog'); for (const p of S.room.players) { const q = g.prog.get(p.id); let i = B.querySelector(`[data-i="${p.id}"]`); if (q == null || g.fora.has(p.id)) { i?.remove(); continue; } if (!i) { i = el('i'); i.dataset.i = p.id; i.style.background = p.color; if (p.id === S.id) i.className = 'eu'; B.append(i); } i.style.left = q * 100 + '%'; } for (const i of B.querySelectorAll('i')) if (!g.prog.has(+i.dataset.i)) i.remove(); }
const onde = id => { const l = g.rastro.em(id, performance.now() / 1000); return l && { x: l[1], y: l[2], z: l[3], r: l[4], a: l[5] }; };
function alvo() { let b = null, m = 1.9; for (const id of g.rastro.m.keys()) { if (id === S.id) continue; const o = onde(id); if (!o || Math.abs(o.y - c.y) > 1.3) continue; const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < m && (d < .8 || Math.abs(angDif(c.r, Math.atan2(o.x - c.x, o.z - c.z))) < 1.3)) { m = d; b = id; } } return b; }
function anda(dt, now) {
  pulo -= dt; merg -= dt; const t = T(); if (t < 0 || !podeir()) return; const e = S.livre() ? S.eixo() : { f: 0, s: 0 }, sy = Math.sin(S.yaw), cy = Math.cos(S.yaw); acum = Math.min(.1, acum + dt); const H = 1 / 120;
  const seg = S.botao && aperta && performance.now() - aperta > 260 && S.r.phase === 'play' ? alvo() : null; c.segura = !!seg; if (seg && now - (g.segEm || 0) > .2) { g.segEm = now; S.send({ t: 'segura', id: seg }); }
  while (acum >= H) { acum -= H; const v = c.vy, ar = !c.ground; passo(c, { x: sy * e.f - cy * e.s, z: cy * e.f + sy * e.s, pula: pulo > 0 || (S.k('Space') && c.ground && false), mergulha: merg > 0 }, H, t - acum, M);
    if (c.salto) { pulo = 0; tom(320, 620, .1, 'triangle', .16); } if (c.merg > .7) { if (merg > 0) ruido(.2, .16, 1500); merg = 0; } if (c.bateu) { c.bateu === 2 ? ruido(.6, .25, 200) : ruido(.5, .16, 420); tom(260, 110, .16, 'square', .1); S.machuca(); C.solta(c.x, c.y + .9, c.z, ['#ffcf33', '#fff'], 10, { v: 4, tam: .1, vida: .6 }); c.bateu = 0; } if (c.pulou) { c.pulou = 0; tom(240, 900, .22, 'sine', .3); } if (ar && c.ground && v < -7) ruido(.16, .08, 300);
    if (c.quebrou != null) { S.send({ t: 'queb', i: c.quebrou }); const p = P.quebra(c.quebrou); if (p) { C.solta(p.x, p.y + 1.4, p.z, ['#ffcf33', '#f0b51c', '#e8452a'], 16, { v: 6, tam: .25 }); ruido(.4, .18, 700); } c.quebrou = null; } }
  for (const id of g.rastro.m.keys()) { if (id === S.id || g.chegou.has(id)) continue; const o = onde(id); if (!o || Math.abs(o.y - c.y) > 1.2) continue; const d = Math.hypot(c.x - o.x, c.z - o.z); if (d < .74 && d > .01) { const f = Math.min(.74 - d, 2.4 * dt); c.x += (c.x - o.x) / d * f; c.z += (c.z - o.z) / d * f; } }
  if (!M.sobra) { let i = 0; M.cps.forEach((q, k) => { if (c.ground && c.z > q.z - .5) i = k; }); if (i > g.cp) { g.cp = i; tom(700, 1050, .1, 'triangle', .14); } }
  if (now - enviado > .05) { enviado = now; S.send({ t: 'm', n: g.seq, p: [c.x, c.y, c.z, c.r, anim()].map(q => +q.toFixed(3)) }); }
}
const anim = () => c.amass ? 5 : c.tonto ? 4 : c.merg ? 3 : !c.ground ? 2 : g.chegou.has(S.id) && Math.hypot(c.vx, c.vz) < 2 ? 6 : Math.hypot(c.vx, c.vz) > .8 ? 1 : 0;
let ult = 0;
function quadro(dt, now) {
  C.semVitrine(); if (g.fim && now - g.fim > 4) g.eu = false; const t = T(); if (g.eu) anda(dt, now); const viv = [...g.rastro.m.keys()].filter(i => i !== S.id && !g.fora.has(i)); let f = null;
  if (g.eu) f = c; else { const corre = viv.filter(i => !g.chegou.has(i)), L = corre.length ? corre : viv, id = L[quem % (L.length || 1)]; if (id) { f = onde(id); $('vendo').hidden = false; S.txt('vendo', 'Assistindo: ' + (S.pl(id)?.name || '')); } } if (g.eu) $('vendo').hidden = true;
  const viu = new Set(); for (const p of S.room.players) { const meu = p.id === S.id && g.eu, o = meu ? { ...c, a: S.r.phase === 'end' && g.fimR?.passam.includes(S.id) ? 6 : anim() } : p.id === S.id && g.fora.has(p.id) ? null : onde(p.id); if (!o) continue; viu.add(p.id); let G = g.gente.get(p.id); if (!G) g.gente.set(p.id, G = new Gente(C, p.id, p.color)); const v = G.u ? Math.hypot(o.x - G.u[0], o.z - G.u[1]) / Math.max(.001, dt) : 0; G.v = lerp(G.v || 0, Math.min(9, v), .2); G.u = [o.x, o.z]; const a = !meu && S.r.phase === 'end' && g.fimR?.passam.includes(p.id) && o.a < 2 ? 6 : o.a; G.poe(o.x, o.y, o.z, o.r, a, dt, meu ? Math.hypot(c.vx, c.vz) : G.v); if (!meu) { let n = g.tags.get(p.id); if (!n) g.tags.set(p.id, n = C.nome(p.name, p.color, 1.35)); n.visible = true; n.position.set(o.x, o.y + 2.05, o.z); const d = n.position.distanceTo(C.cam.position), k = clamp(d / 9, .75, 2.4); n.scale.set(1.75 * k, .385 * k, 1); n.visible = d < 45; } }
  for (const [id, G] of g.gente) if (!viu.has(id)) { G.g.visible = false; const n = g.tags.get(id); if (n) n.visible = false; }
  if (f) { const k = 1 - Math.exp(-14 * dt); cam.x += (f.x - cam.x) * k; cam.z += (f.z - cam.z) * k; cam.y += (f.y - cam.y) * (1 - Math.exp(-7 * dt)); } const D = M.sobra ? 8.2 : 6.9, q = S.pitch; C.cam.position.set(cam.x - Math.sin(S.yaw) * Math.cos(q) * D, cam.y + 1.9 - Math.sin(q) * D, cam.z - Math.cos(S.yaw) * Math.cos(q) * D); C.cam.lookAt(cam.x, cam.y + 1.5, cam.z);
  luz(cam); P.nivel = M.sobra ? cam.y : null; P.foco = cam; P.quadro(t, dt, cam.z, !M.sobra && Math.cos(S.yaw) > .5 ? cam.z : null); if (now - ult > .25) { ult = now; if (!M.sobra) { lista(); barra(); } } C.bits(dt); C.desenha();
}
function luz(p) { const x = Math.round(p.x / 4) * 4, z = Math.round((p.z + (M.sobra ? 0 : 9)) / 4) * 4; C.sun.target.position.set(x, p.y, z); C.sun.position.set(x + 16, p.y + 34, z - 16); }
let vit = null; function vitrine(now, dt) {
  const r = S.room?.cfg.mapa, id = PISTAS[r] ? r : 'rush', k = id + 1; if (chave !== k) { carrega(id, 1); if (vit) vit.forEach(G => C.tira(G.g)); vit = Array.from({ length: 7 }, (_, i) => new Gente(C, i + 1, ['#ff5a3c', '#2f7de1', '#17a673', '#b04ad8', '#e0a800', '#e0608a', '#12a5b8'][i])); }
  vit.forEach((G, i) => { if (M.sobra) { const q = M.largada(i, 7); G.poe(q.x, q.y, q.z, q.r, 0, dt); } else { const z = 1 + ((now * 5.2 + i * 1.9) % 12); G.poe((i % 5 - 2) * 2.2, 0, z, 0, 1, dt, 5); } }); const z = M.sobra ? 0 : 12, a = now * .05; P.quadro(now % 200, dt, z); luz({ x: 0, y: 0, z }); C.cam.position.set(Math.sin(a) * 3 + (M.sobra ? 0 : 5), M.sobra ? 12 : 7, M.sobra ? -19 : -9); C.cam.lookAt(0, M.sobra ? -1 : 0, z); C.cam.setViewOffset(innerWidth, innerHeight, innerWidth > 900 ? -200 : 0, 0, innerWidth, innerHeight); C.desenha();
}
S.liga(); if (location.hash === '#teste') window.__jogo = { S, g: () => g, c: () => c, M: () => M, P: () => P, C, T: () => T(), Gente, por: x => Object.assign(c, x), carrega, cafe };
