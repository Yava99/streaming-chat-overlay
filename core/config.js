// core/config.js
require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  wsPort: process.env.WS_PORT || 8080,
  twitch: {
    clientId: process.env.TWITCH_CLIENT_ID,
    secret: process.env.TWITCH_CLIENT_SECRET,
    callback: process.env.TWITCH_CALLBACK_URL,
    tokenFile: process.env.TOKEN_FILE,
    wsUrl: process.env.TWITCH_WS_URL
  }
};
