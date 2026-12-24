// Makes a Firefox copy in ../four-seasons-firefox. Run: node build-firefox.mjs
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const out = '../four-seasons-firefox', files = ['background.js', 'sites.js', 'content.css', 'content.js', 'holidays.js', 'holidays.html', 'holidays-page.js', 'popup.html', 'popup.js', 'icon128.png', 'LICENSE'];
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of files) cpSync(f, `${out}/${f}`);
const m = JSON.parse(readFileSync('manifest.json'));
m.background = { scripts: ['sites.js', 'background.js'] }; // Firefox has no extension service workers
delete m.options_page;
m.options_ui = { page: 'holidays.html', open_in_tab: true };
m.browser_specific_settings = { gecko: { id: 'four-seasons@kaiser-simo.github.io', strict_min_version: '142.0', data_collection_permissions: { required: ['none'] } } };
writeFileSync(`${out}/manifest.json`, JSON.stringify(m, null, 2) + '\n');
