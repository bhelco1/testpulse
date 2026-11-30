import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Node runs this file directly with type stripping, which needs the real extension on imports.
import { exportBrandFiles, readBrandSources } from '../lib/brand/export.ts';

// Writes the link preview and the site icons to public/ (design v21 item 3). Commit what it
// writes; lib/brand/export.test.ts fails while a committed file differs from a fresh export.
const root = fileURLToPath(new URL('..', import.meta.url));
const files = await exportBrandFiles(readBrandSources(root));

mkdirSync(new URL('../public/', import.meta.url), { recursive: true });
for (const [name, bytes] of files) {
  writeFileSync(new URL(`../public/${name}`, import.meta.url), bytes);
  console.log(`public/${name}: ${bytes.length} bytes`);
}
