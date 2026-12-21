import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';

// Each deployment gets its own signing key, outside the static site.
writeFileSync(
  new URL('./demo-key.json', import.meta.url),
  JSON.stringify({ key: randomBytes(32).toString('hex') }),
);
