// index.js
require('dotenv').config();
const overlayBridge = require('./core/OverlayBridge');
const httpServer = require('./core/http/HttpServer');
const PlatformManager = require('./core/PlatformManager');
const platforms = require('./platforms');

(async () => {
  try {
    await httpServer.start();
    overlayBridge.start();

    const manager = new PlatformManager();
    for (const platform of platforms) {
      manager.register(platform, httpServer);
    }
    await manager.startAll();

    console.log('✅ Système multi-plateforme lancé');
  } catch (err) {
    console.error('❌ Erreur au démarrage:', err);
    process.exit(1);
  }

  const platformEvents = require('./core/events/PlatformEvents');

})();
