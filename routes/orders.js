const express     = require('express');
const nodemailer  = require('nodemailer');
const path        = require('path');
const requireAuth = require('../middleware/auth');
const { readJSON, writeJSONAtomic, withFileLock } = require('../utils/jsonStore');
const { escapeHtml, stripCRLF, isValidEmail, pick } = require('../utils/sanitize');
const rateLimit = require('express-rate-limit');

const router       = express.Router();
const ORDERS_FILE  = path.join(__dirname, '../data/orders.json');
const PRODUCTS_FILE = path.join(__dirname, '../data/products.json');
const VALID_STATUSES = ['Nouă', 'Confirmată', 'Livrată', 'Anulată'];

const MAX_DISTINCT_ITEMS = 30;
const MAX_QTY = 50;

function readOrders() {
  return readJSON(ORDERS_FILE, []);
}
function saveOrders(orders) {
  return withFileLock(ORDERS_FILE, () => writeJSONAtomic(ORDERS_FILE, orders));
}
function readProducts() {
  const data = readJSON(PRODUCTS_FILE, []);
  return Array.isArray(data) ? data : (data.products || []);
}

function createTransporter() {
  return nodemailer.createTransport({
    host:   process.env.EMAIL_HOST || 'smtp.gmail.com',
    port:   parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

function cleanStr(v, maxLen) {
  if (typeof v !== 'string') return '';
  return stripCRLF(v).slice(0, maxLen);
}

const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Ai plasat prea multe comenzi. Încearcă din nou peste o oră, sau sună-ne.' },
});

// ── POST /api/orders ── (public – clientul plasează comanda)
// ZERO-TRUST: nu avem încredere în preț/titlu/total trimise de client.
// Primim doar { id, qty } per produs și recalculăm totul server-side din products.json.
router.post('/', orderLimiter, async (req, res) => {
  const body = pick(req.body, [
    'orderId', 'orderDate', 'customerName', 'customerPhone', 'customerEmail',
    'customerCity', 'customerAddress', 'customerNotes', 'items',
  ]);

  const customerName    = cleanStr(body.customerName, 120);
  const customerPhone   = cleanStr(body.customerPhone, 40);
  const customerEmailRaw = cleanStr(body.customerEmail, 254);
  const customerCity    = cleanStr(body.customerCity, 80);
  const customerNotes   = cleanStr(body.customerNotes, 500);
  const items           = Array.isArray(body.items) ? body.items : [];

  const isPickup = customerCity === 'Ridicare';
  const customerAddress = isPickup
    ? 'Ridicare personală — Strada Calea Moșilor 4, Chișinău'
    : cleanStr(body.customerAddress, 300);
  if (!customerName || !customerPhone || !customerCity || (!isPickup && !customerAddress) || !items.length) {
    return res.status(400).json({ error: 'Date incomplete' });
  }
  if (customerEmailRaw && !isValidEmail(customerEmailRaw)) {
    return res.status(400).json({ error: 'Adresă de email invalidă' });
  }
  if (items.length > MAX_DISTINCT_ITEMS) {
    return res.status(400).json({ error: `Prea multe produse distincte (max ${MAX_DISTINCT_ITEMS})` });
  }

  // ── Recalculare server-side a comenzii ──
  const products = readProducts();
  const resolvedItems = [];
  for (const raw of items) {
    const id  = typeof raw?.id === 'string' ? raw.id : null;
    const qty = Number.isInteger(raw?.qty) ? raw.qty : parseInt(raw?.qty, 10);
    if (!id || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return res.status(400).json({ error: 'Produs sau cantitate invalidă în comandă' });
    }
    const product = products.find(p => p.id === id);
    if (!product) {
      return res.status(400).json({ error: `Produsul ${id} nu mai există` });
    }
    if (product.badge === 'SOLD OUT') {
      return res.status(400).json({ error: `Produsul "${product.title}" nu mai este în stoc` });
    }
    resolvedItems.push({
      id: product.id,
      title: product.title,
      img: product.imgUrl,
      price: product.priceNumeric,
      qty,
    });
  }

  const subtotal = resolvedItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  let deliveryCost;
  if (isPickup) deliveryCost = 0;
  else if (customerCity === 'Chișinău') deliveryCost = subtotal >= 500 ? 0 : 100;
  else deliveryCost = null; // confirmat telefonic pentru alte localități
  const total = deliveryCost === null ? `${subtotal} MDL + livrare` : `${subtotal + deliveryCost} MDL`;

  const orderId   = /^[A-Z0-9-]{1,40}$/.test(body.orderId || '') ? body.orderId : 'AN-' + Date.now().toString(36).toUpperCase();
  const orderDate = new Date().toLocaleString('ro-RO');

  const order = {
    id: orderId,
    createdAt: new Date().toISOString(),
    status: 'Nouă',
    customerName, customerPhone,
    customerEmail: customerEmailRaw,
    customerCity, customerAddress,
    customerNotes,
    items: resolvedItems, subtotal, deliveryCost, total,
  };

  try {
    const orders = readOrders();
    orders.unshift(order);
    await saveOrders(orders);
  } catch (err) {
    console.error('Order save error:', err);
    return res.status(500).json({ error: 'Eroare la salvarea comenzii' });
  }

  const orderEmail = process.env.ORDER_EMAIL;
  // ALLOWED_ORIGIN poate conține mai multe origini separate prin virgulă — folosim prima
  // (domeniul principal) pentru a construi URL-ul absolut al logo-ului din email.
  const SITE_URL  = (process.env.ALLOWED_ORIGIN || 'https://lena-accesorii-nunta.md').split(',')[0].trim();
  const LOGO_URL  = `${SITE_URL}/images/logo-email.jpg`;
  const deliveryStr = deliveryCost === 0 ? '✓ Gratuit' :
                      deliveryCost === null ? 'Se confirmă telefonic' :
                      deliveryCost + ' MDL';

  const safeOrderId  = escapeHtml(orderId);
  const safeOrderDate = escapeHtml(orderDate);
  const safeName    = escapeHtml(customerName);
  const safePhone   = escapeHtml(customerPhone);
  const safeEmail   = escapeHtml(customerEmailRaw);
  const safeCity    = escapeHtml(customerCity);
  const safeAddress = escapeHtml(customerAddress);
  const safeNotes   = escapeHtml(customerNotes);

  const rowsHtml = resolvedItems.map(i => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f0e8e0">
        <img src="${escapeHtml(i.img)}" width="50" style="border-radius:6px;vertical-align:middle;margin-right:8px" alt="">
        ${escapeHtml(i.title)}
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
  <div style="background:linear-gradient(135deg,#3d2b24,#8b6355);padding:28px 36px;text-align:center">
    <img src="${LOGO_URL}" alt="Lena Accesorii Nuntă" width="170" style="display:block;margin:0 auto 14px;border-radius:6px">
    <h1 style="margin:0;color:#fff;font-size:22px;font-weight:300;letter-spacing:1px">🌸 Comandă Nouă</h1>
    <p style="margin:8px 0 0;color:rgba(255,255,255,.75);font-size:14px">
      Nr. <strong style="color:#c9a97a">${safeOrderId}</strong> &nbsp;|&nbsp; ${safeOrderDate}
    </p>
  </div>
  <div style="padding:28px 36px">
    <h2 style="margin:0 0 16px;color:#6b4a3c;font-size:16px;border-bottom:2px solid #f0e8e0;padding-bottom:8px">📋 Date Client</h2>
    <table style="width:100%;font-size:14px;color:#2c2422">
      <tr><td style="padding:5px 0;color:#8a7b75;width:130px">Nume</td><td style="font-weight:bold">${safeName}</td></tr>
      <tr><td style="padding:5px 0;color:#8a7b75">Telefon</td><td style="font-weight:bold"><a href="tel:${safePhone}" style="color:#8b6355">${safePhone}</a></td></tr>
      <tr><td style="padding:5px 0;color:#8a7b75">Email</td><td>${safeEmail || '—'}</td></tr>
      <tr><td style="padding:5px 0;color:#8a7b75">Localitate</td><td>${safeCity}</td></tr>
      <tr><td style="padding:5px 0;color:#8a7b75">Adresă</td><td>${safeAddress}</td></tr>
      <tr><td style="padding:5px 0;color:#8a7b75">Note</td><td>${safeNotes || '—'}</td></tr>
    </table>
    <h2 style="margin:24px 0 12px;color:#6b4a3c;font-size:16px;border-bottom:2px solid #f0e8e0;padding-bottom:8px">🛍️ Produse Comandate</h2>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <thead><tr style="background:#fdfaf6">
        <th style="padding:8px 12px;text-align:left;color:#8a7b75;font-size:11px;text-transform:uppercase">Produs</th>
        <th style="padding:8px 12px;text-align:center;color:#8a7b75;font-size:11px;text-transform:uppercase">Cant.</th>
        <th style="padding:8px 12px;text-align:right;color:#8a7b75;font-size:11px;text-transform:uppercase">Preț</th>
      </tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div style="margin-top:16px;background:#fdfaf6;border-radius:8px;padding:16px 20px;font-size:14px">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;color:#8a7b75"><span>Subtotal</span><span>${subtotal} MDL</span></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;color:#8a7b75"><span>Livrare</span><span>${deliveryStr}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:17px;font-weight:bold;color:#6b4a3c;border-top:1px solid #e5d9cf;padding-top:10px"><span>TOTAL DE PLATĂ</span><span>${escapeHtml(total)}</span></div>
    </div>
    <div style="margin-top:20px;background:#f5ead8;border:1px solid #c9a97a;border-radius:8px;padding:14px 20px;font-size:14px;color:#6b4a3c;text-align:center">💳 Metodă de plată: <strong>Ramburs la livrare</strong></div>
  </div>
  <div style="background:#2c2422;padding:18px 36px;text-align:center;color:rgba(255,255,255,.5);font-size:12px">Lena Accesorii Nuntă – Chișinău &nbsp;|&nbsp; +373 69 488 656</div>
</div>
</body>
</html>`;

  const customerHtmlBody = `
<!DOCTYPE html>
<html lang="ro">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4efe9;font-family:Arial,sans-serif">
<div style="max-width:620px;margin:20px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08)">
  <div style="background:linear-gradient(135deg,#3d2b24,#8b6355);padding:28px 36px;text-align:center">
    <img src="${LOGO_URL}" alt="Lena Accesorii Nuntă" width="170" style="display:block;margin:0 auto 14px;border-radius:6px">
    <h1 style="margin:0;color:#fff;font-size:22px;font-weight:300;letter-spacing:1px">🌸 Mulțumim pentru comandă!</h1>
    <p style="margin:8px 0 0;color:rgba(255,255,255,.75);font-size:14px">Nr. <strong style="color:#c9a97a">${safeOrderId}</strong> &nbsp;|&nbsp; ${safeOrderDate}</p>
  </div>
  <div style="padding:28px 36px">
    <p style="font-size:15px;color:#2c2422;margin:0 0 16px">Dragă <strong>${safeName}</strong>,</p>
    <p style="font-size:14px;color:#8a7b75;margin:0 0 20px;line-height:1.65">
      Comanda ta a fost primită cu succes! Te vom contacta la <strong style="color:#8b6355">${safePhone}</strong>
      în cel mai scurt timp pentru confirmare și detalii de livrare.
    </p>
    <h2 style="margin:0 0 12px;color:#6b4a3c;font-size:16px;border-bottom:2px solid #f0e8e0;padding-bottom:8px">🛍️ Sumarul comenzii tale</h2>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <thead><tr style="background:#fdfaf6">
        <th style="padding:8px 12px;text-align:left;color:#8a7b75;font-size:11px;text-transform:uppercase">Produs</th>
        <th style="padding:8px 12px;text-align:center;color:#8a7b75;font-size:11px;text-transform:uppercase">Cant.</th>
        <th style="padding:8px 12px;text-align:right;color:#8a7b75;font-size:11px;text-transform:uppercase">Preț</th>
      </tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div style="margin-top:16px;background:#fdfaf6;border-radius:8px;padding:16px 20px;font-size:14px">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;color:#8a7b75"><span>Subtotal</span><span>${subtotal} MDL</span></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;color:#8a7b75"><span>Livrare</span><span>${deliveryStr}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:17px;font-weight:bold;color:#6b4a3c;border-top:1px solid #e5d9cf;padding-top:10px"><span>Total de plată</span><span>${escapeHtml(total)}</span></div>
    </div>
    <div style="margin-top:20px;background:#f5ead8;border:1px solid #c9a97a;border-radius:8px;padding:14px 20px;font-size:14px;color:#6b4a3c;text-align:center">💳 Metodă de plată: <strong>Ramburs la livrare</strong> — plătești când primești coletul</div>
    <p style="margin-top:24px;font-size:13px;color:#8a7b75;text-align:center">
      Ai întrebări? Ne găsești la <a href="tel:+37369488656" style="color:#8b6355">+373 69 488 656</a> (telefon / Viber / WhatsApp).
    </p>
  </div>
  <div style="background:#2c2422;padding:18px 36px;text-align:center;color:rgba(255,255,255,.5);font-size:12px">Lena Accesorii Nuntă – Chișinău &nbsp;|&nbsp; +373 69 488 656</div>
</div>
</body>
</html>`;

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from:    `"Lena Accesorii Nuntă" <${process.env.EMAIL_USER}>`,
      to:      orderEmail,
      replyTo: isValidEmail(customerEmailRaw) ? customerEmailRaw : undefined,
      subject: `🌸 Comandă nouă #${orderId} – ${customerName}`.slice(0, 200),
      html:    adminHtmlBody,
    });

    if (isValidEmail(customerEmailRaw)) {
      await transporter.sendMail({
        from:    `"Lena Accesorii Nuntă" <${process.env.EMAIL_USER}>`,
        to:      customerEmailRaw,
        subject: `🌸 Comanda ta #${orderId} a fost primită – Lena Accesorii Nuntă`.slice(0, 200),
        html:    customerHtmlBody,
      });
    }

    res.json({ ok: true, orderId });
  } catch (err) {
    console.error('Email error:', err);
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
router.put('/:id/status', requireAuth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status))
      return res.status(400).json({ error: 'Status invalid' });

    const orders = readOrders();
    const idx = orders.findIndex(o => o.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Comanda negăsită' });

    orders[idx].status    = status;
    orders[idx].updatedAt = new Date().toISOString();
    await saveOrders(orders);
    res.json({ ok: true, order: orders[idx] });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la actualizarea statusului' });
  }
});

// ── DELETE /api/orders/:id ── (admin)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    let orders = readOrders();
    const before = orders.length;
    orders = orders.filter(o => o.id !== req.params.id);
    if (orders.length === before) return res.status(404).json({ error: 'Comanda negăsită' });
    await saveOrders(orders);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la ștergerea comenzii' });
  }
});

module.exports = router;
