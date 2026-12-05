const express  = require('express');
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const crypto   = require('crypto');
const sharp    = require('sharp');
const rateLimit = require('express-rate-limit');
const requireAuth = require('../middleware/auth');

const router      = express.Router();
const UPLOADS_DIR = path.join(__dirname, '../public/uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// ── Stocare în memorie: nu scriem nimic pe disc înainte de a verifica semnătura binară ──
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 }, // 15 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Sunt acceptate doar fișiere imagine!'));
  },
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Prea multe încărcări. Încearcă din nou peste o oră.' },
});

// ── Verificare "magic bytes" (semnătura binară reală a fișierului) ──
// Nu avem încredere în mimetype/extensia trimisă de client — poate fi falsificată trivial.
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

// POST /api/upload — încarcă o imagine, returnează URL-ul relativ
router.post('/', requireAuth, uploadLimiter, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Niciun fișier primit' });

  const detected = detectImageType(req.file.buffer);
  if (!detected) {
    return res.status(400).json({ error: 'Fișierul nu este o imagine validă (JPEG/PNG/WEBP)' });
  }

  const filename = crypto.randomUUID() + '.' + detected.ext;
  const destPath = path.join(UPLOADS_DIR, filename);

  try {
    // Re-encodare completă prin sharp: elimină metadate EXIF/GPS și orice payload
    // ascuns în chunk-urile imaginii (polyglot files), rescriind pixelii de la zero.
    let pipeline = sharp(req.file.buffer, { failOn: 'error' }).rotate();
    if (detected.format === 'jpeg')      pipeline = pipeline.jpeg({ quality: 88, mozjpeg: true });
    else if (detected.format === 'png')  pipeline = pipeline.png({ compressionLevel: 8 });
    else if (detected.format === 'webp') pipeline = pipeline.webp({ quality: 88 });

    await pipeline.toFile(destPath);
  } catch (err) {
    console.error('Image processing error:', err);
    return res.status(400).json({ error: 'Imaginea nu a putut fi procesată' });
  }

  res.json({ ok: true, url: '/uploads/' + filename });
});

module.exports = router;
