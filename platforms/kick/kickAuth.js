// platforms/kick/kickAuth.js
const fs = require('fs');
const crypto = require('crypto');
const open = require('open');
require('dotenv').config();

// ✅ Fallback universel pour fetch (Node <18)
if (typeof fetch === 'undefined') {
  global.fetch = (...args) =>
    import('node-fetch').then(({ default: fetch }) => fetch(...args));
}

const TOKEN_PATH = process.env.KICK_TOKEN_FILE || './kick_token.json';
const CLIENT_ID = process.env.KICK_CLIENT_ID;
const CLIENT_SECRET = process.env.KICK_CLIENT_SECRET;
const REDIRECT_URI = process.env.KICK_REDIRECT_URI;

const AUTH_URL = 'https://id.kick.com/oauth/authorize';
const TOKEN_URL = 'https://id.kick.com/oauth/token';
const SCOPES = [
  'user:read',
  'channel:read',
  'chat:write',
  'events:subscribe'
];



let codeVerifier = null;
let authInProgress = false;

/* 🧠 Génère PKCE */
function generatePKCE() {
  codeVerifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  return challenge;
}

/* 🌐 Crée l’URL d’autorisation */
function getAuthUrl() {
  const challenge = generatePKCE();
  const state = crypto.randomBytes(8).toString('hex');

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: SCOPES.join(' '),
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });

  return `${AUTH_URL}?${params.toString()}`;
}

/* 💾 Sauvegarde des tokens */
function saveTokens(tokens) {
  const expiresAt = Date.now() + (tokens.expires_in || 3600) * 1000;
  const finalTokens = { ...tokens, expires_at: expiresAt };
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(finalTokens, null, 2));
  console.log('💾 Token Kick sauvegardé');
}

/* 📂 Récupération du token */
function getStoredToken() {
  if (!fs.existsSync(TOKEN_PATH)) return null;
  return JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf-8'));
}

/* ♻️ Rafraîchissement automatique */
async function refreshToken() {
  const tokens = getStoredToken();
  if (!tokens?.refresh_token) {
    console.warn('⚠️ Aucun refresh_token disponible.');
    return null;
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    refresh_token: tokens.refresh_token,
  });

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  const data = await res.json();
  if (!res.ok) {
    console.error('❌ Erreur refresh Kick:', data);
    return null;
  }

  const merged = { ...tokens, ...data };
  saveTokens(merged);
  console.log('♻️ Nouveau token Kick rafraîchi');
  return merged;
}

/* 🚀 Callback OAuth */
async function handleAuthCallback(code) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    redirect_uri: REDIRECT_URI,
    code_verifier: codeVerifier,
    code,
  });

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  const data = await res.json();
  if (!res.ok) {
    console.error('❌ Erreur OAuth Kick:', res.status, data);
    throw new Error(data.error || 'Erreur OAuth');
  }

  saveTokens(data);
  console.log('✅ Authentification Kick réussie.');
  return data;
}

/* 🧭 Vérifie et rafraîchit automatiquement si besoin */
async function getValidToken() {
  let tokens = getStoredToken();
  if (!tokens) return null;

  const expired = !tokens.expires_at || Date.now() > tokens.expires_at;
  if (expired) {
    console.log('♻️ Token Kick expiré, rafraîchissement en cours...');
    tokens = await refreshToken();
  }

  return tokens;
}

/* 🧩 Compatibilité style YouTube → réintroduction de ensureAuth() */
async function ensureAuth() {
  let tokens = await getValidToken();

  if (tokens) {
    console.log('✅ Token Kick déjà valide.');
    return tokens;
  }

  if (authInProgress) {
    console.log('⏳ Authentification Kick déjà en cours...');
    return null;
  }

  authInProgress = true;
  try {
    const authUrl = getAuthUrl();
    console.log('🌐 Ouvre ton navigateur pour autoriser Kick:', authUrl);
    await open(authUrl);
    console.log('⏳ En attente du callback OAuth Kick...');
  } catch (err) {
    console.error('❌ Erreur ouverture navigateur Kick:', err.message);
  } finally {
    authInProgress = false;
  }

  return null;
}

module.exports = {
  ensureAuth,
  handleAuthCallback,
  getAuthUrl,
  getValidToken,
  refreshToken,
  getStoredToken,
};
