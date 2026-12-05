const express     = require('express');
const nodemailer  = require('nodemailer');
const path        = require('path');
const requireAuth = require('../middleware/auth');
const { readJSON, writeJSONAtomic } = require('../utils/jsonStore');

const router      = express.Router();
const ORDERS_FILE = path.join(__dirname, '../data/orders.json');
const VALID_STATUSES = ['Nouă', 'Confirmată', 'Livrată', 'Anulată'];

function readOrders() {
  return readJSON(ORDERS_FILE, []);
}
function saveOrders(orders) {
  writeJSONAtomic(ORDERS_FILE, orders);
}

// ── Crează transporter Nodemailer ──
function createTransporter() {
  return nodemailer.createTransport({
    host:   process.env.EMAIL_HOST || 'smtp.gmail.com',
    port:   parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: { rejectUnauthorized: false },
  });
}

// ── POST /api/orders ── (public – clientul plasează comanda)
router.post('/', async (req, res) => {
  const {
    orderId, orderDate,
    customerName, customerPhone, customerEmail,
    customerCity, customerAddress, customerNotes,
    items, subtotal, deliveryCost, total,
  } = req.body;

  if (!customerName || !customerPhone || !customerCity || !customerAddress || !items?.length)
    return res.status(400).json({ error: 'Date incomplete' });

  // 1. Salvăm comanda ÎNAINTE de trimiterea emailului, ca să nu se perdă dacă emailul pică
  const order = {
    id: orderId,
    createdAt: new Date().toISOString(),
    status: 'Nouă',
    customerName, customerPhone,
    customerEmail: customerEmail || '',
    customerCity, customerAddress,
    customerNotes: customerNotes || '',
    items, subtotal, deliveryCost, total,
  };

  try {
    const orders = readOrders();
    orders.unshift(order);
    saveOrders(orders);
  } catch (err) {
    console.error('Order save error:', err);
    return res.status(500).json({ error: 'Eroare la salvarea comenzii' });
  }

  const orderEmail = process.env.ORDER_EMAIL || 'nicolae.grincu@mail.ru';

  const deliveryStr = deliveryCost === 0 ? '✓ Gratuit' :
                      deliveryCost === null ? 'Se confirmă telefonic' :
                      deliveryCost + ' MDL';

  // ── Email admin (notificare) ──
  const adminItemsRows = items.map(i => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f0e8e0">
        <img src="${i.img}" width="50" style="border-radius:6px;vertical-align:middle;margin-right:8px" alt="">
        ${i.title}
      </td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0e8e0;text-align:center">${i.qty}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0e8e0;text-align:right;font-weight:bold">${i.price * i.qty} MDL</td>
    </tr>`).join('');

  const adminHtmlBody = `
<!DOCTYPE html>
<html lang="ro">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4efe9;font-family:Arial,sans-serif">
<div style="max-width:620px;margin:20px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08)">

  <div style="background:linear-gradient(135deg,#3d2b24,#8b6355);padding:32px 36px;text-align:center">
    <h1 style="margin:0;color:#fff;font-size:24px;font-weight:300;letter-spacing:1px">
      🌸 Comandă Nouă
    </h1>
    <p style="margin:8px 0 0;color:rgba(255,255,255,.75);font-size:14px">
      Nr. <strong style="color:#c9a97a">${orderId}</strong> &nbsp;|&nbsp; ${orderDate}
    </p>
  </div>

  <div style="padding:28px 36px">

    <h2 style="margin:0 0 16px;color:#6b4a3c;font-size:16px;border-bottom:2px solid #f0e8e0;padding-bottom:8px">
      📋 Date Client
    </h2>
    <table style="width:100%;font-size:14px;color:#2c2422">
      <tr><td style="padding:5px 0;color:#8a7b75;width:130px">Nume</td><td style="font-weight:bold">${customerName}</td></tr>
      <tr><td style="padding:5px 0;color:#8a7b75">Telefon</td><td style="font-weight:bold"><a href="tel:${customerPhone}" style="color:#8b6355">${customerPhone}</a></td></tr>
      <tr><td style="padding:5px 0;color:#8a7b75">Email</td><td>${customerEmail || '—'}</td></tr>
      <tr><td style="padding:5px 0;color:#8a7b75">Localitate</td><td>${customerCity}</td></tr>
      <tr><td style="padding:5px 0;color:#8a7b75">Adresă</td><td>${customerAddress}</td></tr>
      <tr><td style="padding:5px 0;color:#8a7b75">Note</td><td>${customerNotes || '—'}</td></tr>
    </table>

    <h2 style="margin:24px 0 12px;color:#6b4a3c;font-size:16px;border-bottom:2px solid #f0e8e0;padding-bottom:8px">
      🛍️ Produse Comandate
    </h2>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <thead>
        <tr style="background:#fdfaf6">
          <th style="padding:8px 12px;text-align:left;color:#8a7b75;font-size:11px;text-transform:uppercase;letter-spacing:.06em">Produs</th>
          <th style="padding:8px 12px;text-align:center;color:#8a7b75;font-size:11px;text-transform:uppercase">Cant.</th>
          <th style="padding:8px 12px;text-align:right;color:#8a7b75;font-size:11px;text-transform:uppercase">Preț</th>
        </tr>
      </thead>
      <tbody>${adminItemsRows}</tbody>
    </table>

    <div style="margin-top:16px;background:#fdfaf6;border-radius:8px;padding:16px 20px;font-size:14px">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;color:#8a7b75">
        <span>Subtotal</span><span>${subtotal} MDL</span>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;color:#8a7b75">
        <span>Livrare</span><span>${deliveryStr}</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:17px;font-weight:bold;color:#6b4a3c;border-top:1px solid #e5d9cf;padding-top:10px">
        <span>TOTAL DE PLATĂ</span><span>${total}</span>
      </div>
    </div>

    <div style="margin-top:20px;background:#f5ead8;border:1px solid #c9a97a;border-radius:8px;padding:14px 20px;font-size:14px;color:#6b4a3c;text-align:center">
      💳 Metodă de plată: <strong>Ramburs la livrare</strong>
    </div>

  </div>

  <div style="background:#2c2422;padding:18px 36px;text-align:center;color:rgba(255,255,255,.5);font-size:12px">
    Accesorii Nuntă – Chișinău &nbsp;|&nbsp; +373 69 488 656
  </div>
</div>
</body>
</html>`;

  // ── Email client (confirmare) ──
  const customerItemsRows = items.map(i => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f0e8e0">${i.title}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0e8e0;text-align:center">${i.qty}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0e8e0;text-align:right;font-weight:bold">${i.price * i.qty} MDL</td>
    </tr>`).join('');

  const customerHtmlBody = `
<!DOCTYPE html>
<html lang="ro">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4efe9;font-family:Arial,sans-serif">
<div style="max-width:620px;margin:20px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08)">

  <div style="background:linear-gradient(135deg,#3d2b24,#8b6355);padding:32px 36px;text-align:center">
    <h1 style="margin:0;color:#fff;font-size:24px;font-weight:300;letter-spacing:1px">
      🌸 Mulțumim pentru comandă!
    </h1>
    <p style="margin:8px 0 0;color:rgba(255,255,255,.75);font-size:14px">
      Nr. <strong style="color:#c9a97a">${orderId}</strong> &nbsp;|&nbsp; ${orderDate}
    </p>
  </div>

  <div style="padding:28px 36px">
    <p style="font-size:15px;color:#2c2422;margin:0 0 16px">Dragă <strong>${customerName}</strong>,</p>
    <p style="font-size:14px;color:#8a7b75;margin:0 0 20px;line-height:1.65">
      Comanda ta a fost primită cu succes! Te vom contacta la <strong style="color:#8b6355">${customerPhone}</strong>
      în cel mai scurt timp pentru confirmare și detalii de livrare.
    </p>

    <h2 style="margin:0 0 12px;color:#6b4a3c;font-size:16px;border-bottom:2px solid #f0e8e0;padding-bottom:8px">
      🛍️ Sumarul comenzii tale
    </h2>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <thead>
        <tr style="background:#fdfaf6">
          <th style="padding:8px 12px;text-align:left;color:#8a7b75;font-size:11px;text-transform:uppercase;letter-spacing:.06em">Produs</th>
          <th style="padding:8px 12px;text-align:center;color:#8a7b75;font-size:11px;text-transform:uppercase">Cant.</th>
          <th style="padding:8px 12px;text-align:right;color:#8a7b75;font-size:11px;text-transform:uppercase">Preț</th>
        </tr>
      </thead>
      <tbody>${customerItemsRows}</tbody>
    </table>

    <div style="margin-top:16px;background:#fdfaf6;border-radius:8px;padding:16px 20px;font-size:14px">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;color:#8a7b75">
        <span>Subtotal</span><span>${subtotal} MDL</span>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;color:#8a7b75">
        <span>Livrare</span><span>${deliveryStr}</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:17px;font-weight:bold;color:#6b4a3c;border-top:1px solid #e5d9cf;padding-top:10px">
        <span>Total de plată</span><span>${total}</span>
      </div>
    </div>

    <div style="margin-top:20px;background:#f5ead8;border:1px solid #c9a97a;border-radius:8px;padding:14px 20px;font-size:14px;color:#6b4a3c;text-align:center">
      💳 Metodă de plată: <strong>Ramburs la livrare</strong> — plătești când primești coletul
    </div>

    <p style="margin-top:24px;font-size:13px;color:#8a7b75;text-align:center">
      Ai întrebări? Ne găsești la
      <a href="tel:+37369488656" style="color:#8b6355">+373 69 488 656</a>
      (telefon / Viber / WhatsApp).
    </p>
  </div>

  <div style="background:#2c2422;padding:18px 36px;text-align:center;color:rgba(255,255,255,.5);font-size:12px">
    Accesorii Nuntă – Chișinău &nbsp;|&nbsp; +373 69 488 656
  </div>
</div>
</body>
</html>`;

  // 2. Trimitem emailurile (comanda e deja salvată, deci nu o pierdem dacă emailul pică)
  try {
    const transporter = createTransporter();

    await transporter.sendMail({
      from:    `"Accesorii Nuntă" <${process.env.EMAIL_USER}>`,
      to:      orderEmail,
      replyTo: customerEmail || undefined,
      subject: `🌸 Comandă nouă #${orderId} – ${customerName}`,
      html:    adminHtmlBody,
    });

    if (customerEmail) {
      await transporter.sendMail({
        from:    `"Accesorii Nuntă" <${process.env.EMAIL_USER}>`,
        to:      customerEmail,
        subject: `🌸 Comanda ta #${orderId} a fost primită – Accesorii Nuntă`,
        html:    customerHtmlBody,
      });
    }

    res.json({ ok: true, orderId });
  } catch (err) {
    console.error('Email error:', err);
    // Comanda e deja salvată – informăm clientul, nu blocăm comanda
    res.json({ ok: true, orderId, emailWarning: 'Comanda a fost înregistrată, dar emailul de notificare nu a putut fi trimis.' });
  }
});

// ── GET /api/orders ── (admin)
router.get('/', requireAuth, (req, res) => {
  try {
    const orders = readOrders();
    res.json({ orders, total: orders.length });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la citirea comenzilor' });
  }
});

// ── PUT /api/orders/:id/status ── (admin)
router.put('/:id/status', requireAuth, (req, res) => {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status))
      return res.status(400).json({ error: 'Status invalid' });

    const orders = readOrders();
    const idx = orders.findIndex(o => o.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Comanda negăsită' });

    orders[idx].status    = status;
    orders[idx].updatedAt = new Date().toISOString();
    saveOrders(orders);
    res.json({ ok: true, order: orders[idx] });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la actualizarea statusului' });
  }
});

// ── DELETE /api/orders/:id ── (admin)
router.delete('/:id', requireAuth, (req, res) => {
  try {
    let orders = readOrders();
    const before = orders.length;
    orders = orders.filter(o => o.id !== req.params.id);
    if (orders.length === before) return res.status(404).json({ error: 'Comanda negăsită' });
    saveOrders(orders);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la ștergerea comenzii' });
  }
});

module.exports = router;
