// platforms/index.js
const TwitchPlatform = require('./twitch/TwitchPlatform');
const YouTubePlatform = require('./youtube/YouTubePlatform');
const KickPlatform = require('./kick/KickPlatform')

module.exports = [
  new TwitchPlatform(),
  new YouTubePlatform(),
  new KickPlatform(),
];
