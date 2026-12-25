'use strict';

// the menu: every control has the name of its setting as id, and saves as soon as it changes
(() => {
  const { DEFAULT_SETTINGS, holidayGroups } = FourSeasons;

  const CHECKBOXES = ['on', 'chats', 'rain', 'wind', 'thunder'];
  const SELECTS = ['season', 'holiday'];
  // what to show next to each slider
  const SLIDER_LABELS = {
    maxR: (radius) => `${radius * 2} px wide`,
    growth: (speed) => `${speed}×`,
    snowfall: (amount) => `${amount.toFixed(1)}×`,
  };

  const byId = (id) => document.getElementById(id);
  const save = (key, value) => chrome.storage.local.set({ [key]: value });

  function addHolidayOptions() {
    for (const { name, holidays } of holidayGroups) {
      const group = document.createElement('optgroup');
      group.label = `Show now: ${name}`;
      group.append(...holidays.map((holiday) => new Option(holiday.name, holiday.id)));
      byId('holiday').append(group);
    }
  }

  function connectCheckbox(key, value) {
    const checkbox = byId(key);
    checkbox.checked = value;
    checkbox.onchange = () => save(key, checkbox.checked);
  }

  function connectSelect(key, value) {
    const select = byId(key);
    select.value = value;
    select.onchange = () => save(key, select.value);
  }

  function connectSlider(key, value) {
    const slider = byId(key);
    const output = slider.parentElement.querySelector('output');
    const showValue = () => (output.textContent = SLIDER_LABELS[key](slider.valueAsNumber));
    slider.value = value;
    showValue();
    slider.oninput = () => {
      showValue();
      save(key, slider.valueAsNumber);
    };
  }

  chrome.storage.local.get(DEFAULT_SETTINGS, (settings) => {
    // before the selects, a select can't show an option it doesn't have yet
    addHolidayOptions();
    for (const key of CHECKBOXES) connectCheckbox(key, settings[key]);
    for (const key of SELECTS) connectSelect(key, settings[key]);
    for (const key in SLIDER_LABELS) connectSlider(key, settings[key]);
  });

  // firefox on android has no keyboard shortcuts
  chrome.commands?.getAll((commands) => {
    const shortcut = commands.find((command) => command.name === 'crumble-all')?.shortcut;
    byId('shortcut').textContent = shortcut
      ? `Shortcut: ${shortcut}. `
      : 'No shortcut set. Add one at chrome://extensions/shortcuts. ';
  });

  byId('open-setup').onclick = () => chrome.runtime.openOptionsPage();
  byId('crumble-all').onclick = () => save('clearedAt', Date.now());
})();
