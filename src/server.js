const path = require('path');
const express = require('express');
const app = express();
const PORT = 3001;

const db = require('./models/db');
const Cocktail = require('./models/Cocktail');
const Order = require('./models/Order');

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

function renderWithLayout(res, viewName, data = {}) {
  res.render(viewName, data, (err, html) => {
    if (err) return res.status(500).send(err.message);
    res.render('layout', { body: html });
  });
}


app.get('/', (req, res) => {
  renderWithLayout(res, 'index', { flash: null });
});

app.get('/menu', async (req, res) => {
  try {
    const cocktails = await Cocktail.all();
    renderWithLayout(res, 'menu', { cocktails });
  } catch (e) {
    console.error(e);
    res.status(500).send('Could not load menu.');
  }
});

app.post('/orders', async (req, res) => {
  try {
    const cocktails = await Cocktail.all();
    const items = [];
    cocktails.forEach(c => {
      if (req.body[`item_${c.id}`]) {
        const qty = Math.max(1, parseInt(req.body[`qty_${c.id}`] || '1', 10));
        items.push({ cocktail_id: c.id, qty });
      }
    });

    if (items.length === 0) {
      return res.status(400).send('No cocktails selected.');
    }

    const orderId = await Order.create(items);
    renderWithLayout(res, 'index', { flash: `Order #${orderId} placed!` });
  } catch (e) {
    console.error(e);
    res.status(500).send('Could not place order.');
  }
});


app.get('/queue', async (req, res) => {
  try {
    const queue = await Order.queue();
    renderWithLayout(res, 'queue', { queue });
  } catch (e) {
    console.error(e);
    res.status(500).send('Could not load queue.');
  }
});


app.post('/orders/:id/ready', async (req, res) => {
  try {
    await Order.markReady(parseInt(req.params.id, 10));
    const queue = await Order.queue();
    renderWithLayout(res, 'queue', { queue });
  } catch (e) {
    console.error(e);
    res.status(500).send('Could not update order.');
  }
});

db.init().then(() => {
  app.listen(PORT, () => {
    console.log(`NEW server running at http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('DB init failed:', err);
  process.exit(1);
});
