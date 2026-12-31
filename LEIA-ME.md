# Idle games

Jogos rápidos para jogar com a galera pelo navegador. A página inicial (`/`) deixa escolher o jogo.

- **Hora do Rush** (`/rush`): corrida de obstáculos e sobrevivência para até 10, em 30 pistas (20 corridas, 6 arenas e 4 finais), com torneio de 3 fases.
- **Só na Cabeça** (`/cabeca`, e o antigo `/fundo` leva para lá): tiro em equipe, até 5 contra 5, em 12 mapas, em rodadas ou mata-mata.
- **Pombo Infiltrado** (`/pombo`): agentes escondidos em um bando de pombos, em 30 mapas.
- **GP do Escritório** (`/gp`): corrida de 8 karts com 12 poderes, em 11 pistas.
- **Borrou Tudo** (`/tinta`): guerra de tinta nos 10 mapas.
- **Quem é o Robô?** (`/robo`): tarefas secretas e gente disfarçada de robô.
- **Gol de Placa** (`/carros`): futebol de carrinhos, 2 contra 2.
- **Cadê Todo Mundo?** (`/esconde`): esconde-esconde 3D para até 4 jogadores.
- **Na Gaveta** (`/futebol`): duelo de faltas 1x1, com 4 faltas e 1 pênalti para cada um. Empate vai para pênaltis alternados.

No Cadê Todo Mundo, quem se esconde vira um objeto do cenário, e o caçador atira tinta no que parecer suspeito.

## Testar no seu computador

1. Instale o Node.js (versão 18 ou mais nova): https://nodejs.org
2. Abra um terminal nesta pasta e rode:

```
npm install
npm start
```

3. Abra http://localhost:3000. Sozinho, os robôs completam a sala.

Na mesma rede, os colegas entram por `http://IP-DO-SEU-PC:3000`.

## Colocar na internet (Render, plano gratuito)

1. Crie um repositório no GitHub e envie os arquivos desta pasta, menos `node_modules`.
2. Em https://render.com, crie uma conta e escolha **New > Web Service**.
3. Conecte o repositório e confira:
   - Build command: `npm install`
   - Start command: `npm start`
   - Instance type: **Free**
4. Quando terminar, o Render mostra o endereço do jogo. É esse link que você manda.

No plano gratuito o servidor dorme depois de 15 minutos sem uso, e o primeiro acesso leva cerca de 1 minuto. Salas e placares ficam só na memória e somem quando ele dorme ou reinicia.

## Regras do Cadê Todo Mundo

- Cada pessoa é o caçador em uma rodada.
- 25 segundos para se esconder. O tempo de caçada é escolhido na sala.
- O caçador tem 18 tiros. Só o erro gasta tinta, e cada pessoa encontrada devolve 3.
- Objetos pequenos aguentam 1 acerto, médios 2 e grandes 3.
- Quem está escondido assobia de tempos em tempos.

| Pontos | |
|---|---|
| Escapar | 100 |
| Assobiar de propósito (T) | 10 |
| Ser encontrado | meio ponto por segundo que durou |
| Caçador, por pessoa encontrada | 60 |
| Caçador, se achar todos | mais 50 |

## Controles

WASD anda, Shift corre, Espaço pula, mouse olha, Esc solta o mouse.
Escondido: E vira o objeto na mira, Q e R giram, F prende na parede ou solta, T assobia.
Caçador: clique atira.

## Na Gaveta

Cobrando: mouse mira (só o começo da curva aparece), A e D dão efeito, segurar e soltar o clique chuta. Passar da marca branca de força tira a precisão.
No gol: A e D andam (também com a bola no ar), Espaço pula (com A ou D para o lado, W ou S alto ou baixo) e o clique pula no ponto. É um pulo por cobrança. No pênalti, pule junto com o chute.

## Onde mexer

- `jogos/`: servidor de cada jogo novo (`salas.js` é a base comum)
- `public/j/`: telas dos jogos novos (`public/base.js` e `public/cena.js` são a base comum)
- `public/shared/`: regras e mapas usados pelos dois lados: `gp.js` (pistas), `pombo-mapas.js`, `tinta.js`, `robo.js`, `carros.js`
- `public/shared/rush.js`: pistas, obstáculos e movimento do Hora do Rush (cada pista é uma linha, montada com trechos prontos)
- `public/shared/fundo-mapas.js`: mapas do Só na Cabeça (só o lado Laranja, o outro é espelhado)
- `public/shared/fundo.js`: armas e regras do Só na Cabeça (dificuldade dos robôs em `jogos/fundo.js`, linha `NIVEL`)
- `public/shared/pombo-novos.js` e `pombo-mais.js`: mapas do pombo, feitos de listas de peças
- `public/shared/pombo-fisica.js`: movimento e colisão do pombo; `formas.js` é gerado por `node ferramentas/formas.mjs` quando um objeto muda de forma
- `public/j/gp-temas.js`: cenários das pistas novas
- `public/shared/falta.js`: física, posições das faltas e nível do robô do Na Gaveta
- `public/futebol.js`, `public/estadio.js` e `futebol.js`: tela, estádio e salas do Na Gaveta

- `public/shared/world.js`: tempos, quantidade de tinta e os 3 primeiros mapas
- `public/shared/mapas-novos.js`: os outros 7 mapas e seus objetos
- `public/models.js`: desenho dos objetos e bonecos
- `public/game.js` e `public/style.css`: tela e controles
- `server.js`: salas, pontos e robôs
- `npm test`: confere os mapas e joga uma partida de teste
