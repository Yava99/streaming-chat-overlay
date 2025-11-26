// core/events/ChatBus.js
const EventEmitter = require('events');

class ChatBus extends EventEmitter {
  sendMessage(platform, user, text, color = '#fff', extra = {}) {
    this.emit('message', {
      platform,
      user,
      text,
      color,
      timestamp: new Date(),
      ...extra,
    });
  }
}

module.exports = new ChatBus();
