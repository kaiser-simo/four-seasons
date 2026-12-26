<img src="docs/icon.svg" alt="" width="96">

# Four Seasons

A small extension for Chrome and other Chromium-based browsers that brings seasons, weather and holidays to claude.ai, and to other AI chats if you allow it. Roll up huge balls of snow, leaves or petals that hold together until you smash them.

**[Get it from the Chrome Web Store](https://chromewebstore.google.com/detail/four-seasons/adfoljlcchdiekakaoclkobnbmkjlebc)**

**Firefox add-on: coming soon**

![Snow, petals, fireflies and leaves on a test page](docs/screenshot.png)

![Fire-dancers, kukeri, a menorah and papel picado on a test page](docs/holidays.png)

*Screenshots taken on a test page.*

Made by **Simeon Momkov** · [LinkedIn](https://www.linkedin.com/in/simeon-momkov-55a284263/) · [GitHub](https://github.com/kaiser-simo)

## Privacy

**It does not read your chats or what you type, and it sends nothing anywhere.**

### Why does the browser say it can "read and change all your data"?

Browsers show that same warning for any extension that draws on a page, whatever it does there. They have no smaller permission for "only draw on top".

What Four Seasons looks at on the page:

- where the message box and sidebar are, and how rounded the box is
- where the lines of text are, so things can pass behind them (only their position, never the words)
- whether the page is light or dark, and whether settings or another window is open on top of it
- the page address, to tell a chat from a settings page
- where your mouse is, so you can grab things

It makes no network requests, has no analytics and no accounts. Your settings, including the holidays you tick, are saved in your browser with `chrome.storage.local`.

It runs on `https://claude.ai/*`, plus any optional site you allow. It uses two permissions: `storage` for your settings, and `scripting` to start on the optional sites you allow.

You don't have to take this on trust: the code is all here, unminified. Search it for `fetch` and you won't find a request.

## Supported browsers

Four Seasons is built for Chrome and works with Chromium-based browsers, which can use the same extension:

| Browser | Extensions page |
| --- | --- |
| Google Chrome | `chrome://extensions` |
| Microsoft Edge | `edge://extensions` |
| Brave | `brave://extensions` |
| Opera and Opera GX | `opera://extensions` |
| Vivaldi | `vivaldi://extensions` |
| Arc | `arc://extensions` |
| Chromium | `chrome://extensions` |

It is tested in Chrome and Chromium. The others should work the same way, so please open an issue if one doesn't. You need a computer and a recent version of the browser, because most phone browsers can't use it.

Firefox has its own file, see [below](#firefox). Safari is not supported.

## Install

1. Open [Four Seasons in the Chrome Web Store](https://chromewebstore.google.com/detail/four-seasons/adfoljlcchdiekakaoclkobnbmkjlebc) and click **Add to Chrome**. Other Chromium-based browsers can install it from there too, though some ask you to allow Chrome Web Store extensions first.
2. Reload claude.ai. If the site is showing its own snow as well, click the snowflake at the top right to turn that off.

It updates by itself. If you loaded an older copy by hand, remove that one, or you will see everything twice.

### Without the store

1. Download `four-seasons.zip` from the [latest release](https://github.com/kaiser-simo/four-seasons/releases/latest) and unzip it somewhere permanent.
2. Open your browser's extensions page from the table above and turn on **Developer mode**.
3. Click **Load unpacked** and pick the folder that contains `manifest.json`.
4. Reload claude.ai.

This copy does not update by itself.

### Firefox

The add-on is coming soon to the Firefox add-ons site. Until then, you can install it from a file. You need Firefox 142 or newer on a computer.

1. Download `four-seasons-firefox.xpi` from the [latest release](https://github.com/kaiser-simo/four-seasons/releases/latest).
2. Open `about:addons`, click the gear and choose **Install Add-on From File**. Pick the file and click **Add**.
3. Reload claude.ai.

The file is signed by Mozilla, so it stays installed. It does not update by itself: to update, install the file from a newer release the same way.

To try your own changes, run `node scripts/build-firefox.mjs`. It makes a `four-seasons-firefox` folder next to this one, which you can load from `about:debugging#/runtime/this-firefox` until Firefox closes.

## Play

- **Roll:** press on the pile along the message box or the bottom of the page, and drag.
- **Throw:** let go mid-swing.
- **Stack:** drop one ball on top of another and it sticks. Stack two or three snowballs and they turn into a snowman.
- **Smash:** double-click a ball to crumble it, or press **Alt+X** to crumble them all. You can change the shortcut at `chrome://extensions/shortcuts`.

## Seasons and weather

Click the toolbar icon to choose.

| Season | What you get |
| --- | --- |
| Winter | Snow |
| Spring | Petals |
| Summer | Fireflies that drift towards the mouse. Nothing piles up, so there is nothing to roll. |
| Autumn | Leaves |

**Auto** follows the calendar for the northern half of the world. If you live in the southern half, pick a season yourself.

Rain, wind and thunder are separate switches that work in any season. Rain thins out snow. Wind gusts lift bits off the piles and push small balls around.

**Flashing light:** thunder adds one soft flash per strike, at least five seconds apart. It is off by default, and the flash is skipped if your system is set to reduce motion.

## Other sites

It always runs on claude.ai, including Claude Code. ChatGPT, Gemini, DeepSeek and Microsoft Copilot are optional: open the toolbar menu, click **Choose holidays and sites**, and tick the ones you want. Your browser asks you before each one, and unticking a site takes the permission away again.

If something sits in the wrong place on any site, please open an issue.

## Holidays

After installing, a page asks where it should run and which holidays you celebrate. The ones you tick appear on their dates, on top of the season. Nothing shows until you tick something. You can also show any holiday right away from the menu.

- **Winter:** Christmas, Hanukkah, New Year, Lunar New Year, Valentine's Day
- **Spring:** Easter (Western and Orthodox), Passover, Holi, Nowruz, St Patrick's Day
- **Autumn:** Halloween, Diwali, Day of the Dead, Thanksgiving (US), Mid-Autumn Festival
- **Any season:** Eid
- **Bulgaria:** Survakane, Kukeri, Trifon Zarezan, Baba Marta, Day of the Cyrillic Alphabet, Rose Festival, Nestinari, Enyovden
- **Netherlands:** Carnival, King's Day, Sinterklaas

Dates are worked out in your browser. Eid uses the calculated Umm al-Qura calendar, so it can be a day off from local moon sighting. Holi and Diwali are listed up to 2035.

Spotted a wrong date, or something drawn in a way that does not sit right? Please open an issue.

The same menu sets the biggest size, growth speed, how much falls, and whether to show it in all chats.

## How it works

It draws on a transparent layer over the page. The layer is a page of the extension itself, so it keeps moving smoothly while the site is busy. A small part inside the site tells it where the text and the message box are, and what the mouse does. The piles are lists of heights, and the balls use simple circle physics. There are no dependencies and no build step, and it contains no code from any of these sites.

| Where | What |
| --- | --- |
| `manifest.json` | Tells the browser what to load, and in which order |
| `src/page/` | Runs inside the chat page: finds the text and the message box, follows the mouse, and passes that on to the layer |
| `src/layer/` | The layer over the page: piles, balls and weather. `main.js` starts it and runs every frame |
| `src/layer/draw/` | Everything that is drawn, including the holiday pictures and scenes |
| `src/holidays/` | The list of holidays and how their dates are worked out |
| `src/popup/` | The toolbar menu |
| `src/setup/` | The page for choosing sites and holidays |
| `src/shared/` | Settings, supported sites and colors |
| `src/background.js` | The keyboard shortcut, the optional sites, and opening the setup page once |
| `scripts/` | Makes the Firefox copy, and sends new releases to the Chrome Web Store |
| `tests/` | Checks the holiday dates, run with `node --test` |

The files share one global object, `FourSeasons`, and each adds its own part to it. A new file for the layer has to be added to the list in `src/layer/layer.html`, and one for the chat page to the list in `manifest.json`, after the files it uses.

If things land in the wrong place after a site update, `findMessageBox()` in `src/page/layout.js` is the place to look.

## Disclaimer

This is an unofficial fan project. It is not affiliated with, endorsed by or sponsored by Anthropic. Nor is it connected with OpenAI, Google, DeepSeek or Microsoft. All names belong to their owners.

## License

[MIT](LICENSE)
