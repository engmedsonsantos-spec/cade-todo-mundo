# Cadê Todo Mundo?

Esconde-esconde 3D no navegador para até 4 jogadores. Quem se esconde vira um objeto do cenário, e o caçador atira tinta no que parecer suspeito.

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

## Regras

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
Escondido: E vira o objeto na mira, Q e R giram, T assobia.
Caçador: clique atira.

## Onde mexer

- `public/shared/world.js`: tempos, quantidade de tinta e os 3 primeiros mapas
- `public/shared/mapas-novos.js`: os outros 7 mapas e seus objetos
- `public/models.js`: desenho dos objetos e bonecos
- `public/game.js` e `public/style.css`: tela e controles
- `server.js`: salas, pontos e robôs
- `npm test`: confere os mapas e joga uma partida de teste
