if (typeof importScripts === 'function') importScripts('sites.js');

// The keyboard shortcut. The page watches this value and crumbles its snowballs when it changes.
chrome.commands.onCommand.addListener((command) => {
  if (command === 'crumble-all') chrome.storage.local.set({ clearedAt: Date.now() });
});

// Ask once which holidays to show. Nothing appears until something is ticked.
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get('celebrate', ({ celebrate }) => {
    if (celebrate === undefined) chrome.runtime.openOptionsPage();
  });
});

// Other sites run only while you allow them, so their scripts follow the permission.
let queue = Promise.resolve();
function syncSites() {
  queue = queue.then(async () => {
    const old = await chrome.scripting.getRegisteredContentScripts();
    if (old.length) await chrome.scripting.unregisterContentScripts({ ids: old.map((s) => s.id) });
    for (const site of FourSeasonsSites) {
      if (site.always || !(await chrome.permissions.contains({ origins: site.origins }))) continue;
      await chrome.scripting.registerContentScripts([{ id: site.id, matches: site.origins, js: ['sites.js', 'holidays.js', 'content.js'], css: ['content.css'], runAt: 'document_idle' }]);
    }
  }).catch(console.error);
}
chrome.runtime.onInstalled.addListener(syncSites);
chrome.runtime.onStartup.addListener(syncSites);
chrome.permissions.onAdded.addListener(syncSites);
chrome.permissions.onRemoved.addListener(syncSites);
