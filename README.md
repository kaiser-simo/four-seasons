# Four Seasons

A small Chrome extension that brings seasons and weather to claude.ai chats. Roll up huge balls of snow, leaves or petals that hold together until you smash them.

![Snow, petals, fireflies and leaves on a test page](docs/screenshot.png)

*Screenshot taken on a test page.*

## Install

1. Download this repo (**Code > Download ZIP**) and unzip it somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the folder that contains `manifest.json`.
4. Reload claude.ai. If the site is showing its own snow as well, click the snowflake at the top right to turn that off.

## Play

- **Roll:** press on the pile along the message box or the bottom of the page, and drag.
- **Throw:** let go mid-swing.
- **Stack:** drop one ball on top of another and it sticks.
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

The same menu sets the biggest size, growth speed, how much falls, whether to show it in all chats, and whether balls land on the message box.

## Privacy

The extension collects nothing and makes no network requests. It looks at the page layout (the position of the message box and sidebar, and the background colour) to know where to draw. It does not read your chats or what you type. Settings are saved in your browser with `chrome.storage.local`.

It runs only on `https://claude.ai/*` and asks for one permission, `storage`, for those settings.

## How it works

Nearly everything is in `content.js`: a transparent canvas over the page, height maps for the piles, and simple circle physics. `background.js` only handles the keyboard shortcut. There are no dependencies and no build step. It contains no code from claude.ai.

If things land in the wrong place after a site update, `findBox()` in `content.js` is the place to look.

## Disclaimer

This is an unofficial fan project. It is not affiliated with, endorsed by or sponsored by Anthropic. Claude is a trademark of Anthropic, PBC.

## License

[MIT](LICENSE)
