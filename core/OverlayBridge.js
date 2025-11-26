// core/OverlayBridge.js
const WebSocket = require('ws');
const platformEvents = require('./events/PlatformEvents');

class OverlayBridge {
  constructor(port = 8080) {
    this.port = port;
    this.clients = new Set();
    this.wss = null;
  }

  start() {
    this.wss = new WebSocket.Server({ port: this.port });
    console.log(`🌍 Overlay WebSocket ouvert sur ws://localhost:${this.port}`);

    this.wss.on('connection', (ws) => {
      this.clients.add(ws);
      console.log('🔗 Overlay connecté');

      ws.on('close', () => {
        this.clients.delete(ws);
        console.log('🔌 Overlay déconnecté');
      });
    });

    platformEvents.on('message', (data) => this.broadcast({ type: 'message', ...data }));
    platformEvents.on('liveStart', (data) => this.broadcast({ type: 'liveStart', ...data }));
    platformEvents.on('liveEnd', (data) => this.broadcast({ type: 'liveEnd', ...data }));
    platformEvents.on('error', (data) => this.broadcast({ type: 'error', ...data }));
  }

  broadcast(payload) {
    const message = JSON.stringify(payload);
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }
}

module.exports = new OverlayBridge(process.env.WS_PORT || 8080);
