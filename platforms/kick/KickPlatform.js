// platforms/kick/KickPlatform.js
const express = require('express');
const BasePlatform = require('../../core/platform/BasePlatform');
const KickLiveChecker = require('./KickLiveChecker');
const { KickWebhookServer, verifyKickSignature } = require('./KickWebhookServer');
const { ensureAuth, handleAuthCallback } = require('./kickAuth');
const httpServer = require('../../core/http/HttpServer'); // ✅ Import direct
const { getStoredToken, refreshToken } = require('./kickAuth');

class KickPlatform extends BasePlatform {
  constructor() {
    super('Kick');
    this.liveChecker = new KickLiveChecker(this);
    this.webhookServer = new KickWebhookServer(this);
  }

  /**
   * 🔹 Enregistre les routes HTTP propres à Kick (callback OAuth)
   */
  registerRoutes() {
  const express = require('express');
  const router = express.Router();
  const { handleAuthCallback } = require('./kickAuth');
  const httpServer = require('../../core/http/HttpServer');

  // 🔁 Callback OAuth
  router.get('/kick/callback', async (req, res) => {
    const { code } = req.query;
    if (!code) return res.status(400).send('❌ Code OAuth manquant.');

    try {
      await handleAuthCallback(code);
      res.send('<h2>✅ Authentification Kick réussie, token sauvegardé !</h2>');
      this.logInfo('✅ Token Kick sauvegardé via /kick/callback');
    } catch (err) {
      this.logError('Erreur OAuth Kick: ' + err.message);
      res.status(500).send(`<h2>❌ Erreur OAuth Kick: ${err.message}</h2>`);
    }
  });

  // 📬 Réception des Webhooks Kick
  router.post('/kick/webhook', express.json({ type: '*/*' }), async (req, res) => {
    try {
      const rawBody = req.body.toString('utf8');
  const isValid = await verifyKickSignature(req, rawBody);
      if (!isValid) {
        this.logWarn('⚠️ Signature Kick invalide, requête ignorée.');
        return res.status(401).send('Invalid signature');
      }

      const eventType = req.headers['kick-event-type'];
      this.logInfo(`📨 Événement Kick reçu: ${eventType}`);

      // ⚙️ Tu peux router les events ici (ex: chat, follow, sub, etc.)
      switch (eventType) {
        case 'chat.message.sent':
          this.handleChatMessage(req.body);
          break;
        case 'channel.followed':
          this.handleFollow(req.body);
          break;
        case 'livestream.status.updated':
          this.handleLiveStatus(req.body);
          break;
        default:
          this.logInfo(`ℹ️ Événement non géré: ${eventType}`);
      }

      // ✅ Toujours répondre 200 pour éviter le retry
      res.sendStatus(200);
    } catch (err) {
      this.logError(`❌ Erreur traitement webhook Kick: ${err.message}`);
      res.sendStatus(500);
    }
  });

  // 🧩 Enregistre toutes les routes sur ton serveur global
  httpServer.registerRoute('/', router);
  this.logInfo('✅ Routes /kick/callback et /kick/webhook enregistrées');
}

  

  async setupAuth() {
    this.registerRoutes();
    await ensureAuth();
  }

  async startMonitor() {
    this.logInfo('🚀 Démarrage du monitor pour Kick');
    await this.setupAuth();
    await this.webhookServer.start();
    this.liveChecker.start();
    this.logInfo('✅ Kick Monitor prêt');
  }

  async connectToChat() {
    this.logInfo('🟢 Kick connecté via Webhook API');
  }

  async getValidToken() {
    const token = getStoredToken();
    if (!token) return null;

    // Vérifie expiration (Kick ne donne pas directement la date)
    const expired = token.expires_at && Date.now() > token.expires_at;
    if (expired) {
      console.log('♻️ Token expiré, rafraîchissement en cours...');
      return await refreshToken();
    }

    return token;
  }

  /**
   * 💬 Nouveau message dans le chat Kick
   */
  handleChatMessage(data) {
    const user = data?.sender?.username || 'Inconnu';
    const message = data?.content || '';
    const color = data?.sender?.identity?.username_color || '#00FF00';

    // Optionnel : envoie vers ton overlay
    this.sendMessage(user, message, color);
  }

  /**
   * 🤝 Nouveau follower
   */
  handleFollow(data) {
    const follower = data?.follower?.username || 'Inconnu';
    this.logInfo(`🎉 [Kick] Nouveau follower: ${follower}`);
  }

  /**
   * 📡 Mise à jour du statut du live
   */
  handleLiveStatus(data) {
    const isLive = data?.is_live;
    if (isLive) {
      this.emitLiveStart();
      this.logInfo('🟢 [Kick] Le live vient de démarrer');
    } else {
      this.emitLiveEnd();
      this.logInfo('🔴 [Kick] Le live est terminé');
    }
  }
}

module.exports = KickPlatform;
