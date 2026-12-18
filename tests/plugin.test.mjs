import test from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

test("Outline uses its own file and disambiguates headings, editor links a named block", async () => {
  const bundle = await build({
    entryPoints: ["main.ts"],
    bundle: true,
    format: "cjs",
    external: ["obsidian"],
    write: false
  });
  const module = {};
  const events = {};
  let copied, items;
  class Element {}
  class Plugin {
    loadData() {
      return { redirector: "https://example.org/" };
    }
    addSettingTab() {}
    addCommand() {}
    registerEvent() {}
    registerDomEvent(_, name, handler) {
      events[name] = handler;
    }
  }
  class Menu {
    constructor() {
      items = {};
    }
    addSeparator() {}
    showAtMouseEvent() {}
    addItem(fn) {
      fn(this);
    }
    setTitle(title) {
      this.title = title;
      return this;
    }
    setIcon() {
      return this;
    }
    onClick(handler) {
      items[this.title] = handler;
    }
  }
  const obsidian = {
    Plugin,
    Menu,
    PluginSettingTab: class {},
    FuzzySuggestModal: class {},
    Notice: class {},
    stripHeadingForLink: (s) => s,
    resolveSubpath: (_, path) => ({
      start: { line: path === "#B#Plan" ? 3 : 1 }
    })
  };
  runInNewContext(bundle.outputFiles[0].text, {
    module,
    require: () => obsidian,
    document: { defaultView: { Element } },
    navigator: { clipboard: { writeText: (text) => (copied = text) } }
  });
  const plugin = new module.exports.default();
  const headings = ["A", "Plan", "B", "Plan"].map((heading, line) => ({
    heading,
    level: 1 + (line % 2),
    position: { start: { line } }
  }));
  const file = { path: "Dir/Doc.md", basename: "Doc" };
  const element = new Element();
  const containerEl = { contains: (el) => el === element };
  const view = {
    file,
    containerEl,
    cachedHeadingDom: [{ heading: headings[3], selfEl: containerEl }]
  };
  const blocks = {
    mail: { id: "mail", position: { start: { line: 4 }, end: { line: 5 } } }
  };
  plugin.app = {
    vault: { getName: () => "Vault" },
    workspace: {
      on: (name, handler) => (events[name] = handler),
      getLeavesOfType: () => [{ view }]
    },
    metadataCache: { getFileCache: () => ({ headings, blocks }) }
  };
  await plugin.onload();
  events.contextmenu({
    target: element,
    preventDefault() {},
    stopPropagation() {}
  });
  await items["Copy Markdown URL"]();
  assert.equal(
    copied,
    "[Obsidian: Vault: Doc #Plan](obsidian://open?vault=Vault&file=Dir%2FDoc.md%23B%23Plan)"
  );
  events["editor-menu"](
    new Menu(),
    { getCursor: () => ({ line: 5 }) },
    { file }
  );
  await items["Copy local Markdown link"]();
  assert.equal(copied, "[Doc #^mail](Dir/Doc.md#^mail)");
});
