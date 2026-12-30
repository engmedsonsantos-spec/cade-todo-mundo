// Quem é o Robô?: regras e lista de tarefas possíveis em cada tipo de objeto.
import { TYPES } from './world.js';
export const RB = { corpo: { r: .24, h: 1.7 }, anda: 1.5, corre: 3.7, alcance: 1.8, tarefa: 5, tarefas: 3, palpites: 3, comuns: 28, tempo: 180 };
export const FAZER = {
  cafeteira: 'Fazer um café', impressora: 'Usar a impressora', arquivo: 'Organizar o arquivo', geladeira: 'Abrir a geladeira', estante: 'Pegar um livro', planta: 'Regar a planta', lixeira: 'Jogar o lixo', bebedouro: 'Beber água', tv: 'Ligar a TV', bancada: 'Usar a bancada', torno: 'Operar o torno',
  fogao: 'Mexer no fogão', fogaoGrande: 'Cozinhar no fogão', lavadora: 'Lavar a roupa', refri: 'Comprar refrigerante', checkout: 'Passar no caixa', frutas: 'Escolher frutas', freezer: 'Arrumar o freezer', lousa: 'Escrever na lousa', escaninho: 'Abrir o armário', balanca: 'Subir na balança', halteres: 'Pegar os halteres',
  jukebox: 'Escolher uma música', piano: 'Tocar piano', churrasqueira: 'Cuidar do churrasco', balcao: 'Arrumar o balcão', prateleira: 'Conferir a prateleira', mesa: 'Responder e-mails', maca: 'Arrumar a maca', armario: 'Abrir o guarda-roupa', tambor: 'Conferir o tambor', pallet: 'Contar as caixas', carrinhoMalas: 'Levar as malas', banco: 'Limpar o banco', poste: 'Consertar o poste', arbusto: 'Podar o arbusto', piquenique: 'Arrumar a mesa',
};
export function postos(props, nav) { // até 16 lugares de tarefa alcançáveis
  const l = [], n = {}; for (const p of props.slice().sort(() => Math.random() - .5)) {
    if (!FAZER[p.type] || (n[p.type] || 0) >= 1) continue; const t = TYPES[p.type]; for (const g of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) { const d = (Math.abs(Math.cos(g)) > .5 ? t.d : t.w) / 2 + .38, x = p.x + Math.sin(p.r + g) * d, z = p.z + Math.cos(p.r + g) * d, k = nav.perto(x, z, 1); if (k < 0) continue; const q = nav.pos(k); if (l.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 1.2)) continue; l.push({ x: q.x, z: q.z, r: Math.atan2(p.x - q.x, p.z - q.z), nome: FAZER[p.type], px: p.x, pz: p.z, py: p.y + t.h }); n[p.type] = 1; break; }
  } return l.slice(0, 16);
}
