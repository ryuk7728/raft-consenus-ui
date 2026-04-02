const RaftCluster = require('../raft/raftCluster');
const { generateRoomCode } = require('../utils/constants');

class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map();
  }

  broadcastToRoom(roomId, eventName, payload, targetSocketId) {
    if (targetSocketId) {
      this.io.to(targetSocketId).emit(eventName, payload);
      return;
    }

    this.io.to(roomId).emit(eventName, payload);
  }

  generateUniqueRoomId() {
    let roomId = generateRoomCode();

    while (this.rooms.has(roomId)) {
      roomId = generateRoomCode();
    }

    return roomId;
  }

  createRoom(socket, username) {
    const roomId = this.generateUniqueRoomId();
    const cluster = new RaftCluster(roomId, (eventName, payload, targetSocketId) => {
      this.broadcastToRoom(roomId, eventName, payload, targetSocketId);
    });

    this.rooms.set(roomId, cluster);
    socket.join(roomId);
    cluster.addUser(socket.id, username);
    cluster.emitRoomJoined(socket.id);

    return {
      ok: true,
      roomId,
      snapshot: cluster.getSnapshot(),
    };
  }

  joinRoom(socket, roomId, username) {
    const cluster = this.rooms.get(roomId);

    if (!cluster) {
      return {
        ok: false,
        error: 'Room not found.',
      };
    }

    socket.join(roomId);
    cluster.addUser(socket.id, username);
    cluster.emitRoomJoined(socket.id);
    cluster.emitClusterSnapshot();

    return {
      ok: true,
      roomId,
      snapshot: cluster.getSnapshot(),
    };
  }

  leaveRoom(socket, roomId) {
    const cluster = this.rooms.get(roomId);

    if (!cluster) {
      return;
    }

    cluster.removeUser(socket.id);
    socket.leave(roomId);

    if (!cluster.hasUsers()) {
      cluster.destroy();
      this.rooms.delete(roomId);
    }
  }

  getRoom(roomId) {
    return this.rooms.get(roomId) || null;
  }

  removeSocketFromAllRooms(socket) {
    for (const [roomId, cluster] of this.rooms.entries()) {
      if (!cluster.users.has(socket.id)) {
        continue;
      }

      this.leaveRoom(socket, roomId);
    }
  }
}

module.exports = RoomManager;
