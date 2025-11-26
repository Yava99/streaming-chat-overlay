// core/events/PlatformEvents.js
const EventEmitter = require('events');

class PlatformEvents extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50);
  }

  emitLiveStart(platform, streamInfo = {}) {
    this.emit('liveStart', { platform, streamInfo, timestamp: Date.now() });
  }

  emitLiveEnd(platform) {
    this.emit('liveEnd', { platform, timestamp: Date.now() });
  }

  emitMessage(platform, user, message, color = null) {
    this.emit('message', { platform, user, message, color, timestamp: Date.now() });
  }

  emitError(platform, error) {
    this.emit('error', { platform, error, timestamp: Date.now() });
  }
}

module.exports = new PlatformEvents();
