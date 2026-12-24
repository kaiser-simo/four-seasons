# Big Snowballs

A small Chrome extension that adds snow to claude.ai chats. Roll it into huge snowballs that never fall apart.

![Two stacked snowballs on a test page](docs/screenshot.png)

*Screenshot taken on a test page.*

## Install

1. Download this repo (**Code > Download ZIP**) and unzip it somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the folder that contains `manifest.json`.
4. Reload claude.ai. If the site is showing its own snow, click the snowflake at the top right to turn that off.

## Play

- **Roll:** press on the snow along the message box or the bottom of the page, and drag.
- **Throw:** let go mid-swing.
- **Stack:** drop one snowball on top of another and it sticks.

The toolbar icon opens settings for the biggest size, growth speed, snowfall, whether snow shows in all chats or only on the new chat page, and whether snowballs land on the message box. It also has a button to clear them all.

## Privacy

The extension collects nothing and makes no network requests. It looks at the page layout (the position of the message box and sidebar, and the background colour) to know where to draw. It does not read your chats or what you type. Settings are saved in your browser with `chrome.storage.local`.

It runs only on `https://claude.ai/*` and asks for one permission, `storage`, for those settings.

## How it works

Everything is in `content.js`: a transparent canvas over the page, a height map for the settled snow, and simple circle physics. There are no dependencies and no build step. It contains no code from claude.ai.

If the snow lands in the wrong place after a site update, `findBox()` in `content.js` is the place to look.

## Disclaimer

This is an unofficial fan project. It is not affiliated with, endorsed by or sponsored by Anthropic. Claude is a trademark of Anthropic, PBC.

## License

[MIT](LICENSE)
