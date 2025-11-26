// core/platform/BasePlatform.js
const platformEvents = require('../events/PlatformEvents');
const chatBus = require('../events/ChatBus');

class BasePlatform {
  constructor(name) {
    this.name = name;
    this.isActive = false;
    this.liveChecker = null;
    this.checkInterval = 30000;
    this.retryCount = 0;
    this.maxRetries = 5;
  }

  // Hooks à surcharger
  async setupAuth() {}
  async connectToChat() {}
  async startMonitor() {}

  // Logs
  logInfo(msg) { console.log(`🟢 [${this.name}] ${msg}`); }
  logWarn(msg) { console.warn(`🟠 [${this.name}] ${msg}`); }
  logError(msg) { console.error(`🔴 [${this.name}] ${msg}`); }

  sendMessage(username, message, color = null) {
    chatBus.sendMessage(this.name.toLowerCase(), username, message, color);
    platformEvents.emitMessage(this.name, username, message, color);
  }

  async onLiveStart(info = {}) {
    this.isActive = true;
    this.logInfo('🎬 Live démarré');
    platformEvents.emitLiveStart(this.name, info);
  }

  async onLiveEnd() {
    this.isActive = false;
    this.logInfo('🏁 Live terminé');
    platformEvents.emitLiveEnd(this.name);
  }

  async onError(err) {
    const message = err?.message || String(err);
    this.logError(message);
    platformEvents.emitError(this.name, err);
  }

  startAutoCheck(interval = this.checkInterval) {
    if (!this.liveChecker || typeof this.liveChecker.isLive !== 'function') {
      throw new Error(`[${this.name}] Aucun LiveChecker défini`);
    }

    this.logInfo(`Démarrage du monitor toutes les ${interval / 1000}s`);

    const loop = async () => {
      try {
        const isLive = await this.liveChecker.isLive();

        if (isLive && !this.isActive) {
          this.retryCount = 0;
          await this.onLiveStart();
          await this.connectToChat?.();
        } else if (!isLive && this.isActive) {
          await this.onLiveEnd();
        } else if (!isLive) {
          this.logInfo('Aucun live en cours');
        }
      } catch (err) {
        this.retryCount++;
        await this.onError(err);

        if (this.retryCount >= this.maxRetries) {
          this.logWarn('Trop d’échecs consécutifs, pause de 60s');
          await new Promise((r) => setTimeout(r, 60000));
          this.retryCount = 0;
        }
      }

      setTimeout(loop, interval);
    };

    loop();
  }
}

module.exports = BasePlatform;
