const fs = require('fs');

// Citește un fișier JSON; întoarce defaultValue dacă nu există sau e invalid
function readJSON(filePath, defaultValue = null) {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}

// Scrie atomic: scrie întâi într-un fișier .tmp, apoi face rename
// (evită coruperea datelor dacă serverul se restartează în timpul scrierii)
function writeJSONAtomic(filePath, data) {
  const tmpPath = filePath + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

module.exports = { readJSON, writeJSONAtomic };
