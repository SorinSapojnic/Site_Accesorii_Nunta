// Descarcă local, la rezoluție completă, toate imaginile de produs găzduite pe Tilda
// și rescrie data/products.json ca să refere fișierele locale din public/uploads/.
//
// Sursa scrapuită salva doar URL-ul deja-decupat (ex: /-/cover/336x373/.../format/webp/x.jpg.webp),
// bun pentru grid-ul de catalog dar prea mic pentru pagina de produs. Tilda permite să ceri
// imaginea originală eliminând segmentul de transformare din cale (vezi `originalUrlFrom`).
//
// Rulare: node scripts/migrate-images.js [--source=path/catre/products.json.bak]

const fs     = require('fs');
const path   = require('path');
const crypto = require('crypto');
const sharp  = require('sharp');

const PRODUCTS_FILE = path.join(__dirname, '../data/products.json');
const UPLOADS_DIR    = path.join(__dirname, '../public/uploads');
const CONCURRENCY     = 6;
const MAX_DIMENSION    = 1600; // px, latura cea mai lungă — suficient pentru pagina de produs, fără fișiere uriașe

const sourceArg = process.argv.find(a => a.startsWith('--source='));
const SOURCE_FILE = sourceArg ? path.resolve(sourceArg.split('=')[1]) : PRODUCTS_FILE;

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

// https://optim.tildacdn.one/<folder>/-/<crop>/<WxH>/.../-/format/webp/<nume-original>.<ext>.webp
//   -> https://optim.tildacdn.one/<folder>/<nume-original>.<ext>   (Tilda redirecționează spre originalul necomprimat)
function originalUrlFrom(tildaUrl) {
  const m = tildaUrl.match(/^https:\/\/optim\.tildacdn\.one\/([^/]+)\/.*\/format\/webp\/(.+)\.webp$/);
  if (!m) return tildaUrl; // deja pare un URL simplu, fără transformări
  return `https://optim.tildacdn.one/${m[1]}/${m[2]}`;
}

async function downloadOne(originalUrl) {
  const res = await fetch(originalUrl, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const detected = detectImageType(buffer);
  if (!detected) throw new Error('format imagine necunoscut');

  const filename = crypto.randomUUID() + '.' + detected.ext;
  const destPath = path.join(UPLOADS_DIR, filename);

  let pipeline = sharp(buffer, { failOn: 'error' })
    .rotate()
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true });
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
  const raw = JSON.parse(fs.readFileSync(SOURCE_FILE, 'utf8'));
  const products = raw.products;

  // URL-ul remote original (Tilda) per produs — fie direct (dacă SOURCE_FILE e un backup
  // cu linkuri Tilda), fie reconstruit dacă products.json curent are deja căi /uploads/ locale.
  const remoteUrls = [...new Set(
    products.flatMap(p => [p.imgUrl, p.imgUrl2]).filter(u => typeof u === 'string' && u.startsWith('http'))
  )];

  console.log(`${remoteUrls.length} imagini unice (sursă: ${path.relative(process.cwd(), SOURCE_FILE)})...`);

  const urlToLocal = new Map();
  const failures = [];
  let done = 0;

  await runPool(remoteUrls, CONCURRENCY, async (tildaUrl) => {
    try {
      const original = originalUrlFrom(tildaUrl);
      const local = await withRetry(() => downloadOne(original));
      urlToLocal.set(tildaUrl, local);
    } catch (err) {
      failures.push({ url: tildaUrl, error: err.message });
    } finally {
      done++;
      if (done % 50 === 0 || done === remoteUrls.length) {
        console.log(`  ${done}/${remoteUrls.length}`);
      }
    }
  });

  let updated = 0;
  // Scriem mereu peste data/products.json (ținta finală), indiferent de SOURCE_FILE.
  const current = SOURCE_FILE === PRODUCTS_FILE ? raw : JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8'));
  for (const p of current.products) {
    const srcP = products.find(sp => sp.id === p.id) || p;
    if (typeof srcP.imgUrl === 'string' && urlToLocal.has(srcP.imgUrl)) {
      p.imgUrl = urlToLocal.get(srcP.imgUrl);
      updated++;
    }
    if (typeof srcP.imgUrl2 === 'string' && urlToLocal.has(srcP.imgUrl2)) {
      p.imgUrl2 = urlToLocal.get(srcP.imgUrl2);
    }
  }

  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(current, null, 2) + '\n');

  console.log(`\nGata: ${urlToLocal.size}/${remoteUrls.length} imagini descărcate și salvate local.`);
  console.log(`Produse cu imgUrl actualizat: ${updated}/${products.length}`);
  if (failures.length) {
    console.log(`\n${failures.length} EȘECURI:`);
    failures.forEach(f => console.log(`  ${f.url} -> ${f.error}`));
    process.exitCode = 1;
  }
})();
