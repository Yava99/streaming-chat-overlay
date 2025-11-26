// platforms/twitch/TwitchPlatform.js
const BasePlatform = require('../../core/platform/BasePlatform');
const TwitchLiveChecker = require('./TwitchLiveChecker');
const TwitchEventSubClient = require('./TwitchEventSubClient');
const { ensureAuth } = require('./twitchAuth');

class TwitchPlatform extends BasePlatform {
  constructor() {
    super('Twitch');
    this.liveChecker = new TwitchLiveChecker(this);
    this.eventSub = new TwitchEventSubClient(this);
  }

  async setupAuth() {
    await ensureAuth();
  }

  async connectToChat() {
    this.logInfo('Connexion au chat Twitch via EventSub...');
    await this.eventSub.connect();
  }

  async startMonitor() {
    this.logInfo('Lancement du monitor auto (Twitch)');
    await this.setupAuth();

    // 🟢 Démarre immédiatement le WebSocket EventSub
    await this.eventSub.connect();

    // 🕒 Démarre ensuite le polling du statut du live
    this.startAutoCheck(30000);
  }
}

module.exports = TwitchPlatform;
