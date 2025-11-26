const BasePlatform = require('../../core/platform/BasePlatform');
const YouTubeLiveChecker = require('./YouTubeLiveChecker');
const YouTubeGrpcChatClient = require('./YouTubeGrpcChatClient');
const { ensureAuth } = require('./youtubeAuth');
const { google } = require('googleapis');

class YouTubePlatform extends BasePlatform {
  constructor() {
    super('YouTube');
    this.liveChecker = new YouTubeLiveChecker(this);
    this.grpcClient = new YouTubeGrpcChatClient(this);
  }

  async setupAuth() {
    await ensureAuth();
  }

  async connectToChat() {
    const auth = require('./youtubeAuth').getAuthClient();
    const youtube = google.youtube('v3');

    // 🔎 Récupère le liveChatId actif
    const res = await youtube.videos.list({
      auth,
      part: 'liveStreamingDetails',
      id: process.env.YOUTUBE_LIVE_VIDEO_ID, // ID du live en cours
    });
    const liveChatId = res.data.items?.[0]?.liveStreamingDetails?.activeLiveChatId;

    if (!liveChatId) {
      this.logWarn('⚠️ Aucun liveChatId trouvé');
      return;
    }

    await this.grpcClient.start(liveChatId);
  }

  async startMonitor() {
    await this.setupAuth();
    this.startAutoCheck(30000);

    // 🟢 Connexion directe au chat gRPC
    await this.connectToChat();
  }

}

module.exports = YouTubePlatform;
