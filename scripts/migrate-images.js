// Descarcă local toate imaginile de produse găzduite pe Tilda (optim/static.tildacdn.one)
// și rescrie data/products.json ca să refere fișierele locale din public/uploads/.
// Rulare: node scripts/migrate-images.js

const fs     = require('fs');
const path   = require('path');
const crypto = require('crypto');
const sharp  = require('sharp');

const PRODUCTS_FILE = path.join(__dirname, '../data/products.json');
const UPLOADS_DIR    = path.join(__dirname, '../public/uploads');
const CONCURRENCY     = 6;

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
    return { ext: 'jpg', format: 'jpeg' };
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47 &&
    buffer[4] === 0x0D && buffer[5] === 0x0A && buffer[6] === 0x1A && buffer[7] === 0x0A
  ) {
    return { ext: 'png', format: 'png' };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { ext: 'webp', format: 'webp' };
  }
  return null;
}

async function downloadOne(url) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const detected = detectImageType(buffer);
  if (!detected) throw new Error('format imagine necunoscut');

  const filename = crypto.randomUUID() + '.' + detected.ext;
  const destPath = path.join(UPLOADS_DIR, filename);

  let pipeline = sharp(buffer, { failOn: 'error' }).rotate();
  if (detected.format === 'jpeg')      pipeline = pipeline.jpeg({ quality: 88, mozjpeg: true });
  else if (detected.format === 'png')  pipeline = pipeline.png({ compressionLevel: 8 });
  else if (detected.format === 'webp') pipeline = pipeline.webp({ quality: 88 });

  await pipeline.toFile(destPath);
  return '/uploads/' + filename;
}

async function withRetry(fn, attempts = 3) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try { return await fn(); }
    catch (err) { lastErr = err; await new Promise(r => setTimeout(r, 500 * (i + 1))); }
  }
  throw lastErr;
}

async function runPool(items, limit, worker) {
  let i = 0;
  const results = new Array(items.length);
  async function next() {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, next));
  return results;
}

(async () => {
  const raw = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8'));
  const products = raw.products;

  const uniqueUrls = [...new Set(
    products.flatMap(p => [p.imgUrl, p.imgUrl2]).filter(u => typeof u === 'string' && u.startsWith('http'))
  )];

  console.log(`${uniqueUrls.length} imagini unice de descărcat...`);

  const urlToLocal = new Map();
  const failures = [];
  let done = 0;

  await runPool(uniqueUrls, CONCURRENCY, async (url) => {
    try {
      const local = await withRetry(() => downloadOne(url));
      urlToLocal.set(url, local);
    } catch (err) {
      failures.push({ url, error: err.message });
    } finally {
      done++;
      if (done % 50 === 0 || done === uniqueUrls.length) {
        console.log(`  ${done}/${uniqueUrls.length}`);
      }
    }
  });

  let updated = 0;
  for (const p of products) {
    if (typeof p.imgUrl === 'string' && urlToLocal.has(p.imgUrl)) {
      p.imgUrl = urlToLocal.get(p.imgUrl);
      updated++;
    }
    if (typeof p.imgUrl2 === 'string' && urlToLocal.has(p.imgUrl2)) {
      p.imgUrl2 = urlToLocal.get(p.imgUrl2);
    }
  }

  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(raw, null, 2) + '\n');

  console.log(`\nGata: ${urlToLocal.size}/${uniqueUrls.length} imagini descărcate și salvate local.`);
  console.log(`Produse cu imgUrl actualizat: ${updated}/${products.length}`);
  if (failures.length) {
    console.log(`\n${failures.length} EȘECURI:`);
    failures.forEach(f => console.log(`  ${f.url} -> ${f.error}`));
    process.exitCode = 1;
  }
})();
