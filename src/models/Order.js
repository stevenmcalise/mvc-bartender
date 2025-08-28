const { run, all } = require('./db');

module.exports = {
  async create(items) {
    await run(`INSERT INTO orders(status) VALUES('queued')`);
    const row = await all(`SELECT last_insert_rowid() AS id`);
    const orderId = row[0].id;

    for (const it of items) {
      await run(
        `INSERT INTO order_items(order_id, cocktail_id, qty) VALUES (?,?,?)`,
        [orderId, it.cocktail_id, it.qty]
      );
    }
    return orderId;
  },

  async queue() {
    const orders = await all(
      `SELECT id, status, created_at
         FROM orders
        WHERE status='queued'
        ORDER BY created_at ASC`
    );

    for (const o of orders) {
      o.items = await all(
        `SELECT c.name, c.price_cents, oi.qty
           FROM order_items oi
           JOIN cocktails c ON c.id = oi.cocktail_id
          WHERE oi.order_id = ?`,
        [o.id]
      );
      o.total_cents = o.items.reduce((sum, i) => sum + i.price_cents * i.qty, 0);
    }
    return orders;
  },

  async markReady(id) {
    await run(`UPDATE orders SET status='ready' WHERE id=?`, [id]);
  }
};
