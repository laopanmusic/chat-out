# Chat Out

Save useful text from most web pages into cleaned Word documents or plain text files.

Chat Out is a Chrome extension that adds a small floating save panel to most web pages. It is designed as a practical MVP:

- Save the main text of the current page as a cleaned Word-compatible `.doc` file
- Save the main text of the current page as a cleaned plain text `.txt` file
- If you select part of the page first, Chat Out saves the selection instead of the whole page

No server. No account. No external API calls beyond the pages you already use.

## Install

```bash
git clone https://github.com/laopanmusic/chat-out.git
cd chat-out
```

1. Open Chrome and go to `chrome://extensions`
2. Enable `Developer mode`
3. Click `Load unpacked`
4. Select the `extension/` folder in this project

Quick path after cloning:

```text
/path/to/chat-out/extension
```

## Use

1. Open a text-heavy web page such as Wikipedia, Google search, ChatGPT, Gemini, or a blog article
2. If you only want part of the page, select that text first
3. Use the floating Chat Out panel in the lower-right corner:
   - `Save to Word`
   - `Save Text`

## Notes

- Both export modes clean away common web formatting noise such as `*`, backticks, stray spacing, and decorative quotes.
- The Word export is an HTML-based `.doc` file that opens cleanly in Microsoft Word.
- Some special pages such as `chrome://` pages and the Chrome Web Store do not allow content scripts, so the panel will not appear there.
