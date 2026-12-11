# Battle Royale 3D — Multiplayer Etapa 1 (Render)

## O que esta etapa faz
- Servidor Node.js + Express + Socket.IO.
- Criação de sala privada com código de 6 caracteres.
- Entrada por código, saída e limite de 20 conexões por sala.
- Estado inicial de posição/rotação/vida dos jogadores enviado pelo servidor.
- Representação visual básica dos outros participantes durante a partida.
- Endpoint `/health` para verificação do Render.

## Publicar no Render
1. Crie um repositório GitHub e envie **todo o conteúdo desta pasta** para a raiz do repositório.
2. No Render, escolha **New + → Blueprint** e conecte esse repositório.
3. O Render detectará `render.yaml`. Confirme a criação do serviço.
4. Aguarde o deploy e abra a URL `https://SEU-SERVICO.onrender.com`.
5. Abra a URL em dois celulares/navegadores. No lobby, toque em **MULTIPLAYER ONLINE**.
6. No primeiro aparelho, toque em **CRIAR SALA**. No segundo, digite o código e toque em **ENTRAR NA SALA**.

## Deploy manual alternativo
- New + → Web Service.
- Build Command: `npm install`
- Start Command: `npm start`
- Runtime: Node.
- O Render define `PORT` automaticamente.

## Importante
- Não abra `public/index.html` como `file://`; o multiplayer precisa da URL do servidor.
- A hospedagem gratuita pode suspender o serviço após inatividade e o primeiro acesso pode demorar.
- Esta é a fundação de salas e presença/movimentação. Tiros, dano, loot, zona, avião/paraquedas e resultados ainda não são autoritativos/sincronizados no servidor; serão implementados em etapas seguintes.
- O servidor valida limites básicos, mas ainda não é anti-cheat nem adequado para partidas públicas competitivas.
