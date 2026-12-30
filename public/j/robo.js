import { jogo, $, clamp, angDif, el, tom, ruido, sfx, Rastro } from '/base.js';
import { cena, letras, T, mapa } from '/cena.js';
import { RB } from '/shared/robo.js';
import { MAPS, move, rayBox, unstick } from '/shared/world.js';
import { person, MAT } from '/models.js';
import { Robos, geoCabeca } from './robo-boneco.js';
await letras();
const MOV = [['WASD', 'andar como robô'], ['E', 'desmascarar quem está perto'], ['F', 'segurar para fazer a tarefa'], ['Shift', 'correr (gasta o disfarce)']];
let g = null, M = null, chave = '', olha = 0, enviado = 0; const eu = { x: 0, y: 0, z: 0, vy: 0, ground: true, r: 0, a: 0 };
const S = jogo({
  id: 'robo', titulo: 'Quem é o Robô?', trava: true, pitchMin: -1.1, pitchMax: .7,
  lead: 'Todo mundo aqui parece robô. Alguns são gente disfarçada. Faça suas tarefas sem dar na vista e desmascare os outros.',
  opcoes: { mapa: ['Mapa', [['sorteio', 'Um diferente por rodada'], ...Object.entries(MAPS).map(([k, m]) => [k, m.nome])]] },
  como: ['Você tem 3 tarefas no mapa, marcadas só para você. Chegue perto e segure F por 5 segundos. Quem termina as 3 vence a rodada.', 'Desconfiou de alguém? Chegue perto e aperte E. Se for gente, está fora e você ganha 100 pontos.', 'São 3 palpites. Errar gasta um e faz você soltar faísca por alguns segundos, à vista de todos.', 'Correr gasta a bateria do disfarce. Se ela acabar, mais faísca.', 'Robô de verdade anda sem pressa, para nas máquinas e trabalha. Faça igual.'],
  hud: `<div class="box topo"><span>Humanos <span class="tt y g" id="nA"></span></span><span class="tt y" id="clock"></span><span>Robôs <span class="tt g" id="nC"></span></span></div>
    <div class="box" style="left:16px;top:16px"><div class="tt y" style="font-size:19px;margin-bottom:2px">Suas tarefas</div><div id="tar"></div></div>
    <div class="box base" id="baixo"><div>Bateria do disfarce<div class="barra"><i id="bat" style="background:#58c4dd"></i></div></div><div>Palpites<div class="balas r" id="pal"></div></div></div><div id="cross"></div><p id="prompt" hidden></p>`,
  dica: m => m.eu ? `Mapa: ${MAPS[m.mapa].nome}. Siga as marcas amarelas até as suas tarefas.` : 'Enquanto isso, assista à rodada.',
  aoRodada(m) {
    carrega(m.mapa, m.seed, false); g = { rastro: new Rastro(), eu: m.eu, vivo: !!m.eu, tar: [], tags: [], fx: [], alvo: null, prog: 0, pal: RB.palpites };
    if (m.pos) { [eu.x, eu.z, eu.r] = m.pos; eu.y = eu.vy = 0; S.yaw = eu.r; S.pitch = -.2; } S.txt('nA', m.hum); S.txt('nC', m.robos); S.teclas(m.eu ? MOV : [['Clique', 'trocar de robô']]); $('baixo').hidden = !m.eu;
  },
  msg(m) {
    if (m.t === 's') g.rastro.recebe(m.e, performance.now() / 1000);
    else if (m.t === 'eu') { if (g.vivo && !m.vivo) { g.vivo = false; S.machuca(); sfx.ruim(); S.big('Te descobriram!', 1.8, '#ff8a70'); S.teclas([['Clique', 'trocar de robô']]); $('baixo').hidden = true; } hud(m); }
    else if (m.t === 'fix') { [eu.x, eu.z] = m.p; } else if (m.t === 'conta') S.txt('nA', m.a);
    else if (m.t === 'erro') { const p = onde(m.id); ruido(.3, .25, 2400); tom(900, 140, .35, 'square', .12); if (p) C.solta(p.x, 1.6, p.z, ['#ffcf33', '#58e0ff'], 14, { v: 3, tam: .05 }); }
    else if (m.t === 'mascara') revela(m);
  },
  aoFim(m) { for (const [id, pid] of m.hum || []) { const p = S.pl(pid); if (p && (g.rastro.m.has(id) || id === g.eu)) g.tags.push([id, C.nome(p.name, p.color)]); } },
  limpar() { if (!g) return; for (const [, t] of g.tags) C.tira(t); for (const f of g.fx) for (const o of f.os) C.tira(o); robos.zera(); robos.pronto(); marcas.forEach(a => a.visible = false); g = null; chave = ''; },
  clique() { if (!g?.vivo) olha++; },
  tecla(c) { if (c === 'KeyE' && g?.vivo && g.alvo && g.pal > 0 && S.r.phase === 'play') { S.send({ t: 'pega', id: g.alvo }); tom(500, 700, .08, 'square', .08); } },
  quadro, vitrine,
});
const C = cena(S, { fov: 58 }), robos = new Robos(C), cabG = geoCabeca();
const marcas = Array.from({ length: 3 }, () => { const c = document.createElement('canvas'); c.width = 64; c.height = 80; const k = c.getContext('2d'); k.fillStyle = '#ffcf33'; k.strokeStyle = '#1d2433'; k.lineWidth = 5; k.beginPath(); k.arc(32, 30, 25, Math.PI * .85, Math.PI * .15); k.lineTo(32, 76); k.closePath(); k.fill(); k.stroke(); k.fillStyle = '#1d2433'; k.beginPath(); k.arc(32, 29, 9, 0, 7); k.fill(); const o = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, sizeAttenuation: false })); o.scale.set(.045, .056, 1); o.center.set(.5, 0); o.renderOrder = 6; o.visible = false; C.s.add(o); return o; });
const anel = new T.Mesh(new T.RingGeometry(.34, .44, 28), new T.MeshBasicMaterial({ color: '#ffcf33', transparent: true })); anel.rotation.x = -Math.PI / 2; anel.position.y = .02; anel.visible = false; C.s.add(anel);
function carrega(id, seed, all) { const k = id + seed; if (k === chave) return; chave = k; if (M) C.tira(M.g); M = mapa(C, id, seed, all); C.sun.position.set(7, 24, 9); C.sombra(17, 14, 45); }
function hud(m) {
  g.pal = m.pal; g.prog = m.prog; g.tar = m.tar; $('bat').style.width = m.bat + '%'; $('bat').style.background = m.bat < 25 ? '#e8452a' : '#58c4dd'; $('pal').replaceChildren(...Array.from({ length: RB.palpites }, (_, i) => el('i', null, i < m.pal ? '' : 'off')));
  $('tar').replaceChildren(...m.tar.map(([n, ok]) => { const l = el('div', null, 'linha' + (ok ? ' ok' : '')), i = el('i'); i.style.background = ok ? '#35c46a' : '#566077'; l.append(i, el('span', n)); return l; }));
}
const onde = id => { const l = g.rastro.em(id, performance.now() / 1000); return l && { x: l[1], z: l[3], r: l[4], a: l[5], f: l[6] }; };
function revela(m) {
  const p = S.pl(m.quem); g.rastro.m.delete(m.id); const b = person(p?.color || '#fff', false); b.position.set(m.x, 0, m.z); b.rotation.y = m.r; C.s.add(b); const h = new T.Mesh(cabG, MAT); h.position.set(m.x, 1.5, m.z); C.s.add(h); const t = C.nome(p?.name || '?', p?.color || '#333'); t.position.set(m.x, 2.2, m.z);
  g.fx.push({ os: [b, h, t], h, vy: 3.4, t: 3.5 }); C.solta(m.x, 1.5, m.z, ['#ffcf33', '#e8452a', '#58c4dd', '#35c46a', '#fff'], 46, { v: 4.5, tam: .08, vida: 1.8, g: 5 }); if (m.por === S.id) { S.big('Era gente!', 1.5, '#ffcf33'); sfx.vitoria(); } else sfx.ok();
}
function anda(dt, now) {
  const { f, s } = S.livre() ? S.eixo() : { f: 0, s: 0 }, l = Math.hypot(f, s) || 1, corre = S.k('ShiftLeft', 'ShiftRight'), t = g.tar.find(t => !t[1] && Math.hypot(t[2] - eu.x, t[3] - eu.z) < .95), faz = S.livre() && S.k('KeyF'), solta = S.r.phase !== 'end'; const v = !solta || faz ? 0 : corre ? RB.corre : RB.anda;
  const vx = (Math.sin(S.yaw) * f - Math.cos(S.yaw) * s) / l * v, vz = (Math.cos(S.yaw) * f + Math.sin(S.yaw) * s) / l * v, n = Math.max(1, Math.ceil(dt / .02)); for (let i = 0; i < n; i++) move(eu, vx, vz, dt / n, RB.corpo, M.solids); eu.y = Math.min(eu.y, .3);
  for (const id of g.rastro.m.keys()) { if (id === g.eu) continue; const o = onde(id); if (!o) continue; const d = Math.hypot(eu.x - o.x, eu.z - o.z); if (d < .46 && d > .01) move(eu, (eu.x - o.x) / d * 1.6, (eu.z - o.z) / d * 1.6, dt, RB.corpo, M.solids); }
  const mexe = (f || s) && v, alvo = faz && t ? Math.atan2(t[4] - eu.x, t[5] - eu.z) : mexe ? Math.atan2(vx, vz) : eu.r; eu.r += clamp(angDif(eu.r, alvo), -6 * dt, 6 * dt); eu.a = faz ? 2 : mexe ? corre ? 3 : 1 : 0;
  g.alvo = null; let m = 9; for (const id of g.rastro.m.keys()) { if (id === g.eu) continue; const o = onde(id); if (!o) continue; const d = Math.hypot(o.x - eu.x, o.z - eu.z); if (d > RB.alcance) continue; const q = Math.abs(angDif(S.yaw, Math.atan2(o.x - eu.x, o.z - eu.z))); if (q > .9) continue; if (d + q < m) { m = d + q; g.alvo = id; } }
  const txt = faz && t ? `${t[0]}… ${Math.round(g.prog * 100)}%` : t ? `Segure F: ${t[0].toLowerCase()}` : g.alvo && g.pal > 0 && S.r.phase === 'play' ? 'E: desmascarar este' : ''; $('prompt').hidden = !txt; if (txt) S.txt('prompt', txt);
  if (now - enviado > .066) { enviado = now; S.send({ t: 'm', p: [eu.x, eu.z, eu.r, eu.a].map(q => +q.toFixed(3)) }); }
}
const A = new T.Vector3(), D = new T.Vector3();
function camera(p, dist, lado) { const y = S.yaw, q = S.pitch; A.set(p.x, 1.55, p.z); const fx = Math.sin(y) * Math.cos(q), fy = Math.sin(q), fz = Math.cos(y) * Math.cos(q); D.set(-fx * dist - Math.cos(y) * lado, -fy * dist + .1, -fz * dist + Math.sin(y) * lado); const L = D.length(); D.divideScalar(L); let t = L + .2; for (const b of M.solids) if (!(A.x > b.x0 - .05 && A.x < b.x1 + .05 && A.y > b.y0 && A.y < b.y1 && A.z > b.z0 - .05 && A.z < b.z1 + .05)) t = Math.min(t, rayBox(A, D, b)); t = Math.max(.05, t - .2); C.cam.position.copy(A).addScaledVector(D, t); C.cam.lookAt(C.cam.position.x + fx, C.cam.position.y + fy, C.cam.position.z + fz); return t; }
let fais = 0;
function quadro(dt, now) {
  C.semVitrine(); if (g.vivo) anda(dt, now); else $('prompt').hidden = true; robos.zera(); const ids = [...g.rastro.m.keys()]; let perto = 9; if (g.vivo) perto = camera(eu, 2.9, .5); else { const p = onde(ids[olha % (ids.length || 1)]); if (p) camera(p, 3.2, 0); }
  fais += dt; const solta = fais > .12; if (solta) fais = 0; anel.visible = false;
  for (const id of ids) { const meu = id === g.eu && g.vivo, o = onde(id); if (!o) continue; const p = meu ? { ...eu, f: o.f } : o; if (p.f && solta) C.solta(p.x + (Math.random() - .5) * .3, 1.1 + Math.random() * .6, p.z, ['#ffcf33', '#fff'], 3, { v: 2.4, tam: .035, vida: .4 }); if (id === g.alvo && g.vivo) { anel.visible = true; anel.position.set(p.x, .02, p.z); } for (const [i, t] of g.tags) if (i === id) t.position.set(p.x, 2.15, p.z); if (meu && perto < .5) continue; robos.poe(id, p.x, p.z, p.r, p.a, now); }
  robos.pronto(); marcas.forEach((m, i) => { const t = g.tar[i]; m.visible = !!(g.vivo && t && !t[1] && S.r.phase !== 'end'); if (m.visible) m.position.set(t[4], Math.min(2.4, t[6] + .25), t[5]); });
  for (let i = g.fx.length; i--;) { const f = g.fx[i]; f.t -= dt; f.vy -= 7 * dt; f.h.position.y = Math.max(.2, f.h.position.y + f.vy * dt); if (f.h.position.y > .21) { f.h.position.x += dt * .5; f.h.rotation.x += dt * 5; f.h.rotation.z += dt * 3; } if (f.t < 0) { f.os.forEach(C.tira); g.fx.splice(i, 1); } } C.bits(dt); C.desenha();
}
const pose = Array.from({ length: 40 }, (_, i) => [((i * 7.3) % 22) - 11, ((i * 4.7) % 15) - 7.5, i * 1.57, i % 3 === 0 ? 1 : i % 3 === 1 ? 0 : 2]);
function vitrine(now) { const r = S.room?.cfg.mapa, id = r && r !== 'sorteio' ? r : 'escritorio'; carrega(id, 1, true); robos.zera(); pose.forEach(([x, z, r, a], i) => { if (M.livre ??= new Map(), !M.livre.has(i)) { const q = { x, y: 0, z }; M.livre.set(i, unstick(q, RB.corpo, M.solids) ? q : null); } const q = M.livre.get(i); if (q) robos.poe(i, q.x, q.z, r, a === 1 ? 0 : a, now); }); robos.pronto(); C.vitrine(M.def.w * .56, M.def.w * .44, now); }
S.liga(); if (location.hash === '#teste') window.__jogo = { S, eu, g: () => g, onde, C };
