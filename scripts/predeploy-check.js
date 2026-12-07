#!/usr/bin/env node
/* Verificare pre-deploy: rulează toate checkurile înainte de a urca pe VPS. */
const fs = require('fs');
const path = require('path');
const { execSync, spawn } = require('child_process');
const http = require('http');

const ROOT = path.join(__dirname, '..');
const rel = (...p) => path.join(ROOT, ...p);

let passCount = 0, failCount = 0, warnCount = 0;

function report(status, name, extra = '') {
  const icon = status === 'PASS' ? '✅ [PASS]' : status === 'WARN' ? '⚠️  [WARN]' : '❌ [FAIL]';
  console.log(`${icon} ${name}${extra ? ' — ' + extra : ''}`);
  if (status === 'PASS') passCount++;
  else if (status === 'WARN') warnCount++;
  else failCount++;
}
const pass = (name, extra) => report('PASS', name, extra);
const fail = (name, extra) => report('FAIL', name, extra);
const warn = (name, extra) => report('WARN', name, extra);

function section(title) {
  console.log(`\n── ${title} ──`);
}

// ══════════════════════════════════════════════
// 1. STRUCTURĂ & FIȘIERE ESENȚIALE
// ══════════════════════════════════════════════
section('1. Structură & fișiere esențiale');

const REQUIRED_FILES = [
  'server.js', 'ecosystem.config.js', 'package.json',
  'utils/jsonStore.js', 'middleware/auth.js',
  'public/index.html', 'public/admin.html',
  'public/favicon-32.png', 'public/favicon-512.png', 'public/apple-touch-icon.png',
];
for (const f of REQUIRED_FILES) {
  fs.existsSync(rel(f)) ? pass(`Există ${f}`) : fail(`Lipsește ${f}`);
}

const FORBIDDEN_FILES = ['render.yaml', 'CNAME', 'test-security.js'];
for (const f of FORBIDDEN_FILES) {
  fs.existsSync(rel(f)) ? fail(`Fișier rezidual prezent: ${f}`) : pass(`Fără fișier rezidual: ${f}`);
}

{
  const gitignore = fs.existsSync(rel('.gitignore')) ? fs.readFileSync(rel('.gitignore'), 'utf-8') : '';
  // public/uploads NU e în .gitignore intenționat: conține imaginile reale ale
  // produselor (migrate din Tilda), versionate ca date permanente ale site-ului.
  const REQUIRED_IGNORES = ['.env', 'node_modules', 'data/orders.json', 'data/admin_pass.json'];
  for (const entry of REQUIRED_IGNORES) {
    gitignore.includes(entry) ? pass(`.gitignore conține "${entry}"`) : fail(`.gitignore NU conține "${entry}"`);
  }
}

// ══════════════════════════════════════════════
// 2. SINTAXĂ & DEPENDENȚE
// ══════════════════════════════════════════════
section('2. Sintaxă & dependențe');

function listJsFiles(dir) {
  if (!fs.existsSync(rel(dir))) return [];
  return fs.readdirSync(rel(dir)).filter(f => f.endsWith('.js')).map(f => path.join(dir, f));
}
const jsToCheck = ['server.js', ...listJsFiles('routes'), ...listJsFiles('middleware'), ...listJsFiles('utils')];
for (const f of jsToCheck) {
  try {
    execSync(`node --check "${rel(f)}"`, { stdio: 'pipe' });
    pass(`Sintaxă validă: ${f}`);
  } catch (err) {
    fail(`Eroare de sintaxă: ${f}`, err.stderr?.toString().split('\n')[0]);
  }
}

{
  const pkg = JSON.parse(fs.readFileSync(rel('package.json'), 'utf-8'));
  const REQUIRED_DEPS = [
    'express', 'helmet', 'hpp', 'express-rate-limit', 'bcryptjs',
    'jsonwebtoken', 'multer', 'sharp', 'nodemailer', 'cors', 'dotenv',
  ];
  for (const dep of REQUIRED_DEPS) {
    pkg.dependencies?.[dep] ? pass(`Pachet prezent: ${dep}`) : fail(`Pachet lipsă din package.json: ${dep}`);
  }
}

// ══════════════════════════════════════════════
// 3. CONFIGURARE .env PENTRU PRODUCȚIE
// ══════════════════════════════════════════════
section('3. Configurare .env pentru producție');

let env = {};
if (fs.existsSync(rel('.env'))) {
  pass('Fișierul .env există');
  const raw = fs.readFileSync(rel('.env'), 'utf-8');
  for (const line of raw.split('\n')) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) env[m[1]] = m[2];
  }

  const REQUIRED_KEYS = ['PORT', 'NODE_ENV', 'ALLOWED_ORIGIN', 'JWT_SECRET', 'EMAIL_HOST', 'EMAIL_PORT', 'EMAIL_USER', 'EMAIL_PASS', 'ORDER_EMAIL'];
  for (const key of REQUIRED_KEYS) {
    env[key] ? pass(`Cheie prezentă: ${key}`) : fail(`Cheie lipsă din .env: ${key}`);
  }

  if (env.JWT_SECRET) {
    env.JWT_SECRET.length >= 32
      ? pass(`JWT_SECRET are ${env.JWT_SECRET.length} caractere (≥32)`)
      : fail(`JWT_SECRET are doar ${env.JWT_SECRET.length} caractere (necesar ≥32)`);
  }

  if (env.ADMIN_PASSWORD) {
    if (env.ADMIN_PASSWORD === 'Nunta2024') fail('ADMIN_PASSWORD este încă parola veche implicită "Nunta2024"');
    else if (env.ADMIN_PASSWORD.length < 12) fail(`ADMIN_PASSWORD are doar ${env.ADMIN_PASSWORD.length} caractere (necesar ≥12)`);
    else pass('ADMIN_PASSWORD respectă cerințele minime');
  } else {
    pass('ADMIN_PASSWORD nu mai e necesar în .env (admin_pass.json există deja)');
  }

  env.NODE_ENV === 'production'
    ? pass('NODE_ENV=production')
    : warn('NODE_ENV nu este setat pe "production"', `valoare curentă: "${env.NODE_ENV || ''}"`);

  (env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).includes('https://lena-accesorii-nunta.md')
    ? pass('ALLOWED_ORIGIN include domeniul final')
    : warn('ALLOWED_ORIGIN nu include "https://lena-accesorii-nunta.md"', `valoare curentă: "${env.ALLOWED_ORIGIN || ''}"`);
} else {
  fail('Fișierul .env NU există');
}

// ══════════════════════════════════════════════
// 4. INTEGRITATE DATE JSON
// ══════════════════════════════════════════════
section('4. Integritate date JSON');

function checkJsonFile(relPath, label, extract) {
  try {
    const raw = fs.readFileSync(rel(relPath), 'utf-8');
    const data = JSON.parse(raw);
    const count = extract(data);
    pass(`${label} e valid`, `${count} înregistrări`);
  } catch (err) {
    fail(`${label} invalid sau lipsă`, err.message);
  }
}
checkJsonFile('data/products.json', 'data/products.json', d => (Array.isArray(d) ? d : d.products || []).length + ' produse');
checkJsonFile('data/categories.json', 'data/categories.json', d => (d.categories || []).length + ' categorii');

// ══════════════════════════════════════════════
// 5. CONȚINUT FRONTEND & SECRETE HARDCODATE
// ══════════════════════════════════════════════
section('5. Conținut frontend & secrete hardcodate');

{
  const html = fs.readFileSync(rel('public/index.html'), 'utf-8');
  const CHECKS = [
    ['Adresa "Strada Calea Moșilor 4" apare în pagină', /Strada Calea Moșilor 4/],
    ['Programul "Marți – Duminică: 09:00 – 17:00" apare în pagină', /Marți – Duminică: 09:00 – 17:00/],
    ['Iframe Google Maps prezent', /maps\.google\.com|google\.com\/maps/],
    ['Meta description prezent', /<meta name="description"/],
    ['Meta og:title prezent', /<meta property="og:title"/],
    ['Meta og:description prezent', /<meta property="og:description"/],
    ['Meta og:image prezent', /<meta property="og:image"/],
    ['Meta og:url prezent', /<meta property="og:url"/],
    ['Denumirea site-ului "Accesorii Nuntă" a rămas neschimbată', /Accesorii Nuntă/],
  ];
  for (const [label, re] of CHECKS) {
    re.test(html) ? pass(label) : fail(label);
  }
}

{
  const SOURCE_DIRS = ['routes', 'middleware', 'utils', 'public/js', '.'];
  const SECRET_PATTERNS = [
    /Nunta2024/,
    /\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/, // hash bcrypt hardcodat
    /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    /nicolae\.grincu@mail\.ru/, // email personal vechi, ieșit din uz
  ];
  const SKIP_DIRS = new Set(['node_modules', '.git', 'data', 'public/uploads', 'scripts']);
  let foundSecret = false;
  let foundIn = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(rel(dir), { withFileTypes: true })) {
      const relPath = path.join(dir, entry.name);
      if (SKIP_DIRS.has(entry.name) || SKIP_DIRS.has(relPath)) continue;
      if (entry.isDirectory()) { walk(relPath); continue; }
      if (!/\.(js|html|json)$/.test(entry.name)) continue;
      if (relPath === 'package-lock.json') continue;
      const content = fs.readFileSync(rel(relPath), 'utf-8');
      for (const pattern of SECRET_PATTERNS) {
        if (pattern.test(content)) { foundSecret = true; foundIn.push(relPath); }
      }
    }
  }
  walk('.');

  foundSecret
    ? fail('Parolă/secret hardcodat găsit în cod sursă', foundIn.join(', '))
    : pass('Niciun secret hardcodat cunoscut găsit în cod sursă');
}

// ══════════════════════════════════════════════
// 6. SMOKE TEST LIVE
// ══════════════════════════════════════════════
section('6. Smoke test live (server temporar pe portul 3099)');

function httpGet(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: 5000 }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

async function smokeTest() {
  if (!fs.existsSync(rel('.env'))) {
    warn('Smoke test sărit — lipsește .env, serverul nu poate porni');
    return;
  }

  const TEST_PORT = 3099;
  const child = spawn('node', ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(TEST_PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let startupError = '';
  child.stderr.on('data', (d) => { startupError += d.toString(); });

  const exited = new Promise((resolve) => child.once('exit', (code) => resolve(code)));
  let exitedEarly = false;
  exited.then((code) => { if (code !== null) exitedEarly = true; });

  await new Promise((resolve) => setTimeout(resolve, 1500));

  if (exitedEarly) {
    fail('Serverul de test a eșuat la pornire', startupError.split('\n')[0]);
    return;
  }

  const BASE = `http://localhost:${TEST_PORT}`;
  try {
    const home = await httpGet(`${BASE}/`);
    home.status === 200 ? pass('GET / → 200') : fail('GET / → status neașteptat', String(home.status));

    const admin = await httpGet(`${BASE}/admin.html`);
    admin.status === 200 ? pass('GET /admin.html → 200') : fail('GET /admin.html → status neașteptat', String(admin.status));

    const products = await httpGet(`${BASE}/api/products`);
    products.status === 200 ? pass('GET /api/products → 200') : fail('GET /api/products → status neașteptat', String(products.status));

    const categories = await httpGet(`${BASE}/api/categories`);
    categories.status === 200 ? pass('GET /api/categories → 200') : fail('GET /api/categories → status neașteptat', String(categories.status));

    home.headers['x-content-type-options'] === 'nosniff'
      ? pass('Header X-Content-Type-Options: nosniff prezent')
      : fail('Header X-Content-Type-Options lipsă sau incorect');

    home.headers['content-security-policy']
      ? pass('Header Content-Security-Policy prezent')
      : fail('Header Content-Security-Policy lipsă');

    const dataLeak = await httpGet(`${BASE}/data/products.json`);
    [403, 404].includes(dataLeak.status)
      ? pass('/data/products.json blocat', `status=${dataLeak.status}`)
      : fail('/data/products.json NU este blocat', `status=${dataLeak.status}`);

    const envLeak = await httpGet(`${BASE}/.env`);
    [403, 404].includes(envLeak.status)
      ? pass('/.env blocat', `status=${envLeak.status}`)
      : fail('/.env NU este blocat', `status=${envLeak.status}`);

    const EXTRA_BLOCKED = [
      '/package.json', '/package-lock.json', '/ecosystem.config.js',
      '/server.js', '/data/admin_pass.json', '/data/orders.json',
      '/routes/orders.js', '/utils/sanitize.js', '/middleware/auth.js',
      '/scripts/predeploy-check.js',
    ];
    for (const p of EXTRA_BLOCKED) {
      const r = await httpGet(`${BASE}${p}`);
      [403, 404].includes(r.status)
        ? pass(`${p} blocat`, `status=${r.status}`)
        : fail(`${p} NU este blocat`, `status=${r.status}`);
    }

    const traversal = await httpGet(`${BASE}/uploads/..%2f..%2fserver.js`);
    [400, 403, 404].includes(traversal.status)
      ? pass('Path traversal în /uploads/ blocat', `status=${traversal.status}`)
      : fail('Path traversal în /uploads/ NU este blocat', `status=${traversal.status}`);
  } catch (err) {
    fail('Smoke test a eșuat în timpul rulării', err.message);
  } finally {
    child.kill('SIGTERM');
    await exited;
  }
}

(async () => {
  await smokeTest();

  console.log('\n══════════════════════════════════════════════');
  console.log(`REZULTAT FINAL: ${passCount} PASS, ${warnCount} WARN, ${failCount} FAIL`);
  console.log('══════════════════════════════════════════════');

  process.exit(failCount > 0 ? 1 : 0);
})();
