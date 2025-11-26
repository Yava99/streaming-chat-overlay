const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { getAuthClient } = require('./youtubeAuth');

class YouTubeGrpcChatClient {
  constructor(platform) {
    this.platform = platform;
    this.client = null;
    this.liveChatId = null;
    this.nextPageToken = null;
    this.shouldContinue = true;
    this.pageDelay = 1000; // ⏱️ Attente 10 s entre deux pages
    this.streamActive = false;
  }

  async init() {
    const packageDef = protoLoader.loadSync(
      path.join(__dirname, 'proto', 'stream_list.proto'),
      { keepCase: true, longs: String, enums: String, defaults: true }
    );
    const proto = grpc.loadPackageDefinition(packageDef).youtube.api.v3;

    const creds = grpc.credentials.createSsl();
    this.client = new proto.V3DataLiveChatMessageService('youtube.googleapis.com:443', creds);
    this.platform.logInfo('✅ Client gRPC YouTube prêt');
  }

  async getAccessToken() {
    const auth = getAuthClient();
    let { token } = await auth.getAccessToken();
    if (!token) {
      this.platform.logWarn('⚠️ Token YouTube expiré, tentative de refresh...');
      await auth.refreshAccessToken();
      ({ token } = await auth.getAccessToken());
    }
    return token;
  }

  async start(liveChatId, pageToken = null) {
    // Empêche de lancer deux flux simultanés
    if (this.streamActive) {
      this.platform.logWarn('⏳ Stream déjà actif, attente avant le prochain appel...');
      return;
    }

    this.streamActive = true;
    if (!this.client) await this.init();
    this.liveChatId = liveChatId;

    const accessToken = await this.getAccessToken();
    const metadata = new grpc.Metadata();
    metadata.add('authorization', `Bearer ${accessToken}`);

    const request = {
      live_chat_id: this.liveChatId,
      part: ['snippet', 'authorDetails'],
      max_results: 200,
      page_token: pageToken || undefined,
    };

    this.platform.logInfo(
      pageToken
        ? `📨 Récupération page suivante (${pageToken.slice(0, 10)}...)`
        : `🎯 Démarrage du stream gRPC YouTube (chatId=${liveChatId})`
    );

    const stream = this.client.StreamList(request, metadata);

    stream.on('data', (response) => {
      const items = response.items || [];
      for (const item of items) {
        const user = item.author_details?.display_name;
        const msg = item.snippet?.display_message;
        if (user && msg) this.platform.sendMessage(user, msg, '#FF0000');
      }

      this.nextPageToken = response.next_page_token;
    });

    stream.on('error', (err) => {
      this.streamActive = false;
      this.platform.logError(`Erreur gRPC YouTube: ${err.message}`);
      if (this.shouldContinue) setTimeout(() => this.start(this.liveChatId), 10000);
    });

    stream.on('end', () => {
      this.streamActive = false;
      this.platform.logWarn('🔁 Fin du flux (fermé par YouTube, relance après délai)');
      if (this.shouldContinue) {
        setTimeout(
          () => this.start(this.liveChatId, this.nextPageToken),
          this.pageDelay
        );
      }
    });
  }

  stop() {
    this.shouldContinue = false;
    this.platform.logWarn('🛑 Arrêt manuel du flux gRPC YouTube');
  }
}

module.exports = YouTubeGrpcChatClient;
