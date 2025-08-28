const { all } = require('./db');

module.exports = {
  async all() {
    return await all(`SELECT id, name, price_cents FROM cocktails ORDER BY id`);
  }
};
