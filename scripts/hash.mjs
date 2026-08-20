#!/usr/bin/env node
// Calcule le hash SHA-256 d'un ou plusieurs flags, à coller dans src/config.js
//   npm run hash -- "FLAG{MON_FLAG}" ["FLAG{AUTRE}"...]
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log('Usage: npm run hash -- "FLAG{...}" ["FLAG{...}"...]');
  process.exit(1);
}

for (const flag of args) {
  const normalized = flag.trim();
  const hash = createHash('sha256').update(normalized, 'utf8').digest('hex');
  console.log(`${normalized}\n  → ${hash}\n`);
}
