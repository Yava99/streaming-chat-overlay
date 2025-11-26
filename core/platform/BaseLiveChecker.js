// core/platform/BaseLiveChecker.js
class BaseLiveChecker {
  constructor(platform) {
    this.platform = platform;
  }

  async isLive() {
    throw new Error('isLive() doit être implémenté dans la sous-classe');
  }

  handleError(err) {
    this.platform.onError(err);
  }
}

module.exports = BaseLiveChecker;
