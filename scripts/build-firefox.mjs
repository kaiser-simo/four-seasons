// makes a firefox copy in four-seasons-firefox, next to this repo
// run: node scripts/build-firefox.mjs
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repo = join(import.meta.dirname, '..');
const output = join(repo, '..', 'four-seasons-firefox');

rmSync(output, { recursive: true, force: true });
mkdirSync(output);
for (const name of ['src', 'LICENSE']) cpSync(join(repo, name), join(output, name), { recursive: true });

const manifest = JSON.parse(readFileSync(join(repo, 'manifest.json'), 'utf8'));

// firefox has no service workers for extensions
manifest.background = { scripts: ['src/shared/sites.js', manifest.background.service_worker] };

manifest.options_ui = { page: manifest.options_page, open_in_tab: true };
delete manifest.options_page;

manifest.browser_specific_settings = {
  gecko: {
    id: 'four-seasons@kaiser-simo.github.io',
    strict_min_version: '142.0',
    data_collection_permissions: { required: ['none'] },
  },
};
writeFileSync(join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
