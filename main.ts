import {
  App,
  FuzzySuggestModal,
  HeadingCache,
  Menu,
  Notice,
  Plugin,
  PluginSettingTab,
  resolveSubpath,
  Setting,
  stripHeadingForLink,
  TFile,
  View
} from "obsidian";
import {
  clipboardContent,
  Mode,
  Settings,
  Target,
  validRedirector
} from "./links";

const modes: Record<Mode, string> = {
  full: "Copy Markdown URL",
  local: "Copy local Markdown link",
  https: "Copy HTTPS link"
};

// Outline virtualizes its rows. Match the actual row instead of indexing visible DOM nodes.
type Outline = View & {
  file?: TFile;
  cachedHeadingDom?: { selfEl: HTMLElement; heading: HeadingCache }[];
};

type Destination = HeadingCache | string;

class TargetPicker extends FuzzySuggestModal<Destination> {
  constructor(
    app: App,
    private targets: Destination[],
    private choose: (target: Destination) => void
  ) {
    super(app);
    this.setPlaceholder("Find a heading or ^block ID");
  }
  getItems() {
    return this.targets;
  }
  getItemText(item: Destination) {
    return typeof item === "string"
      ? "^" + item
      : item.heading + " (line " + (item.position.start.line + 1) + ")";
  }
  onChooseItem(item: Destination) {
    this.choose(item);
  }
}

export default class CopyMarkdownUrlPlugin extends Plugin {
  override settings: Settings = { prefix: "Obsidian: ", redirector: "" };

  override async onload() {
    Object.assign(this.settings, await this.loadData());
    this.addSettingTab(new LinkSettings(this.app, this));

    for (const mode of Object.keys(modes) as Mode[]) {
      const suffix = mode === "full" ? "" : "-" + mode;
      this.addCommand({
        id: "copy-markdown-url-current-note" + suffix,
        name: modes[mode] + " of current note",
        callback: () => this.copy(mode, this.app.workspace.getActiveFile())
      });
      this.addCommand({
        id: "copy-markdown-url-target" + suffix,
        name: modes[mode] + " to heading or block…",
        callback: () => this.pick(mode, this.app.workspace.getActiveFile())
      });
    }

    const workspace = this.app.workspace;
    this.registerEvent(
      workspace.on("file-menu", (menu, file) => {
        if (file instanceof TFile) this.addLinks(menu, file);
      })
    );
    this.registerEvent(
      workspace.on("editor-menu", (menu, editor, info) => {
        const file = info.file;
        if (!file) return;
        const line = editor.getCursor().line;
        const cache = this.app.metadataCache.getFileCache(file);
        const heading = cache?.headings?.find(
          (h) => h.position.start.line === line
        );
        const block = Object.values(cache?.blocks ?? {}).find(
          (b) => b.position.start.line <= line && line <= b.position.end.line
        );
        if (heading) this.addLinks(menu, file, heading);
        else if (block) this.addLinks(menu, file, block.id);
      })
    );

    const listen = (doc: Document) =>
      this.registerDomEvent(
        doc,
        "contextmenu",
        (event) => {
          const element = event.target;
          if (
            event.defaultPrevented ||
            !doc.defaultView ||
            !(element instanceof doc.defaultView.Element)
          )
            return;
          for (const leaf of workspace.getLeavesOfType("outline")) {
            const view = leaf.view as Outline;
            if (!view.file || !view.containerEl.contains(element)) continue;
            const row = view.cachedHeadingDom?.find((item) =>
              item.selfEl.contains(element)
            );
            if (
              !row &&
              (!element.closest(".view-content") ||
                element.closest(
                  "input, textarea, button, [contenteditable=true]"
                ))
            )
              return;
            const menu = new Menu();
            if (row) this.addLinks(menu, view.file, row.heading);
            const file = view.file;
            menu.addItem((item) =>
              item
                .setTitle("Link to heading or named block…")
                .setIcon("list")
                .onClick(() => this.pickFromMenu(file, event))
            );
            event.preventDefault();
            event.stopPropagation();
            menu.showAtMouseEvent(event);
            return;
          }
        },
        { capture: true }
      );
    listen(document);
    this.registerEvent(
      workspace.on("window-open", (_, win) => listen(win.document))
    );
  }

  private pickFromMenu(file: TFile, event: MouseEvent) {
    const menu = new Menu();
    this.forModes(menu, (mode) => this.pick(mode, file));
    menu.showAtMouseEvent(event);
  }

  private forModes(menu: Menu, run: (mode: Mode) => void) {
    for (const mode of Object.keys(modes) as Mode[]) {
      if (mode === "https" && !validRedirector(this.settings.redirector))
        continue;
      menu.addItem((item) =>
        item
          .setTitle(modes[mode])
          .setIcon("link")
          .onClick(() => run(mode))
      );
    }
  }

  private addLinks(menu: Menu, file: TFile, target?: Destination) {
    menu.addSeparator();
    this.forModes(menu, (mode) => this.copy(mode, file, target));
  }

  private pick(mode: Mode, file: TFile | null) {
    if (!file) return void new Notice("No active file.");
    const cache = this.app.metadataCache.getFileCache(file);
    const targets = [
      ...(cache?.headings ?? []),
      ...Object.values(cache?.blocks ?? {}).map((b) => b.id)
    ];
    if (!targets.length)
      return void new Notice("No headings or named blocks found.");
    new TargetPicker(this.app, targets, (target) =>
      this.copy(mode, file, target)
    ).open();
  }

  private headingTarget(
    file: TFile,
    heading: HeadingCache
  ): Target | undefined {
    const cache = this.app.metadataCache.getFileCache(file);
    let path = "#" + stripHeadingForLink(heading.heading);
    // Qualify repeated headings with their parents when needed.
    if (
      cache &&
      resolveSubpath(cache, path)?.start.line !== heading.position.start.line
    ) {
      let level = heading.level;
      for (const parent of [...(cache.headings ?? [])].reverse()) {
        if (
          parent.position.start.line >= heading.position.start.line ||
          parent.level >= level
        )
          continue;
        path = "#" + stripHeadingForLink(parent.heading) + path;
        level = parent.level;
        if (
          resolveSubpath(cache, path)?.start.line ===
          heading.position.start.line
        )
          break;
      }
    }
    if (
      !cache ||
      resolveSubpath(cache, path)?.start.line !== heading.position.start.line
    )
      return undefined;
    return { name: heading.heading, path };
  }

  private copy(
    mode: Mode,
    file: TFile | null,
    destination?: Destination
  ): void {
    void this.copyToClipboard(mode, file, destination).catch(() => {
      new Notice("Failed to copy to clipboard.");
    });
  }

  private async copyToClipboard(
    mode: Mode,
    file: TFile | null,
    destination?: Destination
  ) {
    if (!file) return void new Notice("No active file.");
    if (mode === "https" && !validRedirector(this.settings.redirector))
      return void new Notice(
        "Configure an HTTPS redirector in Copy Markdown URL settings."
      );
    const target =
      typeof destination === "string"
        ? { name: "^" + destination, path: "#^" + destination }
        : destination && this.headingTarget(file, destination);
    if (destination && !target)
      return void new Notice(
        "Cannot uniquely link this heading. Use a named block instead."
      );
    const { text, html } = clipboardContent(
      mode,
      this.settings,
      this.app.vault.getName(),
      file,
      target
    );
    if (html) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([text], { type: "text/plain" })
          })
        ]);
        new Notice("Copied HTTPS link to clipboard.");
      } catch {
        await navigator.clipboard.writeText(text);
        new Notice("Rich text unavailable. Copied the HTTPS URL only.");
      }
    } else {
      await navigator.clipboard.writeText(text);
      new Notice("Copied Markdown link to clipboard.");
    }
  }
}

class LinkSettings extends PluginSettingTab {
  constructor(
    app: App,
    private plugin: CopyMarkdownUrlPlugin
  ) {
    super(app, plugin);
  }
  override getSettingDefinitions() {
    return [
      {
        name: "Link prefix",
        desc: "Include any trailing space. Applies to full and HTTPS links.",
        control: { type: "text", key: "prefix" } as const
      },
      {
        name: "HTTPS redirector",
        desc: "Host redirect/index.html yourself. Enter its HTTPS URL without query or fragment. Leave empty to disable.",
        control: {
          type: "text",
          key: "redirector",
          placeholder: "https://example.org/open/"
        } as const
      }
    ];
  }

  override async setControlValue(key: string, value: unknown) {
    if ((key !== "prefix" && key !== "redirector") || typeof value !== "string")
      return;
    this.plugin.settings[key] = key === "redirector" ? value.trim() : value;
    try {
      await this.plugin.saveData(this.plugin.settings);
    } catch {
      new Notice("Failed to save link settings.");
    }
  }

  // Obsidian before 1.13 renders settings imperatively.
  override display() {
    this.containerEl.empty();
    for (const { name, desc, control } of this.getSettingDefinitions()) {
      new Setting(this.containerEl)
        .setName(name)
        .setDesc(desc)
        .addText((field) => {
          if (control.placeholder) field.setPlaceholder(control.placeholder);
          field
            .setValue(this.plugin.settings[control.key])
            .onChange((value) => {
              void this.setControlValue(control.key, value);
            });
        });
    }
  }
}
