// server.js
const express = require('express');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Store connected users
const users = new Map();

app.use(express.static('public'));
app.use(express.json());

// Simple login endpoint
app.post('/login', (req, res) => {
  const { username } = req.body;
  if (!username || username.trim() === '') {
    return res.status(400).json({ error: 'Username required' });
  }
  res.json({ success: true, username });
});

// WebSocket connection handler
wss.on('connection', (ws) => {
  let currentUser = null;

  ws.on('message', (message) => {
    const data = JSON.parse(message);

    switch (data.type) {
      case 'join':
        currentUser = data.username;
        users.set(currentUser, ws);
        
        // Notify all users about new user
        broadcast({
          type: 'user-joined',
          username: currentUser,
          users: Array.from(users.keys())
        });
        break;

      case 'message':
        broadcast({
          type: 'message',
          username: currentUser,
          text: data.text,
          timestamp: new Date().toISOString()
        });
        break;

      case 'typing':
        broadcast({
          type: 'typing',
          username: currentUser,
          isTyping: data.isTyping
        });
        break;
    }
  });

  ws.on('close', () => {
    if (currentUser) {
      users.delete(currentUser);
      broadcast({
        type: 'user-left',
        username: currentUser,
        users: Array.from(users.keys())
      });
    }
  });
});

function broadcast(data) {
  const message = JSON.stringify(data);
  users.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  });
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});