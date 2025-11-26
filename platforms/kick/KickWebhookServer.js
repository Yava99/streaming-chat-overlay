// platforms/kick/KickWebhookServer.js
const crypto = require('crypto');
const { getStoredToken } = require('./kickAuth');

const BASE_URL = 'https://api.kick.com/public/v1';
let kickPublicKeyPem = null;

/* 🔑 Récupère la clé publique Kick */
async function getKickPublicKey() {
  if (kickPublicKeyPem) return kickPublicKeyPem;

  const res = await fetch(`${BASE_URL}/public-key`);
  const json = await res.json();

  const pem =
    json?.data?.public_key ||
    json?.data || // fallback pour anciens formats
    null;

  if (typeof pem !== 'string' || !pem.includes('PUBLIC KEY')) {
    throw new Error('Clé publique Kick invalide ou manquante');
  }

  kickPublicKeyPem = pem;
  return kickPublicKeyPem;
}



/* ✅ Vérifie la signature d’un webhook entrant */
async function verifyKickSignature(req) {
  const publicKeyPem = await getKickPublicKey();

  const messageId = req.headers['kick-event-message-id'];
  const timestamp = req.headers['kick-event-message-timestamp'];
  const signature = req.headers['kick-event-signature'];

  if (!messageId || !timestamp || !signature) return false;

  const verifier = crypto.createVerify('RSA-SHA256');
  const body =
    typeof req.body === 'string' ? req.body : JSON.stringify(req.body);

  const signatureBase = `${messageId}.${timestamp}.${body}`;
  verifier.update(signatureBase);
  verifier.end();

  const publicKey = crypto.createPublicKey(publicKeyPem);
  const decodedSig = Buffer.from(signature, 'base64');

  return verifier.verify(publicKey, decodedSig);
}


/* 🧹 Supprime les anciennes souscriptions */
async function cleanupOldSubscriptions(platform) {
  const token = getStoredToken();
  if (!token?.access_token) return;

  try {
    const res = await fetch(`${BASE_URL}/events/subscriptions`, {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });

    const data = await res.json();
    const subs = data.data || [];

    if (subs.length === 0) {
      platform.logInfo('🧼 Aucune ancienne souscription Kick à supprimer');
      return;
    }

    for (const sub of subs) {
      await fetch(`${BASE_URL}/events/subscriptions?id=${sub.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token.access_token}` },
      });
      platform.logInfo(`🗑️ Supprimé: ${sub.id} (${sub.event})`);
    }
  } catch (err) {
    platform.logError(`❌ Erreur suppression souscriptions Kick: ${err.message}`);
  }
}

/* 💬 Crée la souscription chat.message.sent */
async function subscribeToChat(platform) {
  const token = getStoredToken();
  if (!token?.access_token) {
    platform.logWarn('⚠️ Aucun token Kick pour créer la souscription chat.');
    return;
  }

  const broadcasterId = process.env.KICK_BROADCASTER_ID;
  const webhookUrl = process.env.KICK_WEBHOOK_URL;

  try {
    const res = await fetch(`${BASE_URL}/events/subscriptions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        broadcaster_user_id: parseInt(broadcasterId, 10),
        events: [{ name: 'chat.message.sent', version: 1 }],
        method: 'webhook',
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      platform.logError(`❌ Erreur création souscription chat: ${res.status} ${JSON.stringify(data)}`);
      return;
    }

    platform.logInfo('✅ Souscription Kick créée: chat.message.sent');
  } catch (err) {
    platform.logError(`❌ Erreur création souscription chat: ${err.message}`);
  }
}

class KickWebhookServer {
  constructor(platform) {
    this.platform = platform;
  }

  async start() {
    this.platform.logInfo('✅ Webhook Kick actif sur /kick/webhook');
    await cleanupOldSubscriptions(this.platform);
    await subscribeToChat(this.platform);
  }
}

module.exports = {
  KickWebhookServer,
  verifyKickSignature
};

