const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: true, methods: ['GET', 'POST'] },
  pingInterval: 25000,
  pingTimeout: 20000,
  maxHttpBufferSize: 1e5
});

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 20;
const rooms = new Map();
const cleanName = value => String(value || 'Jogador').replace(/[<>]/g, '').trim().slice(0, 18) || 'Jogador';
const validCode = value => /^[A-Z0-9]{6}$/.test(String(value || '').toUpperCase());
const makeCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[crypto.randomInt(chars.length)];
  return code;
};
function roomPlayers(code) {
  const room = rooms.get(code);
  if (!room) return [];
  return [...room.players.values()].map(p => ({ id: p.id, name: p.name, x: p.x, z: p.z, yaw: p.yaw, alive: p.alive }));
}
function emitCount(code) {
  const room = rooms.get(code);
  if (room) io.to(code).emit('room-count', { count: room.players.size });
}
function leaveRoom(socket) {
  const code = socket.data.room;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.room = null;
  if (!room) return;
  room.players.delete(socket.id);
  socket.to(code).emit('player-left', socket.id);
  if (room.players.size === 0) rooms.delete(code);
  else emitCount(code);
}
function joinRoom(socket, code, name, ack) {
  const room = rooms.get(code);
  if (!room) return ack?.({ ok: false, error: 'Sala não encontrada.' });
  if (room.players.size >= MAX_PLAYERS) return ack?.({ ok: false, error: 'Sala cheia (máximo 20 jogadores).' });
  leaveRoom(socket);
  const player = { id: socket.id, name: cleanName(name), x: 0, z: 0, yaw: 0, hp: 100, alive: true, mode: 0, map: 0 };
  room.players.set(socket.id, player);
  socket.join(code);
  socket.data.room = code;
  socket.emit('room-joined', { code, players: roomPlayers(code) });
  socket.to(code).emit('player-joined', player);
  emitCount(code);
  ack?.({ ok: true, code });
}

app.use(express.static('public', { extensions: ['html'] }));
app.get('/health', (_req, res) => res.json({ ok: true, service: 'battle-royale-multiplayer', rooms: rooms.size }));

io.on('connection', socket => {
  socket.on('create-room', (data = {}, ack) => {
    let code = makeCode();
    while (rooms.has(code)) code = makeCode();
    rooms.set(code, { players: new Map(), createdAt: Date.now() });
    joinRoom(socket, code, data.name, ack);
  });
  socket.on('join-room', (data = {}, ack) => {
    const code = String(data.code || '').toUpperCase();
    if (!validCode(code)) return ack?.({ ok: false, error: 'Código inválido.' });
    joinRoom(socket, code, data.name, ack);
  });
  socket.on('leave-room', () => leaveRoom(socket));
  socket.on('player-state', (state = {}) => {
    const code = socket.data.room;
    const room = rooms.get(code);
    const player = room && room.players.get(socket.id);
    if (!player) return;
    const finite = n => Number.isFinite(Number(n)) ? Number(n) : 0;
    player.x = Math.max(-1000, Math.min(1000, finite(state.x)));
    player.z = Math.max(-1000, Math.min(1000, finite(state.z)));
    player.yaw = finite(state.yaw);
    player.hp = Math.max(0, Math.min(100, finite(state.hp)));
    player.alive = !!state.alive;
    player.mode = Math.max(0, Math.min(3, Math.trunc(finite(state.mode))));
    player.map = Math.max(0, Math.min(20, Math.trunc(finite(state.map))));
    socket.to(code).volatile.emit('player-update', player);
  });
  socket.on('disconnect', () => leaveRoom(socket));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Battle Royale multiplayer listening on ${PORT}`);
});
