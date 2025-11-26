// platforms/kick/KickLiveChecker.js

class KickLiveChecker {
  constructor(platform) {
    this.platform = platform;
    this.interval = null;
    this.isLive = false;
    this.channelSlug = process.env.KICK_CHANNEL_SLUG;
  }

  async checkLive() {
    try {
      const res = await fetch(`https://kick.com/api/v2/channels/${this.channelSlug}`);
      if (!res.ok) throw new Error(`Erreur API Kick (${res.status})`);

      const data = await res.json();
      const currentlyLive = data?.livestream?.is_live === true;

      if (currentlyLive && !this.isLive) {
        this.isLive = true;
        this.platform.emitLiveStart();
        this.platform.logInfo(`🟢 [Kick] Le live "${data.livestream.session_title}" vient de démarrer`);
      } else if (!currentlyLive && this.isLive) {
        this.isLive = false;
        this.platform.emitLiveEnd();
        this.platform.logInfo(`🔴 [Kick] Le live est terminé`);
      }
    } catch (err) {
      this.platform.logError(`Erreur KickLiveChecker: ${err.message}`);
    }
  }

  start(intervalMs = 30000) {
    if (!this.channelSlug) {
      this.platform.logError('❌ Aucun channel Kick configuré (KICK_CHANNEL_SLUG manquant dans .env)');
      return;
    }

    this.platform.logInfo(`🚀 Surveillance Kick activée (canal: ${this.channelSlug}, toutes les ${intervalMs / 1000}s)`);

    // Premier check immédiat
    this.checkLive();

    // Vérifications périodiques
    this.interval = setInterval(() => this.checkLive(), intervalMs);
  }

  stop() {
    if (this.interval) clearInterval(this.interval);
    this.interval = null;
    this.platform.logInfo('🛑 Surveillance Kick arrêtée');
  }
}

module.exports = KickLiveChecker;
