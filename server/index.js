import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import { Server } from 'socket.io';
import { GameManager } from './gameEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  maxHttpBufferSize: 5e6, // 5MB for selfie base64 avatars
  pingInterval: 15000, // Keep Render proxy & router NAT alive even when idle
  pingTimeout: 60000, // Tolerate mobile app-switching & screen lock without dropping session
});

const gameManager = new GameManager(io);

function getLanIp() {
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        candidates.push({ name, address: net.address });
      }
    }
  }
  // Prefer typical Wi-Fi / Ethernet subnets (192.168.x.x or 10.x.x.x)
  const preferred =
    candidates.find((c) => /wi-?fi|wlan|ethernet/i.test(c.name) && c.address.startsWith('192.168.')) ||
    candidates.find((c) => c.address.startsWith('192.168.')) ||
    candidates.find((c) => c.address.startsWith('10.')) ||
    candidates[0];

  return preferred ? preferred.address : 'localhost';
}

app.get('/api/ping', (req, res) => {
  res.json({ ok: true, ts: Date.now() });
});

app.get('/api/network-info', (req, res) => {
  res.json({
    lanIp: getLanIp(),
    port: process.env.PORT || 3001,
  });
});

// Real Spanish (es-ES) TTS Audio Proxy — guarantees authentic Spanish voice on every browser/OS/PS!
app.get('/api/tts', async (req, res) => {
  const raw = String(req.query.text || '').trim().slice(0, 200);
  if (!raw) return res.status(400).end();
  try {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=es-ES&client=tw-ob&q=${encodeURIComponent(raw)}`;
    const upstream = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Referer: 'https://translate.google.com/',
      },
    });
    if (!upstream.ok) return res.status(502).end();
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buf);
  } catch {
    res.status(500).end();
  }
});

// Serve built frontend automatically whenever dist/ exists (Render / production)
const distPath = path.join(__dirname, '..', 'dist');
if (process.env.NODE_ENV === 'production' || fs.existsSync(path.join(distPath, 'index.html'))) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

io.on('connection', (socket) => {
  socket.on('client:heartbeat', (_, cb) => {
    if (cb) cb({ ok: true });
  });

  socket.on('host:create-room', (_, cb) => {
    const room = gameManager.createRoom(socket.id);
    socket.join(room.code);
    if (cb) cb({ ok: true, code: room.code, state: gameManager.serializeRoom(room) });
  });

  socket.on('host:reconnect-room', ({ code }, cb) => {
    const room = gameManager.getRoom(code);
    if (!room) {
      if (cb) cb({ error: 'Sala no encontrada' });
      return;
    }
    room.hostSocketId = socket.id;
    socket.join(room.code);
    if (cb) cb({ ok: true, state: gameManager.serializeRoom(room) });
  });

  socket.on('host:set-mode', ({ code, mode }) => {
    gameManager.setMode(code, mode);
  });

  socket.on('host:set-dice-mode', ({ code, diceMode }) => {
    gameManager.setDiceMode(code, diceMode);
  });

  socket.on('host:add-bot', ({ code }) => {
    gameManager.addBot(code);
  });

  socket.on('host:remove-player', ({ code, playerId }) => {
    gameManager.removePlayer(code, playerId);
  });

  socket.on('host:start-game', ({ code }, cb) => {
    const result = gameManager.startGame(code);
    if (cb) cb(result);
  });

  socket.on('host:force-roll', ({ code }) => {
    const room = gameManager.getRoom(code);
    if (!room) return;
    const active = room.players[room.currentPlayerIndex];
    if (active) {
      gameManager.rollDice(code, active.id, true);
    }
  });

  socket.on('host:continue-reveal', ({ code }) => {
    gameManager.continueFromReveal(code);
  });

  socket.on('host:skip-cooldown', ({ code }) => {
    gameManager.skipCooldown(code);
  });

  socket.on('room:peek', ({ code }, cb) => {
    const room = gameManager.getRoom(code);
    if (!room) {
      if (cb) cb({ ok: false, takenColors: [] });
      return;
    }
    socket.join(`peek_${room.code}`);
    if (cb) cb({ ok: true, takenColors: room.players.map((p) => p.color) });
  });

  socket.on('player:join', ({ code, playerId, name, color, costume, avatar }, cb) => {
    const result = gameManager.addPlayer(code, {
      socketId: socket.id,
      playerId,
      name,
      color,
      costume,
      avatar,
    });
    if (result.error) {
      if (cb) cb({ error: result.error });
      return;
    }
    socket.join(result.room.code);
    if (cb) {
      cb({
        ok: true,
        player: {
          id: result.player.id,
          name: result.player.name,
          color: result.player.color,
          avatar: result.player.avatar,
        },
        state: gameManager.serializeRoom(result.room),
      });
    }
  });

  socket.on('player:roll', ({ code, playerId }) => {
    gameManager.rollDice(code, playerId, false);
  });

  socket.on('player:vote', ({ code, playerId, optionIndex }) => {
    gameManager.submitVote(code, playerId, optionIndex);
  });

  socket.on('player:buy-item', ({ code, buyerId, itemId, targetPlayerId }, cb) => {
    const res = gameManager.buyItem(code, buyerId, itemId, targetPlayerId);
    if (cb) cb(res);
  });

  socket.on('player:reaction', ({ code, playerId, playerName, color, emoji }) => {
    const room = gameManager.getRoom(code);
    if (!room) return;
    if (playerId) {
      gameManager.triggerExpression(code, playerId, emoji);
    }
    io.to(room.code).emit('room:reaction', {
      id: `${Date.now()}_${Math.random()}`,
      playerName,
      color,
      emoji,
    });
  });

  socket.on('disconnect', () => {
    gameManager.handleDisconnect(socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  const ip = getLanIp();
  console.log(`\n🏔️  Cumbre Party Server activo!`);
  console.log(`   Local: http://localhost:${PORT}`);
  console.log(`   Wi-Fi: http://${ip}:${PORT}\n`);
});
