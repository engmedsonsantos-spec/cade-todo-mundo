import { jogo, $, clamp, angDif, el, tom, ruido, sfx, Rastro } from '/base.js';
import { cena, letras, T, mat, Lote } from '/cena.js';
import { P } from '/shared/pombo-mapas.js';
import { rayBox } from '/shared/world.js';
import { anda as passo, solta } from '/shared/pombo-fisica.js';
import { montar, Bando, POMBAL, geoMancha } from './pombo-cena.js';
await letras();

const MOV = [['WASD', 'andar como pombo'], ['Espaço', 'bater asas e voar'], ['E', 'bicar'], ['Shift', 'correr (dá na vista)'], ['F', 'cagar'], ['Botão direito', 'sacar a arma'], ['Clique', 'atirar']];
let g = null, chao = null, mapaAtual = '', solidos = [], esp = null, olha = 0; const eu = { x: 0, y: 0, z: 0, vy: 0, ground: true, r: 0, a: 0, bica: 0, asa: 0 };
const S = jogo({
  id: 'pombo', titulo: 'Pombo Infiltrado', trava: true, vagas: 10, pitchMin: -1, pitchMax: .9,
  lead: 'Você é um agente secreto. E um pombo. Ande e bique como os outros até descobrir quem mais é agente.',
  opcoes: { agentes: ['Agentes por rodada, contando os robôs', [[4, '4 agentes'], [6, '6 agentes'], [8, '8 agentes'], [10, '10 agentes']]], mapa: ['Mapa', [['todos', 'Um diferente por rodada'], ...Object.entries(POMBAL).map(([k, m]) => [k, m.nome])]] },
  como: ['Todos os pombos são iguais. Alguns são jogadores, o resto é só pombo.', 'Você tem 3 balas. Acertar um agente dá 100 pontos e devolve uma bala. Acertar um pombo comum tira 10 pontos e todo mundo vê de onde veio o tiro.', 'Correr e ficar com a arma na mão enchem a barra de suspeita. Se ela lotar, aparece um alerta em cima de você.', 'Missão secreta: comer 6 migalhas (chegue perto do farelo e aperte E) e pousar no lugar marcado. Completar dá pontos e uma bala extra.', 'Tecla F: cagar. Os pombos comuns também cagam, então não entrega ninguém. Voando, dá para acertar quem está embaixo: vale 5 pontos, até 5 vezes por rodada.', 'Depois de 35 segundos o bando começa a ir embora, até sobrarem 8 pombos comuns. Nessa hora, quem estiver sem bala ganha uma.', 'São 3 rodadas de 2 min 30 s, para até 10 pessoas. Com mais agentes, o bando também cresce.'],
  hud: `<div class="box topo"><span>Agentes vivos <span class="tt y g" id="nA"></span></span><span class="tt y" id="clock"></span><span>Pombos comuns <span class="tt g" id="nC"></span></span></div>
    <div class="box" style="left:16px;top:16px"><div class="tt y" style="font-size:19px;margin-bottom:2px">Missão secreta</div><div class="linha" id="m1"><span>Comer 6 migalhas</span><b id="m1n"></b></div><div class="linha" id="m2"><span id="m2t"></span><b id="m2n"></b></div></div>
    <div class="box base" id="baixo"><div>Suspeita<div class="barra" style="width:170px"><i id="susp"></i></div></div><div>Balas<div class="balas" id="balas"></div></div></div><div id="cross"></div>`,
  dica: m => m.eu ? `Mapa: ${POMBAL[m.mapa].nome}. Misture-se ao bando e não corra.` : 'Enquanto isso, assista à rodada.',
  aoRodada(m) {
    carrega(m.mapa); g = { rastro: new Rastro(), eu: m.eu, vivo: !!m.eu, arma: false, sacou: 0, tiro: 0, balas: P.balas, alertas: new Map(), tags: [], flashes: [], sujos: new Map(), caindo: [], manchas: [], cocoEm: 0 };
    if (m.pos) { [eu.x, eu.y, eu.z] = m.pos; eu.vy = 0; S.yaw = eu.r = Math.atan2(-eu.x, -eu.z); S.pitch = -.18; } S.txt('nA', m.agentes); S.txt('nC', m.comuns); S.txt('m2t', POMBAL[m.mapa].pouso.nome); hud({ balas: P.balas, comeu: 0, pousou: 0, susp: 0 }); S.teclas(m.eu ? MOV : [['Clique', 'trocar de pombo']]); $('baixo').hidden = !m.eu;
  },
  msg(m) {
    if (m.t === 's') g.rastro.recebe(m.e, performance.now() / 1000, !!m.d);
    else if (m.t === 'eu') { if (g.vivo && !m.vivo) { g.vivo = false; S.machuca(); sfx.ruim(); S.big('Te pegaram!', 1.8, '#ff8a70'); S.teclas([['Clique', 'trocar de pombo']]); $('baixo').hidden = true; } hud(m); }
    else if (m.t === 'mig') migalhas(m.m);
    else if (m.t === 'fix') { [eu.x, eu.y, eu.z] = m.p; eu.vy = 0; if (esp.tapado(eu.x, eu.y + .02, eu.z)) solta(eu, esp); }
    else if (m.t === 'nham') { sfx.ok(); C.solta(eu.x, eu.y + .15, eu.z, '#f0dca6', 5, { v: 1.2, tam: .03, vida: .5 }); }
    else if (m.t === 'conta') { S.txt('nA', m.a); S.txt('nC', m.c); }
    else if (m.t === 'coco') { const [x, y, z, f] = m.p, o = new T.Mesh(gota, mat('#fbfdf6')); o.position.set(x, y, z); C.s.add(o); g.caindo.push({ o, f, v: 0, h: m.h }); }
    else if (m.t === 'foi') g.rastro.m.delete(m.id);
    else if (m.t === 'reta') { S.big('Reta final!', 1.6, '#ffcf33'); sfx.vai(); }
    else if (m.t === 'alerta') { g.alertas.set(m.id, performance.now() + 3000); tom(700, 1100, .25, 'square', .12); }
    else if (m.t === 'tiro') tiro(m);
    else if (m.t === 'caiu') { const p = m.id === g.eu ? eu : onde(m.id); if (p) C.solta(p.x, p.y + .25, p.z, ['#8f9bab', '#f3f4f0', '#66748a'], 26, { v: 2.6, tam: .1, vida: 1.8, g: 3 }); g.rastro.m.delete(m.id); if (m.por === S.id) { S.big('Agente eliminado!', 1.5, '#ffcf33'); sfx.vitoria(); } else ruido(.4, .3, 1400); }
  },
  aoFim(m) { for (const [id, pid] of m.agentes || []) { const p = S.pl(pid); if (id && p && (g.rastro.m.has(id) || id === g.eu)) g.tags.push([id, C.nome(p.name, p.color, .75)]); } },
  limpar() { if (!g) return; for (const [, t] of g.tags) C.tira(t); for (const f of [...g.flashes, ...g.caindo]) C.tira(f.o); for (const l of [farelo, mancha, sujo, ...bando.lotes]) { l.zera(); l.pronto(); } for (const a of avisos) a.visible = false; S.sens = 1; g = null; mapaAtual = ''; },
  clique() { if (!g?.vivo) { olha++; return; } if (!g.arma) return S.feed('Segure o botão direito para mirar'); g.quer = performance.now(); dispara(); },
  direito(on) { if (!g?.vivo) return; g.arma = on; g.sacou = performance.now(); S.send({ t: 'arma', on }); g.quer = 0; if (on) tom(1200, 700, .06, 'square', .08); },
  tecla(c) { if (c === 'KeyF' && g?.vivo && S.r.phase === 'play' && performance.now() - g.cocoEm > P.coco * 1000) { g.cocoEm = performance.now(); S.send({ t: 'coco' }); tom(260, 120, .12, 'sine', .3); } if (c === 'KeyE' && g?.vivo && eu.ground && performance.now() - eu.bica > 620) { eu.bica = performance.now(); S.send({ t: 'bica' }); } },
  quadro, vitrine,
});
const C = cena(S, { fov: 50, perto: .02 }), bando = new Bando(C, 80), gota = new T.IcosahedronGeometry(.035, 1), mancha = new Lote(C, geoMancha(), 90), sujo = new Lote(C, geoMancha(), 40), M4 = new T.Object3D(), farelo = new Lote(C, new T.BoxGeometry(.035, .02, .03), 200, mat('#f0dca6'));
const avisos = Array.from({ length: 10 }, () => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'); k.fillStyle = '#e8452a'; k.beginPath(); k.arc(32, 32, 30, 0, 7); k.fill(); k.fillStyle = '#fff'; k.font = '46px Titan'; k.textAlign = 'center'; k.fillText('!', 32, 48); const o = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false })); o.scale.set(.32, .32, 1); o.visible = false; C.s.add(o); return o; });
function carrega(id) { if (id === mapaAtual) return; mapaAtual = id; C.tira(chao); C.s.fog = null; chao = montar(C, id); solidos = POMBAL[id].solidos(); esp = POMBAL[id].espaco(); }
function migalhas(l) { farelo.zera(); const m = new T.Object3D(); l.forEach(([x, z, n]) => { for (let i = 0; i < n * 2; i++) { const a = i * 2.4 + x, d = .06 + (i * 37 % 10) * .035; m.position.set(x + Math.cos(a) * d, .012, z + Math.sin(a) * d); m.rotation.y = i; m.updateMatrix(); farelo.poe(m.matrix); } }); farelo.pronto(); }
function hud(m) { g.balas = m.balas; $('balas').replaceChildren(...Array.from({ length: Math.max(3, m.balas) }, (_, i) => el('i', null, i < m.balas ? '' : 'off'))); S.txt('m1n', `${m.comeu}/${P.migalhas}`); S.txt('m2n', `${m.pousou}/1`); $('m1').classList.toggle('ok', m.comeu >= P.migalhas); $('m2').classList.toggle('ok', m.pousou >= 1); $('susp').style.width = m.susp + '%'; $('susp').style.background = m.susp > 70 ? '#e8452a' : m.susp > 40 ? '#ffcf33' : '#35c46a'; }
// ajuda de mira: igual para qualquer pombo, então não entrega quem é agente
function alvoPerto(max) { // o pombo mais perto do centro da mira, sem parede na frente
  const o = C.cam.position, d = C.cam.getWorldDirection(dirA); let m = null; const S0 = Math.max(0, (eu.x - o.x) * d.x + (eu.y + .3 - o.y) * d.y + (eu.z - o.z) * d.z);
  for (const id of g.rastro.m.keys()) { if (id === g.eu) continue; const p = onde(id); if (!p) continue; const x = p.x - o.x, y = p.y + .24 - o.y, z = p.z - o.z, l = Math.hypot(x, y, z); if (l < S0 || l > 24) continue; const c = (x * d.x + y * d.y + z * d.z) / l, a = Math.acos(clamp(c, -1, 1)), folga = Math.max(0, a - .22 / l); if (folga > max || (m && a >= m.a)) continue; const dir = { x: x / l, y: y / l, z: z / l }; let livre = true; for (const b of solidos) if (rayBox(o, dir, b, S0) < l - .3) { livre = false; break; } if (livre) m = { id, a, l, folga, dir, yaw: Math.atan2(x, z), pitch: Math.asin(y / l) }; } return m;
}
const dirA = new T.Vector3();
function ajuda(dt) { // segura a mira de leve perto de um pombo e acompanha quando ele anda
  const m = g.arma ? alvoPerto(.075) : null; g.alvo = m && m.folga <= .012 ? m : null; S.sens = !g.arma ? 1 : m ? .42 + Math.min(1, m.folga / .075) * .3 : .8; if (!m || S.r.phase === 'end') return; const k = Math.min(1, dt * (m.folga > 0 ? 3.2 : 1.6)); S.yaw += angDif(S.yaw, m.yaw) * k; S.pitch += (m.pitch - S.pitch) * k;
}
function dispara() {
  const now = performance.now(); if (!g.quer || now - g.quer > 450) { g.quer = 0; return; } if (!g.arma || g.balas < 1 || now - g.sacou < P.saque * 1000 || now - g.tiro < 850 || S.r.phase !== 'play') return; g.quer = 0; g.tiro = now;
  const o = C.cam.position, m = alvoPerto(.035), d = m ? m.dir : C.cam.getWorldDirection(new T.Vector3()); S.send({ t: 'tiro', o: [o.x, o.y, o.z], d: [d.x, d.y, d.z] });
  let t = 30; const S0 = Math.max(0, (eu.x - o.x) * d.x + (eu.y + .3 - o.y) * d.y + (eu.z - o.z) * d.z); for (const b of solidos) t = Math.min(t, rayBox(o, d, b, S0)); if (m) t = Math.min(t, m.l); risco(eu, new T.Vector3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)); g.meu = now; S.pitch = Math.min(.9, S.pitch + .035);
}
const onde = id => { const l = g.rastro.em(id, performance.now() / 1000); return l && { x: l[1], y: l[2], z: l[3], r: l[4], a: l[5], arma: l[6] }; };
function tiro(m) { if (m.id === g.eu && performance.now() - (g.meu || -1e9) < 1500) return; risco(m.id === g.eu ? eu : onde(m.id), new T.Vector3(...m.e), m.hit); }
function risco(p, fim, hit) {
  const d = Math.hypot((p?.x ?? fim.x) - C.cam.position.x, (p?.z ?? fim.z) - C.cam.position.z), v = clamp(1.3 - d / 14, .25, 1); ruido(.9 * v, .22, 700); tom(420, 60, .14, 'square', .25 * v); if (!p) return;
  const o = new T.Vector3(p.x + Math.sin(p.r) * .3, p.y + .34, p.z + Math.cos(p.r) * .3), f = new T.Mesh(new T.IcosahedronGeometry(.09, 0), new T.MeshBasicMaterial({ color: '#ffcf33' })); f.position.copy(o); C.s.add(f); const l = new T.Line(new T.BufferGeometry().setFromPoints([o, fim]), new T.LineBasicMaterial({ color: '#fff2b8', transparent: true })); C.s.add(l); g.flashes.push({ o: f, t: .09 }, { o: l, t: .22 }); if (hit == null) C.solta(fim.x, fim.y, fim.z, '#d5dad8', 6, { v: 1.6, tam: .04, vida: .4 });
}
let enviado = 0;
function anda(dt, now) {
  const { f, s } = S.livre() ? S.eixo() : { f: 0, s: 0 }, l = Math.hypot(f, s) || 1, corre = S.k('ShiftLeft', 'ShiftRight') && !g.arma, bicando = performance.now() - eu.bica < 560, solta = S.r.phase !== 'end';
  if (S.livre() && solta && S.k('Space') && now - eu.asa > .27) { eu.asa = now; eu.vy = Math.min(P.bate, eu.vy + 5.2); eu.ground = false; ruido(.16, .1, 500); }
  const v = !solta || bicando && eu.ground ? 0 : !eu.ground ? P.voa * .8 : g.arma ? .7 : corre ? P.corre : P.anda, vx = (Math.sin(S.yaw) * f - Math.cos(S.yaw) * s) / l * v, vz = (Math.cos(S.yaw) * f + Math.sin(S.yaw) * s) / l * v;
  if (!eu.ground && eu.vy < -2) eu.vy = -2; // plana ao cair
  const n = Math.max(1, Math.ceil(dt / .02)); for (let i = 0; i < n; i++) passo(eu, vx, vz, dt / n, esp);
  const mexe = (f || s) && v, alvo = g.arma ? S.yaw : mexe ? Math.atan2(vx, vz) : eu.r; eu.r += clamp(angDif(eu.r, alvo), -(g.arma ? 14 : 7) * dt, (g.arma ? 14 : 7) * dt);
  eu.a = !eu.ground ? 3 : bicando ? 2 : mexe ? corre ? 4 : 1 : 0; if (!g.t0) g.t0 = 0; g.ar = eu.ground ? 0 : (g.ar || 0) + dt; if (eu.a === 3 && g.ar < .08) eu.a = mexe ? 1 : 0;
  if (now - enviado > .066) { enviado = now; S.send({ t: 'm', p: [eu.x, eu.y, eu.z, eu.r, eu.a].map(q => +q.toFixed(3)), l: Math.round(S.ping + 140) }); }
}
const alvoC = new T.Vector3(), dirC = new T.Vector3();
function camera(p, dist, lado, alt) {
  const y = S.yaw, q = S.pitch; alvoC.set(p.x, p.y + alt, p.z); const fx = Math.sin(y) * Math.cos(q), fy = Math.sin(q), fz = Math.cos(y) * Math.cos(q); dirC.set(-fx * dist - Math.cos(y) * lado, -fy * dist + .08, -fz * dist + Math.sin(y) * lado); const L = dirC.length(); dirC.divideScalar(L);
  let t = L + .08; for (const b of solidos) if (!(alvoC.x > b.x0 - .02 && alvoC.x < b.x1 + .02 && alvoC.y > b.y0 && alvoC.y < b.y1 + .02 && alvoC.z > b.z0 - .02 && alvoC.z < b.z1 + .02)) t = Math.min(t, rayBox(alvoC, dirC, b)); t = Math.max(.04, t - .08);
  C.cam.position.copy(alvoC).addScaledVector(dirC, t); if (C.cam.position.y < .06) C.cam.position.y = .06; C.cam.lookAt(C.cam.position.x + fx, C.cam.position.y + fy, C.cam.position.z + fz); return t;
}
function quadro(dt, now) {
  chao?.userData.anima?.(dt, now);  C.semVitrine(); if (g.vivo) anda(dt, now); bando.zera(); const ids = [...g.rastro.m.keys()], t = performance.now() / 1000; let perto = 9;
  if (g.vivo) perto = camera(eu, g.arma ? 1.7 : 2.05, g.arma ? .42 : .36, .58); else { const id = ids[olha % (ids.length || 1)], p = id != null && onde(id); if (p) camera(p, 2.3, 0, .5); }
  if (g.vivo) { ajuda(dt); if (g.quer) dispara(); } const f = g.arma ? 44 : 52; if (Math.abs(C.cam.fov - f) > .3) { C.cam.fov += (f - C.cam.fov) * Math.min(1, dt * 22); C.cam.updateProjectionMatrix(); }
  let na = 0; for (const a of avisos) a.visible = false;
  for (const id of ids) { const p = id === g.eu && g.vivo ? { ...eu, arma: g.arma } : onde(id); if (!p || (id === g.eu && g.vivo && perto < .35)) continue; bando.poe(id, p.x, p.y, p.z, p.r, p.a, p.arma, now); if ((g.alertas.get(id) || 0) > performance.now() && na < 10) { const a = avisos[na++]; a.visible = true; a.position.set(p.x, p.y + .85, p.z); } for (const [i, tg] of g.tags) if (i === id) tg.position.set(p.x, p.y + .75, p.z); }
  for (let i = g.caindo.length; i--;) { const q = g.caindo[i]; q.v += 11 * dt; q.o.position.y -= q.v * dt; if (q.o.position.y > q.f) continue; const { x, z } = q.o.position, d = Math.hypot(x - C.cam.position.x, z - C.cam.position.z); C.tira(q.o); g.caindo.splice(i, 1); if (d < 9) ruido(.22 * (1 - d / 9), .07, 420); if (q.h != null) { g.sujos.set(q.h, performance.now() + 14000); C.solta(x, q.f, z, '#fbfdf6', 7, { v: 1.3, tam: .035, vida: .5 }); if (q.h === g.eu) { S.feed('Cagaram em você!'); sfx.ruim(); } } else { g.manchas.push([x, q.f + .006, z, Math.random() * 6, .8 + Math.random() * .5]); if (g.manchas.length > 90) g.manchas.shift(); mancha.zera(); for (const [a, b, c, r, k] of g.manchas) { M4.position.set(a, b, c); M4.rotation.set(0, r, 0); M4.scale.setScalar(k); M4.updateMatrix(); mancha.poe(M4.matrix); } mancha.pronto(); } }
  sujo.zera(); for (const [id, ate] of g.sujos) { if (performance.now() > ate) { g.sujos.delete(id); continue; } const p = id === g.eu && g.vivo ? eu : onde(id); if (!p || (id === g.eu && perto < .35)) continue; M4.position.set(p.x - Math.sin(p.r) * .06, p.y + .385, p.z - Math.cos(p.r) * .06); M4.rotation.set(-.12, p.r, 0, 'YXZ'); M4.scale.set(.85, 2.2, 1.2); M4.updateMatrix(); sujo.poe(M4.matrix); } sujo.pronto();
  bando.pronto(); $('cross').className = g.arma ? g.alvo ? 'shoot alvo' : 'shoot' : ''; $('cross').hidden = !g.vivo; for (let i = g.flashes.length; i--;) { const q = g.flashes[i]; if ((q.t -= dt) <= 0) { C.tira(q.o); g.flashes.splice(i, 1); } } C.bits(dt); C.desenha();
}
const pose = Array.from({ length: 34 }, (_, i) => [Math.cos(i * 2.4) * (1.5 + i * .14), Math.sin(i * 2.4) * (1 + i * .11), i * 1.9, [2, 0, 1, 2, 0][i % 5]]);
function vitrine(now, dt) { const r = S.room?.cfg.mapa, id = r && r !== 'todos' ? r : 'telhado'; carrega(id); bando.zera(); pose.forEach(([x, z, r, a], i) => { if (!esp.tapado(x, 0, z)) bando.poe(i, x, 0, z, r, a === 1 ? 0 : a, 0, now); }); bando.pronto(); if (id === 'estacao') C.vitrine(8, 2.8, now, .4); else if (POMBAL[id].novo) C.vitrine(id === 'viaduto' ? 9 : 11, id === 'viaduto' ? 3.4 : 5.6, Math.sin(now * .1) * 8 - 8, .6); else C.vitrine(9, 5.4, now, .4); }
S.liga();
if (location.hash === '#teste') window.__jogo = { S, eu, g: () => g, onde, C, chao: () => chao };
