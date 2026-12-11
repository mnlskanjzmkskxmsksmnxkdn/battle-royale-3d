# Battle Royale 3D — Multiplayer Etapa 2

Projeto Node.js/Express/Socket.IO para Render.

## Arquivos
- `server.js`: salas, jogadores, estado em tempo real, início de partida e dano online básico.
- `public/index.html`: jogo Etapa 9 com interface multiplayer e avatares remotos.
- `package.json`: dependências e comando de inicialização.
- `render.yaml`: configuração do Render.

## Render
- Build Command: `npm install`
- Start Command: `npm start`
- Root Directory: vazio (a raiz contém package.json e server.js).

## Limites desta etapa
Esta é uma primeira integração jogável/prototípica: sincroniza posição/rotação, desenha avatares remotos e implementa dano online simples por direção/alcance. A detecção de acerto é aproximada no servidor; não é uma simulação balística completa nem substitui validação em dispositivos reais. O jogo local continua com seus bots e sistemas existentes. Testar com 2 navegadores/dispositivos e ajustar colisão/armas antes de considerar competitivo.
