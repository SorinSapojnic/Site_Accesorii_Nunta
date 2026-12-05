const express = require('express');
const path    = require('path');
const requireAuth = require('../middleware/auth');
const { readJSON, writeJSONAtomic, withFileLock } = require('../utils/jsonStore');

const router   = express.Router();
const CATS_FILE = path.join(__dirname, '../data/categories.json');
const MAX_NAME_LEN = 100;

function readCats() {
  return readJSON(CATS_FILE, { categories: [] });
}
function saveCats(data) {
  return withFileLock(CATS_FILE, () => writeJSONAtomic(CATS_FILE, data));
}
function isValidName(name) {
  return typeof name === 'string' && name.trim().length > 0 && name.trim().length <= MAX_NAME_LEN;
}

// GET /api/categories — public
router.get('/', (req, res) => {
  res.json(readCats());
});

// POST /api/categories — adaugă categorie nouă
router.post('/', requireAuth, async (req, res) => {
  const { name } = req.body || {};
  if (!isValidName(name)) return res.status(400).json({ error: 'Numele categoriei este obligatoriu' });
  const data = readCats();
  if (data.categories.find(c => c.name === name.trim()))
    return res.status(409).json({ error: 'Categoria există deja' });
  data.categories.push({ name: name.trim(), subcategories: [] });
  await saveCats(data);
  res.json({ ok: true, categories: data.categories });
});

// PUT /api/categories/:name — redenumește categoria
router.put('/:name', requireAuth, async (req, res) => {
  const oldName = decodeURIComponent(req.params.name);
  const { name: newName } = req.body || {};
  if (!isValidName(newName)) return res.status(400).json({ error: 'Nume invalid' });
  const data = readCats();
  const cat = data.categories.find(c => c.name === oldName);
  if (!cat) return res.status(404).json({ error: 'Categoria nu există' });
  cat.name = newName.trim();
  await saveCats(data);
  res.json({ ok: true, categories: data.categories });
});

// DELETE /api/categories/:name — șterge categoria
router.delete('/:name', requireAuth, async (req, res) => {
  const name = decodeURIComponent(req.params.name);
  const data = readCats();
  const idx  = data.categories.findIndex(c => c.name === name);
  if (idx === -1) return res.status(404).json({ error: 'Categoria nu există' });
  data.categories.splice(idx, 1);
  await saveCats(data);
  res.json({ ok: true, categories: data.categories });
});

// POST /api/categories/:name/subcategories — adaugă subcategorie
router.post('/:name/subcategories', requireAuth, async (req, res) => {
  const catName = decodeURIComponent(req.params.name);
  const { name: subName } = req.body || {};
  if (!isValidName(subName)) return res.status(400).json({ error: 'Numele subcategoriei este obligatoriu' });
  const data = readCats();
  const cat  = data.categories.find(c => c.name === catName);
  if (!cat) return res.status(404).json({ error: 'Categoria nu există' });
  if (cat.subcategories.includes(subName.trim()))
    return res.status(409).json({ error: 'Subcategoria există deja' });
  cat.subcategories.push(subName.trim());
  cat.subcategories.sort();
  await saveCats(data);
  res.json({ ok: true, categories: data.categories });
});

// DELETE /api/categories/:name/subcategories/:sub — șterge subcategorie
router.delete('/:name/subcategories/:sub', requireAuth, async (req, res) => {
  const catName = decodeURIComponent(req.params.name);
  const subName = decodeURIComponent(req.params.sub);
  const data = readCats();
  const cat  = data.categories.find(c => c.name === catName);
  if (!cat) return res.status(404).json({ error: 'Categoria nu există' });
  cat.subcategories = cat.subcategories.filter(s => s !== subName);
  await saveCats(data);
  res.json({ ok: true, categories: data.categories });
});

module.exports = router;
