// ── Anti-Prototype-Pollution ──
// Elimină recursiv cheile periculoase din orice obiect provenit din input extern
// (req.body, req.query, req.params) înainte ca acesta să fie folosit.
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripDangerousKeys(value, depth = 0) {
  if (depth > 10 || value === null || typeof value !== 'object') return value;

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) value[i] = stripDangerousKeys(value[i], depth + 1);
    return value;
  }

  for (const key of Object.keys(value)) {
    if (DANGEROUS_KEYS.has(key)) {
      delete value[key];
      continue;
    }
    value[key] = stripDangerousKeys(value[key], depth + 1);
  }
  return value;
}

// Middleware global: curăță req.body / req.query / req.params
function antiPrototypePollution(req, res, next) {
  if (req.body)   stripDangerousKeys(req.body);
  if (req.query)  stripDangerousKeys(req.query);
  if (req.params) stripDangerousKeys(req.params);
  next();
}

// ── Whitelist de proprietăți ──
// Întoarce un obiect nou care conține DOAR cheile permise din `allowedKeys`,
// ignorând orice alt câmp trimis de client.
function pick(obj, allowedKeys) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) out[key] = obj[key];
  }
  return out;
}

// ── Email HTML escaping (previne stored/reflected XSS în template-urile de email) ──
function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ── Anti SMTP/Header Injection ──
// Elimină CR/LF din valori care ajung în headere de email (From/To/Subject/Reply-To)
// pentru a preveni injectarea de headere suplimentare.
function stripCRLF(str) {
  if (str == null) return '';
  return String(str).replace(/[\r\n]+/g, ' ').trim();
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function isValidEmail(str) {
  return typeof str === 'string' && str.length <= 254 && EMAIL_REGEX.test(str);
}

// ── Validare URL imagine ──
// Imaginile trebuie să provină exclusiv din /uploads/ (fișiere încărcate prin
// ruta de upload, verificate la nivel binar) — blochează javascript:, data:,
// http(s) externe neautorizate sau path traversal.
function isValidUploadUrl(str) {
  if (typeof str !== 'string') return false;
  if (!str.startsWith('/uploads/')) return false;
  if (str.includes('..') || str.includes('\\')) return false;
  return /^\/uploads\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(str);
}

module.exports = {
  stripDangerousKeys,
  antiPrototypePollution,
  pick,
  escapeHtml,
  stripCRLF,
  isValidEmail,
  isValidUploadUrl,
};
