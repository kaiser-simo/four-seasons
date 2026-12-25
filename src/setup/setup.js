'use strict';

// the setup page: which sites it runs on and which holidays to show
(() => {
  const { sites, holidayGroups, nextDateOf } = FourSeasons;
  const byId = (id) => document.getElementById(id);

  // joins the parts that are there, for example "red and white martenitsi · from 1 March 2027"
  const joinNotes = (...notes) => notes.filter(Boolean).join(' · ');

  // a checkbox with a name and a small note under it
  function makeTile(value, name, note) {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = value;

    const small = document.createElement('small');
    small.textContent = note;
    const text = document.createElement('span');
    text.append(name, small);

    const tile = document.createElement('label');
    tile.append(checkbox, text);
    return { tile, checkbox };
  }

  function addSite(site) {
    const note = site.alwaysOn ? 'always on' : joinNotes(site.hosts[0], site.note);
    const { tile, checkbox } = makeTile(site.id, site.name, note);
    byId('sites').append(tile);
    if (site.alwaysOn) {
      checkbox.checked = checkbox.disabled = true;
      return;
    }

    // asks the browser instead of trusting the click, because the user can refuse
    const permission = { origins: site.origins };
    const showPermission = () =>
      chrome.permissions.contains(permission, (isAllowed) => (checkbox.checked = isAllowed));
    checkbox.onchange = () => {
      if (checkbox.checked) chrome.permissions.request(permission, showPermission);
      else chrome.permissions.remove(permission, showPermission);
    };
    showPermission();
  }

  const holidayCheckboxes = [];

  function saveHolidays() {
    const celebrate = holidayCheckboxes.filter((box) => box.checked).map((box) => box.value);
    chrome.storage.local.set({ celebrate }, () => {
      byId('saved-message').textContent = 'Saved. You can close this tab.';
    });
  }

  function describeNextDate(holiday) {
    const next = nextDateOf(holiday);
    if (!next) return null;
    if (next.toDateString() === new Date().toDateString()) return 'on now';
    return `from ${next.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  }

  function addHolidayGroup({ name, holidays }, celebrated) {
    const title = document.createElement('h2');
    title.textContent = name;
    const grid = document.createElement('div');
    grid.className = 'grid';

    for (const holiday of holidays) {
      const note = joinNotes(holiday.note, describeNextDate(holiday));
      const { tile, checkbox } = makeTile(holiday.id, holiday.name, note);
      checkbox.checked = celebrated.includes(holiday.id);
      checkbox.onchange = saveHolidays;
      holidayCheckboxes.push(checkbox);
      grid.append(tile);
    }
    byId('holidays').append(title, grid);
  }

  function tickAll(isTicked) {
    for (const checkbox of holidayCheckboxes) checkbox.checked = isTicked;
    saveHolidays();
  }

  sites.forEach(addSite);
  chrome.storage.local.get({ celebrate: [] }, ({ celebrate }) => {
    for (const group of holidayGroups) addHolidayGroup(group, celebrate);
  });
  byId('tick-all').onclick = () => tickAll(true);
  byId('clear').onclick = () => tickAll(false);
})();
