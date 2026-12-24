const DEFAULTS = { on: true, maxR: 220, growth: 4, snowfall: 1, solid: true, chats: true, season: 'auto', rain: false, wind: false, thunder: false };
const $ = (id) => document.getElementById(id);
const show = { maxR: (v) => v * 2 + ' px wide', growth: (v) => v + '×', snowfall: (v) => (+v).toFixed(1) + '×' };
chrome.storage.local.get(DEFAULTS, (cfg) => {
  for (const k of ['on', 'chats', 'solid', 'rain', 'wind', 'thunder']) {
    $(k).checked = cfg[k];
    $(k).onchange = () => chrome.storage.local.set({ [k]: $(k).checked });
  }
  $('season').value = cfg.season;
  $('season').onchange = () => chrome.storage.local.set({ season: $('season').value });
  for (const k in show) {
    const el = $(k), out = el.parentElement.querySelector('output');
    el.value = cfg[k]; out.textContent = show[k](el.value);
    el.oninput = () => { out.textContent = show[k](el.value); chrome.storage.local.set({ [k]: +el.value }); };
  }
});
chrome.commands.getAll((all) => {
  const key = all.find((c) => c.name === 'crumble-all')?.shortcut;
  $('key').textContent = key ? `Shortcut: ${key}. ` : 'No shortcut set. Add one at chrome://extensions/shortcuts. ';
});
$('clear').onclick = () => chrome.storage.local.set({ clearedAt: Date.now() });
