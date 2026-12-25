// checks the holidays against dates from published calendars
// run: node --test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../src/holidays/dates.js';
import '../src/holidays/list.js';

const { addDays, atNoon } = FourSeasons.dates;
const holidays = FourSeasons.holidayGroups.flatMap((group) => group.holidays);

const parse = (text) => atNoon(new Date(`${text}T12:00`));
const isOn = (id, date) => holidays.find((holiday) => holiday.id === id).isOn(date);

// [holiday, first day it shows, last day it shows]
const EXPECTED = [
  // easter sunday is 20 april 2025, 5 april 2026 and 28 march 2027
  ['easter', '2025-04-17', '2025-04-21'],
  ['easter', '2026-04-02', '2026-04-06'],
  ['easter', '2027-03-25', '2027-03-29'],
  // orthodox easter is 12 april 2026 and 2 may 2027
  ['pascha', '2026-04-09', '2026-04-13'],
  ['pascha', '2027-04-29', '2027-05-03'],
  ['carnival', '2026-02-14', '2026-02-17'],
  ['kukeri', '2026-01-13', '2026-01-14'],
  ['kukeri', '2026-02-21', '2026-02-22'],
  ['thanksgiving', '2026-11-25', '2026-11-27'],
  ['rosefest', '2026-06-05', '2026-06-07'],
  // 27 april 2025 is a sunday, so king's day is a day early
  ['kingsday', '2025-04-26', '2025-04-26'],
  ['kingsday', '2026-04-27', '2026-04-27'],
  ['newyear', '2026-12-31', '2027-01-01'],
  // these come from the browser's own calendars
  ['hanukkah', '2025-12-14', '2025-12-21'],
  ['hanukkah', '2026-12-04', '2026-12-11'],
  ['passover', '2026-04-01', '2026-04-09'],
  ['lunar', '2026-02-16', '2026-02-23'],
  // the browser is a day late in 2027 and a day early in 2030, see LUNAR_NEW_YEAR_CORRECTIONS
  ['lunar', '2027-02-05', '2027-02-12'],
  ['lunar', '2030-02-02', '2030-02-09'],
  ['midautumn', '2026-09-24', '2026-09-26'],
  ['nowruz', '2026-03-20', '2026-03-24'],
  ['eid', '2026-03-20', '2026-03-22'],
  ['eid', '2026-05-27', '2026-05-30'],
  // these are listed by year
  ['holi', '2026-03-03', '2026-03-05'],
  ['diwali', '2026-11-06', '2026-11-10'],
];

for (const [id, first, last] of EXPECTED) {
  test(`${id} shows from ${first} to ${last}`, () => {
    const start = parse(first);
    const end = parse(last);
    assert.equal(isOn(id, addDays(start, -1)), false, 'the day before');
    for (let date = start; date <= end; date = addDays(date, 1)) {
      assert.equal(isOn(id, date), true, date.toDateString());
    }
    assert.equal(isOn(id, addDays(end, 1)), false, 'the day after');
  });
}

test('hanukkah counts its nights from 1 to 8', () => {
  const nights = Array.from({ length: 10 }, (_, i) =>
    FourSeasons.dates.hanukkahNight(addDays(parse('2026-12-03'), i)),
  );
  assert.deepEqual(nights, [0, 1, 2, 3, 4, 5, 6, 7, 8, 0]);
});

// fails when a yearly list runs out, holi and diwali are the ones to extend
test('every holiday happens every year up to 2035', () => {
  for (let year = 2026; year <= 2035; year++) {
    const missing = new Set(holidays);
    for (let date = parse(`${year}-01-01`); date.getFullYear() === year; date = addDays(date, 1)) {
      for (const holiday of missing) if (holiday.isOn(date)) missing.delete(holiday);
    }
    assert.deepEqual(
      [...missing].map((holiday) => holiday.id),
      [],
      `missing in ${year}`,
    );
  }
});
