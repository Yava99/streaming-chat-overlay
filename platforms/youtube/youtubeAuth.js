// platforms/youtube/youtubeAuth.js
const { google } = require('googleapis');
const fs = require('fs');
const open = require('open');
require('dotenv').config();

const oauth2Client = new google.auth.OAuth2(
  process.env.YOUTUBE_CLIENT_ID,
  process.env.YOUTUBE_CLIENT_SECRET,
  process.env.YOUTUBE_REDIRECT_URL
);

const TOKEN_PATH = process.env.YOUTUBE_TOKEN_FILE || './youtube_token.json';
const SCOPES = ['https://www.googleapis.com/auth/youtube.force-ssl'];

let authInProgress = false;

function getAuthUrl() {
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES,
  });
}

async function ensureAuth() {
  if (fs.existsSync(TOKEN_PATH)) {
    const tokens = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf-8'));
    oauth2Client.setCredentials(tokens);
    try {
      const { token } = await oauth2Client.getAccessToken();
      if (token) {
        console.log('✅ YouTube token déjà valide');
        return oauth2Client;
      }
    } catch {
      console.warn('⚠️ Token YouTube expiré, tentative de refresh…');
    }
  }

  if (authInProgress) {
    console.log('⏳ Authentification YouTube déjà en cours…');
    return oauth2Client;
  }

  authInProgress = true;
  try {
    const authUrl = getAuthUrl();
    console.log('🌐 Ouvre ton navigateur pour autoriser YouTube:', authUrl);
    await open(authUrl);
    console.log('⏳ En attente de validation OAuth YouTube (callback)…');
  } catch (err) {
    console.error('❌ Erreur ouverture navigateur:', err.message);
  } finally {
    authInProgress = false;
  }

  return oauth2Client;
}

async function handleAuthCallback(code) {
  const { tokens } = await oauth2Client.getToken(code);
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
  console.log('✅ YouTube token sauvegardé');
  oauth2Client.setCredentials(tokens);
  return oauth2Client;
}

function getAuthClient() {
  if (fs.existsSync(TOKEN_PATH)) {
    const tokens = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf-8'));
    oauth2Client.setCredentials(tokens);
  }
  return oauth2Client;
}

module.exports = { ensureAuth, handleAuthCallback, getAuthClient };
