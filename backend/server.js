const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const RoomManager = require('./rooms/roomManager');

const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();
app.use(express.json());

app.get('/health', (_request, response) => {
  response.json({ ok: true });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager(io);

function reply(callback, payload) {
  if (typeof callback === 'function') {
    callback(payload);
  }
}

io.on('connection', (socket) => {
  socket.on('createRoom', ({ username }, callback) => {
    if (!username || !String(username).trim()) {
      reply(callback, { ok: false, error: 'Username is required.' });
      return;
    }

    const result = roomManager.createRoom(socket, String(username).trim());
    reply(callback, result);
  });

  socket.on('joinRoom', ({ roomId, username }, callback) => {
    if (!roomId || !username) {
      reply(callback, { ok: false, error: 'Room code and username are required.' });
      return;
    }

    const result = roomManager.joinRoom(
      socket,
      String(roomId).trim().toUpperCase(),
      String(username).trim(),
    );

    reply(callback, result);
  });

  socket.on('edit', ({ roomId, document, username }, callback) => {
    const cluster = roomManager.getRoom(String(roomId || '').trim().toUpperCase());

    if (!cluster) {
      reply(callback, { ok: false, error: 'Room not found.' });
      return;
    }

    const result = cluster.submitEdit(document || {}, username || 'Anonymous');
    reply(callback, result);
  });

  socket.on('simulateLeaderFailure', ({ roomId }, callback) => {
    const cluster = roomManager.getRoom(String(roomId || '').trim().toUpperCase());
    reply(callback, cluster ? cluster.simulateLeaderFailure() : { ok: false, error: 'Room not found.' });
  });

  socket.on('simulatePartition', ({ roomId, nodeIds }, callback) => {
    const cluster = roomManager.getRoom(String(roomId || '').trim().toUpperCase());
    reply(callback, cluster ? cluster.simulatePartition(nodeIds) : { ok: false, error: 'Room not found.' });
  });

  socket.on('recoverNode', ({ roomId, nodeId }, callback) => {
    const cluster = roomManager.getRoom(String(roomId || '').trim().toUpperCase());
    reply(callback, cluster ? cluster.recoverNode(nodeId) : { ok: false, error: 'Room not found.' });
  });

  socket.on('addNode', ({ roomId }, callback) => {
    const cluster = roomManager.getRoom(String(roomId || '').trim().toUpperCase());
    reply(callback, cluster ? cluster.addNode() : { ok: false, error: 'Room not found.' });
  });

  socket.on('sendHeartbeat', ({ roomId }, callback) => {
    const cluster = roomManager.getRoom(String(roomId || '').trim().toUpperCase());
    reply(callback, cluster ? cluster.sendHeartbeat() : { ok: false, error: 'Room not found.' });
  });

  socket.on('leaveRoom', ({ roomId }) => {
    roomManager.leaveRoom(socket, String(roomId || '').trim().toUpperCase());
  });

  socket.on('disconnect', () => {
    roomManager.removeSocketFromAllRooms(socket);
  });
});

server.listen(PORT, () => {
  console.log(`Raft backend listening on http://localhost:${PORT}`);
});
