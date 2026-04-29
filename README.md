## Copy Markdown URL (Obsidian plugin)

Adds a command that copies a Markdown link to the currently active note using an `obsidian://open` URL.

### Development

- Install deps: `npm i`
- Dev build (watch): `npm run dev`
- Production build: `npm run build`

This repo outputs `main.js` in the project root (Obsidian expects `manifest.json` + `main.js` in the plugin folder).

### Using in Obsidian (manual)

- Copy this folder into your vault: `<vault>/.obsidian/plugins/copy-markdown-url/`
- Run `npm i && npm run build` in that folder
- Enable the plugin in Obsidian settings
- Use command palette: “Copy Markdown URL of current note”

