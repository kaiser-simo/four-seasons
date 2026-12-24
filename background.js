// The keyboard shortcut. The page watches this value and crumbles its snowballs when it changes.
chrome.commands.onCommand.addListener((command) => {
  if (command === 'crumble-all') chrome.storage.local.set({ clearedAt: Date.now() });
});
