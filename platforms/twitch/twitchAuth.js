// platforms/twitch/twitchAuth.js
const fs = require('fs');
const open = require('open');
require('dotenv').config();

const TOKEN_PATH = process.env.TWITCH_TOKEN_FILE || './twitch_token.json';
const CLIENT_ID = process.env.TWITCH_CLIENT_ID;
const CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET;
const REDIRECT_URI = process.env.TWITCH_CALLBACK_URL;

const AUTH_URL = 'https://id.twitch.tv/oauth2/authorize';
const TOKEN_URL = 'https://id.twitch.tv/oauth2/token';
const SCOPES = ['chat:read', 'chat:edit', 'user:read:chat', 'user:bot'];

let authInProgress = false;

function getAuthUrl() {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: SCOPES.join(' '),
  });
  return `${AUTH_URL}?${params.toString()}`;
}

async function ensureAuth() {
  if (fs.existsSync(TOKEN_PATH)) {
    try {
      const tokens = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf-8'));
      const valid = await validateToken(tokens.access_token);
      if (valid) {
        console.log('✅ Token Twitch déjà valide');
        return tokens.access_token;
      }
      console.warn('⚠️ Token Twitch expiré, tentative de refresh...');
      const newTokens = await refreshToken(tokens.refresh_token);
      fs.writeFileSync(TOKEN_PATH, JSON.stringify(newTokens, null, 2));
      console.log('🔄 Nouveau token Twitch sauvegardé');
      return newTokens.access_token;
    } catch (err) {
      console.error('❌ Erreur lecture/refresh token Twitch:', err.message);
    }
  }

  if (authInProgress) {
    console.log('⏳ Authentification Twitch déjà en cours...');
    return null;
  }

  authInProgress = true;
  try {
    const url = getAuthUrl();
    console.log('🌐 Ouvre ton navigateur pour autoriser Twitch:', url);
    await open(url);
    console.log('⏳ En attente du callback OAuth Twitch...');
  } catch (err) {
    console.error('❌ Erreur ouverture navigateur:', err.message);
  } finally {
    authInProgress = false;
  }

  return null;
}

async function handleAuthCallback(code) {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    code,
    grant_type: 'authorization_code',
    redirect_uri: REDIRECT_URI,
  });

  const res = await fetch(TOKEN_URL, { method: 'POST', body: params });
  const data = await res.json();
  if (data.access_token) {
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(data, null, 2));
    console.log('✅ Token Twitch sauvegardé');
  } else {
    console.error('❌ Erreur OAuth Twitch:', data);
  }

  return data.access_token;
}

async function refreshToken(refreshToken) {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const res = await fetch(TOKEN_URL, { method: 'POST', body: params });
  if (!res.ok) throw new Error('Impossible de rafraîchir le token Twitch');
  return res.json();
}

async function validateToken(accessToken) {
  const res = await fetch('https://id.twitch.tv/oauth2/validate', {
    headers: { Authorization: `OAuth ${accessToken}` },
  });
  if (!res.ok) return false;
  const data = await res.json();
  return data.expires_in > 0 && data.client_id === CLIENT_ID;
}

function getStoredToken() {
  if (!fs.existsSync(TOKEN_PATH)) return null;
  const data = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf-8'));
  return data.access_token;
}

module.exports = {
  ensureAuth,
  handleAuthCallback,
  getStoredToken,
};
