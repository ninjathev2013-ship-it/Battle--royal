const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));

const players = {};
io.on('connection', socket => {
  players[socket.id] = { x: 0, z: 0, health: 100, color: Math.random() * 0xffffff };
  socket.emit('init', { id: socket.id, players });
  socket.broadcast.emit('playerJoined', { id: socket.id, ...players[socket.id] });

  socket.on('move', p => {
    const me = players[socket.id];
    if (!me || !p) return;
    me.x = Math.max(-48, Math.min(48, Number(p.x) || 0));
    me.z = Math.max(-48, Math.min(48, Number(p.z) || 0));
    socket.broadcast.emit('playerMoved', { id: socket.id, x: me.x, z: me.z });
  });

  socket.on('shoot', targetId => {
    const me = players[socket.id], target = players[targetId];
    if (!me || !target || targetId === socket.id) return;
    if (Math.hypot(me.x - target.x, me.z - target.z) <= 14) {
      target.health = Math.max(0, target.health - 25);
      io.emit('playerHealth', { id: targetId, health: target.health });
      if (target.health === 0) {
        delete players[targetId];
        io.emit('playerLeft', targetId);
      }
    }
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('playerLeft', socket.id);
  });
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => console.log('Server running on ' + PORT));
