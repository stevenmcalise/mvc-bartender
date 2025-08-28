const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const DB_PATH = path.join(__dirname, '..', '..', 'bartender.sqlite');
let db;


function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows));
  });
}
function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => err ? reject(err) : resolve(row));
  });
}


async function init() {
  if (db) return db; 
  db = new sqlite3.Database(DB_PATH);
  await run(`PRAGMA foreign_keys = ON;`);

  await run(`
    CREATE TABLE IF NOT EXISTS cocktails (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price_cents INTEGER NOT NULL
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      status TEXT NOT NULL DEFAULT 'queued',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      cocktail_id INTEGER NOT NULL REFERENCES cocktails(id),
      qty INTEGER NOT NULL
    );
  `);


  const row = await get(`SELECT COUNT(*) AS c FROM cocktails`);
  if (!row || row.c === 0) {
    const seed = [
      ['Mojito', 1100],
      ['Old Fashioned', 1200],
      ['Margarita', 1000],
      ['Cosmopolitan', 1150],
      ['Whiskey Sour', 1050]
    ];
    for (const [name, price] of seed) {
      await run(`INSERT INTO cocktails (name, price_cents) VALUES (?, ?)`, [name, price]);
    }
  }

  return db;
}

module.exports = {
  init,
  getDB: () => db,
  run,
  all,
  get
};
