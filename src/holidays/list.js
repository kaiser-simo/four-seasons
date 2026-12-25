'use strict';
globalThis.FourSeasons ??= {};

// every holiday: when it is on and what it shows
// the menu and the setup page use this too, so nothing here draws
(() => {
  const {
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
  } = FourSeasons.dates;

  const MAX_AT_ONCE = 3;
  const DAYS_TO_SEARCH = 400;

  // makes a check for days around a date worked out from the year
  const around = (dateInYear, from, to) => (date) =>
    isWithinDays(date, dateInYear(date.getFullYear()), from, to);

  // from the day before until the seventh day
  const isCorrectedLunarNewYear = fromTable(LUNAR_NEW_YEAR_CORRECTIONS, -1, 6);
  function isLunarNewYear(date) {
    if (date.getFullYear() in LUNAR_NEW_YEAR_CORRECTIONS) return isCorrectedLunarNewYear(date);
    const { month, day } = inCalendar('chinese', date);
    return (month === '1' && day <= 7) || isNewYearsEve('chinese', date);
  }

  function isPassover(date) {
    const { month, day } = inCalendar('hebrew', date, 'long');
    return month === 'Nisan' && day >= 14 && day <= 22;
  }

  function isNowruz(date) {
    const { month, day } = inCalendar('persian', date);
    return (month === '1' && day <= 4) || (month === '12' && isNewYearsEve('persian', date));
  }

  function isMidAutumn(date) {
    const { month, day } = inCalendar('chinese', date);
    return month === '8' && day >= 14 && day <= 16;
  }

  function isEid(date) {
    const { month, day } = inCalendar('islamic-umalqura', date);
    return (month === '10' && day <= 3) || (month === '12' && day >= 10 && day <= 13);
  }

  const isKukeriInJanuary = everyYear(1, 13, 14);
  const isKukeriBeforeLent = around(orthodoxEaster, -50, -49);

  // isOn: is the holiday on that date
  // falling, rising: pictures that drift down or float up, see holiday-pictures.js
  // size: radius of the falling pictures, amount: how many there are (1 is normal)
  // props: things to roll, throw and smash into pieces of these colors
  //   usesOneColor: all pieces take the color of the thing itself
  //   burstsIntoPowder: leaves clouds instead of pieces
  //   spinsInsteadOfBreaking: can't be smashed
  // scenes: what is drawn around the page, see holiday-scenes.js and bulgarian-scenes.js
  const holidays = [
    {
      id: 'christmas',
      name: 'Christmas',
      group: 'Winter',
      isOn: everyYear(12, 18, 26),
      falling: ['candyCane'],
      size: 9,
      props: [
        {
          picture: 'bauble',
          radius: 17,
          colors: ['#c8322f', '#2f7d4f', '#d9a531', '#3b6fb5'],
          usesOneColor: true,
        },
      ],
      scenes: ['stringLights'],
    },
    {
      id: 'hanukkah',
      name: 'Hanukkah',
      group: 'Winter',
      isOn: (date) => hanukkahNight(date) > 0,
      falling: ['coin'],
      size: 6,
      props: [{ picture: 'dreidel', radius: 17, colors: [], spinsInsteadOfBreaking: true }],
      scenes: ['menorah'],
    },
    {
      id: 'newyear',
      name: 'New Year',
      group: 'Winter',
      isOn: everyYear(12, 31, 1, 1),
      falling: ['confetti', 'streamer'],
      size: 5,
      amount: 2,
      scenes: ['fireworks'],
    },
    {
      id: 'lunar',
      name: 'Lunar New Year',
      group: 'Winter',
      isOn: isLunarNewYear,
      falling: ['blossom', 'goldConfetti'],
      size: 6,
      scenes: ['redLanterns'],
    },
    {
      id: 'valentine',
      name: "Valentine's Day",
      group: 'Winter',
      isOn: everyYear(2, 14),
      falling: ['heart', 'rosePetal'],
      size: 7,
      amount: 1.4,
    },
    {
      id: 'easter',
      name: 'Easter (Western)',
      group: 'Spring',
      isOn: around(easter, -3, 1),
      falling: ['flower'],
      size: 6,
      props: [{ picture: 'paintedEgg', radius: 19, colors: ['#fff6e2', '#f7e7c4', '#f3c93f'] }],
    },
    {
      id: 'pascha',
      name: 'Easter (Orthodox)',
      group: 'Spring',
      isOn: around(orthodoxEaster, -3, 1),
      falling: ['flower'],
      size: 6,
      props: [{ picture: 'redEgg', radius: 19, colors: ['#b3201f', '#fff6e2', '#f3c93f'] }],
    },
    {
      id: 'passover',
      name: 'Passover',
      group: 'Spring',
      isOn: isPassover,
      falling: ['blossom'],
      size: 6,
      scenes: ['sederTable'],
    },
    {
      id: 'holi',
      name: 'Holi',
      group: 'Spring',
      isOn: fromTable(HOLI, -1, 1),
      falling: ['colorDust'],
      size: 4,
      amount: 1.6,
      props: [
        {
          picture: 'powderBall',
          radius: 18,
          colors: ['#e6337a', '#f7b500', '#1fa9a0', '#7b3fc4', '#ef6a1f', '#35a852'],
          usesOneColor: true,
          burstsIntoPowder: true,
        },
      ],
    },
    {
      id: 'nowruz',
      name: 'Nowruz',
      group: 'Spring',
      isOn: isNowruz,
      falling: ['blossom'],
      size: 6,
      scenes: ['haftSin'],
    },
    {
      id: 'stpatrick',
      name: "St Patrick's Day",
      group: 'Spring',
      isOn: everyYear(3, 17),
      falling: ['clover'],
      size: 8,
      amount: 1.3,
      props: [{ picture: 'coin', radius: 13, colors: ['#eebf45', '#d9a431', '#f5d06b'] }],
    },
    {
      id: 'halloween',
      name: 'Halloween',
      group: 'Autumn',
      isOn: everyYear(10, 25, 31),
      props: [{ picture: 'pumpkin', radius: 26, colors: ['#ea7f24', '#d5661a', '#f6c25b'] }],
      scenes: ['spookyNight'],
    },
    {
      id: 'diwali',
      name: 'Diwali',
      group: 'Autumn',
      isOn: fromTable(DIWALI, -2, 2),
      falling: ['marigoldPetal'],
      size: 6,
      scenes: ['diyas'],
    },
    {
      id: 'muertos',
      name: 'Day of the Dead',
      group: 'Autumn',
      isOn: everyYear(11, 1, 2),
      falling: ['marigoldPetal'],
      size: 6,
      amount: 1.4,
      scenes: ['papelPicado'],
    },
    {
      id: 'thanksgiving',
      name: 'Thanksgiving (US)',
      group: 'Autumn',
      isOn: around(thanksgiving, -1, 1),
      props: [
        { picture: 'acorn', radius: 15, colors: ['#b9772f', '#6b4423', '#d2924a'] },
        { picture: 'pie', radius: 23, colors: ['#c98a45', '#c4622a', '#e0ac66'] },
      ],
    },
    {
      id: 'midautumn',
      name: 'Mid-Autumn Festival',
      group: 'Autumn',
      isOn: isMidAutumn,
      props: [{ picture: 'mooncake', radius: 18, colors: ['#c98440', '#a8642a', '#e9b44f'] }],
      scenes: ['fullMoon', 'moonLanterns'],
    },
    {
      id: 'eid',
      name: 'Eid (al-Fitr and al-Adha)',
      group: 'Any season',
      isOn: isEid,
      scenes: ['crescentMoons'],
    },
    {
      id: 'survakane',
      name: 'Survakane',
      note: 'New Year blessing sticks',
      group: 'Bulgaria',
      isOn: everyYear(1, 1),
      falling: ['popcorn'],
      size: 5,
      scenes: ['survachki'],
    },
    {
      id: 'kukeri',
      name: 'Kukeri',
      note: 'masked dancers with bells',
      group: 'Bulgaria',
      isOn: (date) => isKukeriInJanuary(date) || isKukeriBeforeLent(date),
      falling: ['streamer'],
      size: 5,
      amount: 0.5,
      scenes: ['kukeri'],
    },
    {
      id: 'trifon',
      name: 'Trifon Zarezan',
      note: 'vines and wine',
      group: 'Bulgaria',
      isOn: everyYear(2, 14),
      props: [{ picture: 'grapes', radius: 18, colors: ['#6a2f6f', '#8d4a92', '#5f8f3e'] }],
      scenes: ['grapevine'],
    },
    {
      id: 'babamarta',
      name: 'Baba Marta',
      note: 'red and white martenitsi',
      group: 'Bulgaria',
      isOn: everyYear(3, 1, 5),
      falling: ['thread', 'thread', 'martenitsa'],
      size: 8,
      scenes: ['martenitsi'],
    },
    {
      id: 'cyrillic',
      name: 'Day of the Cyrillic Alphabet',
      note: '24 May',
      group: 'Bulgaria',
      isOn: everyYear(5, 24),
      falling: ['cyrillicLetter'],
      size: 9,
      amount: 1.3,
      props: [{ picture: 'letterBlock', radius: 18, colors: ['#b5813f', '#a06b2e', '#fff3d6'] }],
    },
    {
      id: 'rosefest',
      name: 'Rose Festival',
      note: 'Kazanlak, early June',
      group: 'Bulgaria',
      isOn: around(firstSundayOfJune, -2, 0),
      falling: ['rosePetal'],
      size: 7,
      amount: 1.6,
      scenes: ['roseGarland'],
    },
    {
      id: 'nestinari',
      name: 'Nestinari',
      note: 'dancing on embers',
      group: 'Bulgaria',
      isOn: everyYear(6, 3, 4),
      scenes: ['nestinari'],
    },
    {
      id: 'enyovden',
      name: 'Enyovden',
      note: 'midsummer herbs',
      group: 'Bulgaria',
      isOn: everyYear(6, 24),
      falling: ['herb'],
      size: 9,
      scenes: ['herbGarland'],
    },
    {
      id: 'carnival',
      name: 'Carnival',
      group: 'Netherlands',
      isOn: around(easter, -50, -47),
      falling: ['confetti', 'streamer', 'confetti', 'mask'],
      size: 6,
      amount: 1.8,
    },
    {
      id: 'kingsday',
      name: "King's Day",
      group: 'Netherlands',
      isOn: around(kingsDay, 0, 0),
      falling: ['orangeConfetti'],
      size: 5,
      amount: 1.2,
      rising: ['balloon'],
      scenes: ['bunting'],
    },
    {
      id: 'sinterklaas',
      name: 'Sinterklaas',
      group: 'Netherlands',
      isOn: everyYear(12, 3, 6),
      falling: ['pepernoot'],
      size: 6,
      amount: 1.3,
      props: [{ picture: 'chocolateLetter', radius: 17, colors: ['#643720', '#4a2716', '#8c5331'] }],
      scenes: ['shoeWithCarrot'],
    },
  ];

  const groupNames = [...new Set(holidays.map((holiday) => holiday.group))];
  FourSeasons.holidayGroups = groupNames.map((name) => ({
    name,
    holidays: holidays.filter((holiday) => holiday.group === name),
  }));

  // the holidays to show: the one picked in the menu, or the ticked ones that are on
  FourSeasons.activeHolidays = (settings, date = new Date()) => {
    if (settings.holiday === 'none') return [];
    if (settings.holiday !== 'auto') return holidays.filter((holiday) => holiday.id === settings.holiday);

    const today = atNoon(date);
    return holidays
      .filter((holiday) => settings.celebrate.includes(holiday.id) && holiday.isOn(today))
      .slice(0, MAX_AT_ONCE);
  };

  // the first day from today that the holiday is on, or null if there is none in the next year or so
  FourSeasons.nextDateOf = (holiday) => {
    const today = atNoon(new Date());
    for (let days = 0; days < DAYS_TO_SEARCH; days++) {
      const date = addDays(today, days);
      if (holiday.isOn(date)) return date;
    }
    return null;
  };
})();
