// Reset the demo database: node server/scripts/reset.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
for (const f of ['busify.db', 'busify.db-wal', 'busify.db-shm', 'busify.db-journal']) {
  const p = path.join(dir, f);
  if (fs.existsSync(p)) { fs.unlinkSync(p); console.log('removed', f); }
}
console.log('Database reset. Restart the server (npm run dev) to reseed.');
