'use strict';
globalThis.FourSeasons ??= {};

// works out when holidays fall
FourSeasons.dates = (() => {
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  // noon, so a clock change can't push a date into the day before or after
  const noon = (year, month, day) => new Date(year, month - 1, day, 12);
  const atNoon = (date) => noon(date.getFullYear(), date.getMonth() + 1, date.getDate());

  function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  // is the date between `from` and `to` days after start (negative means before)
  function isWithinDays(date, start, from, to) {
    const daysAfter = Math.round((atNoon(date) - atNoon(start)) / MS_PER_DAY);
    return daysAfter >= from && daysAfter <= to;
  }

  // makes a check for the same days every year, which may run over new year
  function everyYear(month, firstDay, lastDay = firstDay, lastMonth = month) {
    const first = month * 100 + firstDay;
    const last = lastMonth * 100 + lastDay;
    return (date) => {
      const day = (date.getMonth() + 1) * 100 + date.getDate();
      return first <= last ? day >= first && day <= last : day >= first || day <= last;
    };
  }

  // makes a check for days around a date looked up by year, false for years not listed
  function fromTable(datesByYear, from, to) {
    return (date) => {
      const year = date.getFullYear();
      const entry = datesByYear[year];
      return !!entry && isWithinDays(date, noon(year, ...entry), from, to);
    };
  }

  // gives the month and day in another calendar
  // the browser knows the hebrew, chinese, islamic and persian ones
  const formatters = {};
  function inCalendar(calendar, date, monthStyle = 'numeric') {
    const formatter = (formatters[calendar + monthStyle] ??= new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
      month: monthStyle,
      day: 'numeric',
    }));
    const parts = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
    return { month: parts.month, day: Number(parts.day) };
  }

  function isNewYearsEve(calendar, date) {
    const tomorrow = inCalendar(calendar, addDays(date, 1));
    return tomorrow.month === '1' && tomorrow.day === 1;
  }

  // western easter, by the "anonymous gregorian" method
  function easter(year) {
    const moonCycleYear = year % 19;
    const century = Math.floor(year / 100);
    const yearOfCentury = year % 100;
    const moonCorrection = Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3);
    const fullMoon = (19 * moonCycleYear + century - Math.floor(century / 4) - moonCorrection + 15) % 30;
    const daysToSunday =
      (32 + 2 * (century % 4) + 2 * Math.floor(yearOfCentury / 4) - fullMoon - (yearOfCentury % 4)) % 7;
    const lateCorrection = Math.floor((moonCycleYear + 11 * fullMoon + 22 * daysToSunday) / 451);
    const monthAndDay = fullMoon + daysToSunday - 7 * lateCorrection + 114;
    return noon(year, Math.floor(monthAndDay / 31), (monthAndDay % 31) + 1);
  }

  // orthodox easter, worked out in the julian calendar
  // the 13 day shift to our calendar is right until 2099
  function orthodoxEaster(year) {
    const fullMoon = (19 * (year % 19) + 15) % 30;
    const daysToSunday = (2 * (year % 4) + 4 * (year % 7) - fullMoon + 34) % 7;
    const monthAndDay = fullMoon + daysToSunday + 114;
    return addDays(noon(year, Math.floor(monthAndDay / 31), (monthAndDay % 31) + 1), 13);
  }

  // fourth thursday of november
  function thanksgiving(year) {
    const firstWeekday = noon(year, 11, 1).getDay();
    return noon(year, 11, 22 + ((11 - firstWeekday) % 7));
  }

  // first sunday of june, when the rose festival ends
  function firstSundayOfJune(year) {
    const firstWeekday = noon(year, 6, 1).getDay();
    return noon(year, 6, 1 + ((7 - firstWeekday) % 7));
  }

  // 27 april, or the day before if that is a sunday
  function kingsDay(year) {
    const birthday = noon(year, 4, 27);
    return birthday.getDay() === 0 ? addDays(birthday, -1) : birthday;
  }

  // which night of hanukkah it is, 1 to 8, or 0 outside of it
  // the first candle is lit the evening before 25 kislev
  function hanukkahNight(date) {
    for (let night = 1; night <= 8; night++) {
      const { month, day } = inCalendar('hebrew', addDays(date, 2 - night), 'long');
      if (month === 'Kislev' && day === 25) return night;
    }
    return 0;
  }

  // [month, day] by year, because browsers can't work out the hindu lunar calendar
  const HOLI = {
    2026: [3, 4],
    2027: [3, 22],
    2028: [3, 11],
    2029: [3, 1],
    2030: [3, 20],
    2031: [3, 9],
    2032: [3, 27],
    2033: [3, 16],
    2034: [3, 5],
    2035: [3, 24],
  };
  const DIWALI = {
    2026: [11, 8],
    2027: [10, 29],
    2028: [10, 17],
    2029: [11, 5],
    2030: [10, 26],
    2031: [11, 14],
    2032: [11, 2],
    2033: [10, 22],
    2034: [11, 10],
    2035: [10, 30],
  };

  // [month, day] for the years where the browser's chinese calendar is a day off
  // the new moon falls within minutes of midnight in beijing then
  const LUNAR_NEW_YEAR_CORRECTIONS = {
    2027: [2, 6],
    2030: [2, 3],
  };

  return {
    atNoon,
    addDays,
    isWithinDays,
    everyYear,
    fromTable,
    inCalendar,
    isNewYearsEve,
    easter,
    orthodoxEaster,
    thanksgiving,
    firstSundayOfJune,
    kingsDay,
    hanukkahNight,
    HOLI,
    DIWALI,
    LUNAR_NEW_YEAR_CORRECTIONS,
  };
})();
