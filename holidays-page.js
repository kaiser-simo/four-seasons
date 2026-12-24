function tile(value, name, note) {
  const label = document.createElement('label'), box = document.createElement('input'), text = document.createElement('span'), small = document.createElement('small');
  box.type = 'checkbox'; box.value = value; small.textContent = note;
  text.append(name, small);
  label.append(box, text);
  return { label, box };
}

for (const site of FourSeasonsSites) {
  const { label, box } = tile(site.id, site.name, site.always ? 'always on' : [site.hosts[0], site.note].filter(Boolean).join(' · '));
  document.getElementById('sites').append(label);
  if (site.always) { box.checked = box.disabled = true; continue; }
  const show = () => chrome.permissions.contains({ origins: site.origins }, (yes) => (box.checked = yes));
  box.onchange = () => (box.checked ? chrome.permissions.request({ origins: site.origins }, show) : chrome.permissions.remove({ origins: site.origins }, show));
  show();
}

const list = document.getElementById('list'), boxes = [];
const day = (d) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

function save() {
  chrome.storage.local.set({ celebrate: boxes.filter((b) => b.checked).map((b) => b.value) }, () => {
    document.getElementById('saved').textContent = 'Saved. You can close this tab.';
  });
}

chrome.storage.local.get({ celebrate: [] }, ({ celebrate }) => {
  for (const group of [...new Set(FourSeasons.LIST.map((h) => h.group))]) {
    const title = document.createElement('h2'), grid = document.createElement('div');
    title.textContent = group;
    grid.className = 'grid';
    for (const h of FourSeasons.LIST.filter((x) => x.group === group)) {
      const next = FourSeasons.next(h), today = next && next.toDateString() === new Date().toDateString();
      const { label, box } = tile(h.id, h.name, [h.note, today ? 'on now' : next && 'from ' + day(next)].filter(Boolean).join(' · '));
      box.checked = celebrate.includes(h.id);
      box.onchange = save;
      grid.append(label);
      boxes.push(box);
    }
    list.append(title, grid);
  }
});
document.getElementById('all').onclick = () => { boxes.forEach((b) => (b.checked = true)); save(); };
document.getElementById('none').onclick = () => { boxes.forEach((b) => (b.checked = false)); save(); };
