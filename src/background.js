'use strict';

// firefox has no importScripts here, its manifest loads sites.js instead
if (typeof importScripts === 'function') importScripts('/src/shared/sites.js');

// the page watches clearedAt and crumbles its balls when it changes
// firefox on android has no keyboard shortcuts
chrome.commands?.onCommand.addListener((command) => {
  if (command === 'crumble-all') chrome.storage.local.set({ clearedAt: Date.now() });
});

// asks which holidays to show, only until the user has picked once
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get('celebrate', ({ celebrate }) => {
    if (celebrate === undefined) chrome.runtime.openOptionsPage();
  });
});

// makes the optional sites run exactly where the user has given permission
async function registerAllowedSites() {
  const registered = await chrome.scripting.getRegisteredContentScripts();
  if (registered.length) {
    await chrome.scripting.unregisterContentScripts({ ids: registered.map((script) => script.id) });
  }

  // the same files the manifest runs on claude.ai
  const { js, css } = chrome.runtime.getManifest().content_scripts[0];
  for (const site of FourSeasons.sites) {
    if (site.alwaysOn) continue;
    if (!(await chrome.permissions.contains({ origins: site.origins }))) continue;
    await chrome.scripting.registerContentScripts([
      { id: site.id, matches: site.origins, js, css, runAt: 'document_idle' },
    ]);
  }
}

// one at a time, because two overlapping runs would register the same site twice
let queue = Promise.resolve();
function syncSites() {
  queue = queue.then(registerAllowedSites).catch(console.error);
}

chrome.runtime.onInstalled.addListener(syncSites);
chrome.runtime.onStartup.addListener(syncSites);
chrome.permissions.onAdded.addListener(syncSites);
chrome.permissions.onRemoved.addListener(syncSites);
