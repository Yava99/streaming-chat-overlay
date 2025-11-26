// platforms/twitch/TwitchEventSubClient.js
const WebSocket = require('ws');
const { getStoredToken } = require('./twitchAuth');

class TwitchEventSubClient {
  constructor(platform) {
    this.platform = platform;
    this.ws = null;
    this.sessionId = null;
  }

  async connect() {
    const token = getStoredToken();
    if (!token) {
      this.platform.logError('Aucun token Twitch disponible pour EventSub');
      return;
    }

    this.platform.logInfo('Connexion à Twitch EventSub WebSocket...');
    this.ws = new WebSocket('wss://eventsub.wss.twitch.tv/ws');

    this.ws.on('open', () => {
      this.platform.logInfo('✅ Connecté à EventSub WS');
    });

    this.ws.on('message', async (raw) => {
      try {
        const data = JSON.parse(raw.toString());
        switch (data.metadata.message_type) {
          case 'session_welcome':
            this.sessionId = data.payload.session.id;
            this.platform.logInfo(`🟢 Session EventSub: ${this.sessionId}`);
            await this.cleanOldSubscriptions(token);
            await this.subscribeToEvents(token);
            break;

          case 'notification':
            this.handleNotification(data.payload);
            break;

          case 'session_keepalive':
            this.platform.logInfo('💓 KeepAlive reçu');
            break;

          case 'session_reconnect':
            this.platform.logWarn('Reconnexion EventSub demandée');
            this.connect();
            break;

          default:
            this.platform.logWarn(`[Twitch] Message WS non géré: ${data.metadata.message_type}`);
        }
      } catch (err) {
        this.platform.logError('❌ Erreur parsing EventSub message:', err, raw.toString());
      }
    });

    this.ws.on('close', () => {
      this.platform.logWarn('🔌 Déconnecté d’EventSub WS');
      setTimeout(() => this.connect(), 5000);
    });
  }

  // 🧹 Suppression automatique des anciennes subscriptions
  async cleanOldSubscriptions(token) {
    try {
      const res = await fetch('https://api.twitch.tv/helix/eventsub/subscriptions', {
        headers: {
          'Client-ID': process.env.TWITCH_CLIENT_ID,
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await res.json();
      const oldSubs = data.data || [];

      if (oldSubs.length === 0) {
        this.platform.logInfo('🧼 Aucune ancienne subscription EventSub à supprimer');
        return;
      }

      this.platform.logInfo(`🧹 Suppression de ${oldSubs.length} anciennes subscriptions EventSub...`);

      for (const sub of oldSubs) {
        await fetch(`https://api.twitch.tv/helix/eventsub/subscriptions?id=${sub.id}`, {
          method: 'DELETE',
          headers: {
            'Client-ID': process.env.TWITCH_CLIENT_ID,
            'Authorization': `Bearer ${token}`,
          },
        });
        this.platform.logInfo(`🗑️ Subscription supprimée: ${sub.type}`);
      }
    } catch (err) {
      this.platform.logError(`Erreur lors du nettoyage des subscriptions EventSub: ${err.message}`);
    }
  }

  async subscribeToEvents(token) {
    const broadcasterId = process.env.TWITCH_USER_ID;

    const events = [
      {
        type: 'channel.chat.message',
        version: '1',
        condition: {
          broadcaster_user_id: broadcasterId,
          user_id: broadcasterId,
        },
      },
      {
        type: 'stream.online',
        version: '1',
        condition: { broadcaster_user_id: broadcasterId },
      },
      {
        type: 'stream.offline',
        version: '1',
        condition: { broadcaster_user_id: broadcasterId },
      },
    ];

    for (const event of events) {
      const res = await fetch('https://api.twitch.tv/helix/eventsub/subscriptions', {
        method: 'POST',
        headers: {
          'Client-ID': process.env.TWITCH_CLIENT_ID,
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: event.type,
          version: event.version,
          condition: event.condition,
          transport: {
            method: 'websocket',
            session_id: this.sessionId,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        this.platform.logError(
          `[Twitch] Erreur EventSub (${event.type}): ${res.status} ${JSON.stringify(data)}`
        );
      } else {
        this.platform.logInfo(`[Twitch] ✅ Abonnement EventSub créé: ${event.type}`);
      }
    }
  }

  handleNotification(payload) {
    const { event, subscription } = payload;

    if (subscription.type === 'channel.chat.message') {
      const user = event.chatter_user_name;
      const message = event.message.text;
      this.platform.sendMessage(user, message, '#9146FF');
    } else if (subscription.type === 'stream.online') {
      this.platform.onLiveStart();
    } else if (subscription.type === 'stream.offline') {
      this.platform.onLiveEnd();
    }
  }
}

module.exports = TwitchEventSubClient;
