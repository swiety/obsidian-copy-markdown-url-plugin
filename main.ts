import { Notice, Plugin } from "obsidian";

function toObsidianOpenUrl(vaultName: string, filePath: string): string {
  const vault = encodeURIComponent(vaultName);
  const file = encodeURIComponent(filePath);
  return `obsidian://open?vault=${vault}&file=${file}`;
}

async function writeToClipboard(text: string): Promise<void> {
  // Obsidian runs in an Electron environment; navigator.clipboard is usually available.
  // Keep a tiny fallback for environments where it isn't.
  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  throw new Error("Clipboard API is unavailable.");
}

export default class CopyMarkdownUrlPlugin extends Plugin {
  override async onload(): Promise<void> {
    this.addCommand({
      id: "copy-markdown-url-current-note",
      name: "Copy Markdown URL of current note",
      hotkeys: [
        {
          modifiers: ["Ctrl", "Meta", "Alt"],
          key: "c"
        }
      ],
      callback: async () => {
        const file = this.app.workspace.getActiveFile();
        if (!file) {
          new Notice("No active file to copy a link for.");
          return;
        }

        const vaultName = this.app.vault.getName();
        const url = toObsidianOpenUrl(vaultName, file.path);
        const title =
          this.app.metadataCache.fileToLinktext(file, file.path, false) ||
          file.basename;
        const markdown = `[${title}](${url})`;

        try {
          await writeToClipboard(markdown);
          new Notice("Copied Markdown link to clipboard.");
        } catch (err) {
          console.error(err);
          new Notice("Failed to copy to clipboard.");
        }
      }
    });
  }
}

