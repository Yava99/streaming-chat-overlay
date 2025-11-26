// core/PlatformManager.js
class PlatformManager {
  constructor() {
    this.platforms = [];
  }

  register(platform, httpServer) {
    this.platforms.push(platform);
    console.log(`✅ Plateforme enregistrée : ${platform.name}`);

    if (typeof platform.registerRoutes === 'function' && httpServer) {
      platform.registerRoutes(httpServer);
    }
  }

  async startAll() {
    await Promise.all(
      this.platforms.map(async (p) => {
        if (typeof p.startMonitor === 'function') {
          console.log(`🚀 Démarrage du monitor pour ${p.name}`);
          await p.startMonitor();
        }
      })
    );
  }

  getPlatforms() {
    return this.platforms;
  }
}

module.exports = PlatformManager;
