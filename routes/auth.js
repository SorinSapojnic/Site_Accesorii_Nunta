const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const path    = require('path');
const rateLimit = require('express-rate-limit');
const { readJSON, writeJSONAtomic, withFileLock } = require('../utils/jsonStore');
const requireAuth = require('../middleware/auth');

const router    = express.Router();
const PASS_FILE = path.join(__dirname, '../data/admin_pass.json');

// ── Inițializare hash parolă la prima rulare ──
// Nu mai acceptăm nicio parolă hardcodată implicită: ADMIN_PASSWORD trebuie
// setată în .env și are minim 12 caractere (verificat deja fatal la pornirea
// serverului, în server.js).
function ensurePassFile() {
  let data = readJSON(PASS_FILE, null);
  if (data && data.hash) return data;

  const plain = process.env.ADMIN_PASSWORD;
  const hash  = bcrypt.hashSync(plain, 12);
  data = { hash, pwdVersion: Date.now() };
  writeJSONAtomic(PASS_FILE, data);
  return data;
}
// Nu mai ținem parola în clar în memoria procesului odată inițializat fișierul
ensurePassFile();
delete process.env.ADMIN_PASSWORD;

function getPassData() {
  return readJSON(PASS_FILE, null) || ensurePassFile();
}

function randomDelay(min = 100, max = 300) {
  const ms = min + Math.random() * (max - min);
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ── Brute-force protection pe login ──
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // numără doar încercările EȘUATE, nu blochează login-uri legitime repetate
  message: { error: 'Prea multe încercări. Încearcă din nou peste 15 minute.' },
});

// Blocare temporară globală după multe eșecuri consecutive (pe lângă limita per-IP)
let globalFailCount = 0;
let globalLockUntil = 0;

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
  if (Date.now() < globalLockUntil) {
    await randomDelay();
    return res.status(401).json({ error: 'Credențiale invalide' });
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const passData = getPassData();

  // bcrypt.compare rulează întotdeauna (chiar pe payload gol) pentru a evita timing attacks
  const valid = password
    ? await bcrypt.compare(password, passData.hash)
    : await bcrypt.compare('placeholder-constant-time', passData.hash);

  await randomDelay();

  if (!valid) {
    globalFailCount++;
    if (globalFailCount >= 10) {
      globalLockUntil = Date.now() + 15 * 60 * 1000;
      globalFailCount = 0;
    }
    return res.status(401).json({ error: 'Credențiale invalide' });
  }

  globalFailCount = 0;
  const token = jwt.sign(
    { role: 'admin', pwdVersion: passData.pwdVersion },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '4h' }
  );
  res.json({ token });
});

// POST /api/auth/change-password
router.post('/change-password', requireAuth, async (req, res) => {
  const newPassword = req.body?.newPassword;
  if (typeof newPassword !== 'string' || newPassword.length < 12 || newPassword.length > 200)
    return res.status(400).json({ error: 'Parola trebuie să aibă minim 12 caractere' });

  const hash = await bcrypt.hash(newPassword, 12);
  const data = { hash, pwdVersion: Date.now() };
  await withFileLock(PASS_FILE, () => writeJSONAtomic(PASS_FILE, data));
  res.json({ ok: true });
});

module.exports = router;
