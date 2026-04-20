# Chat Out

![Chat Out banner](./assets/chat-out-banner.svg)

Save useful text from most web pages into cleaned Word documents, Markdown files, or plain text files.

Chat Out is a lightweight Chrome extension for people who read a lot online and want a fast way to keep the text that matters. Open a page, optionally select a passage, then save the cleaned result as a Word document, a Markdown file, or a plain text file.

![Chat Out demo](./assets/chat-out-demo.gif)

## Latest update

- Added `Save MD` for cleaned Markdown export
- Reworked the floating panel into a collapsible launcher button
- Added persistent collapsed state so the launcher stays out of the way after refresh

Full history: [CHANGELOG.md](./CHANGELOG.md)

## Why it exists

Most pages are full of noise when you copy them directly: Markdown markers, decorative quotes, extra spacing, sidebars, buttons, and other clutter. Chat Out tries to keep the useful words and drop the rest.

## What it does

- Saves the main text from the current page into a cleaned `.doc` file
- Saves the main text from the current page into a cleaned `.md` file
- Saves the main text from the current page into a cleaned `.txt` file
- Prioritizes your current text selection when you only want part of a page
- Works on many text-heavy pages including ChatGPT, Gemini, Wikipedia, Google Search results, docs, and blogs
- Runs fully local in the browser with no server and no external API calls

## Install

Clone the repo:

```bash
git clone https://github.com/laopanmusic/chat-out.git
cd chat-out
```

Load it into Chrome:

1. Open `chrome://extensions`
2. Turn on `Developer mode`
3. Click `Load unpacked`
4. Choose the `extension/` folder inside this repo

## How to use it

1. Open a text-heavy page
2. Select text first if you only want part of the page
3. Use the floating Chat Out panel in the lower-right corner
4. Click `Save Word`, `Save MD`, or `Save Text`

## Good fits

- Research pages you want to archive quickly
- AI answers you want to clean before saving
- Search result pages where only the visible text matters
- Articles or docs where the browser chrome is more annoying than useful

## Notes

- Chat Out cleans away common web formatting noise such as `*`, backticks, stray spacing, and decorative quotes
- The Word export is an HTML-based `.doc` file that opens in Microsoft Word
- Some pages such as `chrome://` pages and the Chrome Web Store do not allow content scripts, so the floating panel will not appear there

## Project structure

```text
chat-out/
├── assets/
│   ├── chat-out-banner.svg
│   └── chat-out-demo.gif
├── CHANGELOG.md
├── extension/
│   ├── content.css
│   ├── content.js
│   └── manifest.json
├── LICENSE
└── README.md
```

## License

[MIT](./LICENSE)
