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
  let copied, items, tab, saved;
  const commands = [];
  const fields = {};
  const notices = [];
  class Element {}
  class Plugin {
    loadData() {
      return { redirector: "https://example.org/" };
    }
    addSettingTab(value) {
      tab = value;
    }
    addCommand(command) {
      commands.push(command);
    }
    saveData(settings) {
      saved = { ...settings };
    }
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
    Notice: class {
      constructor(message) {
        notices.push(message);
      }
    },
    Setting: class {
      setName(name) {
        this.name = name;
        return this;
      }
      setDesc() {
        return this;
      }
      addText(init) {
        fields[this.name] = this;
        init(this);
      }
      setPlaceholder() {
        return this;
      }
      setValue(value) {
        this.value = value;
        return this;
      }
      onChange(fn) {
        this.change = fn;
      }
    },
    stripHeadingForLink: (s) => s,
    resolveSubpath: (_, path) => ({
      start: { line: path === "#B#Plan" ? 3 : 1 }
    })
  };
  const clipboard = {
    writeText: (text) => (copied = text),
    write: (items) => (copied = items)
  };
  runInNewContext(bundle.outputFiles[0].text, {
    module,
    require: () => obsidian,
    document: { defaultView: { Element } },
    navigator: { clipboard },
    URL,
    Blob,
    ClipboardItem: class {
      constructor(data) {
        this.data = data;
      }
    }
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
  assert.equal(commands.length, 6);
  assert.ok(commands.every((command) => !("hotkeys" in command)));
  assert.equal(commands[0].id, "copy-markdown-url-current-note");
  assert.deepEqual(
    Array.from(tab.getSettingDefinitions(), (d) => d.control.key),
    ["prefix", "redirector"]
  );
  await tab.setControlValue("prefix", "Work: ");
  assert.equal(saved.prefix, "Work: ");
  tab.containerEl = { empty() {} };
  tab.display();
  assert.equal(fields["Link prefix"].value, "Work: ");
  assert.equal(fields["HTTPS redirector"].value, "https://example.org/");
  fields["Link prefix"].change("Obsidian: ");
  fields["HTTPS redirector"].change(" https://example.org/ ");
  assert.deepEqual(saved, {
    prefix: "Obsidian: ",
    redirector: "https://example.org/"
  });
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

  await items["Copy HTTPS link"]();
  const url = "https://example.org/#vault=Vault&file=Dir%2FDoc.md%23%5Email";
  assert.equal(copied.length, 1);
  const { data } = copied[0];
  assert.equal(data["text/html"].type, "text/html");
  assert.equal(data["text/plain"].type, "text/plain");
  assert.equal(await data["text/plain"].text(), url);
  assert.equal(
    await data["text/html"].text(),
    '<a href="https://example.org/#vault=Vault&amp;file=Dir%2FDoc.md%23%5Email">Obsidian: Vault: Doc #^mail</a>'
  );
  clipboard.write = async () => {
    throw new Error("Rich clipboard unavailable");
  };
  const fallback = new Promise((resolve) => {
    clipboard.writeText = resolve;
  });
  assert.equal(items["Copy HTTPS link"](), undefined);
  assert.equal(await fallback, url);

  clipboard.writeText = async () => {
    throw new Error("Permission denied");
  };
  items["Copy local Markdown link"]();
  await new Promise(setImmediate);
  assert.equal(notices.at(-1), "Failed to copy to clipboard.");
});
