// Aplică traducerile RU/EN din scripts/i18n-translations.js peste data/products.json și data/categories.json.
// Adaugă câmpuri _ru/_en (title_ru, title_en, details_ru, details_en, category_ru, category_en, subcategory_ru, subcategory_en).
const fs = require('fs');
const path = require('path');
const T = require('./i18n-translations');

const PRODUCTS_PATH = path.join(__dirname, '..', 'data', 'products.json');
const CATEGORIES_PATH = path.join(__dirname, '..', 'data', 'categories.json');

function tr(dict, key, label) {
  const entry = dict[key];
  if (!entry) {
    console.error(`[LIPSĂ TRADUCERE ${label}]`, JSON.stringify(key));
    return { ru: key, en: key };
  }
  return entry;
}

// --- products.json ---
const productsData = JSON.parse(fs.readFileSync(PRODUCTS_PATH, 'utf8'));

let missing = 0;
for (const p of productsData.products) {
  const catTr = tr(T.categories, p.category, 'categorie');
  const subTr = tr(T.subcategories, p.subcategory, 'subcategorie');
  const titleTr = tr(T.titles, p.title, 'titlu');
  p.category_ru = catTr.ru;
  p.category_en = catTr.en;
  p.subcategory_ru = subTr.ru;
  p.subcategory_en = subTr.en;
  p.title_ru = titleTr.ru;
  p.title_en = titleTr.en;
  if (p.details) {
    const detTr = T.details[p.details];
    if (!detTr) {
      console.error('[LIPSĂ TRADUCERE details]', JSON.stringify(p.details));
      missing++;
      p.details_ru = p.details;
      p.details_en = p.details;
    } else {
      p.details_ru = detTr.ru;
      p.details_en = detTr.en;
    }
  }
}

for (const catKey of Object.keys(productsData.categories)) {
  const cat = productsData.categories[catKey];
  const catTr = tr(T.categories, cat.name, 'categorie(meta)');
  cat.name_ru = catTr.ru;
  cat.name_en = catTr.en;
  for (const sub of cat.subcategories) {
    const subTr = tr(T.subcategories, sub.name, 'subcategorie(meta)');
    sub.name_ru = subTr.ru;
    sub.name_en = subTr.en;
  }
}

fs.writeFileSync(PRODUCTS_PATH, JSON.stringify(productsData, null, 2) + '\n');

// --- categories.json ---
const categoriesData = JSON.parse(fs.readFileSync(CATEGORIES_PATH, 'utf8'));
for (const cat of categoriesData.categories) {
  const catTr = tr(T.categories, cat.name, 'categorie(categories.json)');
  cat.name_ru = catTr.ru;
  cat.name_en = catTr.en;
  cat.subcategories_ru = cat.subcategories.map((sub) => tr(T.subcategories, sub, 'subcategorie(categories.json)').ru);
  cat.subcategories_en = cat.subcategories.map((sub) => tr(T.subcategories, sub, 'subcategorie(categories.json)').en);
}
fs.writeFileSync(CATEGORIES_PATH, JSON.stringify(categoriesData, null, 2) + '\n');

console.log(`OK. Produse procesate: ${productsData.products.length}. Details lipsă: ${missing}.`);
