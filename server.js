require('dotenv').config();
const express     = require('express');
const path        = require('path');
const cors        = require('cors');
const helmet      = require('helmet');
const hpp         = require('hpp');
const rateLimit   = require('express-rate-limit');

// ── Fail-fast pe secrete lipsă/slabe ──
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('FATAL: JWT_SECRET lipsește sau are sub 32 de caractere. Setează-l în .env.');
  process.exit(1);
}
const fs = require('fs');
const ADMIN_PASS_FILE = path.join(__dirname, 'data/admin_pass.json');
if (!fs.existsSync(ADMIN_PASS_FILE)) {
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 12) {
    console.error('FATAL: ADMIN_PASSWORD lipsește sau are sub 12 caractere. Setează-l în .env.');
    process.exit(1);
  }
}

const { antiPrototypePollution } = require('./utils/sanitize');

const authRoutes      = require('./routes/auth');
const productRoutes   = require('./routes/products');
const orderRoutes     = require('./routes/orders');
const categoryRoutes  = require('./routes/categories');
const uploadRoutes    = require('./routes/upload');

const app  = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);
app.disable('x-powered-by');

// ── Helmet: headere de securitate HTTP ──
app.use(helmet({
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      // cdnjs.cloudflare.com: Cropper.js, folosit în admin pentru decuparea imaginilor
      scriptSrc:  ["'self'", 'https://cdnjs.cloudflare.com'],
      // Codul folosește atribute onclick="" statice, autorizate de dezvoltator (nu reflectă
      // input brut necontrolat), de aceea permitem explicit doar inline event-handlers prin
      // script-src-attr (CSP3), păstrând script-src strict (blochează <script> injectate,
      // surse remote neautorizate și javascript:/data: URIs ca sursă de cod).
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc:   ["'self'", "'unsafe-inline'", 'fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
      fontSrc:    ["'self'", 'fonts.gstatic.com'],
      // Toate imaginile de produs sunt găzduite local în /uploads (vezi scripts/migrate-images.js) —
      // nu mai depindem de niciun CDN extern (Tilda), deci 'self' e suficient.
      imgSrc:     ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"],
      frameSrc:   ['https://www.google.com', 'https://maps.google.com'],
      objectSrc:  ["'none'"],
      baseUri:    ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: isProd ? [] : null,
    },
  },
  crossOriginResourcePolicy: { policy: 'same-site' },
}));
app.use(helmet.referrerPolicy({ policy: 'strict-origin-when-cross-origin' }));
app.use(helmet.permittedCrossDomainPolicies());
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// ── CORS Zero-Trust ── (ALLOWED_ORIGIN poate conține mai multe origini, separate prin virgulă —
// ex. domeniul principal și subdomeniul panoului de admin)
const allowedOrigins = (process.env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!isProd) return callback(null, true); // dev: permisiv
    if (!origin) return callback(null, true); // request same-origin (fără header Origin, ex. curl/server-to-server)
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origine neautorizată'));
  },
  credentials: true,
}));

// Blochează cererile mutabile cu Origin necunoscut explicit prezent (CSRF cross-site)
app.use((req, res, next) => {
  if (!isProd) return next();
  const mutable = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method);
  const origin  = req.headers.origin;
  if (mutable && origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ error: 'Origine neautorizată' });
  }
  next();
});

// ── Anti-DoS: limite payload (ruta de import bulk JSON a fost eliminată) ──
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));
app.use(hpp());
app.use(antiPrototypePollution);

// ── Rate limiting global pentru toate rutele API ──
app.use('/api/', rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Prea multe cereri. Încearcă din nou peste un minut.' },
}));

// ── Blochează accesul la fișiere/directoare neintenționat expuse ──
app.use((req, res, next) => {
  // Decodăm explicit înainte de verificare — Express păstrează uneori segmentele
  // cu %2e/%2f neinterpretate în req.path, ceea ce ar putea ocoli un filtru naiv.
  let p;
  try { p = decodeURIComponent(req.path).toLowerCase(); } catch { return res.status(400).json({ error: 'Cerere invalidă' }); }
  const blockedDirs = ['/data/', '/utils/', '/routes/', '/middleware/', '/scripts/'];
  const blockedFiles = ['/package.json', '/package-lock.json', '/ecosystem.config.js', '/server.js', '/.env'];
  if (
    p.includes('..') ||
    blockedDirs.some(d => p.startsWith(d)) ||
    blockedFiles.includes(p) ||
    p.split('/').some(seg => seg.startsWith('.') && seg.length > 1)
  ) {
    return res.status(404).json({ error: 'Not found' });
  }
  next();
});

app.use(express.static(path.join(__dirname, 'public'), { dotfiles: 'deny' }));

// ── Sitemap generat dinamic din produsele curente, pentru indexare Google ──
const SITE_URL = 'https://lena-accesorii-nunta.md';
const escXml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
app.get('/sitemap.xml', (req, res) => {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/products.json'), 'utf8'));
  } catch {
    return res.status(500).end();
  }
  const products  = Array.isArray(data.products) ? data.products : [];
  const cats      = [...new Set(products.map(p => p.category))];
  const urls = [
    { loc: `${SITE_URL}/`, priority: '1.0' },
    { loc: `${SITE_URL}/?v=catalog`, priority: '0.9' },
    ...cats.map(c => ({ loc: `${SITE_URL}/?v=catalog&cat=${encodeURIComponent(c)}`, priority: '0.8' })),
    ...products.map(p => ({ loc: `${SITE_URL}/?v=product&id=${encodeURIComponent(p.id)}`, priority: '0.6' })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(u => `  <url><loc>${escXml(u.loc)}</loc><priority>${u.priority}</priority></url>`).join('\n') +
    `\n</urlset>\n`;
  res.type('application/xml').send(xml);
});

// ── API Routes ──
app.use('/api/auth',       authRoutes);
app.use('/api/products',  productRoutes);
app.use('/api/orders',    orderRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/upload',    uploadRoutes);

// ── SPA fallback (toate rutele necunoscute → index.html) ──
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Global error handler: nu scurge detalii interne ──
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ error: 'Eroare internă de server' });
});

// ── Start ──
app.listen(PORT, () => {
  console.log(`\n🌸 Accesorii Nuntă – Server pornit`);
  console.log(`   http://localhost:${PORT}`);
  console.log(`   Admin: http://localhost:${PORT}/admin.html\n`);
});
