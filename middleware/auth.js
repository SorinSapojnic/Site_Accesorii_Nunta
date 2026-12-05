const jwt = require('jsonwebtoken');
const path = require('path');
const { readJSON } = require('../utils/jsonStore');

const PASS_FILE = path.join(__dirname, '../data/admin_pass.json');

module.exports = function requireAuth(req, res, next) {
  const header = req.headers['authorization'];
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Neautorizat' });
  }
  const token = header.slice(7);
  try {
    // Forțăm explicit algoritmul — previne atacul "alg: none" / confuzia de algoritm
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

    // Dacă parola a fost schimbată după emiterea token-ului, token-ul vechi devine invalid
    const passData = readJSON(PASS_FILE, null);
    if (!passData || decoded.pwdVersion !== passData.pwdVersion) {
      return res.status(401).json({ error: 'Token invalid sau expirat' });
    }

    req.admin = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Token invalid sau expirat' });
  }
};
