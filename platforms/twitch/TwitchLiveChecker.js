// platforms/twitch/TwitchLiveChecker.js
const BaseLiveChecker = require('../../core/platform/BaseLiveChecker');
const { ensureAuth } = require('./twitchAuth');

class TwitchLiveChecker extends BaseLiveChecker {
  constructor(platform) {
    super(platform);
    this.clientId = process.env.TWITCH_CLIENT_ID;
  }

  async isLive() {
    const token = await ensureAuth();
    if (!token) {
      this.platform.logWarn('Impossible de vérifier le live (token manquant)');
      return false;
    }

    try {
      // Récupère l'utilisateur associé au token (le streamer)
      const userRes = await fetch('https://api.twitch.tv/helix/users', {
        headers: {
          'Client-ID': this.clientId,
          'Authorization': `Bearer ${token}`
        }
      });

      if (!userRes.ok) throw new Error(`/users HTTP ${userRes.status}`);
      const userData = await userRes.json();
      const userId = userData.data?.[0]?.id;
      if (!userId) {
        this.platform.logWarn('Aucun utilisateur Twitch trouvé via le token');
        return false;
      }

      // Vérifie si un stream est en cours
      const streamRes = await fetch(`https://api.twitch.tv/helix/streams?user_id=${userId}`, {
        headers: {
          'Client-ID': this.clientId,
          'Authorization': `Bearer ${token}`
        }
      });
      if (!streamRes.ok) throw new Error(`/streams HTTP ${streamRes.status}`);
      const streamData = await streamRes.json();

      const isLive = Array.isArray(streamData.data) && streamData.data.length > 0;
      if (isLive) {
        const info = streamData.data[0];
        this.platform.logInfo(`🎥 Live détecté: ${info.title} (${info.viewer_count} viewers)`);
        return true;
      } else {
        this.platform.logInfo('📴 Aucun live Twitch en cours');
        return false;
      }
    } catch (err) {
      this.platform.logError(`Erreur check live Twitch: ${err.message}`);
      return false;
    }
  }
}

module.exports = TwitchLiveChecker;
