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
  const tmpPath = filePath + '.' + process.pid + '.' + Date.now() + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

// ── Mutex per fișier ──
// Previne race conditions: dacă vin cereri concurente care fac citire-modificare-scriere
// pe același fișier JSON, le serializăm într-o coadă, astfel încât o scriere
// să nu suprascrie efectul alteia (lost update).
const queues = new Map();

function withFileLock(filePath, task) {
  const prev = queues.get(filePath) || Promise.resolve();
  const run = prev.then(task, task);
  // Coada continuă indiferent dacă task-ul curent a eșuat sau nu
  const next = run.then(() => {}, () => {});
  queues.set(filePath, next);
  return run.finally(() => {
    if (queues.get(filePath) === next) queues.delete(filePath);
  });
}

module.exports = { readJSON, writeJSONAtomic, withFileLock };
