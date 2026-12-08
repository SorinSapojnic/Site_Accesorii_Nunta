const express     = require('express');
const path        = require('path');
const requireAuth = require('../middleware/auth');
const { readJSON, writeJSONAtomic, withFileLock } = require('../utils/jsonStore');
const { pick, isValidUploadUrl } = require('../utils/sanitize');

const router       = express.Router();
const PRODUCTS_FILE = path.join(__dirname, '../data/products.json');

const ALLOWED_PRODUCT_FIELDS = [
  'category', 'subcategory', 'title', 'priceNumeric', 'details', 'badge', 'isNew', 'imgUrl', 'imgUrl2',
  'title_ru', 'title_en', 'details_ru', 'details_en',
  'category_ru', 'category_en', 'subcategory_ru', 'subcategory_en',
];
const ALLOWED_BADGES = new Set(['', 'NEW', 'SALE', 'PROMO', 'SOLD OUT']);
// Lungimi maxime pentru câmpurile de traducere (RU/EN), opționale — aceleași limite ca omologul lor în română.
const TRANSLATION_FIELD_LIMITS = {
  title_ru: 200, title_en: 200,
  details_ru: 1000, details_en: 1000,
  category_ru: 100, category_en: 100,
  subcategory_ru: 100, subcategory_en: 100,
};

function readProducts() {
  const data = readJSON(PRODUCTS_FILE, []);
  return Array.isArray(data) ? data : (data.products || []);
}

function writeProducts(products) {
  const existing = readJSON(PRODUCTS_FILE, {});
  const out = Array.isArray(existing)
    ? products
    : { ...existing, products, meta: { ...existing.meta, updatedAt: new Date().toISOString(), totalProducts: products.length } };
  return withFileLock(PRODUCTS_FILE, () => writeJSONAtomic(PRODUCTS_FILE, out));
}

// ── Validează și curăță un payload de produs venit din admin ──
function sanitizeProductInput(raw) {
  const p = pick(raw, ALLOWED_PRODUCT_FIELDS);

  if (typeof p.title !== 'string' || !p.title.trim() || p.title.length > 200) return null;
  if (typeof p.category !== 'string' || !p.category.trim() || p.category.length > 100) return null;
  p.priceNumeric = Number(p.priceNumeric);
  if (!Number.isFinite(p.priceNumeric) || p.priceNumeric < 0 || p.priceNumeric > 1_000_000) return null;
  if (typeof p.imgUrl !== 'string' || !isValidUploadUrl(p.imgUrl)) return null;
  if (p.imgUrl2 != null && p.imgUrl2 !== '' && !isValidUploadUrl(p.imgUrl2)) return null;
  if (p.subcategory != null && (typeof p.subcategory !== 'string' || p.subcategory.length > 100)) return null;
  if (p.details != null && (typeof p.details !== 'string' || p.details.length > 1000)) return null;
  if (p.badge != null && !ALLOWED_BADGES.has(p.badge)) return null;

  for (const [field, maxLen] of Object.entries(TRANSLATION_FIELD_LIMITS)) {
    if (p[field] != null) {
      if (typeof p[field] !== 'string' || p[field].length > maxLen) return null;
      p[field] = p[field].trim() || undefined;
    }
  }

  p.title = p.title.trim();
  p.category = p.category.trim();
  p.subcategory = p.subcategory ? p.subcategory.trim() : undefined;
  p.details = p.details ? p.details.trim() : undefined;
  p.isNew = !!p.isNew;
  p.imgUrl2 = p.imgUrl2 || undefined;
  return p;
}

// ── GET /api/products ── (public)
router.get('/', (req, res) => {
  try {
    const products = readProducts();
    res.json({ products, total: products.length });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la citirea produselor' });
  }
});

// ── POST /api/products ── (admin)
router.post('/', requireAuth, async (req, res) => {
  try {
    const p = sanitizeProductInput(req.body);
    if (!p) return res.status(400).json({ error: 'Câmpuri obligatorii lipsă sau invalide' });

    p.id = 'prod_custom_' + Date.now();
    p.price    = p.priceNumeric + 'MDL';
    p.currency = 'MDL';

    const products = readProducts();
    products.unshift(p);
    await writeProducts(products);
    res.status(201).json({ ok: true, product: p });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la adăugarea produsului' });
  }
});

// ── PUT /api/products/:id/move ── (admin – reordonare ↑/↓)
router.put('/:id/move', requireAuth, async (req, res) => {
  try {
    const { direction } = req.body;
    if (direction !== 'up' && direction !== 'down')
      return res.status(400).json({ error: 'Direction trebuie să fie "up" sau "down"' });

    const products = readProducts();
    const idx = products.findIndex(x => x.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Produs negăsit' });

    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= products.length)
      return res.status(400).json({ error: 'Nu se poate muta mai departe' });

    [products[idx], products[swapIdx]] = [products[swapIdx], products[idx]];
    await writeProducts(products);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la reordonare' });
  }
});

// ── PUT /api/products/:id ── (admin)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const p = sanitizeProductInput(req.body);
    if (!p) return res.status(400).json({ error: 'Câmpuri obligatorii lipsă sau invalide' });

    const products = readProducts();
    const idx = products.findIndex(x => x.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Produs negăsit' });

    const updated = { ...products[idx], ...p };
    updated.price    = updated.priceNumeric + 'MDL';
    updated.currency = 'MDL';
    products[idx] = updated;
    await writeProducts(products);
    res.json({ ok: true, product: updated });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la actualizarea produsului' });
  }
});

// ── DELETE /api/products/:id ── (admin)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    let products = readProducts();
    const before = products.length;
    products = products.filter(x => x.id !== req.params.id);
    if (products.length === before) return res.status(404).json({ error: 'Produs negăsit' });
    await writeProducts(products);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la ștergerea produsului' });
  }
});

module.exports = router;
