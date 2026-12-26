// uploads a zip to the chrome web store and submits it for review
// run by .github/workflows/chrome-web-store.yml: node scripts/submit-to-chrome.mjs four-seasons.zip
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const STORE = 'https://chromewebstore.googleapis.com';
const EXTENSION_ID = 'adfoljlcchdiekakaoclkobnbmkjlebc';
const { CHROME_PUBLISHER_ID, GOOGLE_ACCESS_TOKEN } = process.env;
const item = `v2/publishers/${CHROME_PUBLISHER_ID}/items/${EXTENSION_ID}`;

async function ask(method, path, body) {
  const headers = { Authorization: `Bearer ${GOOGLE_ACCESS_TOKEN}` };
  const response = await fetch(`${STORE}/${path}`, { method, headers, body });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path} failed with ${response.status}: ${text}`);
  return JSON.parse(text);
}

const zip = readFileSync(process.argv[2]);

// a second submission would push the first one out of the queue, so that is left to a person
const before = await ask('GET', `${item}:fetchStatus`);
if (before.submittedItemRevisionStatus?.state === 'PENDING_REVIEW') {
  throw new Error('The last version is still in review. Run this job again once it is approved.');
}

let { uploadState } = await ask('POST', `upload/${item}:upload`, zip);
for (let tries = 0; uploadState === 'IN_PROGRESS' && tries < 30; tries++) {
  await wait(5000);
  uploadState = (await ask('GET', `${item}:fetchStatus`)).lastAsyncUploadState;
}
if (uploadState !== 'SUCCEEDED') throw new Error(`The upload did not finish: ${uploadState}`);

const { state, warningInfo } = await ask('POST', `${item}:publish`);
for (const { reason, description } of warningInfo?.warnings ?? []) {
  console.log(`Warning: ${reason}: ${description}`);
}
console.log(`Submitted to the Chrome Web Store: ${state}`);
