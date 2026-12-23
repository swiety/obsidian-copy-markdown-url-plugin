# Copy Markdown URL for Obsidian

Copy Markdown or rich HTTPS links to notes, headings and named blocks. The plugin works locally and makes no network requests.

## Installation

Run `npm ci` and `npm run build`. Copy `manifest.json` and `main.js` into `<vault>/.obsidian/plugins/copy-markdown-url/`. Enable or reload **Copy Markdown URL** in Obsidian. Existing settings live in `data.json` and can stay in place.

## Usage

- Right-click a heading in **Outline** to copy a link to it.
- Outline only lists headings. Right-click a heading or empty space in Outline, choose **Link to heading or named block…**, choose a format and search by heading or block ID, e.g. `^anchor-xxx`.
- In the editor, put the cursor on a heading or in a named block and open the context menu. Allow Obsidian to index recent edits.
- Right-click a file for a whole-note link. To assign a shortcut, open **Settings → Hotkeys** and search for **Copy Markdown URL of current note**. Starting with 1.0.2, the plugin leaves this unassigned by default. To restore the previous macOS shortcut, assign **⌘ Ctrl Option C**.
- The command palette offers all three formats for the current note and for the heading/block picker. The picker also works without Outline. Direct Outline integration relies on internal row data in Obsidian 1.15.1 and may need updating if that view changes.

Set **Link prefix** in plugin settings, including any desired trailing space. It defaults to `Obsidian: `. Local links use a vault-root path and omit the prefix and vault name.

```markdown
[Obsidian: Work: Meeting #Next steps](obsidian://open?vault=Work&file=Notes%2FMeeting.md%23Next%20steps)
[Meeting #^anchor-xxx](Notes/Meeting.md#^anchor-xxx)
```

[Obsidian URI](https://obsidian.md/help/uri) uses an encoded `#` inside the file parameter. Repeated headings are qualified with parent headings when needed. If Obsidian cannot resolve the selected heading uniquely, give the target paragraph a block ID.

## Optional HTTPS links

1. Serve both files from `redirect/` together on a trusted static HTTPS host without analytics or injected scripts. Use a dedicated origin if possible. No backend or vault files are needed.
2. Enter the final page URL in **HTTPS redirector**, e.g. `https://example.org/open/` for a directory serving `index.html`. Use no query or fragment. Leave it empty to hide HTTPS menu actions.
3. Choose **Copy HTTPS link** and paste normally (Cmd+V or Ctrl+V) into a rich text editor such as the Google Calendar event description. The clipboard contains a labeled HTML link and the raw HTTPS URL as plain text. If rich clipboard access fails, the plugin copies only the URL. Recipients need Obsidian and the same vault and file. The browser may ask permission or require clicking **Open in Obsidian**.

The page accepts only vault and file parameters and builds an Obsidian open action. The [fragment](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment) stays out of the HTTP request. The host can still log visits and change the JavaScript. Page scripts, browser history and services where you paste the link can see the target. Encoding provides no encryption. Avoid sensitive names in shared links.

## Privacy and permissions

The plugin only writes to the clipboard when you request a link. It never reads or monitors the clipboard. Link generation happens locally. Opening an HTTPS link contacts the redirect host as described above.

## Development

Use `npm run dev` for watch mode. Run `npm test` (Node 22.18+ with native TypeScript support), and `npm run build` before installing. The production build runs `npm run lint` (ESLint and TypeScript) before bundling. Use `npm run typecheck` to run only the TypeScript checks.

## License

The plugin and the optional HTTPS redirect page are available under the [MIT License](LICENSE). Include the copyright and license notice when redistributing either one.
