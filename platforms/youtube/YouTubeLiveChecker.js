// platforms/youtube/YouTubeLiveChecker.js
const BaseLiveChecker = require('../../core/platform/BaseLiveChecker');
const { getAuthClient } = require('./youtubeAuth');
const { google } = require('googleapis');

class YouTubeLiveChecker extends BaseLiveChecker {
  constructor(platform) {
    super(platform);
    this.youtube = google.youtube('v3');
  }

  async isLive() {
    const auth = getAuthClient();
    if (!auth) {
      this.platform.logWarn('Impossible de vérifier le live (auth manquante)');
      return false;
    }

    try {
      const res = await this.youtube.liveBroadcasts.list({
        auth,
        part: 'snippet,contentDetails,status',
        mine: true, // ✅ plus de broadcastStatus
      });

      const items = (res.data.items || []).filter(
        i => i.status?.lifeCycleStatus === 'live' || i.status?.lifeCycleStatus === 'liveStarting'
      );

      if (items.length > 0) {
        const live = items[0];
        this.platform.logInfo(`🎥 Live YouTube détecté: ${live.snippet.title}`);
        return true;
      } else {
        this.platform.logInfo('📴 Aucun live YouTube en cours');
        return false;
      }
    } catch (err) {
      this.platform.logError(`Erreur check live YouTube: ${err.message}`);
      return false;
    }
  }
}

module.exports = YouTubeLiveChecker;
